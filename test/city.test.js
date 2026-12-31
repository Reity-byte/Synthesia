// Velké město: cesta za podpisem, průchod bránou, čtvrti, lidé a řeči. Jádro i příběh jsou skutečné, rozhraní je náhradní.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';
import { textPixels } from '../ui/src/font.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { CITY, PORTAL } from '../game/city/places.js';
import { PEOPLE } from '../game/city/index.js';
import { wildLevel } from '../game/wilds/levels.js';
import { Easel } from '../game/easel.js';
import { createCity } from '../game/scenes/city.js';
import data from '../design/velke-mesto.json' with { type: 'json' };
import brod from '../design/mestecko.json' with { type: 'json' };
import navic from '../design/mesto-navic.json' with { type: 'json' };

const NODES = { ...brod.dialogy, ...navic.dialogy, ...data.dialogy };
function visit(storage = memoryStorage()) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input(), said = [];
  const ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (story.barkState && said.at(-1) !== story.barkState.text) said.push(story.barkState.text); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  /** Projde rozhovor až na konec, volby podle úryvků textu. */
  const converse = (...picks) => { let id = ui.talk.start; const { vars } = ui.talk; while (id[0] !== '@') { const n = NODES[id], open = (n.volby ?? []).filter(o => check(o.kdyz, vars)), o = open.find(q => picks.some(p => q.text.includes(p))) ?? open.at(-1); id = o?.do ?? n.do; if (o) picks = picks.filter(p => !o.text.includes(p)); } ui.screen = 'hud'; story.go(id); return id; };
  return { game, input, ui, story, run, converse, said, storage, flags: () => game.run.today.flags };
}
const inTown = () => { const v = visit(); v.story.begin('normal'); v.game.run.keep.wish = 'jilec'; v.story.nextMorning('ohrada'); v.run(1); v.flags().papir = true; return v; };
const inCity = (pass = 'zvon', place = 'hradby') => { const v = inTown(); Object.assign(v.flags(), { propustka: pass, vpusten: true }); v.story.wilds.go(place); v.run(.5); return v; };

test('bez podpisu brána nepustí, s ním ano a podruhé už bez řečí', () => {
  const v = inTown(); v.game.bus.emit('stezka', { prop: 'velke-mesto' }); assert.equal(v.ui.talk.start, 'mesto.kubat'); v.converse(); assert.equal(v.game.level.id, 'mestecko');
  v.flags().propustka = 'hromek'; v.game.bus.emit('stezka', { prop: 'velke-mesto' }); assert.equal(v.converse(), '@mesto_brana'); v.run(.5);
  assert.equal(v.game.level.id, 'hradby'); v.story.wilds.go('mestecko'); v.run(.5); assert.ok(Math.abs(v.game.player.x - PORTAL) < 60);
  v.game.bus.emit('stezka', { prop: 'velke-mesto' }); v.run(.5); assert.equal(v.game.level.id, 'hradby');
});

test('podpis dá Zvon, Hromek, Kubát i Klika a každý za své', () => {
  const zvon = inTown(); zvon.flags().zvon_osud = 'spojenec'; zvon.story.talk('mesto.zvon'); zvon.converse('Podepíšeš'); assert.equal(zvon.flags().propustka, 'zvon');
  const hromek = inTown(); hromek.story.talk('mesto.mechova'); hromek.converse('Podepsal by'); assert.ok(!hromek.flags().propustka);
  (hromek.game.run.today.prace ??= {}).dobrych = 3; hromek.story.talk('mesto.mechova'); hromek.converse('tři dobrý'); assert.equal(hromek.flags().propustka, 'hromek');
  const klika = inTown(); klika.game.run.today.coins = 39; klika.story.talk('mesto.klika'); klika.converse('jako pán', 'Beru'); assert.ok(!klika.flags().propustka);
  klika.game.run.today.coins = 45; klika.story.talk('mesto.klika'); klika.converse('jako pán', 'Beru'); assert.equal(klika.flags().propustka, 'padelek'); assert.equal(klika.game.run.today.coins, 5);
  const mapa = inTown(); mapa.story.wilds.map.seen.push('plane', 'les', 'hvozd', 'kruh', 'skaly', 'stola', 'doupe'); mapa.story.talk('mesto.kubat'); mapa.converse('Něco jsem'); mapa.story.talk('mesto.kubat'); mapa.converse('celej svět'); assert.equal(mapa.flags().propustka, 'razitko');
  const nic = inTown(); delete nic.flags().papir; nic.story.talk('mesto.mechova'); assert.equal(nic.converse('Podepsal', 'tři dobrý'), '@konec');
});

test('padělek setník pozná a dá se z toho ven třemi způsoby', () => {
  for (const [pick, place, coins] of [['falešnej', 'hradby', 30], ['osobně', 'mestecko', 30], ['Vypadl', 'hradby', 10]]) {
    const v = inCity('padelek'); v.game.run.today.coins = 30; v.game.player.x = PEOPLE.bruna[1] - 40; v.run(.2);
    assert.equal(v.ui.talk?.start, 'mesto.bruna.padelek'); v.converse(pick); v.run(.5); assert.equal(v.game.level.id, place); assert.equal(v.game.run.today.coins, coins);
    if (place === 'hradby') { v.game.player.x = PEOPLE.bruna[1] - 40; v.run(.3); assert.equal(v.ui.screen, 'hud', 'podruhé už se neptá'); }
  }
  const v = inCity('zvon'); v.game.player.x = PEOPLE.bruna[1]; v.run(.3); assert.equal(v.ui.screen, 'hud');
});

test('dopis projde celým městem a zaplatí se jednou', () => {
  const v = inCity(); v.game.run.today.coins = 0; v.story.talk('mesto.bruna'); v.converse('Potřebujete', 'Dej to'); v.story.wilds.go('zvonice'); v.run(.5);
  v.story.talk('mesto.ticho'); v.converse('Nesu dopis'); v.story.wilds.go('hradby'); v.run(.5); v.story.talk('mesto.bruna'); v.converse('doručenej'); assert.equal(v.game.run.today.coins, data.ceny.dopis);
  v.story.talk('mesto.bruna'); v.converse('doručenej'); assert.equal(v.game.run.today.coins, data.ceny.dopis);
});

test('nocleh ve městě: ráno i návrat ze smrti začínají u hostince, omráčení u strážnice', () => {
  const v = inCity('zvon', 'trh'); v.game.run.today.coins = 20; v.story.talk('mesto.havlova'); v.converse('Přespím'); v.run(1);
  assert.equal(v.game.level.id, 'trh'); assert.equal(v.game.run.today.minutes < 430, true); assert.equal(v.game.run.today.coins, 12); assert.equal(v.flags().propustka, 'zvon');
  const w = visit(v.storage); w.story.resume(); w.run(.3); assert.equal(w.game.level.id, 'trh');
  w.story.wilds.go('podbrodi'); w.run(.5); w.game.player.hp = 0; w.game.playerDied(); w.run(12); assert.equal(w.game.level.id, 'trh'); assert.equal(w.flags().propustka, 'zvon');
  w.story.wilds.go('vahy'); w.run(.5); w.game.playerDefeated({ id: 'x', def: { defeat: 'knockout' } }); w.run(6); assert.equal(w.game.level.id, 'hradby'); assert.ok(!w.game.locked);
});

test('mapa má dvě strany a věž ukáže celé město', async () => {
  const { MapSheet } = await import('../ui/src/map.js'), v = inCity(), { wilds } = v.story, rub = wilds.sheet(), lic = wilds.sheet(false);
  assert.ok(rub.rub && rub.flip && !lic.rub && lic.flip); assert.ok(rub.places.some(p => p.id === 'hradby') && !lic.places.some(p => p.id === 'hradby')); assert.ok(lic.places.some(p => p.id === 'plane'));
  v.story.wilds.go('zvonice'); v.run(.5); v.story.talk('mesto.vez'); v.converse(); assert.equal(wilds.sheet().places.filter(p => p.seen).length, 7);
  const sent = [], map = new MapSheet((e, d) => sent.push([e, d]), {}); map.enter(wilds.sheet()); map.pick(map.items.findIndex(i => i.type === 'flip')); map.update(.5); map.action('confirm'); assert.deepEqual(sent.at(-1), ['ui:mapFlip', { rub: false }]);
  for (const place of Object.keys(CITY)) assert.ok(data.popisky[place], place);
});

test('každé dveře něco udělají nebo řeknou, i když je nikdo neobsadil', () => {
  for (const place of Object.values(CITY)) { const v = inCity('zvon', place.id); for (const d of place.spots.filter(s => s.kind === 'dvere')) { const p = v.story.wilds.prop(d.id); assert.ok(p?.use?.text, `${place.id} ${d.id}`); if (p.kind === 'zavreno') { v.game.use(p); assert.equal(v.story.barkState?.text, data.dvere[d.id][1]); v.story.barkState = null; } } }
});

test('na každou lávku, římsu a plachtu ve městě se dá doskočit', () => {
  for (const place of Object.values(CITY)) {
    const v = visit(); v.game.loadLevel(wildLevel(place.id, { x: 100 })); v.game.newRun('normal');
    const { game, input } = v, p = game.player, { ledges } = place, reached = new Set(), queue = [null];
    const land = (x, y, dir, delay) => {
      Object.assign(p, { x, y, vx: 0, vy: 0, onGround: true }); game.props = []; const go = dir < 0 ? 'left' : 'right';
      for (const k of ['left', 'right', 'jump']) input.release(k); game.step(input); if (dir && !delay) input.press(go); input.press('jump');
      for (let i = 0; i < 420; i++) { if (dir && i === delay && delay) input.press(go); game.step(input); if (p.bounced) reached.add(p.bounced.id); if (i > 5 && p.onGround) break; }
      return ledges.find(l => !l.bounce && Math.abs(l.y - p.y) < 1 && p.x > l.x0 - 8 && p.x < l.x1 + 8);
    };
    while (queue.length) {
      const from = queue.shift(), spots = [];
      if (!from) for (const l of ledges) for (let x = l.x0 - 60; x <= l.x1 + 60; x += 12) { if (x > 30 && x < place.width - 30) spots.push([x, 224]); } else for (let x = from.x0 + 2; x <= from.x1 - 2; x += 10) spots.push([x, from.y]);
      for (const [x, y] of spots) for (const [dir, delay] of [[0, 0], [1, 0], [-1, 0], [1, 25], [-1, 25]]) { const hit = land(x, y, dir, delay); if (hit && !reached.has(hit.id)) { reached.add(hit.id); queue.push(hit); } }
    }
    assert.deepEqual(ledges.filter(l => !reached.has(l.id)).map(l => l.id), [], place.id);
  }
});

test('texty velkého města: písmo je umí, vejdou se a vedou někam', () => {
  const plain = (t, f) => t.replace(/\{([^{|}]*)\|([^{|}]*)\}/g, f ? '$2' : '$1').replace('{prezdivka}', 'Zlomenej zvon').replace(/\{\w+\}/g, '12');
  const glyphs = (id, t) => { for (const ch of t) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`); };
  for (const [id, n] of [...Object.entries(data.dialogy), ...Object.entries(brod.dialogy)]) { for (const { text, kdo } of n.radky) for (const f of [0, 1]) { const t = plain(text, f); glyphs(id, t); assert.ok(wrap(t, TALK.width).length <= 3, `${id}: ${t}`); if (id in data.dialogy) assert.ok(kdo === 'mysl' || kdo in data.jmena, kdo); }
    for (const go of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(go[0] === '@' || NODES[go], `${id} vede na ${go}`); }
  for (const s of data.slyset) { assert.ok(s.x > 0 && s.x < CITY[s.misto].width, s.id); for (const r of s.radky) { glyphs(s.id, plain(r.text, 0)); assert.ok(r.kdo in data.jmena); } }
  for (const [id, [use, say]] of Object.entries(data.dvere)) glyphs(id, use + plain(say, 0)); for (const t of [...Object.values(data.popisky), ...Object.values(data.hlasky), ...Object.values(data.mapa)]) glyphs('mapa', plain(t, 0));
});

test('řeči na ulici zazní a každá čtvrť jich má pár', () => {
  const v = inCity(); v.game.player.x = 560; v.run(8); assert.ok(v.said.some(t => t.includes('Zvon')), v.said.join('|'));
  for (const id of Object.keys(CITY)) if (id !== 'kolbiste') assert.ok(data.slyset.filter(s => s.misto === id).length >= 3, id);
});

test('každá čtvrť se nakreslí ve dne, v noci i v dešti', () => {
  const easel = new Easel();
  for (const id of Object.keys(CITY)) { const s = createCity(easel, id); for (const [from, to, k, rain] of [['dopoledne', 'dopoledne', 1, 1], ['odpoledne', 'soumrak', .5, 0], ['noc', 'noc', 1, 0]]) { s.setSky({ from, to, k }, true); s.S.rain = rain; for (const cam of [0, CITY[id].width - 480]) { easel.cam = cam; for (let i = 0; i < 40; i++) s.step({ x: cam + 100 + i * 4, y: 224, vx: 2.4, vy: 0, face: 1, ground: true, free: true, calm: false }); s.punch(cam + 200, 224, 1); let drawn = 0; s.render(cam, () => drawn++, {}); assert.equal(drawn, 1); assert.ok(new Set(easel.fin).size > 8, id); } } }
});
