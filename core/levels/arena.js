const COLS = 72, ROWS = 17;
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
const fill = (x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = ch; };

fill(0, 15, COLS, 2, '#');       // ground
fill(12, 13, 4, 2, '#');         // step by the hay bed, to learn jumping
fill(16, 11, 4, 1, '=');
fill(33, 13, 33, 2, '|');        // wooden fence behind the ring
fill(38, 12, 5, 1, '=');
fill(56, 12, 5, 1, '=');
fill(47, 9, 5, 1, '=');

export default {
  id: 'arena', name: 'Cvičiště za plotem', background: 'training-ground', ambience: 'yard-day',
  legend: {
    '#': { solid: true, surface: 'dirt', sprite: 'dirt' },
    '=': { oneway: true, surface: 'wood', sprite: 'plank' },
    '|': { sprite: 'fence' },
  },
  rows: grid.map(row => row.join('')),
  entities: [
    { type: 'player', x: 6, y: 14 },
    { type: 'bed', x: 3, y: 14, use: { text: 'Přespat do rána', event: 'sleep' } },
    { type: 'enemy', kind: 'dummy', id: 'panak', x: 25, y: 14 },
    { type: 'enemy', kind: 'brawler', id: 'rvac', x: 55, y: 14, zone: 'ring' },
  ],
  zones: [{ id: 'ring', x: 33, y: 0, w: 33, h: 17, lockCamera: true, closed: true }],
};
