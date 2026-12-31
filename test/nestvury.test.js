// Nestvůry, bandité a první magie. Jádro je skutečné, rozhraní jen přikyvuje.
import kult from '../design/kult.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/nestvury.json' with { type: 'json' };
import { WILD_ENEMIES, WILD_MOVES } from '../core/data/wild.js';
import { SPELLS } from '../core/data/spells.js';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { Enemy } from '../core/src/enemy.js';
import { memoryStorage } from '../core/src/save.js';
import { drawFoe, UNBLOCKABLE } from '../art/foes.js';
import { textPixels } from '../ui/src/font.js';
import { alley } from '../game/levels.js';
import { heroMods } from '../game/growth.js';
import { MATERIALS } from '../game/items/bag.js';
import { Story } from '../game/story.js';
import { PLACES, SITES } from '../game/wilds/places.js';

export function outside(place, x, { minutes = 700, coins = 40, magic = false, seed = 5 } = {}) {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed }), input = new Input();
  const ui = { screen: 'menu', talk: null, show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } });
  const run = (s, each) => { for (let t = 0; t < s; t += 1 / 60) { each?.(); let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); if (ui.screen === 'returning' && game.mode === 'play') story.returned(); } };
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true, zvon_osud: 'spojenec' }); game.run.keep.wish = 'jilec'; story.nextMorning('ohrada'); run(1); story.go('@venek_papir');
  if (magic) game.run.keep.magie = 'jiskra'; Object.assign(game.run.today, { coins, minutes }); story.wilds.go(place, x); run(.4);
  return { game, input, ui, story, run, get today() { return game.run.today; }, foe: id => game.enemies.find(e => e.id === id || e.kind === id), kill(e) { e.hurtBy(9999, game.player); } };
}
const free = v => !v.game.locked;

test('rozhovory drží pohromadě a vejdou se', () => {
  const all = { ...data.dialogy }; for (const [id, d] of Object.entries(all)) for (const o of [d, ...(d.volby ?? [])]) if (o.do && !o.do.startsWith('@')) assert.ok(all[o.do], `${id} -> ${o.do}`);
  const words = [...Object.values(all).flatMap(d => [...d.radky.map(r => r.text), ...(d.volby ?? []).map(o => o.text)]), ...Object.values(data.pokrik).flat(), ...data.napoveda, data.napoveda_nabiti];
  for (const w of words) { for (const ch of w) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${w}: ${ch}`); assert.ok(!/[—–]/.test(w), w); }
  for (const list of Object.values(data.korist)) for (const [id, chance, n] of list) assert.ok(MATERIALS[id] && chance > 0 && chance <= 1 && n > 0, id);
  for (const kind of Object.keys(WILD_ENEMIES)) assert.ok(data.xp[kind] > 0 || kult.xp[kind] >= 0, kind);
});
test('každý útok má vlastní nápřah a barva záblesku sedí s tím, jestli jde krýt', () => {
  for (const [kind, def] of Object.entries(WILD_ENEMIES)) {
    const shape = (anim, phase, progress) => { const d = drawFoe(kind, { anim, phase, progress, t: .6, stride: 0, facing: 1, fx: false, form: 0 }); return Buffer.from(d.buf.data ?? d.buf.d ?? Object.values(d.buf).find(ArrayBuffer.isView)).toString('base64'); };
    const seen = new Set([shape('idle', null, 0)]);
    for (const { move } of def.attacks) { const m = WILD_MOVES[move], s = shape(move, 'startup', .6); assert.ok(!seen.has(s), `${kind} ${move}`); seen.add(s); assert.ok(m.startup >= .44, move); assert.equal(Boolean(m.unblockable), UNBLOCKABLE.has(move), move); for (const phase of ['startup', 'active', 'recovery']) for (const k of [0, .3, .7, 1]) drawFoe(kind, { anim: move, phase, progress: k, t: k, stride: 0, facing: 1 }); }
    for (const anim of ['walk', 'run', 'jump', 'fall', 'hurt', 'stagger', 'dead', 'guard', 'dodge']) for (const t of [0, .2, 1, 3]) drawFoe(kind, { anim, phase: null, progress: 0, t, stride: t * 20, facing: 1 });
  }
});
test('venku někdo čeká, pokaždé na svém místě a stojí na zemi', () => {
  for (const id of Object.keys(PLACES)) {
    const v = outside(id, id === 'kruh' ? 60 : undefined, { minutes: 1200 }), w = outside(id, id === 'kruh' ? 60 : undefined, { minutes: 1200 }); const list = q => q.game.enemies.filter(e => e.system === 'nestvury').map(e => e.id);
    assert.deepEqual(list(v), list(w), id); if (['skaly', 'stola', 'doupe', 'les'].includes(id)) assert.ok(list(v).length >= 2, id);
    for (const e of v.game.enemies) assert.ok(!v.game.level.solidAt(e.x, e.y - 6), `${id} ${e.id}`);
  }
  assert.ok(outside('les', 90, { minutes: 1200 }).foe('hejkal')); assert.ok(!outside('les', 90, { minutes: 700 }).foe('hejkal'));
});
test('poražený nepřítel dá zkušenosti a do rána se nevrátí', () => {
  const v = outside('skaly', 900), e = v.foe('cepnik'), before = v.today.xp ?? 0, level = v.today.level ?? 1; assert.ok(e); v.kill(e); v.run(4);
  assert.ok((v.today.xp ?? 0) > before || (v.today.level ?? 1) > level); v.story.wilds.go('les'); v.run(.5); v.story.wilds.go('skaly', 900); v.run(.5); assert.ok(!v.game.enemies.some(q => q.id === e.id)); assert.ok(free(v));
});
test('sliz se rozpadne na dva a goblini berou groše, ne život', () => {
  const v = outside('plane', 300); v.game.enemies.length = 0; const s = new Enemy(v.game, { id: 'sliz.x', kind: 'sliz', px: 500, py: v.game.level.ground(500) }); s.system = 'nestvury'; v.game.enemies.push(s); v.game.actors = [v.game.player, s];
  v.kill(s); v.run(1.2); assert.equal(v.game.enemies.filter(e => e.kind === 'slizek' && !e.dead).length, 2);
  for (const [place, kind, share] of [['doupe', 'goblin', .25], ['skaly', 'cepnik', .4]]) for (const coins of [40, 0]) {
    const w = outside(place, undefined, { coins }), foe = w.foe(kind); w.game.enemies = [foe]; w.game.actors = [w.game.player, foe]; w.game.player.x = foe.x - 40; w.game.player.y = foe.y; w.game.player.hp = 1;
    for (let i = 0; i < 60 && w.game.mode === 'play'; i++) w.run(.5); assert.equal(w.game.mode, 'knockedOut', kind); w.run(5);
    assert.equal(w.today.coins, coins - Math.ceil(coins * share), kind); assert.match(w.ui.talk?.start ?? '', coins ? /okraden$|obran$/ : /_nic$/); w.story.go(coins ? '@konec' : kind === 'goblin' ? '@konec' : '@nestvury_gros'); w.run(1); assert.ok(free(w)); assert.equal(w.game.run.deaths, 0);
  }
});
function lampFight(v, how = '@nestvury_boj') {
  v.input.press('right'); for (let i = 0; i < 80 && v.ui.screen !== 'talk'; i++) v.run(.1); v.input.release('right'); assert.equal(v.ui.talk?.start, 'nestvury.kruh'); v.story.go(how); v.run(.3); assert.ok(free(v)); return v.foe('svetlonos');
}
test('Světlonoš: rozhovor, boj a tři konce', () => {
  for (const [how, mods, item] of [['pustit', { max: 4, power: 1, blood: 0 }, 'zvonek_svaty'], ['vzit', { max: 3, power: 1.6, blood: 3 }, 'strep_proklety']]) {
    const v = outside('kruh', 560); assert.equal(v.game.heroMods.magic, null); const e = lampFight(v); v.kill(e); v.run(4); assert.equal(v.ui.talk?.start, 'nestvury.lucerna');
    v.story.go(`@nestvury_${how}`); v.run(1); const m = v.game.heroMods.magic; for (const [k, x] of Object.entries(mods)) assert.equal(m[k], x); assert.equal(v.game.player.mana, mods.max); assert.ok(free(v)); assert.ok(JSON.stringify(v.game.run).includes(item));
    v.story.wilds.go('les'); v.run(.5); assert.ok(v.game.heroMods.magic); v.game.player.die?.(); if (v.game.mode === 'play') v.game.player.hurtBy?.(9999, v.game.player); v.run(8); assert.ok(heroMods(v.game.run).magic);
  }
  const v = outside('kruh', 560), e = lampFight(v); v.kill(e); v.run(4); v.story.go('@nestvury_nechat'); v.run(1); assert.ok(free(v)); assert.equal(v.game.heroMods.magic, null); v.story.wilds.go('les'); v.run(.4); v.story.wilds.go('kruh', 700); v.run(.4); assert.ok(v.game.props.some(p => p.id === 'lucerna'));
});
test('kdo odejde, může se vrátit, a kdo kruh zná, začíná s výhodou', () => {
  const v = outside('kruh', 560); v.input.press('right'); for (let i = 0; i < 80 && v.ui.screen !== 'talk'; i++) v.run(.1); v.input.release('right'); v.story.go('@nestvury_odejit'); v.run(1); assert.ok(free(v)); assert.ok(v.game.props.some(p => p.id === 'svetlonos')); assert.equal(v.ui.screen !== 'talk', true);
  const w = outside('kruh', 560), e = lampFight(w, '@nestvury_znam'); assert.equal(e.state, 'stagger'); assert.ok(w.game.run.keep.venek_keep.nestvury.kruh);
});
test('jiskra: ťuknutí stojí uzel, celé slovo tři, bez uzlů nic, a rány je vracejí', () => {
  const v = outside('kruh', 100, { magic: true }), p = v.game.player; assert.equal(p.mana, 3); const shots = []; v.game.bus.on('cast', e => shots.push(e.form));
  v.input.press('magic'); v.run(.05); v.input.release('magic'); v.run(.5); assert.deepEqual(shots, ['tap']); assert.ok(Math.abs(p.mana - 2) < .1);
  p.mana = 3; v.input.press('magic'); v.run(1.1); v.input.release('magic'); v.run(.6); assert.deepEqual(shots, ['tap', 'full']); assert.ok(p.mana < .2);
  v.input.press('magic'); v.run(.3); v.input.release('magic'); v.run(.3); assert.equal(shots.length, 2);
  const n = p.mana; p.gainMana(1); assert.ok(p.mana > n); assert.ok(SPELLS.jiskra.full.move.damage < 60);
  const w = outside('kruh', 100); w.input.press('magic'); w.run(.5); w.input.release('magic'); assert.notEqual(w.game.player.state, 'cast');
});

// ---- další kouzla, nové nestvůry, vůdci a kameny ----
import { learnSpell, knownSpells, SPELL_IDS } from '../game/magic.js';
import { toughness } from '../game/wilds/nestvury.js';
/** Pole v kruhu s jedním nepřítelem a hrdinou, který umí daná kouzla. */
function field(kind, gap = 60, spells = SPELL_IDS) {
  const v = outside('kruh', 330, { magic: true }); v.game.run.keep.kouzla = spells.filter(s => s !== 'jiskra'); v.story.applyMods(); const p = v.game.player; p.mana = v.game.heroMods.magic.max; p.facing = 1;
  const e = kind && new Enemy(v.game, { id: `${kind}.x`, kind, px: p.x + gap, py: v.game.level.ground(p.x + gap) }); v.game.enemies = e ? [e] : []; v.game.actors = [p, ...v.game.enemies]; if (e) e.system = 'nestvury';
  const seen = []; for (const n of ['cast', 'ward.break', 'spell.eat', 'echo.burst', 'enemy.pile', 'enemy.rise', 'burst.warn', 'burst', 'blink', 'kamen.ton', 'hit']) v.game.bus.on(n, q => seen.push({ n, ...q }));
  return { ...v, p, e, seen, calm() { if (e) { e.think = 99; e.awake = true; } }, tap(k, s = .05) { v.input.press(k); v.run(s); v.input.release(k); } };
}
const has = (v, n) => v.seen.some(q => q.n === n);
test('kořání: dolů a C, slovo pošle řadu a každého zasáhne jednou', () => {
  const v = field('cepnik', 90); v.calm(); const hp = v.e.hp; v.input.press('down'); v.tap('magic'); v.input.release('down'); v.run(.8, v.calm); assert.equal(v.seen.find(q => q.n === 'cast')?.spell, 'koreny'); assert.ok(v.e.hp < hp);
  const w = field('hejkal', 90); w.calm(); w.input.press('down'); w.tap('magic', 1.2); w.input.release('down'); w.run(1.2, w.calm); assert.equal(w.seen.find(q => q.n === 'cast')?.form, 'full'); assert.equal(w.seen.filter(q => q.n === 'hit' && q.target === w.e.id).length, 1);
});
test('ticho: v krytu spolkne jednu ránu a střelu, slovo odhodí', () => {
  const v = field('cepnik', 34), hp = v.p.hp; v.input.press('guard'); v.run(.2, v.calm); v.e.strike('cep'); v.tap('magic'); v.input.release('guard'); v.run(.2); assert.equal(v.seen.find(q => q.n === 'cast')?.spell, 'ticho'); assert.ok(v.p.ward); v.run(.9);
  assert.equal(v.p.hp, hp); assert.ok(has(v, 'ward.break')); assert.ok(!v.p.ward);
  const w = field('prakac', 130); w.input.press('guard'); w.run(.2, w.calm); w.tap('magic'); w.input.release('guard'); w.game.throwAt({ x: w.p.x + 70, y: w.p.y - 14, speed: 260, kind: 'kamen', owner: w.e, move: WILD_MOVES.prak ?? Object.values(WILD_MOVES).find(m => m.throw) }); w.run(.5, w.calm); assert.ok(has(w, 'spell.eat'));
});
test('ozvěna: při úskoku přenese za nepřítele a na místě to praskne', () => {
  const v = field('cepnik', 60), side = Math.sign(v.e.x - v.p.x); v.calm(); v.input.press('right'); v.tap('dodge', .02); v.tap('magic', .03); v.input.release('right'); v.run(.1, v.calm);
  assert.equal(v.seen.find(q => q.n === 'cast')?.spell, 'krok'); assert.notEqual(Math.sign(v.e.x - v.p.x), side); v.run(1, v.calm); assert.ok(has(v, 'echo.burst'));
});
test('kdo kouzlo neumí, tomu klávesy dál dělají jiskru', () => {
  const v = field(null, 0, ['jiskra']); v.input.press('down'); v.tap('magic'); v.input.release('down'); v.run(.4); assert.equal(v.seen.find(q => q.n === 'cast')?.spell, 'jiskra');
  const run = { keep: {}, today: { flags: {} } }; assert.equal(learnSpell(run, 'ticho'), false); assert.ok(learnSpell(run)); assert.ok(learnSpell(run, 'ticho')); assert.equal(learnSpell(run, 'ticho'), false); assert.deepEqual(knownSpells(run), ['jiskra', 'ticho']);
});
test('Kostlivec jednou vstane, jantarový sliz bouchne, můra létá', () => {
  const v = field('kostlivec', 60); v.e.hurtBy(999, v.p); assert.equal(v.e.state, 'pile'); assert.ok(!v.e.dead); v.run(3.2); assert.ok(has(v, 'enemy.rise')); v.e.hurtBy(999, v.p); assert.ok(v.e.dead);
  const w = field('sliz_jantar', 40), hp = w.p.hp; w.kill(w.e); w.run(2.5); assert.ok(has(w, 'burst.warn') && has(w, 'burst')); assert.ok(w.p.hp < hp);
  const m = field('mura', 200); m.run(1); assert.ok(m.game.level.ground(m.e.x) - m.e.y > 15);
});
test('vůdce smečky má víc života a divočina tuhne jen zčásti', () => {
  const none = toughness({ heroMods: { damage: 1, maxHp: 100 } }), rich = toughness({ heroMods: { damage: 1.4, maxHp: 215, guardCut: .8 }, heroWeapon: { poskozeni: 1.58, rychlost: 1.08 } }); assert.deepEqual(none, { hp: 1, might: 1 }); assert.ok(rich.hp > 1.4 && rich.hp <= 1.8 && rich.hp < 1.4 * 1.58 / 1.14); assert.ok(rich.might <= 1.8);
  let leaders = 0; for (let day = 1; day <= 12; day++) { const v = outside('skaly', 300); v.today.day = day; v.story.wilds.go('stola'); v.run(.4); for (const e of v.game.enemies) if (e.leader) { leaders++; assert.ok(e.maxHp > WILD_ENEMIES[e.kind].hp); assert.ok(!['saman', 'svetlonos', 'hejkal'].includes(e.kind)); } } assert.ok(leaders >= 1 && leaders < 10, `${leaders}`);
});
test('Hejkal naučí kořání, šaman ozvěnu, ale jen toho, kdo zná jiskru', () => {
  for (const [place, kind, spell] of [['les', 'hejkal', 'koreny'], ['doupe', 'saman', 'krok']]) { const v = outside(place, undefined, { minutes: 1200, magic: true }), e = v.foe(kind); assert.ok(e, kind); v.kill(e); v.run(4); assert.ok(knownSpells(v.game.run).includes(spell)); assert.ok(v.game.heroMods.magic.known.includes(spell)); assert.ok(free(v)); }
  const w = outside('les', 90, { minutes: 1200 }); w.kill(w.foe('hejkal')); w.run(4); assert.deepEqual(knownSpells(w.game.run), []); assert.ok(!outside('doupe').foe('saman'));
});
test('zpívající kameny: zahrají, spletená melodie začne znovu, správná naučí ticho', () => {
  const v = outside('kruh', 60, { magic: true }), tones = []; v.game.bus.on('kamen.ton', e => tones.push(e.n)); v.game.enemies = []; v.game.actors = [v.game.player]; const touch = n => { v.game.use(v.game.props.find(p => p.id === `kamen-${n}`)); v.run(.3); };
  assert.equal(v.game.props.filter(p => p.kind === 'zpivajici').length, 4); touch(0); v.run(5); const tune = tones.slice(1); assert.equal(tune.length, 4); assert.equal(new Set(tune).size, 4);
  touch(tune[1]); v.run(5); assert.deepEqual(tones.slice(-4), tune); for (const n of tune) touch(n); v.run(3); assert.ok(knownSpells(v.game.run).includes('ticho')); assert.ok(!v.game.props.some(p => p.kind === 'zpivajici')); assert.ok(free(v));
});

// ---- doly: osazení pater, strážci, spáči ----
import { depth, WARDENS } from '../game/wilds/nestvury.js';
import { WILD_ENEMIES as ALL } from '../core/data/wild.js';
const FLOOR = Object.values(SITES).filter(p => p.dul);
test('každé patro je osazené, spodní tužšími a barevně jinými, a nikdo nestojí ve skále', () => {
  assert.equal(FLOOR.length, 30); const mean = {};
  for (const p of FLOOR) {
    const v = outside(p.id), foes = v.game.enemies.filter(e => e.system === 'nestvury'); assert.ok(foes.length >= (WARDENS[p.id] ? 1 : 4), `${p.id} ${foes.length}`); mean[p.id] = foes.reduce((s, e) => s + e.maxHp, 0) / foes.length;
    for (const e of foes) { assert.ok(!v.game.level.solidAt(e.x, e.y - 6), `${p.id} ${e.id}`); assert.ok(data.vyskyt[e.kind].some(q => q === p.dul || q === p.id), `${e.kind} v ${p.id}`); }
    const boss = foes.find(e => e.def?.warden ?? ALL[e.kind].warden); assert.equal(boss?.kind, WARDENS[p.id]); if (boss) assert.equal(boss.id, `${boss.kind}.${p.id}-strazce`);
  }
  for (const d of ['hlubina', 'koreni', 'sluj']) assert.ok(mean[`${d}-9`] > mean[`${d}-1`] * 1.4, d); assert.ok(depth(14).hp > depth(5).hp && depth(1).hp === 1);
});
test('strážce padne, cesta dolů se otevře natrvalo a zítra stojí zpátky', () => {
  const v = outside('hlubina-5'), seen = []; v.game.bus.on('strazce.padl', e => seen.push(e)); const e = v.foe('krtek'); v.kill(e); v.run(3); assert.equal(seen.length, 1); assert.equal(seen[0].patro, 5); assert.equal(v.game.run.keep.strazci['hlubina-5'], true); assert.ok(free(v));
  v.story.wilds.go('hlubina-4'); v.run(.5); v.story.wilds.go('hlubina-5'); v.run(.5); assert.ok(!v.foe('krtek')); v.today.defeated.length = 0; v.story.wilds.go('hlubina-4'); v.run(.5); v.story.wilds.go('hlubina-5'); v.run(.5); assert.ok(v.foe('krtek'));
});
test('Truhlík spí jako truhla, dokud nepřijdeš blízko nebo do něj nepraštíš', () => {
  const v = field('mimik', 200); v.run(2); assert.equal(v.e.state, 'sleep'); assert.ok(!v.e.awake); v.p.x = v.e.x - 34; v.run(.6); assert.notEqual(v.e.state, 'sleep');
  const w = field('mimik', 200); w.e.hurtBy(5, w.p); w.run(.3); assert.notEqual(w.e.state, 'sleep');
});
test('každá střela i znamení nových nestvůr mají kresbu a ork bere groše, ne život', async () => {
  const { CULT_BODIES } = await import('../art/cult.js'), { DEEP_BODIES } = await import('../art/deepspells.js'), { paintSpell } = await import('../art/spells.js'); assert.equal(typeof paintSpell, 'function');
  for (const [id, m] of Object.entries(WILD_MOVES)) for (const kind of [m.throw?.kind, m.sigil?.kind]) if (kind && !['kruh', 'koreny', 'bludicka', 'kamen', 'sipka', 'prach'].includes(kind)) assert.ok(DEEP_BODIES[kind] ?? CULT_BODIES[kind], `${id}: ${kind}`);
  assert.equal(ALL.ork.defeat, 'knockout');
});
