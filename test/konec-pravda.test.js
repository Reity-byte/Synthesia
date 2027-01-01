// Konec pro přání „Chci vědět, kdo jsem byl.“: střepy, ráno bez zvonu, souboj pod zvonem a tři konce.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { FINALE_MOVES } from '../core/data/finales.js';
import { UNBLOCKABLE } from '../art/motion.js';
import { TOLL } from '../art/scenes/city/zvonice.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods, nickname } from '../game/growth.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { DATA, stateOf } from '../game/endings/rules.js';
import { HANG, SHOW } from '../game/endings/pravda-show.js';

const KIND = 'kdozvoni', boss = v => v.game.enemies.find(e => e.kind === KIND), bell = v => v.game.bodies.find(b => b.kind === 'velkyzvon');
function visit(wish = 'strep') {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), said = [], ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift() {} } });
  const bark = story.bark.bind(story); story.bark = (who, text, ...r) => { said.push(text); return bark(who, text, ...r); };
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  const v = { game, ui, story, run, said, flags: () => game.run.today.flags, state: () => stateOf(game.run), has: id => game.props.some(p => p.id === id), use: id => { game.use(game.props.find(p => p.id === id)); run(.1); }, end: id => { ui.screen = 'hud'; story.go(id); run(.1); } };
  story.begin('normal'); game.run.keep.wish = wish; story.nextMorning('ohrada'); run(1); Object.assign(v.flags(), { papir: true, propustka: 'zvon', vpusten: true });
  return Object.assign(v, { go(id, x) { story.wilds.go(id, x); run(.5); return v; }, ready() { for (const k of DATA[wish].kroky) v.state().kroky[k.id] = 1; run(8); v.end('@finale_pravda_volno'); return v; } });
}
const upstairs = () => { const v = visit().ready().go('zvonice', 1180); v.end('@finale_pravda_nahoru'); v.run(1.6); return v; };
const fight = () => { const v = upstairs(); v.end('@finale_pravda_zacit'); return v; };

test('papír z vývěsky je první střep a šest střepů stačí', () => {
  const v = visit(); v.go('mestecko', 700); v.end('@finale_pravda_papir'); v.end('@finale_pravda_volno'); v.run(8); assert.ok(v.state().kroky.papir); assert.notEqual(v.state().stav, 'otevreno');
  for (const k of DATA.strep.kroky.slice(1, 6)) v.state().kroky[k.id] = 1; v.run(8); assert.equal(v.state().stav, 'otevreno'); assert.equal(v.ui.talk.start, 'konec.pravda.otevreno');
});
test('nahoru se bez otevřeného finále nedá a šňůra tam není', () => {
  const v = visit().go('zvonice', 1180); assert.ok(!v.has('snura')); assert.equal(TOLL.silent, false); v.end('@finale_pravda_nahoru'); assert.equal(v.game.level.id, 'zvonice'); v.go('rano', 330); assert.equal(v.game.level.id, 'zvonice');
  const other = visit('jilec').go('zvonice', 1180); assert.ok(!other.has('snura')); assert.equal(other.state().kroky.papir, undefined);
});
test('ráno bez zvonu: zvon mlčí, šňůra visí a Sestra Ticho mluví', () => {
  const v = visit().ready().go('zvonice', 1100); assert.equal(TOLL.silent, true); assert.ok(v.has('snura')); v.use('ticho'); assert.equal(v.ui.talk.start, 'konec.pravda.ticho'); v.end('@finale_pravda_psat'); assert.equal(v.ui.talk.start, 'mesto.ticho');
  v.end('@finale_pravda_volno'); v.use('snura'); assert.equal(v.ui.talk.start, 'konec.pravda.vstup'); v.go('trh', 2000); assert.equal(TOLL.silent, true, 'mlčí po celém městě');
});
test('nahoře čeká rozhovor, pak souboj', () => {
  const v = upstairs(); assert.equal(v.game.level.id, 'rano'); assert.equal(v.ui.talk.start, 'konec.pravda.pred'); assert.ok(v.has(KIND)); v.end('@finale_pravda_zacit'); assert.ok(boss(v)); assert.ok(!v.has(KIND)); assert.ok(bell(v));
});
test('zvon bere každého, kdo stojí uprostřed, a pak se zase zvedne', () => {
  const v = fight(), e = boss(v), b = bell(v), p = v.game.player, hits = []; v.game.bus.on('hit', h => h.move === 'zvonrana' && hits.push(h.target)); e.think = 99; e.x = 500; p.x = 470; const hp = e.hp; p.hp = p.maxHp = 400;
  assert.ok(b.swing(1, 4)); assert.ok(!b.swing(1, 4)); for (let i = 0; i < 200; i++) { e.think = 99; if (!hits.includes(e.id)) e.x = 500; if (!hits.includes('hero')) p.x = 470; v.run(1 / 60); }
  assert.ok(hits.includes('hero') && hits.includes(e.id), String(hits)); assert.ok(e.hp < hp); for (let i = 0; i < 360; i++) { e.think = 99; v.run(1 / 60); } assert.equal(b.state, 'hanging'); assert.ok(Math.abs(SHOW.len - HANG.rest) < 1); assert.ok(!b.dangerous);
});
test('zazvonění spustí zvon a každá třetina ukáže, kdo platí', () => {
  const v = fight(), e = boss(v); v.game.player.x = 300; e.strike('zvonit'); v.run(MOVES.zvonit.startup + .3); assert.notEqual(bell(v).state, 'hanging');
  e.hurtBy(Math.ceil(e.maxHp * .4), 'light1'); v.run(1.2); assert.equal(e.phase, 2); assert.equal(SHOW.paid, 1); e.hurtBy(Math.ceil(e.maxHp * .35), 'light1'); v.run(1.6); assert.equal(e.phase, 3); assert.equal(SHOW.paid, 2); assert.ok(v.said.some(s => s.startsWith('Znovu.')));
});
test('každá rána má čitelný nápřah', () => {
  for (const m of [...ENEMIES[KIND].attacks.map(a => a.move), 'zvonrana']) { assert.equal(MOVES[m], FINALE_MOVES[m], m); if (m !== 'zvonrana') assert.ok(MOVES[m].startup >= .42, m); assert.equal(UNBLOCKABLE.has(m), Boolean(MOVES[m].unblockable), m); }
});
test('prohra i rána zvonem jen omráčí, návrat to nestojí', () => {
  for (const by of ['soupeř', 'zvon']) {
    const v = fight(), { deaths } = v.game.run; if (by === 'zvon') { v.game.player.hp = 1; bell(v).swing(1, 4); for (let i = 0; i < 170 && v.game.player.hp > 0; i++) { boss(v).think = 99; boss(v).x = 680; v.game.player.x = 480; v.run(1 / 60); } assert.equal(v.game.player.hp, 0); } else { v.game.player.hp = 0; v.game.playerDefeated(boss(v)); }
    v.run(9); assert.equal(v.game.run.deaths, deaths, by); assert.equal(v.game.level.id, 'zvonice', by); assert.equal(v.ui.talk.start, 'konec.pravda.ko'); v.end('@finale_pravda_volno'); v.end('@finale_pravda_nahoru'); v.run(1.6); assert.equal(v.ui.talk.start, 'konec.pravda.znovu'); v.end('@finale_pravda_zacit'); assert.ok(boss(v));
  }
});
for (const jak of Object.keys(DATA.strep.konce)) test(`výhra a konec „${jak}“`, () => {
  const v = fight(), e = boss(v), before = heroMods(v.game.run); e.hp = 1; e.hurtBy(5, 'light1'); v.run(3); assert.equal(v.ui.talk.start, 'konec.pravda.vyhra'); assert.ok(!boss(v) && v.has(KIND));
  v.end(`@finale_pravda_${jak}`); v.run(4.5); assert.ok(v.story.activity instanceof Epilogue); v.story.activity.next(); v.story.activity?.next(); v.run(3);
  assert.ok(!v.story.activity); assert.equal(v.game.level.id, 'zvonice'); assert.ok(v.story.playing); assert.equal(v.state().jak, jak); assert.equal(TOLL.silent, false); assert.ok(v.game.gaze == null, 'kamera se vrátila');
  assert.ok(heroMods(v.game.run).maxHp > before.maxHp); assert.equal(nickname(v.game.run) === 'Ten, kdo zvoní', jak === 'lano'); v.use('snura'); assert.equal(v.ui.talk.start, 'konec.pravda.po'); v.end('@finale_pravda_volno');
  assert.equal(v.story.finale.returnLine() != null, jak === 'vratit'); v.said.length = 0; v.story.nextMorning('ohrada'); v.run(6); assert.equal(v.said.some(s => s.includes('Dneska jsem zvonil')), jak === 'lano');
});
