// Konec Panství: obrana vlastních dveří. Jádro, příběh i systémy města jsou skutečné.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { RADA_ENEMIES, RADA_MOVES } from '../core/data/rada.js';
import { UNBLOCKABLE } from '../art/motion.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods, nickname } from '../game/growth.js';
import { PEOPLE as PEOPLE_IDS, found } from '../game/guild/rules.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { DATA, stateOf } from '../game/endings/rules.js';
import { DEFENCE as S, WAVES, peopleOf } from '../game/endings/panstvi.js';

const d = DATA.klic;
function visit({ guild = false } = {}) {
  const storage = memoryStorage(), game = new Game({ level: alley(), storage, seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift() {} } });
  const run = (s, each) => { for (let t = 0; t < s; t += 1 / 60) { each?.(); let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  const v = { game, ui, story, run, flags: () => game.run.today.flags, state: () => stateOf(game.run), has: id => game.props.some(p => p.id === id), use: id => { game.use(game.props.find(p => p.id === id)); run(.1); }, end: id => { ui.screen = 'hud'; story.go(id); run(.1); }, foes: () => game.enemies.filter(e => !e.dead), safe: () => { game.player.hp = game.player.maxHp; } };
  story.begin('normal'); game.run.keep.wish = 'klic'; story.nextMorning('ohrada'); run(1); Object.assign(v.flags(), { papir: true, propustka: 'zvon', vpusten: true });
  if (guild) { const g = game.run.today; g.coins = 9999; found(game.run, 'Zkušební'); game.run.today.cech.lide.push(...['a', 'b', 'c'].map((_, i) => ({ id: guild[i], nalada: 60, zkus: 0, spolu: 0, uspechy: {} }))); }
  return v;
}
const open = o => { const v = visit(o); for (const k of d.kroky) v.state().kroky[k.id] = 1; v.run(8); assert.equal(v.ui.talk.start, 'konec.panstvi.otevreno'); v.end('@finale_panstvi_volno'); v.story.wilds.go('zvonice', 1700); v.run(.5); return v; };
const defend = o => { const v = open(o); v.end('@finale_panstvi_boj'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.panstvi.pred'); v.end('@finale_panstvi_zacit'); return v; };
/** Porazí všechny, kdo přijdou, až do konce vlny. */
const clear = v => { const { wave } = S; for (let i = 0; i < 40 && S.on && S.wave === wave && S.rest <= 0; i++) v.run(.5, () => { v.safe(); for (const e of v.foes()) e.hurtBy(9999, 'light1'); }); };

test('lidé a klíče se počítají z cechu a podniků, kroky se opravdu splní', () => {
  const v = visit(); assert.equal(peopleOf(v.game.run), 0); v.flags().venek_memo = { ...v.flags().venek_memo, dum: { ma: true }, prace: { podniky: { stanek: { druh: 'x', stupen: 1, lide: 2, vybrano: 1, otevreno: 1 } } } };
  assert.equal(peopleOf(v.game.run), 2); v.run(2); assert.ok('dum' in v.state().kroky); assert.ok(!('lide' in v.state().kroky));
});
test('před domem stojí radní, na dveřích visí list; bez otevřeného finále se tam nejde', () => {
  const v = open(); assert.ok(v.has('olovnice') && v.has('list')); v.use('list'); assert.equal(v.ui.talk.start, 'konec.panstvi.list'); v.end('@finale_panstvi_volno'); v.use('olovnice'); assert.equal(v.ui.talk.start, 'konec.panstvi.radni');
  const u = visit(); u.story.wilds.go('prah', 440); u.run(.5); assert.equal(u.game.level.id, 'zvonice'); assert.ok(!u.has('olovnice'));
});
test('zřízenec dojde ke dveřím a zatluče plombu; rána ho přeruší', () => {
  const v = defend(); v.game.player.x = 300; v.run(7, v.safe); assert.ok(S.seals >= 1, `plomb ${S.seals}`);
  const e = v.foes().find(q => q.kind === 'zrizenec'); e.setState('free'); e.attack = null; e.strike('plomba'); const n = S.seals; v.game.bus.emit('hit', { target: e.id, who: 'hero', move: 'light1', x: e.x, strength: .3 }); assert.equal(e.state, 'stagger'); assert.equal(S.seals, n);
});
test('pátá plomba: dům je zapečetěný, hrdina žije a zkusí to znovu od téže vlny', () => {
  const v = defend(), { deaths } = v.game.run; clear(v); assert.ok(S.rest > 0); v.run(7); assert.equal(S.wave, 1); v.run(60, () => { v.safe(); if (S.on) v.game.player.x = 230; }); assert.equal(v.ui.talk.start, 'konec.panstvi.zapeceteno'); assert.ok(!v.foes().length);
  v.end('@finale_panstvi_ven'); v.run(1); assert.equal(v.game.level.id, 'zvonice'); assert.equal(v.game.run.deaths, deaths); assert.equal(v.state().stav, 'otevreno'); assert.equal(v.state().vlna, 1);
  v.end('@finale_panstvi_boj'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.panstvi.znovu'); v.end('@finale_panstvi_zacit'); assert.equal(S.wave, 1); assert.equal(S.seals, 0); v.run(1); assert.ok(v.foes().length);
});
test('v oddechu jde plomby strhnout a ulice pomůže', () => {
  const v = defend(); S.seals = 4; clear(v); v.run(.2); assert.ok(v.has('plomby')); v.use('plomby'); assert.equal(S.seals, 3); v.run(2); assert.equal(S.seals, 1); v.use('plomby'); v.run(.1); assert.ok(!v.has('plomby'));
});
test('omráčený hrdina se probudí na prahu', () => {
  const v = defend(); v.run(1); v.game.player.hp = 0; v.game.playerDefeated(v.foes()[0]); v.run(9); assert.equal(v.game.level.id, 'zvonice'); assert.equal(v.ui.talk.start, 'konec.panstvi.ko'); assert.equal(v.state().pokusu, 1);
});
test('kdo neumí bojovat, zůstane doma', () => { const v = defend({ guild: ['vit', 'vit', 'vit'] }); assert.equal(S.mates.length, 0); });
test('lidé z cechu přijdou bránit dům', () => { const v = defend({ guild: Object.keys({ ...PEOPLE_IDS }) }); assert.equal(S.mates.length, 2); v.run(3, v.safe); assert.ok(v.has('prah_0')); });

const toBoss = v => { for (let i = 0; i < 3; i++) { clear(v); v.run(7.5, v.safe); } assert.equal(v.ui.talk.start, 'konec.panstvi.nastup'); v.end('@finale_panstvi_radni'); return v.foes().find(e => e.kind === 'olovnice'); };
test('radní volá zřízence a nakonec jde plombovat sám', () => {
  const v = defend(), e = toBoss(v); assert.ok(e); e.think = 99; e.hurtBy(Math.ceil(e.maxHp * .4), 'light1'); v.run(3, v.safe); assert.equal(e.phase, 2); assert.equal(v.foes().filter(q => q.kind === 'zrizenec').length, 2);
  for (const q of v.foes()) if (q !== e) q.hurtBy(9999, 'light1'); e.hurtBy(Math.ceil(e.maxHp * .34), 'light1'); v.game.player.x = 230; v.run(4, v.safe); assert.equal(e.phase, 3); assert.ok(e.errand || S.seals, 'pochůzka'); v.run(14, v.safe); assert.ok(S.seals >= 1);
});
for (const jak of Object.keys(d.konce)) test(`výhra a konec „${jak}“`, () => {
  const v = defend(), e = toBoss(v), before = heroMods(v.game.run), name = nickname(v.game.run); e.hp = 1; e.hurtBy(5, 'light1'); v.run(3); assert.equal(v.ui.talk.start, 'konec.panstvi.vyhra'); v.end(`@finale_panstvi_${jak}`); v.run(4); const a = v.story.activity; assert.ok(a instanceof Epilogue); assert.equal(v.state().jak, jak); a.next(); a.next(); v.run(3);
  assert.ok(!v.story.activity); assert.equal(v.game.level.id, 'zvonice'); assert.ok(v.story.playing); assert.equal(v.has('deska'), jak === 'klic'); assert.equal(v.has('stul'), jak === 'dokoran'); assert.equal(v.has('olovnice'), jak === 'soused');
  assert.ok(heroMods(v.game.run).maxHp > before.maxHp); assert.equal(nickname(v.game.run), { klic: 'Pán Zvonice', soused: name, dokoran: 'Ten, co nezamyká' }[jak]);
  const { coins } = v.game.run.today; v.story.nextMorning('ohrada'); v.run(2); assert.equal(v.game.run.today.coins - coins, { klic: 20, soused: 10, dokoran: 0 }[jak]);
});
test('osm mužů, rány mají nápřah a vlastní jména', () => {
  assert.equal(WAVES.flat().length, 8);
  for (const [k, m] of Object.entries(RADA_MOVES)) { assert.equal(MOVES[k], m, k); assert.ok(m.startup >= .42, k); assert.equal(UNBLOCKABLE.has(k), Boolean(m.unblockable), k); }
  for (const k of Object.keys(RADA_ENEMIES)) for (const a of ENEMIES[k].attacks) assert.ok(MOVES[a.move], `${k} ${a.move}`);
});
