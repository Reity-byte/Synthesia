// Co umí rudy: každý efekt opravdu něco udělá ve skutečném souboji jádra a nic se nerozbije bez nich.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { measure } from '../ui/src/font.js';
import { MATERIALS, TYPES, addItem, equip } from '../game/items/bag.js';
import { finished, optionsFor, planFor } from '../game/items/plan.js';
import { NUM, effectsOf } from '../game/items/ores.js';
import { bindGear, oresOf, wearGear } from '../game/items/index.js';
import { yard } from '../game/levels.js';
const DT = 1 / 60, BASE = { maxHp: 100, damage: 1, heavy: 1, guardCut: .7, dodgeInvuln: 1, earlyTelegraph: 0 };
/** Hrdina s danými rudami proti skutečným soupeřům, kteří jen stojí. */
function arena({ zbran, telo, hlava, ozdoba = null }, foes = [30], kind = 'jira') {
  const y = yard({}), game = new Game({ level: { ...y, entities: [...y.entities.filter(e => e.type !== 'enemy' && e.type !== 'npc'), ...foes.map((d, i) => ({ type: 'enemy', kind, id: `f${i}`, x: 30 + i * 2, y: 13 }))] }, storage: memoryStorage(), seed: 5 });
  game.newRun('easy'); game.run.today.minutes = 700; bindGear(game); const input = new Input(), p = game.player, log = [];
  const put = (typ, main, extra = {}) => { const plan = planFor(typ); Object.assign(plan.dily, { [typ === 'mec' ? 'cepel' : 'plat']: main, ...extra }); equip(game.run, addItem(game.run, finished(plan, .7)).id); };
  if (zbran || ozdoba) put('mec', zbran ?? 'ruda_zelezo', { ozdoba }); if (telo) put('zbroj', telo); if (hlava) put('helma', hlava);
  Object.assign(game.heroMods, BASE); const dress = () => { Object.assign(game.heroMods, BASE); wearGear(game); }; dress(); game.enemies.forEach((e, i) => { e.x = p.x + foes[i]; e.awake = true; }); p.facing = 1;
  for (const n of ['ore', 'hit', 'enemy.died']) game.bus.on(n, e => log.push([n, e]));
  const go = (s, fn) => { for (let i = 0; i < s * 60; i++) { game.enemies.forEach(e => { e.think = 9; }); fn?.(); game.step(input, DT); } };
  const hit = (w = .45) => { input.press('light'); go(.05); input.release('light'); go(w); };
  go(.05); return { game, input, p, log, go, hit, dress, foe: game.enemies[0], fx: k => log.filter(([n, e]) => n === 'ore' && e.kind === k).length, blows: () => log.filter(([n, e]) => n === 'hit' && e.who === 'hero').map(([, e]) => e.damage) };
}
const M = { damage: 20 };

test('každá nová ruda má efekt pro zbraň i zbroj a text se vejde', () => {
  const ores = Object.entries(MATERIALS).filter(([, m]) => m.efekt); assert.equal(ores.length, 19); assert.equal(new Set(ores.map(([, m]) => m.efekt.id)).size, 19);
  for (const [id, m] of ores) for (const t of [m.efekt.zbran, m.efekt.zbroj]) assert.ok(t && measure(`Zbraň: ${t}`) < 450 && measure(`${m.efekt.nazev}: ${t}`) < 450, id);
  for (const id of ['drevo_borovice', 'drevo_javor', 'drevo_zeleznik']) assert.ok(optionsFor('mec', 'rukojet').includes(id)); for (const id of ['rubin', 'safir', 'smaragd', 'topaz', 'ametyst']) assert.ok(optionsFor('helma', 'ozdoba').includes(id));
});
test('bez rud se nic nemění', () => {
  const a = arena({ zbran: 'ruda_zelezo', telo: 'ruda_zelezo' }); assert.deepEqual(effectsOf(a.game.run), { zbran: {}, zbroj: {} }); assert.equal(a.game.heroMods.taken, null); assert.equal(a.game.heroMods.against(a.foe, M, { weapon: {}, name: 'x' }), 1); a.hit(); assert.ok(a.blows().length); assert.equal(a.log.filter(([n]) => n === 'ore').length, 0);
});
test('sirná zapálí a pálí dál, ledová zpomalí, oboje vyprchá', () => {
  const a = arena({ zbran: 'ruda_sirna' }); a.hit(.1); const { hp } = a.foe; assert.ok(a.foe.burn); a.go(4); assert.ok(a.foe.hp < hp, 'oheň ubírá'); assert.equal(a.foe.burn, null); assert.ok(a.fx('horeni') >= 3);
  const b = arena({ zbran: 'ruda_ledova' }); b.hit(.1); assert.ok(b.foe.chill); b.go(.2); assert.ok(b.foe.rate < .8); b.go(3); assert.equal(b.foe.chill, null); assert.ok(b.foe.rate >= 1);
});
test('cínová: každá čtvrtá rána o polovinu víc', () => {
  const { game, foe } = arena({ zbran: 'ruda_cin' }), o = oresOf(game), say = () => game.bus.emit('hit', { who: 'hero', target: 'f0', damage: 5, weapon: {}, x: 0, y: 0 }), by = []; for (let i = 0; i < 8; i++) { by.push(o.power(foe, M, { weapon: {}, name: 'l' })); say(); } assert.deepEqual(by, [1, 1, 1, 1.5, 1, 1, 1, 1.5]);
});
test('bouřková přeskočí na dalšího, sopečná bouchne při porážce a řetěz se zastaví', () => {
  const a = arena({ zbran: 'ruda_blesk' }, [30, 90]), two = a.game.enemies[1], { hp } = two; for (let i = 0; i < 5; i++) a.game.bus.emit('hit', { who: 'hero', target: 'f0', damage: 20, weapon: {}, x: 0, y: 0 }); assert.equal(two.hp, hp - 12); assert.equal(a.fx('blesk'), 1);
  const b = arena({ zbran: 'ruda_sopecna' }, [30, 60, 90]); for (const e of b.game.enemies) e.hp = 5; b.foe.hurtBy(99, 'x'); assert.ok(b.game.enemies.every(e => e.dead)); assert.equal(b.fx('vybuch'), 3); b.go(1);
});
test('rtuťová po úskoku, dračí v těžkém, solná na nestvůry', () => {
  const a = arena({ zbran: 'ruda_rtutova' }), pow = (g, m = M, name = 'l') => oresOf(g.game).power(g.foe, m, { weapon: {}, name }); assert.equal(pow(a), 1); a.game.bus.emit('dodge', {}); assert.equal(pow(a), NUM.uskok); a.go(2); assert.equal(pow(a), 1);
  const b = arena({ zbran: 'ruda_draci' }); assert.equal(pow(b), 1); assert.equal(pow(b, { damage: 20, heavy: true }), NUM.drak);
  const c = arena({ zbran: 'ruda_solna' }, [30], 'goblin'); assert.equal(pow(c), NUM.sul);
});
test('měsíční v noci a pod zemí, sluneční ve dne', () => {
  for (const [id, day, dark] of [['ruda_mesicni', 1, NUM.noc], ['ruda_slunecni', NUM.noc, 1]]) { const a = arena({ zbran: id }), pow = () => oresOf(a.game).power(a.foe, M, { weapon: {}, name: 'l' }); assert.equal(pow(), day); a.game.run.today.minutes = 1300; assert.equal(pow(), dark); a.game.run.today.minutes = 700; a.game.level.place = 'stola'; assert.equal(pow(), dark); }
});
test('krevel léčí, srdce hory roste do poloviny a ráno začne znovu', () => {
  const a = arena({ zbran: 'ruda_krevel' }); a.p.hp = 50; a.foe.hurtBy(999, 'x'); assert.equal(a.p.hp, 50 + NUM.krev);
  const b = arena({ zbran: 'ruda_srdce' }), pow = () => oresOf(b.game).power(b.foe, M, { weapon: {}, name: 'l' }); b.game.run.today.hora = 2; assert.ok(Math.abs(pow() - 1.1) < 1e-9); b.game.run.today.hora = 99; assert.equal(pow(), 1.5);
});
test('zbroj: tlumí, oplácí a hora schytá celou ránu', () => {
  const hurt = (a, damage = 20) => { const { hp } = a.p; a.game.hitstop = 0; a.p.invulnT = 0; a.p.setState('free'); a.game.actors = [a.p, a.foe]; const m = { damage, knock: [100, 0], stun: .1, hitstop: 0 }; Object.assign(a.foe, { attack: { move: m, name: 'x', hit: new Set(), phase: 'active' } }); a.foe.facing = -1; Object.defineProperty(a.foe, 'hitbox', { configurable: true, get: () => a.p.hurtbox }); a.game.step(a.input, DT); delete a.foe.hitbox; a.foe.attack = null; return hp - a.p.hp; };
  const plain = hurt(arena({ telo: 'ruda_zelezo' })); assert.ok(plain > 5);
  const tin = arena({ telo: 'ruda_cin' }); assert.equal(hurt(tin), plain / 2); assert.equal(hurt(tin), plain);
  assert.ok(hurt(arena({ telo: 'ruda_draci' })) < plain); assert.ok(hurt(arena({ telo: 'ruda_draci', hlava: 'ruda_draci' })) < hurt(arena({ telo: 'ruda_draci' })));
  const s = arena({ telo: 'ruda_sirna' }); hurt(s); assert.ok(s.foe.burn); const l = arena({ telo: 'ruda_ledova' }); hurt(l); assert.ok(l.foe.chill);
  const v = arena({ telo: 'ruda_sopecna' }); hurt(v); assert.equal(v.fx('vybuch'), 1);
  const h = arena({ telo: 'ruda_srdce' }); h.go(.1); assert.ok(h.p.ward); assert.equal(hurt(h), 0); assert.ok(!h.p.ward); assert.equal(hurt(h), plain); h.go(NUM.stit + 1); assert.ok(h.p.ward);
});
test('magnetovec láme, olovo drží na nohou, mech hojí jen v klidu', () => {
  const a = arena({ zbran: 'ruda_magnet', telo: 'ruda_magnet' }); assert.equal(a.game.heroMods.breaks, NUM.tah); assert.ok(a.game.heroMods.guardWear < 1); assert.equal(arena({ telo: 'ruda_olovo' }).game.heroMods.planted, .5);
  const b = arena({ zbran: 'ruda_mechova' }); b.p.hp = 40; b.go(5); assert.equal(b.p.hp, 40, 'v boji ne'); b.game.enemies.forEach(e => { e.awake = false; e.x += 900; }); b.go(6, () => b.game.enemies.forEach(e => { e.awake = false; })); assert.ok(b.p.hp > 41 && b.p.hp < 45);
});
test('safír a ametyst mění kouzla, sundáním vše zmizí', () => {
  const a = arena({ ozdoba: 'safir' }); a.game.heroMods.magic = { max: 3, power: 1 }; wearGear(a.game); assert.equal(a.game.heroMods.magic.max, 4); const b = arena({ ozdoba: 'ametyst' }); b.game.heroMods.magic = { max: 3, power: 1 }; wearGear(b.game); assert.equal(b.game.heroMods.magic.power, NUM.klid);
  a.game.run.today.batoh.nosi = {}; a.game.heroMods.magic = { max: 3, power: 1 }; wearGear(a.game); assert.equal(a.game.heroMods.magic.max, 3);
});
