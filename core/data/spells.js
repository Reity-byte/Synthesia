/*
 * Hero's magic. A spell has two forms: `tap` (short press) and `full` (hold until the whole word is said).
 *   cost    knots of the red thread it burns      word   what the hero says
 *   speed   flight in px/s                        pierce flies on through everyone it hits
 *   power   1 breaks a shield like a charged heavy
 * There is no menu: what the hero is doing picks the spell.
 *   jiskra  plain magic key          koreny  with `down` held
 *   ticho   while guarding           krok    during a dodge
 * heroMods.magic = { spell, known, max, power, blood } or null while the hero knows none.
 *   known = ids of all spells the hero can use (missing = only `spell`)
 *   max = knots, power multiplies damage, blood = health each cast takes (never the last point)
 */
export const SPELLS = {
  jiskra: {
    name: 'Jiskra', charge: 0.95,
    tap:  { cost: 1, word: null, speed: 330, w: 12, h: 10, power: 0,
            move: { damage: 15, poise: 26, knock: [120, -40], stun: 0.30, hitstop: 0.06 } },
    full: { cost: 3, word: 'Zazvoň!', speed: 420, w: 26, h: 24, power: 1, pierce: true,
            move: { damage: 46, poise: 85, knock: [240, -130], stun: 0.45, hitstop: 0.13 } },
  },
  /** Roots under the nearest foe in front; the whole word sends a row of them forward. Everyone is hit once. */
  koreny: {
    name: 'Kořání', charge: 0.85, reach: 180, w: 26, h: 52,
    tap:  { cost: 1, word: null, count: 1, first: 62, gap: 0, delay: 0.2, stagger: 0, power: 0,
            move: { damage: 13, poise: 44, knock: [15, -215], stun: 0.55, hitstop: 0.07 } },
    full: { cost: 3, word: 'Vstaň!', count: 6, first: 34, gap: 34, delay: 0.08, stagger: 0.07, power: 1,
            move: { damage: 38, poise: 95, knock: [30, -270], stun: 0.6, hitstop: 0.12 } },
  },
  /** A moment nothing can be heard in: swallows one blow and everything that flies. The whole word throws everyone back. */
  ticho: {
    name: 'Ticho', charge: 0.7,
    tap:  { cost: 1, word: null, life: 1.1, r: 32, back: 0.5 },
    full: { cost: 3, word: 'Ticho.', w: 210, h: 84, power: 1,
            move: { damage: 12, poise: 120, knock: [300, -130], stun: 0.6, hitstop: 0.12, dive: 1 } },
  },
  /** A step through the echo: behind the nearest foe, or just forward. What stayed behind strikes a moment later. */
  krok: {
    name: 'Ozvěna', charge: 9, reach: 150, free: 96,
    tap:  { cost: 1, word: null, fuse: 0.5, w: 58, h: 44, power: 0,
            move: { damage: 18, poise: 40, knock: [90, -150], stun: 0.35, hitstop: 0.07, dive: 1 } },
  },
};
/** How knots come back: by fighting, slowly also by resting. */
export const MANA = { light: 0.14, heavy: 0.4, parry: 1, dodge: 0.35, perSecond: 0.07 };
