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
// --- celá kovárna bez prohlížeče ---
import data from '../design/predmety.json' with { type: 'json' };
import vydelky from '../design/vydelky.json' with { type: 'json' };
import { Smithy } from '../game/work/smithy.js';
import { Satchel } from '../game/items/satchel.js';
import { Assemble, stepsOf } from '../game/items/assemble.js';
import { measure } from '../ui/src/font.js';

function smithy(r) {
  const told = [], game = { run: r, heroMods: {}, player: {}, settings: {}, save() {} };
  const s = new Smithy({ game, run: r, stage: null, sound() {}, story: { reward() {}, applyMods() {} }, ui: { screen: 'hud', show() {}, talk() {} }, save() {}, close() {} });
  s.talk = id => told.push(id); return { s, told, go: t => { for (let i = 0; i < t * 60; i++) s.update(1 / 60); } };
}
function work({ s, go }) {
  for (let i = 0; i < 60 * 120 && !s.piece; i++) go(1 / 60);
  for (let i = 0; i < 60 * 120 && s.piece && !s.piece.done; i++) { const q = s.piece; if (q.heating) { if (q.heat > .95) q.hold(false); } else if (q.heat < .42) q.hold(true); else if (q.due !== null && q.due <= .012) s.hit(q.part.heavy); go(1 / 60); }
}
/** Složí kus: díly usadí v ose, řemen pustí na konci. */
function assemble({ s, go }) {
  for (let i = 0; i < 60 * 8 && !(s.panel instanceof Assemble); i++) go(1 / 60); const a = s.panel; assert.ok(a instanceof Assemble);
  for (let i = 0; i < 60 * 40 && a.step; i++) { if (a.step === 'omotka') { if (!a.held) s.press('interact', true); else if (a.wind >= .96) s.press('interact', false); } else if (a.miss < 2) s.press('interact', true); go(1 / 60); }
  assert.equal(a.step, null); assert.equal(a.score, 1);
}
test('pět mistrovských kusů dá Hromkovo kladivo, čtyři ještě ne', () => {
  const r = run(); Object.assign(r.today, { minutes: 600 }); r.today.flags.hromek = true; const k = smithy(r);
  for (let i = 1; i <= 5; i++) { r.today.minutes = 600; r.today.prace.dnes = 0; k.s.start('hrebiky'); work(k); k.go(5); assert.equal(r.today.prace.mistr.length, i); assert.equal(k.s.ownForge, i === 5); }
  assert.ok(k.told.includes('kovar.kladivo'));
});
test('vlastní kus: návrh, kování, kalení, oblečení a prodej', () => {
  const r = run(); r.today.minutes = 600; Object.assign(r.today.flags, { hromek: true, hromkovo_kladivo: true, ponk: true }); r.today.coins = 500; const k = smithy(r), { s, go } = k; go(1);
  s.toBench(); go(6); assert.ok(s.panel); s.panel.forge(); assert.ok(s.panel.note, 'bez surovin se nekove');
  for (const part of s.panel.parts.slice(1)) { s.panel.part = s.panel.parts.indexOf(part); for (let i = 0; i < 30; i++) s.panel.buy(); }
  assert.deepEqual(missing(r, s.panel.plan), []); assert.ok(r.today.coins < 500); s.panel.forge(); assert.equal(s.panel, null); assert.deepEqual(materials(r), []);
  work(k); for (let i = 0; i < 600 && s.quench?.heat > data.kaleni.zar; i++) go(1 / 60); assert.ok(s.quench); s.dunk(); assert.equal(s.quench.score, 1);
  assemble(k); go(1.5); assert.equal(itemsOf(r).length, 1); assert.equal(itemsOf(r)[0].kvalita > .95, true); go(1.5); s.panel.action('interact'); assert.equal(s.panel, null); assert.equal(heroWeapon(r).druh, 'mec');
  const was = r.today.coins; s.toSale(); s.panel.use(); assert.ok(r.today.coins > was); assert.equal(heroWeapon(r), null);
});
test('batoh ukáže všechno a prázdný nespadne', () => {
  const r = run(), open = () => new Satchel({ run: r, sound() {}, save() {}, onClose() {} }), empty = open(); for (const a of ['left', 'down', 'jump', 'interact']) empty.action(a);
  for (const id in MATERIALS) addMaterial(r, id); const b = open(); assert.equal(b.rows.slice(1).flat().length, Object.keys(MATERIALS).length); for (let i = 0; i < 5; i++) b.action('down'); assert.ok(b.chosen);
});
test('nové texty mají kam vést a vejdou se na obrazovku', () => {
  const all = { ...vydelky.dialogy, ...data.dialogy }; for (const [id, n] of Object.entries(data.dialogy)) for (const go of [n.do, ...(n.volby ?? []).map(v => v.do)].filter(Boolean)) assert.ok(go[0] === '@' || go in all, `${id} -> ${go}`);
  for (const m of Object.values(MATERIALS)) assert.ok(measure(`${m.popis} Hledej: ${m.kde}.`) < 460, m.nazev);
});
test('žhavý kus má tvar toho, co se kuje', async () => {
  const { hotShape } = await import('../game/items/hotiron.js'), seen = new Set();
  for (const id of [...Object.keys(TYPES), ...Object.keys(vydelky.kovarna.veci)]) { const s = hotShape(id); assert.ok(s.pix.d.some(Boolean), id); if (id !== 'kudla') { const key = s.pix.d.join(); assert.ok(!seen.has(key), id); seen.add(key); } }
  assert.ok(hotShape('helma').stand && hotShape('zbroj').stand);
});
test('skládání: chyba jen sníží známku, přetažený řemen povolí a nic se nezasekne', () => {
  let score = null; for (const typ of Object.keys(TYPES)) assert.ok(stepsOf(planFor(typ)).length >= 1, typ);
  const a = new Assemble({ sound() {} }, planFor('mec'), v => { score = v; }), go = t => { for (let i = 0; i < t * 60; i++) a.update(1 / 60); };
  go(.5); while (a.miss < 12) go(1 / 60); a.action('light'); assert.equal(a.slips, 1); assert.equal(a.step, 'rukojet');
  while (a.miss > 2) go(1 / 60); a.action('light'); assert.equal(a.step, 'omotka'); go(.3); a.action('light'); go(3); assert.equal(a.slips, 2); assert.equal(a.held, false); a.release('light');
  a.action('light'); go(.2); a.release('light'); assert.equal(a.step, 'omotka', 'brzké puštění nevadí'); a.action('light'); while (a.wind < .97) go(1 / 60); a.release('light'); go(1.2); assert.ok(score > .7 && score < 1); assert.equal(a.back(), false);
});
