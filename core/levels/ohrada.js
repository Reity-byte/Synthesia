/** Test ring with the posts and the bell of the first slice. `foe` = enemy kind. */
export function ohrada(foe) {
  const COLS = 44, ROWS = 17;
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  const fill = (x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = ch; };
  fill(0, 15, COLS, 2, '#');
  fill(9, 13, 30, 2, '|');
  // Posts two, three and four tiles high on both sides.
  [[11, 2], [14, 3], [17, 4], [30, 4], [33, 3], [36, 2]].forEach(([x, h]) => { fill(x, 15 - h, 1, 1, '='); fill(x, 16 - h, 1, h - 1, 'I'); });
  return {
    id: `ohrada-${foe}`, name: 'Ohrada', background: 'ohrada', ambience: 'yard-day',
    legend: {
      '#': { solid: true, surface: 'dirt', sprite: 'dirt' },
      '=': { oneway: true, surface: 'wood', sprite: 'post-top' },
      '|': { sprite: 'fence' }, 'I': { sprite: 'post' },
    },
    rows: grid.map(row => row.join('')),
    entities: [
      { type: 'player', x: 5, y: 14 },
      { type: 'trough', id: 'koryto', x: 3, y: 14, wake: true },
      { type: 'enemy', kind: foe, id: `souper-${foe}`, x: 31, y: 14, zone: 'ring' },
      ...(foe === 'zvon' ? [{ type: 'bell', id: 'praskly-zvon', x: 23.5, y: 5 }] : []),
    ],
    zones: [{ id: 'ring', x: 9, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  };
}
