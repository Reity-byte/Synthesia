// Místa, která patří jen finále. Stejný tvar jako čtvrti v game/city/places.js, scénu k nim přidá game/scenes/finales.js.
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
};
