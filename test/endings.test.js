// Konce podle přání: cesta k finále, jeho otevření, souboj o jméno a co po něm zůstane. Jádro i příběh jsou skutečné.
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
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { questsOf } from '../game/quests.js';
import { aimsOf } from '../game/aims.js';
import { heroMods, nickname, whoState } from '../game/growth.js';
import { known } from '../game/bonuses.js';
import { ENDINGS } from '../game/endings/index.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { WHOLE } from '../game/endings/visions.js';
import { DATA, doneCount, stateOf } from '../game/endings/rules.js';
import { SHOW } from '../game/endings/slava-show.js';
import { mightOf, worth } from '../game/endings/slava.js';
import { NODES } from '../game/wilds/places.js';
import { inForm } from '../art/look.js';
import { TALK } from '../ui/src/style.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { measure, textPixels } from '../ui/src/font.js';
import { VISIONS } from '../ui/src/visions.js';

function visit(wish = 'jilec', storage = memoryStorage()) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input(), gifts = [], ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift: (title, lines) => gifts.push([title, ...lines]) } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  const v = { game, ui, story, run, storage, gifts, flags: () => game.run.today.flags, state: () => stateOf(game.run), has: id => game.props.some(p => p.id === id), use: id => { game.use(game.props.find(p => p.id === id)); run(.1); }, end: id => { ui.screen = 'hud'; story.go(id); run(.1); } };
  return Object.assign(v, { begin() { story.begin('normal'); game.run.keep.wish = wish; story.nextMorning('ohrada'); run(1); Object.assign(v.flags(), { papir: true, propustka: 'zvon', vpusten: true }); return v; },
    /** Splní všechno, co finále chce, a počká, až si toho příběh všimne. */
    ready() { for (const k of DATA[wish].kroky) v.state().kroky[k.id] = 1; run(8); return v; } });
}
const atStage = () => { const v = visit().begin().ready(); v.end('@finale_slava_volno'); v.story.wilds.go('trh', 2200); v.run(.5); v.end('@finale_slava_boj'); v.run(1.5); return v; };
const fight = () => { const v = atStage(); v.end('@finale_slava_zacit'); return v; };

test('data konců drží tvar: kroky, místa, dialogy, bonusy a texty se vejdou', () => {
  const keys = new Set(['kdo', 'text', 'kdyz']);
  for (const [wish, d] of Object.entries(DATA)) {
    assert.ok(VISIONS[wish] && WHOLE[wish]); assert.ok(ENDINGS.some(e => e.wish === wish && e.data === d)); assert.ok(d.treba <= d.kroky.length); assert.ok(NODES[d.finale.place]);
    for (const k of d.kroky) { assert.ok(NODES[k.place], k.id); assert.ok(k.x < NODES[k.place].width, k.id); assert.ok(k.ciny.length); assert.ok(measure(k.nazev) <= 172, k.nazev); assert.ok(measure(k.rada) < 420, k.rada); for (const c of k.ciny) assert.ok(measure(inForm(c.rec, 'ona')) < 420, c.rec); }
    for (const [jak, e] of Object.entries(d.konce)) { assert.ok(e.epilog.length >= 2, jak); for (const b of Object.keys(e.bonus)) assert.ok(known(b), b); for (const l of e.epilog) assert.ok(wrap(inForm(l, 'on'), 420).length <= 2, l); }
    for (const [id, n] of Object.entries(d.dialogy)) {
      for (const r of n.radky) { assert.ok(Object.keys(r).every(k => keys.has(k)), id); for (const form of ['on', 'ona']) { const t = inForm(r.text, form); assert.ok(!/[{|}]/.test(t.replace('{prezdivka}', '')), t); assert.ok(wrap(t, TALK.width).length <= 3, t); } assert.ok(!/==($|&|\|)/.test(r.kdyz ?? ''), id); }
      for (const to of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(to[0] === '@' ? to.startsWith('@finale_') : d.dialogy[to], `${id} -> ${to}`);
      assert.ok(n.do || n.volby?.some(o => !o.kdyz), `${id} nemá konec`);
    }
    for (const s of d.slyset ?? []) assert.ok(NODES[s.misto], s.id);
  }
});
test('jiné přání nic z toho nevidí', () => {
  const v = visit('strep').begin(); if (!DATA.strep) { v.run(3); assert.equal(v.flags().finale, undefined); assert.equal(v.story.vars().konec_n, 0); } v.story.wilds.go('trh', 2200); v.run(.5); assert.ok(!v.has('kamen')); assert.ok(!v.has('povest'));
});
test('čin se zapíše jednou, ohlásí se a smrt ho vrátí na ráno', () => {
  const v = visit().begin(); v.run(2); assert.equal(doneCount(v.game.run), 0); v.game.run.keep.mapa ??= { seen: [], marks: {}, goal: null }; v.flags().venek_memo = { ...v.flags().venek_memo, mesto: { dopis: 3 } }; v.run(8);
  assert.deepEqual(Object.keys(v.state().kroky), ['zvonice']); assert.equal(v.gifts.length, 1); assert.ok(v.gifts[0][2].includes('1 ze 7')); v.run(8); assert.equal(v.gifts.length, 1);
  assert.ok(aimsOf(v.game.run, v.story.vars()).some(r => r.text.includes('1 ze 7'))); v.flags().magicka_mapa = true;
  const q = questsOf(v.story).filter(q => q.id.startsWith('konec') || q.nazev.includes('tě zná')); assert.ok(q.length <= 3);
  assert.equal(v.game.run.morning ? v.game.run.morning.flags.finale : undefined, undefined);
});
test('sedm čtvrtí otevře finále a Pověst stojí u kamene', () => {
  const v = visit().begin().ready(); assert.equal(v.state().stav, 'otevreno'); assert.equal(v.ui.talk.start, 'konec.slava.otevreno'); v.end('@finale_slava_volno'); assert.ok(v.story.playing);
  v.story.wilds.go('trh', 2200); v.run(.5); assert.ok(v.has('kamen') && v.has('povest')); v.use('povest'); assert.equal(v.ui.talk.start, 'konec.slava.povest');
  const before = v.game.run.today.coins; v.end('@finale_slava_prodat'); v.end('@finale_slava_prodat'); assert.equal(v.game.run.today.coins, before + 60);
});
test('na jeviště se bez otevřeného finále nedá dostat', () => {
  const v = visit().begin(); v.story.wilds.go('trh', 2200); v.run(.5); v.end('@finale_slava_boj'); assert.equal(v.game.level.id, 'trh'); v.story.wilds.go('namesti', 330); v.run(.5); assert.equal(v.game.level.id, 'trh'); assert.ok(!v.game.run.keep.mapa.seen.includes('namesti'));
});
test('dav: pestré rány ho baví, úklona ho bere, přerušená úklona ho vrací', () => {
  assert.ok(worth('light1', 'light1') < worth('light1', 'heavy')); assert.ok(mightOf(1) < 1 && mightOf(-1) > 1);
  const v = fight(), e = v.game.enemies.find(q => q.kind === 'povest'); assert.ok(e); const was = SHOW.favour; e.think = 99;
  e.strike('potlesk'); v.game.player.x = 300; v.run(2.4); assert.ok(SHOW.favour < was - .3, 'dokončená úklona'); const low = SHOW.favour;
  e.setState('free'); e.attack = null; e.strike('potlesk'); v.game.bus.emit('hit', { target: e.id, who: 'hero', move: 'light1', x: e.x, strength: .3 }); assert.equal(e.state, 'stagger'); assert.ok(SHOW.favour > low + .3); assert.ok(e.might < 2);
});
test('dějství se střídají a každá rána má nápřah i vlastní jméno', () => {
  const v = fight(), e = v.game.enemies.find(q => q.kind === 'povest'); e.hurtBy(Math.ceil(e.maxHp * .4), 'light1'); v.run(1.5); assert.equal(e.phase, 2); assert.equal(SHOW.act, 2);
  for (const k of Object.keys(FINALE_MOVES)) assert.ok(!(k in ARENA_MOVES || k in WILD_MOVES || k in SCHOOL_MOVES) && MOVES[k] === FINALE_MOVES[k], `${k} už někdo používá`);
  for (const a of ENEMIES.povest.attacks) { const m = MOVES[a.move]; assert.ok(m, a.move); assert.ok(m.startup >= .42, a.move); assert.equal(UNBLOCKABLE.has(a.move), Boolean(m.unblockable), a.move); }
});
test('prohra jen omráčí a dá se zkusit znovu', () => {
  const v = fight(), e = v.game.enemies.find(q => q.kind === 'povest'), { deaths } = v.game.run; v.game.player.hp = 0; v.game.playerDefeated(e); v.run(9);
  assert.equal(v.game.run.deaths, deaths); assert.equal(v.game.level.id, 'trh'); assert.equal(v.ui.talk.start, 'konec.slava.ko'); assert.equal(v.state().stav, 'otevreno'); v.end('@finale_slava_volno'); v.end('@finale_slava_boj'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.slava.znovu'); v.end('@finale_slava_zacit'); assert.ok(v.game.enemies.some(q => q.kind === 'povest'));
});
for (const jak of Object.keys(DATA.jilec.konce)) test(`výhra a konec „${jak}“: epilog, odměna a hra jde dál`, () => {
  const v = fight(), e = v.game.enemies.find(q => q.kind === 'povest'), before = heroMods(v.game.run), name = nickname(v.game.run); e.hp = 1; e.hurtBy(5, 'light1'); v.run(3); assert.equal(v.ui.talk.start, 'konec.slava.vyhra');
  v.end(`@finale_slava_${jak}`); v.run(4.5); const a = v.story.activity; assert.ok(a instanceof Epilogue); assert.equal(v.state().jak, jak); a.next(); assert.ok(v.story.activity); a.next(); v.run(3);
  assert.ok(!v.story.activity, "obraz zůstal otevřený"); assert.equal(v.game.level.id, 'trh'); assert.ok(v.story.playing); assert.ok(v.has('kamen') && v.has('povest'));
  const after = heroMods(v.game.run); assert.ok(after.maxHp > before.maxHp); assert.equal(nickname(v.game.run), jak === 'prazdny' ? 'Ten bez jména' : name); assert.ok(whoState(v.game.run).wishDone);
  const coins = v.game.run.today.coins; v.story.nextMorning('ohrada'); v.run(2); assert.equal(v.game.run.today.coins - coins >= 15, jak === 'spolu'); assert.equal(v.state().jak, jak);
});
test('celé věci ze strouhy se vejdou do kaluže', () => {
  for (const [id, draw] of Object.entries(WHOLE)) { const box = [999, 999, 0, 0]; let n = 0; const seen = (x, y, c) => { n++; assert.ok(c >= 1 && c <= 7, `${id} ${c}`); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }; void seen; const e = new Epilogue({ wish: id, title: 'x', lines: ['a'], done() {} }); const d = e.mended; for (let i = 0; i < d.length; i++) if (d[i]) seen(i % 480, i / 480 | 0, d[i]); assert.ok(n > 800, id); assert.ok(box[1] > 40 && box[3] < 190 && box[0] > 140 && box[2] < 340, `${id} ${box}`); }
});
