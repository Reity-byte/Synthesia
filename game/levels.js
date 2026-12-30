// Místa první části. Tvar je z core/README.md, část 4; polohy sedí na kresbu v art/scenes.
import { LEDGES } from './scenes/alley.js';
import { YARD, BENCH } from './scenes/yard.js';
import { GYM } from './work/trainart.js';
import { WICKET } from './wilds/places.js';
import { PORTAL } from './city/places.js';
import { FOLK, TOWN, TOWN_LEDGES } from '../art/scenes/town.js';

const LEGEND = {
  '#': { solid: true, surface: 'stone' }, 'd': { solid: true, surface: 'dirt' },
  '=': { oneway: true, surface: 'wood' }, 'L': { solid: true, surface: 'straw' }, 'w': { solid: true, surface: 'wood' },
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
export function yard({ foe = null, armed = false, tutorial = false, cvrcek = false, town = false, rest = [] } = {}) {
  const home = { jira: 560, vrana: 640, zvon: 580 }[foe] ?? 470;
  const post = YARD.posts.map(p => [p.tile, 14 - p.h, '=']);
  return {
    id: `ohrada-${foe ?? 'klid'}-${armed ? 'boj' : 'ceka'}`, name: 'Ohrada', ambience: 'yard-day', legend: LEGEND,
    rows: rows(60, 'd', tutorial ? [...post, [BENCH.x / 16, 13, 'L']] : post),
    entities: [
      { type: 'player', x: at(72), y: 13 },
      { type: 'trough', id: 'koryto', x: at(YARD.trough.x + YARD.trough.w / 2), y: 13, wake: true, use: { text: 'Umýt se', event: 'koryto' } },
      npc('dura', YARD.dura.x, 1, town ? { use: { text: 'Promluvit', event: 'mluv' } } : {}),
      ...(town ? [{ type: 'spot', id: 'do-mesta', x: at(TO_TOWN), y: 13, use: { text: 'Do města', event: 'cesta' } }, ...[['klada', 'Zvedat kládu'], ['hrazda', 'Viset na hrazdě']].map(([id, text]) => ({ type: 'spot', id, kind: id, place: id, x: at(GYM[id]), y: 13, use: { text, event: 'misto' } }))] : []),
      { type: 'enemy', kind: 'dummy', id: 'starosta', x: at(YARD.starosta.x), y: 13 },
      { type: 'bell', id: 'praskly-zvon', x: at(YARD.bell.x), y: (YARD.bell.y + YARD.bell.h) / 16 - 1 },
      ...(cvrcek ? [npc('cvrcek', YARD.cvrcek.x, -1, { use: { text: 'Cvrček', event: 'mluv' } })] : []),
      ...(foe ? [armed ? { type: 'enemy', kind: foe, id: foe, x: at(home), y: 13, zone: 'ring' } : npc(foe, home, -1, { use: { text: 'Promluvit', event: 'mluv' } })] : []),
      ...rest.map(([kind, x, facing, anim, form]) => npc(kind, x, facing, { anim, form, ...(town ? { use: { text: 'Promluvit', event: 'mluv' } } : {}) })),
    ],
    zones: [{ id: 'ring', x: YARD.ring[0] / 16, y: 0, w: (YARD.ring[1] - YARD.ring[0]) / 16, h: 17, lockCamera: true, closed: true }],
  };
}
const TO_TOWN = 66;
/** Kde začíná ráno podle toho, kde hrdina spal. */
export const NIGHT_START = { ohrada: TOWN.gate + 26, nocleh: TOWN.inn };
/** Městečko za Ohradou. at = kde hrdina stojí v pixelech. */
export const isAbout = ({ hours = [0, 1440] }, minutes) => minutes >= hours[0] && minutes < hours[1];
export const citizen = f => ({ type: 'npc', kind: f.id, id: f.id, x: at(f.x), y: (f.y ?? TOWN.ground) / 16 - 1, facing: f.facing ?? -1, anim: f.anim,
  use: { text: 'Promluvit', event: 'mluv' } });
export function town({ start = TOWN.gate + 26, minutes = 420 } = {}) {
  const spot = (id, x, text, event) => ({ type: 'spot', id, x: at(x), y: 13, use: { text, event } });
  return {
    id: 'mestecko', name: 'Dolní Brod', ambience: 'mestecko', legend: LEGEND, ledges: TOWN_LEDGES,
    rows: rows(TOWN.w / 16, 'd').map((row, y) => y < 14 ? row : row.replace(/./g, (_, x) => { const s = TOWN.surface(x * 16 + 8); return s === 'wood' ? 'w' : s === 'stone' ? '#' : 'd'; })),
    entities: [
      { type: 'player', x: at(start), y: 13 },
      spot('ohrada', TOWN.gate, 'Do Ohrady', 'cesta'),
      spot('studna', TOWN.well, 'Napít se', 'studna'),
      ...[['trziste', TOWN.stall, 'Tržiště'], ['krcma', TOWN.tavern, 'Vejít'], ['kovarna', TOWN.forge, 'Do kovárny'], ['herna', TOWN.boat.door, 'Do herny']].map(([id, x, text]) => ({ ...spot(id, x, text, 'misto'), place: id, kind: id })),
      spot('branka', WICKET, 'Ven za zeď', 'stezka'),
      spot('velke-mesto', PORTAL, 'Do města', 'stezka'),
      spot('vyveska', TOWN.board, 'Přečíst', 'vyveska'),
      ...FOLK.filter(f => isAbout(f, minutes)).map(citizen),
    ],
  };
}
export const HOME = { jira: 560, vrana: 640, zvon: 580 };
