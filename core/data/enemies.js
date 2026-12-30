/*
 * Enemies that share the brawler brain (src/enemy.js).
 *   attacks   range [min,max] from body to body, weight = how often, cooldown in s
 *   think     [min,max] s of footwork between attacks
 *   patience  hits in a row it takes before it answers with an armoured counter (null = never)
 *   defeat    'knockout' = losing to it only knocks the hero out; anything else kills
 *   enrage    below this share of health everything runs `rate` times faster
 *   perch     move that shakes a hero down from a post   jump   null = never jumps after the hero
 *   hops      moves around on posts          airFall   s on the ground when hit out of its own leap
 *   steadfast hits never make it flinch, only a broken poise does
 *   counter   a move, or 'escape' = leaps away
 *   burst     chance of a second attack straight after the first
 *   phases    [{ below, pause, opener }]: share of health, multiplier of pauses, first move of the phase
 *   attacks[].below / phase / anyHeight   only under this health / from this phase / also from a post
 */
export const ENEMIES = {
  brawler: {
    name: 'Rváč', w: 16, h: 30, hp: 150, poise: 72, poiseRegen: 9, stagger: 1.25,
    walk: 62, run: 112, spacing: 46, think: [0.35, 0.95], patience: 4, counter: 'haymaker',
    enrage: { below: 0.4, rate: 1.2 }, coins: 5, jump: 335,
    attacks: [
      { move: 'jab', range: [0, 42], weight: 5, cooldown: 0 },
      { move: 'haymaker', range: [0, 52], weight: 2, cooldown: 3 },
      { move: 'charge', range: [70, 260], weight: 3, cooldown: 5 },
    ],
  },
  jira: {
    name: 'Jíra Špalek', w: 20, h: 32, hp: 140, poise: 130, poiseRegen: 9, stagger: 1.2, defeat: 'knockout',
    walk: 48, run: 88, spacing: 40, think: [0.4, 0.8], patience: null, steadfast: true, perch: 'lopata', coins: 6, jump: null,
    attacks: [
      { move: 'lopata', range: [0, 44], weight: 4, cooldown: 0 },
      { move: 'objeti', range: [0, 20], weight: 3, cooldown: 3 },
      { move: 'beran', range: [60, 230], weight: 4, cooldown: 3.5 },
    ],
  },
  vrana: {
    name: 'Vrána', w: 14, h: 28, hp: 190, poise: 115, poiseRegen: 10, stagger: 1.0, defeat: 'knockout',
    walk: 95, run: 165, spacing: 84, think: [0.2, 0.5], patience: 5, counter: 'escape', coins: 10, jump: 335, steadfast: true, burst: 0.25,
    hops: true, airFall: 1.6, perch: 'klovnuti',
    attacks: [
      { move: 'klovnuti', range: [0, 36], weight: 5, cooldown: 0 },
      { move: 'slet', range: [30, 190], weight: 4, cooldown: 3.5, anyHeight: true },
      { move: 'finta', range: [0, 48], weight: 4, cooldown: 2.5, below: 0.7 },
    ],
  },
  zvon: {
    name: 'Vavřinec Zvon', w: 24, h: 40, hp: 420, poise: 150, poiseRegen: 9, stagger: 1.4, defeat: 'death',
    walk: 46, run: 82, spacing: 50, think: [0.7, 1.2], patience: null, steadfast: true, perch: 'kopanec', coins: 0, jump: null,
    burst: 0.45,
    phases: [{ below: 0.5, pause: 0.8, opener: 'uder_na_zvon' }],
    attacks: [
      { move: 'srdce', range: [0, 48], weight: 4, cooldown: 2.2 },
      { move: 'rozmach', range: [8, 66], weight: 4, cooldown: 0.8 },
      { move: 'kopanec', range: [0, 22], weight: 4, cooldown: 0.8 },
      { move: 'uder_na_zvon', range: [40, 480], weight: 4, cooldown: 5, phase: 2, anyHeight: true },
      { move: 'retez', range: [20, 100], weight: 4, cooldown: 4, phase: 2 },
    ],
  },
  dummy: { name: 'Slaměný panák', w: 14, h: 28, hp: 9999, poise: 60, poiseRegen: 40, stagger: 0.9, passive: true, attacks: [] },
};
