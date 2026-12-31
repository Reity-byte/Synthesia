// Lapkové na mostě: kdy čekají, a co se stane po zaplacení, útěku, výhře a prohře. Jádro je skutečné, rozhraní jen přikyvuje.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/vydelky.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { TALK } from '../ui/src/style.js';
import { ENEMIES } from '../core/data/enemies.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { loot, motive, toll } from '../game/work/ambush.js';

const R = data.lapkove, night = (more = {}, flags = {}) => ({ day: 4, minutes: 1300, coins: 60, ...more, flags });
function bridge({ coins = 60, flags = {}, from = 1140, ...rest } = {}) {
  const game = new Game({ level: alley(), seed: 5 }), input = new Input(); let story;
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); } };
  story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1);
  Object.assign(game.run.today, { coins, minutes: 1300, ...rest }); Object.assign(game.run.today.flags, flags); game.player.x = from;
  const v = { game, input, ui, story, run, get today() { return game.run.today; }, hit(kind) { game.enemies.find(e => e.kind === kind).hurtBy(9999, game.player); },
    meet() { run(1); input.press('right'); for (let i = 0; i < 60 && ui.screen !== 'talk'; i++) run(.1); input.release('right'); return ui.talk?.start; } };
  return v;
}

test('čekají jen v noci a jen na toho, kdo za to stojí', () => {
  assert.equal(motive(night()), 'penize'); assert.equal(motive(night({ minutes: 900 })), null); assert.equal(motive(night({ coins: 10 })), null);
  assert.equal(motive(night({ coins: 0 }, { pochuzka: 'okradl', balicek_den: 3 })), 'dum'); assert.equal(motive(night({ coins: 0 }, { pochuzka: 'okradl', balicek_den: 4 })), null);
  assert.equal(motive(night({ coins: 0 }, { dluh_domu: { castka: 15, splatno: 2 } })), 'dluh'); assert.equal(motive(night({}, { lapka_klid: 4 })), null); assert.equal(motive(night({}, { lapka_znamy: true })), null);
  for (const why of ['penize', 'dum', 'dluh']) for (const coins of [0, 1, 7, 60]) { const t = night({ coins }, { dluh_domu: { castka: 15, splatno: 2 } }); assert.ok(loot(t, why) >= 0 && loot(t, why) <= coins); assert.ok(toll(t, why) > 0); }
});
test('bijí se údery lidí z Ohrady, jen vydrží víc', () => {
  for (const [a, b] of [['klin', 'jira'], ['sojka', 'vrana']]) { for (const k of ['walk', 'run', 'attacks', 'defeat']) assert.deepEqual(ENEMIES[a][k], ENEMIES[b][k]); assert.ok(ENEMIES[a].hp > ENEMIES[b].hp && ENEMIES[a].poise > ENEMIES[b].poise); }
});
test('zaplatit: stojí to mýto a tu noc je klid', () => {
  const v = bridge(); assert.equal(v.meet(), 'lapka.penize'); const cost = toll(v.today, 'penize');
  v.story.go('@lapka_plat'); v.run(6); assert.equal(v.today.coins, 60 - cost); assert.ok(!v.game.locked);
  assert.ok(!v.game.props.some(p => p.id === 'klin' || p.id === 'sojka')); v.game.player.x = 1140; v.run(2); assert.equal(v.story.ambush.state, null);
});
test('mýto a okradení Domu se dají potkat i z druhé strany', () => {
  const v = bridge({ from: 1800, flags: { dum_nepritel: true } }); v.run(1); v.input.press('left'); for (let i = 0; i < 60 && v.ui.screen !== 'talk'; i++) v.run(.1);
  assert.equal(v.ui.talk?.start, 'lapka.dum');
});
test('utéct jde po svých', () => {
  const v = bridge(); v.meet(); v.story.go('@lapka_pisek'); v.input.press('left'); v.run(8); v.input.release('left');
  assert.equal(v.story.ambush.state, null); assert.equal(v.today.coins, 60); assert.equal(v.game.enemies.length, 0); assert.ok(!v.game.locked);
});
test('výhra: proti penězům jeden, proti Domu oba', () => {
  const v = bridge(); v.meet(); v.story.go('@lapka_boj'); v.run(.5); v.hit('klin'); v.run(3); assert.equal(v.ui.talk?.start, 'lapka.vyhra');
  v.story.go('@lapka_mesec'); v.run(7); assert.ok(v.today.coins > 60); assert.ok(!v.game.locked && v.story.ambush.state === null);
  const w = bridge({ coins: 0, flags: { dum_nepritel: true } }); w.meet(); w.story.go('@lapka_boj'); w.run(.5); w.hit('klin'); w.run(2.5); assert.notEqual(w.ui.screen, 'talk');
  w.hit('sojka'); w.run(3); assert.equal(w.ui.talk?.start, 'lapka.vyhra'); w.story.go('@lapka_pustit'); w.run(7); assert.ok(!w.today.flags.dum_nepritel && !w.game.locked);
});
test('prohra bere peníze, ne život, a hrdina se probere ve městě', () => {
  const v = bridge(); v.meet(); v.story.go('@lapka_boj'); v.game.player.hp = 1; for (let i = 0; i < 80 && v.game.mode === 'play'; i++) v.run(.5);
  assert.equal(v.game.mode, 'knockedOut'); v.run(4);
  assert.equal(v.game.level.id, 'mestecko'); assert.equal(v.ui.talk?.start, 'lapka.prohra'); assert.equal(v.today.coins, 30); assert.equal(v.game.run.deaths, 0);
  v.story.go('@ke_stanku'); v.run(2); assert.ok(!v.game.locked && v.game.player.hp > 50 && v.story.ambush.state === null);
});
test('po návratu smrtí o nich hrdina ví a Sojka uteče', () => {
  const v = bridge(); v.meet(); assert.ok(!v.ui.talk.vars.lapky_znam); v.story.go('@lapka_plat'); v.run(6);
  v.game.run.deaths = 1; Object.assign(v.today, { coins: 60 }); delete v.today.flags.lapka_klid; v.game.player.x = 1140; v.run(1);
  v.meet(); assert.ok(v.ui.talk.vars.lapky_znam); v.story.go('@lapka_znam'); v.run(1); assert.ok(v.game.enemies.some(e => e.kind === 'klin')); v.hit('klin'); v.run(4); assert.equal(v.ui.talk?.start, 'lapka.vyhra_sam');
});
test('texty lapků: odkazy vedou někam, jména sedí a volba je vždycky', () => {
  for (const [id, n] of Object.entries(data.dialogy).filter(([k]) => /^(lapka|pytlik)\./.test(k))) {
    for (const r of n.radky) { assert.ok(data.jmena[r.kdo] || r.kdo === 'mysl', `${id}: ${r.kdo}`); assert.ok(wrap(r.text, TALK.width).length <= 3, id); }
    for (const to of [n.do, ...(n.volby ?? []).map(o => o.do)].filter(Boolean)) assert.ok(to[0] === '@' || data.dialogy[to], `${id} -> ${to}`);
    if (n.volby) assert.ok(n.volby.some(o => check(o.kdyz, {})), id);
  }
  assert.ok(R.od >= 1260);
});
test('zbytek dluhu se skloňuje', () => {
  for (const castka of [1, 2, 4, 5]) {
    const v = bridge({ coins: 0, flags: { dluh_domu: { castka, splatno: 1 } }, day: 2 }), owed = toll(v.today, 'dluh'); assert.equal(v.meet(), 'lapka.dluh');
    const said = v.ui.talk.nodes['lapka.dluh'].radky[1].text; assert.ok(said.startsWith(`${owed} ${owed === 1 ? 'groš' : owed < 5 ? 'groše' : 'grošů'}. `), `${castka}: ${said}`);
  }
});
