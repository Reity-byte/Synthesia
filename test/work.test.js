import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/vydelky.json' with { type: 'json' };
import { Piece, gradeOf, payFor } from '../game/work/forge.js';
import { FIELDS, Memory, debtOf, fieldOf, maxStake, nudge, overdue, rollFor, settle } from '../game/work/dice.js';

import { Ledger, buyAt, newsOf, partOf, priceOf } from '../game/work/trade.js';

const { veci, znamky } = data.kovarna, DT = 1 / 120;
/** Odková kus s danou chybou v taktu a vrátí známku. */
function forge(spec, { error = 0, lazy = false, um = 1 } = {}) {
  const p = new Piece(spec, { um }); p.hold(true);
  for (let i = 0; i < 120 * 200 && !p.done; i++) {
    if (p.heating) { if (p.heat > .95) p.hold(false); } else if (p.heat < .4) p.hold(true);
    p.update(DT);
    if (p.due !== null && p.due <= error && !p.heating) p.strike(!lazy && p.part.heavy);
  }
  assert.ok(p.done, 'kus se dá dokončit'); return { p, grade: gradeOf(p.quality, znamky) };
}
test('přesné kování dá mistrovský kus, nedbalé horší', () => {
  for (const spec of Object.values(veci)) {
    assert.equal(forge(spec).grade.id, 'mistr'); assert.equal(forge(spec, { error: .11 }).grade.id, 'dobre');
    assert.notEqual(forge(spec, { lazy: true }).grade.id, 'mistr');
  }
});
test('bušení naslepo nic nevydělá', () => {
  const p = new Piece(veci.hrebiky); p.heat = 1;
  for (let i = 0; i < 120 * 60 && !p.done; i++) { p.update(DT); if (i % 14 === 0) p.strike(false); if (p.heat < .4) p.heat = 1; }
  assert.equal(payFor(veci.hrebiky, gradeOf(p.quality, znamky)), 0);
});
test('studené železo se nedá kovat a přepálené kazí kus', () => {
  const p = new Piece(veci.hrebiky); assert.equal(p.strike().result, 'cold');
  p.hold(true); for (let i = 0; i < 400; i++) p.update(DT); assert.ok(p.burnt > .5);
});
test('Um rozšiřuje okno pro úder', () => {
  const p = new Piece(veci.nuz, { um: 6 }), q = new Piece(veci.nuz);
  for (const x of [p, q]) { x.heat = 1; while (x.update(DT) !== 'tap'); for (let i = 0; i < (x.beat - .175) / DT; i++) x.update(DT); }
  assert.notEqual(p.strike(true).result, 'off'); assert.equal(q.strike(true).result, 'off');
});
test('dům má na všech polích stejnou výhodu', () => {
  for (const f of FIELDS) { let sum = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) sum += settle(f, 1, [a, b]); assert.equal(sum, -6); }
});
test('hody jsou poctivé, den se opakuje stejně', () => {
  const count = { pod: 0, sedm: 0, nad: 0 }; for (let i = 0; i < 36000; i++) count[fieldOf(rollFor(i * 31, i % 40, i % 9))]++;
  assert.ok(Math.abs(count.sedm - 6000) < 400 && Math.abs(count.pod - 15000) < 600, JSON.stringify(count));
  const run = { deaths: 0, keep: {}, today: { day: 2, flags: {} } }, m = new Memory(run, () => .3), first = m.roll(0);
  m.see(0, first); assert.equal(m.recall(0), null);
  run.deaths = 1; assert.deepEqual(new Memory(run).recall(0), first); assert.deepEqual(new Memory(run).roll(0), first);
  run.today.day = 3; assert.equal(new Memory(run).recall(0), null);
});
test('šťouchnutí pomůže, jen když stačí jedno oko', () => {
  assert.equal(fieldOf(nudge([3, 3], 'sedm')), 'sedm'); assert.deepEqual(nudge([6, 6], 'pod'), [6, 6]); assert.equal(fieldOf(nudge([6, 1], 'pod')), 'pod');
});
test('sázku omezuje kapsa hráče i domu a dluh roste', () => {
  assert.equal(maxStake('sedm', 50, 11, 10), 2); assert.equal(maxStake('pod', 4, 40, 10), 4);
  const today = { day: 5, flags: { dluh_domu: { castka: 15, splatno: 3 } } };
  assert.equal(debtOf(today, data.herna), 21); assert.ok(overdue(today)); assert.equal(debtOf({ day: 1, flags: {} }, data.herna), 0);
});
test('rozhovory vedou vždycky někam', () => {
  const at = Object.keys(data.dialogy);
  for (const [id, n] of Object.entries(data.dialogy)) for (const go of [n.do, ...(n.volby ?? []).map(v => v.do)].filter(Boolean)) assert.ok(go[0] === '@' || at.includes(go), `${id} -> ${go}`);
});

test('trh: bez zpráv se prodělává, se zprávou i se vzpomínkou vydělává', () => {
  const R = data.trh, ids = Object.keys(R.zbozi); let blind = 0, told = 0, known = 0;
  for (let i = 0; i < 4000; i++) {
    const news = newsOf(i, 3, R), gain = id => priceOf(i, 3, 1, id, R) - buyAt(priceOf(i, 3, 0, id, R));
    blind += gain(ids[i % 4]); if (news.smer > 0) told += gain(news.zbozi); known += Math.max(0, ...ids.map(gain));
  }
  assert.ok(blind < 0, `naslepo ${blind}`); assert.ok(told > 0, `podle zpráv ${told}`); assert.ok(known > told, `se vzpomínkou ${known}`);
});
test('trh si po smrti pamatuje jen to, co hrdina zažil', () => {
  const run = { deaths: 0, keep: {}, today: { day: 4 } }, l = new Ledger(run, () => .5); l.see(0); l.see(1); assert.equal(l.recall(0), null);
  run.deaths = 1; assert.equal(new Ledger(run).recall(0), 1); assert.equal(new Ledger(run).recall(1), null);
  assert.equal(partOf(719, data.trh.casti), 0); assert.equal(partOf(720, data.trh.casti), 1);
});
