// Kdo venku číhá: goblini, bandité, bestie, a Světlonoš, u kterého hrdina poprvé potká magii.
// Čísla a texty design/nestvury.json, útoky core/data/wild.js, kresba art/monsters.js, art/bandits.js a art/spells.js.
import { visibleCoins } from '../work/pledges.js';
import data from '../../design/nestvury.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { MONSTERS, drawLantern } from '../../art/monsters.js';
import { BANDITS } from '../../art/bandits.js';
import { spellLights } from '../../art/spells.js';
import { C } from '../../art/palette.js';
import { MATERIALS, addMaterial } from '../items/bag.js';
import { materialPix } from '../items/art.js';
import { knowsSpell, learnSpell } from '../magic.js';

const GOBLINS = new Set(['goblin', 'prakac', 'svetlonos', 'saman']), OURS = new Set([...Object.keys(MONSTERS), ...Object.keys(BANDITS)].filter(k => !ENEMIES[k]?.kult));
const RAW = 3, WOKE = 15;
/** Kdo stojí na kterém bodě. Funkce dostane svět a vrátí druh, nebo null. Bod bez řádku zůstane prázdný. */
const ANY = (...kinds) => w => kinds[Math.floor(w.random() * kinds.length)];
const dark = w => w.minutes >= data.soumrak || w.minutes < 420, NIGHT = (night, day) => w => (dark(w) ? night : day)(w);
/** Dva a víc na jednom bodě: pole druhů. Útočí vždycky jen jeden, ostatní krouží. */
const PACK = (...fs) => w => fs.map(f => f(w)).filter(Boolean);
const PLAN = {
  plane: [NIGHT(PACK(ANY('mura', 'sliz'), ANY('mura', null)), PACK(ANY('sliz', 'goblin'), ANY('sliz', null))), PACK(ANY('goblin', 'sliz', 'ork'), ANY('goblin', 'prakac'))],
  les: [NIGHT(PACK(ANY('mura', 'prakac'), ANY('pavouk', 'mura')), PACK(ANY('goblin', 'prakac'), ANY('bedlak', 'goblin'))), PACK(ANY('goblin', 'bedlak', 'sliz_jantar'), ANY('sliz', 'bedlak', null)), w => dark(w) ? 'hejkal' : PACK(ANY('ork', 'pavouk'), ANY('prakac', null))(w)],
  hvozd: [NIGHT(PACK(ANY('pavouk'), ANY('mura')), PACK(ANY('bedlak'), ANY('bedlak', 'goblin'))), PACK(ANY('goblin', 'pavouk'), ANY('prakac')), PACK(ANY('pavouk', 'sliz_jantar'), ANY('bedlak', null)), NIGHT(PACK(ANY('ork'), ANY('mura', null)), PACK(ANY('ork'), ANY('goblin', 'prakac', null)))],
  kruh: [w => w.memo.osud ? NIGHT(PACK(ANY('kostlivec'), ANY('kostlivec', null)), PACK(ANY('goblin'), ANY('prakac')))(w) : null, w => w.memo.osud ? NIGHT(ANY('kostlivec', 'mura'), ANY('prakac', 'sliz'))(w) : null],     // dokud tam je Světlonoš, nikdo jiný si netroufne
  skaly: [() => 'cepnik', PACK(() => 'kusnik', ANY('ork', null)), ANY('cepnik', 'sliz_jantar', 'cepnik')],
  stola: [PACK(ANY('sliz', 'goblin'), ANY('netopyr')), ANY('sliz', 'netopyr', 'mimik'), PACK(ANY('goblin', 'havir'), ANY('mura', 'netopyr')), PACK(ANY('kostlivec', 'havir'), ANY('sliz_jantar', null)), () => 'rudozrout', PACK(ANY('rudozrout', 'kostlivec'), ANY('mimik', null))],
  doupe: [() => 'goblin', PACK(() => 'prakac', ANY('goblin', null)), ANY('goblin', 'mura'), PACK(() => 'goblin', ANY('prakac', null)), w => !w.run.keep.magie ? 'prakac' : !knowsSpell(w.run, 'krok') ? 'saman' : ANY('saman', 'svetlonos')(w)],   // šaman tam čeká, dokud z něj hrdina krok neodkouká
};
/** Kdo žije v místech bez vlastního řádku, podle krajiny. */
const COUNTRY = { les: PACK(NIGHT(ANY('mura', 'pavouk', 'prakac'), ANY('goblin', 'bedlak', 'sliz')), ANY('bedlak', 'goblin', null)), louka: PACK(ANY('goblin', 'sliz', 'ork'), ANY('goblin', null)), skaly: PACK(ANY('cepnik', 'sliz_jantar'), ANY('kusnik', null)) };
/** Doly: [od patra, slabí, prostřední, tuzí] podle ranku bodu. Čím níž, tím horší společnost. */
const MINES = {
  hlubina: [[1, ['netopyr', 'sliz', 'goblin'], ['havir', 'goblin', 'prakac'], ['havir', 'mimik']], [3, ['netopyr', 'goblin', 'havir'], ['havir', 'mimik'], ['rudozrout', 'golem']], [6, ['netopyr', 'havir'], ['havir', 'mimik', 'kostlivec'], ['golem', 'rudozrout']], [8, ['havir', 'kostlivec'], ['golem', 'mimik', 'havir'], ['golem', 'rudozrout']]],
  koreni: [[1, ['bedlak', 'sliz'], ['bedlak', 'pavouk'], ['pavouk', 'sliz_jantar']], [3, ['bedlak', 'mura'], ['pavouk', 'sliz_jantar'], ['ork', 'pavouk']], [6, ['bedlak', 'sliz_jantar', 'mura'], ['pavouk', 'sliz_jantar'], ['ork', 'pavouk']]],
  sluj: [[1, ['netopyr', 'pavouk'], ['kostlivec', 'pavouk'], ['mimik', 'golem']], [4, ['netopyr', 'kostlivec'], ['kostlivec', 'havir', 'pavouk'], ['golem', 'mimik']], [7, ['kostlivec', 'pavouk'], ['golem', 'havir', 'mimik'], ['golem']]],
};
export const WARDENS = { 'hlubina-5': 'krtek', 'hlubina-10': 'san', 'koreni-5': 'baba', 'koreni-10': 'kralovna', 'sluj-5': 'obr', 'sluj-10': 'zvonik' };
const TINT = { hlubina: p => p > 5 && 'zar', koreni: p => p > 5 && 'hniloba', sluj: () => 'led' };
/** Kdo stojí na bodě v dole. Na každém čtvrtém bodě od třetího patra níž nestojí sám. */
function miner(w, spot) {
  const { dul, patro } = w.place, row = [...MINES[dul]].reverse().find(([from]) => patro >= from), of = n => ANY(...row[n])(w), rank = Math.max(1, Math.min(3, spot.rank ?? 1));
  return patro > 2 && rank < 3 && w.random() < .28 ? [of(rank), of(1)] : of(rank);
}
/** O kolik je patro tužší než první. */
export function depth(h = 1) { const d = data.hloubka, n = Math.max(0, h - 1); return { hp: 1 + d.zivot * n, might: 1 + d.rana * n, xp: 1 + d.xp * n }; }
const LONERS = new Set(['svetlonos', 'saman', 'hejkal', 'slizek', 'mimik', ...Object.values(WARDENS)]);
/** O kolik je divočina tužší k tomu, kdo přijde vyzbrojený. Jen zčásti: lepší zbraň pořád znamená kratší boj. */
export function toughness({ heroMods: m = {}, heroWeapon: z }) {
  const d = data.divocina, up = (ratio, share) => Math.min(d.strop, 1 + Math.max(0, ratio - 1) * share);
  return { hp: up((m.damage ?? 1) * (z?.poskozeni ?? 1) * (z?.rychlost ?? 1) / d.utok, d.zivot), might: up((m.maxHp ?? 100) / d.telo / (m.guardCut ?? 1), d.rana) };
}
function harden(e, { hp, might }) { e.hp = e.maxHp = Math.round(e.maxHp * hp); e.might = (e.might ?? 1) * might; }
/** Kus, který dnes smečce velí: vlaječka, víc života, větší rány, jistá kořist. */
function crown(e) { e.leader = true; harden(e, { hp: data.vudce.zivot, might: data.vudce.rana }); }
const LESSONS = { hejkal: 'koreny', saman: 'krok' };
/** Kouzlo odkoukané od poraženého nebo od kamenů. Bez jiskry nic. */
function pickUp(w, id) {
  if (!learnSpell(w.run, id)) return false;
  w.story.applyMods(); w.game.player.mana = w.game.heroMods.magic.max; w.game.save(); w.sound('hero.blessing'); w.game.bus.emit('cast.full', { who: 'hero', spell: id });
  data.kouzla[id].forEach((text, i) => w.story.later(.6 + i * 3.6, () => w.say('mysl', text, i ? 5.5 : 3.2))); return true;
}
const S = { t: 0, calm: 0, hot: false, seen: new Set(), gifts: [] };
const kindOf = who => who.split('.')[0];

function lantern(w) { const [spot] = w.spots('magie'); w.add({ id: 'lucerna', kind: 'bludicka', x: spot.x + 26, text: 'Lucerna' }); }
function lampMan(w, stunned) {
  const [spot] = w.spots('magie'), from = w.prop('svetlonos'); w.remove('svetlonos');
  const e = w.enemy({ id: 'svetlonos.prvni', kind: 'svetlonos', x: from?.px ?? spot.x, range: [spot.x - 330, spot.x + 330] }); if (!e) return;
  harden(e, toughness(w.game)); e.facing = Math.sign(w.game.player.x - e.x) || -1; e.warning = { extra: .2, attacks: 3 }; if (stunned) e.staggerNow('sand', 2);
}
function learnIt(w, fate) {
  const fresh = learnSpell(w.run); w.memo.osud = fate; w.remove('lucerna'); addMaterial(w.run, fate === 'pustil' ? 'zvonek_svaty' : 'strep_proklety', 1);
  w.story.applyMods(); w.game.player.mana = w.game.heroMods.magic.max; w.game.save(); w.story.free(); w.sound('hero.blessing');
  if (fate === 'pustil') S.flown = 0;
  const lines = fresh ? [...data.napoveda, data.napoveda_nabiti] : data.napoveda.slice(0, 1); lines.forEach((text, i) => w.story.later(.8 + i * 4.2, () => w.say('mysl', text, 4)));
}

export const monsters = {
  id: 'nestvury',
  dialogy: data.dialogy, jmena: data.jmena,
  hlasy: { svetlonos: ['kvicala', 1.35], bludicka: ['hrdina', 1.7], goblin: ['cvrcek', 1.4], prakac: ['cvrcek', 1.6], saman: ['kvicala', .8], cepnik: ['jira', .9], kusnik: ['vrana', .85], hejkal: ['zvon', .6], ork: ['zvon', .75], havir: ['jira', .7], krtek: ['kvicala', .6], baba: ['jira', 1.2], kralovna: ['hrdina', .7], zvonik: ['zvon', .5], obr: ['zvon', .45] },
  vyska: { svetlonos: 44, bludicka: 30, goblin: 36, prakac: 34, cepnik: 48, kusnik: 46, sliz: 28, slizek: 18, rudozrout: 42, hejkal: 74, saman: 42, mura: 40, kostlivec: 44, sliz_jantar: 28, ork: 54, havir: 48, krtek: 54, baba: 64, kralovna: 60, zvonik: 80, obr: 72 },

  enter(w) {
    S.hot = false; S.calm = 0; S.seen.clear(); S.gifts = []; S.flown = undefined;
    const { dul, patro, hloubka, biome } = w.place, plan = PLAN[w.id], pack = [], tough = toughness(w.game), deep = depth(dul ? hloubka : 1);
    w.spots('nepratele').forEach((spot, i) => {
      const who = [dul ? miner(w, spot) : (plan ? plan[i] : COUNTRY[biome])?.(w) ?? []].flat();
      who.forEach((kind, n) => {
        const [a, b] = spot.range ?? [spot.x - 160, spot.x + 160], x = n ? Math.max(a + 20, Math.min(b - 20, spot.x + (spot.x + 64 > b ? -64 : 64))) : spot.x;
        const e = w.enemy({ id: `${kind}.${w.id}-${i}${n ? 'b' : ''}`, kind, x, y: spot.y, range: spot.range }); if (!e) return;
        harden(e, tough); harden(e, deep); if (dul) e.tint = TINT[dul](patro) || null; if (!LONERS.has(kind)) pack.push(e);
      });
    });
    const boss = WARDENS[w.id], [hall] = w.spots('strazce'); if (boss && hall) { const e = w.enemy({ id: `${boss}.${w.id}-strazce`, kind: boss, x: hall.x, y: hall.y, range: hall.range }); if (e) harden(e, tough); }
    if (w.random() < data.vudce.sance && pack.length) crown(pack[Math.floor(w.random() * pack.length)]);
    S.song = null;
    if (w.id !== 'kruh') return;
    const [spot] = w.spots('magie'); w.mark({ id: 'kruh', x: spot.x, label: w.memo.osud ? 'Kamenný kruh' : 'Světlo, které nehřeje', icon: w.memo.osud ? 'hvezda' : 'otaznik', known: false });
    if (w.run.keep.magie && !knowsSpell(w.run, 'ticho')) STONES.forEach((x, n) => w.add({ id: `kamen-${n}`, kind: 'zpivajici', n, x, text: data.kameny.text }));
    if (w.memo.osud) return;
    if (w.today.porazen) lantern(w); else w.add({ id: 'svetlonos', kind: 'svetlonos', x: spot.x, facing: -1, text: 'Promluvit' });
  },
  leave(w) { if (S.hot) { S.hot = false; w.story.calm(); } },

  update(w, dt) {
    sing(w, dt);
    const { game } = w, p = game.player, man = w.prop('svetlonos');
    if (man) { man.facing = Math.sign(p.x - man.px) || man.facing; if (!w.today.mluvil && Math.abs(p.x - man.px) < data.dosah * .6 && p.onGround) this.meet(w); }
    for (const e of game.enemies) {                                     // okřikne hrdinu, když si ho všimne
      if (!e.awake || S.seen.has(e.id) || e.dead || e.system !== 'nestvury') continue; S.seen.add(e.id);
      const lines = data.pokrik[e.leader && ENEMIES[e.kind].defeat === 'knockout' ? 'vudce' : e.kind]; if (lines && !w.story.barkState && w.random() < .7) w.say(e.leader && lines === data.pokrik.vudce ? 'vudce' : e.kind, lines[Math.floor(w.random() * lines.length)], 1.6);
    }
    const fight = game.enemies.some(e => e.awake && !e.dead);           // hudba boje dozní až chvíli po něm
    if (fight) { S.hot = true; S.calm = 0; } else if (S.hot && (S.calm += dt) > 3) { S.hot = false; w.story.calm(); }
  },
  tick() { S.t += 1 / 60; if (S.flown !== undefined && (S.flown += 1 / 60) > 5) S.flown = undefined; for (const g of S.gifts) g.t += 1 / 60; S.gifts = S.gifts.filter(g => g.t < 1.1); },

  meet(w) { w.today.mluvil = true; w.game.player.facing = Math.sign((w.prop('svetlonos')?.px ?? 0) - w.game.player.x) || 1; w.talk('nestvury.kruh'); },
  use(w, prop) { if (prop.id === 'svetlonos') this.meet(w); if (prop.id === 'lucerna') w.talk('nestvury.lucerna'); if (prop.kind === 'zpivajici') touch(w, prop.n); },
  vars(w) { return { zna_kruh: Boolean(w.keep.kruh), magie: Boolean(w.run.keep.magie) }; },
  go(w, id) {
    const { story } = w;
    switch (id) {
      case '@nestvury_boj': case '@nestvury_znam': story.free(); w.keep.kruh = true; lampMan(w, id === '@nestvury_znam'); w.game.save(); return true;
      case '@nestvury_odejit': case '@nestvury_nechat': story.free(); return true;
      case '@nestvury_pustit': learnIt(w, 'pustil'); return true;
      case '@nestvury_vzit': learnIt(w, 'lucerna'); return true;
      case '@nestvury_gros': w.run.today.coins += 1; w.sound('world.coin.gain'); w.game.save(); story.free(); return true;
    }
    return false;
  },

  won(w, who) {
    const kind = kindOf(who); if (!OURS.has(kind)) return false;
    const at = w.game.enemies.find(e => e.id === who); const boss = at?.leader; w.story.reward(Math.round((data.xp[kind] ?? 0) * (boss ? data.vudce.xp : 1) * (w.place.dul && !ENEMIES[kind].warden ? depth(w.place.hloubka).xp : 1)));
    const got = (data.korist[kind] ?? []).filter(([, chance]) => w.random() < chance || boss && chance >= .2);
    for (const [id, , n] of got) { addMaterial(w.run, id, n, 1 + Math.floor(w.random() * 3)); if (at) S.gifts.push({ x: at.x, y: at.y - at.h / 2, t: -.15 * S.gifts.length, id }); }
    if (got.length) { w.story.later(.7, () => { w.sound('world.pickup'); if (!w.story.barkState && w.story.playing) w.say('mysl', got.map(([id, , n]) => `${MATERIALS[id].nazev}${n > 1 ? ` ${n}×` : ''}`).join(', '), 2); }); }
    if (who.endsWith('-strazce')) { const { dul, patro } = w.place; (w.run.keep.strazci ??= {})[`${dul}-${patro}`] = true; w.game.bus.emit('strazce.padl', { patro, dul, kind, x: at?.x, y: at?.y }); }
    if (LESSONS[kind]) w.story.later(2.4, () => pickUp(w, LESSONS[kind]));
    if (who === 'svetlonos.prvni') { w.today.porazen = true; w.story.later(2.3, () => { if (w.id !== 'kruh') return; lantern(w); w.talk('nestvury.lucerna'); }); }
    w.game.save(); return true;
  },
  /** Goblini i bandité berou groše, ne život. Bestie a kouzla zabíjejí. */
  lost(w, by) {
    const kind = kindOf(by); if (!OURS.has(kind)) return null;
    const goblins = GOBLINS.has(kind), { today } = w.run, lost = Math.ceil(visibleCoins(today) * data.lup[goblins ? 'goblini' : 'bandite']); today.coins -= lost;
    return { talk: `nestvury.${goblins ? 'okraden' : 'obran'}${lost ? '' : '_nic'}`, place: goblins ? w.id === 'plane' ? 'plane' : 'les' : 'plane', x: goblins ? w.id === 'plane' ? 300 : 90 : 1452 };
  },

  figure(easel, v) { if (v.kind === 'zpivajici') return stone(easel, v); if (v.kind !== 'bludicka') return false; drawLantern((x, y, c) => easel.put(x, y, c, 4), easel.wx(v.x), v.y - 13, S.t, .6); return true; },
  paint(easel, w, layer) {
    if (layer === 'back') { if (w.id === 'kruh' && !w.memo.osud) circleOnGround(easel, w); return; }
    const p = w.game.player;
    for (const g of S.gifts) { if (g.t < 0) continue; const k = Math.min(1, g.t / .9), e = k * k, x = easel.wx(g.x + (p.x - g.x) * e), y = g.y + (p.y - 18 - g.y) * e - Math.sin(k * Math.PI) * 26; easel.blit(materialPix(g.id), x - 9, y - 9); }
    if (S.flown !== undefined) { const [s] = w.spots('magie'), k = S.flown, x = easel.wx(s.x + 26 + Math.sin(k * 3) * (14 + k * 10)), y = s.y - 12 - k * k * 9; for (let i = 1; i < 9; i++) { const q = k - i * .05; if (q > 0) easel.put(easel.wx(s.x + 26 + Math.sin(q * 3) * (14 + q * 10)), s.y - 12 - q * q * 9, i < 4 ? C.X2 : C.X1, RAW); } easel.disc(x, y, 3, C.X1, RAW); easel.disc(x, y, 2, C.X2, RAW); easel.put(x, y, C.B5, RAW); }
  },
  lights(w) {
    const L = spellLights(w.game), man = w.prop('svetlonos') ?? w.prop('lucerna'); if (man) L.push({ x: man.px + (man.kind === 'bludicka' ? 0 : man.facing * 22), y: man.py - (man.kind === 'bludicka' ? 8 : 34), r: 60 });
    return L;
  },
};
// ---- zpívající kameny: zahrají čtyři tóny, hrdina je zopakuje ----
const STONES = [546, 648, 952, 1055], BEAT = .62;
function tone(w, n) { S.song.lit = n; S.song.glow = 1; w.game.bus.emit('kamen.ton', { n, x: STONES[n], y: w.ground(STONES[n]) }); w.story.sound('world.chime', { x: STONES[n], pitch: [.75, 1, 1.25, 1.5][n] }); }   // až bude kamen.ton hrát audio/, tenhle zvuk pryč
function touch(w, n) {
  const s = S.song; if (s?.playing !== undefined) return;
  if (!s) { const left = [0, 1, 2, 3], tune = []; while (left.length) tune.push(left.splice(Math.floor(w.random() * left.length), 1)[0]); S.song = { tune, done: 0, playing: -1.2, glow: 0, lit: n }; tone(w, n); w.say('mysl', w.today.kameny ? data.kameny.poslouchej : data.kameny.uvod, 2.4); if (!w.today.kameny) w.story.later(2.6, () => w.say('mysl', data.kameny.poslouchej, 2.6)); w.today.kameny = true; return; }
  tone(w, n);
  if (s.tune[s.done] !== n) { s.done = 0; s.playing = -1; w.say('mysl', data.kameny.spatne, 1.8); return; }
  if (++s.done < 4) return;
  S.song = null; for (let i = 0; i < 4; i++) w.remove(`kamen-${i}`); w.story.later(.7, () => pickUp(w, 'ticho'));
}
function sing(w, dt) {
  const s = S.song; if (!s) return; s.glow = Math.max(0, s.glow - dt / .55); if (s.playing === undefined) return;
  const before = Math.floor(s.playing / BEAT); s.playing += dt; const now = Math.floor(s.playing / BEAT);
  if (now !== before && now >= 0 && now < 4) tone(w, s.tune[now]); if (now >= 4) s.playing = undefined;
}
/** Znak na kameni. Každý jiný, aby šla melodie i přečíst: počet kruhů je výška tónu. */
function stone(easel, v) {
  const s = S.song, { n } = v.prop, on = s && s.lit === n ? s.glow : 0, x = easel.wx(v.x), y = v.y - 25, c = on > .15 ? C.X2 : C.X1;
  for (let r = 0; r <= n; r++) for (let a = 0; a < Math.PI * 2; a += .9 / (r * 3 + 3)) if (on > .15 || Math.sin(a * 5 + S.t + r) > -.2) easel.put(x + Math.cos(a) * (2 + r * 3), y + Math.sin(a) * (2 + r * 3), c, RAW);
  if (on) { const R = 14 + (1 - on) * 26; for (let a = 0; a < Math.PI * 2; a += .05) if (Math.sin(a * 8) > .8 - on * 1.8) easel.put(x + Math.cos(a) * R, y + Math.sin(a) * R * .8, on > .5 ? C.B5 : C.X2, RAW); }
  if (s && s.playing === undefined && s.tune.indexOf(n) < s.done) easel.disc(x, y, 2, C.X2, RAW);
  return true;
}
/** Nakreslený kruh, který ještě schne: znaky v trávě pomalu blednou a zase se rozsvěcují. */
function circleOnGround(easel, w) {
  const [s] = w.spots('magie'); for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, x = s.x + Math.cos(a) * 74, y = w.ground(x) + 3 + Math.sin(a) * 4; if (Math.sin(a * 7 + S.t) > -.4) easel.put(easel.wx(x), y, Math.sin(S.t * 2 + a * 3) > .2 ? C.X2 : C.X1, RAW); if (i % 6 === 0) { const h = 3 + Math.sin(S.t * 2.4 + i) * 3; easel.seg(easel.wx(x), y - 2, easel.wx(x), y - 2 - Math.max(0, h), C.X1, RAW); } }
}
