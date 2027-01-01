// Jáma, noční obchůzka a sedmý pramen: od prvního slova po následky.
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
import { CITY } from '../game/city/places.js';
import { hlidka, jama, nightCase } from '../game/city/more.js';
import { Easel } from '../game/easel.js';
import { paintFolk } from '../art/scenes/townsfolk.js';
import { drawFoe } from '../art/foes.js';
import { pramen } from '../game/city/more.js';
import data from '../design/mesto-navic.json' with { type: 'json' };
import city from '../design/velke-mesto.json' with { type: 'json' };

const NODES = { ...city.dialogy, ...data.dialogy };
function visit(place, minutes = 700, day = 9) {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input();
  const ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); } };
  const converse = (...picks) => { let id = ui.talk.start; const { vars } = ui.talk; while (id[0] !== '@') { const n = NODES[id]; assert.ok(n, id); assert.ok(n.radky.some(l => check(l.kdyz, vars)), `${id} mlčí`); const all = (n.volby ?? []).filter(o => check(o.kdyz, vars)), o = all.find(q => picks.some(p => q.text.includes(p))) ?? all.at(-1); id = o?.do ?? n.do; if (o) picks = picks.filter(p => !o.text.includes(p)); } ui.screen = 'hud'; story.go(id); return id; };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); game.run.today.day = day;
  const go = (to, m = minutes) => { game.run.today.minutes = m; story.wilds.go(to); run(.4); }; go(place);
  const use = id => { const p = story.wilds.prop(id); assert.ok(p, id); game.use(p); }, beat = id => { const e = game.enemies.find(q => q.id === id); assert.ok(e, id); e.hp = 0; game.enemyDied?.(e, 'hero'); game.bus.emit('enemy.died', { who: id, kind: e.kind, x: e.x, y: e.y }); game.run.today.defeated.push(id); run(2.2); };
  return { game, ui, story, run, go, use, converse, beat, get coins() { return game.run.today.coins; }, set coins(n) { game.run.today.coins = n; } };
}

test('Jáma: ve dne se jen mluví, večer se bije bez zbraně a sázka se vrací dvakrát', () => {
  const v = visit('podbrodi', 700); v.use('spunt'); assert.equal(v.converse('grošů'), '@konec');
  v.go('podbrodi', 1100); v.coins = 30; v.use('spunt'); v.converse('Dvacet'); assert.equal(v.coins, 10); v.run(.2);
  assert.equal(v.game.heroWeapon, null); assert.ok(v.game.enemies.some(e => e.id === 'soudek' && e.zone.closed));
  v.beat('soudek'); assert.equal(v.ui.talk?.start, 'jama.vyhra'); v.converse(); assert.equal(v.coins, 70); assert.ok(v.story.wilds.prop('udice'), 'další stojí'); assert.ok(!v.game.enemies.length);
});

test('Jáma: domluvený pád zaplatí jen tomu, kdo opravdu lehl', () => {
  for (const falls of [true, false]) {
    const v = visit('podbrodi', 1100); v.coins = 5; v.use('spunt'); v.converse('Pět grošů'); v.beat('soudek'); v.converse(); const had = v.coins; v.use('spunt'); v.converse('něco', 'Lehnu si'); v.run(.3);
    const foe = v.game.enemies.find(e => e.id === 'udice'); assert.ok(foe);
    if (falls) { v.game.playerDefeated(foe); v.run(6); assert.equal(v.coins, had + data.ceny.podfuk); assert.equal(v.game.level.id, 'podbrodi'); assert.equal(v.ui.talk?.start, 'jama.lezel'); } else { v.beat('udice'); v.converse(); assert.equal(v.coins, had); }
    if (v.ui.screen === 'talk') v.converse(); assert.ok(!jama.vars({ minutes: 1100, today: v.game.run.today.flags.venek_dnes.jama }).jama_lze, 'dnes už nehraje');
  }
});

test('obchůzka projde tři čtvrti, nit vede a každý případ má svůj konec i výplatu', () => {
  for (const [day, pick, pays] of [[9, 'Jdeš se mnou', 28], [9, 'Kolik máš|Kouřej', 25], [9, 'Zmiz', 16], [10, 'modrou', 26], [11, 'Utíkej', 16], [11, 'Kup zejtra', 16]]) {
    const v = visit('hradby', 1230, day), { who, stop } = nightCase(day); v.coins = 10; v.use('straznice'); v.converse('Půjdu já'); assert.equal(v.story.wilds.map.goal.place, 'hradby');
    data.hlidka.kolo.forEach(([place, x], i) => {
      if (v.story.wilds.here !== place) v.go(place, 1230); v.game.player.x = x; v.run(.4);
      if (i === stop) { assert.equal(v.ui.talk?.start, `hlidka.${who}`); v.converse(...pick.split('|')); if (pick === 'Jdeš se mnou') { v.run(.3); v.beat('lasicka'); v.converse(); } v.run(.3); }
      v.story.barkState = null;
    });
    v.go('hradby', 1300); v.use('straznice'); assert.ok(v.ui.talk.vars.hlidka_zpet); const picks = ['Klid všude', 've sklepě', 'utekla', 'Nikoho', 'housku', 'večeři', 'hraběte']; v.converse(...picks); assert.ok(v.ui.talk.start.startsWith('hlidka.zprava.'), v.ui.talk?.start); v.converse();
    assert.equal(v.coins, 10 + pays, `${who}: ${pick}`); v.use('straznice'); v.converse(...picks, 'Půjdu já'); assert.equal(v.coins, 10 + pays);
  }
  assert.ok(hlidka.vars({ minutes: 700, today: {} }).hlidka_volna === false);
});

test('sedmý pramen: tři konce, každý změní město jinak', () => {
  for (const [pick, kam, coins, ferry] of [['nahoru do kašny', 'nahoru', 145, false], ['Nechat ji dole', 'dolu', 100, true], ['rozbočku', 'oba', 75, true]]) {
    const v = visit('trh'); v.coins = 100; v.use('kasna'); v.converse('suché hlavy'); v.go('podbrodi'); assert.ok(!v.story.wilds.prop('mriz')); v.story.talk('mesto.kapr'); v.converse('sedmej'); assert.ok(v.story.wilds.prop('mriz'));
    v.use('mriz'); v.converse('Pustit', 'Nechat'); assert.equal(v.story.vars().pramen, 2, 'bez klíče nic'); v.go('kovarny'); v.story.talk('mesto.struska'); v.converse('klíč', kam === 'oba' ? 'Ulejte' : 'Stačí');
    v.go('podbrodi'); v.use('mriz'); v.converse(pick); assert.equal(v.ui.talk.start, `pramen.konec.${kam}`); v.converse(); assert.equal(v.coins, coins);
    const q = v.story.vars(); assert.equal(q.pramen_dole, ferry); assert.equal(q.pramen_nahore, kam !== 'dolu');
    v.game.player.hp = 5; v.go(kam === 'dolu' ? 'podbrodi' : 'trh'); v.use(kam === 'dolu' ? 'mriz' : 'kasna'); v.converse('Napít'); v.story.barkState = null; assert.equal(v.game.player.hp, v.game.player.maxHp);
    v.go('podbrodi'); v.story.talk('mesto.kapr'); const { vars } = v.ui.talk; const end = v.converse('Do Dolního Brodu'); assert.equal(end, '@mesto_prevoz', JSON.stringify([kam, v.ui.talk?.start, vars.pramen_dole, vars.grose])); v.run(.4); assert.equal(v.coins, coins - (ferry ? 0 : city.ceny.prevoz)); assert.equal(v.game.level.id, 'mestecko');
  }
});

test('texty: písmo je umí, vejdou se a vedou někam', () => {
  const plain = (t, f) => t.replace(/\{([^{|}]*)\|([^{|}]*)\}/g, f ? '$2' : '$1').replace(/\{\w+\}/g, 'Soudek'), glyphs = (id, t) => { for (const ch of t) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`); };
  for (const [id, n] of Object.entries(data.dialogy)) { for (const { kdo, text } of n.radky) for (const f of [0, 1]) { const t = plain(text, f); glyphs(id, t); assert.ok(wrap(t, TALK.width).length <= 3, `${id}: ${t}`); assert.ok(kdo === 'mysl' || kdo in data.jmena || kdo in city.jmena, kdo); } for (const go of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(go[0] === '@' || NODES[go], `${id} -> ${go}`); }
  for (const s of data.slyset) { assert.ok(s.misto in CITY); for (const r of s.radky) { glyphs(s.id, r.text); assert.ok(r.kdo in city.jmena); } }
});

test('noví soupeři i pramen se nakreslí', () => {
  for (const kind of ['soudek', 'udice', 'mnisek', 'lasicka']) for (const anim of ['idle', 'walk', 'stagger', 'dead']) { const d = drawFoe(kind, { kind, anim, t: .4, progress: .5, phase: null, stride: 3, sway: 0, facing: 1, hp: 1 }); assert.ok(d.buf.d.some(Boolean)); }
  const easel = new Easel(); for (const kind of ['spunt', 'kluk', 'hrabe']) for (const anim of ['idle', 'walk', 'sit']) for (const talking of [false, true]) paintFolk(easel, { kind, anim, talking, x: 100, y: 200, facing: 1, stride: 2, t: 1.3, hero: 90, seed: 1 });
  for (const id of ['trh', 'podbrodi']) for (const kam of ['nahoru', 'dolu', 'oba']) pramen.paint(easel, { id, memo: { stav: 4, kam }, visible: () => true }, 'back');
});
