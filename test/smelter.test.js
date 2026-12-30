// Velká huť a nové tvary: recepty jdou splnit, tavba dá jakost podle ruky, nikdo nepřijde o suroviny a každý tvar je poznat.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/predmety.json' with { type: 'json' };
import sber from '../design/sber.json' with { type: 'json' };
import { createRun, startNextDay } from '../core/src/save.js';
import { measure } from '../ui/src/font.js';
import { offer } from '../game/gather/trade.js';
import { MATERIALS, TYPES, addMaterial, countOf, shapeKey, stackOf } from '../game/items/bag.js';
import { finished, kindName, nameOf, planFor, statLines, traitOf, traitsFrom } from '../game/items/plan.js';
import { drawBig, itemPix, materialPix } from '../game/items/art.js';
import { hotShape } from '../game/items/hotiron.js';
import { Smelter, buyGoods, goodsOf, goodsPrice, gradeOf, lacking } from '../game/items/smelter.js';
const run = (coins = 0, day = 1) => createRun({ difficulty: 'normal', today: { coins, day } }), DT = 1 / 60;
function hall(r) { const log = { done: 0 }, s = new Smelter({ game: { run: r, save() {}, settings: {} }, ui: { screen: 'hud', show() {} }, sound() {}, done() { log.done++; } }), go = (t, fn) => { for (let i = 0; i < t * 60; i++) { fn?.(); s.update(DT); } }; go(1); return { s, go, log }; }
const hold = (s, on) => { if (on !== s.held.has('interact')) s.action('interact', on); };

test('recepty jsou z toho, co ve světě je, a slitina se nevyplatí jen přeprodávat z police', () => {
  assert.equal(data.hut.slitiny.length, 6);
  for (const { id, z, zar } of data.hut.slitiny) { assert.equal(MATERIALS[id].druh, 'kov'); for (const k in z) assert.ok(k in MATERIALS, k); assert.ok(zar > .3 && zar < .95); }
  for (const id of data.hut.zbozi) assert.ok(Math.max(...sber.poptavka.co.map((_, d) => offer(id, 2, d))) < goodsPrice(id), id);
  for (const t of Object.values(data.hut.rec).flat()) assert.ok(measure(t) < 420, t);
});
test('zboží z karavany: tři různé věci, po koupi pryč, druhý den nové', () => {
  const r = run(500), before = goodsOf(r); assert.equal(new Set(before).size, 3); assert.deepEqual(goodsOf(run(0)), before);
  assert.ok(buyGoods(run(1), before[0], () => {}).chybi > 0); buyGoods(r, before[0], n => { r.today.coins += n; }); assert.equal(r.today.coins, 500 - goodsPrice(before[0])); assert.equal(countOf(r, before[0]), 1); assert.equal(goodsOf(r)[0], null); assert.equal(buyGoods(r, before[0], () => {}), null);
  startNextDay(r); assert.ok(goodsOf(r).every(Boolean)); const seen = new Set(); for (let d = 1; d < 40; d++) goodsOf(run(0, d)).forEach(id => seen.add(id)); assert.equal(seen.size, data.hut.zbozi.length);
});
test('klidná ruka odlije čistý kov, bez surovin se netaví', () => {
  const r = run(), { s, go } = hall(r); s.press('interact', true); assert.equal(s.state, 'pick'); assert.equal(lacking(r, s.recipe).length, 2);
  addMaterial(r, 'ruda_zelezo', 3); addMaterial(r, 'drevo_dub', 1); const { minutes } = r.today; s.press('interact', true); assert.equal(s.state, 'heat'); assert.equal(countOf(r, 'ruda_zelezo'), 0); assert.equal(r.today.minutes, minutes + data.hut.minut);
  go(12, () => s.state === 'heat' && hold(s, s.heat < s.job.r.zar)); assert.equal(s.state, 'pour'); go(6, () => s.state === 'pour' && hold(s, s.level < .92)); assert.deepEqual(stackOf(r, 'slit_ocel'), [0, 0, 2]); go(5); assert.equal(s.state, 'pick');
});
test('odbytá práce a odchod uprostřed dají chatrný kov, nikdy nic', () => {
  for (const how of ['nic', 'odchod']) {
    const r = run(), { s, go, log } = hall(r); addMaterial(r, 'ruda_med', 2); addMaterial(r, 'ruda_stribro', 1); s.press('right', true); s.press('interact', true); go(1);
    if (how === 'odchod') { s.back(); assert.equal(log.done, 1); } else { go(14, () => s.state === 'heat' && hold(s, true)); s.held.clear(); go(8, () => s.state === 'pour' && hold(s, true)); s.back(); }
    assert.deepEqual(stackOf(r, 'slit_zvon'), [2, 0, 0], how);
  }
  assert.deepEqual([gradeOf(1, 1), gradeOf(.6, .6), gradeOf(.1, .2)], [3, 2, 1]);
});
test('každý druh má dva tvary a každý vypadá jinak ve výhni, v batohu i na ponku', () => {
  const hot = new Set(), icon = new Set(), big = new Set(); let n = 0;
  for (const [typ, t] of Object.entries(TYPES)) {
    assert.equal(Object.keys(t.tvary).length, 2, typ); assert.ok(t.tvary.zaklad);
    for (const tvar of Object.keys(t.tvary)) { n++; const plan = { ...planFor(typ), tvar: tvar === 'zaklad' ? null : tvar }, px = []; hot.add(hotShape(shapeKey(plan)).pix.d.join()); icon.add(itemPix(plan).d.join()); drawBig((x, y, c) => px.push(x | 0, y | 0, c), plan); big.add(px.join()); if (tvar !== 'zaklad') assert.ok(statLines(t.tvary[tvar].staty).length, tvar); }
  }
  assert.equal(n, 20); for (const set of [hot, icon, big]) assert.equal(set.size, n);
});
test('jména se skloňují podle tvaru a vlastnosti sedí k surovině', () => {
  const item = (typ, tvar, extra = {}, q = 1) => finished({ ...planFor(typ), tvar, dily: { ...planFor(typ).dily, ...extra } }, q);
  assert.equal(nameOf(item('kopi', 'trojzubec', { cepel: 'ruda_zelezo' })), 'Železný trojzubec'); assert.match(kindName({ nazev: 'epick' }, item('dyky', 'srpove')), /^epické/); assert.match(kindName({ nazev: 'epick' }, item('kosa', null)), /^epická/);
  for (const [id, m] of Object.entries(MATERIALS)) { assert.ok(materialPix(id).d.some(Boolean), id); for (const v of m.vlastnosti ?? []) assert.ok(data.znaky[m.znak].moznosti.some(q => q.id === v), v); }
  for (const id of ['mince_mrtveho', 'pecet', 'slit_krvava', 'slit_svecene']) { const part = MATERIALS[id].druh === 'kov' ? 'cepel' : 'ozdoba', k = item('mec', null, { [part]: id }); assert.equal(k.znak, MATERIALS[id].znak); assert.ok(traitsFrom(id).includes(traitOf(k)), id); }
});
