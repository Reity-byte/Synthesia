// Z popisu místa udělá level pro jádro.
import { SITES } from './places.js';

const LEGEND = { '#': { solid: true, surface: 'stone' } };
const at = px => px / 16 - .5;

export function wildLevel(id, { x, y } = {}) {
  const place = SITES[id], cols = place.width / 16, count = (place.height ?? 272) / 16;
  const grid = Array.from({ length: count }, () => Array(cols).fill('.'));
  for (const [x0, x1, y0, y1] of place.rock ?? []) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) grid[j][i] = '#';
  const row = py => py === undefined ? {} : { y: py / 16 - 1 };       // bez výšky stojí na kopci
  return {
    id, place: id, floor: place.patro, wild: true, name: place.name, ambience: place.ambience, legend: LEGEND, rows: grid.map(r => r.join('')),
    terrain: place.terrain, terrainSurface: place.surface ?? (place.biome === 'skaly' || place.dark ? 'stone' : 'dirt'), ledges: place.ledges, zones: place.zones,
    entities: [
      { type: 'player', x: at(x ?? 80), ...row(y ?? (place.terrain ? undefined : 224)) },
      ...place.exits.filter(e => !e.side && !e.hidden).map(e => ({ type: 'spot', id: `cesta-${e.id}`, x: at(e.x), ...row(e.y), use: { text: e.text, event: 'stezka' } })),
    ],
  };
}
