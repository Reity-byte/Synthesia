/*
 * Who lives outside the town. Same rules as enemies.js and moves.js, both files spread these tables in.
 * Those who rob (goblins, bandits) only knock the hero out; beasts and magic kill.
 * New keys:
 *   enemy.nestvura true = a monster, holy weapons hurt it more
 *   enemy.sight     how far it notices the hero (220 when missing)
 *   enemy.splits    { kind, count }: what crawls out of it when it falls
 *   enemy.fly       how high above the hero it hangs; falls when staggered and rests on the ground after a dive
 *   enemy.rises     { after, hp }: falls apart once and gets up `after` s later, unless the heap is struck
 *   enemy.bursts    { move, delay, w, h }: what is left of it bursts, among its own as well
 *   move.blink      { at, behind }: vanishes that far into the wind-up and stands behind the hero
 *   move.sigil      { kind, delay, count, gap, w, h }: marks the ground under the hero, `delay` s later it strikes there
 *   move.throw.y    height it is thrown from      move.throw.gravity   0 = flies straight
 */
import { DEEP_ENEMIES, DEEP_MOVES } from './deep.js';
import { CULT_ENEMIES, CULT_MOVES } from './cult.js';
export const WILD_ENEMIES = {
  ...DEEP_ENEMIES, ...CULT_ENEMIES,
  // --- goblini: krámy ukradené lidem, hrnec místo přilby ---
  goblin: {
    name: 'Goblin Hrnec', nestvura: true, w: 14, h: 23, hp: 96, poise: 54, poiseRegen: 8, stagger: 1.1, defeat: 'knockout',
    walk: 74, run: 138, spacing: 44, think: [0.25, 0.6], patience: 3, counter: 'escape', coins: 3, jump: 335,
    attacks: [
      { move: 'sekacek', range: [0, 27], weight: 5, cooldown: 0.4 },
      { move: 'kotoul', range: [44, 176], weight: 4, cooldown: 3.2 },
    ],
  },
  prakac: {
    name: 'Goblin Prakáč', nestvura: true, w: 13, h: 22, hp: 66, poise: 38, poiseRegen: 8, stagger: 1.2, defeat: 'knockout', sight: 300,
    walk: 82, run: 140, spacing: 150, think: [0.5, 1], patience: 2, counter: 'escape', coins: 3, jump: 335,
    attacks: [
      { move: 'kamen', range: [60, 290], weight: 5, cooldown: 1.6, anyHeight: true },
      { move: 'hlavicka', range: [0, 18], weight: 4, cooldown: 1 },
    ],
  },
  svetlonos: {
    name: 'Světlonoš', nestvura: true, w: 16, h: 28, hp: 210, poise: 105, poiseRegen: 9, stagger: 1.4, defeat: 'death', sight: 320,
    walk: 56, run: 96, spacing: 118, think: [0.5, 0.95], patience: 5, counter: 'escape', steadfast: true, coins: 8, jump: null,
    phases: [{ below: 0.5, pause: 0.8, opener: 'kruh' }],
    attacks: [
      { move: 'bludicky', range: [50, 300], weight: 5, cooldown: 2, anyHeight: true },
      { move: 'kruh', range: [30, 260], weight: 4, cooldown: 3.4, anyHeight: true },
      { move: 'lucerna', range: [0, 31], weight: 5, cooldown: 0.8 },
    ],
  },
  saman: {
    name: 'Skřetí šaman', nestvura: true, w: 15, h: 27, hp: 240, poise: 105, poiseRegen: 9, stagger: 1.3, defeat: 'knockout', sight: 320,
    walk: 60, run: 104, spacing: 126, think: [0.45, 0.9], patience: 4, counter: 'escape', steadfast: true, coins: 10, jump: null,
    phases: [{ below: 0.5, pause: 0.8, opener: 'zablesk' }],
    attacks: [
      { move: 'trojhlas', range: [40, 280], weight: 4, cooldown: 3.6, anyHeight: true },
      { move: 'zablesk', range: [60, 260], weight: 5, cooldown: 3 },
      { move: 'hul', range: [0, 31], weight: 5, cooldown: 0.8 },
    ],
  },
  // --- bandité ---
  cepnik: {
    name: 'Vyhnaný sedlák', w: 18, h: 34, hp: 185, poise: 125, poiseRegen: 9, stagger: 1.3, defeat: 'knockout',
    walk: 52, run: 94, spacing: 56, think: [0.4, 0.8], patience: null, steadfast: true, perch: 'mlaceni', coins: 7, jump: null,
    attacks: [
      { move: 'cep', range: [10, 39], weight: 5, cooldown: 0.8 },
      { move: 'mlaceni', range: [0, 38], weight: 4, cooldown: 2 },
    ],
  },
  kusnik: {
    name: 'Zběh s kuší', w: 14, h: 32, hp: 105, poise: 70, poiseRegen: 9, stagger: 1.2, defeat: 'knockout', sight: 330,
    walk: 70, run: 126, spacing: 170, think: [0.5, 0.9], patience: 3, counter: 'escape', coins: 9, jump: null,
    attacks: [
      { move: 'sipka', range: [54, 320], weight: 5, cooldown: 1.8, anyHeight: true },
      { move: 'pazba', range: [0, 25], weight: 5, cooldown: 0.8 },
    ],
  },
  // --- bestie ---
  sliz: {
    name: 'Sliz', nestvura: true, w: 26, h: 20, hp: 145, poise: 95, poiseRegen: 8, stagger: 1.3, defeat: 'death', splits: { kind: 'slizek', count: 2 },
    walk: 40, run: 74, spacing: 40, think: [0.5, 1], patience: null, steadfast: true, coins: 4, jump: null,
    attacks: [
      { move: 'chapadlo', range: [0, 34], weight: 5, cooldown: 0.8 },
      { move: 'placnuti', range: [20, 170], weight: 4, cooldown: 3 },
    ],
  },
  slizek: {
    name: 'Slizek', nestvura: true, w: 14, h: 12, hp: 24, poise: 18, poiseRegen: 8, stagger: 1, defeat: 'death',
    walk: 52, run: 96, spacing: 34, think: [0.7, 1.3], patience: null, coins: 0, jump: null,
    attacks: [{ move: 'skocek', range: [0, 120], weight: 1, cooldown: 1.6 }],
  },
  sliz_jantar: {
    name: 'Jantarový sliz', nestvura: true, w: 28, h: 22, hp: 190, poise: 130, poiseRegen: 8, stagger: 1.4, defeat: 'death',
    bursts: { move: 'vybuch', delay: 0.95, w: 92, h: 58 },
    walk: 28, run: 52, spacing: 40, think: [0.6, 1.1], patience: null, steadfast: true, coins: 6, jump: null,
    attacks: [
      { move: 'chapadlo', range: [0, 34], weight: 5, cooldown: 0.8 },
      { move: 'placnuti', range: [20, 170], weight: 3, cooldown: 3.4 },
    ],
  },
  mura: {
    name: 'Noční můra', nestvura: true, w: 22, h: 20, hp: 84, poise: 46, poiseRegen: 8, stagger: 1.5, defeat: 'death', sight: 260, fly: 58, airFall: 1.3,
    walk: 58, run: 118, spacing: 64, think: [0.5, 1], patience: null, coins: 0, jump: null,
    attacks: [
      { move: 'strmhlav', range: [0, 190], weight: 5, cooldown: 1.6, anyHeight: true },
      { move: 'prach', range: [30, 220], weight: 4, cooldown: 2.8, anyHeight: true },
    ],
  },
  kostlivec: {
    name: 'Kostlivec', nestvura: true, w: 15, h: 32, hp: 150, poise: 125, poiseRegen: 12, stagger: 1.1, defeat: 'death', steadfast: true, rises: { after: 2.6, hp: 0.5 },
    walk: 54, run: 92, spacing: 48, think: [0.4, 0.8], patience: null, coins: 0, jump: null,
    attacks: [
      { move: 'rez', range: [0, 35], weight: 5, cooldown: 0.5 },
      { move: 'vypad', range: [36, 96], weight: 4, cooldown: 2 },
    ],
  },
  rudozrout: {
    name: 'Rudožrout', nestvura: true, w: 34, h: 25, hp: 300, poise: 150, poiseRegen: 9, stagger: 1.5, defeat: 'death',
    walk: 42, run: 78, spacing: 48, think: [0.5, 0.9], patience: null, steadfast: true, coins: 0, jump: null,
    turn: 0.55, shield: { max: 95, regen: 10, stun: 1.7 },
    phases: [{ below: 0.45, pause: 0.75, opener: 'valeni' }],
    attacks: [
      { move: 'chramst', range: [0, 26], weight: 5, cooldown: 0.6 },
      { move: 'valeni', range: [50, 320], weight: 4, cooldown: 4.5 },
      { move: 'krystaly', range: [20, 260], weight: 4, cooldown: 4 },
    ],
  },
  hejkal: {
    name: 'Hejkal', nestvura: true, w: 26, h: 54, hp: 520, poise: 175, poiseRegen: 9, stagger: 1.5, defeat: 'death', sight: 280,
    walk: 48, run: 104, spacing: 56, think: [0.5, 0.95], patience: null, steadfast: true, perch: 'drapanec', coins: 0, jump: null, burst: 0.3,
    turn: 0.3, phases: [{ below: 0.5, pause: 0.75, opener: 'koreny' }],
    attacks: [
      { move: 'drapanec', range: [0, 44], weight: 5, cooldown: 0.4 },
      { move: 'hejkani', range: [0, 84], weight: 4, cooldown: 4.5 },
      { move: 'koreny', range: [40, 280], weight: 4, cooldown: 4, anyHeight: true },
    ],
  },
};

export const WILD_MOVES = {
  ...DEEP_MOVES, ...CULT_MOVES,
  // Goblin Hrnec: výskok se sekáčkem, a kotoul schovaný v hrnci
  sekacek:   { startup: 0.50, active: 0.10, recovery: 0.55, box: { x: 1, y: -30, w: 27, h: 28 },
               damage: 12, guardDamage: 20, lunge: 150, knock: [140, -60], stun: 0.26, hitstop: 0.06, armor: 0.8 },
  kotoul:    { startup: 0.64, active: 0.80, recovery: 0.70, run: 225, box: { x: -9, y: -18, w: 18, h: 18 },
               damage: 14, guardDamage: 28, knock: [190, -130], stun: 0.32, hitstop: 0.08, armor: true, telegraph: 'heavy', wallStagger: 1.6 },
  // Prakáč
  kamen:     { startup: 0.80, active: 0.06, recovery: 0.55, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 9, guardDamage: 14, knock: [100, -40], stun: 0.22, hitstop: 0.05, throw: { kind: 'kamen', speed: 250, y: 24, damage: 22, poise: 40 } },
  hlavicka:  { startup: 0.44, active: 0.08, recovery: 0.55, box: { x: 2, y: -22, w: 20, h: 14 },
               damage: 6, guardDamage: 12, lunge: 120, knock: [200, -60], stun: 0.24, hitstop: 0.06 },
  // Světlonoš: první kouzla, která hrdina uvidí
  bludicky:  { startup: 0.78, active: 0.06, recovery: 0.70, hits: 2, again: 0.42, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 11, guardDamage: 18, knock: [110, -50], stun: 0.26, hitstop: 0.06, throw: { kind: 'bludicka', speed: 185, y: 34, gravity: 0, damage: 30, poise: 45 } },
  kruh:      { startup: 0.70, active: 0.10, recovery: 0.90, sigil: { kind: 'kruh', delay: 0.72, count: 1, gap: 0, w: 46, h: 74 }, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 20, knock: [60, -230], stun: 0.42, hitstop: 0.10, armor: 0.5, unblockable: true, telegraph: 'unblockable' },
  lucerna:   { startup: 0.58, active: 0.14, recovery: 0.75, box: { x: 2, y: -34, w: 38, h: 32 },
               damage: 14, guardDamage: 30, lunge: 90, knock: [200, -90], stun: 0.32, hitstop: 0.09, armor: 0.5, telegraph: 'heavy' },
  // Skřetí šaman: zmizí v záblesku a stojí za zády, tři znamení po sobě, hůl se zvonci
  zablesk:   { startup: 1.12, active: 0.12, recovery: 0.95, blink: { at: 0.46, behind: 27 }, box: { x: 0, y: -34, w: 36, h: 34 },
               damage: 16, guardDamage: 30, knock: [200, -110], stun: 0.34, hitstop: 0.09, armor: 0.7, telegraph: 'heavy' },
  trojhlas:  { startup: 0.80, active: 0.10, recovery: 1.00, sigil: { kind: 'kruh', delay: 0.62, count: 3, gap: 76, w: 42, h: 70, stagger: 0.3 }, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 17, knock: [60, -220], stun: 0.38, hitstop: 0.09, armor: 0.5, unblockable: true, telegraph: 'unblockable' },
  hul:       { startup: 0.52, active: 0.10, recovery: 0.65, box: { x: 1, y: -36, w: 33, h: 34 },
               damage: 12, guardDamage: 22, lunge: 90, knock: [210, -70], stun: 0.28, hitstop: 0.07 },
  // Vyhnaný sedlák: cep
  cep:       { startup: 0.78, active: 0.13, recovery: 0.95, box: { x: 8, y: -50, w: 48, h: 50 },
               damage: 20, guardDamage: 44, lunge: 60, knock: [190, -130], stun: 0.38, hitstop: 0.11, armor: 0.5, telegraph: 'heavy' },
  mlaceni:   { startup: 0.60, active: 0.10, recovery: 0.70, hits: 3, again: 0.34, box: { x: 2, y: -15, w: 44, h: 14 },
               damage: 8, guardDamage: 15, lunge: 80, knock: [70, -40], stun: 0.20, hitstop: 0.05, armor: 0.4 },
  // Zběh s kuší
  sipka:     { startup: 0.95, active: 0.05, recovery: 0.95, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 14, guardDamage: 26, knock: [170, -40], stun: 0.28, hitstop: 0.07, throw: { kind: 'sipka', speed: 400, y: 24, gravity: 40, damage: 36, poise: 60 } },
  pazba:     { startup: 0.46, active: 0.09, recovery: 0.60, box: { x: 3, y: -30, w: 26, h: 18 },
               damage: 10, guardDamage: 20, lunge: 110, knock: [250, -60], stun: 0.28, hitstop: 0.07, armor: 0.7 },
  // Sliz
  chapadlo:  { startup: 0.62, active: 0.14, recovery: 0.70, box: { x: 8, y: -18, w: 48, h: 14 },
               damage: 14, guardDamage: 24, knock: [150, -60], stun: 0.28, hitstop: 0.07, armor: 0.5 },
  placnuti:  { startup: 0.90, active: 0.60, recovery: 0.90, vault: true, swoop: 330, leapAt: 0.42, leapTime: 0.30, box: { x: -17, y: -18, w: 34, h: 19 },
               damage: 16, guardDamage: 34, knock: [180, -120], stun: 0.36, hitstop: 0.09, armor: true, telegraph: 'heavy' },
  skocek:    { startup: 0.66, active: 0.50, recovery: 0.60, vault: true, swoop: 270, leapAt: 0.30, leapTime: 0.26, box: { x: -8, y: -12, w: 16, h: 13 },
               damage: 6, guardDamage: 10, knock: [90, -50], stun: 0.20, hitstop: 0.04 },
  vybuch:    { startup: 0.1, active: 0.12, recovery: 0.1, box: { x: 0, y: 0, w: 0, h: 0 }, dive: 1,
               damage: 24, poise: 130, knock: [260, -170], stun: 0.42, hitstop: 0.11, unblockable: true },
  // Noční můra: složí křídla a padá, nebo setřepe prach
  strmhlav:  { startup: 0.86, active: 0.70, recovery: 1.05, swoop: 340, box: { x: -13, y: -20, w: 26, h: 22 },
               damage: 14, guardDamage: 26, knock: [150, -110], stun: 0.30, hitstop: 0.08, telegraph: 'heavy' },
  prach:     { startup: 0.84, active: 0.06, recovery: 0.60, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 10, guardDamage: 16, knock: [70, -40], stun: 0.34, hitstop: 0.05, throw: { kind: 'prach', speed: 105, y: 8, gravity: 0, damage: 20, poise: 40 } },
  // Kostlivec
  rez:       { startup: 0.56, active: 0.10, recovery: 0.60, box: { x: 2, y: -38, w: 36, h: 34 },
               damage: 14, guardDamage: 24, lunge: 110, knock: [150, -60], stun: 0.28, hitstop: 0.07 },
  vypad:     { startup: 0.78, active: 0.24, recovery: 0.85, box: { x: 4, y: -26, w: 40, h: 12 },
               damage: 17, guardDamage: 32, lunge: 330, knock: [210, -70], stun: 0.32, hitstop: 0.08, armor: 0.7, telegraph: 'heavy' },
  // Rudožrout: krunýř z rudy, zepředu ho nerozbiješ
  chramst:   { startup: 0.54, active: 0.10, recovery: 0.70, box: { x: 12, y: -26, w: 30, h: 24 },
               damage: 15, guardDamage: 32, lunge: 130, knock: [200, -80], stun: 0.34, hitstop: 0.09, armor: true },
  valeni:    { startup: 0.85, active: 1.20, recovery: 0.80, run: 265, box: { x: -17, y: -27, w: 34, h: 27 },
               damage: 22, knock: [260, -190], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 2.2 },
  krystaly:  { startup: 0.80, active: 0.12, recovery: 0.90, wave: 215, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 15, knock: [120, -190], stun: 0.34, hitstop: 0.08, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Hejkal
  drapanec:  { startup: 0.62, active: 0.14, recovery: 0.75, box: { x: 4, y: -44, w: 54, h: 40 },
               damage: 19, guardDamage: 38, lunge: 90, knock: [220, -100], stun: 0.36, hitstop: 0.10, armor: 0.4 },
  hejkani:   { startup: 1.00, active: 0.45, recovery: 1.10, through: true, box: { x: 6, y: -62, w: 104, h: 62 },
               damage: 21, knock: [330, -120], stun: 0.42, hitstop: 0.08, armor: true, unblockable: true, telegraph: 'unblockable' },
  koreny:    { startup: 0.80, active: 0.12, recovery: 1.00, sigil: { kind: 'koreny', delay: 0.66, count: 3, gap: 78, w: 28, h: 52, stagger: 0.16 }, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 17, knock: [80, -240], stun: 0.40, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
};
