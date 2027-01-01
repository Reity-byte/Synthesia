// Učitelé: najdou se, učí to, co má hrdina v ruce, lekce se dá splnit, prohrát i opustit, a naučené přežije smrt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { SCHOOLS } from '../core/data/schools.js';
import { WEAPONS } from '../core/data/weapons.js';
import { ARM_MOVES } from '../art/arms.js';
import { contactPose } from '../art/heroview.js';
import { drawFoe } from '../art/foes.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';
import { measure, textPixels } from '../ui/src/font.js';
import { alley } from '../game/levels.js';
import { fill } from '../game/town-life.js';
import { Story } from '../game/story.js';
import { ucitele } from '../game/teachers/index.js';
import { TRIAL } from '../game/teachers/skills.js';
import data from '../design/ucitele.json' with { type: 'json' };

const WHO = data.ucitele, NODES = ucitele.dialogy, STYLES = Object.keys(SCHOOLS);
function visit(place) {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), said = [];
  const ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (story.barkState && said.at(-1) !== story.barkState.text) said.push(story.barkState.text); each?.(); } };
  const talk = (...picks) => { let id = ui.talk.start; const seen = [id]; while (id[0] !== '@') { const n = NODES[id], { vars } = ui.talk, open = (n.volby ?? []).filter(o => check(o.kdyz, vars)), o = open.find(q => picks.some(p => q.text.includes(p))) ?? open.at(-1); id = o?.do ?? n.do; if (o) picks = picks.filter(p => !o.text.includes(p)); if (id[0] === '@') { ui.screen = 'hud'; story.go(id); if (ui.screen !== 'talk') return seen; id = ui.talk.start; } seen.push(id); } return seen; };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); game.run.today.coins = 1000;
  const go = id => { story.wilds.go(id); run(.5); }; go(place);
  const arm = druh => { game.heroWeapon = druh === 'pesti' ? null : { druh, poskozeni: 1, rychlost: 1, vydrz: 1, rarita: 'common', aura: null, vzhled: {} }; };
  const prop = id => game.props.find(p => p.id === id), use = id => { game.player.x = prop(id).px - 24; game.bus.emit('venek', { prop: id }); };
  const tap = a => { input.press(a); input.release(a); };
  /** Jedno správné provedení lekce proti učiteli. */
  const perform = lesson => { const e = game.enemies.find(q => q.kind in WHO), p = game.player; p.x = p.px = e.x - (lesson === 'uskok' ? 62 : 26); p.facing = 1; run(.3); if (lesson === 'uskok') { input.press('right'); run(.02); tap('dodge'); input.release('right'); run(.1); tap('heavy'); return run(1.2); } let n = 0; const off = game.bus.on('hit', q => { if (q.who === 'hero') { n++; if (n === 2) tap('heavy'); } }); tap('light'); run(2.2, () => { if (n === 1 && p.state === 'attack' && !input.buffered('light', .2)) tap('light'); }); off(); };
  return { game, input, ui, story, run, talk, said, go, arm, prop, use, tap, perform, learned: s => game.run.keep.techniky?.[s] ?? [], foe: () => game.enemies.find(e => e.kind in WHO), flags: () => game.run.today.flags };
}
const forms = t => [t.replace(/\{([^|}]*)\|([^}]*)\}/g, '$1'), t.replace(/\{([^|}]*)\|([^}]*)\}/g, '$2')].map(s => s.replace('{uc_kdo}', 'Mistr Jílek na Hradbách').replace('{uc_chybi}', '120'));

test('každý styl má učitele, tři lekce a nakreslené údery', () => {
  for (const s of [...Object.keys(WEAPONS), 'pesti']) {
    assert.ok(SCHOOLS[s], s); assert.equal(Object.values(WHO).filter(t => t.styly.includes(s)).length, 1, s);
    for (const l of ['konec', 'uskok']) { const m = SCHOOLS[s][l]; assert.ok(s === 'pesti' ? contactPose(m) : ARM_MOVES[m], m); const hits = MOVES[m].hits ?? 1; if (hits > 1) { assert.equal(ARM_MOVES[m].blows.length, hits); assert.equal(ARM_MOVES[m].trails.length, hits); } }
    for (const l of ['konec', 'uskok', 'mistr']) assert.ok(NODES[`ucitele.${s}.${l}`]);
  }
  for (const id in WHO) { assert.ok(ENEMIES[id], id); for (const a of ENEMIES[id].attacks) assert.ok(MOVES[a.move], a.move); for (const anim of ['idle', 'walk', 'run', 'hurt', 'stagger', 'dead', 'jump']) assert.ok(drawFoe(id, { anim, t: 1, stride: 5, progress: 0 }).buf, `${id} ${anim}`); }
});
test('texty: znaky mají písmo, vejdou se a volby někam vedou', () => {
  const ends = ['@konec', '@ucitele_dal', '@ucitele_lekce', '@ucitele_zapas', ...['koreny', 'ticho', 'krok', 'ladeni', 'dozvuk'].map(x => `@ucitele_magie_${x}`)], ok = (t, id) => { for (const ch of t) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`); assert.ok(wrap(t, TALK.width).length <= 3, `${id}: ${t}`); };
  for (const [id, n] of Object.entries(NODES)) { for (const r of n.radky) { assert.ok(data.jmena[r.kdo] || r.kdo === 'hrdina', id); forms(r.text).forEach(t => ok(t, id)); } for (const o of n.volby ?? [n]) { assert.ok(NODES[o.do] || ends.includes(o.do), `${id} -> ${o.do}`); if (o.text) assert.ok(measure(o.text) < 300); } }
  for (const t of [...Object.values(data.volani), ...Object.values(data.navod), ...Object.values(data.magie), ...data.pocitani, data.jina_ruka, data.odesel]) ok(t, 'hláška');
});
test('každá zbraň: tři správná zakončení a tři údery z úskoku naučí lekci', () => {
  for (const style of STYLES) {
    const kind = Object.keys(WHO).find(k => WHO[k].styly.includes(style)), v = visit(WHO[kind].misto); v.game.enemies = []; v.game.actors = [v.game.player];
    v.arm(style); v.use(kind); v.talk('Ukaž', 'Zaplatit'); v.arm(style); v.run(.2); assert.ok(v.foe(), `${style}: ${v.ui.talk?.start}`); assert.equal(v.game.run.today.coins, 970);
    for (let i = 0; i < 3; i++) v.perform('konec'); v.run(1.2); assert.deepEqual(v.learned(style), ['konec'], `${style} ${v.said.at(-1)}`); assert.equal(v.ui.talk.start, `ucitele.${kind}.umis`); v.talk(); assert.ok(v.prop(kind)); assert.ok(!v.foe());
    v.arm(style); v.use(kind); assert.equal(v.ui.talk.start, `ucitele.${kind}.cvik`); v.talk(); v.game.run.keep.ucitele.cvik = { [style]: 40 };
    v.use(kind); v.talk('Zaplatit'); v.arm(style); for (let i = 0; i < 3; i++) v.perform('uskok'); v.run(1.2); assert.deepEqual(v.learned(style), ['konec', 'uskok'], style); assert.equal(TRIAL.style, null);
  }
});
const spar = v => { v.game.run.keep.techniky = { pesti: ['konec', 'uskok'] }; v.game.run.keep.ucitele = { cvik: { pesti: 200 } }; v.use('valcha'); v.talk('Ukaž', 'Zaplatit'); v.run(1.5); return v.foe(); };
test('mistrovství: zápas v uzavřeném kruhu, výhra naučí', () => {
  const v = visit('plane'), e = spar(v); assert.ok(e.zone.closed); assert.equal(v.game.player.learned('mistr').odveta, 'pestiOdveta');
  e.hp = 0; e.setState('dead'); v.game.enemyDied(e, 'hero'); v.run(2.4); assert.deepEqual(v.learned('pesti'), ['konec', 'uskok', 'mistr']); assert.equal(v.ui.talk.start, 'ucitele.valcha.mistr'); v.talk(); v.use('valcha'); assert.equal(v.ui.talk.start, 'ucitele.valcha.hotovo'); v.talk('Zápas'); v.run(.3); assert.ok(v.foe());
});
test('prohraný zápas jen omráčí, lekce zůstane zaplacená', () => {
  const v = visit('plane'), e = spar(v), coins = v.game.run.today.coins; v.game.player.hp = 0; v.game.playerDefeated(e); v.run(4); assert.equal(v.game.run.deaths, 0); assert.equal(v.ui.talk.start, 'ucitele.valcha.ko'); v.talk();
  assert.equal(v.game.level.place, 'plane'); assert.deepEqual(v.learned('pesti'), ['konec', 'uskok']); assert.equal(TRIAL.style, null); v.use('valcha'); v.talk('Jdeme'); v.run(.3); assert.ok(v.foe()); assert.equal(v.game.run.today.coins, coins);
});
test('odejít z lekce jde kdykoli: pěšky i cestou pryč', () => {
  const v = visit('hradby'); v.arm('mec'); v.use('jilek'); v.talk('Ukaž', 'Zaplatit'); v.arm('mec'); v.run(.3); assert.ok(v.foe()); assert.ok(v.game.player.learned('konec')); v.game.player.x = 900; v.run(.2); assert.ok(!v.foe()); assert.ok(v.prop('jilek')); assert.equal(v.game.player.learned('konec'), null); assert.equal(v.said.at(-1), data.odesel);
  v.arm('mec'); v.use('jilek'); v.talk('Jdeme'); v.run(.2); v.go('trh'); assert.equal(TRIAL.style, null); assert.deepEqual(v.learned('mec'), []);
});
test('bez peněz to nejde a cizí zbraň pošle jinam', () => {
  const v = visit('hradby'); v.game.run.today.coins = 5; v.arm('mec'); v.use('jilek'); assert.deepEqual(v.talk('Ukaž', 'Zaplatit').at(-1), 'ucitele.mec.konec'); assert.ok(!v.foe());
  v.arm('dyky'); v.use('jilek'); assert.equal(v.ui.talk.start, 'ucitele.jilek.jina'); assert.ok(v.ui.talk.nodes['ucitele.jilek.jina'].radky[1].text.includes('Šídlo')); assert.ok(v.story.wilds.map.marks['ucitele.sidlo'].known);
});
test('naučené přežije návrat po smrti, učitel si nic nepamatuje', () => {
  const v = visit('plane'); v.game.run.keep.techniky = { pesti: ['konec'] }; v.game.run.keep.ucitele = { potkal: { valcha: true } }; v.game.run.deaths = 1; v.story.applyMods(); assert.deepEqual(v.game.heroMods.skills.pesti, ['konec']); v.use('valcha'); assert.equal(v.ui.talk.start, 'ucitele.valcha.vzpominka');
});
test('cvik se počítá jen na živých soupeřích', () => {
  const v = visit('plane'); v.game.enemies = []; const w = v.story.wilds.worlds.values().next().value; w.enemy({ id: 'x1', kind: 'goblin', x: v.game.player.x + 26 }); v.game.bus.emit('hit', { who: 'hero', target: 'x1', move: 'light1' }); assert.equal(v.game.run.keep.ucitele.cvik.pesti, 1);
});
test('Ladička: bez jiskry pošle do kruhu, s ní prodá kouzla i tóny', () => {
  const v = visit('zvonice'); v.use('ladicka'); assert.equal(v.talk('Podat').at(-1), 'ucitele.ladicka.nic'); v.game.run.keep.magie = 'jiskra'; v.story.applyMods(); const max = v.game.heroMods.magic.max;
  v.use('ladicka'); v.talk('Kořání', 'Zaplatit'); v.run(.2); assert.ok(v.foe()); assert.ok(v.game.run.keep.kouzla.includes('koreny'));
  for (let i = 0; i < 2; i++) { v.input.press('down'); v.run(.05); v.tap('magic'); v.run(1.4); v.input.release('down'); } v.run(1); assert.equal(v.ui.talk.start, 'ucitele.ladicka.umis'); v.talk();
  const more = v.game.heroMods.magic.max; assert.ok(more >= max); v.use('ladicka'); v.talk('Nit', 'Zaplatit'); assert.equal(v.game.heroMods.magic.max, more + 1); v.use('ladicka'); v.talk('Dozvuk', 'Zaplatit'); assert.ok(v.game.heroMods.magic.echo);
  v.use('ladicka'); const open = NODES['ucitele.ladicka'].volby.filter(o => check(o.kdyz, v.ui.talk.vars)).map(o => o.text); assert.equal(open.length, 3, open.join());
});
