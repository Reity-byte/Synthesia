// The band: cimbál, hurdy-gurdy, bagpipe, fujara, rough low strings, frame drums, feet and hands.
// Every note is rendered once, then played back at small pitch shifts.
import { Sketch, SR, Svf, dcBlock, midiHz, normalize, rng, seamless } from './dsp.js';

const TAU = Math.PI * 2;
const range = (a, b, step) => { const o = []; for (let m = a; m <= b; m += step) o.push(m); return o; };
const peakAt = (f, c, w) => Math.exp(-(((Math.log2(f / c)) / w) ** 2));

/** Struck strings: three detuned courses, slight inharmonicity, a hammer knock. soft 0..1 */
export function cimbalNote(midi, { soft = 0.3, seconds = 3, muted = false } = {}) {
  const f = midiHz(midi);
  const s = new Sketch(seconds, Math.round(midi * 31 + soft * 100) + (muted ? 7 : 0));
  const base = (muted ? 0.09 : 1.15) * (220 / f) ** 0.45;
  for (const [cents, g] of [[-3.1, 0.9], [0, 1], [3.7, 0.8]]) {
    const list = [];
    for (let n = 1; n <= 18; n++) {
      const fn = f * 2 ** (cents / 1200) * n * Math.sqrt(1 + 0.00022 * n * n);
      if (fn > 12000) break;
      const strike = Math.abs(Math.sin(Math.PI * n * 0.115)) + 0.12; // hammer near the bridge
      list.push([fn, (strike / n ** 0.55) * Math.exp(-n * (0.06 + soft * 0.32)), base / (1 + n * 0.2)]);
    }
    s.modes(0, list, g, 0.0008 + soft * 0.0015);
  }
  s.noise(0, { d: 0.006, f: 1800 - soft * 900, q: 0.7, amp: 0.9 - soft * 0.6 });
  s.modes(0, [[190, 0.5, 0.05], [310, 0.35, 0.04]], 0.9 - soft * 0.4); // soundboard
  return s.done(0.85, 0.1);
}

/**
 * Sustained tone from exact harmonics of a 2 s loop, so it repeats without a seam.
 * Returns the true pitch so the player can correct the tiny rounding.
 */
function sustained(midi, { voices, spectrum, wobble = () => 1, noise, attack = 0.05, seed = 1 }) {
  const LOOP = 2, PRE = 0.5, want = midiHz(midi), r = rng(seed + midi);
  const n = Math.round((PRE + LOOP) * SR);
  const b = new Float32Array(n);
  const root = Math.round(want * LOOP) / LOOP;
  for (const [offset, gain] of voices) {
    const f0 = root + offset; // multiples of 0.5 Hz keep the loop exact
    for (let h = 1; h * f0 < 9000 && h < 60; h++) {
      const a = spectrum(h, h * f0) * gain;
      if (a < 0.0008) continue;
      const w = (TAU * h * f0) / SR, c = 2 * Math.cos(w), ph = r() * TAU;
      let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w);
      for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; b[i] += y * a; }
    }
  }
  for (let i = 0; i < n; i++) b[i] *= wobble(i / SR);
  if (noise) {
    normalize(b, 0.8);
    for (const [f, q, amp] of noise(want)) {
      const flt = new Svf(); flt.set(f, q);
      for (let i = 0; i < n; i++) b[i] += flt.run(r() * 2 - 1, 'bp') * amp;
    }
  }
  dcBlock(b);
  seamless(b, PRE, PRE + LOOP, 0.2);
  normalize(b, 0.7);
  for (let i = 0; i < attack * SR; i++) b[i] *= (i / (attack * SR)) ** 1.5;
  return { data: b, loop: [PRE, PRE + LOOP], tune: want / root };
}

const drum = (seconds, n, draw) => ({ hits: n, render: (v) => { const s = new Sketch(seconds, 4000 + v * 17); draw(s); return { data: s.done(0.9) }; } });

export const INSTRUMENTS = {
  cimbal: { notes: range(45, 87, 2), vary: 0.001, render: (m) => ({ data: cimbalNote(m, { soft: 0.22, seconds: 3 }) }) },
  cimbalSoft: { notes: range(45, 82, 3), vary: 0.001, render: (m) => ({ data: cimbalNote(m, { soft: 0.85, seconds: 3.4 }) }) },
  cimbalMuted: { notes: range(38, 77, 3), vary: 0.002, render: (m) => ({ data: cimbalNote(m, { soft: 0.4, seconds: 0.5, muted: true }) }) },

  gurdy: {
    notes: range(33, 60, 3), release: 0.5,
    render: (m) => sustained(m, {
      seed: 11, attack: 0.35, voices: [[0, 1], [0.5, 0.7], [-0.5, 0.5]],
      spectrum: (h, f) => (1 / h ** 0.9) * (0.25 + peakAt(f, 420, 0.8) + 0.8 * peakAt(f, 1500, 0.5)) * (f > 4500 ? 0.3 : 1),
      wobble: (t) => 1 + 0.13 * Math.sin(TAU * 1.5 * t) + 0.05 * Math.sin(TAU * 5 * t), // the wheel turning
      noise: () => [[2600, 0.8, 0.025]],
    }),
  },
  pipe: {
    notes: range(60, 84, 3), release: 0.035, vibrato: [5.2, 0.0035],
    render: (m) => sustained(m, {
      seed: 21, attack: 0.012, voices: [[0, 1], [0.5, 0.25]],
      spectrum: (h, f) => (h % 2 ? 1 : 0.6) * (1 / h ** 0.35) * (0.18 + peakAt(f, 1150, 0.55) + 0.55 * peakAt(f, 2700, 0.35)) * Math.exp(-f / 5200),
      noise: () => [[1800, 0.6, 0.02]],
    }),
  },
  fujara: {
    notes: range(50, 81, 3), release: 0.25, vibrato: [4.3, 0.006],
    render: (m) => sustained(m, {
      seed: 31, attack: 0.13, voices: [[0, 1]],
      spectrum: (h) => [0, 1, 0.32, 0.2, 0.06, 0.03][h] || 0,
      noise: (f) => [[f, 9, 0.35], [f * 2, 6, 0.16], [3300, 0.7, 0.05]],
    }),
  },
  strings: {
    notes: range(33, 81, 4), release: 0.12, vibrato: [5.6, 0.003],
    render: (m) => sustained(m, {
      seed: 41, attack: 0.07, voices: [[0, 1], [0.5, 0.8], [-0.5, 0.8], [1, 0.4]],
      spectrum: (h, f) => (1 / h) * (0.35 + peakAt(f, 300, 0.7) + 0.7 * peakAt(f, 1100, 0.6) + 0.4 * peakAt(f, 2800, 0.4)),
      noise: () => [[1900, 0.6, 0.035]],
    }),
  },
  chug: { // short, angry bow strokes close to the bridge
    notes: range(33, 60, 3), vary: 0.002,
    render: (m) => {
      const { data } = sustained(m, {
        seed: 51, attack: 0.006, voices: [[0, 1], [0.5, 0.9], [-1, 0.6]],
        spectrum: (h, f) => (1 / h ** 0.8) * (0.4 + peakAt(f, 260, 0.7) + peakAt(f, 1300, 0.7)),
        noise: () => [[1500, 0.5, 0.12]],
      });
      const s = new Sketch(0.42, m);
      s.b.set(data.subarray(0, s.b.length));
      for (let i = 0; i < s.b.length; i++) s.b[i] *= Math.exp(-(i / SR) / 0.085);
      s.noise(0, { d: 0.02, f: 1300, q: 0.6, amp: 0.4 });
      return { data: s.drive(1.9).done(0.85) };
    },
  },

  // Percussion: `hits` variants instead of notes
  frame: drum(0.9, 4, (s) => { const k = s.rand(0.97, 1.03); s.thump(0, { f0: 150 * k, f1: 82 * k, sweep: 0.03, d: 0.15, a: 0.002 }); s.modes(0, [[158 * k, 0.4, 0.09], [212 * k, 0.3, 0.07], [305 * k, 0.16, 0.05]], 0.9); s.noise(0, { d: 0.02, type: 'lp', f: 1500, amp: 0.5 }); }),
  frameSlap: drum(0.35, 4, (s) => { s.noise(0, { d: 0.014, f: 1900, q: 0.9, amp: 1 }); s.modes(0, [[330, 0.6, 0.035], [520, 0.4, 0.025], [830, 0.3, 0.015]], 0.8); }),
  bigDrum: drum(1.4, 4, (s) => { s.thump(0, { f0: 130, f1: 47, sweep: 0.045, d: 0.26, amp: 1.2 }); s.thump(0, { f0: 210, f1: 98, sweep: 0.02, d: 0.09, amp: 0.6 }); s.noise(0, { d: 0.028, type: 'lp', f: 1700, amp: 0.8 }); s.drive(1.8); }),
  stomp: drum(0.6, 4, (s) => { for (let i = 0; i < 9; i++) { const t = s.r() * 0.03; s.thump(t, { f0: s.rand(120, 170), f1: s.rand(55, 80), sweep: 0.02, d: 0.06, amp: 0.4 }); s.noise(t, { d: 0.018, type: 'lp', f: 1100, amp: 0.35 }); } s.noise(0.02, { a: 0.01, d: 0.05, f: 2600, q: 0.4, amp: 0.1 }); s.drive(1.7); }),
  clap: drum(0.4, 4, (s) => { for (let i = 0; i < 8; i++) s.noise(s.r() * 0.024, { a: 0.0004, d: s.rand(0.006, 0.013), f: s.rand(950, 2100), q: 1.5, amp: s.rand(0.5, 1) }); s.noise(0.015, { d: 0.05, f: 1500, q: 0.5, amp: 0.16 }); }),
  stick: drum(0.2, 5, (s) => { const f = s.rand(760, 860); s.modes(0, [[f, 1, 0.022], [f * 2.3, 0.6, 0.014], [f * 3.7, 0.35, 0.008]], 1); s.noise(0, { d: 0.003, type: 'hp', f: 3000, amp: 0.4 }); }),
  shaker: drum(0.2, 5, (s) => { s.noise(0, { a: 0.012, d: 0.022, type: 'hp', f: 4800, amp: 0.8 }); for (let i = 0; i < 6; i++) s.modes(s.r() * 0.03, [[s.rand(4200, 7800), 0.3, 0.02]], 0.5); }),
  iron: drum(0.9, 4, (s) => { const f = 293.7 * s.rand(0.995, 1.005); s.modes(0, [[f, 0.7, 0.2], [f * 1.414, 0.8, 0.16], [f * 2.31, 0.6, 0.1], [f * 3.9, 0.45, 0.05], [f * 5.8, 0.3, 0.03]], 1); s.noise(0, { d: 0.005, type: 'hp', f: 2500, amp: 0.7 }); s.drive(1.5); }),
  hey: drum(0.8, 3, (s) => {
    for (let i = 0; i < 10; i++) {
      const f = s.rand(105, 190), t = s.r() * 0.035;
      s.noise(t, { a: 0.015, d: 0.03, f: 1500, amp: 0.08 });
      s.voice(t + 0.02, s.rand(0.2, 0.3), { f0: f * 1.12, f1: f * 0.92, from: 'e', to: 'i', breath: 0.3, rough: 0.06, amp: 0.35, size: s.rand(0.92, 1.1), rel: 0.12 });
    }
  }),
};
