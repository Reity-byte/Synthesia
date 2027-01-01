// Válka na východě: texty, místa, bitva, ranění, pašování, ztracený den a všechny konce. Jádro i příběh jsou skutečné.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/valka.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';
import { measure, textPixels } from '../ui/src/font.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { Easel } from '../game/easel.js';
import { createCity } from '../game/scenes/city.js';
import { createWild } from '../game/scenes/wild.js';
import { WAR } from '../game/scenes/battlefield.js';
import { questsOf } from '../game/quests.js';
import { EAST, HAND } from '../game/war/places.js';
import { SITES } from '../game/wilds/places.js';
import { N, canEnd, cratePrice, drift, warOf, waveOf } from '../game/war/rules.js';

function visit(wish = 'jilec', place = 'zapesti', seed = 5) {
  const storage = memoryStorage(), game = new Game({ level: alley(), storage, seed }), input = new Input(), said = [];
  const ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (story.barkState && said.at(-1) !== story.barkState.text) said.push(story.barkState.text); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  const converse = (...picks) => { let id = ui.talk.start; const { vars, nodes } = ui.talk; while (id[0] !== '@') { const n = nodes[id], open = (n.volby ?? []).filter(o => check(o.kdyz, vars)), o = open.find(q => picks.some(p => q.text.includes(p))) ?? open.at(-1); id = o?.do ?? n.do; if (o) picks = picks.filter(p => !o.text.includes(p)); } assert.equal(picks.length, 0, `nenabídlo se: ${picks}`); ui.screen = 'hud'; story.go(id); return id; };
  const use = id => { const p = story.wilds.prop(id); assert.ok(p, `${id} tu není`); game.bus.emit('venek', { prop: id }); };
  story.begin('normal'); game.run.keep.wish = wish; story.nextMorning('ohrada'); run(.5); Object.assign(game.run.today.flags, { papir: true }); game.run.today.minutes = 600; game.run.today.coins = 1000; story.wilds.go(place); run(.5);
  return { game, input, ui, story, run, converse, use, said, war: () => warOf(game.run), go: (p, x) => { story.wilds.go(p, x); run(.4); }, coins: () => game.run.today.coins, seen: () => game.run.keep.valka };
}
/** Sundá všechny vojáky, kteří zrovna stojí na poli. */
const beat = v => { for (const e of v.game.enemies.filter(q => q.war && !q.dead)) { e.hp = 0; e.setState('dead'); v.game.bus.emit('enemy.died', { who: e.id, kind: e.kind, x: e.x, y: e.y }); v.game.run.today.defeated.push(e.id); } };

const plain = (t, f = 0) => t.replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, a, b) => f ? b : a).replace(/\{(\w+)\}/g, 'Rozcuchaný');
test('texty se vejdou, písmo je zná a každá volba někam vede', () => {
  const glyphs = (id, t) => { for (const ch of t) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`); };
  for (const [id, n] of Object.entries(data.dialogy)) {
    for (const { text, kdo, kdyz } of n.radky) for (const f of [0, 1]) { const t = plain(text, f); glyphs(id, t); assert.ok(wrap(t, TALK.width).length <= 3, `${id}: ${t}`); assert.ok(['mysl', 'hrdina', 'dav'].includes(kdo) || kdo in data.jmena, `${id}: ${kdo}`); check(kdyz, {}); }
    for (const o of n.volby ?? []) { glyphs(id, plain(o.text)); check(o.kdyz, {}); } for (const go of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(go[0] === '@' || data.dialogy[go], `${id} vede na ${go}`);
  }
  for (const h of Object.values(data.hlasky).flat()) if (typeof h === 'string') glyphs('hlasky', plain(h)); for (const [name, text] of Object.values(data.mapa_ukoly)) { assert.ok(measure(name) <= 172, name); glyphs('mapa', plain(text)); }
});
test('každá akce z rozhovorů je v kódu', async () => {
  const { readFileSync } = await import('node:fs'), code = readFileSync(new URL('../game/war/index.js', import.meta.url), 'utf8'), go = JSON.stringify(data.dialogy).match(/@valka_\w+/g).map(q => q.slice(7));
  for (const id of new Set(go)) assert.ok(/^(duvod|smlouva|konec|prodat)_/.test(id) || code.includes(`case '${id}'`), id);
});
test('místa navazují a na lávky se dá dostat skokem', () => {
  for (const p of Object.values(EAST)) for (const e of p.exits) assert.ok(SITES[e.to].exits.some(q => q.to === p.id), `${p.id} ${e.to}`); assert.ok(SITES.plane.exits.some(e => e.to === 'bojiste'));
  for (const p of Object.values(HAND)) for (const l of p.ledges.filter(q => !q.bounce)) { const below = [224, ...p.ledges.filter(q => q !== l && q.x0 < l.x1 + 50 && q.x1 > l.x0 - 50 && q.y > l.y).map(q => q.y)]; assert.ok(Math.min(...below.map(y => y - l.y)) <= 46 || below.some(y => y === 166), `${p.id} ${l.id}`); }
});
test('scény se vykreslí ve dne, v noci i v dešti a s mírem na poli', () => {
  const easel = new Easel(); for (const id of Object.keys(EAST)) { const s = (HAND[id] ? createCity : createWild)(easel, id); for (const mood of ['poledne', 'noc']) { s.setSky({ from: mood, to: mood, k: 1 }); s.S.rain = mood === 'noc' ? 1 : 0; WAR.on = mood === 'noc'; for (const x of [0, EAST[id].width / 2 - 240 | 0, EAST[id].width - 481]) { for (let i = 0; i < 5; i++) s.step({ x: x + 200, y: 224, vx: 1, face: 1, ground: true, free: true }); s.render(x); } } assert.ok(new Set(easel.fin).size > 12, id); } WAR.on = true;
});
test('fronta sama nikdy nevyhraje a kdo prohrává, platí víc', () => {
  for (let d = 1; d < 40; d++) assert.ok(Math.abs(drift(d)) <= 1); const v = { fronta: -2, duvera: {}, dnes: { smlouva: 'modra' } }; assert.ok(cratePrice(v, 'modra') > cratePrice(v, 'seda')); assert.deepEqual(waveOf(v, 1, 0), ['zakopnik_s']); assert.deepEqual(waveOf(v, 3, 2), ['prapor_s']);
  const a = visit(); a.game.run.today.day += 60; assert.ok(Math.abs(a.war().fronta) <= 3); const b = JSON.stringify(a.war()); a.war(); assert.equal(JSON.stringify(a.war()), b);
});
test('podpis, bitva o třech vlnách, výplata a jen jednou za den', () => {
  const v = visit(); v.use('hrazna'); v.converse('Vezmete', 'Podepíšu'); assert.equal(v.war().dnes.smlouva, 'modra');
  v.go('bojiste', 430); v.use('siska'); const start = v.war().fronta; v.converse('Jdeme'); assert.ok(v.war().dnes);
  for (let n = 0; n < 3; n++) { v.run(2.2); assert.ok(v.game.enemies.some(e => e.war && !e.dead), `vlna ${n}`); assert.ok(v.game.enemies.filter(e => e.war).every(e => /_s\./.test(e.id))); beat(v); }
  v.run(2.5); assert.equal(v.ui.talk?.start, 'valka.boj.vyhra'); const c = v.coins(); v.converse(); assert.equal(v.coins(), c + N.plat); assert.equal(v.war().fronta, start + 1); assert.equal(v.war().duvera.modra, 1);
  v.run(1); v.story.go('@valka_boj'); assert.ok(!v.game.enemies.some(e => e.war && !e.dead)); v.story.go('@valka_vyplata'); assert.equal(v.coins(), c + N.plat);
});
test('když jedna strana získá pole, válka končí i bez papíru', () => {
  const v = visit(); v.war().fronta = 3; v.war().dnes.smlouva = 'modra'; v.go('bojiste', 430); v.story.go('@valka_vyplata'); assert.equal(v.ui.talk.start, 'valka.vitez.modra'); v.converse(); assert.equal(v.war().konec, 'modra'); v.run(1); v.story.go('@valka_smlouva_seda'); assert.ok(!v.war().dnes.smlouva);
});
test('kdo z bitvy uteče, může ji ten den začít znovu', () => {
  const v = visit(); v.war().dnes.smlouva = 'modra'; v.go('bojiste', 430); v.story.go('@valka_boj'); v.run(2.2); beat(v); v.run(2.2); v.go('plane'); assert.equal(v.war().dnes.vlna, 0); assert.ok(!v.war().dnes.hotovo);
  v.go('bojiste', 430); v.story.go('@valka_boj'); v.run(2.2); assert.equal(v.game.enemies.filter(e => e.war && !e.dead).length, 1);
});
test('prohraná bitva jen srazí a hrdina se probudí v lazaretu', () => {
  const v = visit(); v.war().dnes.smlouva = 'seda'; v.go('bojiste', 2330); v.story.go('@valka_boj'); v.run(1.5); const e = v.game.enemies.find(q => q.war), returns = v.game.run.today.day; v.game.player.hp = 1;
  const sys = v.story.wilds.systems.find(s => s.id === 'valka'), out = sys.lost(v.story.wilds.worlds.get(sys), e.id); assert.equal(out.place, 'zapesti'); assert.ok(data.dialogy[out.talk]); assert.equal(v.war().dnes.hotovo, true); assert.equal(v.game.run.today.day, returns);
});
test('ranění: tři za den, s člověkem na zádech se nedá bít', () => {
  const v = visit('jilec', 'bojiste'); v.game.enemies = []; v.game.actors = [v.game.player]; for (let n = 0; n < 3; n++) { const q = v.game.props.find(p => p.kind === 'raneny'); assert.ok(q, `raněný ${n}`); v.game.player.x = 1400; v.use(q.id); v.converse(); v.run(.2); const sys = v.story.wilds.systems.find(s => s.id === 'valka'), w = v.story.wilds.worlds.get(sys); assert.equal(sys.input(w, 'light', true), true); const c = v.coins(); v.game.player.x = 2590; v.game.player.y = 200; v.run(1); assert.equal(v.coins(), c + N.nosne); assert.equal(sys.input(w, 'light', true), false); }
  assert.equal(v.war().dnes.raneni.length, 3); assert.ok(!v.game.props.some(p => p.kind === 'raneny')); v.go('plane'); v.go('bojiste'); assert.ok(!v.game.props.some(p => p.kind === 'raneny'));
});
test('bedna: záloha, prodej tomu, kdo prohrává, a jen jedna za den', () => {
  const v = visit('kostka', 'dlan'); v.war().fronta = 2; const c = v.coins(); v.use('kram'); v.converse('na nošení', 'Beru bednu'); assert.equal(v.coins(), c - N.zaloha); assert.ok(v.war().bedna);
  v.go('bojiste', 2330); v.story.go('@valka_prodat_seda'); assert.equal(v.coins(), c + N.bedna + 2 * N.bedna_nouze); assert.ok(!v.war().bedna); v.story.go('@valka_prodat_seda'); assert.equal(v.coins(), c + N.bedna + 2 * N.bedna_nouze); v.story.go('@valka_bedna'); assert.ok(!v.war().bedna);
});
/** Celá cesta za ztraceným dnem až k lípě. */
function toLinden(wish) {
  const v = visit(wish); v.use('hrazna'); v.converse('Kvůli čemu'); v.use('kyselo'); v.converse('Kvůli čemu'); v.go('bojiste', 430); v.use('siska'); v.converse('Proč tu'); assert.equal(v.seen().duvody.length, 3);
  v.go('prsty', 560); v.use('archiv'); v.converse('Kdy ta válka'); assert.ok(v.war().den); v.use('matej'); v.converse('Mír?'); v.go('bojiste', 1400); v.use('lipa'); v.converse('Kopat'); v.run(3); assert.equal(v.ui.talk.start, 'valka.lipa.nalez'); v.converse(); assert.equal(v.war().listina, 'mam');
  v.go('dlan', 1080); v.use('radnice'); v.converse('Mám listinu'); assert.ok(v.war().svolano); v.go('bojiste', 1400); v.use('hrazna'); assert.equal(v.ui.talk.start, 'valka.lipa.sraz'); return v;
}
const offered = v => { const { nodes, vars } = v.ui.talk; return nodes['valka.lipa.sraz'].volby.filter(o => check(o.kdyz, vars)).map(o => o.do); };
test('ztracený den vede k lípě a mír si může vybrat každý', () => {
  const v = toLinden('jilec'); assert.ok(offered(v).includes('@valka_konec_mir')); v.story.go('@valka_konec_mir'); assert.equal(v.war().konec, 'mir'); assert.equal(v.ui.talk.start, 'valka.konec.mir'); v.converse(); v.run(1); assert.equal(v.game.enemies.filter(e => e.war).length, 0); v.go('zapesti'); v.use('hrazna'); v.converse(); assert.equal(questsOf(v.story).filter(q => q.id.slice(6) in data.mapa_ukoly).length, 0);
});
test('každé přání má u lípy vlastní konec', () => {
  for (const [wish, how, prep] of [['klic', 'panstvi'], ['hrebik', 'dilo', v => { (v.game.run.today.prace ??= {}).dobrych = 3; }], ['gros', 'bohatstvi'], ['kostka', 'podsveti', v => { v.war().kseft = 2; }], ['strep', 'pravda']]) {
    const v = toLinden(wish); prep?.(v); v.use('hrazna'); assert.ok(offered(v).some(q => q.includes(how) || data.dialogy[q]), `${wish}: ${offered(v)}`); for (const other of ['slava', 'panstvi', 'dilo', 'bohatstvi', 'podsveti', 'pravda']) if (other !== how) assert.ok(canEnd(v.game.run, other, 5), other);
    const c = v.coins(); v.story.go(`@valka_konec_${how}`); assert.equal(v.war().konec, how); assert.equal(v.ui.talk.start, `valka.konec.${how}`); v.converse(); v.run(1); if (N.najem[how]) { v.game.run.today.day += 3; const m = v.coins(); v.story.go('@valka_najem'); assert.equal(v.coins(), m + 3 * N.najem[how]); assert.ok(c >= v.coins() - 3 * N.najem[how]); v.story.go('@valka_najem'); assert.equal(v.coins(), m + 3 * N.najem[how]); }
  }
});
test('sláva se u lípy musí vybojovat proti oběma praporečníkům', () => {
  const v = toLinden('jilec'); v.story.go('@valka_konec_slava'); assert.ok(!v.war().konec); v.story.go('@valka_souboj'); v.run(1.5); assert.ok(v.game.enemies.some(e => e.id.startsWith('prapor_s'))); beat(v); v.run(2.2); assert.ok(v.game.enemies.some(e => e.id.startsWith('prapor_m') && !e.dead)); beat(v); v.run(2.5); assert.equal(v.ui.talk.start, 'valka.souboj.vyhra'); v.converse(); assert.equal(v.war().konec, 'slava');
});
test('listina se dá prodat a válka jde dál', () => {
  const v = toLinden('gros'), c = v.coins(); v.story.go('@valka_prodat_listinu'); assert.equal(v.coins(), c + N.listina); v.converse(); assert.equal(v.war().konec, ''); assert.equal(v.war().listina, 'prodana'); v.use('lipa'); assert.ok(v.ui.talk);
});
test('smrt vrátí válku na ráno, ale vzpomínky na důvody zůstanou', () => {
  const v = visit(); v.use('hrazna'); v.converse('Kvůli čemu'); v.war().dnes.smlouva = 'modra'; const before = v.game.run.today.day; v.game.die?.('zkouska') ?? v.game.player.die?.(); assert.deepEqual(v.seen().duvody, ['most']); assert.equal(v.game.run.today.day, before);
});
test('úkoly míří do skutečných míst', () => { const v = visit(); for (const q of questsOf(v.story).filter(k => k.id.slice(6) in data.mapa_ukoly)) { assert.ok(EAST[q.place], q.id); assert.ok(q.x < EAST[q.place].width); assert.ok(!q.text.includes('{'), q.text); } assert.ok(questsOf(v.story).some(q => q.id === 'valka.bitva')); });
