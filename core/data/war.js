// Vojáci obou stran: zákopník s lopatou, zvěd a praporečník. _m = modří ze Sedmibrodu, _s = šedí z Popelce.
// Údery půjčují lidé z Ohrady (moves.js), voják jich ale víc vydrží. Prohra jen sráží, vojáci zajatce prodávají, nezabíjejí.
const base = { defeat: 'knockout', coins: 0, steadfast: true, jump: null };
const digger = name => ({ ...base, name, w: 20, h: 32, hp: 230, poise: 150, poiseRegen: 9, stagger: 1.2, walk: 54, run: 104, spacing: 42, think: [.32, .7], patience: null, perch: 'lopata',
  attacks: [{ move: 'lopata', range: [0, 44], weight: 5, cooldown: 0 }, { move: 'beran', range: [60, 230], weight: 4, cooldown: 3.2 }, { move: 'objeti', range: [0, 20], weight: 2, cooldown: 4 }] });
const scout = name => ({ ...base, name, w: 14, h: 28, hp: 210, poise: 120, poiseRegen: 10, stagger: 1, walk: 98, run: 170, spacing: 84, think: [.22, .5], patience: 5, counter: 'escape', burst: .3, airFall: 1.6, perch: 'klovnuti',
  attacks: [{ move: 'klovnuti', range: [0, 36], weight: 5, cooldown: 0 }, { move: 'slet', range: [30, 190], weight: 4, cooldown: 3.2, anyHeight: true }, { move: 'finta', range: [0, 48], weight: 3, cooldown: 2.5, below: .7 }] });
const bearer = name => ({ ...base, name, w: 20, h: 38, hp: 560, poise: 175, poiseRegen: 9, stagger: 1.3, walk: 54, run: 100, spacing: 44, think: [.35, .7], patience: null, perch: 'sek', burst: .35, turn: .36,
  shield: { max: 110, regen: 12, stun: 1.4 }, phases: [{ below: .5, pause: .75, opener: 'vir' }],
  attacks: [{ move: 'sek', range: [0, 42], weight: 5, cooldown: .4 }, { move: 'stit', range: [0, 22], weight: 4, cooldown: 1.6, until: 1 }, { move: 'klani', range: [34, 440], weight: 5, cooldown: 4.2 }, { move: 'vir', range: [0, 62], weight: 5, cooldown: 2.6, phase: 2 }] });
export const WAR_ENEMIES = {
  zakopnik_m: digger('Modrý zákopník'), zakopnik_s: digger('Šedý zákopník'), zved_m: scout('Modrý zvěd'), zved_s: scout('Šedý zvěd'),
  prapor_m: bearer('Praporečník Jasan'), prapor_s: bearer('Praporečnice Saze'),
};
