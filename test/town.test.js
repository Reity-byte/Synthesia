// Městečko: noc, cesty, smrt, řeči a střechy. Jádro je skutečné, rozhraní jen přikyvuje.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/prvni-cast.json' with { type: 'json' };
import krcma from '../design/krcma.json' with { type: 'json' };
import { Tavern } from '../game/tavern.js';
import mesto from '../design/mestecko.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { textPixels } from '../ui/src/font.js';
import { TALK } from '../ui/src/style.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { TOWN_LEDGES } from '../art/scenes/town.js';

const NODES = { ...data.dialogy, ...mesto.dialogy };
function visit(storage = memoryStorage()) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input();
  let story;
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const hooks = { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} };
  story = new Story({ random: () => .05, game, ui, hooks });
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal');
  Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' });
  game.run.keep.wish = 'jilec'; game.run.today.coins = 16;
  return { game, input, ui, story, run, storage };
}

test('po první části se jde spát a ráno je hrdina ve městě', () => {
  const v = visit(), { day } = v.game.run.today;
  v.story.nextMorning('ohrada'); v.run(1);
  assert.equal(v.game.level.id, 'mestecko'); assert.equal(v.game.run.today.day, day + 1);
  assert.ok(!v.game.locked && v.game.run.today.minutes < 425);
});

test('do Ohrady a zpět; pokračování uložené hry začne ve městě', () => {
  const v = visit(); v.story.nextMorning('ohrada'); v.run(1);
  v.game.bus.emit('cesta', { prop: 'ohrada' }); v.run(.5); assert.ok(v.story.inYard && !v.game.locked);
  v.game.bus.emit('cesta', { prop: 'mesto' }); v.run(.5); assert.ok(v.story.inTown && !v.game.locked);
  const again = visit(v.storage); again.game.loadLevel(alley());
  const w = new Story({ random: () => .05, game: again.game, ui: again.ui, hooks: again.story.hooks });
  v.game.store.save(v.game.run); w.resume(); assert.equal(again.game.level.id, 'mestecko');
});

test('nocleh stojí groše a smrt vrátí na to samé ráno', () => {
  const v = visit(); v.story.nextMorning('ohrada'); v.run(1);
  v.story.go('@spat_nocleh'); v.run(1);
  const { day, coins } = v.game.run.today, x = v.game.player.x;
  assert.equal(coins, 16 - mesto.nocleh); assert.ok(x > 300);
  v.game.run.today.coins = 99; v.game.player.x = 1500; v.game.run.today.minutes = 900;
  v.game.player.hp = 0; v.game.playerDied(); v.run(12);
  assert.equal(v.game.level.id, 'mestecko'); assert.equal(v.game.mode, 'play'); assert.ok(!v.game.locked);
  assert.equal(v.game.run.today.day, day); assert.equal(v.game.run.today.coins, coins); assert.equal(v.game.run.deaths, 1);
  assert.ok(Math.abs(v.game.player.x - x) < 5);
  v.story.go('@spat_nocleh'); v.game.run.today.coins = 0; const now = v.game.run.today.day; v.story.go('@spat_nocleh'); assert.equal(v.game.run.today.day, now);
});

test('každá řeč ve městě vede na konec, který hra zná', () => {
  for (const [id, node] of Object.entries(mesto.dialogy)) for (const go of [node.do, ...(node.volby ?? []).map(o => o.do)].filter(Boolean))
    assert.ok(go[0] === '@' || NODES[go], `${id} vede na ${go}`);
  const v = visit(); v.story.nextMorning('ohrada'); v.run(1);
  for (const minutes of [430, 700, 1000, 1200]) {
    v.game.run.today.minutes = minutes; v.run(.2);
    for (const who of ['matlova', 'repka', 'mechova', 'sudy', 'klika', 'kubat', 'tuhyk', 'ondrej', 'trziste', 'krcma']) for (let i = 0; i < 3; i++) {
      const start = v.story.life.talkOf(who), vars = v.story.vars();
      assert.ok(NODES[start], `${who}: ${start}`);
      let at = start, n = 0;
      while (at && at[0] !== '@') { assert.ok(n++ < 30, `${start} se točí dokola`); const node = NODES[at], open = (node.volby ?? []).filter(o => check(o.kdyz, vars)); if (node.volby) assert.ok(open.length, `${at} nemá možnost`); at = (open.at(-1) ?? node).do; }
    }
  }
});

test('na každou lávku, trám i plachtu se dá doskočit', () => {
  const v = visit(); v.story.nextMorning('ohrada'); v.run(1);
  const { game, input } = v, p = game.player, ledges = game.level.ledges ?? TOWN_LEDGES, reached = new Set(), queue = [{ x0: 40, x1: 2280, y: 224 }];
  const land = (x, y, dir, delay) => {
    Object.assign(p, { x, y, vx: 0, vy: 0, onGround: true }); game.enemies = [];
    const go = dir < 0 ? 'left' : 'right';
    input.release('left'); input.release('right'); input.release('jump'); game.step(input);
    if (dir && !delay) input.press(go);
    input.press('jump');
    for (let i = 0; i < 420; i++) {
      if (dir && delay && i === delay) input.press(go);
      game.step(input);
      if (p.bounced) reached.has(p.bounced.id) || (reached.add(p.bounced.id));
      if (i > 5 && p.onGround) break;
    }
    input.release('jump'); input.release('left'); input.release('right');
    return ledges.find(l => !l.bounce && Math.abs(l.y - p.y) < 1 && p.x > l.x0 - 8 && p.x < l.x1 + 8);
  };
  while (queue.length) {
    const from = queue.shift(), spots = [];
    if (from.y === 224) for (const l of ledges) for (const d of [-50, -25, 0, 25, 50]) { if (l.y > 110) spots.push(l.x0 + d, l.x1 + d, (l.x0 + l.x1) / 2 + d); }
    else for (let x = from.x0 + 2; x <= from.x1 - 2; x += 14) spots.push(x);
    for (const x of spots) for (const [dir, delay] of [[0, 0], [1, 0], [-1, 0], [1, 25], [-1, 25]]) {
      const hit = land(x, from.y, dir, delay);
      if (hit && !reached.has(hit.id)) { reached.add(hit.id); queue.push(hit); }
    }
  }
  assert.deepEqual(TOWN_LEDGES.filter(l => !reached.has(l.id)).map(l => l.id), []);
});

test('krčma: volby si pamatuje den i město, ceny nejdou pod nulu', () => {
  const v = visit(); v.story.nextMorning('ohrada'); v.run(1);
  const { run } = v.game; run.knowledge.push('jira_porazen', 'vrana_vyresena'); assert.ok(!Tavern.open(run)); run.today.minutes = 1100; assert.ok(Tavern.open(run));
  const t = new Tavern({ game: v.game, ui: v.ui, story: v.story, done() {} });
  for (const kdo of ['zejdlik', 'brblal', 'stary', 'jira', 'vrana', 'kapuce']) assert.ok(t.person(kdo), kdo);
  run.today.coins = 8; t.go('@runda'); assert.equal(run.today.coins, 2); assert.equal(v.story.vars().runda, true);
  t.choice({ set: 'povest=smich' }); assert.equal(v.story.vars().povest, 'smich');
  t.go('@kase'); assert.equal(run.today.coins, 0); assert.equal(run.today.flags.stary, 'najed');
  assert.ok(mesto.slyset.some(s => check(s.kdyz, { ...v.story.vars(), cas: 'den' }) && s.id === 'povest-smich'));
  assert.deepEqual(guestsWithoutWords(t), []);
});
const guestsWithoutWords = t => t.people.filter(g => g.talk && !krcma.dialogy[`mesto.krcma.${g.talk}`]).map(g => g.id);

test('texty města a krčmy: písmo je umí, vejdou se a vedou někam', () => {
  for (const d of [mesto, krcma]) for (const [id, n] of Object.entries(d.dialogy)) {
    for (const { text } of n.radky) for (const form of [0, 1]) {
      const plain = text.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, m, f) => form ? f : m).replace('{prezdivka}', 'Zlomenej zvon').replace(/\{\w+\}/g, '12');
      for (const ch of plain) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${id}: ${ch}`);
      assert.ok(wrap(plain, TALK.width).length <= 3, `${id}: ${plain}`);
    }
    for (const go of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(go[0] === '@' || d.dialogy[go], `${id} vede na ${go}`);
  }
});

test('balíček se předává v krčmě a zaplatí se jednou', () => {
  for (const [balicek, id, coins, end] of [['predal', '@predano', 12, 'hotovo'], ['okradl', '@okradeno', 15, 'okradl'], ['hromek', '@konec', 0, 'hromek']]) {
    const v = visit(); v.story.nextMorning('ohrada'); v.run(1); const { today } = v.game.run; today.minutes = 700; today.coins = 0; Object.assign(today.flags, { balicek: 'nese', pochuzka: 'nese' });
    const t = new Tavern({ game: v.game, ui: v.ui, story: v.story, done() {} }); assert.equal(t.person('kapuce').name, 'Muž v koutě');
    t.talk('kapuce'); assert.equal(v.ui.talk.start, 'kout.prichod'); assert.ok(v.ui.talk.at.kout);
    t.choice({ set: `balicek=${balicek}` }); t.go(id); t.go('@konec'); assert.equal(today.coins, coins); assert.equal(today.flags.pochuzka, end); assert.equal(today.flags.balicek_den, today.day);
  }
});
