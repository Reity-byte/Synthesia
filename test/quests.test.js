// Magická mapa: sbírání úkolů, obě cesty k ní, patra dolů na papíře a seznam.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/ukoly.json' with { type: 'json' };
import magic from '../design/magicka-mapa.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { questsOf } from '../game/quests.js';
import { addMaterial, countOf } from '../game/items/bag.js';
import { NODES, PLACES, SITES } from '../game/wilds/places.js';
import { MapSheet, SHEET } from '../ui/src/map.js';
import { check } from '../ui/src/dialogue.js';
import { measure } from '../ui/src/font.js';

function visit() {
  const maps = [], game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map: () => maps.push(1) } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); } };
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); return { game, story, ui, run, maps, flags: game.run.today.flags, run_: game.run };
}
const ids = v => questsOf(v.story).map(q => q.id);

test('každý úkol má skutečné místo a text, který se vejde na lístek', () => {
  for (const q of data.ukoly) { assert.ok(q.place in NODES, q.id); assert.ok(q.x > 0 && q.x < NODES[q.place].width, q.id); assert.ok(measure(q.nazev) <= 172, q.nazev); assert.ok(['ukol', 'nabidka'].includes(q.druh)); check(q.kdyz, {}); }
});
test('úkoly přicházejí a mizí podle toho, co se děje, a čtení nic nemění', () => {
  const v = visit(); questsOf(v.story); const before = JSON.stringify(v.game.run); questsOf(v.story); questsOf(v.story); assert.equal(JSON.stringify(v.game.run), before);
  assert.ok(!ids(v).includes('balicek')); v.flags.balicek = 'nese'; assert.ok(ids(v).includes('balicek')); v.flags.balicek = 'hotovo'; assert.ok(!ids(v).includes('balicek'));
  v.flags.vyzva = 'ceka'; assert.ok(ids(v).includes('vyzva')); assert.ok(ids(v).includes('kruh')); v.game.run.keep.magie = 'jiskra'; assert.ok(!ids(v).includes('kruh'));
});
test('noční obchůzka ukazuje právě tu zastávku, která je na řadě', () => {
  const v = visit(); v.game.run.today.minutes = 1250; v.story.wilds.go('hradby'); v.run(.5); assert.ok(ids(v).includes('hlidka_nabidka'));
  v.story.go('@hlidka_beru'); let q = questsOf(v.story).find(k => k.id === 'hlidka'); assert.equal(q.place, 'hradby'); v.story.wilds.worlds.get(v.story.wilds.systems.find(s => s.id === 'hlidka')).today.krok = 1;
  q = questsOf(v.story).find(k => k.id === 'hlidka'); assert.equal(q.place, 'trh'); assert.ok(!ids(v).includes('hlidka_nabidka'));
});
test('systém přidá svoje úkoly a výpravy, neznámé místo se vynechá', () => {
  const v = visit(), s = v.story.wilds.systems.find(q => q.id === 'pramen'); s.ukoly = () => [{ id: 'a', druh: 'nabidka', nazev: 'A', text: '', place: 'les' }, { id: 'b', druh: 'vyprava', nazev: 'B', text: '', place: 'kruh', od: 1, do: 2, lide: ['Olda'] }, { id: 'c', druh: 'ukol', nazev: 'C', text: '', place: 'nikde' }];
  try { const all = questsOf(v.story).filter(q => q.id.startsWith('pramen.')); assert.deepEqual(all.map(q => q.key), ['ukol.pramen.b', 'ukol.pramen.a']); } finally { delete s.ukoly; }
});
test('bez magické mapy papír úkoly neukáže, Siena ji prodá jednou', () => {
  const v = visit(); assert.equal(v.story.wilds.sheet().ukoly, null); v.story.wilds.go('zvonice'); v.run(.5); assert.ok(v.story.wilds.prop('siena'));
  v.game.run.today.coins = magic.cena - 1; v.story.go('@kresba_koupit'); assert.ok(!v.flags.magicka_mapa);
  v.game.run.today.coins = magic.cena + 5; v.story.go('@kresba_koupit'); assert.ok(v.flags.magicka_mapa); assert.equal(v.game.run.today.coins, 5); v.run(2); assert.equal(v.maps.length, 1); assert.ok(!v.game.locked);
  v.game.run.today.coins = 500; v.story.go('@kresba_koupit'); assert.equal(v.game.run.today.coins, 500); assert.ok(Array.isArray(v.story.wilds.sheet().ukoly));
});
test('kámen nakreslí mapu, jen když má hrdina krystal i jantar', () => {
  const v = visit(); v.story.wilds.go('kruh'); v.run(.3); assert.ok(v.story.wilds.prop('kreslici-kamen')); addMaterial(v.game.run, 'jantar'); v.story.go('@kresba_kamen'); assert.ok(!v.flags.magicka_mapa); assert.equal(countOf(v.game.run, 'jantar'), 1);
  addMaterial(v.game.run, 'krystal_many'); v.story.go('@kresba_kamen'); assert.ok(v.flags.magicka_mapa); assert.equal(countOf(v.game.run, 'krystal_many'), 0); assert.equal(countOf(v.game.run, 'jantar'), 0); v.game.enemies.length = 0; v.run(4); assert.equal(v.maps.length, 1);
});
test('místa leží na papíře a nepřekrývají se', () => {
  for (const rub of [false, true]) { const v = visit(); v.story.wilds.map.seen = Object.keys(SITES); const { places } = v.story.wilds.sheet(rub); for (const p of places) { const [x, y] = p.map; assert.ok(x > 40 && x < SHEET.w - 40 && y > 40 && y < SHEET.h - 40, p.id); for (const q of places) if (q !== p) assert.ok(Math.hypot(x - q.map[0], y - q.map[1]) > 80, `${p.id} a ${q.id}`); } }
});
test('patra dolu visí u vchodu, jde na ně dát cíl a další nejsou vidět dopředu', () => {
  const add = { 'zk-1': { id: 'zk-1', name: 'Zkouška', dul: 'zk', patro: 1, width: 960, map: [600, 410], biome: 'stola', exits: [{ to: 'stola' }, { to: 'zk-2' }] }, 'zk-2': { id: 'zk-2', name: 'Druhé patro', dul: 'zk', patro: 2, width: 960, nalezy: ['jantar'], nebezpeci: 3, exits: [{ to: 'zk-1' }, { to: 'zk-3' }] }, 'zk-3': { id: 'zk-3', name: 'Třetí patro', dul: 'zk', patro: 3, width: 960, exits: [{ to: 'zk-2' }] }, 'zk-4': { id: 'zk-4', name: 'Čtvrté', dul: 'zk', patro: 4, width: 960, exits: [{ to: 'zk-3' }] } };
  Object.assign(NODES, add); PLACES.stola.exits.push({ id: 'zk', to: 'zk-1', x: 500, y: 496 });
  try {
    const v = visit(); v.story.wilds.map.seen = ['plane', 'skaly', 'stola', 'zk-1', 'zk-2']; const sheet = v.story.wilds.sheet(false), dul = sheet.places.find(p => p.id === 'zk-1');
    assert.deepEqual(dul.patra.map(f => [f.id, f.seen]), [['zk-2', true], ['zk-3', false]]); assert.deepEqual(dul.patra[0].nalezy, ['jantar']); assert.ok(!sheet.places.some(p => p.id === 'zk-2'));
    const sent = [], map = new MapSheet((e, d) => sent.push([e, d]), { calm: true }); map.enter(sheet); map.update(.5); map.pick(map.items.findIndex(q => q.p.id === 'zk-2')); map.action('confirm'); assert.equal(sent.find(([e]) => e === 'ui:goal')[1].goal.place, 'zk-2');
    v.story.wilds.setGoal({ place: 'zk-2' }); assert.equal(v.story.wilds.sheet(false).goal.place, 'zk-2'); assert.ok(v.story.wilds.lead());
  } finally { for (const id in add) delete NODES[id]; PLACES.stola.exits.pop(); }
});
test('seznam úkolů: otevřít, vybrat, nechat se vést, zavřít', () => {
  const v = visit(); Object.assign(v.flags, { magicka_mapa: true, balicek: 'nese' }); const sheet = v.story.wilds.sheet(false), sent = [], map = new MapSheet((e, d) => sent.push([e, d]), { calm: true }); map.enter(sheet); map.update(.5);
  map.action('list'); const n = sheet.ukoly.findIndex(q => q.id === 'balicek'); for (let i = 0; i < n; i++) map.action('down'); map.action('confirm'); const { goal } = sent.findLast(([e]) => e === 'ui:goal')[1]; assert.equal(goal.place, 'mestecko'); assert.equal(goal.x, 1860);
  v.story.wilds.setGoal(goal); assert.ok(v.story.wilds.lead()); map.action('back'); map.action('back'); for (let i = 0; i < 30; i++) map.update(.02); assert.ok(sent.some(([e]) => e === 'ui:mapClose'));
  sheet.ukoly = []; map.enter(sheet); map.update(.5); map.action('list'); for (const a of ['down', 'up', 'confirm', 'back']) map.action(a);
});
