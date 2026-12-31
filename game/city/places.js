// Velké město za bránou: šest čtvrtí a Kolbiště. Smlouva pro ostatní vlákna: design/velke-mesto-rozhrani.md.
// Kresbu čtvrtí drží art/scenes/city/, oba soubory sdílejí polohy odsud. Souřadnice jsou pixely světa, zem je y = 224.
const G = 224, flat = w => [[0, G], [w, G]];
const people = xs => xs.map((x, i) => ({ id: `clovek-${i}`, kind: 'clovek', x }));
/** Dveře: use = co stojí u klávesy E, dokud je neobsadí nějaký systém. */
const door = (id, x, more) => ({ id, kind: 'dvere', x, ...more });
const ledge = (id, x0, x1, y, more) => ({ id, x0, x1, y, surface: 'wood', ...more });
const cloth = (id, x0, x1, y) => ({ id, x0, x1, y, surface: 'straw', bounce: 285 });

export const CITY = {
  hradby: {
    id: 'hradby', name: 'Hradby', width: 1920, map: [180, 270],
    exits: [{ id: 'brana', to: 'mestecko', x: 96, text: 'Do Dolního Brodu' }, { id: 'trh', to: 'trh', side: 1 }],
    spots: [door('straznice', 352), door('cedule', 520), door('arena', 1020), ...people([620, 760, 1300, 1700])],
    ledges: [ledge('ochoz-0', 170, 232, 180), ledge('ochoz-1', 236, 456, 141), ledge('ochoz-2', 172, 226, 98), ledge('stojan', 660, 706, 184), ledge('tribuna-0', 836, 896, 180), ledge('tribuna-1', 760, 826, 138), ledge('tribuna-2', 836, 1204, 98, { surface: 'stone' }), cloth('plachta-sedlar', 1346, 1420, 166), ledge('sedla', 1426, 1470, 188), ledge('seno', 1530, 1580, 184, { surface: 'straw' }), ledge('staje', 1590, 1720, 142)],
  },
  trh: {
    id: 'trh', name: 'Velký trh', width: 2400, map: [345, 225],
    exits: [{ id: 'hradby', to: 'hradby', side: -1 }, { id: 'oblouk', to: 'kovarny', x: 606, text: 'Do Kováren' }, { id: 'schody', to: 'podbrodi', x: 1776, text: 'Dolů pod mosty' }, { id: 'vahy', to: 'vahy', side: 1 }],
    spots: [door('hostinec', 430), door('stanek', 1236), door('cech', 1420), { ...door('lavice', 1632), mista: [1596, 1620, 1644, 1668] }, door('sklad', 1980), ...people([700, 900, 1310, 1520, 2160])],
    ledges: [cloth('plachta-0', 950, 1022, 166), cloth('plachta-1', 1034, 1106, 166), cloth('plachta-2', 1118, 1190, 166), ledge('bedny-trh', 906, 944, 190), ledge('kasna', 772, 828, 186, { surface: 'stone' }), ledge('pavlac-0', 660, 716, 180), ledge('pavlac-1', 560, 652, 137, { surface: 'stone' }), ledge('rampa', 1880, 1936, 184), ledge('jerab', 2040, 2130, 144), ledge('vuz', 2150, 2226, 186)],
  },
  kovarny: {
    id: 'kovarny', name: 'Kovárny', width: 1680, map: [345, 365],
    exits: [{ id: 'oblouk', to: 'trh', x: 90, text: 'Na Velký trh' }],
    spots: [door('dilna', 730), door('hut', 1300), ...people([470, 900, 1080])],
    ledges: [ledge('uhli', 330, 376, 186, { surface: 'stone' }), ledge('trubka-0', 384, 560, 145), ledge('trubka-1', 570, 640, 104), ledge('nadrz-0', 846, 890, 182), ledge('nadrz-1', 894, 1010, 140), ledge('lavka-0', 1056, 1120, 180), ledge('lavka-1', 1124, 1216, 138), ledge('lavka-2', 1390, 1500, 138), ledge('lavka-3', 1504, 1560, 182)],
  },
  vahy: {
    id: 'vahy', name: 'Váhy', width: 1920, map: [530, 200], polite: true,
    exits: [{ id: 'trh', to: 'trh', side: -1 }, { id: 'schody', to: 'podbrodi', x: 266, text: 'Dolů pod mosty' }, { id: 'zvonice', to: 'zvonice', side: 1 }],
    spots: [door('banka', 450), door('burza', 940), door('pozemky', 1520), ...people([590, 780, 1110, 1300, 1680])],
    ledges: [ledge('podstavec', 636, 688, 184, { surface: 'stone' }), ledge('miska-0', 590, 630, 142, { surface: 'stone' }), ledge('miska-1', 694, 734, 142, { surface: 'stone' }), ledge('rimsa-burzy', 762, 1118, 100, { surface: 'stone' }), ledge('kurna-0', 1210, 1262, 182), ledge('kurna-1', 1276, 1366, 140)],
  },
  zvonice: {
    id: 'zvonice', name: 'Zvonice', width: 1920, map: [700, 130], polite: true,
    exits: [{ id: 'vahy', to: 'vahy', side: -1 }],
    spots: [door('opisovna', 640), door('vez', 1180), door('dum', 1790), ...people([420, 900, 1430])],
    ledges: [ledge('zidka', 250, 330, 188, { surface: 'stone' }), ledge('vetev-0', 338, 400, 146), ledge('vetev-1', 270, 330, 104), ledge('ambit', 780, 980, 182, { surface: 'stone' }), ledge('ambit-strecha', 800, 970, 138, { surface: 'stone' }), ledge('leseni-0', 1280, 1340, 180), ledge('leseni-1', 1254, 1310, 137), ledge('leseni-2', 1280, 1340, 94)],
  },
  podbrodi: {
    id: 'podbrodi', name: 'Podbrodí', width: 1920, map: [540, 350], under: true,
    exits: [{ id: 'schody', to: 'trh', x: 96, text: 'Nahoru na trh' }, { id: 'schody-vahy', to: 'vahy', x: 1824, text: 'Nahoru do Vah' }],
    spots: [{ id: 'ring', kind: 'ring', x: 560, range: [430, 690] }, door('dum_sedmi', 1000), door('kout', 1480), ...people([300, 780, 1220, 1640])],
    ledges: [ledge('bedny', 210, 256, 184), ledge('lano-0', 262, 350, 142), ledge('clun', 730, 800, 184), ledge('lano-1', 806, 880, 142), ledge('lano-2', 1130, 1230, 144), ledge('sude', 1080, 1126, 186), ledge('lano-3', 1560, 1660, 142), ledge('pytle', 1512, 1556, 184)],
  },
  /** Patří vláknu arény: kresbu i život má v game/scenes/kolbiste.js. */
  kolbiste: {
    id: 'kolbiste', name: 'Kolbiště', width: 960, map: [170, 130], indoors: true,
    exits: [{ id: 'ven', to: 'hradby', x: 70, text: 'Ven na Hradby' }],
    spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }], ledges: [],
    zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
};
for (const p of Object.values(CITY)) Object.assign(p, { city: true, biome: 'mesto', ambience: p.id, terrain: flat(p.width), surface: 'stone' });
CITY.hradby.exits.push({ id: 'arena', to: 'kolbiste', x: 1020, hidden: true });     // dveře obsluhuje aréna, mapa cestu zná

/** Brána mezi Dolním Brodem a Hradbami. */
export const PORTAL = 2304;
