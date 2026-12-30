// Venek: cesty mezi místy, mapa, cíl, uložení a smrt. Jádro je skutečné, rozhraní jen přikyvuje.
import test from 'node:test';
import assert from 'node:assert/strict';
import mesto from '../design/mestecko.json' with { type: 'json' };
import venek from '../design/venek.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { parseLevel } from '../core/src/level.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { NODES, PLACES, SHAFTS, WICKET, arrival, exitX, wayTo } from '../game/wilds/places.js';
import { wildLevel } from '../game/wilds/levels.js';
import { textPixels } from '../ui/src/font.js';

function visit(storage = memoryStorage()) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input();
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } });
  const run = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { each?.(); let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  return { game, input, ui, story, run, storage };
}
function outside(storage) {
  const v = visit(storage); v.story.begin('normal');
  Object.assign(v.game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); v.game.run.keep.wish = 'jilec';
  v.story.nextMorning('ohrada'); v.run(1); return v;
}
const leave = v => { v.story.go('@venek_papir'); v.game.bus.emit('stezka', { prop: 'branka' }); v.run(.5); };

test('bez papíru branka mluví, s papírem pustí ven a zpátky', () => {
  const v = outside();
  v.game.bus.emit('stezka', { prop: 'branka' }); assert.equal(v.ui.talk.start, 'mesto.kubat.ven'); v.story.go('@konec');
  leave(v); assert.equal(v.game.level.id, 'plane'); assert.ok(!v.game.locked);
  assert.deepEqual(v.story.wilds.map.seen, ['plane']);
  v.game.bus.emit('stezka', { prop: 'cesta-brana' }); v.run(.5);
  assert.equal(v.game.level.id, 'mestecko'); assert.ok(Math.abs(v.game.player.x - WICKET) < 20); assert.equal(v.game.run.today.flags.venek, undefined);
});

test('kdo dojde na okraj, přejde vedle a neodrazí se hned zpátky', () => {
  const v = outside(); leave(v); v.game.player.x = PLACES.plane.width - 30; v.input.press('right'); v.run(1.5); v.input.release('right');
  assert.equal(v.game.level.id, 'les'); v.run(1); assert.equal(v.game.level.id, 'les');
});

test('každé místo jde projít tam i zpět a cesta ke každému cíli existuje', () => {
  for (const place of Object.values(NODES)) for (const e of place.exits) {
    const back = NODES[e.to].exits.find(q => q.to === place.id); assert.ok(back, `${e.to} nevede zpátky do ${place.id}`);
    const at = arrival(e.to, place.id); assert.ok(at.x >= 34 && at.x <= NODES[e.to].width - 20);
  }
  for (const a of Object.keys(NODES)) for (const b of Object.keys(NODES)) if (a !== b) assert.ok(wayTo(a, b), `${a} -> ${b}`);
  assert.equal(wayTo('plane', 'doupe', e => e.id !== 'dira').to, 'skaly');
});

test('po každém kopci se dá běžet oběma směry a hrdina se nohama nezvedne', () => {
  for (const place of Object.values(PLACES).filter(p => p.terrain)) for (const [x, key] of [[60, 'right'], [place.width - 60, 'left']]) {
    const v = visit(); v.game.loadLevel(wildLevel(place.id, { x })); v.game.newRun('normal'); const p = v.game.player; let air = 0;
    v.input.press(key); for (let i = 0; i < 120 * 40 && (key === 'right' ? p.x < place.width - 40 : p.x > 40); i++) { v.game.step(v.input); if (!p.onGround) air++; assert.ok(Math.abs(p.y - v.game.level.ground(p.x)) < 1 || p.onOneway); }
    assert.ok(key === 'right' ? p.x > place.width - 60 : p.x < 60, `${place.id} ${key}: ${p.x}`); assert.equal(air, 0, place.id);
  }
});

test('na každou větev, římsu a lávku se dá doskočit', () => {
  for (const place of Object.values(PLACES)) {
    const v = visit(); v.game.loadLevel(wildLevel(place.id, { x: 100 })); v.game.newRun('normal');
    const { game, input } = v, p = game.player, { ledges } = place, reached = new Set(), queue = [null];
    const land = (x, y, dir, delay) => {
      Object.assign(p, { x, y, vx: 0, vy: 0, onGround: true }); game.props = []; const go = dir < 0 ? 'left' : 'right';
      for (const k of ['left', 'right', 'jump']) input.release(k); game.step(input); if (dir && !delay) input.press(go); input.press('jump');
      for (let i = 0; i < 420; i++) { if (dir && i === delay && delay) input.press(go); game.step(input); if (p.bounced) reached.add(p.bounced.id); if (i > 5 && p.onGround) break; }
      return ledges.find(l => !l.bounce && Math.abs(l.y - p.y) < 1 && p.x > l.x0 - 8 && p.x < l.x1 + 8);
    };
    const floor = x => place.height ? 496 : game.level.ground(x);
    while (queue.length) {
      const from = queue.shift(), spots = [];
      if (!from) for (const l of ledges) for (let x = l.x0 - 60; x <= l.x1 + 60; x += 12) { if (x > 30 && x < place.width - 30) spots.push([x, floor(x)]); } else for (let x = from.x0 + 2; x <= from.x1 - 2; x += 10) spots.push([x, from.y]);
      for (const [x, y] of spots) for (const [dir, delay] of [[0, 0], [1, 0], [-1, 0], [1, 25], [-1, 25]]) { const hit = land(x, y, dir, delay); if (hit && !reached.has(hit.id)) { reached.add(hit.id); queue.push(hit); } }
    }
    assert.deepEqual(ledges.filter(l => !reached.has(l.id)).map(l => l.id), [], place.id);
  }
});

test('body pro ostatní leží na zemi, ne ve skále', () => {
  for (const place of Object.values(PLACES)) {
    const level = parseLevel(wildLevel(place.id));
    for (const s of place.spots) { const y = s.y ?? level.ground(s.x); assert.ok(s.x > 20 && s.x < place.width - 20); assert.ok(!level.solidAt(s.x, y - 8), `${place.id} ${s.id} ve skále`); if (s.y) assert.ok(level.solidAt(s.x, y + 4), `${place.id} ${s.id} visí`); if (s.range) assert.ok(s.x >= s.range[0] && s.x <= s.range[1]); }
  }
});

test('cíl vede přes správné východy a po dosažení zmizí', () => {
  const v = outside(); leave(v); const { wilds } = v.story;
  wilds.setGoal({ place: 'stola', x: 640, label: 'Ruda' });
  assert.equal(wilds.lead().x, PLACES.plane.exits.find(e => e.to === 'skaly').x);
  v.game.bus.emit('stezka', { prop: 'cesta-stezka' }); v.run(.5); assert.equal(wilds.lead().x, exitX(PLACES.skaly, PLACES.skaly.exits[1]));
  v.game.bus.emit('stezka', { prop: 'cesta-stola' }); v.run(.5); assert.ok(wilds.lead().here);
  v.game.player.x = 640; v.run(.2); assert.equal(wilds.map.goal, null);
});

test('zkratka z doupěte se otevře až zevnitř', () => {
  const v = outside(); leave(v); v.story.wilds.go('kruh'); v.run(.5);
  v.game.bus.emit('stezka', { prop: 'cesta-dira' }); v.run(.5); assert.equal(v.game.level.id, 'kruh');
  v.story.wilds.go('doupe'); v.run(.5); v.game.bus.emit('stezka', { prop: 'cesta-dira' }); v.run(.5); assert.equal(v.game.level.id, 'kruh');
  v.game.bus.emit('stezka', { prop: 'cesta-dira' }); v.run(.5); assert.equal(v.game.level.id, 'doupe');
});

test('uložená hra pokračuje venku, smrt vrací do města a mapu si hrdina pamatuje', () => {
  const v = outside(); leave(v); v.game.player.x = 900; v.run(.2); v.game.save();
  const w = visit(v.storage); w.story.resume(); w.run(.2); assert.equal(w.game.level.id, 'plane'); assert.ok(Math.abs(w.game.player.x - 900) < 5);
  w.game.player.hp = 0; w.game.playerDied(); w.run(12);
  assert.equal(w.game.level.id, 'mestecko'); assert.ok(!w.story.wilds.hasPaper); assert.deepEqual(w.story.wilds.map.seen, ['plane']);
});

test('omráčený venku se probere u branky', () => {
  const v = outside(); leave(v); v.game.playerDefeated({ id: 'x', def: { defeat: 'knockout' } }); v.run(6);
  assert.equal(v.game.level.id, 'mestecko'); assert.equal(v.game.mode, 'play'); assert.ok(!v.game.locked); assert.equal(v.game.run.deaths, 0);
});

test('Kubát platí za každý nový kousek mapy jednou', () => {
  const v = outside(); leave(v); const { today } = v.game.run; today.coins = 0;
  assert.equal(v.story.vars().mapa_novych, 1); v.story.go('@venek_ukaz'); assert.equal(today.coins, venek.odmena); assert.equal(v.story.vars().mapa_novych, 0);
});

test('systém dostane, co mu smlouva slibuje', async () => {
  const { SYSTEMS } = await import('../game/wilds/systems.js'); const log = [];
  const probe = { id: 'zkouska', enter(w) { log.push(['enter', w.id, w.random()]); w.add({ id: 'pytel', kind: 'pytel', x: 300, text: 'Vzít' }); w.today.n = (w.today.n ?? 0) + 1; w.memo.m = 1; w.keep.k = 1; w.mark({ id: 'pytel', x: 300, label: 'Pytel', icon: 'hvezda', known: false }); }, use(w, p) { log.push(['use', p.id]); w.remove(p.id); }, input: (w, a, down) => a === 'heavy' && log.push([a, down]) > 0, go: (w, id) => id === '@zkouska_x' && log.push([id]) > 0, vars: () => ({ zkouska: 7 }), won: () => true };
  SYSTEMS.push(probe);
  try {
    const v = outside(); leave(v); const { wilds } = v.story, w = wilds.worlds.get(probe);
    const prop = wilds.prop('pytel'); assert.ok(Math.abs(prop.py - v.game.level.ground(300)) < 1); v.game.use(prop); assert.equal(wilds.prop('pytel'), undefined);
    assert.equal(v.story.vars().zkouska, 7); v.story.go('@zkouska_x'); assert.equal(w.today.n, 1);
    assert.ok(!wilds.map.marks['zkouska.pytel'].known); v.game.player.x = 290; v.run(.1); assert.ok(wilds.map.marks['zkouska.pytel'].known);
    v.game.sleep(); assert.deepEqual(w.today, {}); assert.equal(w.memo.m, 1);
    assert.deepEqual(log.slice(1, 3), [['use', 'pytel'], ['@zkouska_x']]);
  } finally { SYSTEMS.splice(SYSTEMS.indexOf(probe), 1); }
});

test('texty venku umí písmo', () => {
  const all = [...Object.values(venek.hlasky), ...Object.values(venek.mapa), ...Object.values(venek.popisky), ...Object.values(PLACES).map(p => p.name), ...['ven', 'vim', 'mapa'].flatMap(k => mesto.dialogy[`mesto.kubat.${k}`].radky.map(r => r.text))];
  for (const text of all) for (const ch of text.replace(/[{}|]/g, '')) if (ch.trim() && ch !== '?' && ch !== '_') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${text}: ${ch}`);
});

test('mapa ukáže jen to, co hrdina zná nebo na co mu někdo ukázal, a zapíše cíl', async () => {
  const { MapSheet } = await import('../ui/src/map.js'); const v = outside(); leave(v); const { wilds } = v.story, sheet = wilds.sheet();
  assert.deepEqual(sheet.places.filter(p => p.seen).map(p => p.id).sort(), ['mestecko', 'ohrada', 'plane']);
  assert.deepEqual(sheet.places.filter(p => !p.seen).map(p => p.id).sort(), ['les', 'skaly']);
  assert.deepEqual(sheet.route.les, ['plane', 'les']); assert.ok(sheet.paths.length >= 4);
  assert.deepEqual(wilds.sheet().known.sort(), ['mestecko', 'ohrada', 'plane'], 'podruhé už se pláně nekreslí znovu');
  const sent = [], map = new MapSheet((e, d) => sent.push([e, d]), { calm: true }); map.enter(sheet); map.update(.5);
  map.pick(map.items.findIndex(q => q.p.id === 'les' && q.type === 'place')); map.action('confirm');
  const goal = sent.find(([e]) => e === 'ui:goal')[1].goal; wilds.setGoal(goal); assert.equal(wilds.map.goal.place, 'les'); assert.equal(wilds.lead().x, PLACES.plane.width);
  map.action('confirm'); assert.equal(sent.filter(([e]) => e === 'ui:goal').at(-1)[1].goal, null, 'druhé potvrzení cíl zruší');
  map.action('back'); for (let i = 0; i < 30; i++) map.update(.02); assert.ok(sent.some(([e]) => e === 'ui:mapClose'));
  for (const from of map.items.keys()) { const seen = new Set([from]), todo = [from]; while (todo.length) { const at = todo.pop(); for (const a of ['left', 'right', 'up', 'down']) { map.shut = 0; map.sel = at; map.action(a); if (!seen.has(map.sel)) { seen.add(map.sel); todo.push(map.sel); } } } assert.equal(seen.size, map.items.length, 'šipkami se dá dojít všude'); }
});

test('nit ve štole vede do druhého patra přes komín', () => {
  const v = outside(); leave(v); const { wilds } = v.story; wilds.go('stola'); v.run(.5); wilds.setGoal({ place: 'doupe' });
  const { x, here } = wilds.lead(); assert.ok(!here); assert.ok(SHAFTS.some(([a, b]) => x > a && x < b));
  v.game.player.y = 496; assert.equal(wilds.lead().x, PLACES.stola.width);
});

test('otevřená mapa ani rozhovor v noci nepřetočí den', () => {
  const v = outside(); leave(v); v.story.wilds.go('stola'); v.run(1); const { today } = v.game.run; today.minutes = 1430;
  let low = Infinity; v.ui.show('map'); v.run(20, () => { low = Math.min(low, today.minutes); }); v.story.free(); v.run(2, () => { low = Math.min(low, today.minutes); });
  assert.ok(low >= 1430, `hodiny spadly na ${low}`); assert.equal(today.minutes, 1434);
});
