// Zbraně napříč částmi: kresba každého pohybu, kopcovitý terén, zvuky a výměna klávesou Q.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeroArt } from '../art/cast.js';
import { AURA, CHARM, CLOTHS, GRIP, KINDS, METAL, drawWeaponIcon } from '../art/weapons.js';
import { ARM_MOVES } from '../art/arms.js';
import { SFX } from '../audio/src/sfx.js';
import { bindGame } from '../audio/src/bind.js';
import { WEAPONS, WEAPON_MOVES } from '../core/data/weapons.js';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { MATERIALS, addItem, equipped } from '../game/items/bag.js';
import { Swap } from '../game/items/swap.js';
import { PLACES } from '../game/wilds/places.js';
import { wildLevel } from '../game/wilds/levels.js';

const arm = (druh, aura = 'mraz', rarita = 'epic') => ({ druh, rarita, aura, poskozeni: 1, rychlost: 1, vydrz: 1, vzhled: {} });
const flat = { id: 't', legend: { '#': { solid: true } }, rows: [...Array(14).fill('.'.repeat(80)), '#'.repeat(80)], entities: [{ type: 'player', x: 20, y: 13 }, { type: 'enemy', kind: 'dummy', id: 'd', x: 24, y: 13 }] };
function world(level, druh, each) {
  const game = new Game({ level, seed: 5 }), input = new Input(), log = [];
  game.bus.on('*', (e, name) => log.push({ ...e, name })); game.newRun('normal'); game.heroWeapon = druh && arm(druh);
  const sim = s => { for (let t = 0, rest = 0; t < s; t += 1 / 60) { rest += game.advanceClock(1 / 60); while (rest >= STEP) { rest -= STEP; game.step(input); } each?.(game); } };
  return { game, input, sim, log, p: game.player };
}

test('every weapon move is drawn', () => {
  assert.deepEqual([...KINDS].sort(), Object.keys(WEAPONS).sort());
  for (const name of Object.keys(WEAPON_MOVES)) assert.ok(ARM_MOVES[name], name);
});

test('every weapon and aura draws every attack with a finite pose', () => {
  const auras = Object.keys(AURA);
  KINDS.forEach((druh, n) => {
    const art = new HeroArt(); let drawn = 0;
    const w = world(flat, druh, game => {
      const v = game.player.view; art.tick(v); const d = art.draw(v); drawn++;
      for (const [k, x] of Object.entries(art.pose)) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${druh} ${v.anim} ${k}`);
      assert.ok(d.wrist.every(Number.isFinite)); assert.ok(d.buf.d.some(Boolean), `${druh} ${v.anim} is empty`);
    });
    w.game.heroWeapon = arm(druh, auras[n % auras.length], 'godly'); w.sim(.2);
    for (let i = 0; i < 6; i++) { w.input.press('light'); w.input.release('light'); w.sim(.3); }
    w.sim(.6); w.input.press('heavy'); w.sim(1); w.input.release('heavy'); w.sim(1.5);
    w.input.press('jump'); w.sim(.2); w.input.press('light'); w.input.release('light'); w.sim(.8);
    w.input.press('jump'); w.sim(.2); w.input.press('heavy'); w.sim(.1); w.input.release('heavy'); w.sim(1.2); w.input.release('jump');
    assert.ok(drawn > 300);
  });
});

test('the icon draws for every weapon, with or without a look', () => {
  for (const k of KINDS) for (const [look, aura] of [[undefined, null], [{ kov: 'neznamy', latka: 'hneda' }, 'svata']]) assert.ok(drawWeaponIcon(k, look, aura, 1, 'godly').d.some(Boolean), k);
});

test('heavies on the hills keep the hero on or above the ground and inside the place', () => {
  for (const [id, place] of Object.entries(PLACES)) for (const druh of KINDS) for (const x of [.2, .5, .8]) for (const dir of [1, -1]) {
    const w = world(wildLevel(id, { x: place.width * x }), druh, game => {
      const p = game.player, g = game.level.ground?.(p.x);
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= place.width, `${id} ${druh} ${p.x}`);
      if (Number.isFinite(g)) assert.ok(p.y <= g + 6, `${id} ${druh} fell into the hill: ${p.y} > ${g}`);
    });
    w.sim(.4); w.p.facing = dir; w.input.press('heavy'); w.sim(1); w.input.release('heavy'); w.sim(1.8);
    assert.equal(w.p.state, 'free', `${id} ${druh} got stuck in ${w.p.state}`);
  }
});

test('every weapon sounds when it swings and when it hits', () => {
  for (const druh of KINDS) {
    const played = [], audio = new Proxy({ world: {}, listener: {}, ctx: { currentTime: 0 }, music: new Proxy({}, { get: () => () => {} }), play: n => { played.push(n); return { stop() {}, set() {} }; } }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } });
    const w = world(flat, druh); bindGame(audio, { bus: w.game.bus, game: w.game });
    w.game.enemies[0].x = w.p.x + 26; w.sim(.2); w.input.press('light'); w.input.release('light'); w.sim(.8); w.input.press('heavy'); w.sim(1); w.input.release('heavy'); w.sim(1.5);
    for (const n of played) assert.ok(SFX[n], `missing sound ${n}`);
    assert.ok(played.some(n => /swing|draw|flash|vanish/.test(n)), `${druh}: ${played}`); assert.ok(played.some(n => /^(blade|hammer)\.hit/.test(n)), `${druh}: ${played}`);
  }
});

test('Q goes through the weapons in the bag and back to fists, never in the middle of a blow', () => {
  const w = world(flat, null), { game } = w, swap = new Swap(game); w.sim(.2); game.save = () => {};
  assert.equal(swap.next(), false);
  for (const typ of ['mec', 'katana']) addItem(game.run, { typ, rarita: 'epic', aura: 'zar', dily: {}, staty: {} });
  assert.ok(swap.next()); assert.equal(game.heroWeapon.druh, 'mec');
  w.input.press('light'); w.input.release('light'); w.sim(.05); assert.equal(swap.next(), false); w.sim(1);
  assert.ok(swap.next()); assert.equal(game.heroWeapon.druh, 'katana');
  addItem(game.run, { typ: 'dyky', rarita: 'epic', aura: 'kleta', dily: {}, staty: { vysati: .1 } });
  assert.ok(swap.next()); assert.equal(game.heroMods.drain, .1);
  assert.ok(swap.next()); assert.equal(game.heroMods.drain, 0); assert.equal(game.heroWeapon, null); assert.equal(equipped(game.run), null);
});

test('every material the forge can use has its colours on the weapon', () => {
  const known = { ...METAL, ...GRIP, ...CLOTHS, ...CHARM };
  for (const [id, m] of Object.entries(MATERIALS)) if (m.v) assert.ok(known[m.v], `${id}: ${m.v}`);
});
