// Konec Podsvětí: pravidla poslední partie, cesta k sedmé židli, stůl od začátku do konce a co zůstane.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods, nickname } from '../game/growth.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { DATA, doneCount, stateOf } from '../game/endings/rules.js';
import { FRIENDS, podsveti } from '../game/endings/podsveti.js';
import { SeventhTable } from '../game/endings/podsveti-stul.js';
import { Match, better, sumOf, tellOf } from '../game/endings/partie.js';
import { Easel } from '../game/easel.js';
import { inForm } from '../art/look.js';
import { measure } from '../ui/src/font.js';

const data = DATA.kostka, PEOPLE = Object.keys(data.text.lide).filter(k => k !== 'hrdina');
const match = (r = () => .5, ready = []) => { const log = [], m = new Match({ people: PEOPLE, ready, r, tell: (n, q) => log.push([n, q]) }); return Object.assign(m, { log, go(s) { for (let t = 0; t < s; t += 1 / 60) m.step(1 / 60); return m; } }); };
/** Kolo s danou rukou starce, bez podvodů a s očima jinde. */
const round = (dice, mine = [], ready) => { const m = match(undefined, ready); m.start(PEOPLE[0]); Object.assign(m, { dice, mine, plan: null, decoy: null, look: { to: 'jinam', turn: 0, left: 99 } }); return m; };

test('kdo je blíž sedmi, bere; přes sedm prohrál a rovnost bere starší', () => {
  assert.equal(better(7, 6), 'ja'); assert.equal(better(6, 6), 'on'); assert.equal(better(3, 9), 'ja'); assert.equal(better(8, 9), 'on'); assert.deepEqual([7, 6, 5, 3, 9].map(tellOf), ['vousy', 'vousy', 'prsty', 'ucho', 'ucho']);
});
test('překlopení jde, jen když se nedívá, a cvaknutí ho přiláká', () => {
  const m = round([5], [4]); m.turn(); assert.deepEqual(m.mine, [5]); assert.ok(m.look.left < 1); m.mine = [6]; m.cool = 0; m.turn(); assert.deepEqual(m.mine, [1]);
  m.cool = 0; m.look = { to: 'ruce', turn: 0, left: 2 }; m.turn(); assert.equal(m.result.how, 'chycen'); assert.equal(m.score.on, 1);
});
test('přetaženou ruku jde zachránit, když je hrdina dost rychlý', () => {
  const late = round([5], [3, 6]); late.over = 1; late.go(1.2); assert.equal(late.result.how, 'pres'); const quick = round([5], [3, 6]); quick.over = 1; quick.turn(); assert.equal(quick.sum, 4); quick.go(1.2); assert.equal(quick.state, 'hra');
});
test('ruka pod stolem: včas nachytaný prohraje, nenachytaný má silnou ruku', () => {
  const a = round([2, 2]); a.plan = .1; a.go(.4); assert.equal(a.hand.kind, 'podvod'); a.accuse(); assert.deepEqual([a.result.how, a.result.who], ['ruka', 'ja']);
  const b = round([2, 2]); b.plan = .1; b.go(2.5); assert.ok(b.cheated && sumOf(b.dice) >= 6); b.accuse(); assert.equal(b.state, 'hra'); b.accuse(); assert.equal(b.result.how, 'krive');
});
test('laskavosti: každý jednou a každá něco udělá', () => {
  const use = (id, m) => { assert.ok(m.help(id), id); assert.ok(!m.help(id), `${id} podruhé`); return m; };
  use('nitka', round([5], [4], PEOPLE)); const palec = use('palec', round([6, 1], [4], PEOPLE)); assert.equal(palec.sum, 7); assert.equal(palec.his, 4); assert.deepEqual(use('kamila', round([5], [4, 5], PEOPLE)).mine, [4]);
  const tied = use('mlcoch', round([1], [4], PEOPLE)); tied.go(5); assert.ok(!tied.cheated); assert.equal(use('cvrcek', round([5], [4], PEOPLE)).look.to, 'jinam'); assert.ok(use('trasak', round([6, 1], [4], PEOPLE)).his >= 5);
  const m = match(); assert.equal(m.helpers.length, 0); m.people[2].drzi = 'ja'; m.people[3].drzi = 'on'; m.people[3].umi = true; assert.deepEqual(m.helpers.map(p => p.id), ['trasak']);
});
test('partie vždycky skončí a při třech na tři se hraje o hrdinu', () => {
  for (let seed = 1; seed < 60; seed++) { let s = seed; const m = match(() => (s = s * 16807 % 2147483647) / 2147483647); let n = 0; while (m.state !== 'konec' && n++ < 9) { assert.ok(m.start(m.left[0]?.id)); while (m.state === 'hra') { m.step(1 / 60); if (m.free) m.sum < 5 ? m.throw() : m.stand(); } m.next_(); } assert.ok(n <= 7 && m.winner); }
  const m = match(); m.people.forEach((p, i) => { p.drzi = i % 2 ? 'ja' : 'on'; }); assert.ok(m.last && !m.winner); m.start(); assert.equal(m.kdo, 'hrdina'); m.dice = [5]; m.mine = [6]; m.stand(); assert.equal(m.winner, 'ja');
});

function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), gifts = [], sounds = new Set(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, sound: n => sounds.add(n), hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift: (title, lines) => gifts.push([title, ...lines]) } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); } };
  const v = { game, ui, story, run, gifts, sounds, flags: () => game.run.today.flags, state: () => stateOf(game.run), end: id => { ui.screen = 'hud'; story.activity?.talkEnd ? story.activity.talkEnd(id) : story.go(id); run(.1); }, use: id => { game.use(game.props.find(p => p.id === id)); run(.1); } };
  story.begin('normal'); game.run.keep.wish = 'kostka'; story.nextMorning('ohrada'); run(1); Object.assign(v.flags(), { papir: true, propustka: 'zvon', vpusten: true }); return v;
}
const ready = () => { const v = visit(); for (const k of data.kroky.slice(0, 5)) v.state().kroky[k.id] = 1; v.run(8); v.end('@finale_podsveti_volno'); v.story.wilds.go('podbrodi', 1000); v.run(.5); return v; };
const sit = v => { v.end('@finale_podsveti_hra'); v.run(1.2); v.end('@finale_podsveti_zacit'); v.run(.5); return v.story.activity; };
/** Odehraje partii tak, že každé kolo dopadne pro daného hráče. */
function settle(v, who) { const a = v.story.activity, m = a.match; for (let i = 0; i < 4; i++) { a.act('vybrat'); v.run(.1); assert.equal(m.state, 'hra'); m.dice = [5]; m.mine = [who === 'ja' ? 6 : 1]; a.act('stat'); v.run(2); a.act('dal_kolo'); v.run(.5); } assert.equal(m.state, 'konec'); }

test('kroky cesty se plní z toho, co hrdina v podsvětí opravdu udělal', () => {
  const v = visit(), { run } = v.game, prace = ((v.flags().venek_memo ??= {}).prace ??= {}); v.run(2); const was = doneCount(run); v.flags().pochuzka = 'hotovo'; prace.palec = { celkem: 3, vedl: 0 }; prace.zakazky = { hotovo: [{ id: 'smir', jak: 'varovat', den: 1 }], bezi: null, volno: 0 }; ((run.keep.venek_keep ??= {}).prace ??= {}).gesta = { trasak: { ucho: { silna: 2 }, prsty: { stredni: 2 } }, kamila: { prsty: { silna: 3 }, ucho: { slaba: 2 } } };
  v.run(35); assert.equal(doneCount(run), was + 4); for (const id of ['licha', 'karty', 'skorapky', 'nitka']) assert.ok(id in v.state().kroky, id); assert.equal(podsveti.facts({ run }).ks_ctenych, 2); for (const k of Object.keys(FRIENDS)) assert.ok(data.kroky.some(q => q.id === k));
});
test('texty u stolu se vejdou a neznají cizí závorky', () => {
  for (const q of Object.values(data.text.lide)) for (const s of [q.dluh, `Umí: ${q.umi}.`]) assert.ok(measure(s) < 330, s);
  for (const list of [data.text.vyber, data.text.ceka, data.text.naplano, data.text.vyhral, data.text.prohral]) for (const s of list) for (const f of ['on', 'ona']) assert.ok(!/[{|}]/.test(inForm(s, f)), s);
});
test('prohraná partie se odkládá a dá se hrát znovu', () => {
  const v = ready(); assert.equal(v.state().stav, 'otevreno'); v.use('sedma-zidle'); assert.equal(v.ui.talk.start, 'konec.podsveti.zidle'); const { coins } = v.game.run.today, a = sit(v); assert.ok(a instanceof SeventhTable); assert.equal(a.match.helpers.length, 5);
  settle(v, 'on'); assert.equal(v.ui.talk.start, 'konec.podsveti.prohra'); v.end('@finale_podsveti_odejit'); v.run(2); assert.ok(!v.story.activity); assert.equal(v.ui.talk.start, 'konec.podsveti.ko'); assert.equal(v.state().stav, 'otevreno'); assert.equal(v.game.run.today.coins, coins);
  v.end('@finale_podsveti_volno'); v.end('@finale_podsveti_hra'); v.run(1.2); assert.equal(v.ui.talk.start, 'konec.podsveti.znovu'); v.ui.screen = 'hud'; v.story.activity.back(); v.run(1); assert.ok(!v.story.activity && v.story.playing);
});
for (const jak of Object.keys(data.konce)) test(`výhra a konec „${jak}“`, () => {
  const v = ready(), before = heroMods(v.game.run), name = nickname(v.game.run); v.flags().dluh_domu = { castka: 30, splatno: 99 }; sit(v); settle(v, 'ja'); assert.equal(v.ui.talk.start, 'konec.podsveti.vyhra'); v.end(`@finale_podsveti_konec_${jak}`); v.run(.5);
  const a = v.story.activity; assert.ok(a instanceof Epilogue); v.run(1.5); a.next(); a.next(); v.run(3); assert.ok(!v.story.activity && v.story.playing); assert.equal(v.state().jak, jak); assert.equal(Boolean(v.flags().dluh_domu), jak === 'dohrat'); assert.ok(v.game.props.some(p => p.id === 'rehor'));
  const after = heroMods(v.game.run); assert.ok(Object.keys(data.konce[jak].bonus).every(k => (after[k] ?? 0) > (before[k] ?? 0))); assert.equal(nickname(v.game.run), jak === 'zidle' ? 'Sedmý pán' : name); const { coins } = v.game.run.today; v.story.nextMorning('ohrada'); v.run(2); assert.equal(v.game.run.today.coins - coins >= 20, jak === 'zidle');
});
test('stůl i židle se nakreslí v každém stavu', () => {
  const v = ready(), a = sit(v), e = new Easel(), m = a.match; const paint = () => { a.paint(e); assert.ok(e.fin.some(c => c)); }; paint(); a.act('vybrat'); for (const kind of [null, 'podvod', 'klam']) for (const to of ['ruce', 'jinam', 'kelimek']) { m.hand = kind && { kind, t: .4, len: 1 }; m.look = { to, turn: 0, left: 1 }; m.t = 2; paint(); } m.hand = null; m.look = { to: 'jinam', turn: 0, left: 9 }; a.act('hodit'); v.run(.3); paint(); v.run(.8); m.dice = [1]; m.mine = [6]; a.act('stat'); v.run(1); paint();
  assert.ok(['dice.shake', 'dice.throw', 'dice.table'].every(s => v.sounds.has(s)));
});
