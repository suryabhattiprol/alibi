import { parse, grade, expose, answer, write } from './engine.js';
import { SAMPLES } from './samples.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const MAX = 60;
const STAMPS = { blind: 'Got away', seen: 'Caught', untested: 'Never asked' };
let added = [];
let picked = null;

const mark = (cell, extra) => {
  if (!cell) return el('td', { className: `mark ${extra}`, textContent: '·', title: 'does not apply' });
  const td = el('td', { className: `mark ${cell.right ? 'yes' : 'no'} ${extra}` }, cell.right ? '✓' : '✗');
  td.setAttribute('aria-label', cell.right ? 'right answer' : 'wrong answer');
  return td;
};

function headline(rows, problems) {
  const slipped = rows.filter((r) => r.status === 'blind'); // METHODS order, most documented first
  const open = rows.filter((r) => r.status === 'untested');
  const exposed = added.length && (slipped.length || open.length);
  const worst = slipped[0];
  const verdict = $('verdict');
  verdict.replaceChildren();
  if (!rows.length && problems) {
    $('score').textContent = '?';
    verdict.textContent = 'Alibi checks decimal comparisons and subtraction. None here yet.';
  } else if (!rows.length) {
    $('score').textContent = '?';
    verdict.textContent = 'Type a question to start the line-up.';
  } else if (worst) {
    $('score').textContent = `${worst.right}/${worst.asked}`;
    verdict.append('That is the score of a pupil who believes: ', el('mark', { textContent: worst.method.says }));
    if (exposed) verdict.append(' The added check shows what that score hides.');
  } else if (open.length) {
    $('score').textContent = `${open.length}`;
    verdict.textContent = `mistake${open.length > 1 ? 's' : ''} this sheet never asks about.`;
  } else {
    $('score').textContent = '0';
    verdict.textContent = 'of our modelled mistakes get through this sheet.';
  }
}

function detail(rows, problems) {
  const box = $('detail');
  const row = rows.find((r) => r.method.id === picked);
  box.hidden = !row;
  if (!row) return;
  const items = [...problems, ...added].map((p) => [p, answer(row.method, p)]).filter(([, a]) => a);
  box.replaceChildren(
    el('h2', { textContent: row.method.name }),
    el('p', { textContent: `${row.method.says} Here is what that pupil writes.` }),
    el('ul', { className: 'work' }, ...items.map(([p, a]) => el('li', { className: a.right ? '' : 'wrong' },
      p.type === 'compare' ? `${p.a} ` : `${p.a} - ${p.b} = `,
      el('em', { textContent: a.given }),
      p.type === 'compare' ? ` ${p.b}` : '',
      el('span', { className: 'sr', textContent: a.right ? ' right' : ' wrong' })))),
  );
}

function render(fresh = false) {
  const { problems: all, unread } = parse($('input').value);
  const problems = all.slice(0, MAX);
  const rows = grade(problems).filter((r) => r.status !== 'na');
  const notes = [];
  if (unread.length) notes.push(`Could not read: ${unread.slice(0, 3).join(' | ')}${unread.length > 3 ? ` (+${unread.length - 3})` : ''}`);
  if (all.length > MAX) notes.push(`Only the first ${MAX} questions are checked.`);
  $('unread').textContent = notes.join(' ');

  const heading = (p, extra) => el('th', { scope: 'col', className: `q ${extra}` }, el('span', { textContent: write(p) }));
  const gap = (i) => (i ? 'added' : 'added gap');
  const head = el('tr', {}, el('th', { scope: 'col' }, el('span', { className: 'sr', textContent: 'Wrong method' })),
    ...problems.map((p) => heading(p, '')), el('th', { scope: 'col', textContent: 'Score' }),
    ...added.map((p, i) => heading(p, gap(i))), el('th', { scope: 'col', textContent: '' }));
  const body = rows.map((r) => {
    const extra = added.map((p) => answer(r.method, p));
    const now = extra.some((c) => c && !c.right) ? 'seen' : r.status;
    const pick = el('button', { type: 'button', textContent: r.method.name });
    pick.onclick = () => { picked = picked === r.method.id ? null : r.method.id; render(); };
    const tr = el('tr', {}, el('th', { scope: 'row' }, pick), ...r.cells.map((c) => mark(c, '')),
      el('td', { className: 'tally', textContent: `${r.right}/${r.asked}` }),
      ...extra.map((c, i) => mark(c, `${gap(i)}${fresh ? ' new' : ''}`)),
      el('td', {}, el('span', { className: `stamp ${now}`, textContent: STAMPS[now] })));
    tr.setAttribute('aria-selected', String(picked === r.method.id));
    return tr;
  });
  $('grid').replaceChildren(el('thead', {}, head), el('tbody', {}, ...body));

  const open = rows.filter((r) => r.status === 'blind' || r.status === 'untested');
  $('expose').disabled = !open.length || added.length > 0;
  const found = $('found');
  found.replaceChildren();
  if (added.length) {
    const n = added.length;
    found.append(`Set ${n === 1 ? 'this question' : `these ${n} questions`} and mark ${n === 1 ? 'it' : 'them'} apart from the score: `,
      ...added.map((p) => el('code', { textContent: write(p) })),
      el('small', { textContent: ' One miss here is the signal. Averaged into the total, it vanishes.' }));
  }
  headline(rows, problems.length);
  detail(rows, problems);
}

function load(name) {
  $('input').value = SAMPLES[name].join('\n');
  added = [];
  picked = null;
  for (const b of $('samples').children) b.setAttribute('aria-pressed', String(b.textContent === name));
  render();
}

for (const name of Object.keys(SAMPLES)) {
  const b = el('button', { type: 'button', textContent: name });
  b.onclick = () => load(name);
  $('samples').append(b);
}
$('input').oninput = () => {
  added = [];
  for (const b of $('samples').children) b.setAttribute('aria-pressed', 'false');
  render();
};
$('expose').onclick = () => {
  const { questions, missed } = expose(parse($('input').value).problems.slice(0, MAX));
  added = questions;
  render(true);
  if (missed.length) $('found').append(` No question of ours catches: ${missed.map((m) => m.name).join(', ')}.`);
};
load(Object.keys(SAMPLES)[0]);
