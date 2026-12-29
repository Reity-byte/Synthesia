// Místa první části. Tvar je z core/README.md, část 4; polohy sedí na kresbu v art/scenes.
import { ENEMIES } from '../core/data/enemies.js';
import { LEDGES } from './scenes/alley.js';
import { YARD, BENCH } from './scenes/yard.js';

// Panák nemá v jádru dobu na rozmyšlenou a po rozhození by zastavil celou hru. Smazat, až to jádro opraví.
ENEMIES.dummy.think ??= [1, 1];

const LEGEND = {
  '#': { solid: true, surface: 'stone' }, 'd': { solid: true, surface: 'dirt' },
  '=': { oneway: true, surface: 'wood' }, 'L': { solid: true, surface: 'straw' },
};
const at = px => px / 16 - 0.5;            // střed věci v pixelech -> dlaždice
const rows = (cols, ground, put = []) => {
  const grid = Array.from({ length: 17 }, (_, y) => Array(cols).fill(y > 13 ? ground : '.'));
  for (const [x, y, ch] of put) grid[y][x] = ch;
  return grid.map(row => row.join(''));
};
const npc = (kind, x, facing, more = {}) => ({ type: 'npc', kind, id: kind, x: at(x), y: 13, facing, ...more });

export function alley() {
  return {
    id: 'ulicka', name: 'Mokrá ulička', ambience: 'ulicka', legend: LEGEND, rows: rows(77, '#'), ledges: LEDGES,
    entities: [
      { type: 'player', x: at(92), y: 13 },
      npc('dura', 1036, -1, { anim: 'sit', use: { text: 'Promluvit', event: 'mluv' } }),
      { type: 'spot', id: 'brana', x: at(980), y: 13 },
    ],
  };
}

/**
 * foe = kdo je na řadě ('jira' | 'vrana' | 'zvon' | null), armed = už se bije.
 * Kdo se ještě nebije, stojí v kruhu jako postava, se kterou se dá mluvit.
 */
export function yard({ foe = null, armed = false, tutorial = false, cvrcek = false, rest = [] } = {}) {
  const home = { jira: 560, vrana: 640, zvon: 580 }[foe];
  const post = YARD.posts.map(p => [p.tile, 14 - p.h, '=']);
  return {
    id: `ohrada-${foe ?? 'klid'}-${armed ? 'boj' : 'ceka'}`, name: 'Ohrada', ambience: 'yard-day', legend: LEGEND,
    rows: rows(60, 'd', tutorial ? [...post, [BENCH.x / 16, 13, 'L']] : post),
    entities: [
      { type: 'player', x: at(72), y: 13 },
      { type: 'trough', id: 'koryto', x: at(YARD.trough.x + YARD.trough.w / 2), y: 13, wake: true, use: { text: 'Umýt se', event: 'koryto' } },
      npc('dura', YARD.dura.x, 1),
      { type: 'enemy', kind: 'dummy', id: 'starosta', x: at(YARD.starosta.x), y: 13 },
      { type: 'bell', id: 'praskly-zvon', x: at(YARD.bell.x), y: (YARD.bell.y + YARD.bell.h) / 16 - 1 },
      ...(cvrcek ? [npc('cvrcek', YARD.cvrcek.x, -1, { use: { text: 'Cvrček', event: 'mluv' } })] : []),
      ...(foe ? [armed ? { type: 'enemy', kind: foe, id: foe, x: at(home), y: 13, zone: 'ring' } : npc(foe, home, -1, { use: { text: 'Promluvit', event: 'mluv' } })] : []),
      ...rest.map(([kind, x, facing, anim]) => npc(kind, x, facing, { anim })),
    ],
    zones: [{ id: 'ring', x: YARD.ring[0] / 16, y: 0, w: (YARD.ring[1] - YARD.ring[0]) / 16, h: 17, lockCamera: true, closed: true }],
  };
}
export const HOME = { jira: 560, vrana: 640, zvon: 580 };
