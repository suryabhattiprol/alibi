import test from 'node:test';
import assert from 'node:assert/strict';
import { METHODS, parse, grade, expose, answer, truth, write, trueCompare } from '../src/engine.js';
import { SAMPLES } from '../src/samples.js';

const by = Object.fromEntries(METHODS.map((m) => [m.id, m]));
const cmp = (a, b) => ({ type: 'compare', a, b });
const sub = (a, b) => ({ type: 'subtract', a, b });
const sheet = (name) => parse(SAMPLES[name].join('\n')).problems;
const caught = (p) => ['wholenum', 'longer', 'shorter', 'wholeonly', 'nopoint'].filter((id) => !answer(by[id], p).right);

test('two demo questions split the five comparison methods as checked', () => {
  assert.deepEqual(caught(cmp('0.3', '0.30')), ['wholenum', 'longer', 'shorter', 'nopoint']);
  assert.deepEqual(caught(cmp('0.3', '0.25')), ['wholenum', 'longer', 'wholeonly', 'nopoint']);
});

test('0.3 equals 0.30', () => assert.equal(trueCompare('0.3', '0.30'), '='));

test('wrong subtraction methods give the expected wrong answers', () => {
  assert.equal(by.flip.run('52', '37'), '25');
  assert.equal(by.free.run('52', '37'), '25');
  assert.equal(by.stuck.run('52', '37'), '20');
  assert.equal(truth(sub('403', '128')), '275');
  assert.notEqual(by.skip.run('403', '128'), '275');
  assert.equal(truth(sub('5.2', '1.45')), '3.75');
});

test('parser reads common forms and never drops a line silently', () => {
  const { problems, unread } = parse('1. 0.3 ? 0.25\n2) 52 − 37 = ___\n.5 vs .45\n1,000 - 1\nwhat is this\n3 - 9\n\n0.4 0.04');
  assert.deepEqual(problems.map(write), ['0.3 ? 0.25', '52 - 37', '0.5 ? 0.45', '1000 - 1', '0.4 ? 0.04']);
  assert.deepEqual(unread, ['what is this', '3 - 9']);
});

test('common worksheet formats are read, decimal commas are not misread', () => {
  const { problems, unread } = parse('(1) 52 - 37\n(a) 0.45 ? 0.5\nQ1. 52 \u2014 37\n0.45 \u2610 0.5\n0.45 or 0.5?\n0,125 - 0,050');
  assert.deepEqual(problems.map(write), ['52 - 37', '0.45 ? 0.5', '52 - 37', '0.45 ? 0.5', '0.45 ? 0.5']);
  assert.deepEqual(unread, ['0,125 - 0,050']);
});

test('the sample quiz scores 20/21 for a student who reads decimals as whole numbers', () => {
  const g = grade(sheet('Decimals quiz')).find((x) => x.method.id === 'wholenum');
  assert.equal(`${g.right}/${g.asked}`, '20/21');
});

test('two added questions expose all five comparison methods', () => {
  const out = expose(sheet('Decimals quiz'));
  assert.equal(out.targets.length, 5);
  assert.equal(out.questions.length, 2);
  assert.equal(out.missed.length, 0);
});

test('length habits are never asked when every pair has the same length', () => {
  const g = grade(sheet('Hundredths practice'));
  for (const id of ['longer', 'shorter']) assert.equal(g.find((x) => x.method.id === id).status, 'untested');
});

test('a good sheet has no blind spots', () => {
  assert.equal(grade(parse('0.45 ? 0.5\n0.3 ? 0.30\n2.7 ? 2.65\n0.8 ? 0.75\n1.05 ? 1.5\n4.2 ? 4.19').problems).filter((g) => g.status === 'blind').length, 0);
});

test('a sheet with no borrowing is untested, not blind', () => {
  const g = grade([sub('57', '23'), sub('88', '41')]);
  assert.ok(g.filter((x) => x.method.borrowing).every((x) => x.status === 'untested'));
  assert.equal(grade([sub('52', '27')]).find((x) => x.method.id === 'skip').status, 'untested');
  assert.equal(grade([sub('402', '128')]).find((x) => x.method.id === 'skip').status, 'seen');
});

test('search finds the same size as brute force on seeded random sheets', () => {
  let seed = 7;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const tails = ['3', '30', '25', '8', '05', '4', '45', '7', '07', '62', '125', '600'];
  const pool = [0, 3].flatMap((w) => tails.map((t) => `${w}.${t}`));
  const pairs = pool.flatMap((a) => pool.filter((b) => b !== a).map((b) => cmp(a, b)));
  for (let n = 0; n < 50; n++) {
    const problems = Array.from({ length: 3 + rand(8) }, () => cmp(`${rand(9)}.${rand(99)}`, `${rand(9)}.${rand(99)}`));
    const { questions, targets, missed } = expose(problems);
    const left = targets.filter((m) => !missed.includes(m));
    const have = new Set(problems.map(write));
    const masks = [...new Set(pairs.filter((p) => !have.has(write(p))).map((p) => left.reduce((k, m, i) => (answer(m, p).right ? k : k | (1 << i)), 0)))];
    const full = (1 << left.length) - 1;
    let reach = new Set([0]), size = 0;
    while (!reach.has(full)) { reach = new Set([...reach].flatMap((r) => masks.map((m) => r | m))); size++; }
    assert.equal(questions.length, size);
    for (const m of left) assert.ok(questions.some((q) => !answer(m, q).right));
  }
});

test('hand-worked decimal subtractions', () => {
  const all = (a, b) => Object.fromEntries(['flip', 'free', 'stuck', 'skip', 'align'].map((id) => [id, by[id].run(a, b)]));
  assert.equal(truth(sub('5', '0.25')), '4.75');
  assert.deepEqual(all('5', '0.25'), { flip: '5.25', free: '5.85', stuck: '5.00', skip: '3.85', align: '20' });
  assert.equal(truth(sub('4.3', '1.25')), '3.05');
  assert.deepEqual(all('4.3', '1.25'), { flip: '3.15', free: '3.15', stuck: '3.10', skip: '3.05', align: '8.2' });
});
