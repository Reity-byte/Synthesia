/** Teachers of fighting, sparring partners in the last lesson. Blows are shared with the arena's Ozvěna (data/arena.js). strict = how much harder they hit than the shared blows; measured with tools/arena-sim.mjs. */
const base = { w: 15, h: 34, poiseRegen: 10, stagger: 1.2, defeat: 'knockout', patience: 5, coins: 0, jump: null, think: [0.35, 0.8] };
export const TEACHER_ENEMIES = {
  valcha: { ...base, name: 'Bába Valcha', hp: 550, strict: 2.4, poise: 110, walk: 62, run: 118, spacing: 40, counter: 'ozLom',
    attacks: [{ move: 'ozRez', range: [0, 40], weight: 6, cooldown: 0.6 }, { move: 'ozLom', range: [0, 44], weight: 2, cooldown: 4 }, { move: 'ozVzhuru', range: [0, 26], weight: 3, cooldown: 3 }] },
  jilek: { ...base, name: 'Mistr Jílek', hp: 730, strict: 2, poise: 130, walk: 78, run: 140, spacing: 62, counter: 'ozZpet', steadfast: true, burst: 0.25,
    attacks: [{ move: 'ozRez', range: [0, 46], weight: 6, cooldown: 0.4 }, { move: 'ozSrp', range: [60, 280], weight: 4, cooldown: 3, anyHeight: true }, { move: 'ozVzhuru', range: [0, 28], weight: 2, cooldown: 3 }] },
  sidlo: { ...base, name: 'Šídlo', hp: 600, strict: 2.3, poise: 95, walk: 100, run: 170, spacing: 74, counter: 'escape', think: [0.25, 0.55], burst: 0.3,
    attacks: [{ move: 'ozRez', range: [0, 42], weight: 5, cooldown: 0.3 }, { move: 'ozBlesk', range: [44, 220], weight: 5, cooldown: 2.8 }, { move: 'ozZpet', range: [0, 34], weight: 2, cooldown: 2.6 }] },
  beta: { ...base, name: 'Běta Bucharová', w: 18, hp: 700, strict: 1.7, poise: 170, walk: 56, run: 100, spacing: 50, counter: 'ozLom', steadfast: true, think: [0.45, 0.95],
    attacks: [{ move: 'ozRez', range: [0, 44], weight: 5, cooldown: 0.8 }, { move: 'ozSkok', range: [40, 220], weight: 4, cooldown: 3.4, anyHeight: true }, { move: 'ozKolo', range: [0, 80], weight: 3, cooldown: 4 }] },
  andela: { ...base, name: 'Anděla Násada', hp: 540, strict: 1.5, poise: 120, walk: 72, run: 128, spacing: 70, counter: 'ozZpet',
    attacks: [{ move: 'ozRez', range: [0, 46], weight: 5, cooldown: 0.5 }, { move: 'ozKolo', range: [0, 90], weight: 4, cooldown: 3 }, { move: 'ozSkok', range: [60, 220], weight: 3, cooldown: 4, anyHeight: true }] },
  /** Teaches magic and never fights; only holds still for a spell. */
  ladicka: { ...base, name: 'Ladička', hp: 200, poise: 130, walk: 60, run: 100, spacing: 60, counter: null, passive: true, attacks: [] },
};
