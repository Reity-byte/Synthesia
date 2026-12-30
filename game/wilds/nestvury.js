// Kdo venku číhá: goblini, bandité, bestie, a Světlonoš, u kterého hrdina poprvé potká magii.
// Čísla a texty design/nestvury.json, útoky core/data/wild.js, kresba art/monsters.js, art/bandits.js a art/spells.js.
import data from '../../design/nestvury.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { MONSTERS, drawLantern } from '../../art/monsters.js';
import { BANDITS } from '../../art/bandits.js';
import { spellLights } from '../../art/spells.js';
import { C } from '../../art/palette.js';
import { MATERIALS, addMaterial } from '../items/bag.js';
import { learnSpell } from '../magic.js';

const GOBLINS = new Set(['goblin', 'prakac', 'svetlonos']), OURS = new Set([...Object.keys(MONSTERS), ...Object.keys(BANDITS)]);
const RAW = 3, WOKE = 15;
/** Kdo stojí na kterém bodě. Funkce dostane svět a vrátí druh, nebo null. Bod bez řádku zůstane prázdný. */
const ANY = (...kinds) => w => kinds[Math.floor(w.random() * kinds.length)];
const PLAN = {
  plane: [ANY('sliz', 'sliz', null), ANY('goblin', 'sliz')],
  les: [ANY('goblin', 'prakac'), ANY('goblin', 'sliz'), w => w.minutes >= data.soumrak || w.minutes < 420 ? 'hejkal' : 'prakac'],
  kruh: [w => w.memo.osud ? 'goblin' : null, w => w.memo.osud ? ANY('prakac', 'sliz')(w) : null],     // dokud tam je Světlonoš, nikdo jiný si netroufne
  skaly: [() => 'cepnik', () => 'kusnik', ANY('cepnik', null)],
  stola: [ANY('sliz', 'goblin'), ANY('sliz', null), ANY('goblin', 'sliz'), ANY('sliz', 'goblin'), () => 'rudozrout', ANY('rudozrout', 'sliz')],
  doupe: [() => 'goblin', () => 'prakac', ANY('goblin', null), () => 'goblin', w => w.memo.osud ? 'svetlonos' : 'prakac'],
};
const S = { t: 0, calm: 0, hot: false, seen: new Set(), gifts: [] };
const kindOf = who => who.split('.')[0];

function lantern(w) { const [spot] = w.spots('magie'); w.add({ id: 'lucerna', kind: 'lucerna', x: spot.x + 26, text: 'Lucerna' }); }
function lampMan(w, stunned) {
  const [spot] = w.spots('magie'), from = w.prop('svetlonos'); w.remove('svetlonos');
  const e = w.enemy({ id: 'svetlonos.prvni', kind: 'svetlonos', x: from?.px ?? spot.x, range: [spot.x - 330, spot.x + 330] }); if (!e) return;
  e.facing = Math.sign(w.game.player.x - e.x) || -1; e.warning = { extra: .2, attacks: 3 }; if (stunned) e.staggerNow('sand', 2);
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
  hlasy: { svetlonos: ['kvicala', 1.35], bludicka: ['hrdina', 1.7], goblin: ['cvrcek', 1.4], prakac: ['cvrcek', 1.6], cepnik: ['jira', .9], kusnik: ['vrana', .85], hejkal: ['zvon', .6] },
  vyska: { svetlonos: 44, bludicka: 30, lucerna: 26, goblin: 36, prakac: 34, cepnik: 48, kusnik: 46, sliz: 28, slizek: 18, rudozrout: 42, hejkal: 74 },

  enter(w) {
    S.hot = false; S.calm = 0; S.seen.clear(); S.gifts = []; S.flown = undefined; const plan = PLAN[w.id] ?? [];
    w.spots('nepratele').forEach((spot, i) => { const kind = plan[i]?.(w); if (kind) w.enemy({ id: `${kind}.${w.id}-${i}`, kind, x: spot.x, y: spot.y, range: spot.range }); });
    if (w.id !== 'kruh') return;
    const [spot] = w.spots('magie'); w.mark({ id: 'kruh', x: spot.x, label: w.memo.osud ? 'Kamenný kruh' : 'Světlo, které nehřeje', icon: w.memo.osud ? 'hvezda' : 'otaznik', known: false });
    if (w.memo.osud) return;
    if (w.today.porazen) lantern(w); else w.add({ id: 'svetlonos', kind: 'svetlonos', x: spot.x, facing: -1, text: 'Promluvit' });
  },
  leave(w) { if (S.hot) { S.hot = false; w.story.calm(); } },

  update(w, dt) {
    const { game } = w, p = game.player, man = w.prop('svetlonos');
    if (man) { man.facing = Math.sign(p.x - man.px) || man.facing; if (!w.today.mluvil && Math.abs(p.x - man.px) < data.dosah * .6 && p.onGround) this.meet(w); }
    for (const e of game.enemies) {                                     // okřikne hrdinu, když si ho všimne
      if (!e.awake || S.seen.has(e.id) || e.dead || e.system !== 'nestvury') continue; S.seen.add(e.id);
      const lines = data.pokrik[e.kind]; if (lines && !w.story.barkState && w.random() < .7) w.say(e.kind, lines[Math.floor(w.random() * lines.length)], 1.6);
    }
    const fight = game.enemies.some(e => e.awake && !e.dead);           // hudba boje dozní až chvíli po něm
    if (fight) { S.hot = true; S.calm = 0; } else if (S.hot && (S.calm += dt) > 3) { S.hot = false; w.story.calm(); }
  },
  tick() { S.t += 1 / 60; if (S.flown !== undefined && (S.flown += 1 / 60) > 5) S.flown = undefined; for (const g of S.gifts) g.t += 1 / 60; S.gifts = S.gifts.filter(g => g.t < 1.1); },

  meet(w) { w.today.mluvil = true; w.game.player.facing = Math.sign((w.prop('svetlonos')?.px ?? 0) - w.game.player.x) || 1; w.talk('nestvury.kruh'); },
  use(w, prop) { if (prop.id === 'svetlonos') this.meet(w); if (prop.id === 'lucerna') w.talk('nestvury.lucerna'); },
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
    const at = w.game.enemies.find(e => e.id === who); w.story.reward(data.xp[kind] ?? 0);
    const got = (data.korist[kind] ?? []).filter(([, chance]) => w.random() < chance);
    for (const [id, , n] of got) { addMaterial(w.run, id, n, 1 + Math.floor(w.random() * 3)); if (at) S.gifts.push({ x: at.x, y: at.y - at.h / 2, t: -.15 * S.gifts.length, id }); }
    if (got.length) { w.story.later(.7, () => { w.sound('world.pickup'); if (!w.story.barkState && w.story.playing) w.say('mysl', got.map(([id, , n]) => `${MATERIALS[id].nazev}${n > 1 ? ` ${n}×` : ''}`).join(', '), 2); }); }
    if (who === 'svetlonos.prvni') { w.today.porazen = true; w.story.later(2.3, () => { if (w.id !== 'kruh') return; lantern(w); w.talk('nestvury.lucerna'); }); }
    w.game.save(); return true;
  },
  /** Goblini i bandité berou groše, ne život. Bestie a kouzla zabíjejí. */
  lost(w, by) {
    const kind = kindOf(by); if (!OURS.has(kind)) return null;
    const goblins = GOBLINS.has(kind), { today } = w.run, lost = Math.ceil(today.coins * data.lup[goblins ? 'goblini' : 'bandite']); today.coins -= lost;
    return { talk: `nestvury.${goblins ? 'okraden' : 'obran'}${lost ? '' : '_nic'}`, place: goblins ? w.id === 'plane' ? 'plane' : 'les' : 'plane', x: goblins ? w.id === 'plane' ? 300 : 90 : 1452 };
  },

  figure(easel, v) { if (v.kind !== 'lucerna') return false; drawLantern((x, y, c) => easel.put(x, y, c, 4), easel.wx(v.x), v.y - 13, S.t, .6); return true; },
  paint(easel, w, layer) {
    if (layer === 'back') { if (w.id === 'kruh' && !w.memo.osud) circleOnGround(easel, w); return; }
    const p = w.game.player;
    for (const g of S.gifts) { if (g.t < 0) continue; const k = Math.min(1, g.t / .9), e = k * k, x = easel.wx(g.x + (p.x - g.x) * e), y = g.y + (p.y - 18 - g.y) * e - Math.sin(k * Math.PI) * 26; const c = { krystal_many: C.X2, jantar: C.F3 }[g.id] ?? C.W5; easel.box(x - 2, y - 2, 5, 5, C.P1, RAW); easel.box(x - 1, y - 1, 3, 3, c, RAW); easel.put(x, y - 1, C.B5, RAW); }
    if (S.flown !== undefined) { const [s] = w.spots('magie'), k = S.flown, x = easel.wx(s.x + 26 + Math.sin(k * 3) * (14 + k * 10)), y = s.y - 12 - k * k * 9; for (let i = 1; i < 9; i++) { const q = k - i * .05; if (q > 0) easel.put(easel.wx(s.x + 26 + Math.sin(q * 3) * (14 + q * 10)), s.y - 12 - q * q * 9, i < 4 ? C.X2 : C.X1, RAW); } easel.disc(x, y, 3, C.X1, RAW); easel.disc(x, y, 2, C.X2, RAW); easel.put(x, y, C.B5, RAW); }
  },
  lights(w) {
    const L = spellLights(w.game), man = w.prop('svetlonos') ?? w.prop('lucerna'); if (man) L.push({ x: man.px + (man.kind === 'lucerna' ? 0 : man.facing * 22), y: man.py - (man.kind === 'lucerna' ? 8 : 34), r: 60 });
    return L;
  },
};
/** Nakreslený kruh, který ještě schne: znaky v trávě pomalu blednou a zase se rozsvěcují. */
function circleOnGround(easel, w) {
  const [s] = w.spots('magie'); for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, x = s.x + Math.cos(a) * 74, y = w.ground(x) + 3 + Math.sin(a) * 4; if (Math.sin(a * 7 + S.t) > -.4) easel.put(easel.wx(x), y, Math.sin(S.t * 2 + a * 3) > .2 ? C.X2 : C.X1, RAW); if (i % 6 === 0) { const h = 3 + Math.sin(S.t * 2.4 + i) * 3; easel.seg(easel.wx(x), y - 2, easel.wx(x), y - 2 - Math.max(0, h), C.X1, RAW); } }
}
