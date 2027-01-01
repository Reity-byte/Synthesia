// Místa, která patří jen finále. Stejný tvar jako čtvrti v game/city/places.js, scénu k nim přidá game/scenes/finales.js.
/** Síň burzy: šest lan po dvou plošinách, mezi nimi pulty a police. Plošiny hýbe krach.js, tady jen čekají. */
const SIN = { podnik: [-31, 1, 130], zavazi: [5, 31, 166] }, lana = [0, 1, 2, 3, 4, 5].flatMap(i => Object.entries(SIN).map(([id, [a, b, y]]) => ({ id: `${id}-${i}`, x0: 50 + i * 76 + a, x1: 50 + i * 76 + b, y, surface: 'wood' })));
const pulty = [146, 186, 146, 186, 146].map((y, i) => ({ id: `pult-${i}`, pult: true, x0: 73 + i * 76, x1: 103 + i * 76, y, surface: 'wood' }));

export const FINALES = {
  namesti: {
    id: 'namesti', name: 'Trh za soumraku', width: 960, map: [345, 180], city: true, hidden: true, biome: 'mesto', ambience: 'trh', surface: 'stone',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }],
    exits: [{ id: 'ven', to: 'trh', x: 84, text: 'Zpátky na trh' }], zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
  rano: {
    id: 'rano', name: 'Ráno bez zvonu', width: 960, map: [700, 130], city: true, hidden: true, biome: 'mesto', ambience: 'zvonice', surface: 'wood',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }],
    exits: [{ id: 'ven', to: 'zvonice', x: 84, text: 'Dolů do města' }], zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
  sin: {
    id: 'sin', name: 'Síň burzy', width: 480, map: [530, 190], city: true, hidden: true, indoors: true, biome: 'mesto', ambience: 'burza', surface: 'stone',
    terrain: [[0, 224], [480, 224]], ledges: [...pulty, ...lana], spots: [], exits: [{ id: 'ven', to: 'vahy', x: 240, hidden: true }],
  },
  prah: {
    id: 'prah', name: 'Před mým domem', width: 960, map: [470, 120], city: true, hidden: true, biome: 'mesto', ambience: 'zvonice', surface: 'stone',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [200, 760] }],
    exits: [{ id: 'ven', to: 'zvonice', x: 84, text: 'Zpátky do Zvonice' }],
  },
  vyhen: {
    id: 'vyhen', name: 'Stará výheň', width: 960, map: [345, 358], city: true, hidden: true, biome: 'mesto', ambience: 'kovarny', surface: 'stone',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }],
    exits: [{ id: 'ven', to: 'kovarny', x: 84, text: 'Zpátky do Kováren' }], zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
};
