// Němá zvonice: čtyři síně za sebou, na konci zvon, kterému vzali srdce.
export const HALLS = [[600, 1200], [1240, 1840], [1880, 2480], [2520, 3120]], DOORS = HALLS.map(([, b]) => b + 20), BELL = 3300;
export const ZVONICE = {
  id: 'nema', pribeh: true, name: 'Němá zvonice', width: 3456, height: 272, biome: 'zvonice', ambience: 'stola', map: [600, 48], dark: true,
  rock: [[0, 215, 0, 1], [0, 215, 14, 16], [0, 1, 2, 13], [214, 215, 2, 13], [36, 37, 2, 6], [76, 76, 2, 5], [116, 116, 2, 5], [156, 156, 2, 5], [196, 196, 2, 5]],
  ledges: HALLS.flatMap(([a, b], n) => [{ id: `lavice-${n}-0`, x0: a + 130, x1: a + 190, y: 180, surface: 'wood' }, { id: `lavice-${n}-1`, x0: b - 190, x1: b - 130, y: 180, surface: 'wood' }]),
  exits: [{ id: 'ven', to: 'kruh', x: 84, y: 224, text: 'Ven do kruhu' }], spots: [],
};
