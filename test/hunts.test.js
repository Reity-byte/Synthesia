import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/cechy.json' with { type: 'json' };
import lovy from '../design/lovy.json' with { type: 'json' };
import { createRun } from '../core/src/save.js';
import { Input } from '../core/src/input.js';
import { Game, STEP } from '../core/src/game.js';
import { memoryStorage } from '../core/src/save.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import * as R from '../game/guild/rules.js';
import * as H from '../game/guild/hunts.js';
import * as V from '../game/guild/rivals.js';
import { NODES } from '../game/wilds/places.js';
import { MATERIALS } from '../game/items/bag.js';
import { ENEMIES } from '../core/data/enemies.js';
import { reportText } from '../game/guild/talk.js';
import { cechy } from '../game/guild/street.js';
import { bannerPix } from '../art/rivals.js';
import { HIDE, spot } from '../art/atlas.js';
import { C } from '../art/palette.js';
import { CROWD } from '../art/scenes/city/davy.js';
import { measure, textPixels } from '../ui/src/font.js';
import { wrap } from '../ui/src/dialogue.js';

const start = (coins = 500, day = 1) => createRun({ difficulty: 'normal', today: { coins, day, minutes: 480 } });
const guild = ids => { const run = start(); R.found(run, 'Bez pána'); for (const id of ids) R.guildOf(run).lide.push({ id, nalada: 60, zkus: 0, uspechy: {}, spolu: 0, od: 1 }); return run; };
const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(q => strings(q, out)); return out; };
const all = () => H.sites().flatMap(s => [...H.stuffAt(s).map(j => j.id ?? j)]);

test('každé místo venku nabízí suroviny, které existují, a každý lov míří na skutečnou nestvůru', () => {
  assert.ok(H.sites().length >= 6);
  for (const s of H.sites()) { const list = H.stuffAt(s); assert.ok(list.length, s.id); for (const j of list) { const [, place, id] = (j.id ?? '').split(':'); assert.ok(MATERIALS[id] && NODES[place], j.id); } for (const m of s.mista) assert.ok(NODES[m.id], m.id); }
  for (let day = 1; day < 30; day++) { const l = H.beastsToday(day, 2); assert.ok(l.length); for (const j of l) { assert.ok(ENEMIES[j.kind], j.kind); assert.ok(NODES[j.misto], j.misto); assert.ok(H.isHunt(j.id)); assert.equal(H.huntOf(j.id).id, j.id); } }
});
test('výprava pro suroviny je přinese do batohu a lov přinese trofej i peníze', () => {
  let stuff = 0, coins = 0, tries = 0;
  for (let day = 1; day < 14; day++) for (const beast of [false, true]) {
    const run = guild(['boris', 'milka', 'otakar']); run.today.day = day; R.catchUp(run); const g = R.guildOf(run); R.payWages(run); for (const m of g.lide) m.nalada = 60; const site = H.sites()[0]; const j = beast ? H.beastsToday(day, 0)[0] : H.stuffAt(site)[0], id = typeof j === 'string' ? j : j.id;
    const who = ['boris', 'milka', 'otakar'].filter(q => !R.excuse(run, q, R.jobOf(id))); if (!who.length) continue; const t = R.send(run, id, who); assert.ok(t, `${day} ${id}`); assert.ok(g.venku.length === 1 && g.venku[0].navrat); tries++;
    run.today.day = g.venku[0].navrat.den; run.today.minutes = Math.min(1439, g.venku[0].navrat.minuty + 1); const back = R.catchUp(run); assert.equal(g.venku.length, 0); const z = g.zpravy?.find(q => q.job === id) ?? back?.find?.(q => q.job === id); assert.ok(z, 'zpráva'); for (const s of reportText(run, z)) assert.doesNotMatch(s, /\{|undefined/, s);
    stuff += (z.korist ?? []).reduce((n, [, k]) => n + k, 0); coins += z.grose ?? 0;
  }
  assert.ok(stuff > tries, `${stuff}`); assert.ok(coins > 0);
});
test('žebříček: pět cizích cechů, vlastní cech stoupá se jménem', () => {
  const run = guild(['boris']); assert.equal(V.ladder(run).length, 6); const low = V.ladder(run).findIndex(r => r.my); R.addFame(run, 100); const high = V.ladder(run).findIndex(r => r.my); assert.ok(high < low, `${high} < ${low}`); assert.equal(V.ladder(start()).length, 5);
});
test('texty lovů a cechů: písmo je umí a vejdou se', () => {
  for (const s of strings([{ ...data, poznamka: '' }, { ...lovy, poznamka: '' }])) if (!/^[@a-z_.\d=&<>!-]+$/.test(s)) for (const ch of s.replace(/[{}|_]/g, '')) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${s}: ${ch}`);
  for (const [id, n] of Object.entries(cechy.dialogy)) { for (const r of n.radky) assert.ok(wrap(r.text, 214).length <= 4, `${id}: ${r.text}`); for (const c of n.volby ?? []) { assert.ok(measure(c.text) < 330, c.text); if (c.do[0] !== '@') assert.ok(cechy.dialogy[c.do], c.do); } }
});
test('rumělka a kyselá zeleň na praporech nejsou a na ulici chodí lidé každého cechu', () => {
  for (const id of V.IDS) { const p = bannerPix(id, 1); for (const c of [C.R1, C.R2, C.R3, C.X1, C.X2]) assert.ok(!p.d.includes(c), id); assert.ok(Object.values(CROWD).filter(q => q.den.some(([k]) => k === `cech_${id}`)).length >= 2, id); }
});

function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.activity?.update?.(1 / 60); story.wilds.tick(); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); game.run.today.coins = 400;
  return { game, ui, story, run, use: id => game.bus.emit('venek', { prop: id }), answer(go) { ui.show('hud'); (story.activity ? story.activity.talkEnd(go) : story.go(go)); }, go(place, x) { story.wilds.go(place, x); run(.4); } };
}
const quests = v => { const w = v.story.wilds, s = w.systems.find(q => q.id === 'cech'); return s.ukoly({ run: v.game.run }); };
test('magická mapa: nabídka bez cechu, lovy s cechem, výprava s časem; ptát se nic nemění', () => {
  const v = visit(); v.go('trh', 1420); assert.deepEqual(quests(v).map(q => q.place), ['trh']); R.found(v.game.run, 'x'); const g = R.guildOf(v.game.run); for (const id of ['boris', 'milka']) g.lide.push({ id, nalada: 60, zkus: 0, uspechy: {}, spolu: 0, od: 1 }); R.catchUp(v.game.run);
  const before = JSON.stringify(v.game.run); const list = quests(v); assert.equal(JSON.stringify(v.game.run), before); assert.ok(list.some(q => q.id.startsWith('lov:'))); for (const q of list.filter(q => q.id.startsWith('lov:'))) { assert.equal(q.place, 'trh'); assert.match(q.text, /^Kam: /); }
  assert.ok(R.send(v.game.run, list.find(q => q.id.startsWith('lov:')).id, ['boris', 'milka'])); const t = quests(v).find(q => q.druh === 'vyprava'); assert.ok(t.do > t.od && t.lide.length === 2);
  for (const q of [...list, t]) { assert.ok(NODES[q.place], q.place); assert.ok(q.nazev.length <= 28, q.nazev); assert.doesNotMatch(q.nazev + q.text, /\{|undefined/); }
});
test('lov, který vede hrdina: lidé čekají na místě, poslední rána ho uzavře a zaplatí', () => {
  const v = visit(); R.found(v.game.run, 'x'); const g = R.guildOf(v.game.run); for (const id of ['boris', 'milka']) g.lide.push({ id, nalada: 60, zkus: 0, uspechy: {}, spolu: 0, od: 1 }); R.catchUp(v.game.run);
  const job = R.huntsOf(v.game.run).find(j => j.kind); assert.ok(R.lead(v.game.run, job.id, ['boris', 'milka'])); assert.ok(quests(v).some(q => q.druh === 'ukol')); v.go(job.misto, 200); const foes = () => v.game.enemies.filter(e => e.id.startsWith('cech_lov.') && !e.dead);
  assert.equal(foes().length, job.kusu); assert.equal(v.game.bodies.filter(b => ['boris', 'milka'].includes(b.who)).length, 2); v.game.player.invulnT = 999; const had = v.game.run.today.coins;
  while (foes().length) { const e = foes()[0]; e.hp = 0; e.state = 'dead'; v.game.bus.emit('enemy.died', { who: e.id, x: e.x, y: e.y }); v.run(.1); } v.run(2); assert.ok(!g.lov); assert.ok(v.game.run.today.coins > had);
});
test('zástupce cizího cechu: hovor, souboj a prohra nikoho nezaseknou', () => {
  const v = visit(); v.go('podbrodi', 322); v.use('cechy_rafa'); assert.equal(v.ui.talk.start, 'cechy.psi'); v.answer('@cechy_jak_psi'); assert.doesNotMatch(v.ui.talk.nodes['cechy.psi.jak'].radky.map(r => r.text).join(), /undefined|\{/);
  v.answer('@cechy_souboj_psi'); const foe = v.game.enemies.find(e => e.kind === 'cechy_rafa'); assert.ok(foe); foe.hp = 0; foe.state = 'dead'; v.game.bus.emit('enemy.died', { who: foe.id, x: foe.x, y: foe.y }); v.run(3); assert.equal(v.ui.talk?.start, 'cechy.psi.vyhra'); v.answer('@cechy_nic'); assert.ok(!v.game.locked); assert.equal(v.story.vars().cechy_boj_psi, false);
  v.go('hradby', 640); v.answer('@cechy_souboj_sova'); const f2 = v.game.enemies.find(e => e.kind === 'cechy_vesna'); v.game.playerDefeated(f2); v.run(6); assert.equal(v.ui.talk?.start, 'cechy.sova.ko'); v.answer('@cechy_nic'); assert.ok(!v.game.locked); assert.equal(v.game.level.id, 'hradby');
});
test('všechna místa se na kůži vejdou a nepřekrývají se', () => { const at = H.sites().map(s => spot(s.map)); at.forEach(([x, y], i) => { assert.ok(x > HIDE.x0 + 20 && x < HIDE.x1 - 20 && y > HIDE.y0 + 14 && y < HIDE.y1 - 10, `${H.sites()[i].id} ${x} ${y}`); at.slice(i + 1).forEach(([a, b]) => assert.ok(Math.abs(a - x) >= 17 || Math.abs(b - y) >= 13)); }); });
test('do hlubších pater lidé jdou, až když hrdina porazí strážce', () => {
  const run = guild(['boris']); R.guildOf(run).uroven = 2; const deep = H.stuffAt(H.siteOf('hlubina-1')).find(j => j.misto === 'hlubina-7'); assert.ok(deep); assert.equal(R.huntNow(run, deep.id), null); run.keep.strazci = { 'hlubina-5': true }; assert.ok(R.huntNow(run, deep.id));
  for (const j of H.allBeasts()) assert.ok(!ENEMIES[j.kind].warden && j.kind !== 'mimik', j.id);
});
