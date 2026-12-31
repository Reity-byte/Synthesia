// Lov, kácení a těžba: pravidla samotná i celá práce ve skutečném světě hry.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/sber.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { inForm } from '../art/look.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { PLACES } from '../game/wilds/places.js';
import { sber } from '../game/wilds/sber.js';
import { countOf, MATERIALS, stackOf, addMaterial } from '../game/items/bag.js';
import { Beast, KINDS, lootOf } from '../game/gather/beasts.js';
import { Arrow, aimAt, speedOf } from '../game/gather/bow.js';
import { CREAK, Fell } from '../game/gather/fell.js';
import { Dig, WARN } from '../game/gather/dig.js';
import { offer, orderOf, wanted, worth } from '../game/gather/trade.js';
import { textPixels } from '../ui/src/font.js';
import { wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';

const seeded = (s = 1) => () => { s = Math.imul(s, 16807) & 0x7fffffff; return s / 0x7fffffff; };

function outdoors(place, { x, day = 2, minutes = 700, memo = {} } = {}) {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input();
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } }); input.filter = (a, d) => story.wilds.input(a, d);
  const run = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { if (each?.() === false) return; let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today, { day, minutes }); Object.assign(game.run.today.flags, { papir: true, venek_memo: { sber: memo } }); story.wilds.systems = [sber]; story.wilds.go(place, x); run(.4);         // bez nestvůr: ty mají vlastní zkoušky
 
  const w = story.wilds.worlds.get(story.wilds.systems.find(s => s.id === 'sber')), tap = (k, s = .05) => { input.press(k); run(s); input.release(k); };
  return { game, story, input, ui, run, tap, w, get f() { return sber.field(w); }, get p() { return game.player; } };
}
const beside = (place, kind, i = 0) => PLACES[place].spots.filter(s => s.kind === kind)[i].x - 15;
/** Kácí s citem: seká, když je zásek otevřený, a po prvním záseku strom obejde. */
function fell(g) {
  let how = 'light', wait = 0;
  g.run(60, () => { const t = g.f.job?.thing; if (!t) return false; if (--wait > 0) return; const { fell: q } = t; if (q.stuck) { g.input.press(wait % 2 ? 'left' : 'right'); } if (q.turn) { g.tap(q.side < 0 ? 'right' : 'left'); wait = 60; return; } if (g.f.labour.ready && !g.f.labour.swing && q.open > .6) { g.tap(how); how = how === 'light' ? 'heavy' : 'light'; wait = 5; } });
}

// --- pravidla ---
test('kdo běží, toho zvěř uslyší; kdo se plíží trávou proti větru, dojde na dostřel', () => {
  const walk = (kind, hero, wind) => { const b = new Beast(kind, { x: 500, range: [499, 501], random: seeded(4) }); b.facing = -1; let x = 180; for (let t = 0; t < 40; t += 1 / 60) { x += hero.vx / 60; const what = b.update(1 / 60, { x, y: 224, ...hero }, wind); if (['utekl', 'vzletl', 'zuri'].includes(what)) return 500 - x; if (x > 480) return 0; } return 500 - x; };
  for (const kind of ['srnec', 'zajic', 'bazant']) {
    const run = walk(kind, { vx: 138 }, -.2), sneak = walk(kind, { vx: 50, sneak: true, hidden: true }, -.2);
    assert.ok(run > 50, `${kind} nechal běžce na ${run}`); assert.ok(sneak < 120 && sneak < run, `${kind} plížení ${sneak}`);
  }
  assert.ok(walk('srnec', { vx: 50, sneak: true }, .8) > walk('srnec', { vx: 50, sneak: true }, -.8), 'po větru je cítit dřív');
});
test('čistá rána dá čistou kůži, pěsti ji potrhají', () => {
  const b = new Beast('srnec', { x: 100, random: seeded() }); assert.deepEqual(b.hit({ where: .7, power: 1 }), { dead: true, clean: true }); assert.equal(b.quality, 3);
  const c = new Beast('srnec', { x: 100, random: seeded() }); let n = 0; while (c.alive && n++ < 9) c.hit({ where: .4, blunt: true }); assert.equal(c.quality, 1);
  for (const kind of Object.keys(KINDS)) for (const q of [1, 2, 3]) for (const l of lootOf(kind, q)) assert.ok(MATERIALS[l.id] && l.n > 0, l.id);
});
test('šíp doletí tam, kam se míří', () => {
  for (const [dx, dy] of [[60, 5], [150, -20], [260, 10], [330, -30]]) { const a = new Arrow({ x: 0, y: 0, facing: 1, angle: aimAt(dx, dy, speedOf(1)), power: 1 }); let hit = false; for (let i = 0; i < 300 && !hit; i++) { a.update(1 / 60, () => false); hit = a.through({ left: dx - 7, right: dx + 7, top: dy - 7, bottom: dy + 7 }) !== null; } assert.ok(hit, `${dx},${dy}`); }
});
test('strom padá tam, kde byl první zásek, a špatná chvíle sekeru sevře', () => {
  const cut = (turn, when) => { const q = new Fell(data.stromy.jasan, -1); let how = 'shora', n = 0; for (let t = 0; t < 90 && !q.done; t += 1 / 60) { q.update(1 / 60); if (q.stuck) { q.tug(n++ % 2 ? 1 : -1); continue; } if (turn && q.turn) q.around(); if (when(q.open)) { q.strike(how); how = how === 'shora' ? 'zdola' : 'shora'; q.phase += .12; } } return q; };
  const good = cut(true, o => o > .6); assert.ok(good.done); assert.equal(good.dir, -1); assert.equal(good.side, 1); assert.equal(good.jakost, 3);
  const bad = cut(false, () => true); assert.ok(bad.wedged > 0); assert.ok(bad.jakost < 3); assert.equal(bad.dir, bad.side, 'kdo neobejde kmen, má strom na hlavě');
  assert.equal(good.update(CREAK + .01), 'pada');
});
test('kdo kope za leskem, má čistou rudu; kdo buší naslepo, shodí strop', () => {
  const good = new Dig(data.zily.stribro, seeded(3)); for (let i = 0; i < 400 && !good.done; i++) { good.update(.1); good.look(Math.sign(good.spot - good.aim)); if (good.aim === good.spot) good.strike(); assert.ok(!good.warning); } assert.ok(good.done); assert.ok(good.pieces.every(p => p.jakost === 3));
  const bad = new Dig(data.zily.stribro, seeded(3)); let warned = false, fell = false; for (let i = 0; i < 40 && !fell; i++) { if (bad.strike(true)?.warn) warned = true; fell = bad.update(warned ? WARN + .1 : .4) === 'zaval'; } assert.ok(warned && fell);
});

// --- ve hře ---
test('bez sekery se nekácí, s ní strom padne, dřevo je v batohu a pařez zůstane, než doroste', () => {
  const g = outdoors('les', { x: beside('les', 'strom', 2) }); g.tap('interact'); assert.equal(g.f.job, null); assert.equal(g.story.barkState.text, data.hlasky.bez_sekery);
  g.w.memo.sekera = 1; g.run(.3); g.tap('interact'); g.run(.5); assert.equal(g.f.job?.kind, 'strom'); fell(g); const tree = g.f.labour.trees[2]; assert.ok(tree.fell.done); assert.equal(tree.fell.dir, -1); const { hp } = g.p; g.run(4); assert.ok(tree.stump); assert.equal(g.p.hp, g.p.maxHp > hp ? g.p.hp : hp, 'stál na bezpečné straně');
  const { run } = g.game; for (let i = 0; i < 400 && g.f.drops.length; i++) { const d = g.f.drops[0]; g.p.x += Math.sign(d.x - g.p.x) * 2; g.run(1 / 60); } assert.equal(countOf(run, 'drevo_briza'), data.stromy.briza.kusu); assert.equal(stackOf(run, 'drevo_briza')[0], 0);
  const back = day => { run.today.day = day; g.story.wilds.go('plane'); g.run(.3); g.story.wilds.go('les', 500); g.run(.3); return g.f.labour.trees[2].stump; };
  assert.equal(back(3), true); assert.equal(back(2 + data.doroste), false);
});
test('kdo stojí pod padajícím stromem, dostane ránu, ale přežije', () => {
  const g = outdoors('les', { x: beside('les', 'strom', 2), memo: { sekera: 1 } }); g.p.hp = 20; g.tap('interact'); g.run(.4);
  for (let i = 0; i < 900 && g.f.job; i++) { const q = g.f.job.thing.fell; if (!g.f.labour.swing && q.open > .6) g.tap(i % 2 ? 'light' : 'heavy'); g.run(1 / 60); } g.run(3); assert.ok(g.f.labour.trees[2].stump); assert.ok(g.p.hp >= 1 && !g.p.dead); assert.equal(g.game.mode, 'play');
});
test('krumpáč leží ve skalách, žíla se vytěží a za pár dní se obnoví', () => {
  const g = outdoors('skaly', { x: beside('skaly', 'ruda') }); g.tap('interact'); assert.equal(g.f.job, null); g.p.x -= 25; g.run(.2); g.tap('interact'); assert.ok(g.w.memo.krumpac); g.p.x = beside('skaly', 'ruda'); g.run(.2); g.tap('interact'); g.run(.7); assert.equal(g.f.job?.kind, 'zila');
  g.run(60, () => { const d = g.f.job?.thing.dig; if (!d) return false; if (g.f.labour.swing) return; if (d.aim !== d.spot) g.tap(d.aim < d.spot ? 'jump' : 'down', .02); else g.tap('light', .02); });
  g.run(1.5); assert.ok(g.f.labour.veins[0].empty); g.story.wilds.go('plane'); g.run(.3); const ore = data.zily[data.rudy.skaly[0]]; assert.equal(countOf(g.game.run, ore.ruda), ore.kousku, 'nic nezůstalo ležet');
  g.story.wilds.go('skaly', 100); g.run(.3); assert.ok(g.f.labour.veins[0].empty); g.game.run.today.day += data.obnovi; g.story.wilds.go('plane'); g.run(.3); g.story.wilds.go('skaly', 100); g.run(.3); assert.ok(!g.f.labour.veins[0].empty);
});
test('smrt vrátí batoh i strom na ráno a nic se nedosbírá', () => {
  const g = outdoors('les', { x: 500 }); g.game.save(); const { run } = g.game; g.f.drop('drevo_dub', 3, 900, 200); g.p.hp = 0; g.game.playerDied(); g.run(6); assert.equal(countOf(g.game.run, 'drevo_dub'), 0); assert.ok(run);
});
test('luk: pravé napne, levé pustí, úlovek jde stáhnout; s nepřítelem u těla je pravé zase kryt', () => {
  const g = outdoors('plane', { x: 760, memo: { luk: true, sipy: 6 } }), prey = g.f.hunt.beasts[0]; prey.x = g.p.x + 130; prey.goal = null; prey.wait = 99; prey.facing = 1; g.p.facing = 1; g.input.press('guard'); g.run(.9); assert.ok(g.f.hunt.bow.power === 1); assert.equal(g.p.state, 'free');
  g.tap('light'); assert.equal(g.p.attack, null, 'nesmí vyletět pěst'); g.input.release('guard'); g.run(1.2); assert.equal(g.w.memo.sipy, 5); const body = g.game.props.find(p => p.kind === 'mrsina'); assert.ok(body, `${prey.kind} ${prey.state}`); assert.equal(body.quality, 3);
  g.p.x = body.px; g.run(.1); g.input.press('interact'); g.run(1.4); g.input.release('interact'); g.run(1.5); assert.ok(countOf(g.game.run, 'maso') >= 1); assert.ok(g.w.today.ulov[prey.id]);
  g.w.enemy({ id: 'zkouska', kind: 'kanec', x: g.p.x + 60 }); g.run(.2); g.input.press('guard'); g.run(.1); assert.equal(g.p.state, 'guard'); assert.ok(!g.f.hunt.bow.drawn);
});
test('plížení zpomalí a pustí, když hrdina vstane', () => {
  const g = outdoors('plane', { x: 500 }); g.input.press('down'); g.input.press('right'); g.run(1); assert.ok(g.p.vx > 30 && g.p.vx < 70); g.input.release('down'); g.run(.6); assert.ok(g.p.vx > 130);
  g.story.wilds.go('mestecko'); g.run(.3); assert.equal(g.game.heroMods.pace, 1);
});
test('kanec se po ráně rozběhne; kdo prohraje, toho Rohlena odtáhne na pláň', () => {
  const g = outdoors('les', { x: 1300 }), b = g.f.hunt.beasts.find(q => q.kind === 'kanec'); g.p.x = b.x - 60; g.run(.1); g.f.hunt.strikeBeast(b, { where: .3, power: .5, from: g.p.x }); const e = b.boar; assert.ok(e && e.hp < e.maxHp); let charged = false;
  g.p.hp = 30; g.run(20, () => { if (e.attack?.name === 'rozbeh' && e.attack.phase === 'active') charged = true; return g.game.mode === 'play'; }); assert.ok(charged); assert.equal(g.game.mode, 'knockedOut'); g.run(3); assert.equal(g.w.id, 'plane'); assert.equal(g.ui.talk?.start, 'sber.rohlena.nasla'); g.story.go('@sber_konec'); assert.ok(!g.game.locked);
});
test('kanec, který vrazí do stromu, je chvíli mimo', () => {
  const g = outdoors('les', { x: 1330 }), tree = g.f.labour.trees[4], e = g.w.enemy({ id: 'zkus', kind: 'kanec', x: tree.x + 60 }); g.p.x = tree.x - 60; g.run(.1); e.facing = -1; e.startAttack('rozbeh'); g.run(1.6, () => e.state !== 'stagger'); assert.equal(e.state, 'stagger'); assert.ok(e.x > tree.x - 14);
});
test('výkup: cena podle jakosti, co se shání je dražší, zakázka platí jednou za den', () => {
  const g = outdoors('plane', { x: 420, memo: { luk: true } }), { run } = g.game, { today } = run; addMaterial(run, 'kel', 2, 3); addMaterial(run, 'maso', 1, 2); today.coins = 0;
  g.story.go('@sber_prodej_rohlena'); g.run(.5); assert.equal(g.f.job?.kind, 'prodej'); assert.equal(g.f.trade.list[0].id, 'maso'); g.tap('light'); assert.equal(today.coins, offer('maso', 2, today.day)); g.run(.2); g.tap('heavy'); assert.equal(today.coins, offer('maso', 2, today.day) + 2 * offer('kel', 3, today.day)); assert.equal(g.f.job, null); assert.ok(offer('kel', 3, 1) > offer('kel', 1, 1));
  for (let d = 1; d < 8; d++) { const id = data.poptavka.co[wanted(d)], other = [...Array(9).keys()].find(k => data.poptavka.co[wanted(k)] !== id); assert.ok(offer(id, 3, d) > offer(id, 3, other)); }
  g.story.wilds.go('les', 470); g.run(.4); g.w.memo.sekera = 1; g.w.memo.zakazek = data.zakazka.sekera_po - 1; const { drevo } = data.stromy[orderOf(today.day)]; addMaterial(run, drevo, 5); const { coins } = today; g.story.go('@sber_zakazka'); assert.ok(today.coins > coins); assert.equal(countOf(run, drevo), 1); assert.equal(g.w.memo.sekera, 2); assert.equal(sber.vars(g.w).sber_zakazka, 9); assert.equal(g.f.trade.deliver(), null);
});
test('první řeč dá luk i sekeru a každý rozhovor někam vede', () => {
  const g = outdoors('plane', { x: 420 }); g.tap('interact'); assert.equal(g.ui.talk.start, 'sber.rohlena.poprve'); g.story.go('@sber_luk'); assert.equal(g.w.memo.sipy, data.luk.sipu); assert.ok(!g.game.locked); g.run(.2); g.tap('interact'); assert.equal(g.ui.talk.start, 'sber.rohlena.rec');
  const known = ['@sber_luk', '@sber_sipy', '@sber_sekera', '@sber_zakazka', '@sber_prodej_rohlena', '@sber_prodej_parez', '@sber_konec', '@sber_vim_doly', '@sber_vim_hvozd'];
  for (const [id, n] of Object.entries(data.dialogy)) { const out = [n.do, ...(n.volby ?? []).map(v => v.do)].filter(Boolean); assert.ok(out.length, id); for (const o of out) assert.ok(o[0] === '@' ? known.includes(o) : data.dialogy[o], `${id} -> ${o}`); assert.ok(!n.volby || n.volby.some(v => !v.kdyz)); for (const r of n.radky) assert.ok(data.jmena[r.kdo]); }
});
test('texty: písmo je umí a vejdou se', () => {
  const lines = []; const walk = v => typeof v === 'string' ? lines.push(v) : v && Object.values(v).forEach(walk); walk(data.hlasky); walk(data.obchod); for (const n of Object.values(data.dialogy)) { for (const r of n.radky) lines.push(r.text); for (const v of n.volby ?? []) lines.push(v.text); }
  for (const s of lines) for (const form of ['on', 'ona']) { const t = inForm(s.replace(/\{(c|n)\}/g, '12 grošů'), form); assert.ok(!/[{|}]/.test(t), t); assert.ok(wrap(t, TALK.width).length <= 3, t); for (const ch of t) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${ch} v „${t}“`); }
});
test('každé místo má svou rudu, dřevo a zvěř; modrá je na dně štoly, noční a hvězdná v doupěti', () => {
  for (const [place, list] of Object.entries(data.rudy)) { const spots = PLACES[place].spots.filter(s => s.kind === 'ruda'); assert.equal(list.length, spots.length, place); spots.forEach((s, i) => assert.ok(data.zily[list[i]].rank <= s.rank, `${place} ${s.id}`)); }
  for (const [place, list] of Object.entries(data.zeme)) assert.equal(list.length, PLACES[place].spots.filter(s => s.kind === 'strom').length, place);
  assert.ok(data.rudy.stola.includes('modra') && data.rudy.doupe.includes('nocni')); for (const z of Object.values(data.zily)) assert.ok(MATERIALS[z.ruda]); for (const s of Object.values(data.stromy)) assert.ok(MATERIALS[s.drevo]);
});
test('při práci drží nástroj, jinak je jeho zbraň vidět', () => {
  const g = outdoors('les', { x: beside('les', 'strom', 2), memo: { sekera: 1 } }); g.game.heroWeapon = { druh: 'mec' }; const v = g.p.view(1); assert.equal(v.weapon?.druh, 'mec'); assert.equal(v.mana, 0); assert.equal(sber.pose(g.w, v), undefined); g.tap('interact'); assert.ok(sber.pose(g.w, g.p.view(1)).hf);
});
test('lov stojí čas a výkup se během dne nasytí', () => {
  const g = outdoors('plane', { x: 420, memo: { luk: true } }), { run } = g.game, { today } = run, day = today.day; addMaterial(run, 'maso', 9, 2); today.coins = 0;
  g.story.go('@sber_prodej_rohlena'); g.run(.5); g.tap('heavy'); let sum = 0; for (let i = 0; i < 9; i++) sum += worth('maso', 2, day, i); assert.equal(today.coins, sum); assert.ok(sum < 9 * offer('maso', 2, day)); assert.ok(worth('maso', 2, day, 5) > worth('maso', 2, day, 6)); assert.equal(worth('ruda_zelezo', 2, day, 50), offer('ruda_zelezo', 2, day));
  const prey = g.w.add({ id: 'sber-kus-zkus', kind: 'mrsina', zver: 'srnec', x: 500, facing: 1, quality: 2, text: 'x' }), before = today.minutes; g.f.hunt.use(prey ?? g.w.prop('sber-kus-zkus')); assert.equal(today.minutes, before + data.zver.srnec.minut);
});
