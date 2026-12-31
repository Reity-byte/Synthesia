// Doly: třicet pater, která nikdo nekreslil ručně. Jde v nich dojít dolů i zpátky, žíly mají co dát a strážce drží dveře.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/sber.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { parseLevel } from '../core/src/level.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { BOSS, DEPTHS, FLOORS, MINES, STATIONS, oresOf } from '../game/wilds/depths.js';
import { NODES, PLACES } from '../game/wilds/places.js';
import { wildLevel } from '../game/wilds/levels.js';
import { sber } from '../game/wilds/sber.js';
import { doly, stops } from '../game/wilds/doly.js';
import { Dig } from '../game/gather/dig.js';
import { oreAt } from '../game/gather/labour.js';
import { SYSTEMS } from '../game/wilds/systems.js';
import { MATERIALS, countOf } from '../game/items/bag.js';

const FLOOR = Object.values(DEPTHS), spots = (p, kind) => p.spots.filter(s => s.kind === kind);
function under(place, x, { memo = { krumpac: true }, systems = [sber, doly] } = {}) {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } }); input.filter = (a, d) => story.wilds.input(a, d);
  const run = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { if (each?.() === false) return; let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); } };
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today, { day: 2, minutes: 700 }); Object.assign(game.run.today.flags, { papir: true, venek_memo: { sber: memo } }); story.wilds.systems = systems; story.wilds.go(place, x); run(.4);
  const w = story.wilds.worlds.get(sber), tap = (k, s = .05) => { input.press(k); run(s); input.release(k); };
  return { game, story, input, ui, run, tap, w, get p() { return game.player; }, get f() { return sber.field(w); } };
}

test('tři doly po deseti patrech, každé má dveře nahoru i dolů a čím níž, tím tíž', () => {
  assert.equal(FLOOR.length, Object.keys(MINES).length * FLOORS);
  for (const p of FLOOR) {
    const level = parseLevel(wildLevel(p.id)); assert.ok(p.dark && p.nalezy.length && p.nebezpeci >= 1 && p.nebezpeci <= 5); assert.equal(p.exits.length, p.patro === FLOORS ? 1 : 2);
    for (const s of [...p.spots, ...p.exits, ...(p.kos ? [p.kos] : [])]) { assert.ok(!level.solidAt(s.x, s.y - 8) && !level.solidAt(s.x, s.y - 40), `${p.id} ${s.id ?? 'kos'} ve skále`); for (const o of [-12, 12]) assert.ok(level.solidAt(s.x + o, s.y + 4), `${p.id} ${s.id ?? 'kos'} visí`); }
    for (const s of spots(p, 'nepratele')) for (let x = s.range[0] + 8; x < s.range[1] - 8; x += 8) assert.ok(level.solidAt(x, s.y + 4) && !level.solidAt(x, s.y - 10), `${p.id} ${s.id} dosah přes díru`);
    const things = [...spots(p, 'ruda'), ...p.exits, ...(p.kos ? [p.kos] : [])]; for (const a of things) for (const b of things) if (a !== b && a.y === b.y) assert.ok(Math.abs(a.x - b.x) > 38, `${p.id}: ${a.id ?? 'kos'} a ${b.id ?? 'kos'} přes sebe`);
    if (BOSS.includes(p.patro)) { const [s] = spots(p, 'strazce'); assert.ok(s.range[1] - s.range[0] >= 520); assert.equal(spots(p, 'nepratele').length, 0); } else { assert.ok(spots(p, 'ruda').length >= 10, p.id); assert.ok(spots(p, 'nepratele').length >= 4, p.id); }
    if (p.patro > 1) assert.ok(p.hloubka > DEPTHS[`${p.dul}-${p.patro - 1}`].hloubka);
  }
  for (const [dul, m] of Object.entries(MINES)) assert.ok(PLACES[m.nad].exits.some(e => e.to === `${dul}-1`));
});
test('každým patrem se dá dojít od žebříku k díře dolů a zase vylézt', () => {
  for (const p of FLOOR) {
    const go = (from, to) => {
      const game = new Game({ level: wildLevel(p.id, from), storage: memoryStorage(), seed: 1 }), input = new Input(); game.newRun('normal'); game.loadLevel(wildLevel(p.id, from)); const h = game.player, hold = new Set(), set = (k, on) => { if (on && !hold.has(k)) { hold.add(k); input.press(k); } if (!on && hold.has(k)) { hold.delete(k); input.release(k); } }; let stuck = 0, last = h.x, aim = to.x, jump = false; const climb = to.y < from.y;
      for (let i = 0; i < 120 * 90; i++) {
        if (Math.abs(h.x - to.x) < 14 && Math.abs(h.y - to.y) < 6) return true;
        if (h.onGround) {                                                     // cíl se vybírá jen ze země, ve skoku se k němu letí
          const at = Math.max(0, Math.ceil((h.y - 224) / 272 - .02)), goal = Math.round((to.y - 224) / 272), here = p.sachty.find(q => h.onOneway && h.x > q[0] - 8 && h.x < q[1] + 8);
          jump = false; aim = to.x;
          if (here) {                                                          // na lávce: na další lávku ve směru cesty, z poslední ven
            const rungs = p.ledges.filter(l => l.x0 >= here[0] && l.x1 <= here[1] && Math.abs(l.y - h.y) < 60), next = rungs.find(l => climb ? l.y < h.y - 4 : l.y > h.y + 4), mid = (here[0] + here[1]) / 2;
            aim = next ? (next.x0 + next.x1) / 2 : climb ? ((goal < at ? p.sachty.find(q => q[2] === at - 1)[0] : to.x) > mid ? here[1] + 30 : here[0] - 30) : h.x > mid ? here[0] + 24 : here[1] - 24; jump = climb;
          } else if (goal > at) { const s = p.sachty.find(q => q[2] === at); aim = (s[0] + s[1]) / 2; }
          else if (goal < at) { const s = p.sachty.find(q => q[2] === at - 1), first = p.ledges.filter(l => l.x0 >= s[0] && l.x1 <= s[1]).sort((a, b) => b.y - a.y).find(l => l.y < h.y - 4); aim = (first.x0 + first.x1) / 2; jump = Math.abs(aim - h.x) < 30; }
        }
        const d = aim - h.x; set('left', d < -3); set('right', d > 3); if (i % 24 === 0) { stuck = Math.abs(h.x - last) < 2 && Math.abs(d) > 12 ? stuck + 1 : 0; last = h.x; } if (stuck && h.onGround) jump = true;
        set('jump', jump && h.onGround || hold.has('jump') && h.vy < 0); game.step(input);
      }
      return `${Math.round(h.x)},${Math.round(h.y)}`;
    };
    const up = p.exits[0], down = p.exits[1]; if (!down) continue; assert.equal(go(up, down), true, `${p.id} dolů`); assert.equal(go(down, up), true, `${p.id} nahoru`);
  }
});
test('hlouběji je vzácnější ruda, poklad leží jen za strážcem a všechno jde do batohu', () => {
  for (const z of Object.values(data.zily)) { assert.ok(MATERIALS[z.ruda], z.ruda); assert.ok([undefined, 'zar', 'blesk', 'krehka', 'tah'].includes(z.povaha)); }
  const seen = new Set(); let shallow = 0, deep = 0;
  for (const p of FLOOR) for (const s of spots(p, 'ruda')) for (const dug of [undefined, 3, 7]) { const kind = oreAt(p, s, `${p.id}.${s.id}`, dug); assert.ok(data.zily[kind], kind); seen.add(kind); const c = MATERIALS[data.zily[kind].ruda].stupen; if (p.patro < 4) shallow = Math.max(shallow, c); if (!s.best && ['ruda_srdce', 'kost_zeber'].includes(data.zily[kind].ruda)) assert.fail('poklad jen tak v chodbě'); if (p.patro > 8) deep = Math.max(deep, c); }
  for (const kind of Object.keys(data.zily)) assert.ok(seen.has(kind) || Object.values(data.rudy).flat().includes(kind), `${kind} nikde neleží`); assert.ok(shallow < deep && deep === 6);
  for (const dul of Object.keys(MINES)) for (let n = 1; n <= FLOORS; n++) assert.ok(oresOf(dul, n).length >= 3, `${dul} ${n}`);
});
test('křehkou žílu silná rána rozdrtí, magnetovec si krumpáč přitáhne', () => {
  const dig = heavy => { const d = new Dig(data.zily.safir, () => .3); while (!d.done) { d.aim = d.spot; d.strike(heavy); d.stress = 0; } return d.pieces.map(p => p.jakost); }; assert.ok(dig(false).every(j => j === 3)); assert.ok(dig(true).every(j => j === 1));
  const m = new Dig(data.zily.magnet, () => .99); m.aim = 0; m.strike(); m.strike(); assert.equal(m.aim, 2);
});
test('sirná žíla popálí, bouřková kopne, ale nikdy nezabijí', () => {
  for (const kind of ['sirna', 'blesk']) { const g = under('hlubina-1'), v = g.f.labour.veins[0]; v.kind = kind; g.p.x = v.x - 20; g.p.y = v.y; g.run(.2); g.f.labour.use({ kind: 'zila', thing: v }); g.run(.7); assert.equal(g.f.job?.thing, v); g.p.hp = 3; v.dig.aim = (v.dig.spot + 1) % 3; g.tap('light'); g.run(.4); assert.ok(g.p.hp >= 1 && g.p.hp < 3, kind); assert.ok(!g.p.dead); }
});
test('strážce drží cestu dolů, dokud nepadne; pak zůstane volná i pro nit', () => {
  const g = under('hlubina-5', 1080), { wilds } = g.story, door = () => { g.game.bus.emit('stezka', { prop: 'cesta-dolu' }); g.run(.5); return g.w.id; }; assert.equal(door(), 'hlubina-5'); assert.equal(g.story.barkState.text, data.hlasky.zamceno);
  wilds.setGoal({ place: 'hlubina-7' }); assert.equal(wilds.lead(), null); g.game.bus.emit('strazce.padl', { patro: 5, dul: 'hlubina', kind: 'x' }); assert.ok(wilds.lead().x > 1000); assert.equal(door(), 'hlubina-6');
});
test('koš jezdí jen tam, kde už hrdina byl', () => {
  const g = under('koreni-1', DEPTHS['koreni-1'].kos.x); g.tap('interact'); g.run(.2); assert.ok(!doly.busy()); g.story.wilds.go('koreni-3'); g.run(.3); assert.deepEqual(stops(g.game.run, 'koreni'), [1, 3]); g.p.x = DEPTHS['koreni-3'].kos.x; g.run(.2); g.tap('interact'); g.run(.3); assert.ok(doly.busy());
  g.tap('jump'); g.run(.1); g.tap('light'); g.run(2); assert.equal(g.w.id, 'koreni-1'); assert.ok(Math.abs(g.p.x - DEPTHS['koreni-1'].kos.x) < 12); assert.ok(!doly.busy()); assert.ok(STATIONS.every(n => DEPTHS[`sluj-${n}`].kos));
});
test('v koši se klávesou S jede dolů i ve hře se všemi systémy', () => {
  const g = under('hlubina-1', DEPTHS['hlubina-1'].kos.x, { systems: SYSTEMS }); g.game.run.keep.kose = { hlubina: [1, 3] }; g.game.enemies.length = 0; g.p.x = DEPTHS['hlubina-1'].kos.x; g.run(.2);
  g.tap('interact'); g.run(.3); assert.ok(doly.busy()); g.tap('down'); g.run(.1); g.tap('interact'); g.run(2); assert.equal(g.game.level.id, 'hlubina-3');
});
test('mapa ukáže povrch, ne třicet pater, a hra se v patře uloží', () => {
  const g = under('sluj-2'); g.story.wilds.map.seen.push('plane', 'skaly'); const sheet = g.story.wilds.sheet(); assert.ok(!sheet.places.some(p => NODES[p.id].patro > 1)); assert.equal(sheet.here.place, 'sluj-2'); assert.ok(sheet.here.k > 0 && sheet.here.k < 1); assert.equal(g.game.run.today.flags.venek.place, 'sluj-2'); assert.ok(g.story.wilds.resumeLevel());
  for (const q of sber.ukoly(g.w)) assert.ok(PLACES[q.place] && !/[{}]/.test(q.text)); for (const p of Object.values(PLACES)) assert.ok(p.nalezy.every(id => MATERIALS[id]) && p.nebezpeci);
});
test('vykopaná žíla v patře dá rudu a druhý den je pořád prázdná', () => {
  const g = under('hlubina-1'), v = g.f.labour.veins.find(q => q.y === 224), ore = data.zily[v.kind]; g.p.x = v.x - 20; g.run(.2); g.f.labour.use({ kind: 'zila', thing: v }); g.run(60, () => { const d = g.f.job?.thing.dig; if (!d) return false; if (g.f.labour.swing) return; if (d.aim !== d.spot) g.tap(d.aim < d.spot ? 'jump' : 'down', .02); else g.tap('light', .02); }); g.run(1); g.story.wilds.go('hlubina-2'); g.run(.3); assert.equal(countOf(g.game.run, ore.ruda), ore.kousku);
  g.game.run.today.day++; g.story.wilds.go('hlubina-1'); g.run(.3); assert.ok(g.f.labour.veins.find(q => q.id === v.id).empty);
});
