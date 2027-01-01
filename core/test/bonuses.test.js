import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEAPONS } from '../data/weapons.js';
import { Game, STEP } from '../src/game.js';
import { Input } from '../src/input.js';

function world(druh, mods, at = 11.3) {
  const rows = [...Array(14).fill('.'.repeat(90)), '#'.repeat(90)], entities = [{ type: 'player', x: 10, y: 13 }]; if (at) entities.push({ type: 'enemy', kind: 'dummy', id: 'd', x: at, y: 13 });
  const game = new Game({ level: { id: 't', legend: { '#': { solid: true } }, rows, entities }, seed: 7 }), input = new Input(), hits = [];
  game.bus.on('hit', e => hits.push(e)); game.newRun('normal'); Object.assign(game.heroMods, mods);
  game.heroWeapon = druh && { druh, poskozeni: 1, rychlost: 1, vydrz: 1, rarita: 'common', aura: null, vzhled: {} };
  const sim = seconds => { let rest = 0; for (let t = 0; t < seconds; t += 1 / 60) { rest += game.advanceClock(1 / 60); while (rest >= STEP) { rest -= STEP; game.step(input); } } };
  return { game, input, hits, sim, p: game.player, tap: a => { input.press(a); input.release(a); } };
}
test('double cut strikes twice with every weapon and with fists, the second time weaker', () => {
  for (const druh of [null, ...Object.keys(WEAPONS)]) {
    const w = world(druh, { doubleCut: .5 }); w.sim(.1); w.tap('light'); w.sim(1);
    assert.equal(w.hits.length, 2, druh ?? 'pěsti'); assert.ok(w.hits[1].damage < w.hits[0].damage); assert.equal(w.hits[1].who, 'hero');
    const plain = world(druh, {}); plain.sim(.1); plain.tap('light'); plain.sim(1); assert.equal(plain.hits.length, 1);
  }
});
test('double heavy adds one more blow to a heavy attack', () => {
  for (const druh of [null, 'mec', 'dyky', 'kladivo']) {
    const count = mods => { const w = world(druh, mods); w.sim(.1); w.tap('heavy'); w.sim(1.6); return w.hits.length; };
    assert.equal(count({ doubleHeavy: .5 }), count({}) + 1, druh ?? 'pěsti');
  }
});
test('run, dash length, dash cooldown and attack speed change what they say', () => {
  const run = m => { const w = world(null, m, 0); w.input.press('right'); w.sim(1); return w.p.x; };
  assert.ok(run({ run: 1.2 }) - 160 > (run({}) - 160) * 1.15);
  const dash = m => { const w = world(null, m, 0); w.sim(.1); const x = w.p.x; w.tap('dodge'); w.sim(.26); return w.p.x - x; };
  assert.ok(dash({ dashLength: 1.3 }) > dash({}) * 1.25);
  const again = m => { const w = world(null, m, 0); w.sim(.1); w.tap('dodge'); w.sim(.3); return w.p.dodgeCd; };
  assert.ok(again({ dashCooldown: .5 }) < again({}) - .05);
  const blow = m => { const w = world(null, m, 0); w.sim(.1); w.tap('light'); let t = 0; do { w.sim(1 / 60); t++; } while (w.p.state === 'attack'); return t; };
  assert.ok(blow({ attackSpeed: 1.4 }) < blow({}));
});
test('faster speech finishes the whole word sooner, mana comes back faster', () => {
  const magic = { spell: 'jiskra', max: 4, power: 1 };
  const w = world(null, { magic, castSpeed: 1.6 }, 0); w.p.mana = 4; w.sim(.1); w.input.press('magic'); w.sim(.66); w.input.release('magic'); w.sim(.05);
  assert.equal(w.p.castForm, 'full');
  const rest = m => { const q = world(null, { magic, ...m }, 0); q.p.mana = 0; q.sim(3); return q.p.mana; };
  assert.ok(rest({ manaRegen: 2 }) > rest({}) * 1.9);
});
