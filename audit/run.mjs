// Grades every selected set with src/engine.js. Run: node audit/run.mjs
// Reads the git-ignored cache (rebuild it with: python3 -I audit/extract.py) and writes results.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { parse, grade, needsBorrow, METHODS } from '../src/engine.js';

const here = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(here(p), 'utf8'));

function score(set) {
  const { problems, unread } = parse(set.lines.join('\n'));
  const own = problems.filter((p) => p.type === set.topic);
  const methods = {};
  for (const g of grade(own)) {
    if (g.method.type === set.topic) methods[g.method.id] = { right: g.right, asked: g.asked, status: g.status };
  }
  const out = { id: set.id, topic: set.topic, items: own.length, unread: unread.length, methods };
  if (set.topic === 'subtract') out.borrowingItems = own.filter((p) => needsBorrow(p.a, p.b)).length;
  return out;
}

function totals(sets, topic) {
  const out = {};
  for (const m of METHODS.filter((x) => x.type === topic)) {
    const t = { sets: 0, blind: 0, seen: 0, untested: 0, na: 0 };
    for (const s of sets.filter((x) => x.topic === topic)) {
      t.sets++;
      t[s.methods[m.id].status]++;
    }
    out[m.id] = t;
  }
  return out;
}

const summary = (sets) => ({
  sets: { compare: sets.filter((s) => s.topic === 'compare').length, subtract: sets.filter((s) => s.topic === 'subtract').length },
  items: sets.reduce((n, s) => n + s.items, 0),
  compare: totals(sets, 'compare'),
  subtract: totals(sets, 'subtract'),
  noBorrowingSets: sets.filter((s) => s.topic === 'subtract' && s.borrowingItems === 0).map((s) => s.id),
});

const sets = read('cache/items.json').map(score);
const extra = existsSync(here('cache/beyond_cap.json')) ? read('cache/beyond_cap.json').map(score) : [];
const results = { summary: summary(sets), sets, beyondCap_notInHeadline: { summary: summary(extra), sets: extra } };
writeFileSync(here('results.json'), `${JSON.stringify(results, null, 1)}\n`);
console.log(JSON.stringify(results.summary));
console.log(JSON.stringify(results.beyondCap_notInHeadline.summary));
for (const s of [...sets, ...extra]) {
  console.log(s.id, s.items, 'unread', s.unread, 'borrow', s.borrowingItems ?? '-', Object.entries(s.methods).map(([k, v]) => `${k}:${v.right}/${v.asked}:${v.status}`).join(' '));
}
