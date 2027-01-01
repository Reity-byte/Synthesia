// Východ světa: bojiště mezi Sedmibrodem a Popelcem a město Dlaň. Bojiště je krajina jako pláně, čtvrti Dlaně jsou městské scény (city: true).
// Na mapě leží na líci papíru, ne na rubu s velkým městem. Souřadnice jsou pixely světa.
const G = 224, ledge = (id, x0, x1, y, more) => ({ id, x0, x1, y, surface: 'wood', ...more }), stone = { surface: 'stone' };
const door = (id, x) => ({ id, kind: 'dvere', x }), people = xs => xs.map((x, i) => ({ id: `clovek-${i}`, kind: 'clovek', x }));

export const FIELD = {
  bojiste: {
    id: 'bojiste', name: 'Pole beze jména', width: 2880, biome: 'bojiste', ambience: 'plane', map: [470, 285], nebezpeci: 3, nalezy: [],
    popis: 'Dva zákopy a mezi nimi louka, kterou už nikdo neseká.',
    terrain: [[0, 220], [300, 224], [520, 212], [760, 224], [900, 236], [1040, 214], [1240, 228], [1400, 198], [1560, 228], [1760, 212], [1920, 236], [2060, 222], [2280, 210], [2520, 224], [2880, 218]],
    ledges: [ledge('vuz', 640, 706, 180), ledge('vez-0', 1676, 1730, 172), ledge('vez-1', 1744, 1806, 130), ledge('vez-2', 1682, 1738, 88), ledge('kul-0', 2126, 2190, 176), ledge('plachta-lazaret', 2556, 2636, 178, { surface: 'straw', bounce: 285 })],
    exits: [{ id: 'plane', to: 'plane', side: -1 }, { id: 'dlan', to: 'zapesti', side: 1 }],
    spots: [{ id: 'modri', kind: 'valka', x: 430 }, { id: 'sedi', kind: 'valka', x: 2330 }, { id: 'lipa', kind: 'valka', x: 1400 }, { id: 'lazaret', kind: 'valka', x: 2596 },
      ...[830, 1090, 1240, 1590, 1860, 2010].map((x, i) => ({ id: `raneny-${i}`, kind: 'raneny', x })),
      { id: 'nepratele-0', kind: 'nepratele', x: 1060, rank: 2, range: [800, 1340] }, { id: 'nepratele-1', kind: 'nepratele', x: 1840, rank: 2, range: [1480, 2080] }],
  },
};
export const HAND = {
  zapesti: {
    id: 'zapesti', name: 'Zápěstí', width: 1680, map: [720, 215], popis: 'Dvě armády, jedna brána a jeden kalamář.',
    exits: [{ id: 'bojiste', to: 'bojiste', side: -1 }, { id: 'dlan', to: 'dlan', side: 1 }],
    spots: [door('lazaret', 1290), ...people([360, 900, 1500])],
    ledges: [ledge('bedny', 300, 350, 184), ledge('kost-0', 196, 286, 142, stone), ledge('zebrik-0', 860, 914, 182), ledge('zebrik-1', 920, 1010, 140), ledge('zebrik-2', 862, 912, 98), ledge('plot', 1420, 1480, 184)],
  },
  dlan: {
    id: 'dlan', name: 'Dlaň', width: 2160, map: [745, 130], popis: 'Město v otevřené ruce. Ulice jsou čáry a každá něco slibuje.',
    exits: [{ id: 'zapesti', to: 'zapesti', side: -1 }, { id: 'prsty', to: 'prsty', side: 1 }],
    spots: [door('nocleh', 470), door('radnice', 1080), door('kram', 1640), ...people([300, 800, 1330, 1900])],
    ledges: [ledge('pavlac-0', 640, 700, 182), ledge('pavlac-1', 706, 800, 140), ledge('kasna-dlan', 846, 910, 186, stone), { id: 'plachta-0', x0: 1290, x1: 1364, y: 166, surface: 'straw', bounce: 285 }, { id: 'plachta-1', x0: 1384, x1: 1458, y: 166, surface: 'straw', bounce: 285 }, ledge('rimsa', 1470, 1540, 120, stone), ledge('sudy', 1770, 1820, 184), ledge('stresni', 1826, 1910, 141)],
  },
  prsty: {
    id: 'prsty', name: 'Prsty', width: 1680, map: [720, 45], polite: true, popis: 'Pět kamenných prstů. V nejdelším je archiv a jedna prázdná stránka.',
    exits: [{ id: 'dlan', to: 'dlan', side: -1 }],
    spots: [door('archiv', 560), door('vyhled', 1010), ...people([300, 780, 1500])],
    ledges: [ledge('nehet', 250, 330, 184, stone), ledge('lesk-0', 690, 750, 182), ledge('lesk-1', 756, 846, 140), ledge('lesk-2', 694, 750, 98), ledge('zvonek-0', 1200, 1250, 184), ledge('zvonek-1', 1256, 1330, 142)],
  },
};
for (const p of Object.values(HAND)) Object.assign(p, { city: true, hand: true, biome: 'mesto', ambience: { zapesti: 'hradby', dlan: 'trh', prsty: 'zvonice' }[p.id], terrain: [[0, G], [p.width, G]], surface: 'stone' });
export const EAST = { ...FIELD, ...HAND };
