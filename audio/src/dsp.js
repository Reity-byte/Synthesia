// Offline synthesis primitives. Everything here is pure JavaScript: it fills
// Float32Arrays and needs no AudioContext, so sounds can be rendered in Node too.

export const SR = 44100;
const TAU = Math.PI * 2;

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note name: ${name}`);
  return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}

/** State-variable filter whose cutoff can move while it runs. */
export class Svf {
  constructor() { this.s1 = 0; this.s2 = 0; }
  set(f, q) {
    const g = Math.tan((Math.PI * Math.min(Math.max(f, 10), SR * 0.45)) / SR);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }
  run(x, type) {
    const v3 = x - this.s2;
    const v1 = this.a1 * this.s1 + this.a2 * v3;
    const v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    if (type === 'lp') return v2;
    if (type === 'bp') return v1 * this.k;
    return x - this.k * v1 - v2;
  }
}

export const VOWEL = {
  a: [730, 1150, 2500], e: [530, 1800, 2500], i: [330, 2150, 2850],
  o: [520, 880, 2450], u: [350, 800, 2250], uh: [600, 1080, 2400],
};

/** A mono canvas for one sound. Layers are added at a time offset in seconds. */
export class Sketch {
  constructor(seconds, seed = 1) {
    this.b = new Float32Array(Math.ceil(seconds * SR));
    this.r = rng(seed);
  }

  rand(a, b) { return a + this.r() * (b - a); }

  /** Filtered noise burst. `a` attack seconds, `d` decay time constant, `f`→`f2` cutoff sweep over `sweep`. */
  noise(t0, { a = 0.001, d = 0.05, hold = 0, type = 'bp', f = 1000, f2 = f, sweep = 0.05, q = 0.7, amp = 1 }) {
    const { b, r } = this;
    const start = Math.round(t0 * SR);
    const n = Math.min(b.length - start, Math.ceil((a + hold + d * 7) * SR));
    const flt = new Svf();
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if ((i & 15) === 0) flt.set(f2 + (f - f2) * Math.exp(-t / sweep), q);
      const e = t < a ? t / a : t < a + hold ? 1 : Math.exp(-(t - a - hold) / d);
      b[start + i] += flt.run(r() * 2 - 1, type) * e * amp;
    }
    return this;
  }

  /** Noise swell with a bell-shaped envelope; used for swings, breaths and wind gusts. */
  swell(t0, dur, { f = 800, peakF = 1600, q = 1.2, amp = 1, peak = 0.5, type = 'bp', sharp = 2 }) {
    const { b, r } = this;
    const start = Math.round(t0 * SR);
    const n = Math.min(b.length - start, Math.floor(dur * SR));
    const flt = new Svf();
    for (let i = 0; i < n; i++) {
      const x = i / n;
      const u = x < peak ? x / peak : (1 - x) / (1 - peak);
      const e = (0.5 - 0.5 * Math.cos(Math.PI * u)) ** sharp;
      if ((i & 15) === 0) flt.set(f + (peakF - f) * e, q);
      b[start + i] += flt.run(r() * 2 - 1, type) * e * amp;
    }
    return this;
  }

  /** Sine whose pitch falls from f0 to f1: the body of a blow or a drum. */
  thump(t0, { f0 = 140, f1 = 55, sweep = 0.03, d = 0.1, a = 0.001, amp = 1 }) {
    const { b } = this;
    const start = Math.round(t0 * SR);
    const n = Math.min(b.length - start, Math.ceil((a + d * 7) * SR));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (TAU * (f1 + (f0 - f1) * Math.exp(-t / sweep))) / SR;
      b[start + i] += Math.sin(ph) * (t < a ? t / a : Math.exp(-(t - a) / d)) * amp;
    }
    return this;
  }

  /** Ringing partials: [frequency, amplitude, decay time constant]. Wood, metal, string and stone. */
  modes(t0, list, amp = 1, attack = 0.0005) {
    const { b } = this;
    const start = Math.round(t0 * SR);
    for (const [f, a, d] of list) {
      if (f > SR * 0.45) continue;
      const n = Math.min(b.length - start, Math.ceil(d * 7 * SR));
      const w = (TAU * f) / SR;
      const rad = Math.exp(-1 / (d * SR));
      const c1 = 2 * rad * Math.cos(w);
      const c2 = rad * rad;
      const ph = this.r() * TAU * 0.15;
      let y1 = Math.sin(ph - w) / rad;
      let y2 = Math.sin(ph - 2 * w) / c2;
      const att = attack * SR;
      for (let i = 0; i < n; i++) {
        const y = c1 * y1 - c2 * y2;
        y2 = y1; y1 = y;
        b[start + i] += y * a * amp * (i < att ? i / att : 1);
      }
    }
    return this;
  }

  /** Voice made of glottal pulses through three moving formants. */
  voice(t0, dur, { f0 = 130, f1 = 100, from = 'a', to = from, breath = 0.15, amp = 1, a = 0.02, rel = 0.08, size = 1, rough = 0.02 }) {
    const { b, r } = this;
    const start = Math.round(t0 * SR);
    const n = Math.min(b.length - start, Math.floor(dur * SR));
    const A = VOWEL[from], B = VOWEL[to];
    const flt = [new Svf(), new Svf(), new Svf()];
    const lvl = [1, 0.6, 0.35], qs = [6, 9, 10];
    let ph = 0, jit = 1, last = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = i / n;
      if ((i & 31) === 0) flt.forEach((s, k) => s.set((A[k] + (B[k] - A[k]) * x) * size, qs[k]));
      ph += ((f0 + (f1 - f0) * x) * jit) / SR;
      if (ph >= 1) { ph -= 1; jit = 1 + (r() * 2 - 1) * rough; }
      const pulse = ph < 0.6 ? Math.sin((Math.PI * ph) / 0.6) ** 2 : 0;
      const src = (pulse - last) * 9 + (r() * 2 - 1) * breath;
      last = pulse;
      let y = 0;
      for (let k = 0; k < 3; k++) y += flt[k].run(src, 'bp') * lvl[k];
      const e = Math.min(1, t / a) * Math.min(1, (dur - t) / rel);
      b[start + i] += y * e * amp;
    }
    return this;
  }

  /** Mixes another sketch or array in. */
  add(t0, src, amp = 1) {
    const s = src.b || src;
    const start = Math.round(t0 * SR);
    const n = Math.min(s.length, this.b.length - start);
    for (let i = 0; i < n; i++) this.b[start + i] += s[i] * amp;
    return this;
  }

  filter(type, f, q = 0.7) {
    const flt = new Svf();
    flt.set(f, q);
    for (let i = 0; i < this.b.length; i++) this.b[i] = flt.run(this.b[i], type);
    return this;
  }

  /** Soft clipping: glues layers and adds the upper harmonics small speakers need. */
  drive(k) {
    normalize(this.b, 1);
    const g = 1 / Math.tanh(k);
    for (let i = 0; i < this.b.length; i++) this.b[i] = Math.tanh(this.b[i] * k) * g;
    return this;
  }

  reverse() { this.b.reverse(); return this; }

  /** Removes DC, fades the edges and sets the peak. Returns the samples. */
  done(peak = 0.9, fade = 0.012) {
    const { b } = this;
    dcBlock(b);
    const n = Math.min(b.length, Math.round(fade * SR));
    for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n;
    for (let i = 0; i < 24 && i < b.length; i++) b[i] *= i / 24;
    return normalize(b, peak);
  }
}

export function dcBlock(b) {
  let x1 = 0, y1 = 0;
  for (let i = 0; i < b.length; i++) {
    const y = b[i] - x1 + 0.9985 * y1;
    x1 = b[i]; y1 = y; b[i] = y;
  }
  return b;
}

export function normalize(b, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < b.length; i++) { const a = Math.abs(b[i]); if (a > m) m = a; }
  if (m > 0) { const g = peak / m; for (let i = 0; i < b.length; i++) b[i] *= g; }
  return b;
}

/** Makes [start, end) seconds loop without a click by blending the audio before `start` into the tail. */
export function seamless(b, start, end, blend = 0.1) {
  const s = Math.round(start * SR), e = Math.round(end * SR), n = Math.round(blend * SR);
  for (let i = 0; i < n; i++) {
    const x = i / n;
    b[e - n + i] = b[e - n + i] * (1 - x) + b[s - n + i] * x;
  }
  return b.subarray(0, e);
}

/** Loops a noise bed: equal-power blend, because noise does not correlate with itself. */
export function loopNoise(b, blend = 1) {
  const n = Math.round(blend * SR), len = b.length - n;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    b[i] = b[i] * Math.sqrt(x) + b[len + i] * Math.sqrt(1 - x);
  }
  return b.subarray(0, len);
}

/** Stereo room response. `taps` are early reflections [seconds, gain, side -1..1]. */
export function roomImpulse({ seconds, decay, bright, dark, taps = [], tail = 1, seed = 5, predelay = 0.01 }) {
  const r = rng(seed);
  return [-1, 1].map((side) => {
    const b = new Float32Array(Math.ceil(seconds * SR));
    const flt = new Svf();
    const p = Math.round(predelay * SR);
    flt.set(bright, 0.6);
    for (let i = p; i < b.length; i++) {
      const t = (i - p) / SR;
      if ((i & 63) === 0) flt.set(dark + (bright - dark) * Math.exp(-t / (decay * 0.6)), 0.6);
      b[i] = flt.run(r() * 2 - 1, 'lp') * Math.exp(-t / decay) * tail * Math.min(1, t / 0.008);
    }
    for (const [t, g, s] of taps) {
      const at = Math.round((t + r() * 0.0006) * SR);
      const amt = g * (1 + s * side) * 0.5;
      for (let k = 0; k < 60 && at + k < b.length; k++) b[at + k] += (r() * 2 - 1) * amt * Math.exp(-k / 14) * 2;
    }
    const n = Math.round(0.05 * SR);
    for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n;
    let e = 0;
    for (const v of b) e += v * v;
    const k = 1 / Math.sqrt(e);
    for (let i = 0; i < b.length; i++) b[i] *= k;
    return b;
  });
}
