// Krajina za městem: šest míst, jejich tvar, cesty a body, kam ostatní systémy rozmisťují stromy, rudu, zvěř a nepřátele.
// Smlouva pro ostatní vlákna: design/venek-rozhrani.md. Souřadnice jsou pixely světa.
import { TOWN } from '../../art/scenes/town.js';
import { CITY, PORTAL } from '../city/places.js';

const spots = (kind, list) => list.map(([x, more], i) => ({ id: `${kind}-${i}`, kind, x, ...more }));
/** Obří strom: tři větve nad sebou, na každou se dá doskočit z té předchozí. */
const giant = (x, g, n) => [[x - 78, x - 8, g - 44], [x + 6, x + 80, g - 87], [x - 70, x - 4, g - 129]].map(([x0, x1, y], i) => ({ id: `vetev-${n}-${i}`, x0, x1, y, surface: 'wood' }));

export const GIANTS = [[390, 222], [1090, 230], [1690, 194], [2390, 216]];
/** Komíny ve štole: kudy se leze mezi patry. */
export const SHAFTS = [[736, 848], [1344, 1456]];
const rungs = (x0, x1, n) => [451, 406, 361, 316, 271].map((y, i) => ({ id: `lavka-${n}-${i}`, x0: i & 1 ? x1 - 46 : x0 + 4, x1: i & 1 ? x1 - 4 : x0 + 46, y, surface: 'wood' }));

/**
 * exits: to = kam, side = okraj (-1 vlevo, 1 vpravo; stačí dojít), nebo x + text = věc na E.
 * map = kde místo leží na hrdinově papíru: pixely papíru 800 × 540.
 * dul + patro = patro dolu pod vchodem `dul`; sachty = komíny [x0, x1], kterými se uvnitř leze; nalezy + nebezpeci (1 až 5) mapa ukáže u navštíveného místa.
 */
export const PLACES = {
  plane: {
    id: 'plane', name: 'Pláně za zdí', width: 2880, biome: 'louka', ambience: 'plane', map: [285, 240],
    terrain: [[0, 224], [430, 224], [620, 212], [820, 226], [1040, 190], [1240, 214], [1400, 216], [1520, 216], [1720, 180], [1900, 222], [2080, 228], [2300, 200], [2520, 224], [2700, 214], [2880, 218]],
    ledges: [{ id: 'stoh-0', x0: 700, x1: 742, y: 194, surface: 'straw', bounce: 300 }, { id: 'stoh-1', x0: 1960, x1: 2002, y: 196, surface: 'straw', bounce: 300 }, { id: 'zed-0', x0: 2150, x1: 2196, y: 180, surface: 'stone' }, { id: 'zed-1', x0: 2206, x1: 2262, y: 142, surface: 'stone' }],
    exits: [{ id: 'brana', to: 'mestecko', x: 84, text: 'Do města' }, { id: 'stezka', to: 'skaly', x: 1452, text: 'Stezkou ke skalám' }, { id: 'les', to: 'les', side: 1 }],
    spots: [...spots('obchod', [[430]]), ...spots('zver', [[860, { range: [560, 1300] }], [1180, { range: [800, 1380] }], [1780, { range: [1560, 2100] }], [2420, { range: [2280, 2800] }], [2660, { range: [2300, 2840] }]]),
      ...spots('strom', [[610], [1600], [2560]]), ...spots('nepratele', [[1880, { rank: 1, range: [1600, 2140] }], [2330, { rank: 1, range: [2100, 2700] }]])],
  },
  les: {
    id: 'les', name: 'Šeptavý les', width: 2880, biome: 'les', ambience: 'les', map: [450, 190],
    terrain: [[0, 218], [240, 224], [480, 222], [700, 198], [920, 226], [1180, 232], [1360, 196], [1560, 214], [1780, 178], [2020, 222], [2280, 230], [2500, 202], [2700, 222], [2880, 218]],
    ledges: GIANTS.flatMap(([x, g], n) => giant(x, g, n)),
    exits: [{ id: 'plane', to: 'plane', side: -1 }, { id: 'kruh', to: 'kruh', side: 1 }],
    spots: [...spots('tabor', [[540, { who: 'drevorubci' }]]), ...spots('strom', [[180], [700], [860], [1260], [1420], [1880], [2060], [2210], [2560], [2740]]),
      ...spots('zver', [[960, { range: [640, 1340] }], [1500, { range: [1240, 1980] }], [2120, { range: [1760, 2340] }], [2640, { range: [2440, 2840] }]]),
      ...spots('nepratele', [[1340, { rank: 1, range: [1120, 1660] }], [1960, { rank: 2, range: [1720, 2340] }], [2600, { rank: 2, range: [2420, 2820] }]])],
  },
  kruh: {
    id: 'kruh', name: 'Kamenný kruh', width: 1440, biome: 'kruh', ambience: 'kruh', map: [610, 130],
    terrain: [[0, 218], [260, 226], [480, 202], [620, 196], [1000, 196], [1140, 204], [1300, 226], [1440, 222]],
    ledges: [{ id: 'preklad-0', x0: 584, x1: 654, y: 150, surface: 'stone' }, { id: 'kamen-0', x0: 530, x1: 562, y: 160, surface: 'stone' }, { id: 'preklad-1', x0: 946, x1: 1016, y: 150, surface: 'stone' }, { id: 'kamen-1', x0: 1040, x1: 1070, y: 164, surface: 'stone' }],
    exits: [{ id: 'les', to: 'les', side: -1 }, { id: 'dira', to: 'doupe', x: 1300, text: 'Slézt do díry' }],
    spots: [...spots('magie', [[800]]), ...spots('strom', [[190], [1200]]), ...spots('nepratele', [[420, { rank: 2, range: [160, 640] }], [1120, { rank: 2, range: [900, 1380] }]])],
  },
  skaly: {
    id: 'skaly', name: 'Zubaté skály', width: 2160, biome: 'skaly', ambience: 'skaly', map: [330, 350],
    terrain: [[0, 222], [300, 218], [470, 176], [640, 172], [780, 214], [960, 222], [1420, 222], [1560, 186], [1700, 182], [1800, 214], [1900, 222], [2160, 222]],
    ledges: [{ id: 'rimsa-0', x0: 520, x1: 584, y: 132, surface: 'stone' }, { id: 'rimsa-1', x0: 610, x1: 690, y: 96, surface: 'stone' }, { id: 'rimsa-2', x0: 1590, x1: 1660, y: 142, surface: 'stone' }, { id: 'rimsa-3', x0: 1680, x1: 1770, y: 104, surface: 'stone' }, { id: 'hlidka-0', x0: 1336, x1: 1392, y: 180, surface: 'wood' }, { id: 'hlidka-1', x0: 1280, x1: 1330, y: 142, surface: 'wood' }],
    exits: [{ id: 'plane', to: 'plane', side: -1 }, { id: 'stola', to: 'stola', x: 2010, text: 'Vejít do štoly' }],
    spots: [...spots('tabor', [[1180, { who: 'bandite' }]]), ...spots('ruda', [[250, { rank: 1 }], [600, { rank: 1 }], [860, { rank: 1 }], [1640, { rank: 1 }], [1860, { rank: 2 }]]), ...spots('zver', [[400, { range: [120, 760] }], [1720, { range: [1540, 1940] }]]),
      ...spots('nepratele', [[1060, { rank: 1, range: [820, 1480] }], [1180, { rank: 2, range: [820, 1480] }], [1300, { rank: 1, range: [820, 1480] }]])],
  },
  stola: {
    id: 'stola', name: 'Stará štola', width: 1920, height: 544, biome: 'stola', ambience: 'stola', map: [480, 385], dark: true, sachty: SHAFTS,
    /** Skála po dlaždicích: [sloupec od, do, řádek od, do]. */
    rock: [[0, 119, 0, 2], [0, 0, 0, 33], [119, 119, 0, 28], [0, 45, 14, 17], [53, 83, 14, 17], [91, 119, 14, 17], [0, 119, 31, 33], [14, 22, 3, 4], [30, 36, 3, 5], [60, 71, 3, 4], [97, 108, 3, 5], [0, 7, 18, 30], [8, 9, 18, 20], [24, 34, 18, 19], [63, 72, 18, 20], [100, 110, 18, 19], [58, 66, 30, 30], [59, 64, 29, 29], [64, 68, 13, 13], [102, 106, 13, 13]],
    ledges: SHAFTS.flatMap(([a, b], n) => rungs(a, b, n)),
    exits: [{ id: 'ven', to: 'skaly', x: 76, y: 224, text: 'Ven na světlo' }, { id: 'doupe', to: 'doupe', side: 1, y: 496 }],
    spots: [...spots('ruda', [[240, { y: 224, rank: 1 }], [420, { y: 224, rank: 1 }], [640, { y: 224, rank: 1 }], [940, { y: 224, rank: 2 }], [1240, { y: 224, rank: 2 }], [1580, { y: 224, rank: 2 }], [1820, { y: 224, rank: 2 }], [200, { y: 496, rank: 2 }], [420, { y: 496, rank: 2 }], [620, { y: 496, rank: 2 }], [1160, { y: 496, rank: 3 }], [1560, { y: 496, rank: 3 }]]),
      ...spots('nepratele', [[560, { y: 224, rank: 1, range: [340, 730] }], [1180, { y: 224, rank: 2, range: [860, 1330] }], [1780, { y: 224, rank: 2, range: [1470, 1890] }], [340, { y: 496, rank: 2, range: [150, 700] }], [1240, { y: 496, rank: 2, range: [1090, 1480] }], [1700, { y: 496, rank: 3, range: [1480, 1880] }]])],
  },
  doupe: {
    id: 'doupe', name: 'Skřetí doupě', width: 1680, biome: 'doupe', ambience: 'doupe', map: [620, 300], dark: true,
    terrain: [[0, 224], [220, 228], [420, 210], [600, 230], [900, 230], [1040, 206], [1200, 222], [1680, 224]],
    ledges: [{ id: 'patro-0', x0: 470, x1: 540, y: 180, surface: 'wood' }, { id: 'patro-1', x0: 560, x1: 680, y: 142, surface: 'wood' }, { id: 'patro-2', x0: 720, x1: 800, y: 142, surface: 'wood' }, { id: 'patro-3', x0: 826, x1: 890, y: 186, surface: 'wood' }, { id: 'patro-4', x0: 1230, x1: 1310, y: 178, surface: 'wood' }, { id: 'patro-5', x0: 1330, x1: 1420, y: 136, surface: 'wood' }],
    exits: [{ id: 'stola', to: 'stola', side: -1 }, { id: 'dira', to: 'kruh', x: 1600, text: 'Vylézt ven' }],
    spots: [...spots('ruda', [[320, { rank: 2 }], [1060, { rank: 3 }], [1480, { rank: 3 }]]), ...spots('nepratele', [[480, { rank: 2, range: [200, 980] }], [660, { rank: 1, range: [200, 980] }], [820, { rank: 1, range: [200, 980] }], [1160, { rank: 2, range: [980, 1560] }], [1360, { rank: 3, range: [980, 1560] }]])],
  },
};

/** Branka v městské zdi, kterou se chodí ven. */
export const WICKET = 2376;
/** Město a Ohrada z pohledu mapy: jen cesty a kde leží na papíru. */
export const HOMELAND = {
  mestecko: { id: 'mestecko', name: 'Dolní Brod', width: TOWN.w, map: [130, 262], exits: [{ id: 'branka', to: 'plane', x: WICKET }, { id: 'ohrada', to: 'ohrada', x: TOWN.gate }, { id: 'velke-mesto', to: 'hradby', x: PORTAL }] },
  ohrada: { id: 'ohrada', name: 'Ohrada', width: 960, map: [66, 352], exits: [{ id: 'do-mesta', to: 'mestecko', x: 66 }] },
};
/** Všechna místa, kde běží systémy: krajina za zdí i čtvrti města. */
export const SITES = { ...PLACES, ...CITY };
export const NODES = { ...HOMELAND, ...SITES };

/** Kudy z místa `from` do `to`: první východ na nejkratší cestě, nebo null. open(exit) = dá se tudy projít? */
export function wayTo(from, to, open = () => true) {
  if (from === to || !NODES[from] || !NODES[to]) return null;
  const queue = NODES[from].exits.filter(e => open(e, from)).map(e => [e.to, e]), seen = new Set([from]);
  while (queue.length) {
    const [at, first] = queue.shift();
    if (at === to) return first;
    if (seen.has(at)) continue; seen.add(at);
    for (const e of NODES[at].exits) if (!seen.has(e.to) && open(e, at)) queue.push([e.to, first]);
  }
  return null;
}
/** Kde na obrazovce místa východ je. */
export const exitX = (place, e) => e.side ? e.side < 0 ? 0 : place.width : e.x;
/** Kde hrdina stojí, když přišel z `from`. */
export function arrival(id, from) {
  const place = NODES[id], e = place.exits.find(q => q.to === from) ?? place.exits[0];
  return { x: e.side ? e.side < 0 ? 40 : place.width - 40 : e.x, y: e.y, facing: e.side ? -e.side : e.x > place.width * .7 ? -1 : 1 };
}
