/*
 * The Council of Scales comes for the hero's house (game/endings/panstvi.js).
 *   errand   the blow is work, not an attack: whoever has an errand (Enemy.errand) walks there, does it and may be knocked out of it.
 *            The core lets the others fight meanwhile; what the work changes is up to the game.
 * The men borrow the blows of the Ohrada (moves.js), only the councillor brings his own.
 */
const man = { defeat: 'knockout', coins: 0, steadfast: true, jump: null, patience: null, perch: 'lopata' };
export const RADA_ENEMIES = {
  zrizenec: { ...man, name: 'Zřízenec Rady', w: 20, h: 32, hp: 200, poise: 105, poiseRegen: 9, stagger: 1.2, walk: 54, run: 92, spacing: 42, think: [0.5, 1],
    attacks: [{ move: 'lopata', range: [0, 44], weight: 5, cooldown: 0.4 }, { move: 'objeti', range: [0, 20], weight: 2, cooldown: 4 }] },
  stehovak: { ...man, name: 'Stěhovák', w: 22, h: 34, hp: 330, poise: 150, poiseRegen: 9, stagger: 1.3, walk: 46, run: 88, spacing: 44, think: [0.45, 0.9],
    attacks: [{ move: 'beran', range: [60, 260], weight: 5, cooldown: 3 }, { move: 'lopata', range: [0, 44], weight: 4, cooldown: 0.4 }, { move: 'objeti', range: [0, 20], weight: 3, cooldown: 3.4 }] },
  meric: { ...man, name: 'Měřič Rady', w: 14, h: 28, hp: 160, poise: 90, poiseRegen: 10, stagger: 1, walk: 95, run: 160, spacing: 84, think: [0.3, 0.6], patience: 5, counter: 'escape', airFall: 1.6, perch: 'klovnuti',
    attacks: [{ move: 'klovnuti', range: [0, 36], weight: 5, cooldown: 0 }, { move: 'slet', range: [30, 190], weight: 4, cooldown: 3.4, anyHeight: true }] },
  // Váží všechno přezmenem: na jednom konci miska, na druhém olověná hruška.
  olovnice: {
    name: 'Radní Olovnice', w: 20, h: 46, hp: 620, poise: 150, poiseRegen: 10, stagger: 1.4, defeat: 'knockout',
    walk: 50, run: 96, spacing: 60, think: [0.45, 0.85], patience: null, steadfast: true, perch: 'nabrat', coins: 0, jump: null, burst: 0.2,
    phases: [{ below: 0.64, pause: 0.9, opener: 'vyvazit' }, { below: 0.32, pause: 0.78, opener: 'vystehovat' }],
    attacks: [
      { move: 'vahadlo', range: [10, 62], weight: 5, cooldown: 0.5 },
      { move: 'zavazi', range: [0, 56], weight: 4, cooldown: 2.2 },
      { move: 'nabrat', range: [0, 28], weight: 2, cooldown: 2.6 },
      { move: 'olovo', range: [90, 420], weight: 4, cooldown: 3.2, anyHeight: true },
      { move: 'vyvazit', range: [0, 58], weight: 4, cooldown: 5, phase: 2 },
      { move: 'vystehovat', range: [60, 420], weight: 5, cooldown: 5.5, phase: 3 },
    ],
  },
};
const NONE = { x: 0, y: 0, w: 0, h: 0 };
export const RADA_MOVES = {
  plomba:     { startup: 1.55, active: 0.10, recovery: 1.25, box: NONE, errand: true, damage: 0, knock: [0, 0], stun: 0, hitstop: 0 },
  vahadlo:    { startup: 0.54, active: 0.11, recovery: 0.55, box: { x: 8, y: -36, w: 60, h: 14 },
                damage: 18, guardDamage: 26, lunge: 90, knock: [190, -50], stun: 0.30, hitstop: 0.08, armor: 0.4, chain: 'zavazi', chainChance: 0.2 },
  zavazi:     { startup: 0.84, active: 0.13, recovery: 0.90, box: { x: 0, y: -66, w: 60, h: 66 },
                damage: 28, guardDamage: 50, lunge: 60, knock: [200, -150], stun: 0.38, hitstop: 0.13, armor: true, telegraph: 'heavy' },
  nabrat:     { startup: 0.50, active: 0.16, recovery: 0.65, box: { x: -14, y: -92, w: 46, h: 62 },
                damage: 18, guardDamage: 24, knock: [140, -120], stun: 0.34, hitstop: 0.08, armor: true },
  olovo:      { startup: 0.74, active: 0.06, recovery: 0.70, box: NONE, damage: 15, guardDamage: 22, knock: [120, -50], stun: 0.28, hitstop: 0.06,
                throw: { kind: 'plomba', speed: 270, y: 40, damage: 26, poise: 44 } },
  vyvazit:    { startup: 0.96, active: 0.60, recovery: 1.05, run: 60, keepGoing: true, box: { x: -60, y: -34, w: 120, h: 18 },
                damage: 24, knock: [260, -130], stun: 0.40, hitstop: 0.11, armor: true, unblockable: true, telegraph: 'unblockable' },
  vystehovat: { startup: 0.94, active: 1.10, recovery: 0.95, box: { x: 4, y: -44, w: 30, h: 43 },
                damage: 28, run: 262, knock: [300, -170], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 1.9 },
};
