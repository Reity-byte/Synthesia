// Hrdina podle stavu z jádra (core view). Vrací { buf, ox, oy, wrist }, stejně jako drawFoe.
import { C } from './palette.js';
const { R3, B3, B4, B5 } = C;
import { POSES, blend, drawHero, OX, OY } from './rig.js';
import { layDown } from './foes.js';
import { castPose } from './spells.js';
const out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3, smooth = k => k * k * (3 - 2 * k), q12 = v => Math.floor((v % 1 + 1) % 1 * 12) / 12;
const P = POSES, HITS = { // nápřah, zásah
  light1: [P.windup, P.hit], light2: [P.hook0, P.cross], light3: [P.hook0, P.hook1], dashLight: [P.hook0, P.heavy1], airLight: [P.up, P.air], heavy: [() => P.heavy0(0), P.heavy1], slam: [P.slam0, P.slam1],
  // naučené: ždímání (od země vzhůru), rameno, facka hřbetem ruky
  pestiKonec: [() => ({ ...P.hook0(), hy: -4, hx: 0, lean: 7, hf: [-4, 11], hb: [7, 3], hd: [2, 3], f: [9, 0] }), () => ({ ...P.hook1(), hy: -14, hx: 4, lean: 0, hf: [9, -15], hb: [-6, 6], hd: [1, -2], f: [7, 0], b: [-6, -3], wide: 2 })],
  pestiUskok: [() => ({ ...P.dodge(.5), lean: 10 }), () => ({ ...P.heavy1(), hy: -6, hx: 7, lean: 13, hf: [2, 5], hb: [-5, 6], hd: [4, 3], f: [14, 0], b: [-13, 0], hem: -9 })],
  pestiOdveta: [() => ({ ...P.windup(), lean: 2, hf: [-7, -5], hb: [9, -4], hem: 4 }), () => ({ ...P.hit(), hy: -9, hx: 5, lean: 4, hf: [16, -5], hb: [-6, 3], hem: -8, wide: 2 })],
};
/** Póza v okamžiku dotyku. V zásahové pauze musí být vidět pěst na soupeři, ne nápřah. */
export const contactPose = move => HITS[move]?.[1]();
export function heroPose(v) {
  const t = v.t || 0, k = v.progress || 0, run = (v.stride || 0) / 45, h = HITS[v.anim];
  if (h && v.phase) {
    const wind = h[0](), hit = h[1](), rest = v.onGround === false ? P.down() : P.recover(), idle = v.fight ? P.ready : P.idle;
    return v.phase === 'startup' ? blend(rest, wind, out(k * 2.4)) : v.phase === 'active' ? blend(wind, hit, out(k * 3.5)) : k < .4 ? blend(hit, rest, smooth(k / .4)) : blend(rest, v.onGround === false ? rest : idle(t), smooth((k - .4) / .6));
  }
  switch (v.anim) {
    case 'sit': return P.sit(t); case 'warm': return P.warm(t);
    case 'walk': { const w = P.walk(q12((v.stride || 0) / 21.4)); if (v.fight) { const g = P.ready(t); return { ...w, hy: w.hy + 1, hf: g.hf, hb: g.hb, out: 1 }; } return w; } case 'run': return P.run(q12(run));
    case 'skid': return P.skid(); case 'jump': return P.up(); case 'fall': return P.down(); case 'land': return P.land();
    case 'dodge': case 'airDodge': return P.dodge(k);
    case 'cast': return castPose(v);
    case 'charge': return P.heavy0(Math.sin(t * 60) * (v.charge ?? .6)); case 'guard': return P.guard(); case 'parry': return P.parry();
    case 'hurt': return P.hurt(); case 'guardBreak': case 'stagger': return P.dizzy(t);
    case 'dead': return P.hurt();
  }
  return v.fight ? P.ready(Math.floor(t * 12) / 12) : P.idle(Math.floor(t * 8) / 8);
}

// Stopa úderu. Přímé rány jsou kapky, háky a kopance oblouky. Vnitřkem vede červená nit, podle ní poznáte hrdinu.
// kapka: [x0, y0, x1, y1, tloušťka] | oblouk: { c: střed, r, y: zploštění, a: [odkud, kam] v radiánech, w }
const TRACE = {
  light1: { d: [-4, -14, 31, -17, 3.6] }, light2: { d: [-2, -20, 33, -18, 4.2] }, dashLight: { d: [-20, -15, 36, -16, 5] }, heavy: { d: [-12, -17, 43, -16, 8] },
  light3: { c: [5, -21], r: 22, y: 1, a: [1.9, -1.25], w: 7 }, airLight: { c: [3, -17], r: 23, y: .95, a: [-1.7, .95], w: 6 }, slam: { d: [5, -50, 9, -2, 7] },
  pestiKonec: { c: [6, -23], r: 23, y: 1.2, a: [2.0, -1.3], w: 9 }, pestiUskok: { d: [-34, -17, 28, -17, 13] }, pestiOdveta: { c: [4, -21], r: 28, y: .5, a: [-2.8, .2], w: 8 },
};
/** shape = vlastní tvar stopy místo tabulky, ramp = barvy aury od tmavé po žhavou, tier = její síla. */
export function swoosh(move, age, life, put, { shape, ramp = null, tier = 0, steel = false } = {}) {
  const s = shape ?? TRACE[move]; if (!s) return;
  if (s.twin) swoosh(move, age, life, put, { shape: s.twin, ramp, tier, steel });
  const grow = age < 1 ? .62 : 1, tail = Math.max(0, (age - 1) / life) * .85, thin = 1 - Math.max(0, age - 2) / life, torn = age > 2 ? (age - 2) / life : 0;
  const color = (t, w, W, key) => { // t = 0 konec, 1 hlava; w = napříč -1..1
    if (t < tail || t > grow) return 0; const h = W * thin * Math.min(1, (t - tail) * 2.2) * Math.min(1, (grow - t) * 7 + .35);
    if (Math.abs(w) > h || torn && (key * 7 % 5) / 5 < torn) return 0; if (ramp) { const e = Math.abs(w) / (h || 1); return e < .34 ? ramp[3] : e < .66 ? (t > .5 ? ramp[3] : ramp[2]) : e < .86 ? ramp[2] : tier > 1 || t > .4 ? ramp[1] : 0; }
    if (steel) return Math.abs(w + h * .55) < .6 ? R3 : w < -h * .3 ? B5 : t > .6 ? B5 : t > .3 ? B4 : B3;
    return Math.abs(w + .3) < .75 ? R3 : w < -h * .3 ? B5 : t > .55 ? B5 : B4;
  };
  if (s.d) {
    const [x0, y0, x1, y1, W] = s.d, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), pad = Math.ceil(W) + 1;
    for (let y = Math.min(y0, y1) - pad; y <= Math.max(y0, y1) + pad; y++) for (let x = Math.min(x0, x1) - pad; x <= Math.max(x0, x1) + pad; x++) { const u = ((x - x0) * dx + (y - y0) * dy) / L, w = ((y - y0) * dx - (x - x0) * dy) / L, c = color(u / L, w, W / 2, Math.round(w) + 20); if (c) put(x, y, c); }
    return;
  }
  const [cx, cy] = s.c, R = s.r + s.w, [a0, a1] = s.a;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const Y = y / s.y, q = Math.hypot(x, Y); if (Math.abs(q - s.r) > s.w) continue;
    let a = Math.atan2(Y, x); if (a - Math.max(a0, a1) > .01) a -= Math.PI * 2; const t = (a - a0) / (a1 - a0), c = color(t, s.r - q, s.w / 2, Math.round(q)); if (c) put(cx + x, cy + y, c);
  }
}
export function drawHeroView(v) {
  const hit = HITS[v.anim] && v.phase === 'active' && v.progress < .6 && v.smear !== false && ['light1', 'heavy', 'dashLight'].includes(v.anim);
  const d = drawHero(heroPose(v), { blink: (v.t || 0) % 3.4 < .12 && v.anim === 'idle', smear: hit ? 1 : 0 }), r = { buf: d.buf, ox: OX, oy: OY, wrist: d.wrist };
  return v.anim === 'dead' && (v.t || 0) > .16 ? { ...layDown(r), wrist: d.wrist } : r;
}
// Bílé bliknutí po zásahu: všechno kromě obrysu
export function whiten(d) { const b = d.buf.d; for (let i = 0; i < b.length; i++) if (b[i] && b[i] !== C.P1) b[i] = C.B5; return d; }
