import { ARENA_MOVES } from './arena.js';
import { WILD_MOVES } from './wild.js';
import { SCHOOL_MOVES } from './schools.js';
import { WEAPON_MOVES } from './weapons.js';
import { FINALE_MOVES } from './finales.js';
import { RADA_MOVES } from './rada.js';

/*
 * Attacks. Times in seconds, distances in px, box relative to the feet, facing right.
 *   startup / active / recovery   phase lengths
 *   box {x,y,w,h}    x = distance from body centre to the near edge, y = top edge (negative = up)
 *   damage, poise    poise wears down the target's composure; at zero it staggers
 *   lunge            forward speed when startup ends; magnet stops it at the target
 *   knock [x,y]      target's speed after the hit
 *   stun             target's hurt time          hitstop   freeze on contact
 *   cancel           seconds into recovery after which another attack may start
 *   next             follow-up on the next light press
 *   guardDamage      what blocking costs         unblockable   only a dodge avoids it
 *   armor            hits do not interrupt the attacker until its poise breaks; true = all along,
 *                    0..1 = from that share of the wind-up (before it, a quick punch still stops it)
 *   run              keeps moving at this speed during active (stops on a wall or a hit unless keepGoing)
 *   hits, again      several blows in one attack; `again` = wind-up of each next one;
 *                    the n-th is shown as anim name + n (klovnuti2)
 *   feint            share of the startup (s) that is a bluff: hop back, then the real blow
 *   swoop            leaps onto the nearest post at leapAt (takes leapTime), dives at the hero at this speed
 *   wave             sends a ground wave both ways at this speed (the blow itself has no box)
 *   vault            a swoop that never uses a post: straight up, then down at the hero
 *   throw            { kind, speed, damage, poise } throws a thing instead of striking; parried, it flies back and does this
 *   through          one well-timed dodge avoids the whole blow, even when it lasts longer than the dodge
 *   ringsBell        brings down a hanging bell above      wallStagger   after running into a wall
 */
export const MOVES = {
  ...WEAPON_MOVES,
  ...SCHOOL_MOVES,
  ...FINALE_MOVES,
  ...RADA_MOVES,

  light1:    { startup: 0.055, active: 0.07, recovery: 0.17, cancel: 0.03, box: { x: 4, y: -23, w: 21, h: 13 },
               damage: 6, poise: 9, lunge: 95, knock: [50, 0], stun: 0.24, hitstop: 0.045, next: 'light2' },
  light2:    { startup: 0.06, active: 0.07, recovery: 0.19, cancel: 0.04, box: { x: 4, y: -25, w: 23, h: 14 },
               damage: 7, poise: 10, lunge: 115, knock: [60, 0], stun: 0.27, hitstop: 0.055, next: 'light3' },
  light3:    { startup: 0.10, active: 0.09, recovery: 0.27, cancel: 0.16, box: { x: 3, y: -22, w: 29, h: 16 },
               damage: 12, poise: 18, lunge: 160, knock: [210, -110], stun: 0.42, hitstop: 0.09 },
  dashLight: { startup: 0.04, active: 0.10, recovery: 0.20, cancel: 0.05, box: { x: 2, y: -20, w: 27, h: 16 },
               damage: 9, poise: 14, lunge: 230, knock: [120, -40], stun: 0.32, hitstop: 0.07, next: 'light2' },
  airLight:  { startup: 0.05, active: 0.11, recovery: 0.12, cancel: 0.02, box: { x: 1, y: -20, w: 25, h: 21 },
               damage: 6, poise: 7, knock: [45, -45], stun: 0.2, hitstop: 0.05, hover: -95 },
  // Numbers at zero charge; the game scales damage, poise, knock and hitstop up to chargeScale.
  heavy:     { startup: 0.07, active: 0.10, recovery: 0.30, cancel: 0.20, box: { x: 2, y: -26, w: 32, h: 20 },
               damage: 13, poise: 24, lunge: 190, knock: [190, -90], stun: 0.40, hitstop: 0.09, chargeScale: 2.1 },
  slam:      { startup: 0.13, active: 0.09, recovery: 0.24, cancel: 0.14, box: { x: -28, y: -16, w: 56, h: 18 },
               damage: 14, poise: 26, knock: [130, -170], stun: 0.40, hitstop: 0.09, dive: 440 },

  jab:       { startup: 0.36, active: 0.08, recovery: 0.26, box: { x: 5, y: -26, w: 24, h: 14 },
               damage: 11, guardDamage: 18, lunge: 120, knock: [130, -50], stun: 0.24, hitstop: 0.06, armor: 0.45, chain: 'cross', chainChance: 0.55 },
  cross:     { startup: 0.24, active: 0.09, recovery: 0.44, box: { x: 5, y: -27, w: 28, h: 15 },
               damage: 15, guardDamage: 24, lunge: 190, knock: [180, -70], stun: 0.28, hitstop: 0.07, armor: 0.3 },
  haymaker:  { startup: 0.68, active: 0.11, recovery: 0.60, box: { x: 2, y: -34, w: 36, h: 32 },
               damage: 26, guardDamage: 55, lunge: 210, knock: [270, -140], stun: 0.38, hitstop: 0.12, armor: true, telegraph: 'heavy' },
  charge:    { startup: 0.62, active: 0.85, recovery: 0.50, box: { x: -2, y: -28, w: 16, h: 27 },
               damage: 18, run: 265, knock: [260, -170], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },

  // --- Ohrada: ids, damage and most times come from design/prvni-cast.json, some wind-ups from art/foes.js ---
  // Jíra Špalek
  lopata:    { startup: 0.65, active: 0.12, recovery: 0.70, box: { x: 4, y: -34, w: 34, h: 26 },
               damage: 14, guardDamage: 28, lunge: 150, knock: [210, -90], stun: 0.32, hitstop: 0.09, armor: 0.5,
               chain: 'beran', chainChance: 1, chainBelow: 0.4 },
  beran:     { startup: 0.80, active: 0.75, recovery: 1.10, box: { x: -2, y: -26, w: 18, h: 25 },
               damage: 20, guardDamage: 45, run: 270, knock: [270, -160], stun: 0.42, hitstop: 0.11, armor: true,
               telegraph: 'heavy', wallStagger: 1.5 },
  objeti:    { startup: 0.55, active: 0.15, recovery: 0.80, box: { x: 0, y: -30, w: 26, h: 28 },
               damage: 10, lunge: 90, knock: [150, -110], stun: 0.45, hitstop: 0.08, armor: 0.6, unblockable: true, telegraph: 'unblockable' },
  // Vrána
  klovnuti:  { startup: 0.45, active: 0.08, recovery: 0.35, hits: 2, again: 0.25, box: { x: 4, y: -24, w: 26, h: 12 },
               damage: 8, guardDamage: 14, lunge: 170, knock: [80, -20], stun: 0.2, hitstop: 0.05, armor: 0.7 },
  slet:      { startup: 0.80, active: 0.60, recovery: 0.80, swoop: 380, leapAt: 0.30, leapTime: 0.30, box: { x: -6, y: -20, w: 24, h: 24 },
               damage: 14, guardDamage: 30, knock: [200, -90], stun: 0.34, hitstop: 0.09, telegraph: 'heavy' },
  finta:     { startup: 0.70, feint: 0.40, active: 0.10, recovery: 0.50, box: { x: 4, y: -12, w: 30, h: 11 },
               damage: 10, guardDamage: 22, lunge: 340, knock: [160, -50], stun: 0.28, hitstop: 0.07, armor: 0.75 },
  // Vavřinec Zvon
  srdce:     { startup: 0.70, active: 0.12, recovery: 1.30, box: { x: 6, y: -44, w: 40, h: 44 },
               damage: 26, lunge: 60, knock: [230, -160], stun: 0.42, hitstop: 0.14, armor: true, unblockable: true,
               telegraph: 'unblockable', ringsBell: true },
  rozmach:   { startup: 0.55, active: 0.20, recovery: 0.70, box: { x: 2, y: -15, w: 56, h: 13 },
               damage: 20, guardDamage: 36, lunge: 80, knock: [210, -110], stun: 0.36, hitstop: 0.10, armor: 0.4 },
  kopanec:   { startup: 0.48, active: 0.08, recovery: 0.45, box: { x: 4, y: -24, w: 24, h: 18 },
               damage: 12, guardDamage: 20, lunge: 60, knock: [230, -70], stun: 0.28, hitstop: 0.07, armor: 0.4 },
  uder_na_zvon: { startup: 0.90, active: 0.15, recovery: 0.90, wave: 260, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 18, knock: [130, -190], stun: 0.36, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  retez:     { startup: 0.60, active: 0.70, recovery: 1.00, run: 105, keepGoing: true, through: true, box: { x: -46, y: -30, w: 92, h: 24 },
               damage: 16, guardDamage: 34, knock: [220, -100], stun: 0.34, hitstop: 0.09, armor: true, telegraph: 'heavy' },

  // --- Vyzyvatelé ---
  // Matouš Bidlo: dlouhé bidlo, slabý zblízka
  bodnuti:   { startup: 0.56, active: 0.12, recovery: 0.55, box: { x: 14, y: -26, w: 58, h: 9 },
               damage: 13, guardDamage: 24, lunge: 70, knock: [220, -50], stun: 0.28, hitstop: 0.07, armor: 0.5 },
  podmet:    { startup: 0.62, active: 0.16, recovery: 0.65, box: { x: 0, y: -11, w: 62, h: 10 },
               damage: 15, guardDamage: 30, knock: [120, -170], stun: 0.36, hitstop: 0.08, armor: 0.4 },
  preskok:   { startup: 0.95, active: 0.60, recovery: 0.85, vault: true, swoop: 360, leapAt: 0.42, leapTime: 0.30, box: { x: -8, y: -18, w: 28, h: 20 },
               damage: 18, guardDamage: 38, knock: [230, -120], stun: 0.38, hitstop: 0.10, armor: true, telegraph: 'heavy' },
  // Rozárka Jiskra: kuželky, které jde vrátit, oheň, který krýt nejde
  kuzelky:   { startup: 0.70, active: 0.06, recovery: 0.60, hits: 3, again: 0.34, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 9, guardDamage: 14, knock: [90, -40], stun: 0.22, hitstop: 0.05, throw: { kind: 'kuzelka', speed: 215, damage: 16, poise: 34 } },
  ohen:      { startup: 0.80, active: 0.40, recovery: 0.90, through: true, box: { x: 6, y: -36, w: 56, h: 34 },
               damage: 20, knock: [200, -90], stun: 0.38, hitstop: 0.08, armor: 0.5, unblockable: true, telegraph: 'unblockable' },
  hvezda:    { startup: 0.52, active: 0.62, recovery: 0.60, run: 225, keepGoing: true, through: true, box: { x: -14, y: -32, w: 28, h: 31 },
               damage: 13, guardDamage: 26, knock: [170, -130], stun: 0.30, hitstop: 0.07, armor: 0.6, telegraph: 'heavy' },
  // Bořek z Prázdné Lhoty: štít, meč a klání bez koně
  sek:       { startup: 0.72, active: 0.12, recovery: 1.00, box: { x: 4, y: -46, w: 40, h: 46 },
               damage: 22, guardDamage: 46, lunge: 80, knock: [210, -130], stun: 0.38, hitstop: 0.11, armor: true, telegraph: 'heavy' },
  stit:      { startup: 0.44, active: 0.10, recovery: 0.50, box: { x: 4, y: -32, w: 26, h: 26 },
               damage: 11, guardDamage: 34, lunge: 170, knock: [270, -60], stun: 0.34, hitstop: 0.08, armor: true, chain: 'klani', chainChance: 0.4 },
  klani:     { startup: 0.85, active: 1.10, recovery: 0.90, box: { x: 2, y: -28, w: 36, h: 14 },
               damage: 22, run: 285, knock: [280, -170], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true,
               telegraph: 'unblockable', wallStagger: 1.6 },
  vir:       { startup: 0.62, active: 0.62, recovery: 0.95, run: 95, keepGoing: true, through: true, box: { x: -44, y: -30, w: 88, h: 18 },
               damage: 17, guardDamage: 34, knock: [220, -100], stun: 0.34, hitstop: 0.09, armor: true, telegraph: 'heavy' },
  // --- Venek: goblini, bandité, bestie ---
  ...WILD_MOVES,
  // --- Kolbiště ve velkém městě ---
  ...ARENA_MOVES,
};
