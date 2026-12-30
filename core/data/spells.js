/*
 * Hero's magic. A spell has two forms: `tap` (short press) and `full` (hold until the whole word is said).
 *   cost    knots of the red thread it burns      word   what the hero says
 *   speed   flight in px/s                        pierce flies on through everyone it hits
 *   power   1 breaks a shield like a charged heavy
 * heroMods.magic = { spell, max, power, blood } or null while the hero knows none.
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
};
/** How knots come back: by fighting, slowly also by resting. */
export const MANA = { light: 0.14, heavy: 0.4, parry: 1, dodge: 0.35, perSecond: 0.07 };
