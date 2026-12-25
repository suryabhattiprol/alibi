// Alibi's engine: run known wrong methods over a worksheet and see which ones it lets through.
// Numbers stay as strings and BigInts, never floats, so 0.30 keeps its zero.

export const BLIND_AT = 0.9;

const places = (s) => (s.split('.')[1] ?? '').length;
const scaled = (s, p) => {
  const [w, d = ''] = s.split('.');
  return BigInt((w || '0') + d.padEnd(p, '0'));
};
const sign = (x, y) => (x > y ? '>' : x < y ? '<' : '=');
export const trueCompare = (a, b) => {
  const p = Math.max(places(a), places(b));
  return sign(scaled(a, p), scaled(b, p));
};

const show = (n, p) => {
  if (!p) return String(n);
  const s = String(n).padStart(p + 1, '0');
  return `${s.slice(0, -p)}.${s.slice(-p)}`;
};
const columns = (a, b) => {
  const p = Math.max(places(a), places(b));
  const x = String(scaled(a, p)).padStart(p + 1, '0');
  const y = String(scaled(b, p)).padStart(x.length, '0');
  const digits = (s) => [...s].reverse().map(Number);
  return { p, A: digits(x), B: digits(y) };
};
const join = (ds, p) => show(BigInt([...ds].reverse().join('')), p);

const whole = (s) => BigInt(s.split('.')[0] || '0');
const tail = (s) => s.split('.')[1] ?? '';
const byWhole = (a, b, then) => (whole(a) !== whole(b) ? sign(whole(a), whole(b)) : then(tail(a), tail(b)));
const asInt = (s) => BigInt(s || '0');

export const trueSubtract = (a, b) => {
  const p = Math.max(places(a), places(b));
  return show(scaled(a, p) - scaled(b, p), p);
};
export const needsBorrow = (a, b) => {
  const { A, B } = columns(a, b);
  return A.some((x, i) => x < B[i]);
};
const borrowsFromZero = (a, b) => {
  const { A, B } = columns(a, b);
  let owed = 0;
  return A.some((x, i) => {
    const short = x - owed < B[i];
    owed = short ? 1 : 0;
    return short && A[i + 1] === 0;
  });
};
const columnwise = (rule) => (a, b) => {
  const { p, A, B } = columns(a, b);
  return join(A.map((x, i) => rule(x, B[i])), p);
};
const borrowSkipsZeros = (a, b) => {
  const { p, A, B } = columns(a, b);
  const out = [];
  for (let i = 0; i < A.length; i++) {
    if (A[i] < B[i]) {
      let j = i + 1;
      while (j < A.length && A[j] === 0) j++;
      if (j < A.length) A[j]--;
      A[i] += 10;
    }
    out.push(A[i] - B[i]);
  }
  // A digit can reach 10 or more after skipped zeros, so add by place value.
  return show(out.reduce((t, d, i) => t + BigInt(d) * 10n ** BigInt(i), 0n), p);
};
const ignorePointSubtract = (a, b) => {
  const x = BigInt(a.replace('.', '')), y = BigInt(b.replace('.', ''));
  return show(x > y ? x - y : y - x, places(a));
};

export const METHODS = [
  { id: 'wholenum', type: 'compare', name: 'Decimals are whole numbers', says: '0.45 beats 0.5, because 45 beats 5.',
    run: (a, b) => byWhole(a, b, (x, y) => sign(asInt(x), asInt(y))) },
  { id: 'longer', type: 'compare', name: 'Longer is bigger', says: 'More digits after the point means a bigger number.',
    run: (a, b) => byWhole(a, b, (x, y) => (x.length !== y.length ? sign(x.length, y.length) : sign(asInt(x), asInt(y)))) },
  { id: 'shorter', type: 'compare', name: 'Shorter is bigger', says: 'Tenths are bigger than hundredths, so fewer digits wins.',
    run: (a, b) => byWhole(a, b, (x, y) => (x.length !== y.length ? sign(y.length, x.length) : sign(asInt(x), asInt(y)))) },
  { id: 'wholeonly', type: 'compare', name: 'Only the front counts', says: 'Same number before the point, so they are equal.',
    run: (a, b) => sign(whole(a), whole(b)) },
  { id: 'nopoint', type: 'compare', name: 'The point is decoration', says: 'Drop the point, then compare.',
    run: (a, b) => sign(BigInt(a.replace('.', '')), BigInt(b.replace('.', ''))) },
  { id: 'flip', type: 'subtract', name: 'Take small from big', says: 'In each column, subtract the smaller digit from the bigger.',
    borrowing: true, run: columnwise((x, y) => Math.abs(x - y)) },
  { id: 'free', type: 'subtract', name: 'Borrowing is free', says: 'Add ten, but never take one from the next column.',
    borrowing: true, run: columnwise((x, y) => (x - y + 10) % 10) },
  { id: 'stuck', type: 'subtract', name: 'Stuck means zero', says: 'If the top digit is too small, write 0.',
    borrowing: true, run: columnwise((x, y) => Math.max(x - y, 0)) },
  { id: 'skip', type: 'subtract', name: 'Borrow past the zeros', says: 'Take one from the first non-zero digit and leave the zeros alone.',
    borrowing: true, run: borrowSkipsZeros },
  { id: 'align', type: 'subtract', name: 'Line up the last digits', says: 'Ignore where the point is and line digits up on the right.',
    decimals: true, run: ignorePointSubtract },
];

const NUM = String.raw`(\d{1,9}(?:\.\d{1,6})?|\.\d{1,6})`;
const SUB = new RegExp(`^${NUM}\\s*[-−–\\u2014]\\s*${NUM}\\s*(?:=\\s*[?_]*)?$`);
const CMP = new RegExp(`^${NUM}(?:\\s*(?:[?<>=○◯□☐,]|_+|vs\\.?|or|and)\\s*|\\s+)${NUM}\\s*\\??$`, 'i');
const tidy = (n) => (n.startsWith('.') ? `0${n}` : n).replace(/^0+(?=\d)/, '');

export function parse(text) {
  const problems = [], unread = [];
  for (const raw of String(text).split('\n')) {
    const line = raw.trim().replace(/^(?:\(\w{1,3}\)|q\s?\d{1,3}[.):]|\d{1,3}\)|\d{1,3}\.(?=\s)|[a-z][.)](?=\s))\s*/i, '').replace(/(?<![\d.,])([1-9]\d{0,2}),(?=\d{3}(?![\d,]))/g, '$1');
    if (!line) continue;
    let m = line.match(SUB);
    if (m) {
      const [a, b] = [tidy(m[1]), tidy(m[2])];
      if (trueCompare(a, b) === '<') unread.push(raw.trim());
      else problems.push({ type: 'subtract', a, b });
    } else if ((m = line.match(CMP))) {
      problems.push({ type: 'compare', a: tidy(m[1]), b: tidy(m[2]) });
    } else unread.push(raw.trim());
  }
  return { problems, unread };
}

export const write = (p) => (p.type === 'compare' ? `${p.a} ? ${p.b}` : `${p.a} - ${p.b}`);
export const truth = (p) => (p.type === 'compare' ? trueCompare(p.a, p.b) : trueSubtract(p.a, p.b));
const sameAnswer = (type, x, y) => (type === 'compare' ? x === y : trueCompare(x, y) === '=');

export function answer(method, p) {
  if (method.type !== p.type) return null;
  const decimal = places(p.a) > 0 || places(p.b) > 0;
  if ((method.type === 'compare' || method.decimals) && !decimal) return null;
  const given = method.run(p.a, p.b);
  return { given, right: sameAnswer(p.type, given, truth(p)) };
}

// Does any question ask for the skill this method gets wrong?
function asksFor(method, problems) {
  const subs = problems.filter((p) => p.type === 'subtract');
  if (method.id === 'skip') return subs.some((p) => borrowsFromZero(p.a, p.b));
  if (method.borrowing) return subs.some((p) => needsBorrow(p.a, p.b));
  const sameFront = problems.filter((p) => p.type === 'compare' && whole(p.a) === whole(p.b));
  if (method.id === 'longer' || method.id === 'shorter') return sameFront.some((p) => places(p.a) !== places(p.b));
  if (method.id === 'wholeonly') return sameFront.length > 0;
  if (method.id === 'align') return subs.some((p) => places(p.a) !== places(p.b));
  return true;
}

// status: blind (asked, and the method still scores 90% or more), seen (the sheet exposes it),
// untested (the skill is never asked for), na (no question it applies to).
export function grade(problems) {
  return METHODS.map((method) => {
    const cells = problems.map((p) => answer(method, p));
    const asked = cells.filter(Boolean).length;
    const right = cells.filter((c) => c?.right).length;
    let status = 'na';
    if (asked) status = !asksFor(method, problems) ? 'untested' : right / asked >= BLIND_AT ? 'blind' : 'seen';
    return { method, cells, asked, right, status };
  });
}

function candidates(problems) {
  const pool = [];
  if (problems.some((p) => p.type === 'compare')) {
    const tails = ['3', '30', '25', '8', '05', '4', '45', '7', '07', '62', '125', '600'];
    const values = [0, 3].flatMap((w) => tails.map((t) => `${w}.${t}`));
    for (const a of values) for (const b of values) if (a !== b) pool.push({ type: 'compare', a, b });
  }
  if (problems.some((p) => p.type === 'subtract')) {
    const tops = ['52', '70', '63', '304', '500', '402', '610', '523', '800', '1000', '4003'];
    const takes = ['7', '8', '26', '38', '47', '55', '129', '136', '248', '365', '1256'];
    for (const a of tops) for (const b of takes) if (BigInt(a) > BigInt(b)) pool.push({ type: 'subtract', a, b });
    if (problems.some((p) => p.type === 'subtract' && (places(p.a) || places(p.b)))) {
      for (const [a, b] of [['5.2', '1.45'], ['7', '2.6'], ['12.5', '3.25'], ['4.03', '1.5'], ['6.0', '2.37'], ['30.5', '4.25'], ['9.4', '0.58']]) {
        pool.push({ type: 'subtract', a, b });
      }
    }
  }
  return pool;
}

const caughtBy = (p, targets) => targets.reduce((mask, m, i) => (answer(m, p)?.right === false ? mask | (1 << i) : mask), 0);

// The fewest questions from our pool such that every method that got through gets at least one wrong.
export function expose(problems) {
  const targets = grade(problems).filter((g) => g.status === 'blind' || g.status === 'untested').map((g) => g.method);
  const groups = new Map();
  const asked = new Set(problems.map(write));
  for (const p of candidates(problems)) {
    const mask = caughtBy(p, targets);
    if (mask && !asked.has(write(p)) && !groups.has(mask)) groups.set(mask, p);
  }
  const bits = (n) => n.toString(2).replace(/0/g, '').length;
  const options = [...groups].sort((x, y) => bits(y[0]) - bits(x[0]));
  const reachable = options.reduce((u, [mask]) => u | mask, 0);
  const search = (size, from, covered) => {
    if (covered === reachable) return [];
    if (!size) return null;
    for (let i = from; i < options.length; i++) {
      const [mask, p] = options[i];
      if ((covered | mask) === covered) continue;
      const rest = search(size - 1, i + 1, covered | mask);
      if (rest) return [p, ...rest];
    }
    return null;
  };
  let questions = [];
  for (let size = 1; reachable && size <= targets.length; size++) {
    const found = search(size, 0, 0);
    if (found) { questions = found; break; }
  }
  return { questions, targets, missed: targets.filter((_, i) => !(reachable & (1 << i))) };
}

// Which wrong method best explains what one pupil wrote? answers[i] belongs to problems[i]; blank means skipped.
export function diagnose(problems, answers) {
  const given = problems.map((p, i) => {
    const text = String(answers[i] ?? '').trim();
    if (!text) return null;
    return { p, text, right: sameGiven(p.type, text, truth(p)) };
  });
  const wrong = given.filter((g) => g && !g.right).length;
  const marked = given.filter(Boolean).length;
  const matches = METHODS.map((method) => {
    let explains = 0, against = 0;
    for (const g of given) {
      const predicted = g && answer(method, g.p);
      if (!predicted || predicted.right) continue;
      if (!g.right && sameGiven(g.p.type, predicted.given, g.text)) explains++;
      else against++;
    }
    return { method, explains, against };
  }).filter((m) => m.explains > 0 && m.explains >= m.against)
    .sort((a, b) => b.explains - b.against - (a.explains - a.against));
  return { marked, wrong, matches };
}
const sameGiven = (type, x, y) => (type === 'compare' ? x === y : /^-?\d*\.?\d+$/.test(x) && trueCompare(x.replace(/^\./, '0.'), y) === '=');
