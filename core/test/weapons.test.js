import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOVES } from '../data/moves.js';
import { WEAPONS } from '../data/weapons.js';
import { Game, STEP } from '../src/game.js';
import { Input } from '../src/input.js';

const KINDS = Object.keys(WEAPONS);
function world(druh, entities = [], { seed = 7, zones, rows, weapon = {} } = {}) {
  rows ??= [...Array(14).fill('.'.repeat(60)), '#'.repeat(60)];
  const game = new Game({ level: { id: 't', legend: { '#': { solid: true } }, rows, zones, entities: [{ type: 'player', x: 10, y: 13 }, ...entities] }, seed }), input = new Input(), log = [];
  game.bus.on('*', (e, name) => log.push({ name, ...e }));
  game.newRun('normal');
  game.heroWeapon = druh && { druh, poskozeni: 1, rychlost: 1, vydrz: 1, rarita: 'common', aura: null, vzhled: {}, ...weapon };
  const sim = (seconds, each) => { for (let t = 0, rest = 0; t < seconds; t += 1 / 60) { rest += game.advanceClock(1 / 60); while (rest >= STEP) { rest -= STEP; game.step(input); } each?.(t); } };
  const heavy = (hold = 0) => { input.press('heavy'); if (hold) sim(hold); input.release('heavy'); };
  return { game, input, sim, heavy, p: game.player, tap: a => { input.press(a); input.release(a); }, saw: n => log.filter(e => e.name === n), log };
}
const dummy = (x, id = 'd') => ({ type: 'enemy', kind: 'dummy', id, x, y: 13 });
const foe = (kind, x, extra) => ({ type: 'enemy', kind, id: 'f', x, y: 13, ...extra });

test('every weapon names moves that exist, its chain ends, and no two weapons share a heavy technique', () => {
  const techs = new Set();
  for (const [kind, w] of Object.entries(WEAPONS)) {
    for (const k of ['first', 'dash', 'air', 'heavy', 'slam']) assert.ok(MOVES[w[k]], `${kind}.${k}`);
    let name = w.first, n = 0;
    while (name) { assert.ok(MOVES[name], name); name = MOVES[name].next; assert.ok(++n < 9); }
    assert.ok(MOVES[w.heavy].tech); techs.add(MOVES[w.heavy].tech);
  }
  assert.equal(techs.size, KINDS.length);
});

test('without a weapon the hero still fights with fists', () => {
  const w = world(null, [dummy(11)]);
  w.sim(.1); w.tap('light'); w.sim(.4); w.heavy(.12); w.sim(.6);
  assert.deepEqual(w.saw('hit').map(e => e.move), ['light1', 'heavy']);
});

test('the whole chain of every weapon lands on a dummy', () => {
  for (const kind of KINDS) {
    const w = world(kind, [dummy(11.3)]);
    w.sim(.1);
    const want = []; for (let n = WEAPONS[kind].first; n; n = MOVES[n].next) want.push(n);
    w.input.press('light');
    w.sim(4, () => { if (new Set(w.saw('swing').map(e => e.move)).size < want.length) { w.input.release('light'); w.input.press('light'); } });
    assert.deepEqual([...new Set(w.saw('hit').map(e => e.move))], want, kind);
  }
});

test('katana: flashes to a distant foe, cuts and is back where it started; the camera stays', () => {
  const w = world('katana', [dummy(17)]);
  w.sim(.2); const home = w.p.x, d = w.game.enemies[0]; let far = home, cam = 0; const cam0 = w.game.camera.x;
  w.heavy(.12); w.sim(.8, () => { far = Math.max(far, w.p.x); cam = Math.max(cam, Math.abs(w.game.camera.x - cam0)); });
  assert.ok(d.x - far < 22 && far < d.x, `stood ${d.x - far} from the foe`);
  assert.ok(Math.abs(w.p.x - home) < 1, `ended ${w.p.x - home} from the start`);
  assert.equal(w.saw('hit').length, 1); assert.ok(cam < 60, `camera ran ${cam}`);
  assert.equal(w.p.focus, null);
});

test('katana: a full charge goes through and cuts everybody on the way', () => {
  const w = world('katana', [dummy(14, 'a'), dummy(18, 'b')]);
  w.sim(.2); w.p.game.enemies[0].y = w.p.y;
  w.input.press('heavy'); w.sim(.7); w.input.release('heavy'); w.sim(.8);
  assert.ok(w.saw('hit').some(e => e.target === 'a'));
  assert.ok(Math.abs(w.p.x - 168) < 1);
});

test('katana: a wall stops the flash and it still returns', () => {
  const rows = [...Array(14).fill('.'.repeat(14) + '#' + '.'.repeat(45)), '#'.repeat(60)];
  const w = world('katana', [], { rows }); w.sim(.2); const home = w.p.x; let far = 0;
  w.heavy(.12); w.sim(.8, () => { far = Math.max(far, w.p.x); });
  assert.ok(far > home + 20 && far <= 14 * 16 - 6, `${far}`); assert.ok(Math.abs(w.p.x - home) < 1);
});

test('daggers: appear behind the foe, facing it, and stabs from behind hurt more', () => {
  const w = world('dyky', [dummy(16)]); w.sim(.2);
  w.game.enemies[0].facing = -1;
  const d = w.game.enemies[0]; w.heavy(.12); w.sim(.7);
  assert.ok(w.p.x > d.x, 'stands behind'); assert.equal(w.p.facing, -1);
  assert.equal(w.saw('hit').length, 4); assert.ok(w.saw('hit')[0].special);
});

test('daggers: with a wall behind the foe they strike from the front', () => {
  const rows = [...Array(14).fill('.'.repeat(15) + '#' + '.'.repeat(44)), '#'.repeat(60)];
  const w = world('dyky', [dummy(14)], { rows }); w.sim(.2); w.heavy(.12); w.sim(.7);
  assert.ok(w.p.x < w.game.enemies[0].x); assert.ok(w.saw('hit').length >= 3);
});

test('greatsword: the heavy leaps and lands on the foe; its blows are not interrupted', () => {
  const w = world('obourucak', [dummy(20)]); w.sim(.2); let top = w.p.y;
  w.heavy(.12); w.sim(1.4, () => { top = Math.min(top, w.p.y); });
  assert.ok(w.p.y - top > 24, 'leapt'); assert.equal(w.saw('hit').length, 1);
  assert.equal(w.saw('slam').length, 1);
  const v = world('obourucak', [foe('brawler', 12)]); v.sim(.1); v.p.startAttack('obourucakHeavy'); v.game.enemies[0].startAttack('jab'); v.game.enemies[0].attack.phase = 'active';
  v.p.x = v.game.enemies[0].x - 20; v.game.enemies[0].facing = -1; v.sim(.05);
  const hurt = v.saw('hit').find(e => e.target === 'hero'); assert.ok(hurt?.armored); assert.equal(v.p.attack?.name, 'obourucakHeavy');
});

test('spear: vaults high and dives onto the foe; the far end hurts more', () => {
  const w = world('kopi', [dummy(18)]); w.sim(.2); let top = w.p.y;
  w.heavy(.12); w.sim(1.5, () => { top = Math.min(top, w.p.y); });
  assert.ok(w.p.y - top > 50, `${w.p.y - top}`); assert.equal(w.saw('hit').length, 1); assert.equal(w.p.state, 'free');
  const hit = x => { const v = world('kopi', [dummy(10)]); v.sim(.1); v.game.enemies[0].x = v.p.x + x; v.tap('light'); v.sim(.3); return v.saw('hit')[0].damage; };
  assert.ok(hit(58) > hit(24));
});

test('axe: the whirl hits several times, can walk, and a running combo adds damage', () => {
  const w = world('sekera', [dummy(12)]); w.sim(.2); const x = w.p.x;
  w.input.press('right'); w.heavy(.9); w.sim(1.2);
  assert.ok(w.saw('hit').length >= 3); assert.ok(w.p.x > x + 25);
  const v = world('sekera', [dummy(11)]); v.sim(.1); v.tap('light'); v.sim(.3); v.game.combo = 8; v.game.comboT = 9; v.sim(.4); v.tap('light'); v.sim(.4);
  const [a, b] = v.saw('hit'); assert.ok(b.damage > a.damage * 1.3);
});

test('hammer: stones come out one after another in front', () => {
  const w = world('kladivo', [dummy(17)]); w.sim(.2); w.heavy(1); w.sim(1.4);
  const xs = w.saw('stone').map(e => e.x); assert.ok(xs.length >= 4); assert.deepEqual([...xs].sort((a, b) => a - b), xs);
  assert.ok(w.saw('hit').length >= 1);
});

test('scythe: the heavy hooks everybody ahead, drags them in and cuts them all; a wounded foe hurts more', () => {
  const w = world('kosa', [dummy(15, 'a'), dummy(17, 'b')]); w.sim(.2); const [a, b] = w.game.enemies, from = b.x; let near = b.x;
  w.heavy(.8); w.sim(1.2, () => { near = Math.min(near, b.x); });
  assert.equal(w.saw('reap').length, 1); assert.ok(near < from - 40, `${from} -> ${near}`); assert.ok(near > w.p.x);
  assert.deepEqual(w.saw('hit').map(e => e.target).sort(), ['a', 'a', 'b', 'b']); assert.ok(a.x > w.p.x);
  const hit = hp => { const v = world('kosa', [foe('brawler', 12)]); v.sim(.1); const e = v.game.enemies[0]; e.think = 9; e.x = v.p.x + 30; e.hp = e.maxHp * hp; v.tap('light'); v.sim(.35, () => { e.think = 9; }); return v.saw('hit').find(q => q.who === 'hero').damage; };
  assert.ok(hit(.35) > hit(1) * 1.3);
});

test('scythe: real opponents get dragged too, unless they are in the middle of an attack', () => {
  for (const kind of ['jira', 'vrana', 'rytir']) {
    const w = world('kosa', [foe(kind, 15)]); w.sim(.2); const e = w.game.enemies[0], from = e.x = w.p.x + 85; let near = from; w.heavy(.8, () => { e.think = 9; });
    w.sim(1, () => { e.think = 9; near = Math.min(near, e.x); }); assert.ok(near < from - 25, `${kind}: ${from} -> ${near}`); assert.ok(near > w.p.x, kind);
  }
});

test('scythe: a wall between them holds the dragged foe', () => {
  const rows = [...Array(14).fill('.'.repeat(13) + '#' + '.'.repeat(46)), '#'.repeat(60)], w = world('kosa', [dummy(15)], { rows }); w.sim(.2); w.heavy(1); w.sim(1.2);
  assert.ok(w.game.enemies[0].x > 14 * 16, `${w.game.enemies[0].x}`);
});

test('hammer breaks a shield with any heavy', () => {
  const w = world('kladivo', [foe('rytir', 13, { zone: 'z' })], { zones: [{ id: 'z', x: 0, y: 0, w: 60, h: 14 }] });
  w.sim(.1); const e = w.game.enemies[0]; e.think = 9; e.x = w.p.x + 30; e.facing = -1; w.p.startAttack('kladivoHeavy'); w.sim(.5, () => { e.think = 9; });
  assert.equal(w.saw('guardBreak').length, 1);
});

test('sword: a cut flies on and hits a foe out of reach, once', () => {
  const w = world('mec', [dummy(18)]); w.sim(.2); w.heavy(.8); w.sim(1);
  assert.equal(w.saw('hit').length, 1); assert.equal(w.game.bodies.length, 0);
});

test('sword answers a parry with a riposte; a perfect dodge readies the katana', () => {
  const w = world('mec', [dummy(11)]); w.sim(.1); w.p.riposteT = 1; w.tap('light'); w.sim(.3);
  assert.equal(w.saw('hit')[0].move, 'mecOdveta');
  const k = world('katana', [dummy(15)]); k.sim(.1); k.p.readyT = 1; k.tap('heavy'); k.sim(.05);
  assert.equal(k.p.attack.name, 'katanaHeavy'); assert.equal(k.p.attack.power, 1);
});

test('material, speed, poise and `against` come from outside', () => {
  const dmg = (weapon, against) => { const w = world('mec', [dummy(11)], { weapon }); w.sim(.1); w.game.heroMods.against = against; w.tap('light'); w.sim(.3); return w.saw('hit')[0].damage; };
  assert.equal(dmg({ poskozeni: 2 }), 2 * dmg({})); assert.equal(dmg({}, () => 3), 3 * dmg({}));
  const time = rychlost => { const w = world('mec', [], { weapon: { rychlost } }); w.sim(.1); w.tap('light'); let t = 0; w.sim(1, () => { if (w.p.attack) t++; }); return t; };
  assert.ok(time(1.4) < time(1));
});

test('a flash never leaves a running fight nor triggers other zones', () => {
  const w = world('katana', [foe('brawler', 12, { zone: 'r' })], { zones: [{ id: 'r', x: 5, y: 0, w: 12, h: 14, closed: true }, { id: 'dal', x: 18, y: 0, w: 9, h: 14 }] });
  w.sim(.5); let far = 0; w.game.enemies[0].x = w.p.x - 60; w.p.facing = 1; w.p.invulnT = 9; w.p.startAttack('katanaHeavy', 1); w.sim(.3, () => { far = Math.max(far, w.p.x); });
  assert.ok(far <= 17 * 16, `${far}`); assert.equal(w.saw('zone.enter').some(e => e.zone === 'dal'), false);
});

test('balance: no weapon kills a dummy-like target more than half faster or slower than the average', () => {
  const rate = kind => { const w = world(kind, [dummy(11.2)]); w.sim(.1); let sum = 0; w.game.bus.on('hit', e => { sum += e.critical ? e.damage / 1.5 : e.damage; });
    w.sim(12, () => { w.input.release('light'); w.input.press('light'); const d = w.game.enemies[0]; d.x = w.p.x + 26; }); return sum / 12; };
  const all = Object.fromEntries([null, ...KINDS].map(k => [k ?? 'pesti', Math.round(rate(k) * 10) / 10])), avg = KINDS.reduce((s, k) => s + all[k], 0) / KINDS.length;
  if (process.env.SHOW) console.log(all, avg);
  for (const k of KINDS) assert.ok(all[k] > avg * .65 && all[k] < avg * 1.4, `${k} ${all[k]} vs ${avg}`);
});
