import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { MOVES } from '../core/data/moves.js';
import { memoryStorage } from '../core/src/save.js';
import { yard } from '../game/levels.js';
import { heroMods, whoState } from '../game/growth.js';
import { known } from '../game/bonuses.js';
import { bindGear, wearGear } from '../game/items/index.js';
import { wearGifts } from '../game/gifts/deeds.js';
import { ASKING } from '../game/gifts/waking.js';
import { GIFTS, MAX, chanceOf, giftById, giftsOf, grant, growthOf, nextWaking, rollGift, stateOf, waken } from '../game/gifts/index.js';
import { balance } from '../ui/src/dialogue.js';
import { measure } from '../ui/src/font.js';
import { inForm } from '../art/look.js';

const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} není ${b}`);
/** Hrdina s danými dary v Ohradě. foes = kdo tam stojí. */
function hero(gifts, foes = [], x = 20) {
  const base = yard({}), game = new Game({ level: { ...base, zones: [], entities: [{ type: 'player', x, y: 13 }, ...foes.map(([kind, at], i) => ({ type: 'enemy', kind, id: `f${i}`, x: at, y: 13 }))] }, storage: memoryStorage(), seed: 3 }), input = new Input();
  bindGear(game); game.newRun('normal'); const { run } = game; run.keep.gift = gifts[0]; for (const id of gifts.slice(1)) grant(run, id);
  const apply = () => { Object.assign(game.heroMods, heroMods(run)); wearGear(game); wearGifts(game); game.player.maxHp = game.heroMods.maxHp; }; apply(); game.player.hp = game.player.maxHp;
  const go = (seconds, each) => { for (let t = 0; t < seconds; t += STEP) { game.advanceClock(STEP); each?.(); game.step(input); } };
  for (const e of game.enemies) e.awake = true;
  return { game, run, input, go, apply, p: game.player, foe: game.enemies[0] };
}
const blow = (h, damage, name = 'jab', foe = h.foe) => { const { p, game } = h; p.setState('free'); p.invulnT = 0; p.x = foe.x - 16; p.y = foe.y; foe.facing = -1; foe.setState('attack'); const move = { ...MOVES.lopata, damage, box: { x: -30, y: -40, w: 60, h: 40 }, unblockable: true };
  foe.attack = { name, move, phase: 'active', t: 0, power: 0, hit: new Set(), landed: false, extra: 0, hits: 1 }; const before = p.hp; game.hitstop = 0; h.go(STEP); game.hitstop = 0; h.go(STEP); return before - p.hp; };

test('dary: jména jsou jedinečná, čísla zná bonuses.js a texty se vejdou', () => {
  assert.ok(GIFTS.length >= 30); assert.equal(new Set(GIFTS.map(g => g.id)).size, GIFTS.length);
  for (const n of [1, 2, 3, 4]) assert.ok(GIFTS.some(g => g.stupen === n));
  for (const g of GIFTS) { for (const k of Object.keys(g.bonus ?? {})) assert.ok(known(k), `${g.id}: ${k}`); assert.ok(g.bonus || g.umi, g.id); for (const form of ['on', 'ona']) assert.doesNotMatch(inForm(g.efekt + g.napoveda, form), /[{|};]/); }
  for (const [id, n] of Object.entries(ASKING)) { for (const r of n.radky) assert.ok(balance(r.text, 214).length <= 4, id); for (const v of n.volby) { assert.ok(measure(inForm(v.text)) < 300, v.text); assert.ok(v.do[0] === '@' || ASKING[v.do], v.do); } }
});

test('probuzení: druhý dar je jistý, víc než pět jich nikdo nemá, pak už jen procenta', () => {
  const h = hero(['tezka_ruka']), { run } = h; stateOf(run).vyslysen = false;
  assert.equal(waken(run), null); run.today.level = 6; assert.equal(waken(run), null);
  run.today.level = 7; assert.equal(chanceOf(run), 1); assert.equal(waken(run, () => .5).co, 'dar'); assert.equal(waken(run), null);
  run.today.level = 200; let n = 0, r; while ((r = waken(run, () => .5))) { n++; assert.ok(giftsOf(run).length <= MAX); }
  assert.equal(nextWaking(run), 202); assert.ok(n > 30);
  while (giftsOf(run).length < MAX) grant(run, GIFTS.find(g => !giftsOf(run).includes(g)).id);
  assert.equal(grant(run, 'popel') , null); run.today.level = 202; const damage = heroMods(run).damage, krok = stateOf(run).krok;
  assert.equal(waken(run, () => 0).co, 'roste'); assert.equal(stateOf(run).krok, krok + 1); near(heroMods(run).damage - damage, .05); assert.equal(growthOf(run).rod, 'ruka');
});

test('probuzení: kolik darů lidé opravdu mají', () => {
  let s = 1; const random = () => (s = (s * 16807) % 2147483647) / 2147483647, counts = Array(6).fill(0); let heard = 0, great = 0;
  for (let i = 0; i < 3000; i++) { const run = { keep: {}, today: { level: 27 }, knowledge: [] }; rollGift(run, random); great += giftById(run.keep.gift).stupen === 4;
    while (waken(run, random)) while (stateOf(run).prosby) { stateOf(run).prosby--; grant(run, GIFTS.find(g => g.chce !== 'magie' && !giftsOf(run).includes(g)).id); } counts[giftsOf(run).length]++; heard += stateOf(run).vyslysen; }
  assert.equal(counts[0] + counts[1], 0); assert.ok(counts[5] / 3000 > .05 && counts[5] / 3000 < .4, `pět darů na 27. úrovni: ${counts}`); assert.ok(heard / 3000 < .25); assert.ok(great / 3000 < .03);
});

test('dary přežijí uložení i smrt, starší uložená hra se doplní', () => {
  const run = { keep: { gift: 'tvrda_kost' }, today: { level: 12, flags: {} }, knowledge: ['vloha_naznak', 'vloha_jmeno'] };
  near(heroMods(run).guardCut, .8); assert.equal(whoState(run).gifts.length, 2); assert.ok(waken(run)); assert.ok(waken(run)); assert.equal(waken(run), null);
  const back = JSON.parse(JSON.stringify(run)); assert.deepEqual(giftsOf(back), giftsOf(run));
});

test('Bouřlivé nohy: ťuknutí je úskok, držení běh a první rána z běhu bolí víc', () => {
  const speed = gifts => { const h = hero(gifts, [], 6); h.input.press('right'); h.input.press('dodge'); h.go(.9); return h; };
  const plain = speed(['tvrda_kost']), fast = speed(['boure']); near(fast.p.vx / plain.p.vx, 2, .02);
  fast.input.release('dodge'); fast.go(.3); near(fast.p.vx, plain.p.vx, 1);
  const tap = hero(['boure'], [], 6); tap.input.press('right'); tap.input.press('dodge'); tap.go(.05); tap.input.release('dodge'); assert.equal(tap.p.state, 'dodge'); tap.go(.6); near(tap.p.vx, plain.p.vx, 1);
  const hit = gift => { const h = hero([gift], [['jira', 30]], 6); let took = 0; h.game.bus.on('hit', e => { if (e.who === 'hero') took ||= e.damage; }); h.foe.think = 99; h.input.press('right'); h.input.press('dodge');
    h.go(3, () => { h.foe.think = 99; if (h.foe.x - h.p.x < 60 && !h.sent) { h.sent = true; h.input.press('light'); } }); return took; };
  assert.ok(hit('boure') > hit('tvrda_kost') * 1.4);
});

test('Schod ve vzduchu, Plachta a Dvojí úskok', () => {
  const top = gift => { const h = hero([gift]); let y = 999; h.input.press('jump'); h.go(.3); h.input.release('jump'); h.input.press('jump'); h.go(.5, () => { y = Math.min(y, h.p.y); }); return y; };
  assert.ok(top('schod') < top('tvrda_kost') - 20);
  const air = gift => { const h = hero([gift]); let t = 0; h.input.press('jump'); h.go(.05); h.go(4, () => { if (!h.p.onGround) t += STEP; }); return t; }; assert.ok(air('plachta') > air('tvrda_kost') * 1.3);
  const dodges = gift => { const h = hero([gift], [], 6); let n = 0; h.game.bus.on('dodge', () => n++); h.input.press('right'); h.go(1.9, () => { h.input.release('dodge'); h.input.press('dodge'); }); return n; };
  assert.ok(dodges('dvoji_uskok') > dodges('tvrda_kost'));
});

test('obrana: Kámen, Přimhouřené oko, Co mě nezabije, Trní a Hojivé tělo', () => {
  const kamen = hero(['kamen'], [['jira', 22]]); assert.equal(blow(kamen, 10), 8); assert.notEqual(kamen.p.state, 'hurt'); blow(kamen, 40); assert.equal(kamen.p.state, 'hurt');
  const oko = hero(['sudicka'], [['jira', 22]]); oko.p.hp = 9999; const list = Array.from({ length: 5 }, () => blow(oko, 20)); assert.deepEqual(list, [20, 20, 20, 20, 2]);
  const zvyk = hero(['co_nezabije'], [['jira', 22]]); zvyk.p.hp = 9999; assert.deepEqual(Array.from({ length: 5 }, () => blow(zvyk, 20)), [20, 15, 10, 5, 5]); assert.equal(blow(zvyk, 20, 'jina'), 20);
  const trni = hero(['trni'], [['jira', 22]]), was = trni.foe.hp; blow(trni, 20); trni.game.hitstop = 0; trni.go(.05); assert.equal(was - trni.foe.hp, 7);
  const lek = hero(['hojive_telo']); lek.p.hp = 40; lek.go(5); assert.ok(lek.p.hp >= 49); 
});

test('Druhý dech jednou za den, Z popela po dvou minutách', () => {
  const h = hero(['druhy_dech'], [['zvon', 22]]); blow(h, 999); assert.equal(h.game.mode, 'play'); assert.equal(h.p.hp, 33); blow(h, 999); assert.equal(h.game.mode, 'dying');
  const f = hero(['popel'], [['zvon', 22]]), was = f.foe.hp; blow(f, 999); assert.equal(f.p.hp, 50); f.game.hitstop = 0; f.go(.05); assert.ok(f.foe.hp < was); blow(f, 999); assert.equal(f.game.mode, 'dying');
});

test('útok: Žízeň, Rozpálená krev, Hrom, Stín a Ruka, která nemine', () => {
  const hit = (gifts, hp, n = 1) => { const h = hero(gifts, [['zvon', 22], ['zvon', 25]]); let sum = 0; h.game.bus.on('hit', e => { if (e.who === 'hero') sum += e.damage; }); h.p.hp = hp ?? h.p.maxHp; h.p.x = h.foe.x - 22;
    for (let i = 0; i < n; i++) { h.p.x = h.foe.x - 22; h.input.press('light'); h.go(.7, () => { for (const e of h.game.enemies) e.think = 99; h.p.invulnT = 1; }); h.input.release('light'); } return { h, sum }; };
  const plain = hit(['tvrda_kost']).sum; assert.ok(plain > 0);
  assert.ok(hit(['rozpalena_krev'], 5).sum > plain * 1.5); near(hit(['ruka_nemine']).sum, plain * 1.5, 2);
  const z = hit(['zizen'], 50, 3); assert.ok(z.h.p.hp > 50);
  const thunder = hit(['hrom'], undefined, 4).h, calm = hit(['tvrda_kost'], undefined, 4).h; assert.ok(thunder.game.enemies[1].hp < calm.game.enemies[1].hp);
  const s = hero(['stin'], [['jira', 22]]), was = s.foe.hp; s.p.x = s.foe.x - 30; s.input.press('right'); s.input.press('dodge'); s.go(.3, () => { s.foe.think = 99; }); assert.equal(was - s.foe.hp, 16);
});

test('čas: Pán vteřin zpomalí soupeře, Zastavený dech po odražení', () => {
  const v = hero(['pan_vterin'], [['jira', 26]]); v.go(.1); near(v.foe.rate, .75);
  const d = hero(['zastaveny_dech'], [['jira', 26]]); d.game.bus.emit('parry', { target: 'hero', who: 'f0' }); d.go(.1); near(d.foe.rate, .35);
});

test('osud: víc grošů a zkušeností, i růstem', () => {
  const h = hero(['stastna_kapsa'], [['jira', 26]]); h.foe.def = { ...h.foe.def, coins: 10 }; h.foe.hurtBy(9999); assert.equal(h.run.today.coins, 15);
  assert.equal(hero(['bystra_hlava']).game.heroMods.xp, 1.15); const g = hero(['bystra_hlava']); stateOf(g.run).krok = 5; g.apply(); near(g.game.heroMods.xp, 1.15 * 1.3); assert.equal(hero(['kamen']).game.heroMods.xp, 1);
});

test('magie: Dítě hvězd přidá uzly, bez kouzla se magický dar nenabídne', () => {
  const h = hero(['hvezda']); assert.equal(h.game.heroMods.magic, null); h.run.keep.magie = 'jiskra'; h.apply(); const plain = hero(['kamen']); plain.run.keep.magie = 'jiskra'; plain.apply(); assert.equal(h.game.heroMods.magic.max, plain.game.heroMods.magic.max + 3);
  for (let i = 0; i < 300; i++) { const run = { keep: {}, today: {}, knowledge: [] }; rollGift(run); assert.notEqual(giftById(run.keep.gift).chce, 'magie'); }
  const w = hero(['slovo_navic']); w.run.keep.magie = 'jiskra'; w.apply(); w.p.mana = 1; for (let i = 0; i < 2; i++) w.game.bus.emit('cast', { who: 'hero', cost: 1 }); assert.equal(w.p.mana, 1); w.game.bus.emit('cast', { who: 'hero', cost: 1 }); near(w.p.mana, 2);
});
