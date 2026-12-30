import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, die, startNextDay } from '../core/src/save.js';
import { MATERIALS, RARITIES, TYPES, addMaterial, countOf, equip, equipped, gearStats, heroWeapon, itemsOf, materials, removeItem, stackOf, takeMaterial } from '../game/items/bag.js';
import { finished, forecast, gather, inGender, make, missing, nameOf, needs, optionsFor, planFor, planOf, statLines, worthCoins } from '../game/items/plan.js';

const run = () => createRun({ difficulty: 'normal' });
const sword = (cepel, rukojet, omotka, ozdoba = null) => ({ typ: 'mec', dily: { cepel, rukojet, omotka, ozdoba, latka: null } });
const order = RARITIES.map(r => r.id), tier = (plan, q, pure) => finished(plan, q, { pure }).rarita;

test('suroviny drží jakost a nikdy nejdou pod nulu', () => {
  const r = run(); addMaterial(r, 'kel', 2, 1); addMaterial(r, 'kel', 1, 3);
  assert.deepEqual(stackOf(r, 'kel'), [2, 0, 1]); assert.equal(takeMaterial(r, 'kel', 4), null); assert.equal(countOf(r, 'kel'), 3);
  assert.deepEqual(takeMaterial(r, 'kel', 2, { best: true }), [3, 1]); assert.equal(takeMaterial(r, 'kel', 1, { jakost: 3 }), null);
  assert.deepEqual(takeMaterial(r, 'kel'), [1]); assert.deepEqual(materials(r), []);
  assert.throws(() => addMaterial(r, 'toString')); assert.throws(() => addMaterial(r, 'nesmysl'));
});
test('smrt vrátí batoh na ráno, návrh zůstane v hlavě', () => {
  const r = run(); addMaterial(r, 'jantar'); startNextDay(r); addMaterial(r, 'jantar', 5); r.keep.navrh = planFor('katana'); die(r);
  assert.equal(countOf(r, 'jantar'), 1); assert.equal(planOf(r).typ, 'katana');
});
test('každý typ jde navrhnout, ukovat a obléct', () => {
  for (const typ of Object.keys(TYPES)) {
    const r = run(), plan = planFor(typ); for (const [id, n] of Object.entries(needs(plan))) addMaterial(r, id, n);
    assert.deepEqual(missing(r, plan), []); const pure = gather(r, plan); assert.equal(pure, 2); assert.deepEqual(materials(r), []);
    const item = make(r, plan, .95, pure); equip(r, item.id); assert.equal(equipped(r, TYPES[typ].misto).id, item.id);
    assert.ok(worthCoins(item) > 0 && statLines(item.staty).length); for (const part in TYPES[typ].dily) assert.ok(optionsFor(typ, part).length > 1);
    assert.equal(Boolean(heroWeapon(r)), TYPES[typ].misto === 'zbran'); removeItem(r, item.id); assert.equal(equipped(r, TYPES[typ].misto), null); assert.equal(itemsOf(r).length, 0);
  }
});
test('bez surovin se nic nevezme', () => { const r = run(), p = planFor('mec'); addMaterial(r, 'ruda_zelezo', 2); assert.equal(gather(r, p), null); assert.equal(countOf(r, 'ruda_zelezo'), 2); });
test('každá rarita je dosažitelná a ruka rozhoduje', () => {
  const basic = sword('ruda_zelezo', 'drevo_jasan', 'kuze_srnec');
  assert.equal(tier(basic, .5), 'common'); assert.equal(tier(basic, .95), 'uncommon');
  assert.equal(tier(sword('ruda_stribro', 'paroh', 'kuze_kanec', 'jantar'), .95), 'rare');
  assert.equal(tier(sword('ruda_modra', 'drevo_tis', 'kozesina_vlci', 'krystal_many'), .95), 'epic');
  assert.equal(tier(sword('ruda_nocni', 'paroh_bily', 'kozesina_vlci', 'krystal_many'), .95), 'legendary');
  assert.equal(tier(sword('ruda_hvezdna', 'paroh_bily', 'kozesina_vlci', 'oko_draci'), .95), 'mythical');
  const best = sword('kost_zeber', 'paroh_bily', 'kozesina_vlci', 'oko_draci'); assert.equal(tier(best, .98, 3), 'godly'); assert.notEqual(tier(best, .8), 'godly');
  for (let q = 0, was = 0; q <= 1; q += .05) { const now = order.indexOf(tier(best, q)); assert.ok(now >= was); was = now; }
  const [low, high] = forecast(best); assert.ok(order.indexOf(low.id) <= order.indexOf(high.id));
});
test('aura je od epic, u ní vždycky', () => {
  assert.equal(finished(sword('ruda_modra', 'drevo_tis', 'kozesina_vlci'), .5).aura, null);
  assert.equal(finished(sword('ruda_modra', 'drevo_tis', 'kozesina_vlci', 'krystal_many'), .95).aura, 'duch');
});
test('prokletý kus dává i bere, svatý platí na nestvůry', () => {
  const day = d => finished(sword('ruda_modra', 'drevo_tis', 'kozesina_vlci', 'strep_proklety'), .95, { day: d }), seen = new Set();
  for (let d = 1; d < 30; d++) { const k = day(d); assert.equal(k.znak, 'cursed'); assert.deepEqual(k, day(d)); seen.add(k.vlastnost); const v = Object.values(k.staty); assert.ok(v.some(x => x > 0) && v.some(x => x < 0)); } assert.equal(seen.size, 3);
  const holy = finished(sword('ruda_stribro', 'paroh', 'kuze_kanec', 'zvonek_svaty'), .95); assert.equal(holy.znak, 'holy'); assert.ok(holy.staty.proti_nestvuram > 1);
});
test('vybavení se sčítá a holé ruce nemění nic', () => {
  const r = run(); assert.deepEqual(gearStats(r), { poskozeni: 1, rychlost: 1, otres: 1, kryt: 0, zdravi: 0, vysati: 0, proti_nestvuram: 1 }); assert.equal(heroWeapon(r), null);
  const a = make(r, planFor('zbroj'), .95), b = make(r, planFor('helma'), .95); equip(r, a.id); equip(r, b.id); assert.equal(gearStats(r).zdravi, a.staty.zdravi + b.staty.zdravi);
});
test('jména se skloňují', () => {
  assert.equal(inGender('Stříbrn', 'f'), 'Stříbrná'); assert.equal(inGender('Noční', 'm'), 'Noční');
  assert.equal(nameOf(planFor('katana')), 'Měděná katana'.replace('Měděná', inGender(MATERIALS[planFor('katana').dily.cepel].prid, 'f'))); assert.equal(nameOf(planFor('dyky')), 'Železné dýky');
});
