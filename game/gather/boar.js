// Rozzuřený kanec: soupeř pro jádro. Hrabe, sype se mu od kopyt a vyrazí. Kdo uskočí, tomu narazí do stromu nebo se přežene.
import { ENEMIES } from '../../core/data/enemies.js';
import { MOVES } from '../../core/data/moves.js';
import data from '../../design/sber.json' with { type: 'json' };

MOVES.rozbeh ??= { startup: .82, active: .95, recovery: .85, box: { x: 2, y: -20, w: 20, h: 18 }, damage: 17, guardDamage: 42, run: 265, knock: [260, -170], stun: .4, hitstop: .1, armor: .5, telegraph: 'heavy', wallStagger: 1.5 };
MOVES.kly ??= { startup: .46, active: .1, recovery: .55, box: { x: 4, y: -26, w: 22, h: 24 }, damage: 11, guardDamage: 24, lunge: 70, knock: [120, -210], stun: .32, hitstop: .08 };
ENEMIES.kanec ??= {
  name: data.zver.kanec.nazev, w: 28, h: 22, hp: 120, poise: 80, poiseRegen: 9, stagger: 1.2, walk: 40, run: 120, spacing: 74, think: [.45, 1], patience: 4, counter: 'kly', jump: null, coins: 0, defeat: 'knockout',
  attacks: [{ move: 'rozbeh', range: [46, 260], weight: 5, cooldown: 1.6 }, { move: 'kly', range: [0, 22], weight: 4, cooldown: .7 }],
};
export const BOAR_HP = ENEMIES.kanec.hp;
