// The mixer: buses, room reverb, ducking, loops, ambience and one-shot playback.
import { SR, roomImpulse, rng } from './dsp.js';
import { SFX } from './sfx.js';
import { INSTRUMENTS } from './instruments.js';
import { BEDS } from './beds.js';
import { Music, TRACKS } from './music.js';
import { RenderPool, jobsFor, renderJob } from './render.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LOOKAHEAD = 0.18;

/** A convolver accepts only buffers at the device's own rate (often 48 kHz). Keeps the energy at 1. */
function toRate(b, rate) {
  if (rate === SR) return b;
  const out = new Float32Array(Math.floor((b.length * rate) / SR)), step = SR / rate;
  let energy = 0;
  for (let i = 0; i < out.length; i++) {
    const x = i * step, k = Math.floor(x), f = x - k;
    out[i] = b[k] * (1 - f) + (b[k + 1] ?? 0) * f;
    energy += out[i] ** 2;
  }
  const g = 1 / Math.sqrt(energy);
  for (let i = 0; i < out.length; i++) out[i] *= g;
  return out;
}

const ROOMS = {
  // narrow wet walls: close, hard echoes and a grey tail
  alley: { wet: 0.5, ir: { seconds: 1.9, decay: 0.42, bright: 5200, dark: 1500, tail: 0.5, seed: 3, taps: [[0.011, 0.9, -0.8], [0.017, 0.8, 0.8], [0.029, 0.6, -0.5], [0.041, 0.5, 0.6], [0.067, 0.3, -0.3]] } },
  // open yard: almost dry, with a slap from the fence
  yard: { wet: 0.34, ir: { seconds: 1.3, decay: 0.24, bright: 3800, dark: 1100, tail: 0.32, seed: 8, taps: [[0.034, 0.8, -0.9], [0.047, 0.7, 0.9], [0.081, 0.35, -0.4], [0.098, 0.3, 0.5]] } },
  // the smithy: stone on three sides, open to the street
  stone: { wet: 0.42, ir: { seconds: 1.4, decay: 0.3, bright: 4600, dark: 1300, tail: 0.5, seed: 21, taps: [[0.009, 0.9, 0.7], [0.015, 0.8, -0.7], [0.026, 0.5, 0.4]] } },
  // the House of Seven: a boat's belly, all wood, nothing rings for long
  hull: { wet: 0.4, ir: { seconds: 0.9, decay: 0.15, bright: 2600, dark: 800, tail: 0.4, seed: 34, taps: [[0.006, 0.9, -0.6], [0.01, 0.8, 0.6], [0.019, 0.5, 0.2]] } },
  // the tavern: a low hall full of people
  hall: { wet: 0.4, ir: { seconds: 1.3, decay: 0.26, bright: 3200, dark: 900, tail: 0.5, seed: 55, taps: [[0.013, 0.8, -0.7], [0.021, 0.7, 0.8], [0.037, 0.4, -0.3]] } },
  // open country: nothing to answer, only a late breath from the hills
  field: { wet: 0.26, ir: { seconds: 1.9, decay: 0.42, bright: 2300, dark: 700, tail: 0.22, seed: 61, taps: [[0.12, 0.3, -0.8], [0.19, 0.25, 0.8], [0.31, 0.15, -0.3]] } },
  // among trunks: many small soft echoes
  wood: { wet: 0.36, ir: { seconds: 1.8, decay: 0.36, bright: 2800, dark: 800, tail: 0.4, seed: 62, taps: [[0.023, 0.5, -0.9], [0.037, 0.5, 0.7], [0.052, 0.4, -0.4], [0.071, 0.35, 0.9], [0.094, 0.25, -0.7]] } },
  // underground and under the bridges
  cavern: { wet: 0.55, ir: { seconds: 3, decay: 0.75, bright: 3200, dark: 700, tail: 0.75, seed: 63, taps: [[0.019, 0.7, 0.6], [0.044, 0.6, -0.7], [0.083, 0.5, 0.3], [0.14, 0.3, -0.4]] } },
  // nowhere: the moment between dying and waking
  void: { wet: 0.8, ir: { seconds: 4.5, decay: 1.5, bright: 2400, dark: 500, tail: 1, seed: 13, predelay: 0.04 } },
};

const EVENING = 0.702, DUSK = 0.772, NIGHT = 0.982; // 17:00, 18:00 and 21:00 on the setTime scale
const day = (s) => s.time < DUSK, dry = (s) => s.rain < 0.2;

// Which loops and which scattered sounds make up a place. `k` reads the live state: rain, time of day, crowd.
// `spots` are loops with an address in the street: [bed, x, half width, reach, k]. A scattered sound may have an x too.
export const PLACES = {
  ulicka: {
    room: 'alley',
    beds: { rain: (s) => s.rain, stream: (s) => 0.35 + s.rain * 0.65, wind: () => 0.25 },
    scatter: [
      ['amb.drip', 0.25, 1.1, (s) => 0.35 + s.rain * 0.65], ['amb.gutter', 3, 8, (s) => s.rain], ['amb.shutter', 14, 32, () => 1],
      ['amb.quarrel', 9, 24, (s) => (s.time < 0.75 ? 1 : 0.6)], ['amb.thunder', 28, 70, (s) => (s.rain > 0.75 ? 1 : 0)], ['amb.dog', 24, 60, () => 1],
    ],
  },
  ohrada: {
    room: 'yard',
    beds: { rain: (s) => s.rain * 0.7, wind: (s) => 1 - s.rain * 0.6 },
    scatter: [
      ['amb.bird', 1.6, 6, (s) => (s.rain < 0.3 && s.time < 0.72 ? 1 - s.rain : 0)], ['amb.crow', 14, 34, (s) => (s.time > 0.45 ? 1 : 0.4)],
      ['amb.sparring', 5, 14, (s) => (s.time < 0.7 && s.crowd === 'calm' ? 1 : 0)], ['amb.anvil', 12, 30, (s) => (s.time < 0.65 ? 1 : 0)],
      ['amb.rope', 6, 16, () => 1], ['amb.drip', 1, 4, (s) => s.rain], ['amb.cricket', 0.8, 2.6, (s) => (s.time > 0.72 && s.rain < 0.2 ? 1 : 0)], ['amb.dog', 30, 80, (s) => (s.time > 0.7 ? 1 : 0.4)],
    ],
  },
  // small town: a lived-in street with the river in the middle; birds by day, crickets and voices by night
  mestecko: {
    room: 'yard',
    beds: { rain: (s) => s.rain, stream: (s) => s.rain * 0.5, wind: (s) => (s.time > NIGHT ? 0.5 : 0.3) },
    spots: [
      ['river', 1448, 100, 420, (s) => (s.time > NIGHT ? 1 : 0.85)], ['wheel', 1352, 10, 230, (s) => (day(s) ? 1 : 0.6)], ['market', 870, 90, 330, (s) => (day(s) ? (dry(s) ? 1 : 0.5) : 0)],
      ['forge', 1216, 20, 130, (s) => (day(s) ? 0.8 : 0)], ['tavernWall', 1860, 24, 260, (s) => (s.time > EVENING ? 0.8 : 0)],
    ],
    scatter: [
      ['amb.hen', 7, 20, (s) => (day(s) ? 0.8 : 0), 560], ['amb.cart', 18, 44, (s) => (day(s) ? 0.8 : 0)], ['amb.scale', 5, 13, (s) => (day(s) ? 0.8 : 0), 934], ['amb.fish', 9, 26, (s) => (s.time < 0.2 || s.time > 0.6 ? 1 : 0.3), 1470],
      ['amb.frog', 1.5, 6, (s) => (s.time > DUSK ? 1 : 0), 1530], ['amb.timber', 7, 18, () => 0.8, 1676], ['amb.laugh', 6, 18, (s) => (s.time > EVENING ? 0.7 : 0), 1860], ['amb.owl', 18, 46, (s) => (s.time > NIGHT ? 1 : 0)],
      ['amb.bird', 1.8, 6, (s) => (s.rain < 0.3 && s.time < 0.72 ? 0.8 : 0)], ['amb.crowd', 4, 11, (s) => (s.time < 0.9 ? 0.55 : 0)], ['amb.goose', 16, 44, (s) => (s.time < 0.7 ? 0.4 : 0), 1420],
      ['amb.dog', 26, 70, (s) => (s.time > 0.7 ? 1 : 0.5)], ['amb.shutter', 16, 40, () => 0.8], ['amb.quarrel', 26, 60, (s) => (s.time > 0.5 ? 0.8 : 0.4)], ['amb.rope', 8, 20, () => 0.7],
      ['amb.drip', 0.6, 2.4, (s) => s.rain], ['amb.cricket', 0.8, 2.6, (s) => (s.time > 0.75 && s.rain < 0.2 ? 1 : 0)],
    ],
  },
  kovarna: {
    room: 'stone',
    beds: { forge: () => 1, rain: (s) => s.rain * 0.45, wind: () => 0.12 },
    scatter: [['amb.ember', 0.8, 3.4, () => 1], ['amb.dog', 40, 90, () => 0.4], ['amb.cart', 26, 60, (s) => (day(s) ? 0.5 : 0)], ['amb.drip', 1, 3, (s) => s.rain * 0.7]],
  },
  herna: {
    room: 'hull',
    beds: { hull: () => 1, roof: (s) => s.rain * 0.6, tavernQuiet: () => 0.7 },
    scatter: [['amb.timber', 5, 13, () => 1], ['amb.dice.far', 5, 14, () => 1], ['amb.mug', 9, 24, () => 0.5], ['amb.bench', 14, 36, () => 0.7]],
  },
  trziste: {
    room: 'yard',
    beds: { market: (s) => (day(s) ? 1.25 : 0.4), rain: (s) => s.rain * 0.8, wind: () => 0.2 },
    scatter: [['amb.hen', 4, 13, (s) => (day(s) ? 1 : 0)], ['amb.scale', 3, 9, () => 1], ['amb.cart', 12, 30, (s) => (day(s) ? 1 : 0)], ['amb.crowd', 3, 8, (s) => (day(s) ? 0.7 : 0.2)], ['amb.goose', 20, 50, (s) => (day(s) ? 0.5 : 0)], ['amb.drip', 0.8, 2.6, (s) => s.rain]],
  },
  krcma: {
    room: 'hall',
    beds: { hearth: () => 1, roof: (s) => s.rain * 0.7, tavernQuiet: (s) => (s.time > EVENING ? 0 : 1), tavernFull: (s) => (s.time > EVENING ? 1 : 0) },
    scatter: [['amb.ember', 3, 10, () => 0.7], ['amb.mug', 1.2, 5, (s) => (s.time > EVENING ? 1 : 0.35)], ['amb.bench', 5, 16, (s) => (s.time > EVENING ? 1 : 0.5)], ['amb.laugh', 4, 12, (s) => (s.time > EVENING ? 1 : 0)]],
  },
  // Outdoors. Grass on the plains, crowns in the forest, bare wind in the rocks, the mountain itself in the mine.
  plane: {
    room: 'field', beds: { grass: (s) => 1 - s.rain * 0.4, wind: () => 0.35, rain: (s) => s.rain * 0.7 },
    scatter: [['amb.bird', 1.2, 5, (s) => (dry(s) && s.time < 0.72 ? 1 : 0)], ['amb.kukacka', 22, 60, (s) => (dry(s) && s.time < 0.5 ? 1 : 0)], ['amb.timber', 7, 17, () => 0.9, 1066], ['amb.crow', 12, 34, (s) => (s.time > 0.4 ? 1 : 0.5)], ['amb.goose', 22, 60, (s) => (day(s) ? 0.5 : 0)], ['amb.cricket', 0.6, 2, (s) => (s.time > 0.72 && dry(s) ? 1 : 0)], ['amb.dog', 40, 100, () => 0.3, 60], ['amb.owl', 20, 50, (s) => (s.time > NIGHT ? 1 : 0)], ['amb.drip', 1, 4, (s) => s.rain]],
  },
  les: {
    room: 'wood', beds: { leaves: (s) => (s.time > NIGHT ? 0.6 : 1), rain: (s) => s.rain * 0.5 },
    scatter: [['amb.bird', 1, 4.5, (s) => (dry(s) && s.time < 0.72 ? 1 : 0)], ['amb.datel', 9, 26, (s) => (dry(s) && day(s) ? 1 : 0)], ['amb.kukacka', 26, 70, (s) => (dry(s) && s.time < 0.6 ? 0.8 : 0)], ['amb.mraveniste', 4, 14, (s) => (s.time > DUSK ? 1 : 0.5)], ['amb.timber', 7, 18, () => 0.7], ['amb.ember', 1, 4, () => 1, 586], ['amb.crow', 18, 46, () => 0.7], ['amb.owl', 9, 26, (s) => (s.time > DUSK ? 1 : 0)], ['amb.cricket', 1, 3, (s) => (s.time > 0.75 && dry(s) ? 0.8 : 0)], ['amb.drip', 0.6, 2.4, (s) => s.rain]],
  },
  kruh: {
    room: 'stone', beds: { grass: () => 0.6, hush: () => 1, rain: (s) => s.rain * 0.6 },
    scatter: [['amb.crow', 10, 28, () => 0.8], ['amb.owl', 14, 40, (s) => (s.time > DUSK ? 1 : 0)], ['amb.cricket', 1, 3.5, (s) => (s.time > 0.75 && dry(s) ? 0.7 : 0)], ['amb.mraveniste', 9, 26, () => 0.6]],
  },
  skaly: {
    room: 'stone', beds: { wind: () => 1.3, rain: (s) => s.rain * 0.7 },
    scatter: [['amb.crow', 7, 20, () => 1], ['amb.kaminek', 6, 19, () => 0.8], ['amb.ember', 1, 4, () => 1, 1250], ['amb.laugh', 9, 26, () => 0.6, 1180], ['amb.timber', 9, 24, () => 0.7, 1330], ['amb.anvil', 26, 60, () => 0.5, 2010], ['amb.owl', 20, 50, (s) => (s.time > NIGHT ? 1 : 0)]],
  },
  stola: {
    room: 'cavern', beds: { cave: () => 1, stream: () => 0.3 },
    scatter: [['amb.drip', 0.4, 1.8, () => 1], ['amb.kaminek', 5, 16, () => 1], ['amb.timber', 7, 19, () => 0.9], ['amb.ember', 4, 12, () => 0.4], ['amb.anvil', 34, 80, () => 0.4]],
  },
  // The three mines with ten floors each; from the sixth down the place changes.
  hlubina: {
    room: 'cavern', beds: { cave: () => 1, stream: () => 0.2 },
    scatter: [['amb.drip', 0.8, 3, () => 0.8], ['amb.kaminek', 4, 13, () => 1], ['amb.timber', 4, 12, () => 1], ['amb.anvil', 30, 70, () => 0.3]],
  },
  'hlubina.dole': {
    room: 'cavern', beds: { lava: () => 1, cave: () => 0.4 },
    scatter: [['amb.ember', 0.7, 2.6, () => 1], ['amb.kaminek', 6, 18, () => 1], ['amb.timber', 9, 24, () => 0.7], ['amb.trub', 9, 26, () => 0.6]],
  },
  koreni: {
    room: 'cavern', beds: { mushrooms: () => 1, cave: () => 0.4 },
    scatter: [['amb.drip', 1.2, 4, () => 0.7], ['amb.mraveniste', 3, 10, () => 1], ['amb.timber', 6, 16, () => 0.6], ['amb.frog', 14, 36, () => 0.4]],
  },
  'koreni.dole': {
    room: 'cavern', beds: { mushrooms: () => 0.7, hush: () => 1 },
    scatter: [['amb.drip', 2, 7, () => 0.6], ['amb.mraveniste', 2, 7, () => 1], ['mon.sliz.wind', 16, 40, () => 0.12], ['amb.timber', 9, 24, () => 0.5]],
  },
  sluj: {
    room: 'cavern', beds: { ice: () => 1, cave: () => 0.3 },
    scatter: [['amb.drip', 1.5, 5, () => 0.8], ['ruda.zmrazeni', 9, 26, () => 0.25], ['amb.kaminek', 7, 20, () => 0.7]],
  },
  'sluj.dole': {
    room: 'cavern', beds: { ice: () => 0.5, cave: () => 0.9 },
    scatter: [['dul.zila', 14, 34, () => 0.2], ['ruda.zmrazeni', 14, 34, () => 0.2], ['amb.kaminek', 6, 18, () => 1], ['amb.bell', 40, 90, () => 0.15]],
  },
  // The Mute Belfry: candles, chains and bells that never answer.
  nema: {
    room: 'stone', beds: { hush: () => 1.4, cave: () => 0.35 },
    scatter: [['amb.ember', 1, 4, () => 0.6], ['zvon.chain', 9, 24, () => 0.12], ['amb.septani', 6, 17, () => 0.7], ['mon.nedoznely', 13, 32, () => 0.14], ['amb.drip', 4, 12, () => 0.5], ['amb.timber', 8, 22, () => 0.6]],
  },
  // The deep forest: the crowns close, fewer birds and more of everything else.
  hvozd: {
    room: 'wood', beds: { leaves: (s) => (s.time > NIGHT ? 0.6 : 0.8), hush: () => 0.8, rain: (s) => s.rain * 0.4 },
    scatter: [['amb.datel', 7, 22, (s) => (dry(s) && day(s) ? 1 : 0)], ['amb.bird', 3, 9, (s) => (dry(s) && day(s) ? 0.8 : 0)], ['amb.mraveniste', 3, 10, () => 1], ['amb.timber', 4, 12, () => 1], ['amb.crow', 14, 36, () => 0.6], ['amb.owl', 7, 20, (s) => (s.time > DUSK ? 1 : 0)], ['amb.drip', 0.8, 3, (s) => s.rain]],
  },
  doupe: {
    room: 'cavern', beds: { cave: () => 0.6, hearth: () => 0.8 },
    scatter: [['amb.ember', 0.8, 3, () => 1, 760], ['amb.drip', 1.5, 6, () => 0.7], ['amb.timber', 5, 14, () => 1], ['amb.mug', 6, 18, () => 0.6], ['mon.goblin.alert', 14, 34, () => 0.12], ['amb.kaminek', 9, 24, () => 0.7]],
  },
  // Inside the big city and Klika's shop.
  klika: {
    room: 'hull', beds: { hush: () => 1.2, rain: (s) => s.rain * 0.4 },
    scatter: [['amb.tikot', 1, 1.0001, () => 1], ['amb.bench', 12, 30, () => 0.6], ['world.chime', 14, 34, () => 0.6], ['amb.cart', 30, 70, (s) => (day(s) ? 0.4 : 0)]],
  },
  burza: {
    room: 'hall', beds: { exchange: () => 1 },
    scatter: [['amb.scale', 3, 9, () => 0.7], ['amb.pero', 2, 6, () => 0.9], ['amb.quarrel', 8, 22, () => 0.7], ['amb.bench', 10, 26, () => 0.5]],
  },
  opisovna: {
    room: 'hull', beds: { hush: () => 1, rain: (s) => s.rain * 0.4 },
    scatter: [['amb.pero', 0.8, 2.8, () => 1], ['amb.tikot', 1, 1.0001, () => 0.7], ['amb.bench', 14, 36, () => 0.5], ['amb.cart', 24, 60, (s) => (day(s) ? 0.4 : 0)]],
  },
  karty: {
    room: 'hull', beds: { hull: () => 0.8, tavernQuiet: () => 1 },
    scatter: [['amb.karty', 5, 14, () => 1], ['amb.timber', 6, 16, () => 0.9], ['amb.mug', 8, 20, () => 0.6], ['amb.dice.far', 9, 24, () => 0.7]],
  },
  cech: {
    room: 'hall', beds: { hearth: () => 1, tavernQuiet: () => 0.8, roof: (s) => s.rain * 0.6 },
    scatter: [['amb.ember', 3, 10, () => 0.8], ['amb.mug', 4, 13, () => 0.8], ['amb.bench', 6, 18, () => 0.8], ['amb.straz', 16, 40, () => 0.5], ['amb.laugh', 16, 40, (s) => (s.time > EVENING ? 0.8 : 0.3)]],
  },
  hut: {
    room: 'stone', beds: { furnace: () => 1.1, rain: (s) => s.rain * 0.4 },
    scatter: [['amb.ember', 0.7, 3, () => 1], ['amb.trub', 8, 22, () => 0.9], ['amb.anvil', 10, 26, () => 0.5]],
  },
  stopovani: {
    room: 'alley', beds: { wind: () => 0.3, stream: () => 0.3, rain: (s) => s.rain },
    scatter: [['amb.drip', 1, 4, () => 0.8], ['amb.dog', 18, 46, () => 0.7], ['amb.shutter', 14, 36, () => 0.8], ['amb.owl', 20, 50, () => 0.8], ['amb.straz', 14, 36, () => 0.6]],
  },
  skorapky: {
    room: 'cavern', beds: { stream: () => 0.7, crowdCalm: () => 0.3 },
    scatter: [['amb.septani', 1.6, 5, () => 1], ['amb.drip', 1, 4, () => 0.8], ['amb.laugh', 14, 34, () => 0.4], ['amb.kelimek', 10, 26, () => 0.5]],
  },
  kapsari: {
    room: 'field', beds: { market: () => 0.7, wind: () => 0.6 },
    scatter: [['amb.bird', 3, 9, () => 0.7], ['amb.cart', 8, 22, () => 0.6], ['amb.crowd', 3, 9, () => 0.6], ['amb.hen', 9, 24, () => 0.5]],
  },
  // The big city: stone streets, six districts. Every one is recognised with closed eyes.
  hradby: {
    room: 'stone', beds: { rain: (s) => s.rain, wind: () => 0.6 },
    spots: [['crowdCalm', 1020, 120, 420, (s) => (day(s) ? 0.7 : 0.35)]],
    scatter: [['amb.sparring', 3, 9, (s) => (day(s) ? 1 : 0.2), 660], ['amb.straz', 9, 26, () => 0.9], ['amb.rope', 5, 14, () => 0.8], ['amb.crow', 14, 36, () => 0.7], ['amb.cart', 20, 50, (s) => (day(s) ? 0.7 : 0)], ['amb.crowd', 8, 20, () => 0.6, 1020], ['amb.dog', 26, 70, () => 0.7, 1740], ['amb.drip', 0.6, 2.4, (s) => s.rain]],
  },
  trh: {
    room: 'yard', beds: { rain: (s) => s.rain, wind: () => 0.2 },
    spots: [['market', 1070, 160, 620, (s) => (day(s) ? 1.1 : 0.15)], ['stream', 800, 24, 300, () => 0.9], ['tavernWall', 430, 40, 260, (s) => (s.time > EVENING ? 1 : 0.4)]],
    scatter: [['amb.scale', 4, 11, (s) => (day(s) ? 0.9 : 0), 1070], ['amb.hen', 8, 22, (s) => (day(s) ? 0.7 : 0), 2160], ['amb.cart', 9, 24, (s) => (day(s) ? 1 : 0.2)], ['amb.crowd', 3, 9, (s) => (day(s) ? 0.8 : 0.3)], ['amb.laugh', 7, 20, (s) => (s.time > EVENING ? 0.8 : 0.3), 430], ['amb.quarrel', 18, 44, () => 0.7], ['amb.timber', 7, 18, () => 0.8, 2080], ['amb.drip', 0.6, 2.4, (s) => s.rain]],
  },
  kovarny: {
    room: 'stone', beds: { rain: (s) => s.rain * 0.8, wind: () => 0.2 },
    spots: [['furnace', 1300, 160, 700, () => 1.2], ['forge', 470, 60, 320, () => 0.8], ['stream', 930, 40, 260, () => 0.7]],
    scatter: [['amb.anvil', 1.4, 4.5, (s) => (s.time < NIGHT ? 1 : 0.5)], ['amb.ember', 1, 4, () => 1, 1300], ['amb.timber', 8, 22, () => 0.8], ['amb.cart', 14, 36, () => 0.7], ['amb.trub', 9, 26, () => 1, 1300], ['amb.drip', 1, 3, () => 0.6, 930]],
  },
  vahy: {
    room: 'stone', beds: { rain: (s) => s.rain, wind: () => 0.35 },
    spots: [['crowdCalm', 940, 150, 360, (s) => (day(s) ? 0.9 : 0)]],
    scatter: [['amb.scale', 3, 9, () => 0.8, 660], ['amb.bird', 3, 9, (s) => (dry(s) && day(s) ? 0.7 : 0)], ['amb.cart', 16, 40, (s) => (day(s) ? 0.6 : 0)], ['amb.crowd', 7, 18, (s) => (day(s) ? 0.6 : 0), 940], ['amb.owl', 22, 50, (s) => (s.time > NIGHT ? 1 : 0)], ['amb.drip', 0.6, 2.4, (s) => s.rain]],
  },
  zvonice: {
    room: 'stone', beds: { rain: (s) => s.rain, wind: () => 0.8 },
    scatter: [['amb.bird', 1.6, 6, (s) => (dry(s) && day(s) ? 1 : 0)], ['amb.rope', 9, 24, () => 0.8, 1180], ['amb.crow', 16, 40, () => 0.6, 1180], ['amb.timber', 12, 30, () => 0.5, 1300], ['amb.owl', 14, 36, (s) => (s.time > DUSK ? 1 : 0)], ['amb.cricket', 0.8, 2.6, (s) => (s.time > DUSK && dry(s) ? 1 : 0)], ['amb.drip', 0.6, 2.4, (s) => s.rain]],
  },
  podbrodi: {
    room: 'cavern', beds: { stream: () => 0.9, hush: () => 0.9 },
    spots: [['tavernWall', 1000, 60, 300, () => 0.8]],
    scatter: [['amb.drip', 0.4, 1.8, () => 1], ['amb.timber', 6, 16, () => 0.8, 760], ['amb.dice.far', 6, 16, () => 0.8, 1000], ['amb.laugh', 14, 34, () => 0.4], ['amb.frog', 5, 14, () => 0.5], ['amb.quarrel', 24, 60, () => 0.6]],
  },
  kolbiste: {
    room: 'hall', beds: { wind: () => 0.2 },
    scatter: [['amb.rope', 7, 18, () => 0.7], ['amb.timber', 9, 24, () => 0.6]],
  },
};
const INDOORS = new Set(['kovarna', 'herna', 'trziste', 'krcma', 'klika', 'burza', 'opisovna', 'karty', 'cech', 'hut', 'stopovani', 'skorapky', 'kapsari']);
const DOORS = new Set(['herna', 'krcma', 'klika', 'burza', 'opisovna', 'karty']);
const TRACK_OF = { karty: 'herna', hvozd: 'les', nema: 'kult' };
/** Where a street of the game lives in the sound: { place, track, level }. Mines are called hlubina-3: the deeper, the more of the music plays. */
export function soundOf(street, time = 0) {
  const [, mine, n] = /^(hlubina|koreni|sluj)-(\d+)$/.exec(street) ?? [], floor = Number(n);
  if (mine) return { place: floor > 5 ? `${mine}.dole` : mine, track: mine, level: floor > 8 ? 3 : floor > 5 ? 2 : floor > 2 ? 1 : 0 };
  const track = TRACK_OF[street] ?? street;
  return { place: street, track, level: TRACKS[track] ? nightLevel(track, time) : 0 };
}
/** The level at which a street or a landscape goes to sleep. */
const nightLevel = (track, time) => (track === 'mestecko' ? (time >= NIGHT ? 2 : time >= DUSK ? 1 : 0) : time >= DUSK && TRACKS[track].night ? 1 : 0);
const CROWD_BED = { calm: 'crowdCalm', hot: 'crowdHot', angry: 'crowdAngry', hush: 'hush' };

export class AudioEngine {
  constructor({ context, workers = true, seed = 7 } = {}) {
    this.ctx = context || new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: 'interactive' });
    this.r = rng(seed);
    this.samples = new Map(); this.zones = new Map(); this.lastVariant = new Map(); this.lastTime = new Map();
    this.voices = new Set(); this.beds = new Map(); this.warned = new Set();
    this.volumes = { master: 0.9, sfx: 1, music: 0.8, amb: 1, ui: 1 };
    this.listener = { x: 0, halfWidth: 240 };
    this.world = { place: null, rain: 0, time: 0.2, crowd: null };
    this.scatterAt = new Map(); this.low = 0; this.nextBeat = 0; this.muffled = 0;
    this.pool = new RenderPool(workers);
    this.#graph();
    this.music = new Music(this);
  }

  #graph() {
    const { ctx } = this;
    const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const lowpass = () => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.4; return f; };
    const n = (this.nodes = {});
    n.master = gain(this.volumes.master);
    n.limiter = ctx.createDynamicsCompressor();
    Object.entries({ threshold: -7, knee: 4, ratio: 18, attack: 0.002, release: 0.11 }).forEach(([k, v]) => { n.limiter[k].value = v; });
    n.trim = gain(0.95); // gives back the make-up gain that DynamicsCompressor adds by itself
    n.master.connect(n.limiter).connect(n.trim).connect(ctx.destination);

    n.worldFilter = lowpass(); n.worldFilter.connect(n.master);
    n.sfx = gain(); n.sfx.connect(n.worldFilter);
    n.amb = gain(); n.ambFade = gain(); n.amb.connect(n.ambFade).connect(n.worldFilter);
    n.ui = gain(); n.ui.connect(n.master);
    n.musicIn = gain(); n.duck = gain(); n.musicFilter = lowpass(); n.music = gain(this.volumes.music);
    n.musicIn.connect(n.duck).connect(n.musicFilter).connect(n.music).connect(n.master);

    n.roomIn = gain(); n.musicSend = gain(); n.musicSendVol = gain(this.volumes.music);
    n.musicSend.connect(n.musicSendVol).connect(n.roomIn);
    // The echo of a sound obeys the same volume as the sound itself, otherwise a bus at zero is still heard from the room.
    n.echo = {};
    for (const bus of ['sfx', 'amb', 'ui']) { n.echo[bus] = gain(this.volumes[bus]); n.echo[bus].connect(n.roomIn); }
    this.rooms = {};
    for (const [id, { ir, wet }] of Object.entries(ROOMS)) {
      const conv = ctx.createConvolver(), out = gain(0), input = gain(0);
      const chans = roomImpulse(ir).map((c) => toRate(c, ctx.sampleRate)), buf = ctx.createBuffer(2, chans[0].length, ctx.sampleRate);
      chans.forEach((c, i) => buf.copyToChannel(c, i));
      conv.normalize = false; conv.buffer = buf;
      n.roomIn.connect(input).connect(conv).connect(out).connect(n.master);
      this.rooms[id] = { input, out, wet };
    }
    this.setRoom('alley', 0.001);
  }

  // ---------- loading ----------

  /** What to render next: where the hero stands and what plays there, then the sounds of every fight, then the rest. */
  #rank({ kind, name, key }) {
    if (kind === 'bed') { const p = PLACES[this.world.place]; return p && (name in p.beds || p.spots?.some(([b]) => b === name)) ? 0 : 5; }
    if (kind === 'inst') return TRACKS[this.music.track]?.lanes.some((l) => l.inst === name) ? 2 : 6;
    return key > 0 ? 7 : /^(ui|step|land|move|hero|combat|enemy)\./.test(name) ? 1 : PLACES[this.world.place]?.scatter?.some(([s]) => s === name) ? 3 : 4;
  }

  /** Renders everything; the order follows the game while it runs. */
  async load({ tracks = Object.keys(TRACKS), onProgress } = {}) {
    const inst = [...new Set(tracks.flatMap((t) => [...TRACKS[t].lanes.map((l) => l.inst), ...Object.keys(TRACKS[t].win || {})]))];
    const jobs = jobsFor({ sfx: Object.keys(SFX), beds: Object.keys(BEDS), instruments: inst })
      .filter((j) => !this.samples.has(`${j.kind}:${j.name}:${j.key}`));
    let done = 0;
    await this.pool.run(jobs, (job, out) => { this.#store(job, out); onProgress?.(++done / jobs.length, job); }, (job) => this.#rank(job));
    this.ready = true;
  }

  #store({ kind, name, key }, { channels, loop, tune }) {
    const buf = this.ctx.createBuffer(channels.length, channels[0].length, SR);
    channels.forEach((c, i) => buf.copyToChannel(c, i));
    this.samples.set(`${kind}:${name}:${key}`, { buf, loop, tune: tune || 1 });
    if (kind === 'inst') { if (!this.zones.has(name)) this.zones.set(name, []); this.zones.get(name).push(key); }
    if (kind === 'bed') this.#refreshPlace();
  }

  /** Renders one sound right now if the background has not got to it yet. */
  prepare(name) {
    const job = { kind: 'sfx', name, key: 0 };
    for (let v = 0; v < SFX[name].n; v++) if (this.samples.has(`sfx:${name}:${v}`)) return;
    this.#store(job, renderJob(job));
  }

  /** Browsers stay silent until the first key or click. Call once at startup. */
  unlockOn(target = globalThis) {
    const go = () => { this.ctx.resume(); };
    for (const e of ['pointerdown', 'keydown', 'touchend']) target.addEventListener(e, go, { passive: true });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.ctx.suspend() : this.ctx.resume()));
    this.timer = setInterval(() => this.tick(), 40);
    return this;
  }

  // ---------- one-shots ----------

  /**
   * Plays a named sound. Options: x (world position) or pan, gain, pitch, strength 0..1, delay,
   * from (seconds into the sample). Unknown names warn once and never throw.
   */
  play(name, o = {}) {
    const d = SFX[name], { ctx } = this;
    if (!d) { if (!this.warned.has(name)) { this.warned.add(name); console.warn(`[audio] unknown sound "${name}"`); } return null; }
    if (ctx.state === 'suspended' && !ctx.startRendering) return null; // never pile up sounds before the first click
    const t = ctx.currentTime + (o.delay || 0);
    if (t - (this.lastTime.get(name) ?? -9) < d.gap) return null;
    let v = Math.floor(this.r() * d.n);
    if (d.n > 1 && v === this.lastVariant.get(name)) v = (v + 1) % d.n;
    const s = this.samples.get(`sfx:${name}:${v}`) || this.samples.get(`sfx:${name}:0`);
    if (!s) return null;
    this.lastVariant.set(name, v); this.lastTime.set(name, t);
    if (this.voices.size > 44) { const old = this.voices.values().next().value; old.stop(0.02); }

    const strength = o.strength ?? 1;
    const level = d.gain * (o.gain ?? 1) * (0.35 + 0.65 * strength) * (d.fixed ? 1 : 0.92 + this.r() * 0.16);
    const rate = (o.pitch ?? 1) * (1 + (this.r() * 2 - 1) * d.pitch) * (1 + (1 - strength) * 0.06);
    const [pan, far] = this.#place(o);
    const h = this.#voice(s.buf, { t, rate, level: level * far, pan, bus: o.bus ?? d.bus, send: d.send, from: o.from });
    if (d.duck) this.duck(d.duck[0] * strength, d.duck[1]);
    return h;
  }

  #place(o) {
    if (o.pan !== undefined) return [o.pan, 1];
    if (o.x === undefined) return [0, 1];
    const d = (o.x - this.listener.x) / this.listener.halfWidth;
    return [clamp(d * 0.75, -0.85, 0.85), 1 / (1 + Math.max(0, Math.abs(d) - 0.8) * 1.6)];
  }

  #voice(buf, { t, rate = 1, level, pan = 0, bus = 'sfx', send = 0, loop = false, from = 0, fade = 0 }) {
    const { ctx } = this;
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), s = ctx.createGain();
    src.buffer = buf; src.playbackRate.value = rate; src.loop = loop;
    g.gain.value = fade ? 0 : level;
    if (fade) g.gain.setTargetAtTime(level, t, fade / 3);
    p.pan.value = pan; s.gain.value = send;
    src.connect(g).connect(p).connect(this.nodes[bus]); p.connect(s).connect(this.nodes.echo[bus]);
    src.start(t, from);
    const h = {
      duration: (buf.duration - from) / rate,
      set: ({ gain, pan: x, pitch }, tc = 0.06) => {
        const now = ctx.currentTime;
        if (gain !== undefined) g.gain.setTargetAtTime(gain * level, now, tc);
        if (x !== undefined) p.pan.setTargetAtTime(x, now, tc);
        if (pitch !== undefined) src.playbackRate.setTargetAtTime(pitch * rate, now, tc);
      },
      stop: (f = 0.1) => { const now = ctx.currentTime; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, f / 4 + 0.002); try { src.stop(now + f * 1.5 + 0.02); } catch { /* already over */ } this.voices.delete(h); },
    };
    if (!loop) this.voices.add(h);
    src.onended = () => { this.voices.delete(h); g.disconnect(); p.disconnect(); s.disconnect(); };
    return h;
  }

  /** Starts a loop (for example 'drag') and returns { set({gain, pan, pitch}), stop(fade) }. */
  loop(name, { gain = 1, x, pan, fade = 0.15, bus = 'sfx', send = 0.12 } = {}) {
    const s = this.samples.get(`bed:${name}:0`);
    if (!s) return { set() {}, stop() {} };
    const [p, far] = this.#place({ x, pan });
    return this.#voice(s.buf, { t: this.ctx.currentTime, level: BEDS[name].gain * gain * far, pan: p, bus, send, loop: true, fade });
  }

  // ---------- notes for the music ----------

  note(inst, midi, t, len, vel, out) {
    const d = INSTRUMENTS[inst], zones = this.zones.get(inst);
    if (!zones) return;
    const drum = midi == null;
    const key = drum ? Math.floor(this.r() * d.hits) : zones.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    const s = this.samples.get(`inst:${inst}:${key}`);
    if (!s) return;
    const { ctx } = this, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = s.buf;
    const rate = (drum ? 1 : 2 ** ((midi - key) / 12) * s.tune) * (1 + (this.r() - 0.5) * 2 * (d.vary || 0));
    src.playbackRate.value = rate;
    g.gain.value = vel ** 1.3;
    src.connect(g).connect(out);
    src.start(t);
    if (s.loop) {
      [src.loopStart, src.loopEnd] = s.loop; src.loop = true;
      const end = t + len, rel = d.release || 0.05;
      g.gain.setValueAtTime(vel ** 1.3, end); g.gain.setTargetAtTime(0, end, rel / 3);
      src.stop(end + rel * 2);
      if (d.vibrato && len > 0.3) {
        const lfo = ctx.createOscillator(), a = ctx.createGain();
        lfo.frequency.value = d.vibrato[0] * (0.95 + this.r() * 0.1);
        a.gain.setValueAtTime(0, t); a.gain.setValueAtTime(0, t + 0.18); a.gain.linearRampToValueAtTime(d.vibrato[1] * rate, t + 0.5);
        lfo.connect(a).connect(src.playbackRate); lfo.start(t); lfo.stop(end + rel * 2);
      }
    }
    src.onended = () => g.disconnect();
  }

  // ---------- the world ----------

  setRoom(id, fade = 0.6) {
    if (this.room === id || !this.rooms[id]) return;
    this.room = id;
    const t = this.ctx.currentTime;
    for (const [k, r] of Object.entries(this.rooms)) {
      r.input.gain.setTargetAtTime(k === id ? 1 : 0, t, fade / 4);
      r.out.gain.setTargetAtTime(k === id ? r.wet : 0, t, k === id ? fade / 4 : fade);
    }
  }

  /** A key of PLACES, or null. Fades between places. */
  setPlace(place, fade = 1.5) {
    this.world.place = place;
    if (PLACES[place]) this.setRoom(PLACES[place].room, fade);
    this.scatterAt.clear();
    this.#refreshPlace(fade);
  }
  /** 0 dry .. 1 downpour */
  setRain(v) { this.world.rain = clamp(v, 0, 1); this.#refreshPlace(2); }
  /** 0 morning .. 1 night; changes which creatures are heard */
  setTime(v) {
    this.world.time = v = clamp(v, 0, 1);
    if (Math.abs(v - (this.shownTime ?? -1)) > 0.004) { this.shownTime = v; this.#refreshPlace(3); }
  }
  /** 'calm' | 'hot' | 'angry' | 'hush' | null */
  setCrowd(mood) { if (mood === this.world.crowd) return; this.world.crowd = mood; this.#refreshPlace(0.7); }

  #refreshPlace(fade = 1.5) {
    const place = PLACES[this.world.place], want = new Map();
    if (place) for (const [bed, k] of Object.entries(place.beds)) want.set(bed, k(this.world));
    const spots = new Set();
    (place?.spots ?? []).forEach(([bed, , , , k], i) => { if (k(this.world) > 0) { spots.add(`${bed}@${i}`); want.set(`${bed}@${i}`, 1); } }); // two forges in one street are two loops
    if (this.world.crowd) want.set(CROWD_BED[this.world.crowd], 1);
    for (const [bed, h] of this.beds) if (!want.get(bed)) { h.stop(fade); this.beds.delete(bed); }
    for (const [bed, k] of want) {
      if (k <= 0) continue;
      const file = bed.split('@')[0];
      if (spots.has(bed) && this.beds.get(bed)?.place === place) continue;
      if (spots.has(bed) && this.beds.has(bed)) { this.beds.get(bed).stop(fade); this.beds.delete(bed); }
      if (this.beds.has(bed)) this.beds.get(bed).set({ gain: k }, fade / 3);
      else if (this.samples.has(`bed:${file}:0`)) {
        const s = this.samples.get(`bed:${file}:0`);
        const h = this.#voice(s.buf, { t: this.ctx.currentTime, level: BEDS[file].gain, bus: 'amb', send: 0.05, loop: true, fade, from: this.r() * 3 });
        if (spots.has(bed)) { h.place = place; h.gain = 0; h.pan = 0; h.set({ gain: 0 }, 0.001); } else h.set({ gain: k }, fade / 3);
        this.beds.set(bed, h);
      }
    }
  }

  /**
   * Everything a place needs, safe to call every frame: compares the wish with what is playing and changes only the difference.
   * street: the place outdoors, a key of PLACES.  inside: null or what the hero has walked into (INDOORS above).
   * x: the hero.  rain 0..1.  Time of day comes from setTime.  fight: true while a fight has its own music.
   * suspicion: 0..1 at the dice table.  ambush: null | 'talk' | 'klin' | 'sojka' | 'won'.
   */
  town({ street = 'mestecko', inside = null, x, rain = 0, suspicion = 0, ambush = null, fight: busy = false } = {}) {
    const outside = soundOf(street, this.world.time); street = outside.place;
    if (this.dying || !PLACES[street]) return;
    const { world, music } = this, place = INDOORS.has(inside) ? inside : street, from = world.place;
    if (x !== undefined) this.listener.x = x;
    if (Math.abs(rain - world.rain) > 0.02 || (rain === 0 && world.rain !== 0)) this.setRain(rain);
    if (place !== from) {
      if (DOORS.has(place) ? from === street : DOORS.has(from) && place === street) this.play('world.door');
      this.setPlace(place, 0.9);
    }
    const fight = place === 'mestecko' && { talk: 1, klin: 2, sojka: 3 }[ambush];
    const [track, level] = fight ? ['most', fight]
      : place === 'herna' ? ['herna', suspicion > 0.55 ? 1 : 0]
      : place === 'krcma' ? ['krcma', world.time > EVENING ? 1 : 0] : place === street ? [outside.track, outside.level] : [TRACK_OF[place] ?? place, nightLevel(TRACK_OF[place] ?? place, world.time)];
    if (busy && !fight) { this.ambush = ambush; return; }
    if (music.track !== track) music.play(track, { level, fade: fight ? 0.5 : 1.4 });
    else music.setLevel(level, fight ? 'beat' : 'bar');
    if (ambush === 'won' && this.ambush !== 'won') music.win();
    this.ambush = ambush;
  }

  /** Loops with an address get louder and turn towards their place as the hero walks. */
  #spots(tc = 0.12) {
    for (const [i, [bed, x, half, reach, k]] of (PLACES[this.world.place]?.spots ?? []).entries()) {
      const h = this.beds.get(`${bed}@${i}`); if (!h) continue;
      const d = x - this.listener.x, near = clamp(1 - Math.max(0, Math.abs(d) - half) / reach, 0, 1) ** 2;
      const gain = Math.round(k(this.world) * near * 200) / 200, pan = clamp((Math.sign(d) * Math.max(0, Math.abs(d) - half)) / 260, -0.75, 0.75);
      if (gain === h.gain && Math.abs(pan - h.pan) < 0.01) continue;
      h.gain = gain; h.pan = pan; h.set({ gain, pan }, tc);
    }
  }

  #scatter() {
    const place = PLACES[this.world.place], t = this.ctx.currentTime;
    if (!place) return;
    for (const [name, lo, hi, k, x] of place.scatter) {
      const due = this.scatterAt.get(name), wait = lo + this.r() * (hi - lo);
      if (due === undefined) { this.scatterAt.set(name, t + this.r() * wait); continue; }
      if (t < due) continue;
      const g = k(this.world);
      this.scatterAt.set(name, t + wait / Math.max(0.3, g));
      if (g > 0 && x !== undefined) { if (Math.abs(x - this.listener.x) < 620) this.play(name, { bus: 'amb', x: x + this.r() * 40 - 20, gain: (0.6 + this.r() * 0.6) * g }); } else if (g > 0) this.play(name, { bus: 'amb', pan: this.r() * 1.7 - 0.85, gain: (0.4 + this.r() * 0.6) * g });
    }
  }

  // ---------- state of the hero ----------

  /** Music steps aside for `hold` seconds. */
  duck(amount, hold = 0.1) {
    const g = this.nodes.duck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1 - clamp(amount, 0, 1) * 0.85, t, 0.012);
    g.setTargetAtTime(1, t + 0.05 + hold, 0.16);
  }

  /** 0 clear .. 1 heard from under water. World and music only; interface stays clear. */
  setMuffle(v, time = 0.4) {
    if (v === this.muffled) return;
    this.muffled = v;
    const f = 20000 * (260 / 20000) ** clamp(v, 0, 1), t = this.ctx.currentTime;
    for (const n of [this.nodes.worldFilter, this.nodes.musicFilter]) { n.frequency.cancelScheduledValues(t); n.frequency.setTargetAtTime(f, t, time / 3); }
  }

  /** Share of health left, 0..1. Below 0.3 the heart is heard and the world closes in. */
  setHealth(v) { this.low = v > 0 && v < 0.3 ? 1 - v / 0.3 : 0; if (!this.dying) this.setMuffle(this.low * 0.28, 0.8); }

  setVolume(bus, v) {
    this.volumes[bus] = v = clamp(v, 0, 1.5);
    const t = this.ctx.currentTime;
    this.nodes[bus].gain.setTargetAtTime(v, t, 0.03);
    (bus === 'music' ? this.nodes.musicSendVol : this.nodes.echo[bus])?.gain.setTargetAtTime(v, t, 0.03);
  }

  // ---------- return by death ----------

  /** The blow, then everything drowns. Lasts as long as the core's dying state. */
  die() {
    this.dying = true; this.low = 0;
    this.play('death.fall');
    this.setMuffle(1, 0.9);
    this.setRoom('void', 0.8);
    this.music.stop(1.4);
    this.nodes.ambFade.gain.setTargetAtTime(0.25, this.ctx.currentTime, 0.4);
    this.play('bell.morning', { delay: 0.75, gain: 0.75 });
  }

  /** The day runs backwards for `seconds` (at most 4) and cuts off exactly at the end. */
  rewind({ returnsLeft = 2, seconds = 4 } = {}) {
    const t = this.ctx.currentTime, len = clamp(seconds, 0.3, 4);
    this.nodes.ambFade.gain.setTargetAtTime(0, t, 0.1);
    this.rewinding = this.play(`return.rewind.${clamp(Number.isFinite(returnsLeft) ? returnsLeft : 2, 0, 2)}`, { from: 4 - len });
    return this.rewinding;
  }

  /** Air, a ring cracking, the morning bell. Also call it when the player skips the rewind. */
  wake({ place = 'ulicka', rain = 1, track = 'ulicka' } = {}) {
    const t = this.ctx.currentTime;
    this.rewinding?.stop(0.02); this.rewinding = null; this.dying = false;
    this.setMuffle(0, 0.05); this.low = 0;
    this.world.rain = rain; this.world.time = 0; this.world.crowd = null;
    this.setPlace(place, 0.3);
    this.nodes.ambFade.gain.cancelScheduledValues(t);
    this.nodes.ambFade.gain.setValueAtTime(0, t);
    this.nodes.ambFade.gain.setTargetAtTime(1, t + 0.55, 0.9); // the rain comes back a breath later
    this.play('return.wake');
    if (track) this.music.play(track, { delay: 5.2 });
  }

  /** Last death on Normal: the motif stops before its final note and only rain is left, then nothing. */
  final() {
    const t = this.ctx.currentTime;
    this.music.stop(0.5); this.setRoom('void'); this.play('death.final');
    this.nodes.ambFade.gain.cancelScheduledValues(t);
    this.nodes.ambFade.gain.setTargetAtTime(0.5, t, 0.5);
    this.nodes.ambFade.gain.setTargetAtTime(0, t + 7.5, 1.2);
  }

  /** New game or menu: clears whatever death left behind. */
  reset() {
    const t = this.ctx.currentTime;
    this.dying = false; this.low = 0; this.setMuffle(0, 0.1);
    this.nodes.ambFade.gain.cancelScheduledValues(t);
    this.nodes.ambFade.gain.setTargetAtTime(1, t, 0.3);
  }

  tick() {
    if (this.ctx.state === 'suspended' && !this.ctx.startRendering) return;
    this.music.tick(this.ctx.currentTime + LOOKAHEAD);
    if (!this.dying) { this.#scatter(); this.#spots(); }
    if (this.low > 0 && this.ctx.currentTime >= this.nextBeat) {
      this.nextBeat = this.ctx.currentTime + 1.05 - this.low * 0.4;
      this.play('hero.heartbeat', { gain: 0.45 + this.low * 0.55 });
    }
  }
}
