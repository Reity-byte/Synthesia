// Vlastní dům: koupě, klíče na zdi, cesta do cechu a podniků, znamení zpátky a noc ve své posteli. Jádro i příběh jsou skutečné.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/dum.json' with { type: 'json' };
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { questsOf } from '../game/quests.js';
import { CITY } from '../game/city/places.js';
import { Hall } from '../game/guild/hall.js';
import { found, guildOf } from '../game/guild/rules.js';
import { Home } from '../game/home/room.js';
import { KEYS, heldKeys } from '../game/home/keys.js';
import { buySite, openWith, owned, sellSite } from '../game/trades/land.js';
import { ROOM } from '../art/dum.js';
import { TALK } from '../ui/src/style.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { measure, textPixels } from '../ui/src/font.js';

const DOOR = CITY.zvonice.spots.find(s => s.id === 'dum').x;
function visit(coins = 900, storage = memoryStorage()) {
  const game = new Game({ level: alley(), storage, seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {} } });
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.activity?.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  const v = { game, ui, story, run, storage, today: () => game.run.today, use: id => { game.use(game.props.find(p => p.id === id)); run(.1); }, has: id => game.props.some(p => p.id === id), end: id => { ui.screen = 'hud'; story.activity?.talkEnd && story.activity instanceof Home ? story.activity.talkEnd(id) : story.go(id); run(.1); } };
  return Object.assign(v, { begin() { story.begin('normal'); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); game.run.today.coins = coins; story.wilds.go('zvonice', DOOR); run(.5); return v; } });
}
const atHome = coins => { const v = visit(coins).begin(); v.end('@dum_koupit'); v.end('@dum_vejit'); return v; };
/** Sundá klíč a počká, až dveře hrdinu pustí. */
const take = (v, id) => { const room = v.story.activity, k = room.keys.find(q => q.id === id); room.hero.x = k.at; room.spot.use(); v.run(4); };

test('dům se koupí jednou, za svou cenu, a bez peněz vůbec', () => {
  const poor = visit(data.cena - 1).begin(); assert.ok(poor.has('slavka')); poor.use('dum'); assert.equal(poor.ui.talk.start, 'dum.slavka'); poor.end('@dum_koupit'); assert.equal(poor.today().coins, data.cena - 1); assert.ok(poor.has('slavka'));
  const v = visit(500).begin(); v.end('@dum_koupit'); assert.equal(v.today().coins, 500 - data.cena); assert.equal(v.ui.talk.start, 'dum.slavka.koupeno'); assert.ok(!v.has('slavka')); v.end('@dum_koupit'); assert.equal(v.today().coins, 500 - data.cena);
  v.end('@dum_vejit'); assert.ok(v.story.activity instanceof Home); v.story.activity.leave(); v.run(.2); assert.equal(v.story.activity, null); v.use('dum'); assert.ok(v.story.activity instanceof Home);
  assert.ok(data.dialogy['dum.slavka'].volby.some(o => o.text.includes(String(data.cena)) && o.kdyz === `grose>=${data.cena}`));
});
test('na zdi visí právě to, co hrdina vlastní, a prázdný háček nikam nevede', () => {
  const v = atHome(); assert.deepEqual(heldKeys(v.game.run), []); const x = v.game.level.id; take(v, 'cech'); assert.equal(v.game.level.id, x); assert.ok(v.story.activity instanceof Home); assert.ok(v.story.activity.ready);
  found(v.game.run, 'Bez pána'); buySite(v.game.run, 'dilna'); assert.deepEqual(heldKeys(v.game.run).map(k => k.id), ['cech', 'dilna']); sellSite(v.game.run, 'dilna'); assert.deepEqual(heldKeys(v.game.run).map(k => k.id), ['cech']);
  assert.equal(KEYS.length, ROOM.hooks.length); for (const k of KEYS) { assert.ok(CITY[k.place], k.id); assert.ok(data.hacky[k.id]); assert.ok(data.hlasky.prazdny[k.id]); }
});
test('klíč od cechu vede rovnou do domu cechu a znamení u dveří zase domů', () => {
  const v = atHome(); found(v.game.run, 'Bez pána'); v.story.activity.leave(); v.run(.2); v.use('dum'); const before = v.today().minutes; take(v, 'cech');
  assert.equal(v.game.level.id, 'trh'); assert.ok(v.story.activity instanceof Hall); assert.ok(v.today().minutes - before >= data.minut && v.today().minutes - before < 20);
  v.story.activity.leave(); v.run(.3); assert.equal(v.story.activity, null); assert.ok(v.story.playing); assert.ok(v.has('domu-cech')); assert.ok(!v.has('domu-stanek'));
  v.use('domu-cech'); assert.equal(v.game.level.id, 'zvonice'); assert.ok(v.story.activity instanceof Home); v.story.activity.leave(); v.run(.3); assert.ok(Math.abs(v.game.player.x - DOOR) < 4); assert.ok(v.story.playing);
});
test('ke každému podniku se dojde ke dveřím a dá se odtud domů', () => {
  for (const id of ['stanek', 'dilna', 'sklad']) {
    const v = visit(2000).begin(); v.end('@dum_koupit'); buySite(v.game.run, id); openWith(v.game.run, id, 'x'); v.end('@dum_vejit'); take(v, id); const k = KEYS.find(q => q.id === id);
    assert.equal(v.game.level.id, k.place); assert.ok(Math.abs(v.game.player.x - k.x) < 4); assert.equal(v.story.activity, null); assert.ok(v.story.playing); assert.ok(v.has(`domu-${id}`));
    delete owned(v.game.run)[id]; v.run(.1); assert.ok(!v.has(`domu-${id}`), 'prodaná věc cestu zavře');
  }
});
test('noc doma: ráno v pokoji, po smrti před domem a dům zůstane', () => {
  const v = atHome(), { day } = v.today(), { coins } = v.today(); v.story.activity.hero.x = ROOM.bed; v.story.activity.spot.use(); assert.equal(v.ui.talk.start, 'dum.postel'); v.end('@dum_spat'); v.run(.5);
  assert.equal(v.today().day, day + 1); assert.equal(v.today().coins, coins); assert.equal(v.game.level.id, 'zvonice'); assert.ok(v.story.activity instanceof Home); v.story.activity.leave(); v.run(.3); assert.ok(v.story.playing); assert.equal(v.story.vars().hostinec_znam, false);
  v.story.wilds.go('trh'); v.run(.5); v.game.player.hp = 0; v.game.playerDied(); v.run(12); assert.equal(v.game.level.id, 'zvonice'); assert.equal(v.story.activity, null); assert.ok(v.story.playing); assert.equal(v.story.vars().dum_ma, true);
});
test('smrt v den koupě koupi vrátí i s penězi', () => { const v = visit().begin(); v.story.nextMorning('ohrada'); v.run(1); v.today().coins = 900; v.story.wilds.go('zvonice', DOOR); v.run(.3); v.end('@dum_koupit'); v.end('@nic'); v.game.player.hp = 0; v.game.playerDied(); v.run(12); assert.equal(v.story.vars().dum_ma, false); });
test('magická mapa dům nabídne, až na něj hrdina má, a po koupi už ne', () => {
  const v = visit(data.cena).begin(), ids = () => questsOf(v.story).map(q => q.id); assert.ok(ids().includes('dum.koupit')); v.today().coins--; assert.ok(!ids().includes('dum.koupit')); v.today().coins++; v.end('@dum_koupit'); v.today().coins = 999; assert.ok(!ids().includes('dum.koupit')); assert.ok(guildOf(v.game.run) === null);
});
test('texty se vejdou, mají všechna písmena a rozhovory nekončí ve slepé uličce', () => {
  const all = []; for (const [id, n] of Object.entries(data.dialogy)) { for (const g of [n.do, ...(n.volby ?? []).map(q => q.do)].filter(Boolean)) assert.ok(g.startsWith('@dum_') || data.dialogy[g], g); for (const r of n.radky) { all.push(r.text); assert.ok(wrap(r.text, TALK.width).length <= 3, r.text); } if (n.volby) assert.ok(n.volby.some(o => check(o.kdyz, { grose: 0 })), id); (n.volby ?? []).forEach(o => all.push(o.text)); }
  const deep = q => typeof q === 'string' ? all.push(q) : Object.values(q).forEach(deep); [data.hlasky, data.napisy, data.hacky, data.stav, data.ukol].forEach(deep); assert.ok(measure(data.ukol[0]) <= 172);
  for (const t of all) for (const ch of t.replace(/\{\w+\}/g, '')) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${t}: ${ch}`);
});

test('Esc v domě nikoho nevyhodí: nezabere ho pokoj, takže otevře nabídku, a ven vedou dveře', () => {
  const v = atHome(), room = v.story.activity; assert.ok(!room.back?.()); v.run(.5); assert.equal(v.story.activity, room);
  room.hero.x = ROOM.exit; assert.ok(room.spot); room.spot.use(); v.run(.3); assert.equal(v.story.activity, null);
});
