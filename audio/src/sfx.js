// One-shot sounds. Each entry renders `n` variants once at load time.
//   gain   mix level            pitch  random pitch spread (fraction)
//   bus    sfx | ui | amb       send   how much goes to the room reverb
//   gap    shortest time in seconds between two plays, so stacked hits don't blur
//   duck   how far the music dips (0..1) and for how long
import { Sketch, midiHz, noteMidi, normalize, SR } from './dsp.js';
import { cimbalNote } from './instruments.js';

const seedOf = (name, v) => [...name].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261 ^ (v * 7919));

// ---------- building blocks ----------

const wood = (s, t, f, amp, len = 1) => s.modes(t, [
  [f, 1, 0.035 * len], [f * 2.41, 0.55, 0.022 * len], [f * 3.9, 0.3, 0.012 * len], [f * 5.3, 0.18, 0.007 * len],
], amp);

const water = (s, t, amp, big = 1) => {
  s.noise(t, { a: 0.004, d: 0.05 * big, f: 2600, f2: 900, sweep: 0.06, q: 0.6, amp: amp * 0.8 });
  for (let i = 0; i < 9 * big; i++) {
    const f = s.rand(500, 1700);
    const at = t + 0.01 + s.r() ** 1.6 * 0.22 * big;
    s.thump(at, { f0: f * 0.7, f1: f * 1.5, sweep: 0.02, d: s.rand(0.008, 0.02), a: 0.002, amp: amp * s.rand(0.08, 0.3) });
  }
  return s;
};

const drip = (s, t, f, amp) => s
  .thump(t, { f0: f, f1: f * 1.9, sweep: 0.03, d: 0.022, a: 0.0015, amp })
  .thump(t + 0.028, { f0: f * 1.25, f1: f * 2.2, sweep: 0.025, d: 0.03, a: 0.002, amp: amp * 0.55 })
  .noise(t, { d: 0.004, type: 'hp', f: 4000, amp: amp * 0.25 });

/** A fist or club landing on a body. w = weight 0..1. */
const flesh = (s, t, w) => {
  const k = s.rand(0.9, 1.12);
  s.noise(t, { a: 0.0003, d: 0.004, type: 'hp', f: 2600, amp: 0.5 });
  s.noise(t, { d: 0.014 + 0.01 * w, f: 1500 * k, f2: 700, sweep: 0.02, q: 0.9, amp: 1.1 });
  s.noise(t + 0.002, { d: 0.04 + 0.05 * w, type: 'lp', f: 900, f2: 220, sweep: 0.03, amp: 1.2 + w });
  s.thump(t, { f0: (230 - 60 * w) * k, f1: 78 - 26 * w, sweep: 0.022 + 0.015 * w, d: 0.06 + 0.11 * w, amp: 1 + 0.5 * w });
  s.noise(t + 0.045, { a: 0.02, d: 0.05, f: 1900, q: 0.5, amp: 0.07 }); // cloth settling
  return s;
};

const chain = (s, t, n, spread, amp, base = 3100) => {
  for (let i = 0; i < n; i++) {
    const f = base * s.rand(0.75, 1.4);
    s.modes(t + s.r() * spread, [[f, 1, 0.03], [f * 1.51, 0.6, 0.02], [f * 2.3, 0.4, 0.012]], amp * s.rand(0.3, 1));
  }
  return s;
};

const coin = (s, t, amp, f = 3300) => s.modes(t, [
  [f, 1, 0.11], [f * 1.48, 0.7, 0.09], [f * 2.07, 0.5, 0.06], [f * 2.83, 0.35, 0.035],
], amp * s.rand(0.8, 1)).noise(t, { d: 0.002, type: 'hp', f: 5000, amp: amp * 0.5 });

/** Hammer on an anvil: bright, inharmonic, with a clear pitch. len = how long it rings. */
const ring = (s, t, f, amp, len = 0.2) => s.modes(t, [
  [f, 1, len], [f * 1.506, 0.5, len * 0.7], [f * 2.41, 0.4, len * 0.45], [f * 3.87, 0.22, len * 0.2],
], amp).noise(t, { d: 0.003, type: 'hp', f: 4200, amp: amp * 0.7 });

/** One stone of the circle: a struck pillar, all four in the bell's mode, never randomised. */
const tone = (f) => def(2.6, (s) => { s.modes(0, [[f, 1, 0.7], [f * 2.004, 0.6, 0.45], [f * 3.01, 0.3, 0.25], [f * 4.2, 0.2, 0.1]], 0.9, 0.002); s.thump(0, { f0: 140, f1: 70, d: 0.05, amp: 0.5 }); }, { gain: 0.4, n: 1, pitch: 0, send: 0.6, fixed: true });
const cowbell = (s, t, f, amp) => s.modes(t, [[f, 1, 0.07], [f * 1.48, 0.8, 0.05], [f * 2.67, 0.35, 0.025], [f * 4.1, 0.15, 0.01]], amp);

const paper = (s, t, dur, amp, f = 3600) => {
  s.swell(t, dur, { f: f * 0.6, peakF: f, q: 0.6, amp: amp * 0.7, peak: 0.35 });
  for (let i = 0; i < dur * 120; i++) {
    s.noise(t + s.r() * dur, { a: 0.0003, d: s.rand(0.0008, 0.004), type: 'hp', f: s.rand(1500, 5000), amp: amp * s.r() ** 3 * 0.9 });
  }
  return s;
};

const pluck = (s, t, note, amp, soft = 0.6) => s.add(t, cimbalNote(typeof note === 'string' ? noteMidi(note) : note, { soft, seconds: 2.4 }), amp);

const heartbeat = (s, t, amp) => s
  .thump(t, { f0: 92, f1: 46, sweep: 0.04, d: 0.075, a: 0.006, amp })
  .noise(t, { a: 0.004, d: 0.03, type: 'lp', f: 260, amp: amp * 0.5 })
  .thump(t + 0.21, { f0: 78, f1: 42, sweep: 0.04, d: 0.06, a: 0.006, amp: amp * 0.65 });

const crowdShout = (s, t, amp, n = 9) => {
  for (let i = 0; i < n; i++) {
    const f = s.rand(105, 185), at = t + s.r() ** 1.5 * 0.06, z = s.rand(0.92, 1.1);
    s.noise(at, { a: 0.02, d: 0.03, f: 1500 * z, q: 0.8, amp: amp * 0.12 });
    s.voice(at + 0.03, s.rand(0.24, 0.36), { f0: f * 1.12, f1: f * 0.9, from: 'e', to: 'i', breath: 0.3, amp: amp * s.rand(0.5, 1) / Math.sqrt(n), size: z, rough: 0.06, rel: 0.14 });
  }
  return s;
};

// ---------- footsteps: heel + sole, coloured by the ground ----------

const STEP = {
  stone: (s, t, k) => { s.noise(t, { d: 0.006, f: 2400, q: 1, amp: 0.7 * k }); s.modes(t, [[620, 1, 0.012], [1370, 0.5, 0.008]], 0.35 * k); s.thump(t, { f0: 170, f1: 90, sweep: 0.01, d: 0.028, amp: 0.55 * k }); },
  wetstone: (s, t, k) => { STEP.stone(s, t, k * 0.85); s.noise(t + 0.004, { a: 0.004, d: 0.028, f: 4200, f2: 2100, q: 0.6, amp: 0.45 * k }); s.thump(t + 0.02, { f0: 700, f1: 1500, sweep: 0.02, d: 0.01, a: 0.002, amp: 0.09 * k }); },
  puddle: (s, t, k) => { s.thump(t, { f0: 150, f1: 80, sweep: 0.012, d: 0.03, amp: 0.4 * k }); water(s, t, 0.8 * k, 1); },
  dirt: (s, t, k) => { s.thump(t, { f0: 130, f1: 68, sweep: 0.014, d: 0.04, amp: 0.7 * k }); s.noise(t, { a: 0.002, d: 0.022, type: 'lp', f: 1300, f2: 500, amp: 0.8 * k }); for (let i = 0; i < 7; i++) s.noise(t + s.r() * 0.07, { a: 0.0004, d: 0.003, f: s.rand(2200, 5200), q: 1.5, amp: 0.22 * k * s.r() }); },
  wood: (s, t, k) => { wood(s, t, 235 * s.rand(0.94, 1.07), 0.75 * k, 1.3); s.thump(t, { f0: 150, f1: 95, sweep: 0.012, d: 0.05, amp: 0.6 * k }); s.noise(t, { d: 0.007, f: 1600, amp: 0.4 * k }); },
  straw: (s, t, k) => { s.thump(t, { f0: 110, f1: 65, sweep: 0.014, d: 0.03, amp: 0.4 * k }); for (let i = 0; i < 26; i++) s.noise(t + s.r() ** 1.4 * 0.13, { a: 0.0004, d: s.rand(0.001, 0.005), type: 'hp', f: s.rand(1800, 4500), amp: 0.32 * k * s.r() }); },
};
export const SURFACES = Object.keys(STEP);

// ---------- the bell ----------

/**
 * The town bell, tuned to D. Its partials D, F, A and the wrong one, G#, are also the notes of the
 * hero's motif and of every tune in the game, so all music grows out of this one object.
 */
const bell = (s, t, amp, { note = 'D4', len = 1, cracked = false } = {}) => {
  const f = midiHz(noteMidi(note));
  const k = cracked ? 0.42 * len : len;
  const parts = [[0.5, 0.55, 2.6], [1, 1, 2], [1.189, 0.6, 1.5], [1.414, cracked ? 0.8 : 0.16, 0.9], [1.498, 0.35, 1.2], [2.003, 0.55, 0.9], [2.52, 0.25, 0.5], [3.01, 0.22, 0.35], [4.17, 0.16, 0.18], [5.43, 0.1, 0.1]];
  const list = [];
  for (const [r, a, d] of parts) { list.push([f * r, a, d * k]); list.push([f * r * (cracked ? 1.013 : 1.0016), a * 0.7, d * k * 0.9]); }
  s.modes(t, list, amp * 0.5, 0.0012);
  s.noise(t, { d: 0.008, f: 2300, amp: amp * 0.5 });
  if (cracked) for (let i = 0; i < 34; i++) s.noise(t + i / 73 + s.r() * 0.003, { a: 0.0004, d: 0.004, f: s.rand(1300, 3400), q: 1.5, amp: amp * 0.4 * Math.exp(-i / 11) }); // edges of the crack rattling
  return s;
};

const iron = (s, t, amp, f = 310, len = 1) => s.modes(t, [
  [f, 1, 0.16 * len], [f * 1.72, 0.7, 0.12 * len], [f * 2.66, 0.55, 0.08 * len], [f * 4.13, 0.4, 0.05 * len], [f * 6.2, 0.25, 0.025 * len],
], amp).noise(t, { d: 0.004, type: 'hp', f: 2600, amp: amp * 0.5 });

// ---------- return by death ----------

export const HERO_MOTIF = ['A3', 'D4', 'E4', 'F4', 'G#4', 'A4', 'D4'];
export const REWIND_SECONDS = 4;

/**
 * The day played backwards. The motif is composed forwards and reversed, so time seems to speed up
 * towards the waking. It is loudest at its END: a shorter rewind simply starts later in the file.
 * Fewer returns left = more notes torn out of the motif.
 */
function rewindSound(left) {
  const len = REWIND_SECONDS;
  const lost = left >= 2 ? [] : left === 1 ? [4] : [1, 4, 6];
  return [0, 1].map((ch) => {
    const s = new Sketch(len, 77 + ch * 5);
    let t = 0.05 + ch * 0.011;
    HERO_MOTIF.forEach((n, i) => {
      if (!lost.includes(i)) { pluck(s, t, n, 0.8, 0.25); pluck(s, t + 0.012, noteMidi(n) - 12, 0.4, 0.5); }
      t += 0.19 + i * 0.06;
    });
    bell(s, 0, 0.5, { len: 0.7 });
    s.swell(0, len, { f: 260, peakF: 5200, q: 0.8, amp: 0.4, peak: 0.02, sharp: 1.4 });
    s.thump(0, { f0: 420, f1: 34, sweep: 0.9, d: 0.8, amp: 0.5 });
    for (let i = 0, at = 0.04; at < len - 0.2; i++, at += 0.07 + i * 0.011) drip(s, at, s.rand(700, 1900), 0.16); // rain falling upwards
    for (let i = 0; i < 4; i++) crowdShout(s, 0.5 + i * 0.7, 0.1 / (i + 1), 5); // the crowd, inside out
    if (left <= 0) s.modes(0.1, [[midiHz(noteMidi('G#4')) * 0.985, 0.4, 0.9], [midiHz(noteMidi('A2')) * 1.02, 0.5, 1.4]], 0.7);
    s.done(0.92, 0.25);
    return s.b.reverse();
  });
}

/** Waking in the puddle: air rushing in, a ring on the wrist cracking, then the morning bell. */
function wakeSound() {
  return [0, 1].map((ch) => {
    const s = new Sketch(6.5, 500 + ch);
    s.swell(0, 0.55, { f: 900, peakF: 2300, q: 1.6, amp: 0.6, peak: 0.72, sharp: 1.3 });
    s.swell(0, 0.55, { f: 1800, peakF: 3900, q: 1.8, amp: 0.32, peak: 0.75, sharp: 1.3 });
    s.swell(0.85, 0.7, { f: 700, peakF: 1100, q: 1.1, amp: 0.16, peak: 0.25 });
    heartbeat(s, 0.5, 0.55); heartbeat(s, 1.15, 0.38); heartbeat(s, 1.9, 0.22);
    drip(s, 0.16, 620, 0.35);
    s.modes(0.62, [[2350, 0.6, 0.05], [3720, 0.5, 0.035], [5900, 0.3, 0.02]], 0.3).noise(0.62, { d: 0.003, type: 'hp', f: 3500, amp: 0.4 }); // the ring
    bell(s, 1.25 + ch * 0.006, 0.36);
    return s.done(0.9, 0.6);
  });
}

/** The last death. The motif plays forwards for once, sinks, and stops before its final note. No bell. */
function finalSound() {
  return [0, 1].map((ch) => {
    const s = new Sketch(9.5, 900 + ch);
    let t = 0.6;
    HERO_MOTIF.slice(0, 6).forEach((n, i) => {
      pluck(s, t + ch * 0.009, noteMidi(n) - 12 - i * 0.11, 0.6 - i * 0.05, 0.3 + i * 0.1);
      t += 0.52 + i * 0.14;
    });
    [0.2, 1.3, 2.6, 4.2].forEach((at, i) => heartbeat(s, at, 0.6 - i * 0.1));
    s.modes(0.5, [[midiHz(38), 0.35, 2.4], [midiHz(38) * 1.503, 0.12, 2]], 0.8, 0.6);
    s.swell(5.4, 2.2, { f: 420, peakF: 700, q: 0.9, amp: 0.2, peak: 0.2 }); // breath leaving
    drip(s, 8.1, 540, 0.3);
    return s.done(0.85, 0.5);
  });
}

// ---------- the catalogue ----------

const def = (seconds, draw, o = {}) => ({ n: 4, gain: 0.7, pitch: 0.05, bus: 'sfx', send: 0.18, gap: 0.03, ...o, seconds, draw });

export const SFX = {
  // Movement
  'move.jump': def(0.35, (s) => { s.swell(0, 0.2, { f: 500, peakF: 1300, amp: 0.7, peak: 0.3 }); s.noise(0, { d: 0.02, f: 900, amp: 0.4 }); s.thump(0, { f0: 120, f1: 80, d: 0.03, amp: 0.4 }); }, { gain: 0.32, n: 3 }),
  'move.dodge': def(0.45, (s) => { s.swell(0, 0.28, { f: 400, peakF: 1900, q: 0.9, amp: 1, peak: 0.28 }); s.noise(0.02, { a: 0.03, d: 0.07, type: 'lp', f: 1500, f2: 500, amp: 0.5 }); }, { gain: 0.42, n: 3 }),
  'move.slide': def(0.6, (s) => { s.noise(0, { a: 0.03, hold: 0.22, d: 0.08, f: 1700, f2: 800, sweep: 0.25, q: 0.5, amp: 0.8 }); for (let i = 0; i < 25; i++) s.noise(s.r() * 0.4, { d: 0.003, f: s.rand(2000, 5000), amp: 0.35 * s.r() }); }, { gain: 0.35, n: 2 }),

  // Combat: swings
  'combat.swing.light': def(0.3, (s) => s.swell(0, 0.17, { f: 600, peakF: 2300 * s.rand(0.9, 1.1), q: 1.4, amp: 1, peak: 0.55, sharp: 2.4 }), { gain: 0.38, pitch: 0.08 }),
  'combat.swing.heavy': def(0.5, (s) => { s.swell(0, 0.34, { f: 220, peakF: 1100, q: 1.3, amp: 1, peak: 0.66, sharp: 2.6 }); s.swell(0.03, 0.3, { f: 120, peakF: 330, q: 1.5, amp: 0.9, peak: 0.68 }); }, { gain: 0.5 }),
  // Combat: contact
  // --- zbraně: švih [lehký, těžký] a zásah podle druhu, techniky zvlášť ---
  'blade.swing': def(0.3, (s) => { s.swell(0, 0.15, { f: 1100, peakF: 4200 * s.rand(0.9, 1.1), q: 1.8, amp: 1, peak: 0.5, sharp: 2.6 }); s.swell(0.01, 0.14, { f: 500, peakF: 1500, q: 1.2, amp: 0.5, peak: 0.55 }); }, { gain: 0.34, pitch: 0.08 }),
  'blade.swing.big': def(0.55, (s) => { s.swell(0, 0.36, { f: 240, peakF: 1300, q: 1.2, amp: 1.1, peak: 0.6, sharp: 2.4 }); s.swell(0.05, 0.28, { f: 900, peakF: 3000, q: 1.8, amp: 0.45, peak: 0.6, sharp: 2.6 }); }, { gain: 0.5, pitch: 0.06 }),
  'blade.hit': def(0.45, (s) => { s.noise(0, { a: 0.0003, d: 0.02, f: 4200, f2: 1500, sweep: 0.02, q: 0.9, amp: 1 }); flesh(s, 0.004, 0.3); s.modes(0, [[2350 * s.rand(0.9, 1.1), 0.25, 0.05], [3710, 0.15, 0.035]], 0.6); s.drive(1.7); }, { gain: 0.6, n: 5, duck: [0.14, 0.05] }),
  'blade.hit.big': def(0.8, (s) => { s.noise(0, { a: 0.0003, d: 0.035, f: 3300, f2: 900, sweep: 0.03, q: 0.8, amp: 1.2 }); flesh(s, 0.004, 1); s.modes(0, [[1480, 0.35, 0.09], [2790, 0.2, 0.06]], 0.7); s.thump(0.004, { f0: 100, f1: 40, sweep: 0.05, d: 0.16, amp: 0.9 }); s.drive(2.4); }, { gain: 0.85, n: 4, duck: [0.35, 0.12] }),
  'hammer.hit': def(1, (s) => { flesh(s, 0, 1); s.thump(0, { f0: 120, f1: 30, sweep: 0.07, d: 0.28, amp: 1.8 }); ring(s, 0.002, 520 * s.rand(0.95, 1.05), 0.35, 0.16); s.drive(2.8); }, { gain: 0.95, n: 3, duck: [0.45, 0.16] }),
  'katana.draw': def(0.6, (s) => { s.noise(0, { a: 0.02, d: 0.05, type: 'hp', f: 3800, amp: 0.35 }); ring(s, 0.03, 2650, 0.3, 0.16); }, { gain: 0.4, n: 2, send: 0.25 }),
  'katana.flash': def(1.1, (s) => { s.swell(0, 0.13, { f: 1500, peakF: 6500, q: 1.6, amp: 1.2, peak: 0.75, sharp: 1.6 }); s.noise(0.1, { a: 0.0003, d: 0.05, f: 5200, f2: 1700, sweep: 0.03, q: 1, amp: 1 }); ring(s, 0.1, 3100, 0.3, 0.3); s.thump(0.1, { f0: 160, f1: 50, sweep: 0.03, d: 0.1, amp: 0.8 }); }, { gain: 0.7, n: 2, send: 0.35, duck: [0.5, 0.2] }),
  'katana.sheath': def(0.4, (s) => { s.noise(0, { a: 0.07, d: 0.02, type: 'hp', f: 3000, amp: 0.25 }); wood(s, 0.11, 900, 0.7, 0.6); ring(s, 0.11, 3400, 0.18, 0.05); }, { gain: 0.45, n: 2, send: 0.2 }),
  'dagger.vanish': def(0.5, (s) => { s.swell(0, 0.22, { f: 2600, peakF: 500, q: 1.3, amp: 1, peak: 0.25, sharp: 1.6 }); s.swell(0.05, 0.18, { f: 300, peakF: 900, q: 1, amp: 0.6, peak: 0.7 }); }, { gain: 0.5, n: 2, send: 0.3 }),
  'stone.rise': def(0.7, (s) => { s.thump(0, { f0: 130, f1: 38, sweep: 0.05, d: 0.16, amp: 1.3 }); for (let i = 0; i < 12; i++) s.noise(s.r() ** 1.4 * 0.35, { d: 0.012, f: s.rand(500, 1900), q: 1.6, amp: s.rand(0.3, 0.9) }); s.drive(1.8); }, { gain: 0.6, n: 4, pitch: 0.1, gap: 0.03 }),
  'aura.flare': def(0.8, (s) => { s.swell(0, 0.5, { f: 700, peakF: 2400, q: 2.2, amp: 0.7, peak: 0.22, sharp: 1.4 }); s.modes(0.01, [[880, 0.3, 0.2], [1318.5, 0.24, 0.17], [1975, 0.14, 0.12]], 0.4, 0.02); }, { gain: 0.26, n: 3, pitch: 0.04, send: 0.45, gap: 0.12 }),

  'combat.hit.light': def(0.4, (s) => { flesh(s, 0, 0.15); s.drive(1.8); }, { gain: 0.62, n: 6, duck: [0.12, 0.05] }),
  'combat.hit.heavy': def(0.75, (s) => { flesh(s, 0, 1); s.modes(0.001, [[410, 0.5, 0.02], [960, 0.35, 0.011]], 0.8); s.thump(0.004, { f0: 95, f1: 40, sweep: 0.05, d: 0.16, amp: 0.8 }); s.drive(2.6); }, { gain: 0.85, n: 5, duck: [0.35, 0.12] }),
  'combat.hit.crit': def(1.1, (s) => {
    flesh(s, 0.045, 1); s.swell(0, 0.05, { f: 900, peakF: 3000, amp: 0.4, peak: 0.95, sharp: 1 }); // a breath of air, then the blow
    for (let i = 0; i < 5; i++) s.noise(0.047 + i * s.rand(0.004, 0.009), { a: 0.0002, d: 0.003, f: s.rand(1700, 3400), q: 2, amp: 1.1 }); // crack
    s.thump(0.045, { f0: 180, f1: 36, sweep: 0.07, d: 0.24, amp: 1.5 }); s.drive(3.2);
  }, { gain: 1, n: 3, send: 0.35, duck: [0.6, 0.25] }),
  'combat.block': def(0.45, (s) => { wood(s, 0, 330 * s.rand(0.92, 1.08), 0.8, 1.2); s.noise(0, { d: 0.02, f: 900, q: 0.8, amp: 1 }); s.thump(0, { f0: 190, f1: 95, sweep: 0.015, d: 0.05, amp: 0.8 }); s.drive(1.7); }, { gain: 0.62, duck: [0.12, 0.05] }),
  'combat.parry': def(1.3, (s) => {
    wood(s, 0, 720, 0.9, 0.9); s.noise(0, { d: 0.005, type: 'hp', f: 3000, amp: 0.8 });
    s.modes(0.002, [[1174.7, 0.5, 0.3], [1760, 0.4, 0.24], [2637, 0.2, 0.15], [3951, 0.12, 0.08]], 0.6, 0.002); s.thump(0, { f0: 260, f1: 120, d: 0.04, amp: 0.7 });
  }, { gain: 0.7, n: 3, pitch: 0.01, send: 0.4, duck: [0.45, 0.2] }),
  'combat.guardbreak': def(0.9, (s) => { flesh(s, 0, 0.7); for (let i = 0; i < 6; i++) wood(s, i * 0.018 + s.r() * 0.02, s.rand(260, 900), 0.6, 0.8); s.noise(0, { d: 0.1, f: 1400, f2: 500, amp: 0.7 }); s.drive(2.2); }, { gain: 0.85, n: 2, duck: [0.4, 0.2] }),
  'combat.dummy': def(0.6, (s) => { wood(s, 0, 185 * s.rand(0.95, 1.06), 1, 1.8); s.noise(0, { d: 0.03, type: 'lp', f: 1400, amp: 0.8 }); STEP.straw(s, 0.005, 0.8); s.thump(0, { f0: 170, f1: 80, d: 0.07, amp: 0.8 }); s.drive(1.6); }, { gain: 0.68, n: 4 }),
  'combat.fence': def(1.1, (s) => { flesh(s, 0, 0.6); for (let i = 0; i < 9; i++) wood(s, s.r() ** 2 * 0.28, s.rand(150, 520), s.rand(0.2, 0.7), 1.8); for (let i = 0; i < 4; i++) wood(s, 0.3 + i * 0.07, s.rand(300, 480), 0.12, 1); s.drive(1.8); }, { gain: 0.85, n: 3, duck: [0.3, 0.15] }),
  'combat.ko': def(1.2, (s) => { flesh(s, 0, 1); s.noise(0.2, { a: 0.01, d: 0.09, type: 'lp', f: 1100, f2: 300, amp: 1.1 }); s.thump(0.22, { f0: 110, f1: 45, sweep: 0.04, d: 0.12, amp: 1.2 }); s.thump(0.36, { f0: 90, f1: 50, d: 0.06, amp: 0.45 }); STEP.dirt(s, 0.37, 0.4); s.noise(0.25, { a: 0.05, d: 0.18, f: 2300, q: 0.4, amp: 0.13 }); s.drive(2); }, { gain: 0.9, n: 3, duck: [0.35, 0.3] }),
  'combat.windup': def(0.8, (s) => { s.swell(0, 0.62, { f: 200, peakF: 620, q: 1.5, amp: 0.7, peak: 0.85, sharp: 1.4 }); for (let i = 0; i < 10; i++) s.modes(0.1 + i * 0.045, [[420 + i * 26, 0.2, 0.012], [1100 + i * 50, 0.12, 0.008]], 0.35); }, { gain: 0.5, n: 2 }),
  'combat.slam': def(1.5, (s) => { s.thump(0, { f0: 150, f1: 32, sweep: 0.07, d: 0.3, amp: 1.6 }); s.noise(0, { d: 0.1, type: 'lp', f: 1600, f2: 200, sweep: 0.06, amp: 1.3 }); for (let i = 0; i < 40; i++) s.noise(0.05 + s.r() ** 1.5 * 0.7, { a: 0.0004, d: 0.004, f: s.rand(900, 4200), q: 1.2, amp: 0.35 * s.r() }); s.drive(2.6); }, { gain: 1, n: 2, send: 0.35, duck: [0.55, 0.3] }),

  // People. Breath first, voice only where it is needed.
  'hero.hurt': def(0.6, (s) => { flesh(s, 0, 0.55); s.noise(0.03, { a: 0.015, d: 0.07, f: 1150, q: 1.6, amp: 0.7 }); s.noise(0.03, { a: 0.015, d: 0.06, f: 2500, q: 2.2, amp: 0.35 }); s.drive(1.8); }, { gain: 0.78, duck: [0.4, 0.2] }),
  'hero.effort': def(0.35, (s) => { s.noise(0, { a: 0.012, d: 0.05, f: 1300, q: 1.5, amp: 0.8 }); s.noise(0, { a: 0.012, d: 0.04, f: 2800, q: 2, amp: 0.5 }); }, { gain: 0.2 }),
  'enemy.hurt': def(0.45, (s) => { const f = s.rand(95, 125); s.noise(0, { a: 0.01, d: 0.04, f: 1200, q: 1, amp: 0.2 }); s.voice(0.01, s.rand(0.16, 0.24), { f0: f * 1.25, f1: f * 0.8, from: 'uh', to: 'o', breath: 0.35, rough: 0.09, rel: 0.1 }); }, { gain: 0.36, n: 5, pitch: 0.1 }),
  'enemy.attack': def(0.5, (s) => { const f = s.rand(105, 135); s.voice(0, 0.26, { f0: f, f1: f * 1.3, from: 'uh', to: 'a', breath: 0.4, rough: 0.1, rel: 0.12, a: 0.05 }); }, { gain: 0.34, pitch: 0.1 }),
  'enemy.fall': def(0.8, (s) => { const f = s.rand(105, 125); s.voice(0, 0.5, { f0: f * 1.2, f1: f * 0.6, from: 'a', to: 'u', breath: 0.5, rough: 0.12, rel: 0.3 }); }, { gain: 0.38, n: 3 }),
  'boss.roar': def(1.6, (s) => { for (const [k, z] of [[1, 0.86], [1.5, 0.9], [0.5, 0.84]]) s.voice(0, 1.15, { f0: 92 * k, f1: 68 * k, from: 'a', to: 'o', breath: 0.7, rough: 0.16, a: 0.08, rel: 0.45, size: z }); s.swell(0, 1.2, { f: 500, peakF: 1300, q: 0.7, amp: 0.4, peak: 0.25 }); s.drive(2.4); }, { gain: 0.8, n: 1, send: 0.4, duck: [0.5, 0.8] }),
  'crowd.hey': def(0.9, (s) => crowdShout(s, 0, 1, 11), { gain: 0.5, n: 3, send: 0.35 }),
  'crowd.stomp': def(0.6, (s) => { for (let i = 0; i < 10; i++) STEP.wood(s, s.r() * 0.035, s.rand(0.2, 0.5)); s.thump(0.01, { f0: 100, f1: 48, d: 0.13, amp: 1.4 }); s.drive(1.6); }, { gain: 0.6, n: 3 }),

  // Work and dice. `ring` = iron on iron; the master's tap sits a fifth above the hero's hammer, so the pair makes a tune.
  'work.tap': def(0.6, (s) => { ring(s, 0, 2640, 0.55, 0.13); }, { gain: 0.3, n: 3, pitch: 0.004, send: 0.3 }),
  'work.tap.heavy': def(0.7, (s) => { ring(s, 0, 1320, 0.7, 0.2); ring(s, 0.07, 1320, 0.35, 0.1); }, { gain: 0.34, n: 2, pitch: 0.004, send: 0.3 }),
  'work.hammer': def(0.9, (s) => { ring(s, 0, 1760, 0.8, 0.2); s.thump(0, { f0: 240, f1: 90, sweep: 0.02, d: 0.07, amp: 0.9 }); }, { gain: 0.42, n: 3, pitch: 0.006, send: 0.35 }),
  'work.hammer.heavy': def(1.3, (s) => { ring(s, 0, 880, 1, 0.34); ring(s, 0.004, 1760, 0.4, 0.2); s.thump(0, { f0: 190, f1: 48, sweep: 0.03, d: 0.17, amp: 1.5 }); s.drive(1.5); }, { gain: 0.55, n: 3, pitch: 0.006, send: 0.4, duck: [0.2, 0.2] }),
  'work.hammer.dull': def(0.4, (s) => { ring(s, 0, 930, 0.5, 0.04); s.thump(0, { f0: 210, f1: 80, d: 0.08, amp: 1.1 }); }, { gain: 0.42, n: 3, pitch: 0.03 }),
  'work.hammer.bad': def(0.5, (s) => { ring(s, 0, 1990, 0.5, 0.05); ring(s, 0.05, 2210, 0.35, 0.04); s.noise(0, { d: 0.03, f: 3200, amp: 0.4 }); }, { gain: 0.36, n: 3, pitch: 0.05 }),
  'work.bellows': def(1, (s) => { s.swell(0, 0.75, { f: 260, peakF: 900, q: 0.5, amp: 0.9, peak: 0.6 }); wood(s, 0.02, 190, 0.3); wood(s, 0.7, 160, 0.3); }, { gain: 0.4, n: 2 }),
  'work.burn': def(0.8, (s) => { for (let i = 0; i < 26; i++) s.noise(s.r() * 0.6, { a: 0.0004, d: s.rand(0.002, 0.01), type: 'hp', f: s.rand(2500, 6000), amp: s.rand(0.2, 0.9) }); s.swell(0, 0.7, { f: 1800, peakF: 3600, q: 0.6, amp: 0.4, peak: 0.3 }); }, { gain: 0.34, n: 2 }),
  'work.quench': def(1.6, (s) => { water(s, 0, 0.7, 1.2); s.swell(0.03, 1.4, { f: 5200, peakF: 3800, q: 0.4, amp: 1, peak: 0.08 }); for (let i = 0; i < 20; i++) drip(s, 0.15 + s.r() * 0.9, s.rand(300, 800), 0.08); }, { gain: 0.45, n: 2 }),
  'dice.shake': def(0.16, (s) => { for (let i = 0; i < 4; i++) wood(s, s.r() * 0.08, s.rand(900, 1500), s.rand(0.4, 0.9), 0.5); }, { gain: 0.3, n: 5, pitch: 0.06 }),
  'dice.throw': def(0.4, (s) => { s.swell(0, 0.12, { f: 700, peakF: 1600, q: 0.6, amp: 0.4, peak: 0.6 }); for (let i = 0; i < 5; i++) wood(s, 0.05 + i * 0.03 + s.r() * 0.02, s.rand(900, 1400), 0.7, 0.6); }, { gain: 0.36, n: 3 }),
  'dice.knock': def(0.25, (s) => { wood(s, 0, s.rand(700, 900), 0.9, 0.8); wood(s, s.rand(0.02, 0.05), s.rand(950, 1300), 0.6, 0.6); s.thump(0, { f0: 170, f1: 110, d: 0.03, amp: 0.5 }); }, { gain: 0.36, n: 4, pitch: 0.05 }),
  'dice.coin': def(0.4, (s) => { coin(s, 0, 0.5, 3000); wood(s, 0.002, 420, 0.25); }, { gain: 0.24, n: 3 }),
  'dice.table': def(0.5, (s) => { wood(s, 0, 120, 1, 2); s.thump(0, { f0: 130, f1: 60, d: 0.09, amp: 1.2 }); for (let i = 0; i < 6; i++) coin(s, 0.03 + s.r() * 0.1, 0.18, 2700); }, { gain: 0.5, n: 2 }),
  'dice.lose': def(0.7, (s) => { for (let i = 0; i < 6; i++) coin(s, i * 0.055 + s.r() * 0.02, 0.35 - i * 0.03, 2300); s.swell(0, 0.35, { f: 500, peakF: 1100, q: 0.5, amp: 0.4, peak: 0.5 }); }, { gain: 0.3, n: 2 }),
  'talk.kovar': def(0.16, (s) => { ring(s, 0, 520 * s.rand(0.96, 1.05), 0.6, 0.025); s.thump(0, { f0: 140, f1: 100, d: 0.03, amp: 0.7 }); }, { bus: 'ui', send: 0.04, gain: 0.22, n: 4, pitch: 0.05, gap: 0.05 }),
  'talk.licha': def(0.1, (s) => { wood(s, 0, 980 * s.rand(0.94, 1.06), 0.8, 0.5); wood(s, 0.018, 1240, 0.4, 0.4); }, { bus: 'ui', send: 0.05, gain: 0.2, n: 4, pitch: 0.07, gap: 0.05 }),
  'talk.pytlik': def(0.14, (s) => { ring(s, 0, 360 * s.rand(0.92, 1.1), 0.5, 0.04); s.thump(0.01, { f0: 210, f1: 150, d: 0.04, amp: 0.5 }); }, { bus: 'ui', send: 0.04, gain: 0.2, n: 4, pitch: 0.08, gap: 0.05 }),
  'talk.kout': def(0.12, (s) => { s.thump(0, { f0: 120, f1: 84, d: 0.05, amp: 0.7 }); wood(s, 0.01, 420 * s.rand(0.96, 1.04), 0.3, 0.4); }, { bus: 'ui', send: 0.08, gain: 0.2, n: 4, pitch: 0.04, gap: 0.05 }),

  // World
  'world.coin.gain': def(1, (s) => { [0, 0.055, 0.13].forEach((t, i) => coin(s, t + s.r() * 0.015, 0.6 - i * 0.1, 3100 * s.rand(0.9, 1.25))); s.noise(0, { d: 0.02, f: 900, amp: 0.15 }); }, { gain: 0.34 }),
  'world.coin.spend': def(0.9, (s) => { coin(s, 0, 0.6, 2500); wood(s, 0.002, 300, 0.4); [0.09, 0.15, 0.19, 0.22, 0.24].forEach((t, i) => coin(s, t, 0.25 - i * 0.04, 2500)); }, { gain: 0.36, n: 3 }),
  // sběr: sekera, krumpáč, luk a zvěř
  'sber.sekera': def(0.5, (s) => { wood(s, 0, 210 * s.rand(0.94, 1.07), 1, 1.5); s.noise(0, { d: 0.02, f: 1800, amp: 1 }); s.thump(0, { f0: 170, f1: 70, d: 0.07, amp: 1 }); s.drive(1.5); }, { gain: 0.55, n: 4 }),
  'sber.sekera.cisty': def(0.7, (s) => { wood(s, 0, 158, 1.1, 2.2); s.noise(0, { d: 0.035, f: 1300, f2: 500, amp: 1.2 }); s.thump(0, { f0: 150, f1: 48, d: 0.13, amp: 1.5 }); for (let i = 0; i < 6; i++) wood(s, 0.05 + s.r() * 0.16, s.rand(700, 1600), 0.12, 0.5); s.drive(1.7); }, { gain: 0.65, n: 3 }),
  'sber.uvizla': def(0.5, (s) => { wood(s, 0, 320, 0.8, 0.5); for (let i = 0; i < 12; i++) s.noise(0.04 + i * 0.022, { d: 0.008, f: s.rand(700, 1100), q: 3, amp: 0.5 }); }, { gain: 0.45, n: 2 }),
  'sber.praskani': def(1.4, (s) => { for (let i = 0; i < 26; i++) { const t = (i / 26) ** 0.6 * 1.2; wood(s, t, s.rand(240, 900), s.rand(0.2, 0.8), 0.7); s.noise(t, { d: 0.006, f: s.rand(900, 2600), amp: 0.5 }); } s.swell(0.1, 1.2, { f: 190, peakF: 340, q: 5, amp: 0.7, peak: 0.8 }); }, { gain: 0.5, n: 2 }),
  'sber.dopad': def(1.6, (s) => { s.thump(0, { f0: 110, f1: 30, sweep: 0.06, d: 0.35, amp: 1.8 }); s.noise(0, { d: 0.25, type: 'lp', f: 900, f2: 180, sweep: 0.2, amp: 1.2 }); for (let i = 0; i < 10; i++) wood(s, s.r() * 0.2, s.rand(180, 700), 0.5); s.swell(0.05, 1.2, { f: 3200, peakF: 2200, q: 0.4, amp: 0.7, peak: 0.12 }); s.drive(1.6); }, { gain: 0.75, n: 2, send: 0.3, duck: [0.3, 0.25] }),
  'sber.krumpac': def(0.8, (s) => { ring(s, 0, 2050 * s.rand(0.97, 1.03), 0.7, 0.16); s.noise(0, { d: 0.02, f: 2400, amp: 0.8 }); s.thump(0, { f0: 220, f1: 85, d: 0.06, amp: 0.9 }); for (let i = 0; i < 6; i++) s.noise(0.06 + s.r() * 0.25, { d: 0.006, f: s.rand(1200, 3000), amp: 0.25 }); }, { gain: 0.45, n: 4, pitch: 0.03, send: 0.4 }),
  'sber.krumpac.tupy': def(0.4, (s) => { s.modes(0, [[640, 0.7, 0.02], [1130, 0.4, 0.012]], 0.8); s.thump(0, { f0: 160, f1: 70, d: 0.06, amp: 1.2 }); s.noise(0, { d: 0.02, f: 1100, amp: 0.8 }); }, { gain: 0.45, n: 3, pitch: 0.05 }),
  'sber.kousek': def(0.7, (s) => { ring(s, 0.03, 1480, 0.4, 0.2); for (let i = 0; i < 9; i++) s.modes(0.02 + s.r() * 0.3, [[s.rand(500, 1400), 0.5, 0.018]], 0.5); s.noise(0, { d: 0.05, f: 1400, amp: 0.8 }); }, { gain: 0.45, n: 3, send: 0.3 }),
  'sber.sypani': def(1.2, (s) => { s.swell(0, 1.1, { f: 900, peakF: 2400, q: 0.5, amp: 0.7, peak: 0.6 }); for (let i = 0; i < 30; i++) s.noise(s.r() * 1.0, { d: 0.006, f: s.rand(900, 3500), amp: 0.5 * s.r() }); s.thump(0, { f0: 60, f1: 38, d: 0.6, a: 0.1, amp: 0.8 }); }, { gain: 0.5, n: 2, send: 0.4 }),
  'sber.zaval': def(1.3, (s) => { for (let i = 0; i < 7; i++) { const t = s.r() * 0.35; s.thump(t, { f0: s.rand(90, 150), f1: 35, d: 0.14, amp: 1.2 }); s.noise(t, { d: 0.06, type: 'lp', f: 1400, amp: 1 }); } s.noise(0.1, { a: 0.05, d: 0.5, type: 'lp', f: 700, amp: 0.6 }); s.drive(1.8); }, { gain: 0.7, n: 2, send: 0.4, duck: [0.3, 0.2] }),
  'sber.napnout': def(0.6, (s) => { for (let i = 0; i < 14; i++) s.noise(0.02 + i * 0.034, { d: 0.007, f: 500 + i * 40, q: 4, amp: 0.4 }); s.swell(0, 0.5, { f: 260, peakF: 420, q: 6, amp: 0.4, peak: 0.8 }); }, { gain: 0.22, n: 2 }),
  'sber.tetiva': def(0.5, (s) => { s.modes(0, [[196, 1, 0.06], [392, 0.5, 0.04], [590, 0.3, 0.025]], 0.9); s.noise(0, { d: 0.012, f: 1500, amp: 0.8 }); s.swell(0.01, 0.22, { f: 1500, peakF: 3400, q: 1, amp: 0.7, peak: 0.2 }); }, { gain: 0.45, n: 3, pitch: 0.04 }),
  'sber.sip': def(0.3, (s) => { wood(s, 0, 460 * s.rand(0.9, 1.1), 0.8, 0.8); s.noise(0, { d: 0.01, f: 1900, amp: 0.7 }); s.modes(0.01, [[92, 0.6, 0.05]], 0.6); }, { gain: 0.35, n: 3 }),
  'sber.sip.zasah': def(0.4, (s) => { flesh(s, 0, 0.35); s.noise(0, { d: 0.008, f: 2600, amp: 0.6 }); }, { gain: 0.6, n: 3 }),
  'sber.kridla': def(0.9, (s) => { for (let i = 0; i < 9; i++) s.swell(i * 0.075, 0.07, { f: 500, peakF: 1300, q: 0.8, amp: 1 - i * 0.08, peak: 0.4 }); s.swell(0.02, 0.3, { f: 900, peakF: 1300, q: 9, amp: 0.5, peak: 0.3 }); }, { gain: 0.5, n: 2 }),
  'sber.kopyta': def(0.8, (s) => { for (const t of [0, 0.09, 0.27, 0.36, 0.54, 0.63]) s.thump(t, { f0: 130 * s.rand(0.9, 1.1), f1: 55, d: 0.04, amp: 0.9 }).noise(t, { d: 0.02, type: 'lp', f: 900, amp: 0.5 }); }, { gain: 0.42, n: 2 }),
  'sber.kanec': def(0.9, (s) => { for (let i = 0; i < 16; i++) s.noise(i * 0.032, { d: 0.018, f: 260 + Math.sin(i) * 60, q: 2.5, amp: 1 }); s.swell(0, 0.6, { f: 150, peakF: 260, q: 3, amp: 0.9, peak: 0.3 }); s.drive(2.4); }, { gain: 0.5, n: 3, pitch: 0.05 }),
  'world.pickup': def(0.4, (s) => { paper(s, 0, 0.12, 0.7, 1800); s.thump(0.05, { f0: 200, f1: 130, d: 0.03, amp: 0.4 }); }, { gain: 0.4, n: 3 }),
  'world.gate.open': def(1.6, (s) => { for (let i = 0, t = 0.05; i < 34; i++, t += s.rand(0.018, 0.04)) s.modes(t, [[380 + i * 9 + s.rand(-20, 20), 0.5, 0.02], [910 + i * 14, 0.4, 0.012]], 0.35 * (0.4 + Math.sin((i / 34) * Math.PI))); wood(s, 1.2, 150, 0.9, 2); s.thump(1.2, { f0: 120, f1: 60, d: 0.08, amp: 0.7 }); }, { gain: 0.6, n: 2 }),
  'world.gate.shut': def(1, (s) => { wood(s, 0, 130, 1, 2.4); wood(s, 0.03, 210, 0.5, 1.6); s.thump(0, { f0: 130, f1: 48, d: 0.14, amp: 1.2 }); chain(s, 0.05, 9, 0.25, 0.12); s.drive(1.8); }, { gain: 0.8, n: 1, send: 0.35 }),

  'world.beet.throw': def(0.4, (s) => s.swell(0, 0.24, { f: 400, peakF: 1100, q: 1.5, amp: 1, peak: 0.4 }), { gain: 0.32, n: 2 }),
  'world.beet.splat': def(0.5, (s) => { s.thump(0, { f0: 210, f1: 90, sweep: 0.012, d: 0.045, amp: 0.9 }); s.noise(0, { d: 0.018, type: 'lp', f: 2300, amp: 1 }); water(s, 0.006, 0.35, 0.6); }, { gain: 0.5, n: 4 }),
  'world.trough': def(1.8, (s) => { water(s, 0, 0.8, 1.6); water(s, 0.4, 0.6, 1.3); water(s, 0.85, 0.4, 1); for (let i = 0; i < 6; i++) drip(s, 1.05 + s.r() * 0.6, s.rand(600, 1300), 0.2); }, { gain: 0.5, n: 2 }),
  'world.bucket': def(1.3, (s) => { water(s, 0.05, 1, 2.4); s.thump(0.05, { f0: 170, f1: 70, d: 0.06, amp: 0.9 }); s.noise(0.05, { a: 0.02, d: 0.13, f: 1700, q: 0.4, amp: 0.8 }); }, { gain: 0.6, n: 2 }),
  'world.item.float': def(0.8, (s) => { water(s, 0, 0.4, 0.8); wood(s, 0.02, 520, 0.12); }, { gain: 0.26, n: 4 }),

  // Interface: made of paper, wood, wax and wet stone, not beeps
  'ui.move': def(0.12, (s) => { wood(s, 0, 980 * s.rand(0.96, 1.05), 0.6, 0.5); s.noise(0, { d: 0.003, f: 3200, amp: 0.35 }); }, { bus: 'ui', send: 0.05, gain: 0.24, n: 5, pitch: 0.03, gap: 0.02 }),
  'ui.confirm': def(1, (s) => { wood(s, 0, 420, 0.8, 1); s.thump(0, { f0: 190, f1: 120, d: 0.03, amp: 0.5 }); pluck(s, 0.012, 'D5', 0.3, 0.8); pluck(s, 0.012, 'A4', 0.2, 0.8); }, { bus: 'ui', send: 0.15, gain: 0.42, n: 2, pitch: 0 }),
  'ui.back': def(0.4, (s) => { wood(s, 0, 300, 0.7, 0.9); paper(s, 0.01, 0.1, 0.25); }, { bus: 'ui', send: 0.08, gain: 0.32, n: 2 }),
  'ui.open': def(0.8, (s) => { paper(s, 0, 0.42, 0.8); s.thump(0.36, { f0: 150, f1: 90, d: 0.04, amp: 0.35 }); }, { bus: 'ui', send: 0.08, gain: 0.4, n: 2 }),
  'ui.close': def(0.6, (s) => { paper(s, 0, 0.24, 0.7, 3000); s.thump(0.2, { f0: 170, f1: 80, d: 0.05, amp: 0.6 }); }, { bus: 'ui', send: 0.08, gain: 0.4, n: 2 }),
  'ui.page': def(0.45, (s) => paper(s, 0, 0.28, 0.8, 4200), { bus: 'ui', send: 0.06, gain: 0.32, n: 4 }),
  'ui.deny': def(0.35, (s) => { s.thump(0, { f0: 130, f1: 82, sweep: 0.02, d: 0.05, amp: 1 }); s.thump(0.09, { f0: 118, f1: 74, sweep: 0.02, d: 0.05, amp: 0.8 }); s.noise(0, { d: 0.015, type: 'lp', f: 700, amp: 0.6 }); s.noise(0.09, { d: 0.015, type: 'lp', f: 700, amp: 0.5 }); s.drive(1.6); }, { bus: 'ui', send: 0.05, gain: 0.4, n: 1, pitch: 0 }),
  'ui.text': def(0.06, (s) => s.noise(0, { a: 0.002, d: 0.007, f: s.rand(2300, 3400), q: 1.6, amp: 1 }), { bus: 'ui', send: 0, gain: 0.09, n: 6, pitch: 0.1, gap: 0.035 }),
  'ui.seal': def(1.1, (s) => { s.noise(0, { a: 0.02, d: 0.09, type: 'lp', f: 700, amp: 0.7 }); s.thump(0.02, { f0: 120, f1: 60, d: 0.09, amp: 1 }); wood(s, 0.02, 200, 0.4); paper(s, 0.22, 0.2, 0.25); s.drive(1.4); }, { bus: 'ui', send: 0.12, gain: 0.5, n: 1, pitch: 0 }),
  // The choice in the alley: a hand over a puddle, then the drop that starts everything
  'fate.hover': def(1.3, (s) => { drip(s, 0, s.rand(560, 900), 0.6); pluck(s, 0.03, ['A3', 'D4', 'E4', 'F4'][Math.floor(s.r() * 4)], 0.22, 0.95); }, { bus: 'ui', send: 0.45, gain: 0.42, n: 4, pitch: 0 }),
  'fate.choose': def(4, (s) => { drip(s, 0, 460, 0.7); water(s, 0.02, 0.25, 1); HERO_MOTIF.slice(0, 4).forEach((n, i) => pluck(s, 0.22 + i * 0.17, n, 0.5, 0.5)); pluck(s, 0.92, 'A4', 0.6, 0.4); pluck(s, 0.93, 'D3', 0.6, 0.6); s.modes(0.9, [[73.4, 0.5, 0.9], [110, 0.25, 0.7]], 0.7, 0.05); }, { bus: 'ui', send: 0.5, gain: 0.62, n: 1, pitch: 0, duck: [0.6, 1.8] }),

  // What the hand closes on. Played together with fate.choose.
  'wish.jilec': def(1, (s) => { iron(s, 0, 0.6, 980, 1.6); s.noise(0, { a: 0.02, d: 0.07, f: 4200, q: 1.5, amp: 0.25 }); }, { bus: 'ui', gain: 0.32, n: 1, pitch: 0, send: 0.3 }),
  'wish.klic': def(0.8, (s) => { chain(s, 0, 4, 0.12, 0.6, 2500); iron(s, 0, 0.3, 1650); }, { bus: 'ui', gain: 0.3, n: 1, pitch: 0, send: 0.3 }),
  'wish.hrebik': def(1.2, (s) => { iron(s, 0, 0.5, 1240, 0.8); iron(s, 0.42, 0.5, 1310, 0.8); wood(s, 0.42, 240, 0.5); }, { bus: 'ui', gain: 0.34, n: 1, pitch: 0, send: 0.3 }),
  'wish.gros': def(1, (s) => { coin(s, 0, 0.7, 2900); coin(s, 0.16, 0.3, 2900); }, { bus: 'ui', gain: 0.32, n: 1, pitch: 0, send: 0.3 }),
  'wish.kostka': def(0.9, (s) => { for (const [t, a] of [[0, 0.9], [0.11, 0.6], [0.19, 0.5], [0.24, 0.35], [0.27, 0.2]]) wood(s, t, s.rand(1150, 1500), a, 0.6); }, { bus: 'ui', gain: 0.34, n: 1, pitch: 0, send: 0.2 }),
  'wish.strep': def(3, (s) => bell(s, 0, 0.8, { note: 'D6', cracked: true, len: 1.4 }), { bus: 'ui', gain: 0.3, n: 1, pitch: 0, send: 0.5 }),

  // Speech ticks: every character talks in their own material, no fake mumbling
  'talk.hrdina': def(0.2, (s) => pluck(s, 0, 'D4', 1, 0.95).b.forEach((v, i, b) => { b[i] = v * Math.exp(-i / SR / 0.03); }), { bus: 'ui', send: 0.03, gain: 0.2, n: 2, pitch: 0.08, gap: 0.05 }),
  'talk.kvicala': def(0.12, (s) => drip(s, 0, s.rand(520, 800), 1), { bus: 'ui', send: 0.12, gain: 0.17, n: 5, pitch: 0.15, gap: 0.05 }),
  'talk.dura': def(0.12, (s) => wood(s, 0, 340 * s.rand(0.95, 1.05), 1, 0.7), { bus: 'ui', send: 0.03, gain: 0.22, n: 4, pitch: 0.06, gap: 0.05 }),
  'talk.jira': def(0.2, (s) => { s.thump(0, { f0: 170, f1: 120, sweep: 0.01, d: 0.03, amp: 1 }); s.noise(0, { d: 0.008, type: 'lp', f: 900, amp: 0.5 }); }, { bus: 'ui', send: 0.03, gain: 0.3, n: 3, pitch: 0.06, gap: 0.05 }),
  'talk.vrana': def(0.08, (s) => wood(s, 0, 1450 * s.rand(0.93, 1.08), 1, 0.4), { bus: 'ui', send: 0.03, gain: 0.18, n: 5, pitch: 0.08, gap: 0.04 }),
  'talk.cvrcek': def(0.08, (s) => s.noise(0, { a: 0.004, d: 0.012, f: s.rand(3600, 5200), q: 2.5, amp: 1 }), { bus: 'ui', send: 0.03, gain: 0.13, n: 6, pitch: 0.1, gap: 0.04 }),
  'talk.zvon': def(0.4, (s) => { iron(s, 0, 0.5, 147, 0.5); s.thump(0, { f0: 110, f1: 73, d: 0.05, amp: 0.7 }); }, { bus: 'ui', send: 0.15, gain: 0.26, n: 3, pitch: 0.03, gap: 0.07 }),
  'talk.dav': def(0.3, (s) => crowdShout(s, 0, 1, 4), { bus: 'ui', send: 0.2, gain: 0.14, n: 3, pitch: 0.1, gap: 0.09 }),

  // Growth
  'hero.hint': def(3, (s) => { [['A4', 0], ['G#4', 0.22], ['A4', 0.4]].forEach(([n, t]) => pluck(s, t, n, 0.5, 0.9)); heartbeat(s, 0, 0.35); }, { bus: 'ui', send: 0.6, gain: 0.42, n: 1, pitch: 0, duck: [0.4, 1.2] }),
  'hero.levelup': def(3.4, (s) => { ['D4', 'A4', 'D5', 'E5', 'G#5', 'A5'].forEach((n, i) => pluck(s, i * 0.075, n, 0.4 + i * 0.05, 0.3)); pluck(s, 0.46, 'D3', 0.6, 0.4); s.thump(0.45, { f0: 120, f1: 55, d: 0.2, amp: 0.7 }); s.noise(0.45, { d: 0.05, type: 'lp', f: 900, amp: 0.4 }); s.swell(0, 0.5, { f: 500, peakF: 2400, amp: 0.12, peak: 0.95 }); }, { bus: 'ui', send: 0.4, gain: 0.62, n: 1, pitch: 0, duck: [0.45, 1.2] }),
  'hero.blessing': def(6, (s) => {
    s.modes(0, [[146.8, 0.5, 1.6], [220, 0.4, 1.7], [293.7, 0.3, 1.5], [440, 0.22, 1.4], [831, 0.1, 1], [1174.7, 0.08, 0.9]], 0.5, 0.9);
    [['A5', 0.5], ['G#5', 0.95], ['F5', 1.35], ['A5', 1.8], ['D6', 2.4]].forEach(([n, t]) => { pluck(s, t, n, 0.32, 0.55); pluck(s, t + 0.14, n, 0.1, 0.8); });
    s.swell(0, 2.4, { f: 2600, peakF: 5200, q: 2, amp: 0.06, peak: 0.6 });
  }, { bus: 'ui', send: 0.7, gain: 0.55, n: 1, pitch: 0, duck: [0.7, 3] }),

  // Death
  'death.fall': def(3.2, (s) => { flesh(s, 0, 1); s.thump(0, { f0: 130, f1: 30, sweep: 0.16, d: 0.4, amp: 1.3 }); STEP.dirt(s, 0.36, 0.8); s.thump(0.36, { f0: 100, f1: 46, d: 0.1, amp: 0.9 }); s.drive(1.8); heartbeat(s, 0.95, 0.5); heartbeat(s, 1.7, 0.38); heartbeat(s, 2.6, 0.22); }, { gain: 0.95, n: 1, pitch: 0, bus: 'ui', send: 0.3 }),
  'hero.heartbeat': def(0.8, (s) => heartbeat(s, 0, 1), { gain: 0.5, n: 1, pitch: 0.02, bus: 'ui', send: 0 }),
  'return.rewind.2': { n: 1, gain: 0.85, pitch: 0, bus: 'ui', send: 0.1, gap: 1, stereo: () => rewindSound(2) },
  'return.rewind.1': { n: 1, gain: 0.85, pitch: 0, bus: 'ui', send: 0.1, gap: 1, stereo: () => rewindSound(1) },
  'return.rewind.0': { n: 1, gain: 0.85, pitch: 0, bus: 'ui', send: 0.1, gap: 1, stereo: () => rewindSound(0) },
  'return.wake': { n: 1, gain: 0.8, pitch: 0, bus: 'ui', send: 0.35, gap: 1, stereo: wakeSound },
  'death.final': { n: 1, gain: 0.8, pitch: 0, bus: 'ui', send: 0.5, gap: 1, stereo: finalSound },
  'ko.wake': def(2, (s) => { water(s, 0, 1, 2.2); water(s, 0.12, 0.5, 1.5); s.swell(0.35, 0.4, { f: 900, peakF: 2100, q: 1.6, amp: 0.4, peak: 0.7 }); for (let i = 0; i < 7; i++) drip(s, 0.7 + s.r() * 1.1, s.rand(500, 1300), 0.2); }, { gain: 0.6, n: 1, send: 0.2 }),

  // The bells
  'bell.morning': def(9, (s) => bell(s, 0, 1), { gain: 0.55, n: 1, pitch: 0, bus: 'ui', send: 0.6, duck: [0.4, 1.5] }),
  'bell.cracked': def(3.5, (s) => { bell(s, 0, 1, { note: 'D3', cracked: true, len: 1.3 }); iron(s, 0, 0.35, 240); s.thump(0, { f0: 120, f1: 50, d: 0.14, amp: 0.8 }); s.drive(1.7); }, { gain: 0.8, n: 1, pitch: 0, send: 0.4, duck: [0.6, 0.6] }),
  'bell.fall': def(3.5, (s) => { for (let i = 0; i < 5; i++) iron(s, i * 0.05, 0.3, 700 + i * 60, 0.4); s.swell(0.1, 0.4, { f: 200, peakF: 700, amp: 0.4, peak: 0.95 }); bell(s, 0.5, 1.2, { note: 'D3', cracked: true }); s.thump(0.5, { f0: 170, f1: 30, sweep: 0.08, d: 0.35, amp: 1.8 }); s.noise(0.5, { d: 0.12, type: 'lp', f: 1700, f2: 200, amp: 1.2 }); bell(s, 0.86, 0.4, { note: 'E3', cracked: true, len: 0.6 }); s.drive(2.4); }, { gain: 1, n: 1, pitch: 0, send: 0.4, duck: [0.8, 1] }),

  // Vavřinec Zvon and the iron clapper he fights with
  'zvon.lift': def(0.9, (s) => { chain(s, 0, 16, 0.5, 0.35, 1900); s.swell(0.05, 0.62, { f: 150, peakF: 480, q: 1.4, amp: 0.8, peak: 0.9 }); iron(s, 0.02, 0.2, 260); }, { gain: 0.55, n: 2 }),
  'zvon.slam': def(1.8, (s) => { s.thump(0, { f0: 160, f1: 30, sweep: 0.07, d: 0.32, amp: 1.7 }); s.noise(0, { d: 0.09, type: 'lp', f: 1700, f2: 200, amp: 1.2 }); iron(s, 0.004, 0.55, 205, 1.6); chain(s, 0.06, 12, 0.35, 0.16, 1900); for (let i = 0; i < 26; i++) s.noise(0.06 + s.r() ** 1.5 * 0.6, { a: 0.0004, d: 0.004, f: s.rand(900, 4000), q: 1.2, amp: 0.3 * s.r() }); s.drive(2.6); }, { gain: 1, n: 2, send: 0.35, duck: [0.6, 0.35] }),
  'zvon.pull': def(0.9, (s) => { s.noise(0, { a: 0.18, d: 0.07, type: 'lp', f: 900, f2: 500, amp: 0.9 }); chain(s, 0.05, 14, 0.4, 0.25, 1900); s.thump(0.24, { f0: 90, f1: 150, d: 0.05, amp: 0.7 }); iron(s, 0.27, 0.3, 230, 1.4); }, { gain: 0.6, n: 2 }),
  'zvon.sweep': def(0.8, (s) => { s.swell(0, 0.5, { f: 130, peakF: 760, q: 1.2, amp: 1, peak: 0.6 }); s.swell(0, 0.5, { f: 300, peakF: 1900, q: 1.4, amp: 0.4, peak: 0.62 }); chain(s, 0.1, 14, 0.35, 0.2, 2100); }, { gain: 0.62, n: 3 }),
  'zvon.chain': def(1.1, (s) => { for (const t of [0, 0.35]) { s.swell(t, 0.36, { f: 260, peakF: 1300, q: 1.6, amp: 0.9, peak: 0.5 }); chain(s, t + 0.08, 14, 0.22, 0.3, 2300); } }, { gain: 0.6, n: 2 }),
  'zvon.wave': def(1.9, (s) => { s.noise(0, { a: 0.05, hold: 0.9, d: 0.2, type: 'lp', f: 420, f2: 210, sweep: 0.8, amp: 1.2 }); for (let i = 0; i < 80; i++) s.noise(0.03 + s.r() * 1.3, { a: 0.0005, d: 0.005, f: s.rand(700, 3000), q: 1.3, amp: 0.3 * s.r() }); s.modes(0, [[73.4, 0.6, 0.5], [104, 0.5, 0.45]], 0.9, 0.05); }, { gain: 0.6, n: 1, pitch: 0 }),
  'zvon.steps': def(0.7, (s) => { s.thump(0, { f0: 100, f1: 42, sweep: 0.03, d: 0.11, amp: 1.3 }); STEP.dirt(s, 0, 0.9); chain(s, 0.02, 4, 0.12, 0.12, 1900); }, { gain: 0.5, n: 4 }),

  // Vrána's dive: one variant, no pitch spread, never ducked. The player learns it by ear.
  'vrana.whistle': def(0.55, (s) => {
    const b = s.b; let ph = 0;
    for (let i = 0; i < 0.36 * SR; i++) { // two rising calls, the second one higher
      const t = i / SR, second = t >= 0.15, u = second ? (t - 0.15) / 0.21 : t / 0.12;
      if (!second && u > 1) continue;
      const f = second ? 1760 + 900 * u ** 1.4 : 1480 + 280 * u;
      ph += (Math.PI * 2 * f) / SR;
      const e = Math.sin(Math.PI * Math.min(1, u)) ** 0.5;
      b[i] += (Math.sin(ph) + 0.12 * Math.sin(2 * ph) + (s.r() * 2 - 1) * 0.09) * e;
    }
  }, { gain: 0.42, n: 1, pitch: 0, send: 0.2, fixed: true }),
  'vrana.flap': def(0.6, (s) => { for (let i = 0; i < 5; i++) s.noise(i * 0.055 + s.r() * 0.01, { a: 0.008, d: 0.018, f: s.rand(500, 900), q: 0.7, amp: 0.8 }); s.swell(0.05, 0.4, { f: 500, peakF: 1700, amp: 0.7, peak: 0.6 }); }, { gain: 0.45, n: 3 }),

  // Crowd reactions
  'crowd.ooh': def(1.5, (s) => { for (let i = 0; i < 13; i++) { const f = s.rand(105, 260); s.voice(s.r() * 0.1, s.rand(0.6, 1), { f0: f, f1: f * s.rand(1.12, 1.3), from: 'o', to: i % 3 ? 'o' : 'u', breath: 0.25, rough: 0.03, a: 0.07, rel: 0.35, amp: s.rand(0.5, 1), size: s.rand(0.92, 1.15) }); } }, { gain: 0.42, n: 3, send: 0.4 }),
  'crowd.cheer': def(2.6, (s) => { for (let i = 0; i < 24; i++) { const f = s.rand(130, 330); s.voice(s.r() ** 1.5 * 0.9, s.rand(0.4, 1.2), { f0: f, f1: f * s.rand(0.85, 1.25), from: i % 2 ? 'a' : 'e', to: i % 3 ? 'a' : 'i', breath: 0.45, rough: 0.05, a: 0.06, rel: 0.4, amp: s.rand(0.4, 1), size: s.rand(0.9, 1.15) }); } s.noise(0, { a: 0.3, hold: 0.7, d: 0.35, f: 1500, q: 0.4, amp: 0.8 }); }, { gain: 0.5, n: 2, send: 0.4 }),
  'crowd.clap': def(2.4, (s) => { for (let i = 0; i < 90; i++) { const t = s.r() * 1.9; s.noise(t, { a: 0.0004, d: s.rand(0.005, 0.012), f: s.rand(900, 2300), q: 1.4, amp: s.rand(0.3, 1) * Math.sin((t / 2.1) * Math.PI) }); } }, { gain: 0.42, n: 2, send: 0.35 }),
  'crowd.boo': def(2.2, (s) => { for (let i = 0; i < 13; i++) { const f = s.rand(95, 180); s.voice(s.r() * 0.35, s.rand(1, 1.6), { f0: f, f1: f * 0.82, from: 'u', breath: 0.25, rough: 0.05, a: 0.12, rel: 0.4, amp: s.rand(0.5, 1), size: s.rand(0.9, 1.1) }); } }, { gain: 0.4, n: 2, send: 0.35 }),

  // Small sounds the ambience scatters around
  'amb.drip': def(0.25, (s) => drip(s, 0, s.rand(480, 1500), 0.8), { bus: 'amb', send: 0.6, gain: 0.2, n: 8, pitch: 0.2 }),
  'amb.gutter': def(0.7, (s) => { for (let i = 0; i < 7; i++) drip(s, i * 0.07 + s.r() * 0.04, s.rand(350, 900), s.rand(0.2, 0.7)); }, { bus: 'amb', send: 0.5, gain: 0.16, n: 4, pitch: 0.12 }),
  'amb.shutter': def(0.9, (s) => { wood(s, 0, 260, 0.7, 1.4); wood(s, 0.13, 240, 0.45, 1.4); wood(s, 0.42, 250, 0.2, 1.4); s.filter('lp', 1400); }, { bus: 'amb', send: 0.8, gain: 0.16, n: 3, pitch: 0.12 }),
  'amb.bell': def(6, (s) => { bell(s, 0, 1, { note: 'D4' }); s.filter('lp', 700); }, { bus: 'amb', send: 0.9, gain: 0.11, n: 1, pitch: 0 }),
  'amb.thunder': def(6, (s) => { for (let i = 0; i < 7; i++) s.noise(i * s.rand(0.15, 0.4), { a: 0.25, d: s.rand(0.4, 0.9), type: 'lp', f: s.rand(110, 260), amp: s.rand(0.4, 1) }); }, { bus: 'amb', send: 0.4, gain: 0.3, n: 2, pitch: 0.1 }),
  'amb.bird': def(1.1, (s) => {
    const base = s.rand(2600, 3900), k = 2 + Math.floor(s.r() * 5);
    for (let i = 0; i < k; i++) { const f = base * s.rand(0.85, 1.2); s.thump(i * s.rand(0.09, 0.15), { f0: f * s.rand(0.8, 1.35), f1: f, sweep: s.rand(0.01, 0.04), d: s.rand(0.012, 0.03), a: 0.008, amp: s.rand(0.4, 1) }); }
  }, { bus: 'amb', send: 0.5, gain: 0.07, n: 8, pitch: 0.08 }),
  'amb.crow': def(1.4, (s) => { const k = 2 + Math.floor(s.r() * 2); for (let i = 0; i < k; i++) s.voice(i * 0.38, 0.24, { f0: 420, f1: 350, from: 'a', to: 'uh', breath: 0.8, rough: 0.28, size: 1.35, a: 0.03, rel: 0.09 }); s.filter('hp', 600); }, { bus: 'amb', send: 0.8, gain: 0.07, n: 3, pitch: 0.06 }),
  'amb.sparring': def(1.8, (s) => { for (let i = 0, t = 0; i < 3 + Math.floor(s.r() * 4); i++, t += s.rand(0.16, 0.42)) { wood(s, t, s.rand(420, 700), s.rand(0.4, 0.9), 0.9); s.noise(t, { d: 0.01, f: 1200, amp: 0.2 }); } s.filter('lp', 2400); }, { bus: 'amb', send: 0.7, gain: 0.13, n: 6 }),
  'amb.anvil': def(2.2, (s) => { [0, 0.55, 0.72].forEach((t, i) => s.modes(t, [[1840, 0.8, 0.22], [2710, 0.5, 0.16], [4420, 0.3, 0.07]], i === 1 ? 0.35 : 0.8)); s.filter('lp', 3000); }, { bus: 'amb', send: 0.8, gain: 0.045, n: 2, pitch: 0.01 }),
  'amb.ember': def(0.5, (s) => { for (let i = 0; i < 5; i++) s.noise(s.r() * 0.12, { a: 0.0003, d: s.rand(0.002, 0.008), f: s.rand(1200, 4200), q: 1.3, amp: s.rand(0.3, 1) }); s.thump(0, { f0: 210, f1: 140, d: 0.02, amp: 0.3 }); }, { bus: 'amb', send: 0.2, gain: 0.12, n: 6, pitch: 0.12 }),
  'amb.mug': def(0.5, (s) => { const f = s.rand(520, 820); for (const t of s.r() > 0.5 ? [0, 0.09] : [0]) { s.modes(t, [[f, 1, 0.035], [f * 2.33, 0.6, 0.025], [f * 4.2, 0.35, 0.012]], 0.8); s.noise(t, { d: 0.006, f: 1600, amp: 0.3 }); } s.thump(0, { f0: 190, f1: 120, d: 0.03, amp: 0.4 }); }, { bus: 'amb', send: 0.35, gain: 0.14, n: 6, pitch: 0.08 }),
  'amb.bench': def(0.7, (s) => { for (let i = 0, t = 0; i < 16; i++, t += s.rand(0.014, 0.028)) s.modes(t, [[230 + i * 5 + s.rand(-15, 15), 0.5, 0.02], [610 + i * 8, 0.3, 0.012]], 0.5 * Math.sin(((i + 1) / 17) * Math.PI)); wood(s, 0.4, 170, 0.5, 1.4); }, { bus: 'amb', send: 0.35, gain: 0.12, n: 4, pitch: 0.08 }),
  'amb.laugh': def(1.3, (s) => { const f = s.rand(115, 210), k = 4 + Math.floor(s.r() * 3), z = s.rand(0.94, 1.12); for (let i = 0; i < k; i++) { const t = i * 0.15 + s.r() * 0.02, g = 1 - i / (k + 2); s.noise(t, { a: 0.012, d: 0.02, f: 1300 * z, q: 0.8, amp: 0.2 * g }); s.voice(t + 0.02, 0.1, { f0: f * (1.2 - i * 0.05), f1: f * (1.05 - i * 0.05), from: 'a', to: 'uh', breath: 0.45, rough: 0.06, amp: g, a: 0.012, rel: 0.05, size: z }); } s.filter('lp', 1900); }, { bus: 'amb', send: 0.4, gain: 0.12, n: 5, pitch: 0.07 }),
  'amb.timber': def(1.6, (s) => { for (let i = 0, t = 0; i < 28; i++, t += s.rand(0.022, 0.05)) s.modes(t, [[118 + 24 * Math.sin(i / 6), 0.6, 0.03], [310 + 44 * Math.sin(i / 6), 0.35, 0.018], [720 + 70 * Math.sin(i / 5), 0.12, 0.01]], s.rand(0.2, 0.6) * Math.sin(((i + 1) / 29) * Math.PI)); }, { bus: 'amb', send: 0.4, gain: 0.15, n: 4, pitch: 0.12 }),
  'amb.dice.far': def(1.1, (s) => { for (let i = 0; i < 5; i++) wood(s, i * 0.07 + s.r() * 0.03, s.rand(900, 1500), 0.5, 0.5); for (let i = 0; i < 4; i++) wood(s, 0.5 + i * 0.09 + s.r() * 0.02, s.rand(700, 1100), 0.7 - i * 0.12, 0.6); s.filter('lp', 2200); }, { bus: 'amb', send: 0.5, gain: 0.1, n: 5, pitch: 0.06 }),
  'amb.cart': def(3.2, (s) => { s.noise(0, { a: 0.7, hold: 0.9, d: 0.35, type: 'lp', f: 300, amp: 0.7 }); for (let i = 0; i < 24; i++) { const t = 0.2 + i * 0.11 + s.r() * 0.04; if (t < 2.9) wood(s, t, s.rand(130, 260), 0.45 * Math.sin((t / 3) * Math.PI), 1.2); } for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) s.modes(0.4 + k * 0.62 + i * 0.03, [[880 + i * 22, 0.3, 0.02]], 0.25); }, { bus: 'amb', send: 0.3, gain: 0.14, n: 2, pitch: 0.08 }),
  'amb.hen': def(1.1, (s) => { const k = 3 + Math.floor(s.r() * 3); for (let i = 0; i < k; i++) { const last = i === k - 1; s.voice(i * 0.17, last ? 0.2 : 0.07, { f0: last ? 620 : 430, f1: last ? 520 : 400, from: 'o', to: last ? 'e' : 'uh', breath: 0.3, rough: 0.12, size: 1.6, a: 0.008, rel: 0.03 }); } s.filter('hp', 500); }, { bus: 'amb', send: 0.25, gain: 0.08, n: 4, pitch: 0.08 }),
  'amb.scale': def(1.2, (s) => { chain(s, 0, 6, 0.18, 0.4, 2300); for (let i = 0; i < 3; i++) coin(s, 0.25 + i * 0.12 + s.r() * 0.04, 0.35, 2700); wood(s, 0.6, 300, 0.3); }, { bus: 'amb', send: 0.25, gain: 0.09, n: 4, pitch: 0.06 }),
  'amb.owl': def(2, (s) => { for (const [t, d, a] of [[0, 0.32, 0.9], [0.62, 0.14, 0.5], [0.82, 0.16, 0.55], [1.04, 0.5, 1]]) for (const [h, g] of [[1, 1], [2, 0.12]]) { const b = s.b, n = Math.floor(d * SR), at = Math.floor(t * SR); for (let i = 0; i < n && at + i < b.length; i++) { const u = i / n; b[at + i] += Math.sin(6.28318 * h * (372 - 14 * u) * (i / SR)) * Math.sin(Math.PI * u) ** 0.7 * a * g; } } }, { bus: 'amb', send: 0.9, gain: 0.05, n: 1, pitch: 0.05 }),
  'amb.frog': def(0.8, (s) => { const f = s.rand(190, 260); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) s.modes(k * 0.3 + i * 0.019, [[f * 3, 0.7, 0.008], [f * 6.4, 0.5, 0.006]], 0.4 + 0.5 * Math.sin((i / 8) * Math.PI)); }, { bus: 'amb', send: 0.4, gain: 0.07, n: 4, pitch: 0.12 }),
  'amb.fish': def(0.9, (s) => { water(s, 0, 0.7, 0.9); s.thump(0, { f0: 260, f1: 480, sweep: 0.03, d: 0.03, amp: 0.5 }); }, { bus: 'amb', send: 0.4, gain: 0.13, n: 3, pitch: 0.12 }),
  'world.toast': def(1.3, (s) => { for (let i = 0; i < 6; i++) { const f = s.rand(480, 860), t = s.r() * 0.16; s.modes(t, [[f, 1, 0.05], [f * 2.33, 0.6, 0.03], [f * 4.2, 0.35, 0.015]], s.rand(0.4, 0.9)); s.noise(t, { d: 0.006, f: 1500, amp: 0.3 }); } for (let i = 0; i < 5; i++) drip(s, 0.15 + s.r() * 0.3, s.rand(500, 1000), 0.15); wood(s, 0.75, 150, 0.7, 1.4); }, { gain: 0.4, send: 0.35, n: 2 }),
  'world.sand': def(0.8, (s) => { s.swell(0, 0.22, { f: 700, peakF: 2600, q: 0.6, amp: 0.8, peak: 0.4 }); for (let i = 0; i < 70; i++) s.noise(0.1 + s.r() ** 1.5 * 0.5, { a: 0.0004, d: 0.003, f: s.rand(2600, 6500), q: 1, amp: 0.55 * s.r() }); }, { gain: 0.4, n: 2 }),
  'world.door': def(1.1, (s) => { for (let i = 0; i < 15; i++) s.modes(0.04 + i * 0.026 + s.r() * 0.008, [[330 + i * 13, 0.45, 0.02], [820 + i * 20, 0.25, 0.012]], 0.4 * Math.sin(((i + 1) / 16) * Math.PI)); iron(s, 0, 0.18, 760, 0.4); wood(s, 0.62, 140, 0.9, 1.6); s.thump(0.62, { f0: 130, f1: 70, d: 0.07, amp: 0.7 }); }, { gain: 0.42, n: 2, send: 0.25 }),
  // --- creatures: none of them borrows a human throat ---
  'mon.goblin.alert': def(0.8, (s) => { for (let i = 0, t = 0; i < 4; i++, t += s.rand(0.09, 0.14)) s.voice(t, 0.08, { f0: s.rand(420, 560), f1: s.rand(330, 470), from: 'i', to: 'a', breath: 0.4, rough: 0.2, size: 1.55, a: 0.006, rel: 0.03 }); s.filter('hp', 420); }, { gain: 0.36, n: 4, pitch: 0.06, gap: 0.25 }),
  'mon.goblin.attack': def(0.5, (s) => { const f = s.rand(360, 430); s.voice(0, 0.24, { f0: f, f1: f * 1.6, from: 'uh', to: 'i', breath: 0.45, rough: 0.22, size: 1.5, a: 0.02, rel: 0.05 }); s.filter('hp', 350).drive(1.6); }, { gain: 0.34, n: 4, pitch: 0.06, gap: 0.15 }),
  'mon.goblin.hurt': def(0.45, (s) => { const f = s.rand(560, 680); s.voice(0, 0.16, { f0: f, f1: f * 0.6, from: 'i', to: 'e', breath: 0.4, rough: 0.2, size: 1.5, a: 0.004, rel: 0.06 }); s.filter('hp', 420); }, { gain: 0.36, n: 5, pitch: 0.07, gap: 0.1 }),
  'mon.goblin.die': def(1.5, (s) => { s.voice(0, 0.42, { f0: 620, f1: 250, from: 'i', to: 'o', breath: 0.5, rough: 0.22, size: 1.45, a: 0.008, rel: 0.15 }); s.filter('hp', 320); let t = 0.4; for (let i = 0; i < 8; i++) { s.modes(t, [[930, 0.8, 0.09], [1430, 0.5, 0.06], [2370, 0.3, 0.03]], 0.8 * 0.72 ** i); t += 0.14 * 0.8 ** i; } }, { gain: 0.42, n: 3 }), // the pot rolls away
  'mon.pot.roll': def(1.1, (s) => { for (let i = 0; i < 22; i++) { const t = i * 0.042 + s.r() * 0.012; s.modes(t, [[880 + 60 * Math.sin(i), 0.6, 0.05], [1390, 0.35, 0.03], [2280, 0.2, 0.015]], s.rand(0.3, 0.9) * Math.sin(((i + 1) / 23) * Math.PI)); s.thump(t, { f0: 150, f1: 90, d: 0.02, amp: 0.3 }); } }, { gain: 0.4, n: 3, pitch: 0.05 }),
  'mon.sliz.wind': def(0.9, (s) => { for (let i = 0; i < 14; i++) { const x = i / 14; s.thump(x * 0.62 + s.r() * 0.03, { f0: 130 + 160 * x, f1: 230 + 320 * x, sweep: 0.03, d: 0.03, a: 0.006, amp: 0.3 + x * 0.7 }); } s.swell(0, 0.75, { f: 320, peakF: 900, q: 2.2, amp: 0.7, peak: 0.85, type: 'bp' }); }, { gain: 0.4, n: 3, pitch: 0.06 }),
  'mon.sliz.hit': def(0.7, (s) => { s.noise(0, { d: 0.07, type: 'lp', f: 1500, f2: 260, sweep: 0.05, amp: 1.4 }); s.thump(0, { f0: 190, f1: 60, d: 0.1, amp: 1.1 }); for (let i = 0; i < 12; i++) { const f = s.rand(260, 760); s.thump(0.03 + s.r() ** 1.4 * 0.35, { f0: f, f1: f * 1.8, sweep: 0.025, d: 0.02, a: 0.003, amp: s.rand(0.15, 0.5) }); } }, { gain: 0.46, n: 4, pitch: 0.08 }),
  'mon.sliz.hurt': def(0.45, (s) => { s.noise(0, { a: 0.003, d: 0.05, f: 900, f2: 340, q: 1.1, amp: 1 }); for (let i = 0; i < 5; i++) { const f = s.rand(300, 600); s.thump(0.02 + s.r() * 0.14, { f0: f, f1: f * 0.5, sweep: 0.03, d: 0.03, a: 0.003, amp: 0.6 }); } }, { gain: 0.36, n: 4, pitch: 0.1, gap: 0.1 }),
  'mon.sliz.die': def(1.4, (s) => { s.noise(0, { a: 0.01, d: 0.16, type: 'lp', f: 1900, f2: 200, sweep: 0.12, amp: 1.3 }); for (let i = 0; i < 26; i++) { const x = s.r(), f = 220 + 700 * x; s.thump(0.06 + x * 0.95, { f0: f, f1: f * 1.7, sweep: 0.03, d: 0.025, a: 0.003, amp: 0.6 * (1.1 - x) }); } }, { gain: 0.46, n: 2 }),
  'mon.kamen.attack': def(1, (s) => { for (let i = 0; i < 30; i++) { const t = i * 0.024, e = Math.sin(((i + 1) / 31) * Math.PI); s.noise(t, { d: 0.02, f: s.rand(180, 420), q: 2, amp: 1.1 * e }); s.modes(t, [[s.rand(500, 1200), 0.25, 0.01]], 0.6 * e); } s.swell(0, 0.8, { f: 90, peakF: 170, q: 3, amp: 1.2, peak: 0.5 }); s.drive(2); }, { gain: 0.46, n: 3, pitch: 0.06, gap: 0.2 }), // a grindstone that is angry
  'mon.kamen.hurt': def(0.6, (s) => { s.modes(0, [[620, 0.8, 0.03], [1040, 0.6, 0.02], [1730, 0.35, 0.012]], 1); s.noise(0, { d: 0.02, f: 1500, amp: 0.8 }); for (let i = 0; i < 7; i++) s.modes(0.04 + s.r() * 0.3, [[s.rand(700, 2100), 0.3, 0.014]], 0.5 * s.r()); s.thump(0, { f0: 150, f1: 60, d: 0.07, amp: 0.9 }); }, { gain: 0.42, n: 4, pitch: 0.06, gap: 0.1 }),
  'mon.kamen.roll': def(1.5, (s) => { s.noise(0, { a: 0.12, hold: 0.7, d: 0.25, type: 'lp', f: 340, amp: 1.1 }); for (let i = 0; i < 15; i++) s.thump(i * 0.083 + s.r() * 0.015, { f0: s.rand(100, 140), f1: 45, d: 0.05, amp: 1 }).noise(i * 0.083, { d: 0.02, f: s.rand(500, 1100), amp: 0.5 }); }, { gain: 0.5, n: 2 }),
  'mon.kamen.die': def(2, (s) => { for (let i = 0; i < 22; i++) { const x = s.r() ** 1.4, t = x * 1.2; s.thump(t, { f0: s.rand(90, 160), f1: 38, d: 0.1, amp: 1.2 * (1.1 - x) }); s.noise(t, { d: 0.05, type: 'lp', f: 1500, amp: 0.9 * (1.1 - x) }); s.modes(t, [[s.rand(500, 1500), 0.3, 0.02]], 0.6); } ring(s, 0.75, 1760, 0.35, 0.4); ring(s, 0.95, 2349, 0.25, 0.4); }, { gain: 0.5, n: 2, send: 0.35 }), // ore falls out last
  'mon.krystal': def(1.1, (s) => { for (let i = 0; i < 7; i++) { const f = [1175, 1397, 1661, 1760, 2349, 2794, 3322][i]; s.modes(i * 0.055, [[f, 0.8, 0.12], [f * 2.7, 0.4, 0.05], [f * 5.1, 0.2, 0.02]], 0.8); s.noise(i * 0.055, { d: 0.01, f: 2600, amp: 0.5 }); s.thump(i * 0.055, { f0: 120, f1: 60, d: 0.03, amp: 0.6 }); } }, { gain: 0.32, n: 2, send: 0.35 }),
  'mon.hejkal.breath': def(1.1, (s) => { s.swell(0, 0.95, { f: 260, peakF: 900, q: 1.6, amp: 1.2, peak: 0.85, type: 'bp' }); s.swell(0.05, 0.9, { f: 1200, peakF: 3000, q: 0.7, amp: 0.5, peak: 0.9 }); for (let i = 0; i < 12; i++) wood(s, 0.1 + i * 0.065 + s.r() * 0.02, s.rand(120, 260), 0.35, 0.8); }, { gain: 0.42, n: 3, pitch: 0.05, gap: 0.3 }), // old wood filling with air
  'mon.hejkal.call': def(2.6, (s) => { for (const [d, f, a] of [[0, 293.7, 1], [0.012, 415.3, 0.7], [0.03, 146.8, 0.9]]) { const b = s.b, n = Math.floor(1.9 * SR), at = Math.floor(d * SR); let ph = 0; for (let i = 0; i < n && at + i < b.length; i++) { const u = i / n, bend = 1 + 0.12 * Math.sin(Math.min(1, u * 2.4) * Math.PI) + 0.012 * Math.sin(i / 1300); ph += (6.28318 * f * bend) / SR; b[at + i] += (Math.sin(ph) + 0.45 * Math.sin(2 * ph) + 0.22 * Math.sin(3 * ph)) * a * 0.4 * Math.min(1, u * 9) * (1 - u) ** 1.3; } } s.swell(0, 1.7, { f: 500, peakF: 1300, q: 1.2, amp: 0.8, peak: 0.2 }); s.drive(1.8); }, { gain: 0.55, n: 2, pitch: 0.02, send: 0.6, duck: [0.6, 0.5] }), // D against G sharp, like the cracked bell
  'mon.hejkal.hurt': def(0.7, (s) => { wood(s, 0, 170 * s.rand(0.92, 1.1), 1.1, 1.8); for (let i = 0; i < 7; i++) wood(s, 0.03 + s.r() * 0.2, s.rand(300, 900), 0.3, 0.6); s.swell(0.02, 0.45, { f: 420, peakF: 260, q: 4, amp: 0.8, peak: 0.2 }); }, { gain: 0.44, n: 4, pitch: 0.06, gap: 0.12 }),
  'mon.hejkal.die': def(3, (s) => { for (let i = 0; i < 34; i++) { const t = (i / 34) ** 0.7 * 1.5; wood(s, t, s.rand(120, 620), s.rand(0.25, 0.9), 1.1); } s.swell(0, 2.4, { f: 700, peakF: 240, q: 2, amp: 1, peak: 0.25 }); s.thump(1.5, { f0: 100, f1: 32, sweep: 0.06, d: 0.4, amp: 1.7 }); s.swell(1.5, 1.2, { f: 1800, peakF: 3600, q: 0.5, amp: 0.5, peak: 0.2 }); }, { gain: 0.55, n: 1, send: 0.45 }),
  'mon.koren': def(0.8, (s) => { s.noise(0, { a: 0.004, d: 0.12, type: 'lp', f: 900, f2: 200, amp: 1.1 }); s.thump(0, { f0: 130, f1: 48, d: 0.12, amp: 1.2 }); for (let i = 0; i < 14; i++) wood(s, s.r() * 0.35, s.rand(200, 800), 0.4 * s.r(), 0.8); }, { gain: 0.48, n: 3, pitch: 0.07 }),
  'mon.lucerna.wind': def(1.1, (s) => { [587, 830, 1175].forEach((f, i) => { for (let k = 0; k < 9; k++) s.modes(k * 0.1 + i * 0.02, [[f * (1 + k * 0.004), 0.7, 0.14], [f * 2.76, 0.2, 0.05]], 0.12 + k * 0.09); }); s.swell(0, 0.95, { f: 1500, peakF: 4200, q: 1, amp: 0.4, peak: 0.95 }); }, { gain: 0.22, n: 2, send: 0.5 }),
  'mon.lucerna.shot': def(0.9, (s) => { s.swell(0, 0.35, { f: 2600, peakF: 900, q: 1.4, amp: 0.9, peak: 0.12 }); s.modes(0, [[1661, 0.8, 0.16], [2349, 0.5, 0.12], [4400, 0.2, 0.04]], 0.8); }, { gain: 0.3, n: 3, pitch: 0.04, send: 0.45 }),
  'mon.lucerna.hurt': def(0.5, (s) => { s.modes(0, [[2100, 0.7, 0.05], [3340, 0.6, 0.035], [5200, 0.4, 0.02]], 1); s.voice(0.02, 0.16, { f0: 300, f1: 200, from: 'e', to: 'uh', breath: 0.7, rough: 0.15, size: 1.3, rel: 0.07 }); }, { gain: 0.34, n: 4, pitch: 0.05, gap: 0.1 }),
  'mon.lucerna.die': def(2.6, (s) => { for (let i = 0; i < 20; i++) s.modes(s.r() ** 1.6 * 0.4, [[s.rand(1800, 5600), 0.6, 0.05], [s.rand(3000, 7000), 0.3, 0.03]], s.rand(0.3, 0.9)); s.noise(0, { d: 0.02, type: 'hp', f: 2500, amp: 1 }); [1175, 1661, 2349, 3520].forEach((f, i) => s.modes(0.35 + i * 0.16, [[f, 0.7, 0.45], [f * 2.76, 0.2, 0.12]], 0.5)); }, { gain: 0.36, n: 1, send: 0.6 }), // the glass breaks, the light gets out
  'mon.kuse.wind': def(1, (s) => { for (let i = 0; i < 11; i++) { s.modes(i * 0.062, [[1250 + i * 26, 0.5, 0.012], [2700, 0.3, 0.008]], 0.8); s.noise(i * 0.062, { d: 0.006, f: 1900, amp: 0.4 }); } s.swell(0, 0.72, { f: 190, peakF: 340, q: 6, amp: 0.7, peak: 0.95 }); wood(s, 0.78, 520, 0.9); }, { gain: 0.36, n: 2 }),
  'mon.kuse': def(0.6, (s) => { s.modes(0, [[147, 1, 0.05], [311, 0.6, 0.035], [640, 0.3, 0.02]], 1); wood(s, 0, 260, 1, 1.2); s.noise(0, { d: 0.012, f: 2100, amp: 1 }); s.swell(0.01, 0.2, { f: 2200, peakF: 4200, q: 1, amp: 0.8, peak: 0.15 }); }, { gain: 0.5, n: 3, pitch: 0.04 }),
  'mon.cep': def(0.6, (s) => { chain(s, 0, 7, 0.14, 0.5, 1700); wood(s, 0.16, 190, 1.2, 1.6); s.thump(0.16, { f0: 160, f1: 50, d: 0.12, amp: 1.4 }); s.noise(0.16, { d: 0.05, type: 'lp', f: 1300, amp: 1.1 }); s.drive(1.4); }, { gain: 0.52, n: 3, pitch: 0.05 }),
  'arena.hodiny': def(2.2, (s) => { for (const [t, f] of [[0, 587], [0.22, 830]]) { s.modes(t, [[f, 0.9, 0.4], [f * 2.02, 0.5, 0.22], [f * 3.05, 0.4, 0.12], [f * 5.4, 0.2, 0.04]], 0.9); wood(s, t, 900, 0.4, 0.5); } }, { gain: 0.34, n: 1, pitch: 0, send: 0.35, fixed: true }), // Cvik strikes the half hour

  // --- magic: sound made visible, one partial of the bell at a time ---
  'kouzlo.nabit': def(1.5, (s) => { [293.7, 587.3, 880, 1174.7, 1661].forEach((f, i) => { for (let k = 0; k < 7; k++) s.modes(i * 0.17 + k * 0.07, [[f, 0.7, 0.18], [f * 2.01, 0.25, 0.08]], 0.1 + k * 0.05); }); s.swell(0, 1.05, { f: 700, peakF: 3400, q: 0.9, amp: 0.4, peak: 0.96 }); }, { gain: 0.24, n: 1, send: 0.5, gap: 0.2 }),
  'kouzlo.plne': def(1.4, (s) => { s.modes(0, [[1174.7, 0.8, 0.4], [1177.5, 0.8, 0.4], [2349, 0.5, 0.25], [3322, 0.3, 0.14]], 1, 0.004); }, { gain: 0.2, n: 1, send: 0.6 }),
  'kouzlo.vrh': def(0.8, (s) => { s.noise(0, { d: 0.012, type: 'hp', f: 3000, amp: 0.7 }); s.swell(0, 0.28, { f: 3600, peakF: 1100, q: 1.2, amp: 0.9, peak: 0.1 }); s.modes(0, [[1174.7, 0.8, 0.14], [1761, 0.5, 0.1], [3322, 0.3, 0.05]], 0.9); s.thump(0, { f0: 300, f1: 120, d: 0.05, amp: 0.6 }); }, { gain: 0.36, n: 4, pitch: 0.04, send: 0.35 }),
  'kouzlo.slovo': def(3, (s) => { s.modes(0, [[146.8, 1, 0.7], [293.7, 1, 0.6], [349.2, 0.6, 0.45], [440, 0.6, 0.4], [587.3, 0.8, 0.35], [880, 0.4, 0.2], [1174.7, 0.4, 0.14]], 1); s.thump(0, { f0: 150, f1: 42, sweep: 0.05, d: 0.28, amp: 1.5 }); s.swell(0, 0.7, { f: 3400, peakF: 700, q: 0.8, amp: 1, peak: 0.08 }); s.drive(1.3); }, { gain: 0.5, n: 2, pitch: 0.01, send: 0.6, duck: [0.5, 0.4] }),
  'kouzlo.jiskra': def(0.7, (s) => { for (let i = 0; i < 16; i++) s.noise(s.r() ** 1.8 * 0.24, { a: 0.0003, d: s.rand(0.001, 0.007), type: 'hp', f: s.rand(2200, 6500), amp: s.rand(0.3, 1) }); s.modes(0, [[1174.7, 0.8, 0.16], [2349, 0.6, 0.1], [4150, 0.3, 0.04]], 1); s.swell(0, 0.22, { f: 4200, peakF: 1400, q: 1, amp: 0.8, peak: 0.1 }); s.thump(0, { f0: 280, f1: 110, d: 0.05, amp: 0.6 }); }, { gain: 0.36, n: 4, pitch: 0.04, send: 0.35 }),
  'kouzlo.zasah': def(1.1, (s) => { s.modes(0, [[587.3, 0.9, 0.18], [880, 0.6, 0.14], [1661, 0.5, 0.08], [2349, 0.4, 0.06]], 1); s.noise(0, { d: 0.03, f: 2200, f2: 700, amp: 0.9 }); s.thump(0, { f0: 210, f1: 70, d: 0.08, amp: 1 }); }, { gain: 0.38, n: 3, pitch: 0.03, send: 0.4 }),
  'kouzlo.zhaslo': def(0.7, (s) => { s.modes(0, [[587.3, 0.4, 0.06], [830, 0.4, 0.05]], 0.7); s.noise(0, { a: 0.01, d: 0.09, f: 1500, f2: 400, amp: 0.7 }); }, { gain: 0.24, n: 3, pitch: 0.06, send: 0.3 }),
  'kouzlo.prazdno': def(0.6, (s) => { for (let i = 0; i < 3; i++) s.modes(i * 0.09, [[293.7 * (1 - i * 0.06), 0.8, 0.045], [440 * (1 - i * 0.06), 0.3, 0.03]], 1 - i * 0.25); s.noise(0, { a: 0.01, d: 0.08, f: 900, amp: 0.3 }); }, { gain: 0.3, n: 1, gap: 0.3 }),
  'kouzlo.uzel': def(0.9, (s) => { s.modes(0, [[880, 0.7, 0.16], [1761, 0.3, 0.1]], 0.7, 0.004); s.modes(0.07, [[1174.7, 0.8, 0.22], [2349, 0.3, 0.12]], 0.8, 0.004); }, { gain: 0.13, n: 1, send: 0.4, gap: 0.15 }),

  // --- making a weapon of one's own ---
  'kov.vyber': def(0.4, (s) => { s.noise(0, { a: 0.004, d: 0.03, type: 'lp', f: 1200, amp: 0.6 }); s.modes(0.01, [[1320 * s.rand(0.9, 1.1), 0.5, 0.05], [2100, 0.3, 0.03]], 0.6); wood(s, 0.035, 240, 0.5); }, { gain: 0.3, n: 4, pitch: 0.06 }),
  'kov.nasadit': def(0.6, (s) => { for (let i = 0; i < 8; i++) s.modes(i * 0.012, [[300 + i * 22, 0.4, 0.015], [760 + i * 30, 0.2, 0.01]], 0.5); wood(s, 0.11, 210, 1.1, 1.5); ring(s, 0.11, 1480, 0.28, 0.12); s.thump(0.11, { f0: 170, f1: 75, d: 0.05, amp: 1 }); }, { gain: 0.46, n: 3, pitch: 0.04 }),
  'kov.omotat': def(0.4, (s) => { for (let i = 0; i < 10; i++) s.noise(i * 0.016, { d: 0.008, f: 700 + i * 90, q: 3, amp: 0.6 }); s.swell(0, 0.2, { f: 900, peakF: 1900, q: 1.2, amp: 0.7, peak: 0.7 }); }, { gain: 0.3, n: 5, pitch: 0.08, gap: 0.05 }),
  'kov.ozdoba': def(1, (s) => { s.modes(0, [[2093, 0.6, 0.05]], 0.6); ring(s, 0.09, 2349, 0.5, 0.25); ring(s, 0.17, 3520, 0.3, 0.2); wood(s, 0.09, 700, 0.4, 0.5); }, { gain: 0.24, n: 2, pitch: 0.02, send: 0.3 }),
  'kov.odhaleni.bezne': def(1.3, (s) => { paper(s, 0, 0.25, 0.4, 1800); ring(s, 0.24, 880, 0.7, 0.35); s.swell(0.24, 0.35, { f: 1600, peakF: 3600, q: 1.4, amp: 0.4, peak: 0.4 }); }, { gain: 0.36, n: 1, send: 0.3 }),
  'kov.odhaleni.vzacne': def(2.6, (s) => { ring(s, 0, 587.3, 0.8, 0.6); [587.3, 698.5, 880, 1174.7].forEach((f, i) => s.modes(0.16 + i * 0.13, [[f, 0.9, 0.45], [f * 2, 0.4, 0.25], [f * 3.01, 0.2, 0.12]], 0.7, 0.003)); s.swell(0.1, 0.9, { f: 1800, peakF: 5200, q: 0.8, amp: 0.4, peak: 0.6 }); }, { gain: 0.38, n: 1, send: 0.5, duck: [0.6, 1.2] }),
  'kov.odhaleni.bozske': def(4.6, (s) => { s.thump(0, { f0: 120, f1: 36, sweep: 0.06, d: 0.5, amp: 1.4 }); s.modes(0, [[146.8, 1, 1.1], [293.7, 1, 0.9], [440, 0.6, 0.7], [587.3, 0.7, 0.6]], 0.9); [440, 587.3, 698.5, 830.6, 880, 1174.7, 1761, 2349].forEach((f, i) => s.modes(0.35 + i * 0.15, [[f, 0.9, 0.8], [f * 2.005, 0.4, 0.4], [f * 3.01, 0.2, 0.2]], 0.55, 0.004)); s.swell(0.2, 1.9, { f: 900, peakF: 6000, q: 0.6, amp: 0.6, peak: 0.7 }); }, { gain: 0.5, n: 1, send: 0.7, duck: [0.9, 2.6] }),
  'kov.odhaleni.proklete': def(3.4, (s) => { s.modes(0, [[146.8, 1, 0.9], [155, 0.9, 0.9], [207.7, 0.8, 0.7], [415.3, 0.6, 0.4], [622, 0.3, 0.2]], 1); s.swell(0, 1.6, { f: 1800, peakF: 260, q: 2.4, amp: 0.9, peak: 0.8 }); for (let i = 0; i < 9; i++) s.noise(0.5 + s.r() * 1.3, { d: 0.02, f: s.rand(300, 900), q: 4, amp: 0.4 }); s.drive(1.7); }, { gain: 0.42, n: 1, send: 0.6, duck: [0.8, 1.8] }),
  'kov.odhaleni.svate': def(4, (s) => { [[0, 293.7], [0.02, 440], [0.5, 587.3], [0.52, 880], [1, 1174.7]].forEach(([t, f]) => s.modes(t, [[f, 1, 0.9], [f * 1.003, 0.8, 0.9], [f * 2, 0.4, 0.5], [f * 3, 0.15, 0.25]], 0.6, 0.02)); }, { gain: 0.44, n: 1, send: 0.75, duck: [0.8, 2] }),

  // --- places ---
  'amb.mraveniste': def(1.6, (s) => { for (let i = 0; i < 5; i++) { const t = s.r() * 1.1, f = s.rand(2600, 3800); s.modes(t, [[f, 0.4, 0.006]], 0.5); s.noise(t, { d: 0.02, f: 2800, amp: 0.4 * s.r() }); } s.swell(0, 0.9, { f: 1900, peakF: 3400, q: 0.6, amp: 0.4, peak: 0.4 }); }, { bus: 'amb', send: 0.3, gain: 0.09, n: 5, pitch: 0.12 }), // something small in the leaves
  'amb.datel': def(1.2, (s) => { const k = 11 + Math.floor(s.r() * 6), f = s.rand(820, 1050); for (let i = 0; i < k; i++) wood(s, i * 0.052 * (1 + i * 0.006), f, 0.9 * (1 - i / (k + 5)), 0.7); }, { bus: 'amb', send: 0.8, gain: 0.09, n: 4, pitch: 0.06 }),
  'amb.kukacka': def(2.4, (s) => { for (const t of [0, 1.05]) for (const [d, f] of [[0, 698.5], [0.33, 587.3]]) { const b = s.b, n = Math.floor(0.24 * SR), at = Math.floor((t + d) * SR); for (let i = 0; i < n && at + i < b.length; i++) { const u = i / n; b[at + i] += (Math.sin(6.28318 * f * (i / SR)) + 0.14 * Math.sin(12.56637 * f * (i / SR))) * Math.sin(Math.PI * u) ** 0.6 * (d ? 0.8 : 1); } } }, { bus: 'amb', send: 0.9, gain: 0.045, n: 1, pitch: 0.02 }),
  'amb.kaminek': def(1.1, (s) => { let t = 0; for (let i = 0; i < 9; i++) { s.modes(t, [[s.rand(800, 1700), 0.6, 0.016], [s.rand(1900, 3000), 0.3, 0.009]], 0.9 * 0.82 ** i); t += s.rand(0.04, 0.18) * 0.9 ** i; } }, { bus: 'amb', send: 0.7, gain: 0.12, n: 5, pitch: 0.12 }),
  'amb.pero': def(0.9, (s) => { for (let i = 0, t = 0; i < 6; i++, t += s.rand(0.07, 0.17)) s.swell(t, s.rand(0.05, 0.11), { f: 2400, peakF: 4600, q: 1.5, amp: s.rand(0.4, 0.9), peak: 0.5 }); }, { bus: 'amb', send: 0.2, gain: 0.07, n: 5, pitch: 0.08 }),
  'amb.tikot': def(1, (s) => { wood(s, 0, 1500, 0.7, 0.5); wood(s, 0.5, 1150, 0.6, 0.5); }, { bus: 'amb', send: 0.25, gain: 0.07, n: 1, pitch: 0 }),
  'amb.karty': def(0.9, (s) => { for (let i = 0; i < 12; i++) { const t = i * 0.028 + (i > 6 ? 0.12 : 0); s.noise(t, { d: 0.006, f: 2600, q: 0.8, amp: 0.8 }); s.noise(t, { a: 0.003, d: 0.012, type: 'lp', f: 1100, amp: 0.4 }); } }, { bus: 'amb', send: 0.25, gain: 0.09, n: 4, pitch: 0.08 }),
  'amb.straz': def(1.9, (s) => { for (let i = 0; i < 4; i++) { const t = i * 0.44; s.thump(t, { f0: 130, f1: 60, d: 0.05, amp: 0.8 }); s.noise(t, { d: 0.02, type: 'lp', f: 1400, amp: 0.6 }); chain(s, t + 0.02, 4, 0.07, 0.25, 2600); } }, { bus: 'amb', send: 0.6, gain: 0.12, n: 3, pitch: 0.05 }),
  'amb.trub': def(1.6, (s) => { s.swell(0, 1.3, { f: 700, peakF: 1500, q: 1.4, amp: 0.9, peak: 0.15 }); s.modes(0, [[420, 0.5, 0.05], [1010, 0.3, 0.03]], 0.7); }, { bus: 'amb', send: 0.4, gain: 0.1, n: 3, pitch: 0.12 }), // steam let out in the foundries
  // --- more spells and creatures ---
  'kouzlo.koreny': def(1, (s) => { for (let i = 0; i < 16; i++) wood(s, (i / 16) ** 0.7 * 0.5, s.rand(220, 900), s.rand(0.2, 0.7), 0.7); s.modes(0, [[587.3, 0.5, 0.14], [880, 0.3, 0.1]], 0.6); s.thump(0.05, { f0: 140, f1: 55, d: 0.1, amp: 0.8 }); }, { gain: 0.36, n: 3, pitch: 0.05, send: 0.3 }),
  'kouzlo.koreny.slovo': def(2.4, (s) => { s.thump(0, { f0: 120, f1: 34, sweep: 0.06, d: 0.4, amp: 1.6 }); for (let i = 0; i < 40; i++) wood(s, 0.03 + (i / 40) ** 0.8 * 1.1, s.rand(130, 760), s.rand(0.2, 0.8), 1); s.modes(0, [[146.8, 1, 0.6], [220, 0.7, 0.5], [440, 0.4, 0.3]], 0.7); s.noise(0, { a: 0.02, d: 0.4, type: 'lp', f: 700, amp: 0.9 }); }, { gain: 0.5, n: 2, send: 0.4, duck: [0.5, 0.4] }),
  'kouzlo.ticho': def(0.8, (s) => { s.modes(0, [[587.3, 1, 0.03], [880, 0.6, 0.02], [1661, 0.4, 0.012]], 1); s.noise(0, { a: 0.006, d: 0.06, type: 'lp', f: 700, amp: 1 }); s.swell(0.02, 0.4, { f: 900, peakF: 200, q: 0.7, amp: 0.4, peak: 0.1 }); }, { gain: 0.4, n: 2, send: 0.05, duck: [0.9, 0.9] }), // a bell caught in a palm
  'kouzlo.ticho.slovo': def(1.8, (s) => { s.swell(0, 0.26, { f: 3000, peakF: 500, q: 0.6, amp: 0.8, peak: 0.95 }); s.thump(0.28, { f0: 95, f1: 30, sweep: 0.08, d: 0.45, a: 0.004, amp: 1.8 }); s.noise(0.28, { a: 0.004, d: 0.12, type: 'lp', f: 420, amp: 1 }); }, { gain: 0.55, n: 1, send: 0.1, duck: [1, 1.6] }),
  'kouzlo.ticho.rana': def(0.5, (s) => { s.noise(0, { a: 0.004, d: 0.05, type: 'lp', f: 600, amp: 1.2 }); s.modes(0, [[440, 0.8, 0.03], [698, 0.4, 0.02]], 0.8); s.thump(0, { f0: 170, f1: 80, d: 0.06, amp: 1 }); }, { gain: 0.42, n: 3, pitch: 0.05 }),
  'kouzlo.krok': def(0.8, (s) => { s.swell(0, 0.16, { f: 800, peakF: 4200, q: 1, amp: 1, peak: 0.92 }); s.modes(0.17, [[1761, 0.7, 0.07], [2637, 0.4, 0.05]], 0.8); s.noise(0.17, { d: 0.015, type: 'hp', f: 2800, amp: 0.7 }); s.swell(0.17, 0.3, { f: 2600, peakF: 700, q: 1, amp: 0.4, peak: 0.1 }); }, { gain: 0.34, n: 3, pitch: 0.03, send: 0.4 }),
  'kouzlo.ozvena': def(1.2, (s) => { s.swell(0, 0.09, { f: 700, peakF: 2600, q: 1, amp: 0.6, peak: 0.95 }); s.modes(0.09, [[1174.7, 0.8, 0.12], [880, 0.6, 0.16], [440, 0.6, 0.2]], 0.9); s.thump(0.09, { f0: 230, f1: 70, d: 0.09, amp: 1.1 }); s.modes(0.33, [[1174.7, 0.3, 0.1], [880, 0.2, 0.12]], 0.4); }, { gain: 0.42, n: 2, pitch: 0.02, send: 0.55 }),
  'kruh.ton.0': tone(293.7), 'kruh.ton.1': tone(349.2), 'kruh.ton.2': tone(440), 'kruh.ton.3': tone(415.3),
  'mon.saman.attack': def(0.9, (s) => { for (let i = 0; i < 5; i++) cowbell(s, i * 0.09 + s.r() * 0.02, s.rand(520, 760), 0.7); s.voice(0.05, 0.4, { f0: 260, f1: 340, from: 'o', to: 'uh', breath: 0.6, rough: 0.25, size: 1.4, rel: 0.1 }); }, { gain: 0.34, n: 3, pitch: 0.04, gap: 0.2, send: 0.3 }),
  'mon.saman.blink': def(0.8, (s) => { for (let i = 0; i < 6; i++) cowbell(s, i * 0.035, 500 + i * 90, 0.5); s.swell(0, 0.3, { f: 600, peakF: 3000, q: 1, amp: 0.9, peak: 0.7 }); s.noise(0.28, { d: 0.04, type: 'lp', f: 1200, amp: 0.8 }); }, { gain: 0.34, n: 2, send: 0.4 }),
  'mon.saman.hul': def(0.7, (s) => { wood(s, 0, 230, 1.1, 1.4); for (let i = 0; i < 3; i++) cowbell(s, 0.01 + i * 0.05, s.rand(500, 700), 0.6); s.thump(0, { f0: 160, f1: 60, d: 0.07, amp: 1 }); }, { gain: 0.42, n: 3, pitch: 0.05 }),
  'mon.mura.fly': def(1, (s) => { for (let i = 0; i < 9; i++) s.swell(i * 0.09, 0.09, { f: 220, peakF: 620, q: 0.8, amp: 1 - i * 0.05, peak: 0.4 }); s.swell(0, 0.85, { f: 1900, peakF: 3600, q: 0.6, amp: 0.4, peak: 0.6 }); }, { gain: 0.42, n: 3, pitch: 0.06, gap: 0.2 }),
  'mon.mura.dive': def(0.9, (s) => { s.swell(0, 0.55, { f: 1800, peakF: 500, q: 1.4, amp: 1.2, peak: 0.75 }); for (let i = 0; i < 6; i++) s.swell(i * 0.05, 0.05, { f: 260, peakF: 700, amp: 0.7 }); }, { gain: 0.46, n: 2, pitch: 0.05 }),
  'mon.mura.dust': def(1, (s) => { s.noise(0, { a: 0.05, d: 0.22, f: 1500, q: 0.4, amp: 0.8 }); for (let i = 0; i < 50; i++) s.noise(s.r() ** 1.3 * 0.8, { a: 0.0004, d: 0.003, f: s.rand(2500, 6000), amp: 0.35 * s.r() }); }, { gain: 0.34, n: 2 }),
  'mon.mura.hurt': def(0.5, (s) => { for (let i = 0; i < 7; i++) s.modes(i * 0.018, [[2900 + i * 120, 0.4, 0.008], [4300, 0.3, 0.006]], 0.8); s.swell(0, 0.25, { f: 500, peakF: 1200, q: 0.8, amp: 0.9, peak: 0.2 }); }, { gain: 0.36, n: 4, pitch: 0.08, gap: 0.1 }),
  'mon.kosti': def(0.8, (s) => { for (let i = 0; i < 10; i++) wood(s, s.r() * 0.4, s.rand(700, 1900), s.rand(0.2, 0.7), 0.45); }, { gain: 0.36, n: 5, pitch: 0.08, gap: 0.12 }),
  'mon.kosti.hurt': def(0.6, (s) => { wood(s, 0, 620 * s.rand(0.9, 1.1), 1, 0.7); for (let i = 0; i < 7; i++) wood(s, 0.03 + s.r() * 0.25, s.rand(800, 2000), 0.5 * s.r(), 0.4); s.thump(0, { f0: 180, f1: 80, d: 0.04, amp: 0.7 }); }, { gain: 0.4, n: 4, pitch: 0.06, gap: 0.1 }),
  'mon.kosti.pile': def(1.6, (s) => { for (let i = 0; i < 26; i++) { const x = s.r() ** 1.5; wood(s, x * 1.1, s.rand(500, 1700), 0.9 * (1.1 - x), 0.6); } s.modes(0.5, [[1100, 0.6, 0.12], [1700, 0.4, 0.08]], 0.7); }, { gain: 0.44, n: 2 }),
  'mon.kosti.rise': def(1.6, (s) => { for (let i = 0; i < 26; i++) { const x = (i / 26) ** 0.6; wood(s, x * 1.25, 480 + 900 * x + s.rand(-120, 120), 0.2 + 0.8 * x, 0.5); } s.swell(0, 1.3, { f: 300, peakF: 900, q: 2, amp: 0.5, peak: 0.95 }); wood(s, 1.3, 420, 1.1); }, { gain: 0.42, n: 2, send: 0.35 }), // the same heap, backwards
  // The mines. Small ones first, then the guardians: each guardian has one voice, played at different heights.
  'mon.netopyr': def(0.4, (s) => { for (let i = 0; i < 4; i++) s.swell(i * 0.055, 0.05, { f: s.rand(3800, 4600), peakF: s.rand(5200, 6800), q: 9, amp: 1.6, peak: 0.3 }); for (let i = 0; i < 3; i++) s.noise(i * 0.09, { a: 0.012, d: 0.03, type: 'lp', f: 700, amp: 0.7 }); }, { gain: 0.5, n: 4, pitch: 0.08, gap: 0.12 }),
  'mon.mimik': def(0.6, (s) => { iron(s, 0, 0.5, 380); wood(s, 0.015, 165, 1, 1.4); for (let i = 0; i < 6; i++) s.modes(0.02 + i * 0.012, [[s.rand(1500, 2600), 0.4, 0.01]], 0.5); s.voice(0.06, 0.24, { f0: 118, f1: 82, from: 'a', to: 'uh', breath: 0.6, rough: 0.3, a: 0.02, rel: 0.1, size: 0.9 }); s.drive(1.6); }, { gain: 0.42, n: 3, pitch: 0.05, gap: 0.12 }),
  'mon.havir': def(1.1, (s) => { s.voice(0, 0.75, { f0: 96, f1: 72, from: 'o', to: 'u', breath: 0.85, rough: 0.3, a: 0.09, rel: 0.25, size: 0.92 }); for (let i = 0; i < 10; i++) s.modes(s.r() * 0.7, [[s.rand(500, 1300), 0.35, 0.012]], 0.5 * s.r()); }, { gain: 0.38, n: 3, pitch: 0.05, send: 0.35, gap: 0.2 }),
  'mon.pavouk': def(0.7, (s) => { for (let i = 0, t = 0; i < 16; i++, t += s.rand(0.018, 0.045)) s.modes(t, [[s.rand(1100, 2300), 0.5, 0.008], [s.rand(2600, 3800), 0.25, 0.005]], 0.6 * s.rand(0.4, 1)); s.noise(0.05, { a: 0.05, d: 0.2, type: 'hp', f: 3000, amp: 0.35 }); }, { gain: 0.34, n: 4, pitch: 0.06, gap: 0.12 }),
  'mon.golem': def(1.3, (s) => { s.swell(0, 0.9, { f: 90, peakF: 240, q: 1.6, amp: 1.6, peak: 0.5 }); for (let i = 0; i < 16; i++) s.modes(s.r() * 0.9, [[s.rand(240, 700), 0.5, 0.02]], 0.7 * s.r()); s.thump(0.05, { f0: 75, f1: 38, d: 0.3, a: 0.03, amp: 1.2 }); s.drive(1.7); }, { gain: 0.85, n: 2, send: 0.35, gap: 0.25 }),
  'mon.ork': def(1, (s) => { s.voice(0, 0.6, { f0: 112, f1: 84, from: 'uh', to: 'a', breath: 0.55, rough: 0.28, a: 0.04, rel: 0.2, size: 0.84 }); s.voice(0.02, 0.55, { f0: 56, f1: 43, from: 'uh', to: 'o', breath: 0.4, rough: 0.3, a: 0.05, rel: 0.2, size: 0.84, amp: 0.7 }); s.drive(2); }, { gain: 0.46, n: 3, pitch: 0.06, gap: 0.2 }),
  'mon.bedlak': def(0.6, (s) => { s.noise(0, { a: 0.012, d: 0.12, type: 'lp', f: 1300, f2: 420, sweep: 0.1, amp: 1.1 }); s.thump(0, { f0: 260, f1: 420, sweep: 0.05, d: 0.06, a: 0.006, amp: 0.8 }); s.voice(0.05, 0.14, { f0: 430, f1: 540, from: 'u', to: 'o', breath: 0.6, a: 0.02, rel: 0.05, size: 1.5, amp: 0.4 }); }, { gain: 0.32, n: 4, pitch: 0.08, gap: 0.12 }),
  'mon.krtek': def(1.4, (s) => { s.voice(0, 0.9, { f0: 150, f1: 78, from: 'e', to: 'o', breath: 0.6, rough: 0.34, a: 0.05, rel: 0.3, size: 0.8 }); for (let i = 0; i < 14; i++) s.noise(i * 0.045, { d: 0.016, type: 'lp', f: 900, amp: 0.7 * s.r() }); s.thump(0, { f0: 95, f1: 40, d: 0.25, amp: 1.1 }); s.drive(1.9); }, { gain: 0.8, n: 2, send: 0.35, gap: 0.25 }),
  'mon.baba': def(1.4, (s) => { for (let i = 0; i < 6; i++) s.voice(i * 0.135, 0.11, { f0: 250 - i * 14 + s.rand(-12, 12), f1: 205 - i * 14, from: 'e', to: 'a', breath: 0.55, rough: 0.2, a: 0.012, rel: 0.05, size: 1.1, amp: 1 - i * 0.1 }); s.noise(0, { a: 0.1, d: 0.5, type: 'lp', f: 900, amp: 0.3 }); }, { gain: 0.6, n: 3, pitch: 0.05, send: 0.45, gap: 0.25 }),
  'mon.obr': def(1.9, (s) => { s.voice(0, 1.2, { f0: 64, f1: 46, from: 'o', to: 'u', breath: 0.8, rough: 0.22, a: 0.16, rel: 0.4, size: 0.78 }); for (let i = 0; i < 12; i++) s.modes(0.1 + s.r() * 1.2, [[s.rand(1500, 4200), 0.3, 0.03]], 0.5 * s.r(), 0.0006); s.thump(0.04, { f0: 70, f1: 36, d: 0.3, a: 0.02, amp: 1 }); s.drive(1.6); }, { gain: 1.0, n: 2, send: 0.45, gap: 0.3 }),
  'mon.kralovna': def(1.7, (s) => { s.voice(0, 1, { f0: 220, f1: 174.6, from: 'u', to: 'a', breath: 0.45, a: 0.14, rel: 0.4, size: 0.95 }); s.voice(0.02, 1, { f0: 311, f1: 247, from: 'u', to: 'a', breath: 0.5, a: 0.18, rel: 0.4, size: 0.95, amp: 0.5 }); for (let i = 0; i < 9; i++) { const f = s.rand(160, 420); s.thump(s.r(), { f0: f, f1: f * 1.7, sweep: 0.04, d: 0.05, a: 0.004, amp: 0.4 }); } }, { gain: 0.6, n: 2, send: 0.5, gap: 0.3 }),
  'mon.zvonik': def(2.6, (s) => { iron(s, 0, 0.6, 208, 1.6); s.modes(0, [[146.8, 1, 0.7], [207.7, 0.8, 0.55], [349, 0.4, 0.3], [466, 0.3, 0.2]], 0.9, 0.002); s.thump(0, { f0: 110, f1: 45, d: 0.14, amp: 0.8 }); for (let i = 0; i < 10; i++) s.modes(0.02 + i * 0.03, [[s.rand(700, 900), 0.25, 0.01]], 0.4); s.drive(1.6); }, { gain: 0.44, n: 1, pitch: 0.01, send: 0.5, gap: 0.3 }), // the crack buzzes
  'mon.san': def(2, (s) => { for (const [k, z] of [[1, 0.76], [1.49, 0.8]]) s.voice(0, 1.35, { f0: 84 * k, f1: 52 * k, from: 'a', to: 'uh', breath: 0.9, rough: 0.34, a: 0.1, rel: 0.5, size: z }); s.swell(0, 1.4, { f: 300, peakF: 1200, q: 0.7, amp: 0.7, peak: 0.3 }); s.thump(0.05, { f0: 80, f1: 34, d: 0.4, a: 0.03, amp: 1 }); s.drive(2.3); }, { gain: 1.1, n: 2, send: 0.45, gap: 0.35, duck: [0.35, 0.5] }),
  'mon.san.dech': def(1.7, (s) => { s.swell(0, 1.5, { f: 260, peakF: 1100, q: 0.6, amp: 1.5, peak: 0.35 }); for (let i = 0; i < 26; i++) s.noise(0.1 + s.r() * 1.2, { d: 0.008, f: s.rand(1200, 4200), amp: 0.5 * s.r() }); s.drive(1.5); }, { gain: 0.46, n: 1, send: 0.35 }),
  // The cult of the Unrung: bells struck with a hand laid on them. Everything stops too early, until a Voice falls and its bell rings out.
  'mon.nedoznely': def(0.9, (s) => { s.modes(0, [[293.7, 1, 0.05], [415.3, 0.7, 0.04], [698, 0.4, 0.025]], 1, 0.001); s.thump(0, { f0: 130, f1: 60, d: 0.07, amp: 0.8 }); s.voice(0.07, 0.4, { f0: 147, f1: 139, from: 'uh', to: 'u', breath: 0.9, rough: 0.12, a: 0.05, rel: 0.12, amp: 0.7 }); }, { gain: 0.4, n: 3, pitch: 0.04, send: 0.3, gap: 0.15 }),
  'mon.septac': def(1, (s) => { for (let i = 0, t = 0; i < 6; i++, t += s.rand(0.08, 0.15)) s.noise(t, { a: 0.02, d: 0.05, f: [2600, 4300, 1700, 5200, 2100, 3600][i] * s.rand(0.9, 1.1), q: 1.3, amp: s.rand(0.6, 1) }); s.swell(0, 0.9, { f: 900, peakF: 1500, q: 2, amp: 0.4, peak: 0.6 }); }, { gain: 0.36, n: 4, pitch: 0.05, send: 0.45, gap: 0.15 }),
  'mon.kult': def(1.5, (s) => { for (const [f, a] of [[146.8, 1], [207.7, 0.7], [220, 0.5]]) s.voice(0, 0.85, { f0: f, f1: f * 0.97, from: 'o', to: 'u', breath: 0.5, rough: 0.08, a: 0.06, rel: 0.05, size: 0.92, amp: a }); s.modes(0.88, [[293.7, 0.8, 0.05], [415.3, 0.6, 0.035]], 0.8, 0.001); s.drive(1.4); }, { gain: 0.5, n: 2, pitch: 0.02, send: 0.45, gap: 0.3 }), // the choir is cut off by a hand on the bell
  'kult.kniha': def(2.4, (s) => { let t = 0; for (let i = 0; t < 2.2; i++) { wood(s, t, s.rand(900, 1250), 0.5, 0.4); t += 0.2 * 0.93 ** i + 0.03; } s.swell(0.2, 2.1, { f: 160, peakF: 520, q: 1, amp: 0.7, peak: 0.92 }); }, { gain: 0.65, n: 1, pitch: 0, send: 0.3 }),
  'kult.zapsano': def(0.35, (s) => { wood(s, 0, s.rand(950, 1200), 0.7, 0.5); wood(s, 0.05, s.rand(1200, 1500), 0.45, 0.4); s.thump(0, { f0: 120, f1: 70, d: 0.05, amp: 0.6 }); s.noise(0.02, { d: 0.05, f: 3400, amp: 0.25 }); }, { gain: 0.62, n: 4, gap: 0.05 }),
  'kult.splatka': def(1.5, (s) => { s.thump(0, { f0: 130, f1: 36, sweep: 0.05, d: 0.28, amp: 1.6 }); for (let i = 0; i < 14; i++) coin(s, 0.03 + s.r() ** 1.4 * 0.7, s.rand(0.25, 0.7)); s.noise(0, { d: 0.08, type: 'lp', f: 1500, amp: 1 }); s.drive(1.4); }, { gain: 0.5, n: 2, send: 0.35, duck: [0.35, 0.3] }),
  'kult.prazdno': def(1.2, (s) => { for (let i = 0, t = 0; i < 12; i++) { wood(s, t, s.rand(800, 1400), 0.55 * 0.9 ** i, 0.5); t += 0.04 + i * 0.012; } s.voice(0.1, 0.5, { f0: 190, f1: 110, from: 'a', to: 'o', breath: 0.6, a: 0.03, rel: 0.2, amp: 0.7 }); }, { gain: 0.42, n: 1, send: 0.3 }),
  'kult.svice': def(1.1, (s) => { for (let i = 0; i < 3; i++) { s.swell(i * 0.16, 0.3, { f: 600, peakF: 1700, q: 0.8, amp: 0.7, peak: 0.25 }); s.modes(i * 0.16, [[[587.3, 698.5, 880][i], 0.35, 0.18]], 0.6, 0.01); } }, { gain: 0.3, n: 1, send: 0.45 }),
  'kult.vosk': def(0.4, (s) => { s.thump(0, { f0: 170, f1: 95, d: 0.06, amp: 1 }); s.noise(0, { a: 0.004, d: 0.05, type: 'lp', f: 700, amp: 0.7 }); }, { gain: 0.36, n: 3, gap: 0.05 }),
  'kult.zhasnuti': def(1.2, (s) => { s.noise(0, { a: 0.01, d: 0.12, type: 'lp', f: 1300, f2: 300, sweep: 0.1, amp: 1.2 }); s.swell(0.05, 0.9, { f: 3600, peakF: 1500, q: 0.8, amp: 0.4, peak: 0.1 }); s.thump(0, { f0: 100, f1: 42, d: 0.2, amp: 0.9 }); }, { gain: 0.42, n: 2, send: 0.4, gap: 0.12 }),
  'kult.pecet': def(1, (s) => { s.voice(0, 0.2, { f0: 220, f1: 226, from: 'a', to: 'a', breath: 0.4, a: 0.02, rel: 0.012 }); s.thump(0.2, { f0: 110, f1: 45, d: 0.16, amp: 1.5 }); s.noise(0.2, { d: 0.04, type: 'lp', f: 600, amp: 0.9 }); }, { gain: 0.5, n: 1, send: 0.15, duck: [0.6, 0.9] }), // a hand over the mouth
  'kult.pecet.ne': def(0.3, (s) => { s.thump(0, { f0: 120, f1: 75, d: 0.05, amp: 1 }); s.noise(0, { a: 0.01, d: 0.05, type: 'lp', f: 420, amp: 0.8 }); }, { gain: 0.36, n: 2, gap: 0.15 }),
  'kult.pecet.konec': def(0.9, (s) => { s.swell(0, 0.3, { f: 500, peakF: 2100, q: 0.9, amp: 0.8, peak: 0.7 }); s.modes(0.2, [[587.3, 0.6, 0.2], [880, 0.4, 0.15]], 0.7, 0.006); }, { gain: 0.26, n: 1, send: 0.4 }),
  'kult.pretoceni': def(1.7, (s) => { s.modes(0, [[293.7, 1, 0.5], [415.3, 0.7, 0.4], [698, 0.4, 0.25], [1174.7, 0.25, 0.15]], 1, 0.001); s.noise(0, { d: 0.5, type: 'hp', f: 2600, amp: 0.3 }); s.thump(0, { f0: 150, f1: 50, d: 0.15, amp: 0.8 }); s.b.reverse(); }, { gain: 0.42, n: 1, pitch: 0, send: 0.4, duck: [0.5, 1.2] }), // yesterday comes back, the ringing before the blow
  'kult.hlas': def(5, (s) => { bell(s, 0.1, 1, { note: 'D4', len: 1.4 }); s.swell(0, 1.4, { f: 400, peakF: 1300, q: 0.7, amp: 0.3, peak: 0.3 }); }, { gain: 0.5, n: 1, pitch: 0, send: 0.7, duck: [0.6, 2] }),
  'mon.jantar.warn': def(1.3, (s) => { for (let i = 0; i < 16; i++) { const x = i / 16; s.thump(x ** 0.75 * 1.05, { f0: 90 + 190 * x, f1: 130 + 330 * x, sweep: 0.04, d: 0.035, a: 0.006, amp: 0.4 + 0.6 * x }); } s.swell(0, 1.15, { f: 160, peakF: 620, q: 2.5, amp: 1, peak: 0.96 }); }, { gain: 0.44, n: 1, pitch: 0, fixed: true }),
  'mon.jantar.burst': def(1.6, (s) => { s.thump(0, { f0: 130, f1: 34, sweep: 0.05, d: 0.32, amp: 1.8 }); s.noise(0, { d: 0.14, type: 'lp', f: 2200, f2: 260, sweep: 0.1, amp: 1.5 }); for (let i = 0; i < 24; i++) { const f = s.rand(200, 700); s.thump(0.1 + s.r() ** 1.5 * 1, { f0: f, f1: f * 1.7, sweep: 0.03, d: 0.03, a: 0.003, amp: 0.5 * s.r() }); } s.drive(1.5); }, { gain: 0.6, n: 2, send: 0.3, duck: [0.4, 0.2] }),
  // What an ore does in a forged piece. Laid over a hit, so each stays out of its way: short, and higher or longer than the blow.
  'ruda.zazeh': def(0.9, (s) => { s.swell(0, 0.4, { f: 380, peakF: 1500, q: 0.7, amp: 1.3, peak: 0.22 }); s.noise(0, { d: 0.05, f: 2600, amp: 0.5 }); for (let i = 0; i < 12; i++) s.noise(0.08 + s.r() * 0.6, { d: 0.006, f: s.rand(1500, 4200), amp: 0.45 * s.r() }); s.thump(0.02, { f0: 150, f1: 60, d: 0.1, a: 0.01, amp: 0.7 }); }, { gain: 0.36, n: 3, gap: 0.12 }),
  'ruda.horeni': def(0.5, (s) => { for (let i = 0; i < 6; i++) s.noise(s.r() * 0.36, { a: 0.0004, d: s.rand(0.002, 0.008), f: s.rand(1300, 3800), amp: s.rand(0.3, 0.9) }); s.swell(0, 0.4, { f: 500, peakF: 800, q: 0.6, amp: 0.25 }); }, { gain: 0.11, n: 4, gap: 0.2 }),
  'ruda.zmrazeni': def(1, (s) => { for (let i = 0, t = 0; i < 12; i++, t += s.rand(0.008, 0.045)) s.modes(t, [[s.rand(2400, 5600), 0.5, 0.02], [s.rand(1200, 2200), 0.3, 0.012]], 0.8 * 0.93 ** i, 0.0004); s.modes(0.05, [[1760, 0.5, 0.2], [2637, 0.35, 0.14], [3322, 0.25, 0.1]], 0.6, 0.02); s.noise(0, { d: 0.03, type: 'hp', f: 3600, amp: 0.6 }); }, { gain: 0.3, n: 3, pitch: 0.05, send: 0.32, gap: 0.12 }),
  'ruda.blesk': def(1.1, (s) => { s.noise(0, { a: 0.0003, d: 0.03, type: 'hp', f: 1800, amp: 1.5 }); for (let i = 0; i < 18; i++) s.noise(s.r() ** 1.6 * 0.3, { a: 0.0003, d: s.rand(0.002, 0.012), type: 'hp', f: s.rand(1400, 5200), amp: s.rand(0.3, 1.1) }); s.thump(0, { f0: 240, f1: 45, sweep: 0.03, d: 0.16, amp: 1.2 }); s.noise(0.05, { a: 0.03, d: 0.3, type: 'lp', f: 420, amp: 0.7 }); s.drive(1.7); }, { gain: 0.42, n: 3, pitch: 0.06, send: 0.3, gap: 0.08 }),
  'ruda.jiskra': def(0.4, (s) => { for (let i = 0; i < 9; i++) s.noise(s.r() ** 1.6 * 0.15, { a: 0.0003, d: s.rand(0.001, 0.006), type: 'hp', f: s.rand(2400, 6000), amp: s.rand(0.3, 1) }); }, { gain: 0.26, n: 4, pitch: 0.08, gap: 0.08 }),
  'ruda.ozvena': def(2, (s) => { for (const [t, k] of [[0, 1], [0.13, 0.55], [0.26, 0.3]]) ring(s, t, 587.3, 0.7 * k, 0.55); }, { gain: 0.26, n: 1, pitch: 0, send: 0.6 }),
  'ruda.uskok': def(0.4, (s) => { s.swell(0, 0.2, { f: 1200, peakF: 5200, q: 1.8, amp: 1.2, peak: 0.6 }); s.swell(0.03, 0.2, { f: 700, peakF: 2600, q: 1.2, amp: 0.7, peak: 0.6 }); }, { gain: 0.34, n: 3, pitch: 0.06 }),
  'ruda.vybuch': def(1.5, (s) => { s.thump(0, { f0: 150, f1: 32, sweep: 0.05, d: 0.3, amp: 1.9 }); s.noise(0, { d: 0.16, type: 'lp', f: 1900, f2: 220, sweep: 0.1, amp: 1.5 }); for (let i = 0; i < 16; i++) { const t = 0.12 + s.r() ** 1.4 * 0.9; s.modes(t, [[s.rand(500, 1500), 0.4, 0.014]], 0.6 * s.r()); s.noise(t, { d: 0.012, f: s.rand(600, 1700), amp: 0.4 * s.r() }); } s.drive(1.6); }, { gain: 0.55, n: 3, send: 0.3, gap: 0.15, duck: [0.35, 0.2] }),
  'ruda.krev': def(0.9, (s) => { s.swell(0, 0.5, { f: 700, peakF: 1500, q: 1.1, amp: 0.8, peak: 0.75 }); s.thump(0.42, { f0: 95, f1: 52, d: 0.1, a: 0.006, amp: 0.9 }); s.thump(0.58, { f0: 85, f1: 48, d: 0.09, a: 0.006, amp: 0.6 }); }, { gain: 0.24, n: 2, gap: 0.3 }),
  'ruda.hora': def(1.3, (s) => { s.thump(0, { f0: 105, f1: 42, d: 0.24, amp: 1.5 }); s.modes(0, [[146.8, 0.9, 0.3], [220, 0.5, 0.2], [415.3, 0.3, 0.1]], 0.9, 0.002); s.noise(0, { d: 0.03, f: 900, amp: 0.7 }); for (let i = 0; i < 6; i++) s.modes(0.1 + s.r() * 0.5, [[s.rand(700, 1500), 0.3, 0.012]], 0.4 * s.r()); }, { gain: 0.4, n: 2, send: 0.35, gap: 0.2 }),
  'ruda.stit': def(1.8, (s) => { s.swell(0, 0.7, { f: 180, peakF: 900, q: 0.8, amp: 1.2, peak: 0.45 }); s.modes(0.3, [[293.7, 0.8, 0.5], [440, 0.6, 0.4], [587.3, 0.4, 0.3]], 0.7, 0.03); s.thump(0.3, { f0: 90, f1: 45, d: 0.25, a: 0.01, amp: 1 }); }, { gain: 0.3, n: 1, send: 0.45, gap: 0.5 }),
  'sber.zar': def(1, (s) => { s.noise(0, { a: 0.002, d: 0.38, type: 'hp', f: 2600, f2: 4600, sweep: 0.2, amp: 0.9 }); s.modes(0, [[980, 0.5, 0.05], [1720, 0.3, 0.03]], 0.6); s.thump(0, { f0: 160, f1: 70, d: 0.06, amp: 0.6 }); }, { gain: 0.3, n: 2, gap: 0.15 }),
  'sber.blesk': def(0.8, (s) => { s.noise(0, { a: 0.0003, d: 0.02, type: 'hp', f: 2000, amp: 1.3 }); for (let i = 0; i < 14; i++) s.noise(s.r() ** 1.5 * 0.35, { a: 0.0003, d: 0.004, type: 'hp', f: s.rand(1800, 5600), amp: s.rand(0.3, 0.9) }); s.modes(0, [[587.3, 0.5, 0.12]], 0.6); s.thump(0, { f0: 210, f1: 60, d: 0.08, amp: 0.9 }); }, { gain: 0.36, n: 2, gap: 0.15 }),
  'sber.krehka': def(1, (s) => { for (let i = 0; i < 16; i++) { const t = s.r() ** 1.7 * 0.45; s.modes(t, [[s.rand(2100, 5200), 0.6, 0.03], [s.rand(1300, 2100), 0.3, 0.02]], s.rand(0.3, 0.9), 0.0004); } s.noise(0, { d: 0.05, type: 'hp', f: 3000, amp: 0.9 }); }, { gain: 0.3, n: 3, gap: 0.12, send: 0.3 }),
  // The mines with floors.
  'dul.vytah': def(2.6, (s) => { chain(s, 0.05, 26, 0.09, 0.3, 1900); for (let i = 0; i < 9; i++) wood(s, 0.1 + i * 0.26, s.rand(120, 170), 0.35, 1.2); s.swell(0, 2.4, { f: 120, peakF: 260, q: 0.8, amp: 0.8, peak: 0.6 }); }, { gain: 0.42, n: 1, send: 0.4 }),
  'dul.vytah.stop': def(1.3, (s) => { wood(s, 0, 95, 1.1, 2.2); s.thump(0, { f0: 110, f1: 40, d: 0.2, amp: 1.4 }); chain(s, 0.04, 10, 0.05, 0.35, 2000); iron(s, 0.02, 0.4, 180); }, { gain: 0.55, n: 1, send: 0.45 }),
  'dul.zebrik': def(0.35, (s) => { wood(s, 0, s.rand(230, 300), 0.7, 0.9); s.noise(0.02, { d: 0.02, f: 900, amp: 0.25 }); }, { gain: 0.24, n: 4, pitch: 0.06, gap: 0.12 }),
  'dul.brana': def(1.9, (s) => { chain(s, 0, 16, 0.06, 0.3, 1700); s.swell(0, 1.1, { f: 200, peakF: 620, q: 1.5, amp: 0.9, peak: 0.7 }); iron(s, 1.1, 0.9, 130); s.thump(1.1, { f0: 120, f1: 42, d: 0.2, amp: 1.3 }); }, { gain: 0.5, n: 1, send: 0.45 }),
  'dul.patro': def(3.6, (s) => { [[0, 146.8], [0.42, 220], [0.84, 207.7]].forEach(([t, f]) => s.modes(t, [[f, 1, 0.8], [f * 2.01, 0.5, 0.5], [f * 3.02, 0.25, 0.25]], 0.8, 0.006)); s.swell(0, 2.4, { f: 90, peakF: 210, q: 0.8, amp: 0.7, peak: 0.4 }); }, { gain: 0.34, n: 1, pitch: 0, send: 0.75, fixed: true }),
  'dul.truhla': def(1.5, (s) => { iron(s, 0, 0.5, 420); s.swell(0.12, 0.5, { f: 420, peakF: 900, q: 5, amp: 0.7, peak: 0.6 }); wood(s, 0.62, 170, 0.8, 1.6); for (let i = 0; i < 5; i++) coin(s, 0.72 + i * 0.07, s.rand(0.3, 0.6)); }, { gain: 0.42, n: 2, send: 0.35 }),
  'dul.zila': def(2.6, (s) => { [587.3, 880, 1174.7, 1661].forEach((f, i) => s.modes(i * 0.09, [[f, 0.8, 0.5], [f * 2.02, 0.35, 0.3]], 0.7, 0.01)); }, { gain: 0.24, n: 1, pitch: 0, send: 0.7 }),
  'blade.reap': def(0.7, (s) => { ring(s, 0, 1175, 0.6, 0.09); s.noise(0, { d: 0.02, f: 2600, amp: 0.7 }); s.swell(0.04, 0.34, { f: 2700, peakF: 700, q: 1.4, amp: 1.1, peak: 0.35 }); s.thump(0.03, { f0: 190, f1: 80, d: 0.06, amp: 0.7 }); }, { gain: 0.44, n: 2, pitch: 0.04 }),
  'blade.swing.kosa': def(0.7, (s) => { s.swell(0, 0.46, { f: 500, peakF: 2100, q: 2.2, amp: 1.1, peak: 0.62, sharp: 3 }); s.swell(0.05, 0.42, { f: 1300, peakF: 4600, q: 1.6, amp: 0.45, peak: 0.6 }); s.modes(0.26, [[1480, 0.15, 0.1], [2231, 0.08, 0.07]], 0.6); }, { gain: 0.4, n: 4, pitch: 0.05 }),

  // --- the smeltery ---
  'hut.mech': def(1.3, (s) => { s.swell(0, 0.95, { f: 240, peakF: 900, q: 0.7, amp: 1.3, peak: 0.35 }); s.noise(0.08, { a: 0.2, hold: 0.25, d: 0.25, type: 'lp', f: 220, amp: 1.2 }); for (let i = 0; i < 7; i++) s.modes(i * 0.03, [[210 + i * 9, 0.4, 0.02]], 0.4); for (let i = 0; i < 14; i++) s.noise(0.3 + s.r() * 0.7, { a: 0.0003, d: 0.004, type: 'hp', f: s.rand(1200, 4500), amp: 0.6 * s.r() }); }, { gain: 0.46, n: 3, pitch: 0.05 }),
  'hut.vsadit': def(0.9, (s) => { s.modes(0, [[540, 0.9, 0.05], [870, 0.6, 0.035], [1490, 0.35, 0.02]], 1); s.thump(0, { f0: 170, f1: 80, d: 0.05, amp: 0.9 }); s.modes(0.13, [[620, 0.5, 0.04], [1010, 0.3, 0.025]], 0.6); s.noise(0.1, { a: 0.03, d: 0.18, type: 'hp', f: 2600, amp: 0.35 }); }, { gain: 0.42, n: 4, pitch: 0.06 }),
  'hut.lit': def(0.6, (s) => { s.noise(0, { a: 0.08, hold: 0.25, d: 0.1, type: 'lp', f: 520, amp: 1 }); for (let i = 0; i < 9; i++) { const f = s.rand(180, 420); s.thump(0.03 + s.r() * 0.42, { f0: f, f1: f * 1.5, sweep: 0.03, d: 0.03, a: 0.005, amp: 0.5 * s.r() + 0.1 }); } s.noise(0, { a: 0.1, hold: 0.2, d: 0.12, type: 'hp', f: 3600, amp: 0.12 }); }, { gain: 0.3, n: 5, pitch: 0.05, gap: 0.05 }),
  'hut.hotovo': def(1.6, (s) => { wood(s, 0, 260, 0.7); s.modes(0.12, [[392, 0.9, 0.22], [1046, 0.6, 0.16], [2010, 0.4, 0.09], [3300, 0.2, 0.04]], 1); s.thump(0.12, { f0: 150, f1: 62, d: 0.09, amp: 1.2 }); s.modes(0.34, [[392, 0.4, 0.1], [1046, 0.3, 0.07]], 0.5); }, { gain: 0.44, n: 2, pitch: 0.02, send: 0.3 }),
  'hut.rozlito': def(1.8, (s) => { s.noise(0, { a: 0.02, hold: 0.3, d: 0.4, type: 'hp', f: 2400, amp: 0.9 }); s.noise(0, { a: 0.01, d: 0.2, type: 'lp', f: 700, amp: 0.8 }); for (let i = 0; i < 26; i++) s.noise(s.r() * 1.3, { a: 0.0003, d: 0.006, f: s.rand(1500, 5500), amp: 0.7 * s.r() }); }, { gain: 0.4, n: 2 }),
  'world.drink': def(1.5, (s) => { water(s, 0, 0.6, 0.8); for (let i = 0; i < 3; i++) { const t = 0.42 + i * 0.27; s.thump(t, { f0: 190, f1: 330, sweep: 0.03, d: 0.04, a: 0.008, amp: 0.9 }); s.noise(t, { a: 0.01, d: 0.03, type: 'lp', f: 800, amp: 0.4 }); } s.swell(1.22, 0.24, { f: 900, peakF: 1700, q: 0.8, amp: 0.35, peak: 0.2 }); }, { gain: 0.4, n: 2, pitch: 0.03 }),
  'world.spring': def(3.2, (s) => { for (let i = 0; i < 12; i++) s.modes(i * 0.045, [[330 + i * 14, 0.5, 0.05], [870 + i * 25, 0.3, 0.03]], 0.6); iron(s, 0.58, 0.6, 260, 1.2); s.noise(0.7, { a: 0.5, hold: 0.9, d: 0.5, f: 700, f2: 1300, sweep: 0.8, q: 0.5, amp: 1 }); for (let i = 0; i < 12; i++) water(s, 0.9 + s.r() * 1.4, 0.35, 1); }, { gain: 0.44, n: 1, send: 0.35 }),
  'amb.kelimek': def(0.9, (s) => { for (let i = 0; i < 6; i++) { s.noise(i * 0.09 + s.r() * 0.02, { a: 0.01, d: 0.03, f: 1300, q: 1, amp: 0.6 }); if (i % 2) wood(s, i * 0.09, s.rand(600, 820), 0.5, 0.6); } }, { bus: 'amb', send: 0.4, gain: 0.11, n: 4, pitch: 0.06 }),
  'amb.septani': def(1.4, (s) => { for (let i = 0, t = 0; i < 6; i++, t += s.rand(0.1, 0.22)) s.swell(t, s.rand(0.07, 0.16), { f: s.rand(1500, 2400), peakF: s.rand(2400, 4200), q: 1.6, amp: s.rand(0.4, 1), peak: 0.3 }); }, { bus: 'amb', send: 0.5, gain: 0.07, n: 5, pitch: 0.08 }),
  'amb.anvil.near': def(1.6, (s) => { s.modes(0, [[1840, 0.8, 0.2], [2710, 0.5, 0.14], [4420, 0.3, 0.06], [610, 0.5, 0.05]], 0.8); s.thump(0, { f0: 190, f1: 90, d: 0.05, amp: 0.6 }); s.noise(0, { d: 0.006, type: 'hp', f: 3000, amp: 0.3 }); }, { bus: 'amb', send: 0.25, gain: 0.16, n: 4, pitch: 0.025, gap: 0.3 }),
  'amb.goose': def(1, (s) => { const k = 1 + Math.floor(s.r() * 3); for (let i = 0; i < k; i++) s.voice(i * 0.2 + s.r() * 0.03, 0.13, { f0: s.rand(430, 520), f1: s.rand(330, 390), from: 'e', to: 'a', breath: 0.35, rough: 0.22, size: 1.5, a: 0.012, rel: 0.05 }); s.filter('hp', 500); }, { bus: 'amb', send: 0.25, gain: 0.15, n: 5, pitch: 0.09, gap: 0.12 }),
  'world.chime': def(2.4, (s) => { [2349, 2794, 3322, 3520, 2093].forEach((f, i) => s.modes(i * 0.07 + s.r() * 0.05, [[f, 1, 0.4], [f * 2.76, 0.4, 0.15], [f * 5.4, 0.15, 0.05]], s.rand(0.3, 0.8))); }, { gain: 0.07, send: 0.5, n: 3, pitch: 0.01, gap: 0.3 }),
  'amb.rope': def(1.2, (s) => { for (let i = 0, t = 0; i < 22; i++, t += s.rand(0.02, 0.05)) s.modes(t, [[270 + 60 * Math.sin(i / 5), 0.5, 0.018], [690 + 90 * Math.sin(i / 5), 0.3, 0.01]], s.rand(0.1, 0.4)); }, { bus: 'amb', send: 0.4, gain: 0.1, n: 4, pitch: 0.1 }),
  'amb.cricket': def(1.2, (s) => { const f = s.rand(4100, 4700); for (let i = 0; i < 12; i++) if (i % 4 !== 3) s.thump(i * 0.055, { f0: f, f1: f, d: 0.011, a: 0.006, amp: 0.7 }); }, { bus: 'amb', send: 0.4, gain: 0.035, n: 4, pitch: 0.05 }),
  'amb.dog': def(1, (s) => { for (const t of [0, 0.32]) s.voice(t, 0.12, { f0: 330, f1: 240, from: 'a', to: 'o', breath: 0.5, rough: 0.14, a: 0.01, rel: 0.05 }); s.filter('lp', 900); }, { bus: 'amb', send: 0.9, gain: 0.07, n: 2, pitch: 0.12 }),
  'amb.quarrel': def(2.2, (s) => { for (let i = 0, t = 0; i < 6; i++, t += s.rand(0.17, 0.4)) { const hi = i % 5 > 2; const f = hi ? 235 : 125; s.voice(t, s.rand(0.12, 0.3), { f0: f * s.rand(0.95, 1.2), f1: f * s.rand(0.8, 1.05), from: ['a', 'e', 'o', 'uh'][Math.floor(s.r() * 4)], to: ['a', 'e', 'i'][Math.floor(s.r() * 3)], breath: 0.2, rough: 0.05, amp: s.rand(0.6, 1), size: hi ? 1.14 : 1 }); } s.filter('lp', 520).filter('lp', 700); }, { bus: 'amb', send: 0.5, gain: 0.13, n: 4, pitch: 0.05 }),
  'amb.crowd': def(1.6, (s) => { for (let i = 0; i < 7; i++) { const f = s.rand(95, 190); s.voice(s.r() * 0.8, s.rand(0.2, 0.6), { f0: f, f1: f * s.rand(0.8, 1.25), from: ['uh', 'o', 'a', 'e'][Math.floor(s.r() * 4)], to: ['uh', 'o', 'a'][Math.floor(s.r() * 3)], breath: 0.3, rough: 0.05, amp: s.rand(0.3, 1), size: s.rand(0.9, 1.1) }); } s.filter('lp', 1500); }, { bus: 'amb', send: 0.6, gain: 0.14, n: 5, pitch: 0.08 }),
};

for (const surface of SURFACES) {
  const wet = surface === 'puddle' || surface === 'straw';
  SFX[`step.${surface}`] = def(wet ? 0.45 : 0.28, (s) => { STEP[surface](s, 0, s.rand(0.8, 1)); STEP[surface](s, 0.045 + s.r() * 0.012, 0.32); }, { gain: 0.3, n: 6, pitch: 0.07, gap: 0.08, send: 0.14 });
  SFX[`land.${surface}`] = def(wet ? 0.9 : 0.55, (s) => {
    STEP[surface](s, 0, 1.2); STEP[surface](s, 0.022, 1);
    if (surface === 'puddle') water(s, 0.01, 0.9, 2);
    s.thump(0, { f0: 125, f1: 50, sweep: 0.025, d: 0.08, amp: 1 }); s.noise(0.02, { a: 0.01, d: 0.05, f: 1500, q: 0.4, amp: 0.14 });
  }, { gain: 0.5, n: 3, gap: 0.08, send: 0.18 });
}

/** Renders one variant as [mono] or [left, right]. */
export function renderSfx(name, variant) {
  const d = SFX[name];
  if (d.stereo) return d.stereo();
  const s = new Sketch(d.seconds, seedOf(name, variant));
  d.draw(s);
  return [s.done()];
}
export { normalize, SR };
