// Vyzyvatelé: kdy přijdou, jak se to hrdina dozví a co se stane po výhře, prohře a návratu. Jádro je skutečné, rozhraní jen přikyvuje.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/vyzvy.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { drawFoe, UNBLOCKABLE } from '../art/foes.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { measure, textPixels } from '../ui/src/font.js';
import { TALK } from '../ui/src/style.js';
import { alley, yard } from '../game/levels.js';
import { CHALLENGERS, isDue } from '../game/challenge.js';
import { Story } from '../game/story.js';

function play() {
  const game = new Game({ level: alley(), seed: 5 }), input = new Input(); let story;
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); game.run.keep.wish = 'jilec';
  const v = { game, input, ui, story, run, get today() { return game.run.today; }, get flags() { return game.run.today.flags; },
    sleep() { story.nextMorning('ohrada'); run(.2); },
    message(limit = 60) { for (let i = 0; i < limit * 5 && ui.screen !== 'talk'; i++) run(.2); return ui.talk?.start; },
    fight() { story.go('@vyzva_jdu'); run(1); const kind = CHALLENGERS[v.flags.vyzva_n ?? 0]; assert.ok(story.inYard); game.bus.emit('mluv', { prop: kind }); assert.equal(ui.talk.start, `vyzva.${kind}.pred`); story.go('@vyzva_boj'); run(.3); return game.enemies.find(e => e.kind === kind); },
    beat() { const e = v.fight(); e.hurtBy(9999, 'light1'); run(4); } };
  v.sleep(); return v;
}

test('první vyzyvatel nepřijde hned: den po výhře je klid, další den přijde Důra sama', () => {
  const v = play(); assert.equal(v.message(40), undefined); v.sleep();
  assert.equal(v.message(), 'vyzva.vorar.zprava'); assert.ok(v.game.locked === true);
  assert.ok(Math.abs(v.game.props.find(p => p.id === 'dura').px - v.game.player.x) < 40);
});
test('Důra hrdinu dojde, i když odejde na druhý konec města', () => {
  const v = play(); v.sleep(); v.run(7); v.game.player.x = 2000; assert.equal(v.message(), 'vyzva.vorar.zprava');
});
test('odložená výzva počká a Důra už neotravuje; odmítnutá se vrátí za pár dní', () => {
  const v = play(); v.sleep(); v.message(); v.story.go('@vyzva_ceka'); v.run(30); assert.equal(v.ui.screen, 'hud'); assert.ok(!v.game.props.some(p => p.id === 'dura'));
  v.sleep(); assert.equal(v.message(40), undefined); v.game.bus.emit('cesta', { prop: 'ohrada' }); v.run(.5); assert.ok(v.game.props.some(p => p.id === 'vorar'));
  const w = play(); w.sleep(); w.message(); w.story.go('@vyzva_ne'); w.run(20); w.game.bus.emit('cesta', { prop: 'ohrada' }); w.run(.5); assert.ok(!w.game.props.some(p => p.id === 'vorar'));
  w.sleep(); assert.equal(w.message(30), undefined); w.sleep(); assert.equal(w.message(), 'vyzva.vorar.zprava');
});
test('všichni tři po sobě: výhra dá groše a zkušenosti, po třetím už nikdo nepřijde', () => {
  const v = play();
  for (const [i, kind] of CHALLENGERS.entries()) {
    for (let d = 0; d < 5 && !isDue({ ...v.today, minutes: 500 }); d++) v.sleep();
    assert.equal(v.message(), `vyzva.${kind}.zprava`); const { coins } = v.today, xp = (v.today.level ?? 1) * 1e5 + (v.today.xp ?? 0);
    v.beat(); assert.equal(v.ui.talk.start, `vyzva.${kind}.vyhra`); v.story.go('@vyzva_vyhra'); v.run(8);
    assert.equal(v.flags.vyzva_n, i + 1); assert.equal(v.today.coins, coins + ENEMIES[kind].coins); assert.ok(v.today.level * 1e5 + v.today.xp > xp); assert.ok(!v.game.locked && !v.flags.vyzva_boj);
    v.game.bus.emit('mluv', { prop: kind }); assert.equal(v.ui.talk.start, `vyzva.${kind}.po`); v.story.go('@konec');
  }
  for (let d = 0; d < 6; d++) { v.sleep(); assert.equal(v.message(12), undefined); }
});
test('prohra nestojí návrat, hrdina se probere u koryta a může hned znovu', () => {
  const v = play(); v.sleep(); v.message(); const e = v.fight(); v.game.player.hp = 1; v.game.player.x = e.x - 60; e.think = 0;
  for (let i = 0; i < 100 && v.game.mode === 'play'; i++) v.run(.3);
  assert.equal(v.game.mode, 'knockedOut'); v.run(4); assert.equal(v.ui.talk?.start, 'vyzva.vorar.ko'); assert.ok(v.story.inYard); assert.equal(v.game.run.deaths, 0);
  v.story.go('@konec'); v.run(1); assert.ok(v.game.player.hp > 50 && !v.game.locked); v.game.bus.emit('mluv', { prop: 'vorar' }); assert.equal(v.ui.talk.start, 'vyzva.vorar.pred');
});
test('smrt vrátí výzvu na ráno a hrdina soupeře zná; uložený souboj nezůstane rozehraný', () => {
  const v = play(); v.sleep(); v.message(); assert.ok(!v.ui.talk.vars.zna_vorar); v.fight(); v.game.playerDied(); v.run(12);
  assert.equal(v.message(), 'vyzva.vorar.zprava'); assert.ok(v.ui.talk.vars.zna_vorar); assert.ok(!v.flags.vyzva_boj);
  v.fight(); v.game.save(); v.story.resume(); assert.ok(v.story.inTown && !v.flags.vyzva_boj && v.flags.vyzva === 'ceka');
});
test('texty: písmo je umí, vejdou se a vedou někam', () => {
  for (const [id, n] of Object.entries(data.dialogy)) {
    for (const { kdo, text } of n.radky) for (const form of [0, 1]) {
      assert.ok(data.jmena[kdo] || ['dura', 'hrdina'].includes(kdo), id);
      const plain = text.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, m, f) => form ? f : m).replace('{prezdivka}', 'Zvonařka');
      for (const ch of plain) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`);
      assert.ok(wrap(plain, TALK.width).length <= 3, `${id}: ${plain}`);
    }
    for (const o of n.volby ?? []) assert.ok(measure(o.text) < 300, id);
    if (n.volby) assert.ok(n.volby.some(o => check(o.kdyz, {})), id);
    for (const go of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(go[0] === '@' || data.dialogy[go], `${id} vede na ${go}`);
  }
});
test('barva záblesku souhlasí s tím, co jde krýt, a každý útok má vlastní nápřah', () => {
  for (const kind of CHALLENGERS) { const shapes = new Set(), moves = ENEMIES[kind].attacks.map(a => a.move);
    for (const m of moves) { assert.equal(UNBLOCKABLE.has(m), Boolean(MOVES[m].unblockable), m); shapes.add(drawFoe(kind, { anim: m, phase: 'startup', progress: .7, t: .5, stride: 0, form: 1 }).buf.d.join('')); }
    assert.equal(shapes.size, moves.length, kind); }
});

// --- pravidla nových soupeřů v jádru ---
function duel(kind, x = 40) {
  const game = new Game({ level: yard({ foe: kind, armed: true }), seed: 3 }), input = new Input(), log = []; game.newRun('normal');
  const e = game.enemies.find(q => q.kind === kind), p = game.player; p.x = e.x - x; p.facing = 1; e.facing = -1; e.awake = true; e.think = 99;
  for (const n of ['hit', 'block', 'parry', 'guardBreak', 'stagger']) game.bus.on(n, ev => log.push({ n, ...ev }));
  return { game, input, e, p, log, run: s => { for (let t = 0; t < s; t += STEP) { game.advanceClock(STEP); game.step(input); } } };
}
test('štít zastaví rány zepředu, nabitý úder ho prorazí a za zády nechrání', () => {
  const a = duel('rytir', 24); a.input.press('light'); a.run(.4); a.input.release('light'); assert.equal(a.e.hp, a.e.maxHp); assert.ok(a.log.some(l => l.n === 'block'));
  a.input.press('heavy'); a.run(.8); a.input.release('heavy'); a.run(.3); assert.equal(a.e.state, 'stagger'); assert.ok(a.log.some(l => l.n === 'guardBreak'));
  const b = duel('rytir', 24); b.e.facing = 1; b.input.press('light'); b.run(.25); assert.ok(b.e.hp < b.e.maxHp);
});
test('v druhé půlce rytíř štít zahodí', () => { const a = duel('rytir', 24); a.e.hurtBy(a.e.maxHp * .6, 'x'); assert.equal(a.e.phase, 2); assert.ok(!a.e.shielded && a.e.queued === 'vir'); });
test('odražená kuželka se vrátí a zasáhne kejklířku', () => {
  const a = duel('jiskra', 130); a.e.strike('kuzelky');
  for (let t = 0; t < 4 && a.e.hp === a.e.maxHp; t += STEP) { const b = a.game.bodies.find(q => q.kind === 'kuzelka' && q.state === 'flying'); if (b && Math.abs(b.x - a.p.x) < 26) a.input.press('guard'); else a.input.release('guard'); a.run(STEP / 2); }
  assert.ok(a.log.some(l => l.n === 'parry')); assert.ok(a.e.hp < a.e.maxHp); assert.equal(a.p.hp, a.p.maxHp);
});
