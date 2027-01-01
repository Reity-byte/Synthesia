import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import data from '../design/cech.json' with { type: 'json' };
import { createRun, memoryStorage, startNextDay } from '../core/src/save.js';
import { addItem, addMaterial, countOf, equip } from '../game/items/bag.js';
import * as R from '../game/guild/rules.js';
import { benchNodes, eventNodes, memberNodes, reportText, vydraNodes, vydraVars } from '../game/guild/talk.js';
import { ICONS } from '../art/guild.js';
import { MemberArt } from '../art/guildfolk.js';
import { C } from '../art/palette.js';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { measure, textPixels } from '../ui/src/font.js';

const start = (coins = 500, day = 1) => createRun({ difficulty: 'normal', today: { coins, day, minutes: 480 } });
const guild = (ids = ['boris', 'milka'], coins = 500) => { const run = start(coins); R.found(run, 'Bez pána'); for (const id of ids) R.guildOf(run).lide.push({ id, nalada: 60, zkus: 0, uspechy: {}, spolu: 0, od: 1 }); return run; };
const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(q => strings(q, out)); return out; };

test('založení stojí peníze, nebo se dům bere na dluh a půlka odměn jde městu', () => {
  const poor = start(10); assert.equal(R.found(poor, 'x'), null); assert.ok(R.found(poor, 'x', true)); assert.equal(R.guildOf(poor).dluh, 110); assert.equal(poor.today.coins, 10);
  assert.equal(R.income(poor, 21), 11); assert.equal(R.guildOf(poor).dluh, 100); assert.equal(poor.today.coins, 21);
  const rich = start(100); R.found(rich, 'x'); assert.equal(rich.today.coins, 20); assert.equal(R.found(rich, 'y'), null);
});
test('na lavici čekají každý den jiní lidé, týž den stejní, a najatý odejde', () => {
  const run = start(); R.found(run, 'x'); const [id] = R.benchOf(run); assert.deepEqual(R.benchOf(run), R.benchOf(run)); assert.equal(R.benchOf(run).length, 3);
  const had = run.today.coins; assert.ok(R.hire(run, id)); assert.equal(run.today.coins, had - R.hireCost(R.PEOPLE[id])); assert.ok(!R.benchOf(run).includes(id));
  const seen = new Set(); for (let d = 0; d < 12; d++) { R.benchOf(run).forEach(q => seen.add(q)); startNextDay(run); R.catchUp(run); } assert.ok(seen.size >= 7);
  while (R.room(R.guildOf(run))) R.guildOf(run).lide.push({ id: data.lide.find(p => !R.member(R.guildOf(run), p.id)).id, nalada: 60, zkus: 0, uspechy: {}, spolu: 0 }); run.today.coins = 999; assert.equal(R.hire(run, R.benchOf(run)[0]), null);
});
test('výprava se vrátí v pravý čas, zaplatí a dvakrát se nepočítá', () => {
  const run = guild(), g = R.guildOf(run), job = R.tableOf(run)[0], trip = R.send(run, job.id, ['boris', 'milka']); assert.ok(trip); assert.ok(!R.tableOf(run).some(j => j.id === job.id)); assert.equal(R.excuse(run, 'boris'), 'pryc');
  const had = run.today.coins; R.catchUp(run); assert.equal(g.venku.length, 1); run.today.minutes = trip.navrat.minuty; R.catchUp(run); assert.equal(g.venku.length, 0); assert.equal(g.zpravy.length, 1); assert.equal(run.today.coins, had + g.zpravy[0].grose); R.catchUp(run); assert.equal(g.zpravy.length, 1);
});
test('pozdní výprava dojde ráno', () => { const run = guild(); run.today.minutes = 1300; const trip = R.send(run, R.tableOf(run)[0].id, ['boris']); assert.equal(trip.navrat.den, 2); startNextDay(run); R.catchUp(run); assert.equal(R.guildOf(run).venku.length, 0); });
test('týž den dopadne stejně a po smrti si to hrdina pamatuje', () => {
  const run = guild(), copy = structuredClone(run.today), job = R.tableOf(run)[0]; const go = () => { const t = R.send(run, job.id, ['milka', 'boris']); run.today.minutes = Math.max(t.navrat.minuty, 0); R.catchUp(run); return R.guildOf(run).zpravy.at(-1).vysledek; };
  const one = go(); assert.equal(R.recall(run, job.id), null); run.today = copy; run.deaths++; assert.ok(R.recall(run, job.id)); assert.equal(R.recall(run, job.id).dobre, ['skvele', 'dobre'].includes(one)); assert.equal(go(), one);
});
test('víc a lepších lidí = větší naděje a jen nebezpečná práce zabíjí', () => {
  const run = guild(['boris', 'hedvika', 'milka', 'vit']), g = R.guildOf(run), m = id => R.member(g, id), wolves = R.JOBS.vlci;
  assert.ok(R.odds([m('boris')], wolves) < R.odds([m('boris'), m('hedvika')], wolves)); assert.ok(R.odds([m('vit')], wolves) < R.odds([m('boris')], wolves));
  for (let day = 1; day < 400; day++) assert.notEqual(R.outcome(day, R.JOBS.krysy, [m('vit')]), 'krev');
});
test('neplacení lidé nejdřív nechtějí pracovat, pak odejdou; věrný zůstane', () => {
  const run = guild(['boris', 'milka'], 80); const g = R.guildOf(run); R.member(g, 'milka').splneno = true; run.today.coins = 0;
  for (let i = 0; i < 4; i++) { startNextDay(run); R.catchUp(run); } assert.equal(R.excuse(run, 'boris'), 'nezaplaceno'); for (let i = 0; i < 9; i++) { startNextDay(run); R.catchUp(run); } assert.ok(!R.member(R.guildOf(run), 'boris')); assert.ok(R.member(R.guildOf(run), 'milka'));
  assert.ok(R.guildOf(run).mzdy <= 200);
});
test('splněné přání: vezme jen to, co má, a nikdy zbraň z ruky', () => {
  const run = guild(['boris', 'otakar']); assert.ok(!R.fulfil(run, 'boris')); addMaterial(run, 'maso', 3); assert.ok(R.fulfil(run, 'boris')); assert.equal(countOf(run, 'maso'), 0); assert.ok(R.member(R.guildOf(run), 'boris').splneno);
  const sword = addItem(run, { typ: 'mec', kvalita: 2, rarita: 'common', dily: {} }); equip(run, sword.id); assert.ok(!R.wishOf(run, 'otakar').splni); addItem(run, { typ: 'mec', kvalita: 1, rarita: 'common', dily: {} }); assert.ok(R.fulfil(run, 'otakar')); assert.equal(run.today.batoh.kusy.length, 1);
});
test('půjčování lidí ostatním částem', () => {
  assert.deepEqual(R.crew(start()), []); const run = guild(); assert.equal(R.crew(run).length, 2); assert.equal(R.crew(run)[0].rod, 'on'); assert.ok(R.assign(run, 'boris')); assert.ok(!R.assign(run, 'boris')); assert.equal(R.crew(run).length, 1);
  R.release(run, 'boris', { uspech: 'boj', zraneni: 2 }); assert.equal(R.excuse(run, 'boris'), 'zraneni'); R.assign(run, 'milka'); startNextDay(run); R.catchUp(run); assert.equal(R.excuse(run, 'milka'), null);
});
test('události dne: každá volba projde a peníze nejdou pod nulu', () => {
  for (const [id, u] of Object.entries(data.udalosti)) u.volby.forEach((c, n) => { const run = guild(['milka', 'boris'], 81), e = { id, a: 'milka', b: 'boris', p: 'vit' }; run.today.coins = 1; assert.ok(eventNodes(run, e).start.volby.length > 0, id); R.settleEvent(run, e, n); assert.ok(run.today.coins >= 0); });
  const run = guild(['milka', 'boris', 'hedvika']); let n = 0; for (let i = 0; i < 40; i++) { startNextDay(run); run.today.coins = 500; R.catchUp(run); R.payWages(run); if (R.eventOf(run)) n++; assert.equal(R.eventOf(run), null); } assert.ok(n > 10 && n < 36, String(n));
});
test('opatrný cech vydělá, nedbalý přijde o lidi', () => {
  const play = (limit, seed) => { const run = start(140, seed); R.found(run, 'x'); let dead = 0;
    for (let d = 0; d < 20; d++) { for (const minutes of [420, 840, 1200]) { run.today.minutes = minutes; R.catchUp(run); const g = R.guildOf(run); dead += g.zpravy.filter(z => z.padl).length; g.zpravy = []; R.payWages(run); for (const id of R.benchOf(run)) if (run.today.coins > R.hireCost(R.PEOPLE[id]) + 20) R.hire(run, id);
      for (const job of R.tableOf(run)) { const free = g.lide.filter(m => !R.excuse(run, m.id, job)), team = limit ? [1, 2, 3].map(n => [...free].sort((a, b) => R.skill(b, job.obor) - R.skill(a, job.obor)).slice(0, n)).find(t => t.length && R.odds(t, job) >= limit) : free.slice(0, 1); if (team?.length) R.send(run, job.id, team.map(m => m.id)); } } startNextDay(run); } return [run.today.coins, dead]; };
  let careful = 0, reckless = 0, lost = 0; for (let s = 1; s < 9; s++) { const a = play(.68, s * 31), b = play(0, s * 31); careful += a[0] / 8; reckless += b[0] / 8; lost += b[1]; assert.equal(a[1], 0); }
  assert.ok(careful > 250 && careful < 3000, `opatrný ${careful}`); assert.ok(reckless < careful, `${reckless} < ${careful}`); assert.ok(lost > 0);
});
test('všechny texty se dají napsat a vejdou se', () => {
  for (const s of strings({ ...data, lide: data.lide.map(({ vzhled, doplnek, hlas, ...p }) => p) })) if (!/^[@a-z_.\d=&<>!]+$/.test(s)) for (const ch of s.replace(/[{}|_]/g, '')) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${s}: ${ch}`);
  const run = guild(['milka', 'boris', 'otakar']), all = [vydraNodes(run), ...data.lide.map(p => benchNodes(run, p.id)), ...data.lide.map(p => benchNodes(start(), p.id)), ...['milka', 'boris', 'otakar'].map(id => memberNodes(run, id)), ...Object.keys(data.udalosti).map(id => eventNodes(run, { id, a: 'milka', b: 'boris', p: 'vit' }))];
  for (const nodes of all) for (const [id, n] of Object.entries(nodes)) { for (const r of n.radky) { assert.doesNotMatch(r.text, /\{[a-z_]+\}|undefined/, `${id}: ${r.text}`); assert.ok(wrap(r.text, 214).length <= 4, `${id}: ${r.text}`); } for (const c of n.volby ?? []) { assert.doesNotMatch(c.text, /\{[a-z_]+\}|undefined/); assert.ok(measure(c.text) < 330, c.text); if (c.do[0] !== '@') assert.ok(nodes[c.do] || data.dialogy[c.do], c.do); } }
  assert.ok(check(data.dialogy['cech.vydra.jak'].volby[0].kdyz, vydraVars(run)));
  for (const z of ['skvele', 'dobre', 'zle', 'krev']) for (const s of reportText(run, { druh: 'vyprava', job: 'vlci', lide: ['milka'], vysledek: z, grose: 12, korist: [['maso', 2]], zranen: 'milka', padl: 'boris' })) assert.doesNotMatch(s, /\{|undefined/, s);
  for (const j of [...data.zakazky, ...data.cedule]) { assert.ok(ICONS.includes(j.obraz), j.obraz); assert.ok(wrap(j.nazev, 74).length <= 2, j.nazev); assert.ok(wrap(j.text, 400).length <= 2, j.text); }
});
test('rumělka patří hrdinovi: lidé cechu ji na sobě nemají', () => {
  const v = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, anim: 'idle', stride: 0, t: 0, onGround: true, phase: null, progress: 0, squash: 1, flinch: 0 };
  for (const p of data.lide) for (const anim of ['idle', 'bench', 'walk']) { const a = new MemberArt(p.id); a.tick({ ...v, anim }, {}); const { buf } = a.draw({ ...v, anim }); for (const c of [C.R1, C.R2, C.R3, C.X1, C.X2]) assert.ok(!buf.d.includes(c), `${p.id} ${anim}`); }
});
test('kód cechu nedrží nic mimo svoje soubory', () => { for (const f of fs.readdirSync(new URL('../game/guild', import.meta.url))) assert.doesNotMatch(fs.readFileSync(new URL(`../game/guild/${f}`, import.meta.url), 'utf8'), /localStorage|Date\.now/, f); });

// --- ve skutečné hře: jádro i příběh, rozhraní je náhradní ---
function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.activity?.update?.(1 / 60); story.wilds.tick(); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); game.run.today.coins = 400;
  const use = id => game.bus.emit('venek', { prop: id }), answer = go => { ui.show('hud'); (story.activity ? story.activity.talkEnd(go) : story.go(go)); };
  return { game, ui, story, run, use, answer, go(place, x) { story.wilds.go(place, x); run(.4); } };
}
test('ve městě: lavice, založení, najmutí, stůl, návrat i odchod', () => {
  const v = visit(); v.go('trh', 1420); const seats = v.game.props.filter(p => p.id.startsWith('cech_ceka_')); assert.equal(seats.length, 3); assert.equal(v.game.props.filter(p => p.id === 'cech').length, 1); assert.equal(v.story.vars().cech_ma, false);
  v.use(seats[0].id); assert.equal(v.ui.talk.start, 'cech.lavice.start'); v.answer('@cech_nic'); assert.ok(!v.game.locked);
  v.use('cech'); const hall = v.story.activity; assert.ok(hall); hall.sitDown(); assert.equal(hall.desk, null); hall.vydra(); assert.equal(v.ui.talk.start, 'cech.vydra.poprve'); hall.choice({ set: 'cech_jak=hned' }); v.answer('@cech_zaloz_1'); assert.equal(R.guildOf(v.game.run).jmeno, 'Bez pána'); assert.equal(v.game.run.today.coins, 320); v.answer('@cech_nic');
  v.run(.2); assert.equal(hall.back(), false, 'Esc z domu nevyhodí'); assert.equal(v.story.activity, hall); hall.leave(); v.run(.2); assert.equal(v.story.activity, null); assert.ok(!v.game.locked); assert.equal(v.story.vars().cech_ma, true);
  const who = seats[0].kind; v.use(seats[0].id); assert.ok(v.ui.talk.nodes['cech.lavice.start'].volby.some(c => c.do === `@cech_najmi_${who}`)); v.answer(`@cech_najmi_${who}`); v.answer('@cech_nic'); assert.ok(R.member(R.guildOf(v.game.run), who)); assert.ok(!v.game.props.some(p => p.id === seats[0].id)); assert.ok(!v.game.locked);
  v.use('cech'); const h2 = v.story.activity; v.run(1.5); h2.sitDown(); v.run(.2); h2.action('interact', true); h2.action('interact', true); h2.action('jump', true); v.run(1); assert.equal(R.guildOf(v.game.run).venku.length, 1); assert.ok(h2.back()); assert.equal(h2.desk, null);
  h2.waitForThem(); v.run(9); assert.equal(R.guildOf(v.game.run).venku.length, 0); if (v.ui.screen === 'talk') v.answer('@cech_nic'); h2.sitDown(); assert.ok(h2.desk); while (h2.desk) assert.ok(h2.back(), 'Esc nejdřív složí papíry ze stolu'); assert.equal(v.story.activity, h2); assert.equal(h2.back(), false); h2.leave(); v.run(.2); assert.equal(v.story.activity, null); assert.ok(!v.game.locked);
});
test('vývěska dá jeden papír denně a ten leží na stole', () => {
  const v = visit(); v.go('hradby', 520); v.use('cedule'); assert.equal(v.ui.talk.start, 'cech.cedule.start'); assert.equal(v.story.vars().cech_ma, false); v.answer('@cech_cesta'); assert.equal(v.story.wilds.map.goal.place, 'trh'); R.found(v.game.run, 'x'); v.use('cedule'); v.answer('@cech_papiry'); const pick = v.ui.talk.nodes['cech.cedule.papir'].volby[0].do; v.answer(pick); v.answer('@cech_nic');
  assert.ok(R.tableOf(v.game.run).some(j => pick.endsWith(j.id))); assert.equal(v.story.vars().cech_papir, false); v.go('hradby', 520); v.use('cedule'); v.answer('@cech_mapa'); assert.ok(v.story.activity?.desk); v.story.activity.back(); v.run(.3); assert.equal(v.story.activity, null); v.use('cedule'); v.answer('@cech_zebricek'); assert.ok(v.story.activity?.rows.length === 6); v.story.activity.back(); v.run(.3); assert.ok(!v.game.locked);
});
test('parťák jde ven, bojuje, vítězství zůstává tomu, komu patří, a po třech ranách si sedne', () => {
  const v = visit(); R.found(v.game.run, 'x'); const g = R.guildOf(v.game.run); g.lide.push({ id: 'zuzka', nalada: 60, zkus: 0, uspechy: {}, spolu: 0 }); g.spolu = 'zuzka'; v.go('trh', 700); assert.ok(!v.game.bodies.some(b => b.who)); v.go('kolbiste', 200); assert.ok(!v.game.bodies.some(b => b.who), 'v kruhu je hrdina sám'); v.go('plane', 400);
  const mate = () => v.game.bodies.find(b => b.who === 'zuzka'); assert.ok(mate()); v.game.player.x = 900; v.game.player.y = v.game.level.ground(900); v.run(4); assert.ok(Math.abs(mate().x - 900) < 80, `${mate().x}`);
  const foe = v.game.enemies[0]; Object.assign(v.game.player, { x: foe.x - 80, y: v.game.level.ground(foe.x - 80) }); const hp = foe.hp; v.game.player.invulnT = 99; v.run(12); assert.ok(foe.hp < hp || foe.dead); v.game.bus.emit('enemy.died', { who: foe.id, x: 0, y: 0 });
  mate().hp = 1; mate().hurt(0); assert.ok(mate().out); assert.equal(R.excuse(v.game.run, 'zuzka'), 'venku'); v.go('trh', 700); v.go('plane', 400); assert.equal(mate(), undefined);
});
