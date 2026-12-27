import { parse, grade, expose, answer, truth, write, diagnose, METHODS } from './engine.js';
import { readWorksheet } from './extract.js';
import { SAMPLES } from './samples.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const MAX = 60;
const state = { problems: [], rows: [], extra: [], answers: [], tab: 'gaps', includeExtra: true };

// ---------- getting a worksheet in ----------
function open(title, text) {
  $('home').hidden = true;
  $('work').hidden = false;
  $('title').value = title;
  $('input').value = text;
  state.answers = [];
  show('gaps');
  update();
  scrollTo(0, 0);
}

async function take(file) {
  if (!file) return;
  if ($('home').hidden) $('again').click(); // so any error is visible
  $('problem').textContent = '';
  try {
    if (file.size > 15e6) throw new Error('That file is over 15 MB. Save just the worksheet pages and try again.');
    const lines = await readWorksheet(file);
    if (!lines.length) throw new Error('No decimal comparisons or subtractions were found in that file. You can type or paste them instead.');
    open(file.name.replace(/\.\w+$/, ''), lines.join('\n'));
  } catch (error) {
    console.error(error);
    $('problem').textContent = error.name === 'Error' ? error.message : 'That file could not be opened. Try saving it again, or paste the questions.';
  }
  $('file').value = '';
}

$('file').onchange = (e) => take(e.target.files[0]);
for (const type of ['dragover', 'dragleave', 'drop']) {
  document.addEventListener(type, (e) => {
    e.preventDefault();
    $('drop').classList.toggle('over', type === 'dragover');
    if (type === 'drop' && !$('home').hidden) take(e.dataTransfer.files[0]);
  });
}
$('typed').onclick = () => { open('My worksheet', ''); $('input').focus(); };
$('again').onclick = () => { $('work').hidden = true; $('home').hidden = false; scrollTo(0, 0); };
for (const name of Object.keys(SAMPLES)) {
  const about = `${SAMPLES[name].length} questions, ${parse(SAMPLES[name].join('\n')).problems[0].type === 'compare' ? 'comparing decimals' : 'column subtraction'}`;
  const b = el('button', { type: 'button', className: 'example' }, el('b', { textContent: name }), el('span', { textContent: about }));
  b.onclick = () => open(name, SAMPLES[name].join('\n'));
  $('samples').append(b);
}

// ---------- header ----------
$('nav-upload').onclick = () => $('file').click();
$('nav-examples').onclick = () => {
  $('again').click();
  const box = $('samples');
  box.scrollIntoView({ block: 'nearest' });
  box.classList.remove('flash');
  void box.offsetWidth; // restart the animation
  box.classList.add('flash');
  box.firstElementChild.focus({ preventScroll: true });
};
for (const m of METHODS) $('method-list').append(el('dt', { textContent: m.name }), el('dd', { textContent: m.says }));
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => $(b.dataset.open).showModal();
$('input').oninput = () => { state.answers = []; update(); };

// ---------- analysis ----------
function update() {
  const { problems: all, unread } = parse($('input').value);
  state.problems = all.slice(0, MAX);
  state.rows = grade(state.problems).filter((r) => r.status !== 'na');
  state.extra = expose(state.problems).questions;
  const notes = [];
  if (unread.length) notes.push(`Not understood: ${unread.slice(0, 3).join(' | ')}${unread.length > 3 ? ` and ${unread.length - 3} more` : ''}`);
  if (all.length > MAX) notes.push(`Only the first ${MAX} questions are checked.`);
  $('unread').textContent = notes.join(' ');
  $('count').textContent = state.problems.length || '';
  gapsView();
  sheetView();
  pupilView();
}

const nothing = () => el('p', { className: 'sub', textContent: state.problems.length
  ? 'Alibi checks decimal comparisons and subtraction. None of these questions are either.'
  : 'Add questions on the left to see the results.' });

const printed = (p) => (p.type === 'compare'
  ? [p.a, el('span', { className: 'ring' }), p.b]
  : [`${p.a} − ${p.b} =`, el('span', { className: 'blank' })]);
const question = (p) => el('span', { className: 'q', textContent: write(p).replace(' - ', ' − ') });

function gapsView() {
  const box = $('gaps');
  if (!state.rows.length) return box.replaceChildren(nothing());
  const gaps = state.rows.filter((r) => r.status === 'blind' || r.status === 'untested');
  const caught = state.rows.filter((r) => r.status === 'seen');
  const n = gaps.length;
  const items = gaps.map((r) => {
    const catches = state.extra.filter((q) => answer(r.method, q)?.right === false);
    const q = catches[0];
    return el('li', {},
      el('div', {}, el('h3', { textContent: r.method.name }), el('p', { className: 'belief', textContent: r.method.says })),
      el('span', { className: `pill${r.status === 'untested' ? ' never' : ''}`,
        textContent: r.status === 'untested' ? 'Never tested' : `Would score ${r.right}/${r.asked}` }),
      q ? el('p', { className: 'fix' }, 'Add ', question(q), `. A pupil thinking this way writes `,
        el('b', { textContent: answer(r.method, q).given }), ' instead of ', el('b', { textContent: truth(q) }), '.') : null);
  });
  const make = el('button', { type: 'button', className: 'btn primary', textContent: 'See the improved worksheet' });
  make.onclick = () => show('sheet');
  box.replaceChildren(
    el('p', { className: 'summary', textContent: n
      ? `This worksheet would miss ${plural(n, 'mistake')}. ${plural(state.extra.length, 'extra question')} fix${state.extra.length === 1 ? 'es' : ''} that.`
      : 'This worksheet catches every mistake Alibi checks for.' }),
    el('p', { className: 'sub', textContent: n
      ? 'Mark the extra questions on their own. One wrong answer there is easy to lose in a total score.'
      : 'Nothing to add.' }),
    n ? el('ul', { className: 'gap-list' }, ...items) : null,
    caught.length ? el('p', { className: 'ok', textContent: `Already caught by your questions: ${caught.map((r) => r.method.name.toLowerCase()).join(', ')}.` }) : null,
    n ? el('div', { className: 'actions' }, make) : null,
    grid());
  for (const node of [...box.childNodes]) if (node.nodeType === 3) node.remove(); // replaceChildren writes null as text
}

function grid() {
  const head = el('tr', {}, el('th', { textContent: 'Way of thinking' }), ...state.problems.map((p) => el('th', { textContent: write(p) })));
  const body = state.rows.map((r) => el('tr', {}, el('th', { scope: 'row', textContent: r.method.name }),
    ...r.cells.map((c) => (c ? el('td', { className: c.right ? 'good' : 'bad', textContent: c.given, title: c.right ? 'Right answer' : 'Wrong answer' })
      : el('td', { textContent: '·' })))));
  return el('details', {}, el('summary', { textContent: 'What each kind of pupil would write, question by question' }),
    el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...body))));
}

// ---------- the worksheet to print ----------
function paper() {
  const title = $('title').value.trim() || 'Worksheet';
  const list = (ps, start = 1) => el('ol', { start }, ...ps.map((p) => el('li', {}, ...printed(p))));
  const extra = state.includeExtra ? state.extra : [];
  return el('div', { className: 'paper' },
    el('h3', { textContent: title }),
    el('p', { className: 'who', textContent: 'Name ______________________    Date ______________' }),
    list(state.problems),
    extra.length ? el('h4', { textContent: 'Check questions' }) : null,
    extra.length ? list(extra, state.problems.length + 1) : null);
}

function answerKey() {
  const rows = [...state.problems, ...(state.includeExtra ? state.extra : [])].map((p, i) => {
    const wrong = new Map();
    for (const r of state.rows) {
      const a = answer(r.method, p);
      if (a && !a.right) wrong.set(a.given, [...(wrong.get(a.given) ?? []), r.method.name.toLowerCase()]);
    }
    return el('tr', {}, el('td', { textContent: i + 1 }), el('td', { textContent: write(p) }), el('td', {}, el('b', { textContent: truth(p) })),
      el('td', { textContent: [...wrong].map(([given, names]) => `${given}: ${names.join(' or ')}`).join('; ') }));
  });
  return el('div', { className: 'paper teacher key' },
    el('h3', { textContent: `Answer key: ${$('title').value.trim() || 'Worksheet'}` }),
    el('p', { className: 'who', textContent: 'The last column is a lead to follow up, not a diagnosis. Ask the pupil to explain.' }),
    el('table', {}, el('thead', {}, el('tr', {}, ...['#', 'Question', 'Answer', 'If they write this, they may be thinking'].map((t) => el('th', { textContent: t })))),
      el('tbody', {}, ...rows)));
}

function print(key) {
  $('print').replaceChildren(paper(), ...(key ? [answerKey()] : []));
  window.print();
}

function sheetView() {
  const box = $('sheet');
  if (!state.rows.length) return box.replaceChildren(nothing());
  const check = el('input', { type: 'checkbox', checked: state.includeExtra, disabled: !state.extra.length });
  check.onchange = () => { state.includeExtra = check.checked; sheetView(); };
  const one = el('button', { type: 'button', className: 'btn primary', textContent: 'Print worksheet and answer key' });
  const two = el('button', { type: 'button', className: 'btn', textContent: 'Print worksheet only' });
  one.onclick = () => print(true);
  two.onclick = () => print(false);
  box.replaceChildren(
    el('p', { className: 'summary', textContent: 'Ready to hand out' }),
    el('p', { className: 'sub', textContent: state.extra.length
      ? `Your ${plural(state.problems.length, 'question')}, plus ${plural(state.extra.length, 'check question')}. To save a PDF, choose "Save as PDF" in the print window.`
      : 'Your questions as a clean sheet. To save a PDF, choose "Save as PDF" in the print window.' }),
    el('label', { className: 'option' }, check, 'Include the check questions'),
    el('div', { className: 'actions' }, one, two),
    paper());
}

// ---------- one pupil's answers ----------
function pupilView() {
  const box = $('pupil');
  if (!state.rows.length) return box.replaceChildren(nothing());
  const all = [...state.problems, ...state.extra];
  const result = el('div', { className: 'reading', ariaLive: 'polite' });
  const read = () => {
    const { marked, wrong, matches } = diagnose(all, state.answers);
    const top = matches.filter((m) => m.explains - m.against === matches[0].explains - matches[0].against).slice(0, 3);
    let title = 'Enter what the pupil wrote';
    let lines = ['Fill in at least the ones they got wrong. Right answers help rule things out.'];
    if (marked && !wrong) [title, lines] = ['No wrong answers so far', [`${plural(marked, 'answer')} entered.`]];
    else if (top.length) {
      title = top.length === 1 ? `Looks like: ${top[0].method.name.toLowerCase()}` : 'Could be one of these';
      lines = top.map((m) => `${top.length > 1 ? `${m.method.name}. ` : ''}${m.method.says} Explains ${m.explains} of ${plural(wrong, 'wrong answer')}.`);
      lines.push('Ask them to talk through one of these questions to be sure.');
    } else if (wrong) [title, lines] = [`${plural(wrong, 'wrong answer')}, no clear pattern`, ['These do not match a method Alibi knows. It may be slips, or something else: ask the pupil.']];
    result.replaceChildren(el('h3', { textContent: title }), ...lines.map((t) => el('p', { textContent: t })));
  };
  const items = all.map((p, i) => {
    const label = `${i + 1}. ${write(p)}`;
    if (p.type === 'compare') {
      const buttons = ['<', '=', '>'].map((sign) => {
        const b = el('button', { type: 'button', textContent: sign, ariaPressed: String(state.answers[i] === sign) });
        b.onclick = () => {
          state.answers[i] = state.answers[i] === sign ? '' : sign;
          for (const other of buttons) other.ariaPressed = String(other.textContent === state.answers[i]);
          read();
        };
        return b;
      });
      return el('li', {}, el('span', { textContent: label }), el('span', { className: 'choose', role: 'group', ariaLabel: `Pupil's answer to ${label}` }, ...buttons));
    }
    const input = el('input', { type: 'text', inputMode: 'decimal', value: state.answers[i] ?? '', ariaLabel: `Pupil's answer to ${label}` });
    input.oninput = () => { state.answers[i] = input.value; read(); };
    return el('li', {}, el('span', { textContent: label }), input);
  });
  const clear = el('button', { type: 'button', className: 'btn', textContent: 'Clear for the next pupil' });
  clear.onclick = () => { state.answers = []; pupilView(); };
  read();
  box.replaceChildren(
    el('p', { className: 'summary', textContent: 'What might this pupil be doing?' }),
    result, el('ul', { className: 'answers' }, ...items), el('div', { className: 'actions' }, clear));
}

// ---------- tabs ----------
function show(name) {
  state.tab = name;
  for (const id of ['gaps', 'sheet', 'pupil']) {
    $(id).hidden = id !== name;
    $(`t-${id}`).ariaSelected = String(id === name);
  }
}
for (const id of ['gaps', 'sheet', 'pupil']) $(`t-${id}`).onclick = () => show(id);
$('title').oninput = sheetView;
addEventListener('beforeprint', () => { if (!$('print').firstChild && state.rows.length) $('print').replaceChildren(paper()); });
addEventListener('afterprint', () => $('print').replaceChildren());
