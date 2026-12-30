// Seamless loops: weather, crowd, and the clapper dragged over the ground.
import { Sketch, SR, Svf, loopNoise, normalize, rng } from './dsp.js';

/** Slow random curve around 1, periodic over the loop. */
function drift(seconds, depth, seed) {
  const r = rng(seed);
  const waves = [1, 2, 3, 5, 7].map((k) => [k, r() * 6.283, depth / Math.sqrt(k)]);
  return (t) => { let v = 1; for (const [k, p, a] of waves) v += a * Math.sin((6.283185 * k * t) / seconds + p); return Math.max(0, v); };
}

function bed(seconds, seed, layers, extra) {
  return [0, 1].map((ch) => {
    const s = new Sketch(seconds + 1, seed + ch * 101);
    for (const { type, f, q = 0.6, amp, depth = 0, fDepth = 0 } of layers) {
      const flt = new Svf(), g = drift(seconds + 1, depth, seed + f), w = drift(seconds + 1, fDepth, seed + f + 1);
      let k = 1;
      for (let i = 0; i < s.b.length; i++) {
        if ((i & 63) === 0) { k = g(i / SR); flt.set(f * (fDepth ? w(i / SR) : 1), q); }
        s.b[i] += flt.run(s.r() * 2 - 1, type) * amp * k;
      }
    }
    extra?.(s, seconds + 1);
    return normalize(loopNoise(s.b, 1), 0.7);
  });
}

const drops = (perSecond, lo, hi, amp) => (s, len) => {
  for (let i = 0; i < perSecond * len; i++) {
    const f = s.rand(lo, hi);
    s.thump(s.r() * (len - 0.1), { f0: f * 0.8, f1: f * 1.5, sweep: 0.012, d: s.rand(0.003, 0.012), a: 0.001, amp: amp * s.r() ** 2 });
  }
};

const crackle = (perSecond, amp) => (s, len) => {
  for (let i = 0; i < perSecond * len; i++) s.noise(s.r() * (len - 0.05), { a: 0.0003, d: s.rand(0.0008, 0.006), type: 'hp', f: s.rand(900, 5200), amp: amp * s.r() ** 3 });
};

const babble = (count, lo, hi, vowels, amp) => (s, len) => {
  for (let i = 0; i < count; i++) {
    const f = s.rand(lo, hi), d = s.rand(0.15, 0.7), v = () => vowels[Math.floor(s.r() * vowels.length)];
    s.voice(s.r() * (len - d - 0.05), d, { f0: f, f1: f * s.rand(0.8, 1.25), from: v(), to: v(), breath: 0.3, rough: 0.05, amp: amp * s.rand(0.2, 1), size: s.rand(0.88, 1.15) });
  }
};

export const BEDS = {
  rain: { gain: 0.21, render: () => bed(9, 1, [
    { type: 'bp', f: 5200, q: 0.4, amp: 0.55, depth: 0.12 }, { type: 'bp', f: 1300, q: 0.4, amp: 0.4, depth: 0.15 }, { type: 'lp', f: 240, amp: 0.35, depth: 0.2 },
  ], drops(150, 900, 4200, 0.5)) },
  stream: { gain: 0.16, render: () => bed(7, 2, [{ type: 'bp', f: 620, q: 0.8, amp: 0.4, depth: 0.25, fDepth: 0.15 }], drops(70, 350, 1500, 0.8)) },
  wind: { gain: 0.16, render: () => bed(11, 3, [
    { type: 'bp', f: 340, q: 1.1, amp: 0.8, depth: 0.5, fDepth: 0.22 }, { type: 'bp', f: 2400, q: 0.5, amp: 0.13, depth: 0.7 },
  ]) },
  crowdCalm: { gain: 0.15, render: () => bed(8, 4, [{ type: 'bp', f: 500, q: 0.6, amp: 0.25, depth: 0.2 }], babble(80, 95, 220, ['uh', 'o', 'a', 'e'], 0.5)) },
  crowdHot: { gain: 0.26, render: () => bed(8, 5, [{ type: 'bp', f: 1100, q: 0.5, amp: 0.6, depth: 0.3 }], babble(130, 130, 330, ['a', 'e', 'a', 'o'], 0.6)) },
  crowdAngry: { gain: 0.24, render: () => bed(8, 6, [{ type: 'bp', f: 420, q: 0.6, amp: 0.5, depth: 0.3 }], babble(110, 85, 170, ['u', 'o', 'u', 'uh'], 0.7)) },
  hush: { gain: 0.05, render: () => bed(6, 7, [{ type: 'lp', f: 300, amp: 0.5, depth: 0.2 }]) },
  // Town. `spot` beds sit at one point of the street and are heard only near it.
  river: { gain: 0.2, render: () => bed(9, 9, [{ type: 'bp', f: 420, q: 0.6, amp: 0.6, depth: 0.25, fDepth: 0.12 }, { type: 'bp', f: 1900, q: 0.5, amp: 0.16, depth: 0.4 }], drops(45, 260, 1000, 0.6)) },
  wheel: { gain: 0.24, render: () => bed(6, 10, [{ type: 'bp', f: 900, q: 0.5, amp: 0.5, depth: 0.45 }], (s, len) => { // paddles dip, the axle groans
    for (let t = 0.1; t < len - 0.8; t += 0.75) { s.noise(t, { a: 0.05, d: 0.09, f: 1200, f2: 500, q: 0.5, amp: 0.9 }); s.thump(t + 0.04, { f0: 150, f1: 85, d: 0.06, amp: 0.5 }); for (let k = 0; k < 9; k++) s.modes(t + 0.2 + k * 0.034, [[205 + k * 5, 0.3, 0.02], [560 + k * 9, 0.16, 0.012]], 0.5); }
  }) },
  forge: { gain: 0.24, render: () => bed(7, 11, [{ type: 'lp', f: 260, amp: 0.9, depth: 0.35 }, { type: 'bp', f: 780, q: 0.5, amp: 0.28, depth: 0.4 }], crackle(26, 0.9)) },
  hearth: { gain: 0.13, render: () => bed(7, 12, [{ type: 'lp', f: 200, amp: 0.55, depth: 0.4 }, { type: 'bp', f: 1100, q: 0.5, amp: 0.08, depth: 0.5 }], crackle(14, 1)) },
  roof: { gain: 0.2, render: () => bed(8, 13, [{ type: 'lp', f: 520, amp: 0.7, depth: 0.14 }, { type: 'bp', f: 1300, q: 0.5, amp: 0.1, depth: 0.2 }], drops(60, 240, 700, 0.6)) },
  hull: { gain: 0.2, render: () => bed(9, 14, [{ type: 'lp', f: 190, amp: 0.8, depth: 0.5 }], (s, len) => { // water slapping the planks from outside
    for (let i = 0; i < 9; i++) { const t = s.r() * (len - 1); s.noise(t, { a: 0.09, d: 0.12, type: 'lp', f: 620, f2: 240, amp: s.rand(0.4, 1) }); s.thump(t + 0.08, { f0: 120, f1: 70, d: 0.06, a: 0.01, amp: 0.35 }); }
  }) },
  market: { gain: 0.16, render: () => bed(9, 15, [{ type: 'bp', f: 650, q: 0.5, amp: 0.22, depth: 0.3 }], babble(110, 105, 280, ['a', 'e', 'o', 'uh', 'i'], 0.5)) },
  tavernQuiet: { gain: 0.09, render: () => bed(8, 16, [{ type: 'lp', f: 300, amp: 0.3, depth: 0.3 }], babble(22, 90, 170, ['uh', 'o', 'a'], 0.6)) },
  tavernFull: { gain: 0.17, render: () => bed(10, 17, [{ type: 'bp', f: 600, q: 0.5, amp: 0.3, depth: 0.3 }], (s, len) => {
    babble(150, 95, 260, ['a', 'o', 'e', 'uh', 'a'], 0.5)(s, len);
    for (let i = 0; i < 14; i++) { const t = s.r() * (len - 0.3), f = s.rand(420, 760); s.modes(t, [[f, 0.6, 0.03], [f * 2.3, 0.4, 0.02], [f * 4.1, 0.2, 0.01]], s.rand(0.3, 0.8)); } // mugs
  }) },
  tavernWall: { gain: 0.3, render: () => bed(10, 18, [{ type: 'lp', f: 240, amp: 0.3, depth: 0.3 }], (s, len) => { // the same evening through a door
    babble(120, 95, 230, ['a', 'o', 'uh'], 0.6)(s, len); s.filter('lp', 420).filter('lp', 600);
  }) },
  // Outdoors and the big city.
  leaves: { gain: 0.2, render: () => bed(11, 20, [{ type: 'bp', f: 3400, q: 0.4, amp: 0.42, depth: 0.75 }, { type: 'bp', f: 900, q: 0.5, amp: 0.3, depth: 0.6 }], (s, len) => { // gusts run through the crowns one after another
    for (let i = 0; i < 6; i++) { const t = s.r() * (len - 2.6); s.swell(t, s.rand(1.4, 2.5), { f: 1700, peakF: 4200, q: 0.5, amp: s.rand(0.3, 0.7), peak: 0.45 }); }
  }) },
  grass: { gain: 0.17, render: () => bed(10, 21, [{ type: 'bp', f: 2300, q: 0.4, amp: 0.34, depth: 0.8 }, { type: 'lp', f: 380, amp: 0.55, depth: 0.6 }], (s, len) => {
    for (let i = 0; i < 5; i++) s.swell(s.r() * (len - 2.2), s.rand(1.1, 2.1), { f: 1200, peakF: 3000, q: 0.5, amp: s.rand(0.3, 0.6), peak: 0.4 });
  }) },
  cave: { gain: 0.3, render: () => bed(12, 22, [{ type: 'lp', f: 130, amp: 1.1, depth: 0.5 }, { type: 'bp', f: 310, q: 3, amp: 0.22, depth: 0.7 }], (s, len) => { // the mountain breathes and now and then lets a pebble go
    for (let i = 0; i < 3; i++) { let t = s.r() * (len - 1.5); for (let k = 0; k < 6; k++) { s.modes(t, [[s.rand(700, 1500), 0.3, 0.012]], 0.5 * 0.8 ** k); t += s.rand(0.05, 0.2); } }
  }) },
  furnace: { gain: 0.26, render: () => bed(8, 23, [{ type: 'lp', f: 170, amp: 1.2, depth: 0.25 }, { type: 'bp', f: 520, q: 0.6, amp: 0.36, depth: 0.45 }], crackle(12, 0.7)) },
  exchange: { gain: 0.15, render: () => bed(9, 24, [{ type: 'bp', f: 800, q: 0.5, amp: 0.2, depth: 0.3 }], (s, len) => { // everybody shouts a number, nobody listens
    babble(150, 120, 330, ['a', 'e', 'i', 'o', 'a'], 0.45)(s, len);
    for (let i = 0; i < 26; i++) s.noise(s.r() * (len - 0.2), { a: 0.006, d: 0.03, f: 3200, q: 0.6, amp: 0.3 * s.r() });
  }) },
  lava: { gain: 0.28, render: () => bed(9, 25, [{ type: 'lp', f: 150, amp: 1.2, depth: 0.4 }, { type: 'bp', f: 360, q: 0.8, amp: 0.3, depth: 0.6 }], (s, len) => { // thick bubbles, far apart
    for (let i = 0; i < 16; i++) { const f = s.rand(70, 170); s.thump(s.r() * (len - 0.4), { f0: f, f1: f * 1.8, sweep: 0.06, d: 0.07, a: 0.01, amp: 0.7 * s.r() }); }
    crackle(5, 0.4)(s, len);
  }) },
  mushrooms: { gain: 0.2, render: () => bed(11, 26, [{ type: 'lp', f: 260, amp: 0.7, depth: 0.7 }], (s, len) => { // roots creak, caps breathe out
    for (let i = 0; i < 5; i++) s.swell(s.r() * (len - 2), s.rand(1.1, 1.9), { f: 420, peakF: 1100, q: 0.8, amp: s.rand(0.3, 0.6), peak: 0.6 });
    for (let i = 0; i < 4; i++) { let t = s.r() * (len - 1); for (let k = 0; k < 7; k++) { s.modes(t, [[s.rand(260, 420), 0.4, 0.014]], 0.3); t += s.rand(0.03, 0.09); } }
  }) },
  ice: { gain: 0.19, render: () => bed(12, 27, [{ type: 'bp', f: 620, q: 4, amp: 0.5, depth: 0.8 }, { type: 'bp', f: 2100, q: 3, amp: 0.12, depth: 0.8 }], (s, len) => { // a draught whistling through a crack
    for (let i = 0; i < 6; i++) s.modes(s.r() * (len - 1.2), [[s.rand(1700, 3600), 0.2, 0.3], [s.rand(3800, 5600), 0.1, 0.15]], 0.4, 0.004);
  }) },
  drag: { gain: 0.5, render: () => bed(4, 8, [
    { type: 'lp', f: 420, amp: 0.9, depth: 0.35 }, { type: 'bp', f: 1500, q: 0.8, amp: 0.22, depth: 0.5 },
  ], (s, len) => { // iron catching on stones
    for (let i = 0; i < 46; i++) { const f = 205 * s.rand(0.98, 1.02); s.modes(s.r() * (len - 0.5), [[f, 0.8, 0.09], [f * 1.72, 0.6, 0.07], [f * 2.66, 0.5, 0.05], [f * 4.13, 0.3, 0.03]], s.r() ** 2 * 0.75); }
    for (let i = 0; i < 160; i++) s.noise(s.r() * (len - 0.1), { a: 0.0005, d: 0.004, f: s.rand(900, 3600), q: 1.4, amp: 0.6 * s.r() ** 2 });
  }) },
};
