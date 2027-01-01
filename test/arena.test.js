// Kolbiště: soupeři se učí, zbroj se láme, zápas vyplácí, zápisky blednou. Jádro i příběh jsou skutečné, rozhraní je náhradní.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { Study, HABITS, KNOWS, SEES, fadeBook } from '../core/src/study.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MOVES } from '../core/data/moves.js';
import { UNBLOCKABLE } from '../art/motion.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';
import { measure, textPixels } from '../ui/src/font.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { LADDER, dress, outfit, prizeOf, turnOf } from '../game/arena/rules.js';
import { bagOf } from '../game/items/bag.js';
import data from '../design/arena.json' with { type: 'json' };

function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), said = [];
  const ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (story.barkState && said.at(-1) !== story.barkState.text) said.push(story.barkState.text); } };
  const converse = (...picks) => { let id = ui.talk.start; const { vars } = ui.talk; while (id[0] !== '@') { const n = data.dialogy[id], open = (n.volby ?? []).filter(o => check(o.kdyz, vars)), o = open.find(q => picks.some(p => q.text.includes(p) || q.do === p)) ?? open.at(-1); id = o?.do ?? n.do; if (o) picks = picks.filter(p => !o.text.includes(p)); } ui.screen = 'hud'; story.go(id); return id; };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); story.wilds.go('hradby'); run(.5);
  const flags = () => game.run.today.flags, box = (root, name) => () => (root()[`venek_${name}`] ??= {}).arena ??= {};
  return { game, input, ui, story, run, converse, said, flags, wilds: story.wilds, go: id => { story.go(id); }, memo: box(flags, 'memo'), today: box(flags, 'dnes'), keep: box(() => game.run.keep, 'keep') };
}
const inside = () => { const v = visit(); v.story.wilds.go('kolbiste'); v.run(.5); return v; };

test('hrdina, co opakuje jedno, se stane čitelným; kdo střídá, ne', () => {
  const v = visit(), learn = list => { const s = new Study(v.game, {}); for (let i = 0; i < 40; i++) s.note(list[i % list.length]); s.stop(); return s; };
  assert.equal(learn(['mackani']).level('mackani'), 2);
  const mix = learn(['mackani', 'tezke', 'vzduch', 'kouzla']); for (const h in HABITS) assert.ok(mix.level(h) < 2, h);
  const book = { zna: { kryt: .8 }, stupen: { kryt: 2 } }; fadeBook(book, .75); assert.equal(book.stupen.kryt, 1); assert.ok(SEES < KNOWS);
});

test('útoky kolbiště: oranžový nápřah právě u těch, co nejdou krýt, a každý bojovník má jiné', () => {
  const seen = new Set();
  for (const kind of LADDER) for (const a of ENEMIES[kind].attacks) {
    const m = MOVES[a.move]; assert.ok(m, a.move); assert.ok(!seen.has(a.move), a.move); seen.add(a.move);
    assert.equal(UNBLOCKABLE.has(a.move), Boolean(m.unblockable), a.move);
  }
});

test('výstroj drží krok se zbraní, ale nikdy nesní celou výhodu', () => {
  const at = poskozeni => outfit({ mods: { damage: 1, maxHp: 100, guardCut: .5 }, weapon: { poskozeni } }).tough;
  assert.ok(at(2) > at(1.2)); assert.ok(at(2) / at(1.2) < 2 / 1.2);
  assert.deepEqual(turnOf(5), { kind: LADDER[1], kolo: 1 }); assert.ok(prizeOf('verej', 1) > prizeOf('verej'));
});

test('texty: každý znak má písmo, vejde se a každá volba někam vede', () => {
  const ends = ['@arena_vstup', '@arena_kniha', '@arena_dalsi', '@arena_kdo', '@arena_kanka', '@arena_boj', '@arena_vyhra', '@konec'];
  for (const [id, n] of Object.entries(data.dialogy)) {
    for (const { kdo, text: t } of n.radky) for (const plain of [t.replace(/\{([^|}]*)\|([^}]*)\}/g, '$1'), t.replace(/\{([^|}]*)\|([^}]*)\}/g, '$2')]) {
      assert.ok(data.jmena[kdo] || kdo === 'hrdina', `${id}: ${kdo}`);
      for (const ch of plain) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`);
      assert.ok(wrap(plain, TALK.width).length <= 3, `${id}: ${plain}`);
    }
    for (const o of n.volby ?? [n]) { assert.ok(data.dialogy[o.do] || ends.includes(o.do), `${id} -> ${o.do}`); if (o !== n) assert.ok(measure(o.text) < 300, o.text); }
  }
  for (const h in HABITS) { assert.ok(data.dialogy[`arena.zvyk.${h}`], h); assert.equal(data.zapsal[h].length, 2); }
  for (const k of LADDER) for (const s of ['pred', 'znovu', 'vyhra', 'ko']) assert.ok(data.dialogy[`arena.${k}.${s}`], `${k}.${s}`);
});

const use = (v, id) => v.game.bus.emit('venek', { prop: id });
const prop = (v, id) => v.game.props.find(p => p.id === id);
const foe = v => v.game.enemies.find(e => LADDER.includes(e.kind) && !e.dead);
const ready = () => { const v = inside(); v.game.player.x = 190; v.run(.3); assert.equal(v.ui.talk.start, 'arena.kanka.poprve'); v.converse(); v.run(.3); return v; };
const challenge = v => { const { kind } = turnOf(v.memo().vyhry ?? 0); use(v, kind); assert.equal(v.converse('@arena_boj'), '@arena_boj'); v.run(.2); return foe(v); };
const beat = v => { const e = challenge(v), { kind } = e; e.hp = 0; e.setState('dead'); v.game.enemyDied(e, 'hero'); v.run(2.4); assert.equal(v.ui.talk.start, `arena.${kind}.vyhra`); v.converse(); v.run(.3); return kind; };

test('vrata na Hradbách pustí dovnitř a ven', () => {
  const v = visit(); assert.equal(prop(v, 'arena').use.text, 'Do Kolbiště'); use(v, 'arena'); v.run(.5); assert.equal(v.game.level.place, 'kolbiste');
  v.game.bus.emit('stezka', { prop: 'cesta-ven' }); v.run(.5); assert.equal(v.game.level.place, 'hradby');
});
test('výhra vyplatí, posune žebříček, a po dvou je na dnešek dost', () => {
  const v = ready(), before = v.game.run.today.coins, at = v.game.run.today.minutes; assert.equal(prop(v, 'verej').use.text, 'Vyzvat');
  assert.equal(beat(v), 'verej'); assert.equal(v.game.run.today.coins - before, prizeOf('verej')); assert.ok(v.game.run.today.minutes >= at + data.zapas_minut);
  assert.equal(v.game.study, null); assert.ok(prop(v, 'verej').beaten); assert.equal(beat(v), 'cvik');
  for (const k of LADDER) assert.ok(!prop(v, k) || prop(v, k).beaten, k); use(v, 'kanka'); assert.equal(v.ui.talk.start, 'arena.kanka.dost');
});
test('čtyři výhry: titul a hvězdná ruda jen jednou', () => {
  const v = ready(); for (let i = 0; i < 4; i++) { v.game.run.today.minutes = 600; v.memo(); (v.today()).vyhry = 0; v.today().porazeni = []; v.wilds.go('kolbiste'); v.run(.3); beat(v); if (i < 3) assert.ok(!v.keep().mistr); }
  assert.ok(v.keep().mistr); assert.equal(v.ui.talk.start, 'arena.mistr'); assert.deepEqual(bagOf(v.game.run).suroviny.ruda_hvezdna, [0, 0, 1]); assert.equal(v.flags().reci_mesto.id, 'kolbiste');
  assert.equal(turnOf(v.memo().vyhry).kolo, 1);
});
test('v ringu se zapisuje, zápisky přežijí odchod a písař je za peníze rozlije', () => {
  const v = ready(), e = challenge(v); assert.ok(v.game.study); assert.equal(e.zone.left, 240);
  for (let i = 0; i < 40; i++) v.game.study.note('mackani'); v.run(.5); assert.equal(v.memo().kniha.stupen.mackani, 2); assert.ok(v.said.some(t => data.zapsal.mackani.includes(t)), v.said.join('|'));
  v.wilds.go('kolbiste'); v.run(.4); assert.equal(v.game.study, null); assert.ok(!foe(v)); assert.equal(v.memo().kniha.stupen.mackani, 2);
  v.game.run.today.coins = data.kanka + 1; assert.equal(v.go('@arena_kanka'), undefined); assert.equal(v.game.run.today.coins, 1); assert.ok(!v.memo().kniha.stupen.mackani); assert.equal(v.ui.talk.start, 'arena.kanka.rozlito');
  v.converse(); v.run(.2); v.go('@arena_kanka'); assert.equal(v.game.run.today.coins, 1);
});
test('přes noc zápisky blednou, smrt je vrátí na ráno', () => {
  const v = ready(); Object.assign(v.memo(), { kniha: { zna: { kryt: .8 }, stupen: { kryt: 2 } }, den: v.game.run.today.day }); v.story.nextMorning('ohrada'); v.run(1);
  v.wilds.go('kolbiste'); v.run(.4); assert.ok(Math.abs(v.memo().kniha.zna.kryt - .6) < 1e-9);
  challenge(v); for (let i = 0; i < 40; i++) v.game.study.note('uskok'); assert.equal(v.memo().kniha.stupen.uskok, 2);
  v.game.playerDied(); v.run(12); assert.ok(!v.memo().kniha?.stupen.uskok); assert.equal(v.game.study, null);
});
test('knokaut stojí jen hodinu: hrdina se probere u písaře a kniha si pamatuje', () => {
  const v = ready(); const e = challenge(v); for (let i = 0; i < 40; i++) v.game.study.note('kryt'); v.game.player.x = e.x - 50; v.game.player.hp = 1; e.think = 0;
  for (let i = 0; i < 120 && v.game.mode === 'play'; i++) { v.game.player.hp = Math.min(1, v.game.player.hp); v.run(.25); }
  assert.equal(v.game.mode, 'knockedOut'); v.run(5); assert.equal(v.ui.talk.start, 'arena.verej.ko'); assert.equal(v.game.level.place, 'kolbiste'); assert.equal(v.memo().kniha.stupen.kryt, 2); assert.equal(v.game.run.deaths, 0);
  v.converse(); v.run(.3); use(v, 'verej'); assert.equal(v.ui.talk.start, 'arena.verej.znovu');
});
test('zbroj se odlamuje po kusech a bojovník bez ní pokračuje', () => {
  const v = ready(), e = challenge(v), left = []; v.game.bus.on('plate.break', q => left.push(q.left)); assert.equal(e.pieces, 3);
  for (let i = 0; i < 30; i++) e.wear(e.plateMax / 9);
  assert.deepEqual(left, [2, 1, 0]); assert.equal(e.wear(10), 1); assert.ok(!e.dead); assert.ok(v.said.length);
});
