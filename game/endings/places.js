// Místa, která patří jen finále. Stejný tvar jako čtvrti v game/city/places.js, scénu k nim přidá game/scenes/finales.js.
export const FINALES = {
  namesti: {
    id: 'namesti', name: 'Trh za soumraku', width: 960, map: [345, 180], city: true, hidden: true, biome: 'mesto', ambience: 'trh', surface: 'stone',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }],
    exits: [{ id: 'ven', to: 'trh', x: 84, text: 'Zpátky na trh' }], zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
  vyhen: {
    id: 'vyhen', name: 'Stará výheň', width: 960, map: [345, 358], city: true, hidden: true, biome: 'mesto', ambience: 'kovarny', surface: 'stone',
    terrain: [[0, 224], [960, 224]], ledges: [], spots: [{ id: 'ring', kind: 'ring', x: 480, range: [240, 720] }],
    exits: [{ id: 'ven', to: 'kovarny', x: 84, text: 'Zpátky do Kováren' }], zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, lockCamera: true, closed: true }],
  },
};
