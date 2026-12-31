// Projde příběh první části bez prohlížeče: jádro je skutečné, rozhraní odpovídá podle návodu.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/prvni-cast.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { check } from '../ui/src/dialogue.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods, xpFor } from '../game/growth.js';

function play({ storage = memoryStorage(), picks = {} } = {}) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input(), said = [], log = [];
  let story, talk = null;
  const ui = { screen: 'menu', show(name, info) { this.screen = name; log.push(name); talk = name === 'talk' ? info : null; } };
  const hooks = { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp: level => log.push(`level ${level}`), end: end => log.push(end) };
  story = new Story({ random: () => .05, game, ui, hooks });
  /** Odehraje celý rozhovor: vybere volbu podle picks, jinak první možnou. */
  const converse = () => {
    let id = talk.start; const { vars } = talk;
    while (id[0] !== '@') {
      said.push(id); const node = data.dialogy[id]; assert.ok(node, `chybí rozhovor ${id}`);
      if (node.efekt) story.warned = true;
      const options = (node.volby ?? []).filter(o => check(o.kdyz, vars));
      const choice = options.find(o => o.text.includes(picks[id])) ?? options[0];
      if (choice) story.chose({ set: choice.nastav });
      id = choice?.do ?? node.do;
    }
    ui.screen = 'hud'; story.go(id);
  };
  const run = (seconds, each) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      each?.();
      let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input);
      story.update(1 / 60);
      if (ui.screen === 'talk') converse();
      if (ui.screen === 'wish') story.wished('jilec');
      if (ui.screen === 'returning' && game.mode === 'play') story.returned();
    }
  };
  const walk = (x, limit = 15) => { run(limit, () => { const d = x - game.player.x; input.release('left'); input.release('right'); if (Math.abs(d) > 6 && ui.screen === 'hud') input.press(d > 0 ? 'right' : 'left'); }); input.release('left'); input.release('right'); };
  const foe = kind => game.enemies.find(e => e.kind === kind);
  const win = kind => { assert.ok(foe(kind), `${kind} se nebije`); const e = foe(kind); e.hp = 0; e.die ? e.die('light') : game.enemyDied(e, 'light'); game.enemies = game.enemies.filter(o => o !== e); run(4); };
  const lose = kind => { const e = foe(kind); assert.ok(e, `${kind} se nebije`); game.player.hp = 0; game.playerDefeated(e); run(9); };
  return { game, story, ui, said, log, picks, storage, run, walk, win, lose, foe };
}
const toRing = p => { p.story.begin('normal'); p.run(5); p.walk(1000, 9); p.run(1); p.walk(430, 5); p.run(.5); };

test('od probuzení k Jírovi: přání, vrata, přeskočený výcvik', () => {
  const p = play({ picks: { 'brana.umis': 'Umím' } });
  toRing(p);
  assert.equal(p.game.run.keep.wish, 'jilec');
  assert.ok(p.said.includes('brana.preskocit') && p.said.includes('jira.pred'));
  assert.ok(p.foe('jira'));
});

test('Jíra jen omráčí, Zvon zabije a smrt vrátí na ráno se vzpomínkou', () => {
  const p = play({ picks: { 'brana.umis': 'Umím', 'cvrcek.nabidka': 'Zmiz' } });
  toRing(p);
  p.lose('jira');
  assert.equal(p.game.run.deaths, 0); assert.ok(p.said.includes('jira.ko'));
  p.walk(430, 5); p.win('jira');
  assert.equal(p.game.run.today.coins, 6);
  p.walk(290, 5); p.walk(560, 5); p.run(1); p.win('vrana'); p.run(10);
  assert.ok(p.foe('zvon'), 'Zvon přišel');
  p.lose('zvon');
  assert.equal(p.game.run.deaths, 1); assert.equal(p.game.level.id, 'ulicka'); assert.equal(p.game.run.today.coins, 0);
  assert.ok(p.said.includes('ulicka.navrat'));
  assert.ok(p.game.store.load().knowledge.includes('zabil_zvon'), 'vzpomínka je uložená');
  Object.assign(p.picks, { 'brana.dura': 'Vzpomínka', 'brana.vzpominka': 'Zvona', 'zvon.pred': 'Vzpomínka' });
  p.walk(1000, 9); p.run(10);
  assert.deepEqual(p.foe('zvon').warning, { extra: .15, attacks: 3 });
  p.win('zvon'); p.run(8);
  assert.equal(p.log.at(-1).fate, 'spojenec');
});

test('dohoda s Cvrčkem: kdo si lehne po třech zásazích, dostane dvacet grošů', () => {
  const p = play({ picks: { 'brana.umis': 'Umím', 'cvrcek.nabidka': 'Dobře' } });
  toRing(p); p.win('jira'); p.walk(290, 5); p.walk(560, 5); p.run(1);
  p.story.flags.trefy = 3;
  p.lose('vrana');
  assert.ok(p.said.includes('vrana.lehl')); assert.equal(p.game.run.today.coins, 26);
  p.run(8); assert.ok(p.foe('zvon'));
});

test('čtvrtá smrt na normální smaže uložení', () => {
  const p = play({ picks: { 'brana.umis': 'Umím' } });
  p.story.begin('normal'); p.run(5);
  for (let i = 0; i < 4; i++) { p.game.playerDied(); p.run(i < 3 ? 6 : 3); }
  assert.equal(p.game.run, null); assert.equal(p.game.store.load(), null);
});

test('uložená hra pokračuje tam, kde skončila', () => {
  const p = play({ picks: { 'brana.umis': 'Umím' } });
  toRing(p); p.win('jira'); p.game.toMenu();
  const q = play({ storage: p.storage });
  q.story.resume(); q.run(1);
  assert.equal(q.story.flags.stage, 'koryto'); assert.equal(q.game.run.today.coins, 6); assert.ok(q.story.inYard);
});

test('poražený ani odhozený soupeř neproletí provazy', () => {
  const p = play({ picks: { 'brana.umis': 'Umím' } });
  toRing(p); const e = p.foe('jira'); e.x = 900; p.run(.1);
  assert.ok(e.x <= 720);
});

test('úrovně nemají strop a body vlastností účinkují', () => {
  assert.ok(xpFor(500) > xpFor(499));
  const run = { today: { level: 3, stats: { sila: 2, telo: 3 } }, keep: {} }, plain = { today: { level: 3 }, keep: {} };
  assert.ok(heroMods(run).damage > heroMods(plain).damage); assert.equal(heroMods(run).maxHp, heroMods(plain).maxHp + 12);
});

test('panáka jde rozhodit a hra běží dál', () => {
  const p = play(); p.story.begin('easy'); p.run(5); p.walk(1000, 9); p.run(1);
  const dummy = p.game.enemies.find(e => e.kind === 'dummy');
  dummy.staggerNow('poise'); p.run(3);
  assert.equal(dummy.state, 'free');
});

test('poražená Vrána už znovu nevyzývá', () => {
  const p = play({ picks: { 'brana.umis': 'Umím', 'cvrcek.nabidka': 'Zmiz' } }); toRing(p); p.win('jira');
  p.run(1); p.game.bus.emit('mluv', { prop: 'vrana' }); p.run(1); assert.ok(p.foe('vrana')); p.game.player.x = p.foe('vrana').x - 30; p.win('vrana');
  assert.equal(p.said.filter(id => id === 'vrana.pred').length, 1); assert.ok(p.said.includes('vrana.vyhra'));
});
