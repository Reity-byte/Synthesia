// Vzduch: piliny ve slunci, jiskry nad pochodněmi, kouř z komínů, prach v poryvu a stín mraku. Všechno nese stejný vítr.
import { C } from '../palette.js';
import { rng, bayer } from '../pix.js';
import { LAYER, toneOf } from '../light.js';
import { windAt } from '../wind.js';
const { P4, P5, W3, W4, W5, B1, B2, B3, B4, F1, F2, F3, F4, A1, A2, D1, D2 } = C;
const MOTE = { dopoledne: [W5, D2], poledne: [W5, B4], odpoledne: [W5, D2], usvit: [D2, D1], soumrak: [S(), W4], noc: [A2, A1] };
function S() { return C.S2; }
const SMOKE = { dopoledne: [B4, B3], poledne: [B4, B3], odpoledne: [D2, B3], usvit: [D2, D1], soumrak: [P5, P4], noc: [A2, A1] };

/** ground = výška země, chimneys = [[x, y, paralaxa]], torches = [{ x, y }] */
export function createAir({ ground, width, chimneys = [], torches = [], ring = [0, width], seed = 5 }) {
  const r = rng(seed), rnd = (a, b) => a + r() * (b - a);
  const motes = Array.from({ length: 34 }, () => ({ x: rnd(0, 520), y: rnd(140, ground - 8), z: rnd(.7, 1.1), p: rnd(0, 9) }));
  const puffs = chimneys.map(([x, y, k], n) => ({ x, y, k, n, p: rnd(0, 6) })), sparks = [], dust = [];
  return {
    /** 60x za sekundu. calm = méně pohybu. */
    step(t, cam, { fire = false, calm = false } = {}) {
      for (const m of motes) { const w = windAt(t, cam + m.x); m.x += w * .55 * m.z; m.y += Math.sin(t * .8 + m.p) * .1 + .05 - w * .06; if (m.x > 520) m.x -= 520; if (m.y > ground - 6) m.y = 140; }
      if (fire) for (const q of torches) if (r() < (calm ? .03 : .11) && sparks.length < 60) sparks.push({ x: q.x + rnd(-2, 2), y: q.y - 9, vx: rnd(-.1, .1), vy: -rnd(.35, .8), life: rnd(30, 70), max: 70 });
      for (const s of sparks) { s.vx += windAt(t, s.x) * .018; s.vy *= .992; s.x += s.vx + Math.sin(t * 9 + s.life) * .15; s.y += s.vy; s.life--; }
      for (let i = sparks.length; i--;) if (sparks[i].life <= 0) sparks.splice(i, 1);
      const edge = cam + rnd(-20, 500), g = windAt(t, edge);
      if (g > .5 && !calm && r() < g * .5 && dust.length < 60) dust.push({ x: edge, y: ground + rnd(3, 34), v: g * rnd(1.4, 2.6), life: rnd(20, 44), n: 2 + r() * 5 | 0, c: r() > .6 ? W5 : W4 });
      for (const d of dust) { d.x += d.v; d.life--; } for (let i = dust.length; i--;) if (dust[i].life <= 0) dust.splice(i, 1);
    },
    /** Kouř z komínů, kreslit hned za střechy. put(x, y, barva, vrstva) */
    smoke(put, cam, t, mood) {
      const a = toneOf(mood, SMOKE, 0), b = toneOf(mood, SMOKE, 1);
      for (const q of puffs) {
        const X = q.x - Math.round(cam * q.k); if (X < -90 || X > 500) continue;
        for (let i = 0; i < 18; i++) {
          const age = ((t * .08 + q.p + i / 18) % 1), w = windAt(t - age * 2, q.x), x = Math.round(X + age * age * 62 * (.5 + w) + Math.sin(age * 9 + q.n) * 2), y = Math.round(q.y - 2 - age * 40), rr = age < .6 ? 1.6 + age * 4.6 : 4.4 * (1 - age) / .4 - .2; if (rr < .9) continue;
          for (let j = Math.ceil(-rr); j <= rr; j++) for (let k = Math.ceil(-rr); k <= rr; k++) if (k * k + j * j <= rr * rr) put(x + k, y + j, k + j < -rr * .4 ? a : b, LAYER.RAW);
        }
      }
    },
    /** Piliny a jiskry, kreslit před postavy, tedy pod ně: nikdy nezakryjí tělo. */
    paint(put, cam, t, mood) {
      const a = toneOf(mood, MOTE, 0), b = toneOf(mood, MOTE, 1);
      for (const m of motes) { const tw = Math.sin(t * 1.6 + m.p * 3); if (tw < -.25) continue; const x = ((m.x - cam * m.z) % 520 + 520) % 520 - 20; put(x, m.y, tw > .55 ? a : b, LAYER.RAW); }
      for (const s of sparks) { const k = s.life / s.max; put(s.x - cam, s.y, k > .6 ? F4 : k > .35 ? F3 : k > .15 ? F2 : F1, LAYER.RAW); if (k > .6) put(s.x - cam, s.y + 1, F3, LAYER.RAW); }
      for (const d of dust) for (let i = 0; i < d.n; i++) put(d.x - cam + i, d.y - (i > d.n / 2 ? 1 : 0), d.c);
    },
  };
}
/** Stín mraku přejede zem i plot. Volat po lightLevels, jen přes den (power 0..1 = jak moc je den). Vrací true, když je mrak v záběru. */
export function cloudShade(lvl, w, h, cam, t, width = 960, power = 1) {
  const span = width + 1500, at = (t * 21) % span - 420 - cam, len = 330;
  if (at > w + 60 || at + len < -60) return false;
  const X0 = Math.max(0, at - 40 | 0), X1 = Math.min(w, at + len + 40 | 0);
  for (let y = 60; y < h; y++) {
    const o = Math.sin(y * .05) * 9 + Math.sin(y * .13 + 2) * 4 + (y > 224 ? (y - 224) * -.8 : 0);
    for (let x = X0; x < X1; x++) { const e = Math.min(x - at - o, at + len + o - x); if (e > 0 && bayer[(y & 3) * 4 + (x & 3)] < Math.min(e, 16) * power && lvl[y * w + x] === 1) lvl[y * w + x] = 0; }
  }
  return true;
}
/** Šňůra s praporky. from, to = [x, y] ve světě, sag = průvěs. */
export function bunting(put, cam, t, from, to, sag = 16, seed = 0, layer = LAYER.NEAR) {
  const n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1])), tones = [[C.V5, C.V4], [W5, W4], [C.A3, A2], [C.B4, B3], [P5, P4]];
  const line = k => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * sag];
  for (let i = 0; i <= n; i++) { const [x, y] = line(i / n), w = windAt(t, x); put(x - cam, y + Math.sin(t * 3 + i * .06) * w * 1.2 * Math.sin(i / n * Math.PI), C.P3, layer); }
  for (let i = 9, k = seed; i < n - 8; i += 13, k++) {
    const [x, y] = line(i / n), w = windAt(t, x), swing = w * 6 + Math.sin(t * (4 + w * 5) + k * 1.7) * (.6 + w * 1.8), [c, d] = tones[k % 5], len = 9 - Math.min(3, Math.abs(swing) * .4);
    for (let j = 0; j < len; j++) { const half = (1 - j / len) * 4, o = swing * (j / len) ** 1.4; for (let q = Math.ceil(-half); q <= half; q++) put(x - cam + q + o, y + 1 + j, j === 0 || q > half - 1.4 ? d : c, layer); }
  }
}
/** Dlouhý praporec na stožáru: vlna běží od žerdi ke konci, v bezvětří klesne. */
export function pennant(put, cam, t, x, y, len, [hi, mid, low], layer = LAYER.NEAR) {
  const w = windAt(t, x), fall = Math.max(.12, .85 - w * 1.1), run = Math.sqrt(1 - fall * fall), ph = t * 7;
  for (let i = 0; i < len; i++) for (const half of [0, .5]) {
    const k = (i + half) / len, wave = Math.sin(ph - i * .3) * 2.2 * k, hh = Math.round(10 * (1 - k * .8)), fold = Math.cos(ph - i * .3);
    for (let j = 0; j < hh; j++) put(x - cam + (i + half) * run, y + (i + half) * fall + j + wave, j === hh - 1 ? low : fold > .6 ? hi : fold < -.75 ? low : mid, layer);
  }
}
