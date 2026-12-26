import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = await readFile(new URL('../docs/slaygebra/questions.js', import.meta.url), 'utf8');
const Slay = new Function(`${src}; return Slay;`)();
const bare = (h) => h.replace(/<\/?i>/g, '');
const every = function* () { for (const [t, ls] of Object.entries(Slay.topics)) for (const [l, gs] of Object.entries(ls)) for (let i = 0; i < gs.length; i++) for (let k = 0; k < 300; k++) yield [Slay.make(t, l, i), `${t} ${l} ${i}`]; };

test('every question is well formed and has exactly one right answer', () => {
  for (const [q, at] of every()) {
    const s = `${at}: ${JSON.stringify(q)}`;
    assert.ok(Number.isFinite(q.ans) && q.ans > 0, s);
    assert.ok(q.steps.length > 0 && !/NaN|undefined|Infinity/.test(JSON.stringify(q)), s);
    assert.ok(q.oops.every(([v]) => !Slay.right(q, v)), s);
    if (q.opts) {
      assert.equal(q.opts.filter((o) => Slay.right(q, o.v)).length, 1, s);
      assert.ok(q.opts.length >= 2 && new Set(q.opts.map((o) => o.h)).size === q.opts.length, s);
    } else assert.ok(Slay.right(q, Slay.parse(q.ans)), s);
  }
});
test('the sums shown really have the answer given', () => {
  let n = 0;
  for (const [q, at] of every()) {
    if (!q.sum) continue;
    const js = bare(q.sum).replace(/<span[^>]*><b>(.+?)<\/b><b>(.+?)<\/b><\/span>/g, '($1/$2)').replace(/−/g, '-').replace(/×/g, '*').replace(/²/g, '**2').replace(/(\d)(x|\()/g, (m, a, b) => `${a}*${b}`);
    if (js.includes('y')) { const [S, D] = js.match(/= (\d+)/g).map((v) => +v.slice(2)); assert.equal((S + D) / 2, q.ans, at); }
    else { const [l, r] = js.split('=').map((e) => new Function('x', `return ${e}`)(q.ans)); assert.ok(Math.abs(l - (r ?? q.ans)) < 1e-9, `${at}: ${js} with ${q.ans}`); }
    n++;
  }
  assert.ok(n > 3000);
});
test('a round has five different questions', () => {
  for (const t in Slay.topics) for (const l in Slay.topics[t]) for (let i = 0; i < 100; i++) {
    const r = Slay.round(t, l);
    assert.equal(r.length, 5, `${t} ${l}`);
  }
  for (let i = 0; i < 100; i++) assert.equal(Slay.round('finale', 'hard').filter(Boolean).length, 5);
});
test('reads answers the way people type them', () => {
  for (const [s, v] of [['12', 12], [' 4,5 ', 4.5], ['1,080', 1080], ['3/4', 0.75], ['25%', 25], ['£40', 40], ['36π cm²', 36], ['90°', 90], ['.5', 0.5]]) assert.equal(Slay.parse(s), v, s);
  for (const s of ['', 'yass', '1/0', '1.2.3', '-']) assert.ok(Number.isNaN(Slay.parse(s)), s);
});
