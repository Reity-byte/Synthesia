// Konec pro Dílo: tři nemožné látky, kování ve třech taktech, souboj o hřeb a co po něm zůstane. Jádro i příběh jsou skutečné.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { FINALE_MOVES } from '../core/data/finales.js';
import { ARENA_MOVES } from '../core/data/arena.js';
import { WILD_MOVES } from '../core/data/wild.js';
import { SCHOOL_MOVES } from '../core/data/schools.js';
import { UNBLOCKABLE } from '../art/motion.js';
import { drawBrus } from '../art/brus.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods } from '../game/growth.js';
import { addMaterial, countOf, equipped, itemsOf } from '../game/items/bag.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { dataOf, doneCount, stateOf } from '../game/endings/rules.js';
import { DILO } from '../game/endings/dilo.js';
import { Masterwork, STAGES, gradeAt, recharge } from '../game/endings/dilo-forge.js';
import { SHOW } from '../game/endings/dilo-show.js';

function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); v.each?.(); } };
  const v = { game, ui, story, run, state: () => stateOf(game.run), has: id => game.props.some(p => p.id === id), use: id => { game.use(game.props.find(p => p.id === id)); run(.1); }, end: id => { ui.screen = 'hud'; story.go(id); run(.1); }, foe: () => game.enemies.find(e => e.kind === 'brus'),
    start(stuff = true) { story.begin('normal'); game.run.keep.wish = 'hrebik'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); if (stuff) for (const id of Object.values(DILO.MINE)) addMaterial(game.run, id); return v; },
    ready() { for (const k of dataOf(game.run).kroky) v.state().kroky[k.id] = 1; run(8); return v; },
    go(id, x) { ui.screen = 'hud'; story.free(); story.wilds.go(id, x); run(1.5); return v; },
    /** Před souboj bez kování. */
    fight(more = {}) { v.start().ready(); v.end('@finale_dilo_volno'); Object.assign(v.state(), { ukuto: true, kvalita: .9 }, more); v.go('vyhen', 330); v.end('@finale_dilo_zacit'); v.foe().think = 99; return v; } };
  return v;
}

test('kování: čtrnáct úderů ve třech taktech, srdce bije nepravidelně', () => {
  const m = new Masterwork(), beats = new Set(); let strikes = 0;
  for (let t = 0; t < 200 && !m.done; t += 1 / 120) { const { piece } = m; if (piece.heating ? piece.heat > 1 : piece.heat < .4) m.hold(!piece.heating); m.update(1 / 120); if (!m.done && m.piece.tapped && m.piece.due <= 0) { if (m.at === 1) beats.add(m.piece.beat); assert.equal(m.strike(m.piece.part.heavy).result, 'perfect'); strikes++; } }
  assert.ok(m.done); assert.equal(strikes, 14); assert.equal(m.parts.length, 14); assert.equal(beats.size, 2); assert.ok(m.quality > .95); assert.equal(gradeAt(m.quality), 2); assert.ok(recharge(1) < recharge(.4));
});
test('kroky poznají látky z batohu a Brus doplní, co chybí: na dluh jednou, pak za peníze', () => {
  const v = visit().start(false); addMaterial(v.game.run, 'ruda_hvezdna'); v.run(3); assert.ok('hvezda' in v.state().kroky); assert.equal(doneCount(v.game.run), 1);
  v.state().kroky.ruka = 1; v.go('kovarny', 500); assert.ok(v.has('brus') && v.has('vyhen')); v.use('brus'); assert.equal(v.ui.talk.start, 'konec.dilo.brus.ulice'); assert.equal(v.story.vars().dilo_chybi, 'kost');
  v.end('@finale_dilo_dluh'); v.end('@finale_dilo_dluh'); assert.equal(countOf(v.game.run, 'kost_zeber'), 1); assert.ok(v.state().dluh);
  v.game.run.today.coins = 100; v.end('@finale_dilo_koupit'); assert.equal(countOf(v.game.run, 'ruda_srdce'), 0); v.game.run.today.coins = 700; v.end('@finale_dilo_koupit'); assert.equal(countOf(v.game.run, 'ruda_srdce'), 1); assert.equal(v.game.run.today.coins, 50);
});
test('do výhně se nedostane, kdo nemá otevřeno, a bez látek se nekove', () => {
  const v = visit().start(false); v.go('vyhen', 330); assert.equal(v.game.level.place, 'kovarny'); v.use('vyhen'); assert.equal(v.ui.talk.start, 'konec.dilo.vyhen');
  v.end('@finale_dilo_volno'); v.ready(); v.end('@finale_dilo_volno'); v.use('vyhen'); assert.equal(v.ui.talk.start, 'konec.dilo.chybi'); v.end('@finale_dilo_volno'); v.end('@finale_dilo_vejit'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.dilo.pred'); v.end('@finale_dilo_kovat'); assert.equal(v.ui.talk.start, 'konec.dilo.chybi');
});
test('ve výhni: odejít se dá bez ztráty, ukutý hřeb spotřebuje látky a přijde Brus', () => {
  const v = visit().start().ready(); v.end('@finale_dilo_volno'); v.end('@finale_dilo_vejit'); v.run(1.5); v.end('@finale_dilo_kovat'); const key = (a, d = true) => v.story.wilds.input(a, d); v.run(1); assert.ok(DILO.S.work);
  key('interact'); assert.equal(DILO.S.work, null); assert.equal(countOf(v.game.run, 'kost_zeber'), 1); v.end('@finale_dilo_kovat');
  v.each = () => { const m = DILO.S.work; if (!m || m.wait) return; const { piece } = m; if (piece.heating ? piece.heat > 1 : piece.heat < .4) key('guard', !piece.heating); else if (piece.tapped && piece.due <= .02) key(piece.part.heavy ? 'heavy' : 'light'); };
  for (let i = 0; i < 90 && DILO.S.work; i++) v.run(1); v.each = null; assert.ok(v.state().ukuto); assert.ok(v.state().kvalita > .8, v.state().kvalita); assert.equal(countOf(v.game.run, 'kost_zeber'), 0);
  v.run(7); assert.equal(v.ui.talk.start, 'konec.dilo.brus'); v.end('@finale_dilo_zacit'); assert.ok(v.foe());
});
test('tahy jsou čitelné, mají vlastní jména a každý se dá nakreslit', () => {
  for (const a of ENEMIES.brus.attacks) { const m = MOVES[a.move]; assert.ok(FINALE_MOVES[a.move], a.move); assert.ok(!(a.move in ARENA_MOVES || a.move in WILD_MOVES || a.move in SCHOOL_MOVES), a.move); assert.ok(m.startup >= .42, a.move); assert.equal(UNBLOCKABLE.has(a.move), Boolean(m.unblockable), a.move); for (const phase of ['startup', 'active', 'recovery']) for (const progress of [0, .5, 1]) assert.ok(drawBrus({ anim: a.move, phase, progress, t: 1, vx: 0 }).buf); }
  for (const anim of ['idle', 'walk', 'run', 'hurt', 'stagger', 'dead', 'talk', 'fall']) assert.ok(drawBrus({ anim, t: 1, vx: 0, nail: 1 }).buf);
});
test('těžký úder do žhavého hřebu Bruse srazí, pak se musí čekat na žár', () => {
  const v = visit().fight(), e = v.foe(), p = v.game.player, swing = move => v.game.bus.emit('swing', { who: 'hero', move, x: p.x }); p.x = 450; p.facing = 1; e.x = 400; SHOW.zar = 1; const { hp } = e;
  swing('light1'); assert.equal(e.hp, hp); swing('heavy'); assert.ok(e.hp < hp); assert.equal(e.state, 'stagger'); assert.equal(SHOW.zar, 0); const now = e.hp; swing('heavy'); assert.equal(e.hp, now); v.run(10.5); assert.equal(SHOW.zar, 1);
  e.x = 250; swing('heavy'); assert.equal(e.hp, now, 'příliš daleko');
});
test('kleště: rána je přeruší, jinak má Brus hřeb a sílu, dokud ho nepustí', () => {
  const v = visit().fight(), e = v.foe(), { might } = e; e.strike('uchop'); v.run(.5); v.game.bus.emit('hit', { target: e.id, move: 'light1', x: e.x }); assert.equal(e.state, 'stagger'); assert.equal(SHOW.kde, 'kovadlina');
  e.setState('free'); e.attack = null; e.think = 99; v.game.player.x = 700; e.strike('uchop'); v.run(2.2); assert.equal(SHOW.kde, 'brus'); assert.ok(e.might > might); e.think = 99; e.staggerNow('zkouska', 1); v.run(1.2); assert.equal(SHOW.kde, 'kovadlina'); assert.equal(e.might, might);
  const d = visit().fight({ dluh: true }); assert.ok(d.foe().might > might); assert.equal(d.foe().attack?.name ?? d.foe().queued, 'uchop');
});
test('porážka jen omráčí, hřeb zůstane ukutý', () => {
  const v = visit().fight(), { deaths } = v.game.run; v.game.player.hp = 0; v.game.playerDefeated(v.foe()); v.run(9); assert.equal(v.game.run.deaths, deaths); assert.equal(v.game.level.place, 'kovarny'); assert.equal(v.ui.talk.start, 'konec.dilo.ko'); assert.ok(v.state().ukuto);
  v.end('@finale_dilo_volno'); v.end('@finale_dilo_vejit'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.dilo.znovu'); v.end('@finale_dilo_zacit'); assert.ok(v.foe());
});
for (const jak of ['drzi', 'sto', 'hrot']) test(`konec „${jak}“: obraz, odměna a město po něm`, () => {
  const v = visit().fight(), e = v.foe(), before = heroMods(v.game.run); e.hp = 1; e.hurtBy(5, 'light1'); v.run(3); assert.equal(v.ui.talk.start, 'konec.dilo.vyhra'); v.end(`@finale_dilo_${jak}`); v.run(5); const a = v.story.activity; assert.ok(a instanceof Epilogue); assert.equal(v.state().jak, jak); assert.equal(SHOW.write, 1);
  a.next(); a.next(); v.run(3); assert.ok(!v.story.activity); assert.equal(v.game.level.place, 'kovarny'); assert.ok(v.story.playing && v.has('brus')); v.use('brus'); assert.equal(v.ui.talk.start, 'konec.dilo.brus.po'); const after = heroMods(v.game.run); assert.ok(after.maxHp > before.maxHp || after.damage > before.damage);
  const own = itemsOf(v.game.run).filter(k => k.jmeno === 'Poslední hřeb'); assert.equal(own.length, jak === 'hrot' ? 1 : 0); if (jak === 'hrot') assert.equal(equipped(v.game.run).jmeno, 'Poslední hřeb');
  v.end('@finale_dilo_volno'); v.end('@finale_dilo_vejit'); v.run(1.5); assert.equal(v.game.level.place, 'vyhen'); v.use('kovar'); assert.equal(v.ui.talk.start, 'konec.dilo.kovar_po'); v.end('@finale_dilo_volno');
  const { coins } = v.game.run.today; v.story.nextMorning('ohrada'); assert.equal(v.game.run.today.coins - coins >= 12, jak === 'sto');
});
