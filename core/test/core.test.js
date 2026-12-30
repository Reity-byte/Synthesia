import assert from 'node:assert/strict';
import { test } from 'node:test';
import arena from '../levels/arena.js';
import { ENEMIES } from '../data/enemies.js';
import { ohrada } from '../levels/ohrada.js';
import { Game, STEP } from '../src/game.js';
import { Input, KEYS, bindDevices } from '../src/input.js';
import { parseLevel } from '../src/level.js';
import { RULES, SaveStore, createRun, die, learn, memoryStorage, returnsLeft, startNextDay } from '../src/save.js';

const LEGEND = { '#': { solid: true }, '=': { oneway: true } };
function world(entities = [], { rows, storage = memoryStorage(), seed = 7, zones } = {}) {
  rows ??= [...Array(14).fill('.'.repeat(60)), '#'.repeat(60)];
  const level = { id: 't', legend: LEGEND, rows, zones, entities: [{ type: 'player', x: 10, y: 13 }, ...entities] };
  const game = new Game({ level, storage, seed }), input = new Input(), log = [];
  game.bus.on('*', (e, name) => log.push({ name, ...e }));
  game.newRun('normal');
  const sim = (seconds, each) => {
    for (let t = 0, rest = 0; t < seconds; t += 1 / 60) {
      rest += game.advanceClock(1 / 60);
      while (rest >= STEP) { rest -= STEP; game.step(input); }
      each?.(t);
    }
  };
  const tap = action => { input.press(action); input.release(action); };
  const saw = name => log.filter(e => e.name === name);
  return { game, input, sim, tap, saw, storage };
}
const foe = (x, extra = {}) => ({ type: 'enemy', kind: 'brawler', id: 'f', x, y: 13, ...extra });
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('run: reaches full speed fast and stops fast', () => {
  const { game, input, sim } = world();
  input.press('right'); sim(0.15);
  assert.equal(game.player.vx, 138);
  input.release('right'); sim(0.12);
  assert.equal(game.player.vx, 0);
});

test('jump: held is about 3 tiles or more, tapped is clearly lower', () => {
  const height = hold => {
    const { game, input, sim } = world();
    sim(0.1);
    const start = game.player.y; let top = start;
    input.press('jump');
    if (!hold) input.release('jump');
    sim(1, () => { top = Math.min(top, game.player.y); });
    assert.equal(game.player.y, start);
    return start - top;
  };
  const full = height(true), tapped = height(false);
  assert.ok(full > 50 && full < 64, `full ${full}`);
  assert.ok(tapped < full * 0.6, `tapped ${tapped}`);
});

test('jump: coyote time after a ledge, and a press just before landing counts', () => {
  const rows = [...Array(9).fill('.'.repeat(60)), '#'.repeat(12) + '.'.repeat(48), ...Array(4).fill('.'.repeat(60)), '#'.repeat(60)];
  const w = world([], { rows });
  w.game.player.y = 9 * 16; w.game.player.x = 185;
  w.input.press('right'); w.sim(0.02);
  while (w.game.player.onGround) w.sim(1 / 60);
  w.sim(0.04); w.input.press('jump'); w.sim(0.03);
  assert.equal(w.saw('jump').length, 1);
  w.input.release('jump'); w.input.release('right');
  while (w.game.player.vy < 200 || 14 * 16 - w.game.player.y > 20) w.sim(1 / 60);
  w.tap('jump'); w.sim(0.2);
  assert.equal(w.saw('jump').length, 2);
});

test('collision: no tunnelling at absurd speed, walls stop, one-way lets through from below and drops down', () => {
  const rows = [...Array(11).fill('.'.repeat(60)), '........====' + '.'.repeat(48), '.'.repeat(60), '.'.repeat(60), '#'.repeat(60)];
  const w = world([], { rows });
  w.game.player.vx = 99999; w.sim(0.1);
  near(w.game.player.x, 60 * 16 - 6, 0.01);
  w.game.player.x = 160; w.game.player.vx = 0;
  w.input.press('jump'); w.sim(0.9); w.input.release('jump');
  assert.equal(w.game.player.y, 11 * 16);
  w.input.press('down'); w.tap('jump'); w.sim(0.6);
  assert.equal(w.game.player.y, 14 * 16);
});

test('combo: three buffered presses give the full chain, then stagger', () => {
  const w = world([{ type: 'enemy', kind: 'dummy', id: 'd', x: 11, y: 13 }]);
  w.sim(0.1);
  for (let i = 0; i < 3; i++) { w.tap('light'); w.sim(0.2); }
  w.sim(0.4);
  assert.deepEqual(w.saw('hit').map(e => e.move), ['light1', 'light2', 'light3']);
  assert.equal(w.saw('hit').every(e => e.target === 'd'), true);
  for (let i = 0; i < 4; i++) { w.tap('light'); w.sim(0.25); }
  assert.ok(w.saw('stagger').length >= 1);
});

test('heavy: a full charge hits much harder than a tap', () => {
  const damage = hold => {
    const w = world([{ type: 'enemy', kind: 'dummy', id: 'd', x: 11, y: 13 }]);
    w.sim(0.1); w.input.press('heavy'); w.sim(hold); w.input.release('heavy'); w.sim(0.5);
    return w.saw('hit')[0].damage;
  };
  assert.equal(damage(0.02), 13);
  assert.equal(damage(0.75), 27);
});

test('slam: from the air hits the ground once', () => {
  const w = world([{ type: 'enemy', kind: 'dummy', id: 'd', x: 11, y: 13 }]);
  w.sim(0.1); w.input.press('jump'); w.sim(0.25); w.tap('heavy'); w.sim(0.9);
  assert.equal(w.saw('slam').length, 1);
  assert.deepEqual(w.saw('hit').map(e => e.move), ['slam']);
  assert.equal(w.game.player.state, 'free');
});

function duel(react, move = 'jab') {
  const w = world([foe(11.6)]);
  const { game } = w, enemy = game.enemies[0];
  game.random = () => 0.99;                    // no chained second punch
  enemy.def = { ...enemy.def, attacks: [] };
  w.sim(0.1);
  game.player.facing = 1;
  enemy.facing = -1; enemy.strike(move);
  w.sim(1.4, () => react(w, enemy));
  return w;
}
const before = (enemy, seconds) => enemy.attack?.phase === 'startup' && enemy.attack.move.startup - enemy.attack.t < seconds;

test('defence: standing still hurts, guard blocks, late guard parries, dodge avoids', () => {
  assert.equal(duel(() => {}).game.player.hp, 89);

  const block = duel(({ input }) => input.press('guard'));
  assert.equal(block.saw('block').length, 1);
  assert.ok(block.game.player.hp > 96 && block.game.player.guard < 100);

  const parry = duel(({ input }, e) => { if (before(e, 0.06)) input.press('guard'); });
  assert.equal(parry.saw('parry').length, 1);
  assert.equal(parry.saw('stagger')[0].cause, 'parry');
  assert.equal(parry.game.player.hp, 100);

  let done = false;
  const dodge = duel(({ tap }, e) => { if (!done && before(e, 0.04)) { done = true; tap('dodge'); } });
  assert.equal(dodge.saw('perfectDodge').length, 1);
  assert.equal(dodge.game.player.hp, 100);
});

test('defence: guard does not stop an unblockable charge; a missed charge ends in the wall', () => {
  const hit = duel(({ input }) => input.press('guard'), 'charge');
  assert.equal(hit.game.player.hp, 82);
  const w = world([foe(6)]);
  w.game.player.y = 60; w.game.player.vy = -500;
  w.game.enemies[0].facing = -1; w.game.enemies[0].strike('charge');
  w.game.player.x = 20;
  w.sim(1.3);
  assert.equal(w.saw('stagger')[0]?.cause, 'wall');
});

test('brawler: wakes in its zone, never leaves it, and can win against someone passive', () => {
  const zones = [{ id: 'ring', x: 20, y: 0, w: 25, h: 15, closed: true }];
  const w = world([foe(38, { zone: 'ring' })], { zones });
  w.sim(2);
  assert.equal(w.saw('enemy.alert').length, 0);
  w.game.player.x = 25 * 16;
  const e = w.game.enemies[0];
  w.sim(40, () => assert.ok(e.x >= 320 && e.x <= 720, `left the ring: ${e.x}`));
  assert.equal(w.saw('enemy.alert').length >= 1, true);
  assert.ok(w.saw('player.died').length >= 1);
});

test('brawler: can be beaten, pays coins, stays beaten until the next day', () => {
  const w = world([foe(12)]);
  w.game.player.hp = w.game.player.maxHp = 1e6;
  for (let i = 0; i < 400 && w.game.enemies[0] && !w.game.enemies[0].dead; i++) { w.tap('light'); w.sim(0.1); }
  assert.equal(w.saw('enemy.died').length, 1);
  assert.equal(w.game.run.today.coins, 5);
  w.game.loadWorld();
  assert.equal(w.game.enemies.length, 0);
  w.game.sleep();
  assert.equal(w.game.enemies.length, 1);
  assert.equal(w.game.run.today.day, 2);
  assert.equal(w.game.run.dayStart.coins, 5);
});

test('return by death: back to the morning, three times, then the save is wiped', () => {
  const w = world();
  w.game.run.keep.wish = 'klic'; learn(w.game.run, 'zvon');
  for (let left = 2; left >= 0; left--) {
    w.game.run.today.coins = 50;
    w.game.player.hp = 0; w.game.playerDefeated();
    // The death is on disk before any animation runs.
    const saved = new SaveStore(w.storage).load();
    assert.equal(returnsLeft(saved), left);
    assert.equal(saved.today.coins, 0);
    w.sim(4);
    assert.equal(w.game.mode, 'play');
    assert.equal(w.game.player.hp, 100);
    assert.deepEqual([w.game.run.keep.wish, w.game.run.knowledge], ['klic', ['zvon']]);
  }
  w.game.playerDefeated();
  assert.equal(new SaveStore(w.storage).load(), null);
  w.sim(2);
  assert.equal(w.game.mode, 'wiped');
  w.game.toMenu();
  assert.equal(new SaveStore(w.storage).load(), null);
});

test('easy: unlimited until 30, earlier deaths do not count, then the last three returns', () => {
  const run = createRun({ difficulty: 'easy' });
  for (let i = 0; i < 20; i++) assert.equal(die(run).outcome, 'returned');
  assert.equal(returnsLeft(run), Infinity);
  while (run.today.age < 30) startNextDay(run);
  assert.equal(run.today.day, 1 + 12 * RULES.daysPerYear);
  assert.equal(returnsLeft(run), 3);
  for (let i = 0; i < 3; i++) assert.equal(die(run).outcome, 'returned');
  assert.equal(die(run).outcome, 'wiped');
});

test('knockout: wakes at the marked prop with full health and no return spent', () => {
  const w = world([foe(12), { type: 'trough', id: 'koryto', x: 4, y: 13, wake: true }]);
  w.game.enemies[0].def = { ...w.game.enemies[0].def, defeat: 'knockout' };
  w.game.player.hp = 1;
  w.game.enemies[0].strike('jab');
  w.sim(4, () => { if (w.game.mode === 'play' && w.saw('player.knockedOut').length) w.game.lockControl(); });
  assert.equal(w.saw('player.knockedOut').length, 1);
  assert.equal(w.saw('player.died').length, 0);
  assert.equal(returnsLeft(w.game.run), 3);
  assert.equal(w.game.player.hp, 100);
  near(w.game.player.x, 4.5 * 16, 1);
});

test('scenes: locked control ignores input and stops attacks; hold-to-use needs the full hold', () => {
  const w = world([foe(14)]);
  const release = w.game.lockControl();
  w.input.press('right'); w.sim(5);
  assert.equal(w.game.player.vx, 0);
  assert.equal(w.saw('telegraph').length, 0);
  release(); w.sim(0.2);
  assert.ok(w.game.player.vx > 0);

  const u = world([{ type: 'item', id: 'klic', x: 10, y: 13, use: { text: 'x', event: 'catch', hold: 0.8 } }]);
  u.sim(0.1); u.input.press('interact'); u.sim(0.5); u.input.release('interact'); u.sim(0.1);
  assert.equal(u.saw('catch').length, 0);
  u.input.press('interact'); u.sim(2);
  assert.equal(u.saw('catch').length, 1);      // holding on does not repeat it
  assert.equal(u.saw('catch')[0].prop, 'klic');
});

test('ledges: carry at the exact pixel, let through from below, drop through, and awnings bounce', () => {
  const level = { id: 'l', legend: LEGEND, rows: [...Array(14).fill('.'.repeat(60)), '#'.repeat(60)],
    ledges: [{ id: 'bedna', x0: 160, x1: 185, y: 203, surface: 'wood' }, { id: 'markyza', x0: 300, x1: 360, y: 150, bounce: 330 }],
    entities: [{ type: 'player', x: 10, y: 13 }] };
  const w = world();
  w.game.loadLevel(level);
  w.input.press('jump'); w.sim(0.9); w.input.release('jump');
  assert.equal(w.game.player.y, 203);
  assert.equal(w.game.player.surface, 'wood');
  w.input.press('down'); w.tap('jump'); w.sim(0.4); w.input.release('down');
  assert.equal(w.game.player.y, 224);
  w.game.player.x = 330; w.game.player.y = 90; w.game.player.onGround = false;
  let top = 999, bounced = false;
  w.sim(0.9, () => { bounced ||= w.saw('bounce').length > 0; if (bounced) top = Math.min(top, w.game.player.y); });
  assert.equal(w.saw('bounce')[0].ledge, 'markyza');
  assert.ok(top < 95, `bounced only to ${top}`);
  assert.throws(() => parseLevel({ ...level, ledges: [{ x0: 5, x1: 5, y: 1 }] }), /ledge-0/);
});

test('loadLevel: keeps the run, waits for the end of a step, works while returning, and rejects a bad level', () => {
  const w = world();
  const other = { id: 'jiny', legend: LEGEND, rows: ['.'.repeat(20), '#'.repeat(20)],
    entities: [{ type: 'player', x: 2, y: 0 }, { type: 'x', id: 'dvere', x: 9, y: 0 }] };
  w.game.run.today.coins = 7; w.game.heroMods.maxHp = 120;
  w.game.bus.on('jump', () => { w.game.loadLevel(other, { wake: 'dvere' }); assert.equal(w.game.level.id, 't'); });
  w.tap('jump'); w.sim(0.1);
  assert.deepEqual([w.game.level.id, w.game.player.x, w.game.run.today.coins, w.game.player.maxHp], ['jiny', 152, 7, 120]);
  assert.throws(() => w.game.loadLevel({ id: 'z', rows: [] }), /missing rows/);
  assert.equal(w.game.level.id, 'jiny');
  w.game.bus.on('return.begin', () => { w.game.loadLevel(arena); w.game.player.x = 111; });
  w.game.playerDefeated(); w.sim(1.7);
  assert.deepEqual([w.game.level.id, w.game.player.x, w.game.mode], ['arena', 111, 'returning']);
});

test('throwAt: reports hit, blocked, parried, dodged and missed exactly once and takes no health', () => {
  const result = act => {
    const w = world(); w.sim(0.1);
    w.game.player.facing = 1;
    const b = w.game.throwAt({ x: w.game.player.x + 160, y: 180 });
    let done = false;
    w.sim(3, () => { if (!done && act(w, b.x - w.game.player.x)) done = true; });
    assert.equal(w.game.player.hp, w.game.player.maxHp);
    assert.equal(w.game.bodies.length, 0);
    assert.equal(w.saw('throw.result').length, 1);
    return w.saw('throw.result')[0].result;
  };
  assert.equal(result(() => false), 'hit');
  assert.equal(result(w => { w.input.press('guard'); return true; }), 'blocked');
  assert.equal(result((w, d) => d < 28 && (w.input.press('guard'), true)), 'parried');
  assert.equal(result((w, d) => d < 26 && (w.input.press('right'), w.tap('dodge'), true)), 'dodged');
  assert.equal(result((w, d) => { w.input.press('left'); return d < 0; }) === 'parried', false);
  assert.equal(result((w, d) => d < 75 && (w.input.press('jump'), true)), 'missed');
});

/** One fighter in the real ring with its own decisions switched off. */
function ring(kind, x = 380, heroX = 320) {
  const w = world();
  w.game.loadLevel(ohrada(kind));
  const e = w.game.enemies[0];
  e.def = { ...e.def, attacks: [], hops: false, patience: null };
  e.x = x; w.game.player.x = heroX; w.sim(0.05);
  e.facing = Math.sign(heroX - x);
  return { ...w, e, p: w.game.player };
}

test('jira: a missed charge into the fence stuns for 1.5 s, the hug ignores a guard', () => {
  const w = ring('jira', 300, 330);
  w.e.facing = -1; w.e.strike('beran');
  w.p.x = 200; w.sim(0.6); w.p.y = 40; w.p.vy = -300; w.p.invulnT = 5; w.sim(1.2);
  assert.equal(w.saw('stagger')[0]?.cause, 'wall');
  assert.equal(w.e.stateLen, 1.5);
  const h = ring('jira', 345);
  h.p.facing = 1; h.input.press('guard'); h.e.strike('objeti'); h.sim(0.8);
  assert.equal(h.p.hp, 90);
});

test('vrana: pecks twice, swoops from a post, falls when hit in the air, feint fools an early guard', () => {
  const peck = ring('vrana', 345);
  peck.input.press('guard'); peck.p.facing = 1; peck.p.parryT = 0; peck.e.strike('klovnuti');
  const second = [];
  peck.sim(1.1, () => { if (peck.e.anim === 'klovnuti2') second.push(peck.e.view(1)); });
  assert.ok(second[0].phase === 'startup' && second[0].progress < 0.2, `starts at ${second[0].progress}`);
  assert.equal(peck.saw('block').length, 2);

  const swoop = ring('vrana', 470, 400);
  let highest = 999;
  swoop.e.strike('slet');
  swoop.sim(0.27);
  assert.equal(swoop.e.onGround, true);         // whistles on the ground first
  swoop.sim(0.4);
  assert.equal(swoop.e.perched, true);          // then sits on the post before the dive
  swoop.sim(0.9, () => { highest = Math.min(highest, swoop.e.y); });
  assert.ok(highest <= 11 * 16, `highest ${highest}`);
  assert.equal(swoop.saw('hit')[0]?.move, 'slet');

  const shot = ring('vrana', 470, 400);
  shot.e.strike('slet'); shot.sim(0.42);
  assert.equal(shot.e.onGround, false);
  shot.p.x = shot.e.x - 14; shot.p.y = shot.e.y + 2; shot.p.facing = 1; shot.p.startAttack('airLight'); shot.sim(0.2);
  assert.equal(shot.saw('stagger')[0]?.cause, 'air');
  assert.equal(shot.e.stateLen, 1.6);

  const feint = ring('vrana', 350);
  feint.e.strike('finta'); feint.sim(0.5);
  assert.equal(feint.saw('feint').length, 1);
  assert.equal(feint.saw('hit').length, 0);
  feint.sim(0.5);
  assert.equal(feint.saw('hit')[0]?.move, 'finta');
});

test('fairness: the swoop reaches a standing hero from far, one dodge gets through the spinning chain', () => {
  for (const [hero, x] of [[320, 500], [330, 420]]) {
    const w = ring('vrana', x, hero);
    w.e.strike('slet'); w.sim(1.8);
    assert.equal(w.saw('hit')[0]?.move, 'slet', `from ${x - hero} px`);
  }
  for (const x of [15, 19]) {                  // no post anywhere: dives out of a leap
    const o = world([{ type: 'enemy', kind: 'vrana', id: 'v', x, y: 13 }]);
    o.game.enemies[0].def = { ...o.game.enemies[0].def, attacks: [], hops: false, jump: null };
    o.sim(0.1); o.game.enemies[0].strike('slet'); o.sim(1.8);
    assert.equal(o.saw('hit')[0]?.move, 'slet', `no post, tile ${x}`);
  }
  const w = ring('zvon', 380, 320);
  w.p.facing = 1; w.e.strike('retez');
  w.sim(2, () => { if (w.e.attack?.phase === 'startup' && w.e.attack.t > 0.5) { w.input.press('right'); w.tap('dodge'); } });
  assert.equal(w.saw('perfectDodge').length, 1);
  assert.equal(w.p.hp, 100);
});

test('vrana: comes down to a hero under her post, also at the edge of the ring', () => {
  const w = world();
  w.game.loadLevel(ohrada('vrana'));
  const e = w.game.enemies[0], p = w.game.player;
  e.def = { ...e.def, attacks: [] };
  // Post at the right edge, hero just inside of it: coming down on the far side would end outside.
  e.zone = { ...e.zone, right: 36 * 16 + 20 };
  e.x = 36.5 * 16; e.y = 13 * 16; p.x = 36 * 16 - 14;
  let down = false;
  w.sim(2.5, () => { p.invulnT = 1; if (e.onGround && !e.perched) down = true; });
  assert.ok(down);
});

test('posts: no post is a safe place from Vrána', () => {
  for (const [col, row] of [[36, 13], [33, 12], [30, 11]]) {
    const w = world();
    w.game.loadLevel(ohrada('vrana'));
    const p = w.game.player, x = (col + 0.5) * 16, y = row * 16;
    p.x = x; p.y = y;
    w.sim(12, () => { if (!w.saw('hit').length && !w.saw('post.shake').length) assert.equal(p.y, y); });
    assert.ok(w.saw('hit').length + w.saw('post.shake').length > 0, `post ${col}`);
  }
});

test('vrana: never flinches, but leaps out of a beating', () => {
  const w = world();
  w.game.loadLevel(ohrada('vrana'));
  const p = w.game.player, e = w.game.enemies.find(x => x.kind === 'vrana'); let escapes = 0, flinches = 0;
  const escape = e.escape.bind(e); e.escape = () => { escapes++; escape(); };
  p.hp = p.maxHp = 9999; e.hp = e.maxHp = 9999; e.maxPoise = e.poise = 9999;
  w.sim(20, t => {
    p.x = e.x - 18; p.facing = 1;
    if (t % 0.3 < 1 / 60) { w.input.press('light'); w.input.release('light'); }
    if (e.state === 'hurt') flinches++;
  });
  assert.equal(flinches, 0); assert.ok(escapes > 0);
});

test('zvon: second phase opens with the bell strike, the wave runs both ways and can be jumped', () => {
  const w = ring('zvon', 420, 320);
  w.e.hurtBy(215, 'test'); w.sim(0.1);
  assert.deepEqual(w.saw('enemy.phase').map(e => e.phase), [2]);
  assert.equal(w.e.attack.name, 'uder_na_zvon');
  w.sim(0.85);
  assert.deepEqual(w.game.bodies.filter(b => b.kind === 'vlna').map(b => Math.sign(b.vx)), [-1, 1]);
  w.sim(0.6);
  assert.equal(w.saw('hit')[0]?.move, 'uder_na_zvon');
  assert.equal(w.p.hp, 82);
  const j = ring('zvon', 420, 320);
  j.e.strike('uder_na_zvon');
  j.sim(3, () => { if (j.game.bodies.some(b => b.kind === 'vlna' && b.vx < 0 && b.x - j.p.x < 45)) j.input.press('jump'); });
  assert.equal(j.p.hp, 100);
  assert.equal(j.game.bodies.filter(b => b.kind === 'vlna').length, 0);
});

test('bell: srdce under it brings it down once and stuns for 2.5 s; elsewhere it hangs', () => {
  const away = ring('zvon', 250, 210);
  away.e.strike('srdce'); away.sim(1.5);
  assert.equal(away.saw('bell.fall').length, 0);
  const w = ring('zvon', 384, 340);
  w.e.strike('srdce'); w.sim(1.6);
  assert.equal(w.saw('bell.fall').length, 1);
  assert.equal(w.saw('stagger').at(-1).cause, 'bell');
  assert.equal(w.e.stateLen, 2.5);
  assert.equal(w.e.hp, 380);
  w.sim(2.5); w.e.x = 384; w.e.strike('srdce'); w.sim(1.5);
  assert.equal(w.saw('bell.fall').length, 1);
});

test('dummy: its stagger runs out and it can be hit and staggered again', () => {
  const w = world([{ type: 'enemy', kind: 'dummy', id: 'd', x: 11, y: 13 }]);
  const d = w.game.enemies[0];
  for (let round = 1; round <= 2; round++) {
    for (let i = 0; i < 40 && d.state !== 'stagger'; i++) { w.tap('light'); w.sim(0.1); }
    assert.equal(w.saw('stagger').length, round);
    w.sim(3);
    assert.equal(d.state, 'free');
    assert.equal(d.poise, d.maxPoise);
  }
});

test('soak: random input against every enemy never throws or loses a position', () => {
  for (const kind of [...Object.keys(ENEMIES)]) for (let seed = 1; seed <= 4; seed++) {
    const w = world([], { seed });
    w.game.loadLevel(ohrada(kind));
    w.game.player.x = 350;
    let r = seed * 7919;
    const roll = n => (r = (r * 48271) % 2147483647) % n;
    w.sim(40, () => {
      const action = ['left', 'right', 'down', 'jump', 'light', 'light', 'heavy', 'guard', 'dodge'][roll(9)];
      if (roll(3)) w.input.press(action); else w.input.release(action);
      if (roll(400) === 0) w.game.throwAt({ x: 200, y: 180 });
      for (const a of w.game.actors) assert.ok(Number.isFinite(a.x + a.y + a.hp + a.poise), `${kind} seed ${seed}`);
      if (w.game.mode === 'wiped') w.game.newRun('easy');
    });
  }
});

test('bodies: a dummy does not block the way, a beaten fighter stays in the ring', () => {
  const d = world([{ type: 'enemy', kind: 'dummy', id: 'd', x: 13, y: 13 }]);
  d.input.press('right'); d.sim(1);
  assert.ok(d.game.player.x > 290, `stopped at ${d.game.player.x}`);
  const w = ring('jira', 610, 590);
  w.p.facing = 1; w.e.hp = 1; w.tap('light');
  let far = 0; w.sim(1.5, () => { far = Math.max(far, w.e.x); });
  assert.equal(w.e.dead, true);
  assert.ok(far <= 39 * 16 - 10, `flew to ${far}`);
});

test('posts: a hero camping on one is shaken down by those who cannot jump', () => {
  for (const kind of ['jira', 'zvon']) {
    const w = ring(kind, 330, 280);
    w.p.x = 17.5 * 16; w.p.y = 11 * 16; w.e.think = 0;
    w.sim(4, () => { w.p.invulnT = 1; });
    assert.ok(w.saw('post.shake').length >= 1, kind);
  }
});

test('hero mods are read live; a warning lengthens only the first attacks', () => {
  const w = ring('zvon', 350);
  w.game.heroMods.damage = 2; w.p.facing = 1;
  w.tap('light'); w.sim(0.3);
  assert.equal(w.saw('hit')[0].damage, 12);
  w.game.heroMods.earlyTelegraph = 0.1; w.e.warning = { extra: 0.15, attacks: 1 };
  w.e.strike('kopanec'); assert.equal(w.e.attack.extra, 0.25);
  w.e.strike('kopanec'); assert.equal(w.e.attack.extra, 0.1);
});

test('saves: a corrupt file is set aside, a throwing storage does not crash', () => {
  const s = memoryStorage();
  s.setItem('isekai.save', '{oops');
  assert.equal(new SaveStore(s).load(), null);
  assert.equal(s.getItem('isekai.save.broken'), '{oops');
  const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
  assert.equal(world([], { storage: bad }).game.mode, 'play');
});

test('controls: mouse buttons work together, the wheel does not scroll, lost releases recover, keys are where Lucas wants them', () => {
  const win = new EventTarget(), canvas = new EventTarget(), input = new Input();
  const fire = (target, type, props) => {
    const e = Object.assign(new Event(type, { cancelable: true }), props);
    target.dispatchEvent(e);
    return e;
  };
  const original = globalThis.addEventListener;
  globalThis.addEventListener = win.addEventListener.bind(win);
  let devices;
  try { devices = bindDevices(input, canvas); } finally { globalThis.addEventListener = original; }
  fire(canvas, 'mousedown', { button: 2, buttons: 2 });
  fire(canvas, 'mousedown', { button: 0, buttons: 3 });
  assert.ok(input.held('guard') && input.held('light') && input.buffered('light'));
  fire(win, 'mouseup', { button: 0, buttons: 2 });
  assert.deepEqual([input.held('guard'), input.held('light')], [true, false]);
  fire(win, 'mousemove', { buttons: 0 });
  assert.equal(input.held('guard'), false);
  assert.equal(fire(canvas, 'mousedown', { button: 1, buttons: 4 }).defaultPrevented, true);
  assert.equal(input.held('heavy'), true);
  assert.equal(fire(canvas, 'contextmenu', {}).defaultPrevented, true);
  assert.deepEqual([KEYS.KeyF, KEYS.KeyR, KEYS.KeyE], ['guard', 'heavy', 'interact']);
  devices.dispose();
});

test('levels: the arena is valid and mistakes are reported', () => {
  assert.equal(parseLevel(arena).cols, 72);
  assert.throws(() => parseLevel({ id: 'a', rows: ['..', '.'], entities: [] }), /row 1 has 1 tiles/);
  assert.throws(() => parseLevel({ id: 'a', rows: ['.?'], entities: [] }), /"\?" at 1,0/);
  assert.throws(() => parseLevel({ id: 'a', rows: ['..'], entities: [] }), /exactly one player/);
});

test('the day stops before midnight and never wraps, even with a menu open or after long work', () => {
  const w = world(), { today } = w.game.run;
  today.minutes = 1430; const release = w.game.lockControl(); w.sim(20); assert.equal(today.minutes, 1434); release();
  today.minutes += 45; w.sim(.1); assert.equal(today.minutes, 1434);
  today.minutes = 12; w.sim(.1); assert.equal(today.minutes, 1434, 'an old save from after midnight waits in the night too');
  w.game.sleep(); w.sim(.5); near(w.game.run.today.minutes, 420, 1);
});
