import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOVES } from '../data/moves.js';
import { SCHOOLS, SCHOOL_MOVES } from '../data/schools.js';
import { WEAPONS } from '../data/weapons.js';
import { Game, STEP } from '../src/game.js';
import { Input } from '../src/input.js';

const STYLES = Object.keys(SCHOOLS), ALL = ['konec', 'uskok', 'mistr'];
function world(style, lessons = ALL, x = 11.3, kind = 'dummy') {
  const rows = [...Array(14).fill('.'.repeat(60)), '#'.repeat(60)];
  const game = new Game({ level: { id: 't', legend: { '#': { solid: true } }, rows, entities: [{ type: 'player', x: 10, y: 13 }, { type: 'enemy', kind, id: 'd', x, y: 13 }] }, seed: 7 }), input = new Input(), log = [];
  game.bus.on('*', (e, name) => log.push({ name, ...e })); game.newRun('normal');
  game.heroWeapon = style === 'pesti' ? null : { druh: style, poskozeni: 1, rychlost: 1, vydrz: 1, rarita: 'common', aura: null, vzhled: {} };
  game.heroMods = { ...game.heroMods, skills: { [style]: lessons } };
  const sim = (seconds, each) => { for (let t = 0, rest = 0; t < seconds; t += 1 / 60) { rest += game.advanceClock(1 / 60); while (rest >= STEP) { rest -= STEP; game.step(input); } each?.(t); } };
  const tap = a => { input.press(a); input.release(a); }, swings = () => log.filter(e => e.name === 'swing' && e.who === 'hero').map(e => e.move), hits = () => log.filter(e => e.name === 'hit').map(e => e.move);
  /** Two light blows, then heavy held for so long. */
  const series = hold => { sim(.1); tap('light'); sim(3, () => { if (new Set(hits()).size === 1 && swings().length === 1) tap('light'); if (hits().length >= 2 && !series.done) { series.done = true; input.press('heavy'); series.at = 0; } if (series.done) { series.at += 1 / 60; if (series.at >= hold) input.release('heavy'); } }); series.done = false; };
  return { game, input, sim, tap, swings, hits, series, p: game.player, foe: game.enemies[0], log };
}

test('every school belongs to a style and all its moves exist', () => {
  for (const [style, s] of Object.entries(SCHOOLS)) { assert.ok(style === 'pesti' || WEAPONS[style], style); assert.ok(MOVES[s.konec] && MOVES[s.uskok], style); }
  for (const [name, m] of Object.entries(SCHOOL_MOVES)) if (m.next) assert.ok(MOVES[m.next], name);
});
test('finisher: two light blows and a tap; held it still charges, unlearned it is the ordinary heavy', () => {
  for (const style of STYLES) {
    const heavy = WEAPONS[style]?.heavy ?? 'heavy', konec = SCHOOLS[style].konec, run = (lessons, hold) => { const w = world(style, lessons); w.series(hold); return w; };
    const done = run(ALL, .02); assert.ok(done.swings().includes(konec), `${style}: ${done.swings()}`); assert.ok(done.hits().includes(konec), `${style} lands`);
    const held = run(ALL, .6); assert.ok(held.swings().includes(heavy) && !held.swings().includes(konec), `${style} held: ${held.swings()}`);
    const raw = run([], .02); assert.ok(raw.swings().includes(heavy) && !raw.swings().includes(konec), `${style} unlearned`);
  }
});
test('a heavy without a series before it stays a heavy', () => { const w = world('mec'); w.sim(.1); w.tap('heavy'); w.sim(.6); assert.deepEqual(w.swings(), ['mecHeavy']); });
test('out of a dodge: heavy pressed inside it', () => {
  for (const style of STYLES) for (const lessons of [ALL, []]) {
    const w = world(style, lessons, 14); w.sim(.1); w.input.press('right'); w.sim(.02); w.tap('dodge'); w.input.release('right'); w.sim(.1); w.tap('heavy'); w.sim(.9);
    assert.equal(w.swings()[0], lessons.length ? SCHOOLS[style].uskok : WEAPONS[style]?.heavy ?? 'heavy', style);
    if (lessons.length) assert.ok(w.hits().includes(SCHOOLS[style].uskok), `${style} reaches`);
  }
});
test('mastery: fists answer a parry, the sword a perfect dodge, the katana is ready after a parry', () => {
  let w = world('pesti'); w.sim(.1); w.p.riposteT = 1; w.tap('light'); w.sim(.3); assert.equal(w.swings()[0], 'pestiOdveta');
  w = world('pesti', ['konec']); w.sim(.1); w.p.riposteT = 1; w.tap('light'); w.sim(.3); assert.equal(w.swings()[0], 'light1');
  w = world('mec', ALL, 14); w.sim(.1); w.p.riposteT = 1; w.tap('dodge'); w.sim(.12); w.tap('light'); w.sim(.3); assert.equal(w.swings()[0], 'mecOdveta');
  assert.equal(world('katana').p.arms.trait.pohotovost, 'vzdy'); assert.equal(world('katana', []).p.arms.trait.pohotovost, true);
});
test('mastery sharpens the trait and leaves the shared table alone', () => {
  for (const style of ['dyky', 'kopi', 'sekera', 'kladivo', 'obourucak']) { const before = JSON.stringify(WEAPONS[style].trait), w = world(style); assert.notEqual(JSON.stringify(w.p.arms.trait), before, style); assert.equal(JSON.stringify(WEAPONS[style].trait), before); }
  const behind = lessons => { const w = world('dyky', lessons); w.sim(.1); w.foe.facing = 1; w.tap('light'); w.sim(.3); return w.log.find(e => e.name === 'hit').damage; };
  assert.ok(behind(ALL) > behind([]));
});
test('the axe hook pulls the foe closer, the dagger scissors carry the hero away', () => {
  const pull = world('sekera', ALL, 11.8); pull.series(.02); const at = pull.log.find(e => e.name === 'hit' && e.move === 'sekeraKonec'); assert.ok(at); 
  const hop = world('dyky'); let x0; hop.series(.02); assert.ok(hop.log.some(e => e.name === 'dodge' && e.hop)); assert.ok(hop.foe.x - hop.p.x > 30, `${hop.foe.x - hop.p.x}`);
});
