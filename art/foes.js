// Lidé z Ohrady. drawFoe(kdo, stav) vrací { buf, ox, oy }; chodidla jsou na (ox, oy), postava kouká doprava.
// stav: { anim, phase: 'startup'|'active'|'recovery'|null, progress 0..1, t, stride, look }  (stejná jména jako view v jádru)
import { TEACHERS } from './teachers.js';
import { DYE, OVER_JIRA, OVER_VRANA } from './streetfoes.js';
import { soldiers } from './soldiers.js';
import './rivals.js';
import { ARENA } from './arena.js';
import { drawPovest } from './povest.js';
import { drawKdoZvoni } from './kdozvoni.js';
import { drawOlovnice } from './rada.js';
import { drawBrus } from './brus.js';
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, blend, TAU, mix, drawKvicala, drawVrana } from './rig.js';
import { track, trail, glint, flinch, UNBLOCKABLE } from './motion.js';
export { track, trail, glint, flinch, UNBLOCKABLE };
import { drawVorar, drawJiskra, drawRytir, drawDroppedShield } from './challengers.js';
import { MONSTERS } from './monsters.js';
import { BANDITS } from './bandits.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, F2, F3, F4 } = C;
const out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3, smooth = k => k * k * (3 - 2 * k), step12 = t => Math.floor(t * 12) / 12;

// Úder ze dvou póz: nápřah a zásah. Zbytek dopočítá fáze.
function strike(idle, wind, hit, v, hold = .3) {
  const k = v.progress || 0;
  if (v.phase === 'startup') { const p = blend(idle, wind, out(k * 1.8)); if (k > .6) p.x += Math.sin(v.t * 60) * .5; return p; }
  if (v.phase === 'active') return blend(wind, hit, out(k * 3));
  return blend(hit, idle, smooth(Math.max(0, (k - hold) / (1 - hold))));
}


// ============ Jíra Špalek: čtverec s malou hlavou ============
const jb = new Pix(140, 96), JX = 64, JY = 84;
const J = o => ({ x: 0, dip: 0, lean: 0, hf: [9, -20], hb: [18, -25], f: [6, 0], b: [-7, 0], mad: 0, fs: 1, open: 0, ...o });
const JT = {
  lopata: { // pěst táhne po zemi daleko za sebou, pak celý vyletí zdola nahoru
    s: [[.18, J({ x: 2, dip: -2, hf: [5, -28], hb: [16, -22] })], [.42, J({ x: -7, dip: 10, lean: -7, hf: [-31, -4], hb: [18, -27], f: [10, 0], b: [-15, 0], mad: 1, fs: 1.5 }), 'snap'], [1, J({ x: -10, dip: 12, lean: -9, hf: [-36, -4], hb: [17, -29], f: [10, 0], b: [-17, 0], mad: 1, fs: 1.75 })]],
    a: [[.2, J({ x: 2, dip: 9, lean: 4, hf: [16, -6], hb: [4, -20], f: [16, 0], b: [-12, 0], mad: 1, fs: 1.8 }), 'lin'], [.5, J({ x: 10, dip: -3, lean: 8, hf: [31, -32], hb: [-6, -12], f: [18, 0], b: [-8, -2], mad: 1, fs: 1.8 }), 'lin'], [1, J({ x: 10, dip: -6, lean: 4, hf: [20, -50], hb: [-8, -12], f: [18, 0], b: [-5, -4], mad: 1, fs: 1.5 })]],
    r: [[.3, J({ x: 10, dip: -4, lean: 2, hf: [16, -50], hb: [-7, -13], f: [18, 0], b: [-6, -2] })], [.6, J({ x: 9, dip: 7, lean: 6, hf: [12, -8], hb: [15, -10], f: [14, 0] })]] },
  beran: { // couvne, sklopí hlavu a hrabe nohou
    s: [[.2, J({ x: -7, dip: -3, lean: -7, hf: [-15, -26], hb: [14, -28], f: [-1, 0], b: [-15, 0] })], [.38, J({ x: -9, dip: 11, lean: 13, hf: [-29, -27], hb: [-10, -34], f: [5, 0], b: [-17, 0], mad: 1 }), 'snap'], [1, J({ x: -12, dip: 13, lean: 14, hf: [-33, -28], hb: [-15, -37], f: [4, 0], b: [-18, 0], mad: 1 })]],
    a: [[1, J({ x: 3, dip: 11, lean: 15, hf: [-20, -26], hb: [-3, -32], mad: 1 })]],
    r: [[.12, J({ x: -2, dip: -2, lean: -11, hf: [-16, -40], hb: [16, -42], f: [9, -3], b: [-9, 0] }), 'snap'], [.3, J({ dip: 7, lean: 3, hf: [-11, -5], hb: [13, -5] })], [.8, J({ dip: 6, lean: -2, hf: [-12, -5], hb: [12, -5] })]] },
  objeti: { // vypne se na špičky a rozevře náruč jako medvěd
    s: [[.22, J({ dip: 7, lean: 3, hf: [4, -10], hb: [10, -10] })], [.5, J({ x: -3, dip: -7, lean: -5, hf: [-29, -42], hb: [32, -44], f: [9, 0], b: [-9, 0], open: 1, fs: 1.3 }), 'snap'], [1, J({ x: -5, dip: -9, lean: -7, hf: [-31, -48], hb: [33, -50], f: [9, 0], b: [-9, 0], open: 1, fs: 1.4 })]],
    a: [[.5, J({ x: 10, dip: 2, lean: 10, hf: [30, -19], hb: [30, -28], f: [18, 0], b: [-6, 0], open: 1, fs: 1.3 }), 'lin'], [1, J({ x: 11, dip: 4, lean: 9, hf: [19, -19], hb: [16, -26], f: [18, 0], b: [-6, 0], fs: 1.1 })]],
    r: [[.45, J({ x: 11, dip: 5, lean: 7, hf: [15, -20], hb: [12, -26], f: [17, 0], b: [-6, 0] })]] },
};
const JHEAD = ['..ooooo.', '.ooooooo', '.ossssso', '.sSeSSe.', '.sSSrSS.', '.bbSSbb.', '..bbbb..'];
function jiraPose(v) {
  const s = Math.sin(v.t * 2.6), I = J({ dip: s > 0 ? 1 : 0, hf: [9, -20 + (s > .3 ? 1 : 0)], hb: [18, -25 + (s > .3 ? 1 : 0)] }), c = (v.stride || 0) / 34;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run', a = r ? 9 : 6; return J({ dip: Math.abs(Math.sin(c * TAU)) * 1.5, lean: r ? 4 : 1, f: foot(c, a, 4, .55), b: foot(c + .5, a, 4, .55), hf: [(r ? 8 : 9) - Math.sin(c * TAU) * (r ? 5 : 2), -20], hb: [18 + Math.sin(c * TAU) * (r ? 5 : 2), -25] }); }
    case 'jump': return J({ dip: -2, f: [6, -5], b: [-7, -1], hf: [-16, -26], hb: [17, -26] });
    case 'fall': return J({ f: [7, -2], b: [-7, -6], hf: [-19, -27], hb: [20, -28] });
    case 'jab': return strike(I, J({ x: -2, lean: -2, hf: [-17, -21], hb: [15, -20] }), J({ x: 4, lean: 4, hf: [22, -21], hb: [12, -14], f: [11, 0] }), v);
    case 'cross': return strike(I, J({ x: -2, lean: -3, hb: [3, -24], hf: [-9, -20] }), J({ x: 5, lean: 5, hb: [31, -21], hf: [-14, -16], f: [12, 0] }), v);
    case 'haymaker': case 'lopata': { const p = track(I, JT.lopata, v); if (v.phase === 'startup' && v.progress > .5) p.x += Math.sin(v.t * 55) * .6; return p; }
    case 'charge': case 'beran': {
      if (v.phase === 'active') { const q = v.t * 3.4; return { ...JT.beran.a[0][1], f: foot(q, 13, 8, .45), b: foot(q + .5, 13, 8, .45) }; }
      const p = track(I, JT.beran, v);
      if (v.phase === 'startup' && v.progress > .38) { const c = (v.progress - .38) / .62 * 3 % 1; p.b = c < .4 ? [-18 + c * 30, -Math.sin(c / .4 * Math.PI) * 7] : [-6 - (c - .4) * 25, 0]; } // třikrát hrábne
      if (v.phase === 'recovery' && v.progress > .25 && v.progress < .8) p.lean += Math.sin(v.t * 7) * 4;
      return p;
    }
    case 'objeti': return track(I, JT.objeti, v);
    case 'plomba': { const k = v.phase === 'startup' ? Math.sin(v.t * 15) : 0; return v.phase === 'recovery' ? I : J({ x: 2, dip: -3, lean: 2, hf: [10, -40 + k * 7], hb: [17, -39], f: [7, 0], b: [-7, 0], mad: 1 }); }        // obě ruce nahoře u dveří: jedna drží, druhá zatlouká
    case 'hurt': return J({ x: -2, lean: -7, hf: [1, -14], hb: [14, -29], f: [8, -1] });
    case 'stagger': { const w = Math.sin(v.t * 6); return J({ x: w * 2, dip: 5, lean: w * 3, hf: [5 + w * 2, -9], hb: [16 + w * 2, -10] }); }
    case 'dead': return J({ lean: -5, hf: [-17, -26], hb: [15, -26] });
  }
  return I;
}
function paw(p, x, y, c, wrap, d) { p.disc(x, y, 5.4, P1); for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * .55 + d * .15; p.limb(x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 2.6, 2.1, P1); } for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * .55 + d * .15; p.limb(x, y, x + Math.cos(a) * 7.4, y + Math.sin(a) * 7.4, 1.5, 1.1, c); } p.disc(x, y, 4, c); p.line(x - 3, y + 3, x + 3, y + 3, wrap, 2); }
const pained = v => v.anim === 'hurt' || v.flinch > .3;
function drawJira(v) {
  const q = flinch(jiraPose(v), J({ x: -5, dip: 2, lean: -11, hf: [-4, -30], hb: [15, -35], f: [9, -2] }), v), p = jb, an = { haymaker: 'lopata', charge: 'beran' }[v.anim] || v.anim; p.clear();
  const hand = (u, o) => { const z = jiraPose(u); return [JX + z[o][0], JY + z[o][1]]; };
  if (an === 'objeti') trail(p, u => hand(u, 'hb'), v, 5);
  if (an === 'beran' && v.phase === 'active') for (let i = 0; i < 7; i++) { const y = JY - 6 - i * 5, o = (v.t * 190 + i * 37) % 26; p.line(JX - 26 - o, y, JX - 40 - o * .6, y, i & 1 ? B4 : B5, i % 3 ? 1 : 2); } // čáry rychlosti
  const x = JX + q.x, y = JY - 12 + q.dip * .5, sx = x + q.lean, sy = JY - 27 + q.dip;
  const leg = (f, o, c, r) => { const X = JX + f[0], Y = JY + f[1] - 2, k = ik(x + o, y, X, Y, 6, 6, 1); p.limb(x + o, y, ...k, 4.2, 3.4, c); p.limb(...k, X, Y, 3.4, 2.6, c); p.rect(Math.round(X) - 4, Math.round(Y), 9, 3, r); };
  leg(q.b, -5, V1, W1); leg(q.f, 5, V2, W2);
  const hb = [JX + q.hb[0], JY + q.hb[1]], kb = ik(sx + 9, sy + 4, ...hb, 9, 9, -1);
  p.limb(sx + 9, sy + 4, ...kb, 3.8, 3, S1); p.limb(...kb, ...hb, 3, 2.4, S1); if (q.open > .5) paw(p, ...hb, S1, B2, 1); else p.disc(...hb, 3.3 * Math.min(1.2, q.fs), B2);
  p.poly([[sx - 11, sy + 3], [sx - 7, sy], [sx + 7, sy - 1], [sx + 11, sy + 3], [x + 10, y + 2], [x - 10, y + 2]], S3);
  p.poly([[sx - 11, sy + 3], [sx - 7, sy], [sx - 5, sy + 5], [x - 4, y + 2], [x - 10, y + 2]], S2);
  p.line(sx + 1, sy + 6, sx + 8, sy + 6, S2); p.line(sx + 3, sy + 1, sx + 8, sy + 2, S4); p.px(x + 5, y - 3, S1);
  p.line(sx - 7, sy, x + 8, y - 1, W2, 3); p.rect(Math.round(x) - 10, Math.round(y), 21, 3, W3); p.rect(Math.round(x) + 1, Math.round(y), 4, 3, W5);
  const hx = Math.round(sx + q.lean * .35) - 2, hy = Math.round(sy) - 7 + (q.lean > 9 ? 6 : 0) + (an === 'objeti' && v.phase === 'recovery' ? 1 : 0);
  p.stamp(JHEAD, hx, hy, { o: W1, s: S2, S: S3, e: P1, b: W2, r: q.mad ? P1 : S1 }); if (q.mad) { p.px(hx + 2, hy + 2, P1); p.px(hx + 3, hy + 3, P1); }
  if (v.kind === 'klin') klinWear(p, sx, sy, x, y, hx, hy); else OVER_JIRA[v.kind]?.(p, sx, sy, x, y, hx, hy);
  if (pained(v)) { p.rect(hx + 2, hy + 3, 2, 1, P1); p.rect(hx + 5, hy + 3, 2, 1, P1); p.rect(hx + 4, hy + 4, 2, 2, P1); }
  p.outline(P1);
  const hf = [JX + q.hf[0], JY + q.hf[1]], kf = ik(sx - 8, sy + 4, ...hf, 10.5, 10.5, -1); // loket vždy dolů a dozadu, nikdy dopředu
  if (['lopata', 'jab', 'cross', 'objeti'].includes(an)) trail(p, u => hand(u, an === 'cross' ? 'hb' : 'hf'), v, an === 'lopata' ? 7 : 4.5);
  const fr = 3.6 * q.fs;
  p.limb(sx - 8, sy + 4, ...kf, 4.8, 3.9, P1); p.limb(...kf, ...hf, 3.9, 3.4, P1); if (q.open <= .5) p.disc(...hf, fr + 1, P1);
  p.limb(sx - 8, sy + 4, ...kf, 3.8, 2.9, S3); p.limb(...kf, ...hf, 2.9, 2.4, S3); p.line(sx - 10, sy + 2, sx - 7, sy + 1, S4);
  if (q.open > .5) paw(p, ...hf, S3, B4, -1); else { p.disc(...hf, fr, B4); p.disc(hf[0] - 1, hf[1] - 1, fr * .5, B5); p.line(hf[0] - fr + 1, hf[1] + 1, hf[0] + fr - 2, hf[1] + 2, B2); }
  if (v.phase === 'startup' && v.fx !== false) {
    if (an === 'lopata' && v.progress > .4) for (let i = 0; i < 6; i++) { const k = (v.t * 3 + i / 6) % 1; p.rect(hf[0] + 5 + k * 14, JY - 1 - Math.sin(k * 3) * (3 + i), 2, 2, i & 1 ? W5 : W4); } // rýha a prach za pěstí
    if (an === 'beran' && v.progress > .38) { for (let i = 0; i < 6; i++) { const k = (v.t * 2.6 + i / 6) % 1; p.rect(JX - 16 - k * 20, JY - 1 - Math.sin(k * 3) * (4 + i), 2, 2, i & 1 ? W5 : W4); } const k = v.t * 2.4 % 1; for (const o of [0, 3]) p.disc(hx + 10 + k * 9, hy + 6 + o - k * 2, 2.2 * (1 - k * .6), B5); } // pára z nosu
  }
  if (an === 'beran' && v.phase === 'recovery' && v.progress > .1 && v.progress < .85) for (let i = 0; i < 4; i++) { const a = v.t * 5 + i * TAU / 4; p.rect(hx + 3 + Math.cos(a) * 11, hy - 4 + Math.sin(a) * 3, 2, 2, i & 1 ? W5 : B5); }
  if (an === 'beran') glint(p, hx + 6, hy + 3, v); else if (an === 'objeti') { glint(p, ...hf, v); glint(p, ...hb, v); } else if (JT[an] || an === 'jab') glint(p, ...hf, v); else if (an === 'cross') glint(p, ...hb, v);
  return { buf: p, ox: JX, oy: JY };
}

// ============ Vrána: dlouhé končetiny, černé cáry ============
const vb = new Pix(150, 110), VX = 74, VY = 90;
const K = o => ({ x: 0, hy: -13, lean: 3, hf: [9, 5], hb: [6, 8], f: [7, 0], b: [-7, 0], hd: [0, 0], fly: 0, up: 0, wing: 0, beak: 0, ...o });
const crane = K({ x: -6, hy: -10, lean: -3, hf: [-10, -13], hb: [17, -2], f: [11, 0], b: [-10, 0], hd: [1, 0], beak: 1 });
const VT = {
  klovnuti: { // jeřáb: ruka složená v zobák vysoko za hlavou, druhá na tebe ukazuje
    s: [[.2, K({ x: 2, hy: -14, lean: 5, hf: [12, 2], hb: [8, 4] })], [.45, crane, 'snap'], [1, K({ ...crane, x: -8, hy: -9, hf: [-13, -14] })]],
    a: [[.45, K({ x: 8, hy: -10, lean: 10, hf: [23, 1], hb: [-7, 2], f: [19, 0], b: [-13, 0], beak: 1, fly: 6 }), 'lin'], [1, K({ x: 9, hy: -10, lean: 10, hf: [22, 1], hb: [-7, 2], f: [19, 0], b: [-13, 0], beak: 1, fly: 6 })]], r: [[.2, K({ x: 7, hy: -11, lean: 7, hf: [16, 0], f: [16, 0], b: [-11, 0] })]] },
  klovnuti2: { s: [[1, K({ x: 6, hy: -13, lean: 1, hb: [-9, -11], hf: [13, 5], f: [16, 0], b: [-10, 0], beak: 2 }), 'snap']], a: [[.45, K({ x: 12, hy: -9, lean: 11, hb: [23, 4], hf: [-7, 3], f: [22, 0], b: [-13, 0], beak: 2, fly: 7 }), 'lin'], [1, K({ x: 12, hy: -9, lean: 11, hb: [22, 4], hf: [-7, 3], f: [22, 0], b: [-13, 0], beak: 2, fly: 7 })]], r: [[.3, K({ x: 9, hy: -10, lean: 7, hb: [14, 3], f: [17, 0], b: [-11, 0] })]] },
  finta: { // začne jako Klovnutí, odskočí s pláštěm nahoru, přikrčí se a podkopne nohy
    s: [[.12, K({ x: 2, hy: -14, lean: 5, hf: [12, 2], hb: [8, 4] })], [.24, crane, 'snap'], [.57, crane], [.71, K({ x: -7, hy: -22, lean: -4, hf: [11, -10], hb: [-12, -9], f: [5, -9], b: [-6, -11], wing: .8 }), 'snap'], [.8, K({ x: -8, hy: -5, lean: 5, hf: [8, 11], hb: [-9, 5], f: [9, 0], b: [-8, 0], hd: [1, 1] }), 'in'], [1, K({ x: -9, hy: -4, lean: 6, hf: [8, 11], hb: [-11, 3], f: [9, 0], b: [-8, 0], hd: [1, 1] })]],
    a: [[.5, K({ x: 0, hy: -6, lean: -8, f: [30, -2], b: [-3, 0], hf: [-8, 8], hb: [-12, -3], fly: 3 }), 'lin'], [1, K({ x: 2, hy: -6, lean: -8, f: [31, -4], b: [-3, 0], hf: [-8, 8], hb: [-12, -4], fly: 5 })]], r: [[.35, K({ x: 2, hy: -6, lean: -6, f: [28, -2], b: [-3, 0], hf: [-8, 8], hb: [-10, 0] })]] },
  slet: { // hvízdne na prsty, vzlétne a roztáhne plášť jako křídla
    s: [[.1, K({ hy: -12, lean: 1, hf: [6, -5], hb: [-6, 7] }), 'snap'], [.28, K({ hy: -12, lean: -1, hf: [6, -5], hb: [-6, 7], hd: [0, -1] })], [.38, K({ hy: -5, lean: 5, hf: [-7, 6], hb: [-10, 3], hd: [1, 1] }), 'in'], [.56, K({ hy: -20, lean: 1, wing: 1, hf: [13, -10], hb: [-13, -10], f: [3, -5], b: [-3, -3] }), 'snap'], [1, K({ hy: -20, lean: 2, wing: 1, hf: [14, -12], hb: [-14, -12], f: [6, -8], b: [0, -7] })]],
    a: [[.25, K({ x: 2, hy: -20, lean: -8, f: [21, -5], b: [17, -10], hf: [-11, -10], hb: [-15, -5], fly: 11, up: 12, wing: .25 }), 'snap'], [1, K({ x: 2, hy: -20, lean: -8, f: [22, -4], b: [18, -9], hf: [-11, -10], hb: [-15, -5], fly: 12, up: 13, wing: .25 })]], r: [[.18, K({ hy: -5, lean: 8, f: [13, 0], b: [-11, 0], hf: [9, 12], hb: [-10, -2], fly: 4 }), 'snap'], [.6, K({ hy: -6, lean: 6, f: [12, 0], b: [-10, 0], hf: [8, 11], hb: [-8, 4] })]] },
};
function vranaPose(v) {
  const s = Math.sin(v.t * 4), I = K({ hy: -13 + (s > 0 ? 1 : 0), hf: [9 + s, 5], hb: [6, 7 - s] }), c = (v.stride || 0) / 44;
  switch (v.anim) {
    case 'walk': case 'run': return K({ hy: -13 + Math.sin(c * TAU * 2), lean: 6, f: foot(c, 10, 7, .4), b: foot(c + .5, 10, 7, .4), hf: [-6, 7], hb: [-8, 5], fly: 7, hd: [2, 1] });
    case 'jump': return K({ hy: -19, lean: 2, f: [4, -10], b: [-5, -2], hf: [6, -9], hb: [-6, -6], fly: 1, up: -4 });
    case 'fall': return K({ hy: -18, lean: 2, f: [7, -6], b: [-6, -9], hf: [10, -4], hb: [-9, -5], up: 9 });
    case 'jab': case 'klovnuti': return track(I, VT.klovnuti, v); case 'cross': case 'klovnuti2': return track(VT.klovnuti.a[1][1], VT.klovnuti2, v);
    case 'haymaker': case 'finta': return track(I, VT.finta, v); case 'charge': case 'slet': return track(I, VT.slet, v);
    case 'hurt': return K({ x: -3, hy: -12, lean: -6, hf: [9, 0], hb: [6, -4], fly: -5 });
    case 'stagger': case 'ground': { const w = Math.sin(v.t * 6); return K({ hy: -7, x: w * 2, lean: 2 + w * 2, hf: [6, 13], hb: [-3, 12], hd: [1, 3] }); }
    case 'dead': return K({ lean: -5, hf: [8, -5], hb: [-6, -6] });
  }
  return I;
}
const VHEAD = ['..kkkk.k.', '.kkkKkkk.', 'kkkkKkkkk', 'kkkkkkSk.', '.kkkeSe..', '.kkSSSS..', '...sss...'];
function drawVranaFight(v) {
  const raw = flinch(vranaPose(v), K({ x: -5, hy: -11, lean: -9, hf: [10, -6], hb: [8, -9], f: [9, -2], hd: [-2, -1] }), v), q = { ...raw, fly: raw.fly + Math.max(-3, -(v.sway || 0)) * .8 }, p = vb, an = { jab: 'klovnuti', cross: 'klovnuti2', haymaker: 'finta', charge: 'slet' }[v.anim] || v.anim; p.clear();
  const hx = VX + q.x, hy = VY + q.hy, sx = hx + q.lean, sy = hy - 10, wob = i => Math.sin(v.t * 9 - i * 1.3) * 1.6;
  if (q.wing > .3) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { // křídla z cárů
    const f = Math.sin(v.t * 13) * 2.5, L = (30 - i * 3) * q.wing, a0 = -.75 + i * .42, tip = [sx + d * Math.cos(a0) * L, sy + 2 + Math.sin(a0) * L + f * (1 - i * .2)]; p.poly([[sx, sy - 2], [sx + d * 3, sy + 4 + i * 2], tip], i & 1 ? P3 : A1); p.line(sx, sy, ...tip, i & 1 ? P4 : A2);
  }
  for (let i = 0; i < 5; i++) { const ay = sy + 1 + i * 2; p.poly([[sx - 2, ay - 2], [sx - 1, ay + 4], [sx - 9 - q.fly - (i & 1) * 3, ay + 11 - q.fly * .9 - q.up + wob(i)]], i & 1 ? A1 : P3); }
  const limb = (x0, y0, x1, y1, a, d, c1, c2, r = 1.5) => { const k = ik(x0, y0, x1, y1, a, a, d); p.limb(x0, y0, ...k, r, r - .3, c1); p.limb(...k, x1, y1, r - .3, r - .5, c2); return k; };
  const arm = (h, o, c, d, bk) => { const X = sx + h[0], Y = sy + 1 + h[1], k = limb(sx + o, sy + 1, X, Y, 8, -1, A1, c); p.disc(...k, 1.8, d); if (bk) { const dir = v.phase === 'startup' && h[1] < -4 ? [6, 3] : [7, 0]; p.limb(X, Y, X + dir[0], Y + dir[1], 2.6, .7, W5); p.line(X, Y + 1, X + dir[0], Y + dir[1], W3); p.disc(X, Y, 2.3, B3); } else p.limb(X, Y, X + 2, Y - .5, 1.2, .8, c); };
  arm(q.hb, -1, S1, B1, q.beak > 1.5);
  const leg = (f, o, c, d) => { const X = VX + f[0], Y = VY + f[1] - 1; limb(hx + o, hy, X, Y, 7.6, 1, c, d, 2.1); p.rect(Math.round(X) - 1, Math.round(Y), 4, 1, d); p.line(X - 1, Y - 3, X + 1, Y - 3, B2); };
  leg(q.b, -1, P2, S1); leg(q.f, 1, A1, S3);
  p.poly([[sx - 4, sy - 1], [sx + 3, sy - 1], [sx + 4, sy + 3], [hx + 3, hy + 1], [hx - 3, hy + 1]], A1); p.line(sx - 4, sy - 1, sx + 3, sy - 1, A2, 2); p.line(hx - 3, hy - 1, hx + 3, hy - 1, W3); p.line(sx + 3, sy + 2, hx + 2, hy - 3, A2); p.line(sx - 3, sy + 2, hx - 3, hy - 3, P3);
  p.stamp(VHEAD, Math.round(sx + q.hd[0]) - 5, Math.round(sy + q.hd[1]) - 8, { k: P1, K: P4, S: S3, s: S2, e: P1 });
  (v.kind === 'sojka' ? sojkaWear : OVER_VRANA[v.kind])?.(p, Math.round(sx + q.hd[0]) - 5, Math.round(sy + q.hd[1]) - 8, q, v.t);
  arm(q.hf, 1, S3, B3, q.beak > .5 && q.beak < 1.5); p.outline(P1);
  const limbAt = (u, o) => { const z = vranaPose(u), X = VX + z.x + z.lean; return o[0] === 'h' ? [X + z[o][0] + 6, VY + z.hy - 9 + z[o][1]] : [VX + z[o][0] + 2, VY + z[o][1] - 2]; };
  const by = { klovnuti: 'hf', klovnuti2: 'hb', finta: 'f', slet: 'f' }[an];
  if (by && an !== 'slet') trail(p, u => limbAt(u, by), v, by === 'f' ? 4.5 : 3.4);
  if (an === 'slet' && v.phase === 'active') for (let i = 0; i < 5; i++) p.line(sx - 6 - i * 3, sy - 6 - i * 4, sx - 20 - i * 3, sy - 17 - i * 4, i & 1 ? B4 : B5);
  if (an === 'slet' && v.phase === 'startup' && v.progress > .04 && v.progress < .36 && v.fx !== false) for (const o of [0, 1]) { const k = (v.progress - .04) / .32 * 1.4 - o * .35; if (k > 0 && k < 1) { const X = Math.round(sx + 12 + k * 12 + o * 3), Y = Math.round(sy - 10 - k * 13); p.rect(X, Y, 3, 2, B5); p.rect(X + 2, Y - 6, 1, 7, B5); p.rect(X + 3, Y - 6, 2, 2, B5); } } // hvízdnutí je vidět
  if (by && an !== 'klovnuti2') { const g = limbAt(v, by); glint(p, ...g, v, an === 'finta' ? .85 : .74); }
  return { buf: p, ox: VX, oy: VY };
}

// ============ Vavřinec Zvon: sám má tvar zvonu, srdce vleče na řetězu ============
const zb = new Pix(300, 150), zc = new Pix(300, 150), ZX = 150, ZY = 136;
const GRAY = 5; // srdce se nikdy nezaboří pod zem
const Z = o => ({ x: 0, dip: 0, lean: 0, hem: 0, h: [-18, -22], hb: [27, -36], a: 2.3, r: 51, f: [8, 0], b: [-8, 0], head: 0, len: 50, ...o });
const slam = Z({ x: 7, dip: 12, lean: 12, hem: -6, h: [24, -20], hb: [19, -22], a: .78 + TAU, r: 57, f: [21, 0], b: [-14, 0], head: 3 });
const slamR = { ...slam, a: .78 };
const ZT = {
  srdce: { // oběma rukama nad hlavu, zakloní se a zvedne nohu
    s: [[.14, Z({ x: 2, dip: 6, lean: 5, h: [-12, -14], a: 2.2, r: 48, head: 2 })], [.42, Z({ x: -2, dip: -2, lean: -6, hem: 6, h: [-8, -68], hb: [3, -66], a: 4.25, r: 58, f: [10, -2], b: [-13, 0], head: -1 }), 'snap'], [1, Z({ x: -5, dip: -5, lean: -10, hem: 9, h: [-13, -70], hb: [-2, -69], a: 4.12, r: 62, f: [13, -9], b: [-13, 0], head: -2 })]],
    a: [[.5, slam, 'lin'], [1, slam]], rFrom: slamR, r: [[.68, slamR], [.82, Z({ x: -3, dip: 3, lean: -5, h: [-6, -34], a: 1.75, r: 40, b: [-13, 0] }), 'snap']] },
  rozmach: { // ohne se až k zemi a srdce táhne daleko za sebou
    s: [[.15, Z({ x: 3, lean: 5, h: [4, -28], a: 1.9, r: 45 })], [.42, Z({ x: -6, dip: 11, lean: -11, hem: 8, h: [-34, -16], hb: [15, -38], a: 2.67, r: 78, f: [8, 0], b: [-20, 0], head: 2 }), 'snap'], [1, Z({ x: -9, dip: 14, lean: -14, hem: 10, h: [-38, -13], hb: [16, -40], a: 2.68, r: 88, f: [8, 0], b: [-22, 0], head: 3 })]],
    a: [[.65, Z({ x: 8, dip: 9, lean: 12, hem: -10, h: [31, -16], hb: [-13, -34], a: .47, r: 82, f: [22, 0], b: [-15, 0], head: 2 }), 'lin'], [1, Z({ x: 9, dip: 7, lean: 12, hem: -9, h: [32, -22], hb: [-14, -34], a: .28, r: 84, f: [22, 0], b: [-15, 0], head: 1 })]], r: [[.35, Z({ x: 8, dip: 7, lean: 9, hem: -3, h: [29, -18], hb: [-10, -32], a: .48, r: 80, f: [20, 0], b: [-14, 0] })]] },
  kopanec: { // koleno až k pasu, ruce od těla
    s: [[.18, Z({ dip: 4, lean: 3 })], [.48, Z({ x: -4, dip: -3, lean: -8, hem: 9, h: [-32, -38], hb: [27, -48], f: [17, -25], b: [-6, 0], a: 2.2 }), 'snap'], [1, Z({ x: -6, dip: -4, lean: -10, hem: 11, h: [-34, -42], hb: [28, -52], f: [13, -29], b: [-6, 0], a: 2.2 })]],
    a: [[.45, Z({ x: 2, dip: 0, lean: -13, hem: 12, h: [-34, -32], hb: [20, -52], f: [41, -23], b: [-4, 0], a: 2.2 }), 'lin'], [1, Z({ x: 3, dip: 0, lean: -13, hem: 12, h: [-34, -32], hb: [20, -52], f: [42, -22], b: [-4, 0], a: 2.2 })]], r: [[.3, Z({ x: 3, lean: -8, hem: 8, h: [-28, -30], hb: [20, -44], f: [34, -16], b: [-4, 0] })]] },
};
const SPUN = 3.387;                                       // řetěz: tolik otoček v nápřahu, aby srdce bylo vpředu v 10 % úderu, kdy přijde první zásah
const spin = (v, turns) => (v.progress ** 1.7) * turns * TAU;
const heart = (q, v) => {
  const k = v.progress || 0;
  if (v.anim === 'uder_na_zvon' && v.phase === 'startup' && k > .12) { const a = 2.3 + spin(v, 4), r = Math.min(1, (k - .12) * 5); return [mix(-34, -36 + Math.cos(a) * 23, r), Math.min(-GRAY, mix(-6, -36 + Math.sin(a) * 25, r))]; } // kolo vedle těla
  if (v.anim === 'retez' && v.phase === 'startup' && k > .1) { const a = 2.6 + spin(v, SPUN), r = Math.min(1, (k - .1) * 3); return [mix(-34, Math.cos(a) * (26 + 26 * k), r), mix(-6, -88 + Math.sin(a) * 8, r)]; } // vrtule nad hlavou
  if ((v.anim === 'retez' || v.anim === 'charge') && v.phase === 'active') { const a = 2.6 + (SPUN + k * 2) * TAU, r = Math.min(1, k * 11); return [Math.cos(a) * Math.min(mix(52, 78, r), (v.reach ?? 99) + 9), mix(-88, -30, r) + Math.sin(a) * mix(8, 15, r)]; }
  return [q.r * Math.cos(q.a), Math.min(-GRAY, -44 + q.r * Math.sin(q.a))];
};
function zvonPose(v) {
  const s = Math.sin(v.t * 1.7), I = Z({ dip: s > 0 ? 1 : 0, hem: s }), c = (v.stride || 0) / 40, k = v.progress || 0;
  const back = (hit, hold) => { const h = { ...hit, a: hit.a > 6.3 ? hit.a - TAU : hit.a }; return blend(h, I, smooth(Math.max(0, (k - hold) / (1 - hold)))); };
  switch (v.anim) {
    case 'walk': case 'run': return Z({ dip: Math.abs(Math.sin(c * TAU)) * 2, lean: 3, hem: -3 + Math.sin(c * TAU * 2), f: foot(c, 9, 4, .6), b: foot(c + .5, 9, 4, .6), h: [-19, -24], hb: [26 + Math.sin(c * TAU) * 3, -35], a: 2.42, r: 58 });
    case 'haymaker': case 'srdce': {
      const p = track(I, ZT.srdce, v);
      if (v.phase === 'startup' && k > .5) p.x += Math.sin(v.t * 50) * .7;
      if (v.phase === 'recovery' && k < .68) { const tug = Math.max(0, Math.sin(v.t * 11)); p.h = [22 - tug * 6, -22 - tug * 4]; p.hb = [17 - tug * 6, -24 - tug * 4]; p.lean = 10 - tug * 8; p.x = 6 - tug * 4; } // srdce uvízlo, škube
      return p;
    }
    case 'cross': case 'rozmach': return track(I, ZT.rozmach, v);
    case 'jab': case 'kopanec': return track(I, ZT.kopanec, v);
    case 'zvon': case 'uder_na_zvon': { const h = Z({ dip: -3, lean: 2, hem: -2, h: [4, -72], hb: [18, -44], a: 4.9, r: 66, head: -2 }); return v.phase === 'recovery' ? back(h, .2) : strike(I, Z({ dip: 2 + Math.sin(spin(v, 4)) * 2, lean: -5, h: [-27, -40], hb: [18, -30], a: 3.0, r: 58, hem: 5, head: -3 }), h, v); }
    case 'charge': case 'retez': if (v.phase === 'active') return Z({ dip: 2, lean: 3, hem: Math.sin(v.t * 14) * 5, h: [Math.cos((SPUN + k * 2) * TAU + 2.6) * 7, -64], hb: [17, -36], f: foot(k * 2, 9, 4, .6), b: foot(k * 2 + .5, 9, 4, .6), len: 40 }); return strike(I, Z({ dip: -1, lean: 0, h: [-1 + Math.cos(spin(v, SPUN) + 2.6) * 4, -72], hb: [24, -42], a: 3.5, r: 58, hem: Math.sin(spin(v, SPUN)) * 6, f: [13, 0], b: [-13, 0], head: -1 }), Z({ h: [-6, -40], a: 2.4, r: 60 }), v);
    case 'hurt': return Z({ x: -3, lean: -6, hem: 5, h: [-22, -26], hb: [13, -34] });
    case 'stagger': { const w = Math.sin(v.t * 4); return Z({ dip: 15 + w, lean: 5, h: [-15, -14], hb: [17, -6], a: 2.2, r: 45, f: [12, 0], b: [-12, 0], head: 4, hem: 2 }); }
    case 'dead': return Z({ dip: 22, lean: 4, h: [-19, -5], hb: [14, -6], a: 2.25, r: 47, f: [10, 0], b: [-14, 0], head: 6, len: 30 });
    case 'roar': return Z({ dip: 1, lean: -3, h: [-25, -48], hb: [24, -50], hem: 4, head: -3 });
  }
  return I;
}
const ZHEAD = ['...sSSSSs....', '..sSSSS44s...', '..sSSSSS4S...', '.sSSSSSSSS...', '.sSkkkSkkk...', '.sSSekSSek...', '.ssSSSSSnS...', '.bbsSSSSnn...', '.bbbbllbbbb..', '.bbblklkklb..', '..bblllllb...', '..bbbllbbb...', '...bbblbb....', '....bbbb.....'];
export function drawHeart(p, hand, at, len) { // řetěz a srdce zvonu
  const d = Math.hypot(at[0] - hand[0], at[1] - hand[1]), sag = Math.max(0, len - d) * .8 + 3, dirx = (at[0] - hand[0]) / (d || 1), diry = (at[1] - hand[1]) / (d || 1);
  const flat = at[1] > ZY - 9 && Math.abs(dirx) > .3, ax = flat ? Math.sign(dirx) : dirx, ay = flat ? .12 : diry, ring = [at[0] - ax * 13, at[1] - ay * 13];
  let last = null; const n = Math.max(6, Math.hypot(ring[0] - hand[0], ring[1] - hand[1]) / 1.5 | 0);
  for (let i = 0; i <= n; i++) { const k = i / n, x = mix(hand[0], ring[0], k), y = Math.min(ZY - 2, mix(hand[1], ring[1], k) + Math.sin(k * Math.PI) * sag); const X = Math.round(x), Y = Math.round(y); if (last && Math.abs(last[0] - X) + Math.abs(last[1] - Y) < 2) continue; const odd = (last ? last[2] : 0) + 1; if (odd % 3 === 0) p.rect(X, Y, 1, 1, B1); else p.rect(X, Y, 2, 2, odd % 3 === 1 ? B3 : B2); last = [X, Y, odd]; }
  p.limb(...ring, ...at, 1.8, 3, B1); p.disc(...at, 6.4, B1); p.disc(at[0] - .6, at[1] - 1, 5.2, B2); p.disc(at[0] - 1.8, at[1] - 2.4, 2, B3); p.px(at[0] - 3, at[1] - 4, B5); p.limb(at[0] + ax * 6, at[1] + ay * 6, at[0] + ax * 9, at[1] + ay * 9, 3, 1.6, B1);
  p.line(at[0] - ay * 5 - ax * 2, at[1] + ax * 5 - ay * 2, at[0] + ay * 5 - ax * 2, at[1] - ax * 5 - ay * 2, W4); p.disc(...ring, 2.2, W4); p.px(...ring, P1); // bronzový prstenec, kus původního zvonu
}
function drawZvon(v) {
  const raw = flinch(zvonPose(v), { ...zvonPose(v), x: -4, lean: -9, hem: 9, head: -3, hb: [22, -46] }, v), q = { ...raw, hem: raw.hem + (v.sway || 0) * .7 }, p = zb; p.clear(); zc.clear();
  const x = ZX + q.x, sx = x + q.lean, sy = ZY - 47 + q.dip, wy = ZY - 27 + q.dip * .8, hemY = ZY - 4;
  const leg = (f, o) => { const X = ZX + f[0], Y = ZY + f[1] - 2, k = ik(x + o, ZY - 17 + q.dip * .5, X, Y, 8.4, 8.4, 1); p.limb(x + o, ZY - 17 + q.dip * .5, ...k, 4, 3.4, P1); p.limb(...k, X, Y, 3.4, 3, W1); p.rect(Math.round(X) - 4, Math.round(Y) - 1, 11, 4, W2); p.rect(Math.round(X) - 4, Math.round(Y) + 2, 11, 1, P1); p.rect(Math.round(X) + 4, Math.round(Y) - 1, 3, 2, B1); };
  leg(q.b, -5); 
  const hb = [ZX + q.hb[0], ZY + q.hb[1]], kb = ik(sx + 11, sy + 4, ...hb, 12, 12, -1);
  p.limb(sx + 11, sy + 4, ...kb, 5.4, 4.6, P2); p.limb(...kb, ...hb, 4.6, 4, P2); p.disc(...hb, 3.6, S2);
  const kick = q.f[1] < -4; if (!kick) leg(q.f, 5);
  // plášť jako zvon: rovná ramena, břicho, rozevřený lem s bronzovým pásem
  const L = x - 21 + q.hem, R = x + 20 + q.hem * .5, prof = k => k < .5 ? mix(13, 12.5, k * 2) : 12.5 + 8 * ((k - .5) * 2) ** 2.2;
  for (let y = Math.round(sy); y <= hemY; y++) {
    const k = (y - sy) / (hemY - sy), cx = mix(sx, x, Math.min(1, k * 1.6)) + q.hem * k * k * .8, w = prof(k) + (k > .9 ? 1 : 0), top = k < .06 ? (1 - k / .06) * 3 : 0;
    for (let i = Math.round(-w + top); i <= w - top; i++) {
      const u = i / w, fold = Math.sin(u * 7 + k * 2.4 + q.hem * .25), open = i > 1 && i < 2 + k * 9; let c = u < -.62 ? P2 : u > .78 ? P5 : fold > .72 && k > .3 ? P4 : fold < -.8 && k > .3 ? P2 : P3;
      if (open) c = k < .42 ? (i < 4 ? B3 : B2) : k < .5 ? W4 : i < 3 ? P1 : V1;
      const band = hemY - y; if (band < 6 && !open) c = band === 5 ? P1 : band === 4 ? W5 : band === 0 ? W1 : (Math.round(i + 60) % 7 < 2 ? W2 : u < -.5 ? W3 : W4);
      p.px(cx + i, y, c);
    }
  }
  if (kick) { leg(q.f, 4); const X = Math.round(ZX + q.f[0]), Y = Math.round(ZY + q.f[1]); p.limb(x + 5, ZY - 18, X - 4, Y - 1, 5, 4.4, P1); p.limb(x + 5, ZY - 18, X - 4, Y - 1, 4, 3.4, V2); p.rect(X - 6, Y - 6, 11, 10, P1); p.rect(X - 5, Y - 5, 9, 8, W3); p.rect(X - 5, Y - 5, 9, 2, W4); p.rect(X + 4, Y - 11, 6, 17, P1); p.rect(X + 4, Y - 10, 4, 15, W2); p.rect(X + 4, Y - 10, 1, 15, W4); for (let i = 0; i < 4; i++) p.rect(X + 8, Y - 9 + i * 4, 2, 2, B2); }
  p.rect(Math.round(x + 1), Math.round(wy + 1), 6, 4, W5); p.rect(Math.round(x + 2), Math.round(wy + 2), 3, 2, P1);
  for (let i = -13; i <= 13; i += 2) { const h = 3 + (i * i % 3); p.disc(sx + i, sy + 1 + Math.abs(i) * .22, h * .75 + .8, i < -4 ? B1 : i & 2 ? B2 : B3); p.px(sx + i, sy + h + 1, B1); } // kožešinový límec
  const hx = Math.round(sx + q.lean * .3) - 5, hy = Math.round(sy + q.head) - 13;
  p.stamp(ZHEAD, hx, hy, { s: S1, S: S2, 4: S3, k: P2, e: B5, n: S1, b: B1, l: B2 });
  p.outline(P1);
  const h = [ZX + q.h[0], ZY + q.h[1]], ks = ik(sx - 11, sy + 4, ...h, 13, 13, -1), c = heart(q, v), H = [ZX + c[0], ZY + c[1]];
  const an = { haymaker: 'srdce', cross: 'rozmach', jab: 'kopanec', zvon: 'uder_na_zvon', charge: 'retez' }[v.anim] || v.anim, hv = u => { const m = heart(zvonPose(u), u); return [ZX + m[0], ZY + m[1]]; };
  if (an === 'kopanec') trail(p, u => { const z = zvonPose(u); return [ZX + z.f[0] + 5, ZY + z.f[1] - 2]; }, v, 7);
  else if (an === 'retez') trail(p, hv, v, 6.6, .3, .08); else if (['srdce', 'rozmach', 'uder_na_zvon'].includes(an)) trail(p, hv, v, 8, an === 'rozmach' ? .8 : .6, .14);
  if (v.phase === 'startup' && (an === 'retez' || an === 'uder_na_zvon') && v.progress > .2) { let last = null; for (let i = 0; i <= 12; i++) { const o = { ...v, progress: Math.max(.13, v.progress - (12 - i) * .013) }, c = hv(o); if (last) p.limb(...last, ...c, i * .28, i * .28, i < 7 ? B2 : B3); last = c; } } // kruh, který opisuje
  if (v.fx !== false) {
    if (an === 'rozmach' && v.phase === 'startup' && v.progress > .35) for (let i = 0; i < 7; i++) { const k = (v.t * 4 + i / 7) % 1; p.rect(H[0] + 6 + k * 16, ZY - 2 - Math.sin(k * 3) * (3 + i * 1.4), 2, 1, i & 1 ? F4 : F3); } // srdce křeše o zem
    if (an === 'srdce' && (v.phase === 'recovery' && v.progress < .7 || v.phase === 'active' && v.progress > .5)) { for (const [x, y] of [[-15, 1], [15, 2], [-9, 4], [10, 5], [0, 6]]) p.line(H[0] + x * .3, ZY, H[0] + x, ZY + y, P1); for (let i = -2; i < 3; i++) p.poly([[H[0] + i * 5 - 3, ZY + 1], [H[0] + i * 5 + i, ZY - 6 + Math.abs(i) * 1.6], [H[0] + i * 5 + 3, ZY + 1]], i & 1 ? W3 : W2); } // rozlomená zem
  }
  drawHeart(zc, h, H, q.len); zc.outline(P1);
  const armOn = (r, cols) => { p.limb(sx - 11, sy + 4, ...ks, 5.6 + r, 4.8 + r, cols[0]); p.limb(...ks, ...h, 4.8 + r, 4 + r, cols[0]); p.disc(...h, 3.8 + r, cols[1]); };
  armOn(1, [P1, P1]); armOn(0, [P3, S2]); p.limb(sx - 12, sy + 3, ks[0] - 1, ks[1] - 1, 2, 1.5, P4); const cu = [mix(ks[0], h[0], .72), mix(ks[1], h[1], .72)]; p.disc(...cu, 4.4, W3); p.disc(cu[0] - .5, cu[1] - .5, 3, W4); p.disc(h[0], h[1], 3.8, S2); p.disc(h[0] - 1, h[1] - 1, 1.8, S3);
  zc.blit(p, 0, 0); if (an === 'kopanec') glint(p, ZX + q.f[0] + 4, ZY + q.f[1] - 2, v); else if (ZT[an] || an === 'retez' || an === 'uder_na_zvon') glint(p, ...H, v);
  p.rect(Math.round(h[0]) - 2, Math.round(h[1]), 4, 2, B3); p.px(h[0], h[1], P1);
  return { buf: p, ox: ZX, oy: ZY };
}

// ============ Důra: široká ramena, kabát přes ramena, chybí jí dva prsty ============
const db = new Pix(72, 64), DX = 32, DY = 56;
const DHEAD = ['....hhhh..', '..hhHHhhh.', '.hhHHhhhhh', 'hhhhhsSSh.', 'hh.hsSkSk.', '...hsSSSS.', '....sSSnn.', '....sSkkS.', '.....sSS..'];
function drawDura(v) { // anim: sit | idle | walk | point | throw
  const p = db; p.clear(); const s = Math.sin(v.t * 1.9) > 0 ? 1 : 0, sit = v.anim === 'sit', hy = DY - (sit ? 15 : 15) + 0, sy = hy - 13 + s, x = DX;
  if (sit) { barrelTop(p, x - 9, DY - 14); }
  const leg = (kx, fx, c) => { p.limb(x + (sit ? 0 : kx * .4), hy, x + kx, sit ? hy + 1 : hy + 7, 3, 2.6, c); p.limb(x + kx, sit ? hy + 1 : hy + 7, x + fx, DY - 2, 2.6, 2, c); p.rect(x + fx - 2, DY - 3, 7, 3, W1); };
  if (v.anim === 'walk') { const c = (v.stride || 0) / 30; for (const [o, col] of [[.5, V1], [0, V2]]) { const [fx, fy] = foot(c + o, 7, 4, .56), X = x + fx, Y = DY - 2 + fy, q = ik(x, hy, X, Y, 7.4, 7.4, 1); p.limb(x, hy, ...q, 3, 2.6, col); p.limb(...q, X, Y, 2.6, 2, col); p.rect(X - 2, Y - 1, 7, 3, W1); } }
  else { leg(sit ? 9 : -4, sit ? 8 : -5, V1); leg(sit ? 12 : 4, sit ? 13 : 4, V2); }
  p.poly([[x - 7, sy + 1], [x + 7, sy], [x + 6, hy + 2], [x - 5, hy + 2]], B3); p.poly([[x + 3, sy], [x + 7, sy], [x + 6, hy + 2], [x + 3, hy + 2]], B4); p.rect(x - 5, hy, 12, 2, W2);
  const arm = v.anim === 'point' ? [x + 21, sy - 1] : v.anim === 'throw' ? (v.progress < .5 ? [x - 9, sy - 10] : [x + 20, sy + 2]) : sit ? [x + 11, hy - 1] : [x + 6, sy + 9];
  const k = ik(x + 6, sy + 4, ...arm, 8.4, 8.4, v.anim === 'throw' ? 1 : -1);
  p.poly([[x - 12, sy + 4], [x - 9, sy], [x - 1, sy - 2], [x + 1, sy + 2], [x - 1, hy + 6], [x - 12, hy + 7 + s], [x - 14, hy + 5]], W2); p.poly([[x - 12, sy + 4], [x - 9, sy], [x - 7, sy + 1], [x - 9, hy + 6], [x - 13, hy + 6]], W1); // kabát přes ramena
  p.poly([[x + 5, sy - 1], [x + 10, sy + 1], [x + 12, sy + 5], [x + 11, hy + 5], [x + 8, hy + 5], [x + 7, sy + 5]], W3); p.line(x - 8, sy, x + 1, sy - 2, W4); p.line(x + 6, sy - 1, x + 10, sy + 1, W5); p.limb(x - 13, sy + 7, x - 14, hy + 3, 2, 1.8, W2); // prázdný rukáv
  p.limb(x + 6, sy + 4, ...k, 2.6, 2.2, B4); p.limb(...k, ...arm, 2, 1.7, S3); p.disc(...arm, 2, S3);
  if (v.anim === 'point') { p.rect(arm[0] + 1, arm[1] - 1, 4, 1, S3); p.px(arm[0] + 1, arm[1] + 1, S2); } // ukazuje jediným zbylým prstem
  if (v.anim === 'throw' && v.progress < .5) p.disc(arm[0], arm[1] - 4, 3, P5);
  p.stamp(DHEAD, x - 5, sy - 10, { h: B1, H: B2, s: S2, S: S3, k: P1, n: S2 }); p.disc(x - 5, sy - 9, 2.2, B1); p.px(x + 4, sy - 5, S1); // drdol a jizva
  p.outline(P1); return { buf: p, ox: DX, oy: DY };
}
function barrelTop(p, x, y) { for (let j = 0; j < 14; j++) for (let i = 0; i < 18; i++) p.px(x + i, y + j, j === 3 || j === 10 ? B1 : i < 2 ? W4 : i > 13 ? W2 : i % 4 === 0 ? W2 : W3); p.rect(x, y, 18, 1, W5); }

// ============ Cvrček: drobný, čepice větší než hlava, pořád se ohlíží ============
const cb = new Pix(40, 48), CX = 18, CY = 42;
function drawCvrcek(v) { // anim: idle | whisper
  const p = cb; p.clear(); const g = Math.floor(v.t * .9) % 4, look = v.look ?? [1, -1, 1, 1][g], w = v.anim === 'whisper', lean = w ? 3 : 0, b = Math.sin(v.t * 5) > .6 ? 1 : 0, x = CX, sy = CY - 15 + b;
  p.limb(x - 2, CY - 8, x - 3, CY - 2, 1.8, 1.4, W2); p.limb(x + 2, CY - 8, x + 3, CY - 2, 1.8, 1.4, W3); p.rect(x - 5, CY - 2, 5, 2, P1); p.rect(x + 1, CY - 2, 5, 2, P1);
  p.poly([[x - 4 + lean, sy], [x + 4 + lean, sy], [x + 5, CY - 6], [x - 5, CY - 6]], V3); p.poly([[x - 4 + lean, sy], [x - 1 + lean, sy], [x - 2, CY - 6], [x - 5, CY - 6]], V2); p.rect(x + 1, sy + 4, 2, 2, W5); p.line(x - 4 + lean, sy + 1, x + 4 + lean, sy + 1, P4, 2); // šátek
  const hand = w ? [x + 9, sy - 4] : [x + 3 + (g & 1) * 2, sy + 6]; p.limb(x + 3 + lean, sy + 2, ...hand, 1.5, 1.2, V3); p.disc(...hand, 1.5, S3); if (!w) { p.px(hand[0] + 1, hand[1] - 2 - (v.t * 6 % 4 | 0), W5); } // cvrnká mincí
  const hx = x - 4 + lean + (look > 0 ? 1 : -1), hy = sy - 8; p.rect(hx, hy + 1, 8, 7, S3); p.rect(look > 0 ? hx : hx + 6, hy + 1, 2, 7, S2); p.px(look > 0 ? hx + 4 : hx + 1, hy + 4, P1); p.px(look > 0 ? hx + 7 : hx + 4, hy + 4, P1); p.px(look > 0 ? hx + 6 : hx + 2, hy + 6, S1);
  p.poly([[hx - 4, hy + 2], [hx - 3, hy - 4], [hx + 2, hy - 7], [hx + 9, hy - 6], [hx + 12, hy - 1], [hx + 11, hy + 2]], W3); p.poly([[hx - 4, hy + 2], [hx - 3, hy - 4], [hx + 1, hy - 5], [hx, hy + 2]], W2); p.line(hx + 1, hy - 6, hx + 8, hy - 5, W4); p.rect(look > 0 ? hx + 4 : hx - 7, hy + 2, 11, 2, W2); p.rect(hx + 3, hy - 8, 2, 2, W5); // čepice
  p.outline(P1); return { buf: p, ox: CX, oy: CY };
}

// ============ Starosta: slaměný panák s řetězem z bramborové slupky ============
const sb = new Pix(48, 52), SX = 24, SY = 48;
function drawStarosta(v) {
  const p = sb; p.clear(); const a = v.anim === 'hurt' || v.anim === 'stagger' ? Math.sin(v.t * 26) * .25 * Math.exp(-v.t * 4) : Math.sin(v.t) * .01, R = (x, y) => [SX + x - y * Math.sin(a), SY + y];
  p.limb(SX, SY, ...R(0, -16), 1.6, 1.6, W2); p.limb(...R(-13, -24), ...R(13, -24), 1.5, 1.5, W3); p.poly([R(-7, -27), R(7, -27), R(8, -13), R(-8, -13)], W5); for (let i = -7; i < 8; i += 2) { p.line(...R(i, -26), ...R(i * 1.1, -12 + (i & 3)), i % 4 ? W4 : W3); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.line(...R(s * 12, -24), ...R(s * 16, -27 + i * 2), W5); p.line(...R(-8, -19), ...R(8, -19), W2); p.disc(...R(0, -33), 6, W5); p.line(...R(-4, -30), ...R(3, -28), W3); p.px(...R(2, -34), P1); p.px(...R(3, -33), P1); p.px(...R(-2, -34), P1); p.px(...R(-3, -33), P1);
  p.rect(...R(-7, -40).map(Math.round), 14, 2, P2); p.rect(...R(-4, -46).map(Math.round), 9, 6, P2); p.rect(...R(-4, -42).map(Math.round), 9, 1, W4); for (let i = 0; i <= 12; i++) { const k = i / 12, q = R(-6 + k * 12, -26 + Math.sin(k * Math.PI) * 7); p.rect(Math.round(q[0]), Math.round(q[1]), 2, i % 3 ? 1 : 2, i % 2 ? W3 : S2); }
  p.outline(P1); return { buf: p, ox: SX, oy: SY };
}
const kb0 = new Pix(36, 34), vb0 = new Pix(44, 40);

// Pád na zem: celý obrázek se položí o 90 stupňů, bez rozmazání
const rot = new Pix(120, 120);
export function layDown(d) { rot.clear(); const { buf: b, ox, oy } = d; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.d[y * b.w + x]; if (c) rot.px(60 + (y - oy) + 14, 60 - (x - ox), c); } let low = 0; for (let i = rot.d.length - 1; i >= 0; i--) if (rot.d[i]) { low = i / 120 | 0; break; } return { buf: rot, ox: 60, oy: low }; }

// Lapkové z mostu: stavba těla a údery Jíry a Vrány, vlastní šaty a silueta.
function klinWear(p, sx, sy, x, y, hx, hy) { // kožená vesta, šátek přes ústa, čepice až k očím
  p.poly([[sx - 11, sy + 2], [sx - 4, sy - 1], [sx - 1, sy + 9], [x - 1, y + 1], [x - 10, y + 1]], W2); p.poly([[sx + 4, sy - 1], [sx + 11, sy + 3], [x + 10, y + 1], [x + 5, y + 1]], W2);
  p.line(sx - 4, sy, x - 1, y, W4); p.line(sx + 4, sy, x + 5, y, W4); for (let i = 0; i < 3; i++) p.px(sx - 5, sy + 4 + i * 4, B3);
  p.rect(hx, hy - 2, 9, 5, V2); p.rect(hx, hy + 2, 9, 1, V4); p.disc(hx + 1, hy - 3, 2, V3); p.poly([[hx + 1, hy + 5], [hx + 9, hy + 5], [hx + 6, hy + 10], [hx + 2, hy + 9]], P4); p.line(hx + 1, hy + 5, hx + 8, hy + 5, P5);
}
function sojkaWear(p, X, Y, q, t) { // špičatá kapuce s modrým pírkem a dlouhý cop místo rozcuchu
  p.poly([[X, Y + 7], [X - 1, Y + 1], [X - 5, Y - 3], [X + 4, Y - 2], [X + 9, Y + 3], [X + 6, Y + 3], [X + 4, Y + 7]], W3); p.line(X + 9, Y + 3, X + 5, Y + 7, W5); p.line(X - 5, Y - 3, X + 4, Y - 2, W4);
  const w = Math.sin(t * 5) * 1.5; p.limb(X + 1, Y - 1, X - 6 - q.fly * .4, Y - 8 + w, 1.8, .7, A2); p.line(X + 1, Y - 1, X - 5 - q.fly * .4, Y - 7 + w, B5);
}
const JAY = new Map([[A1, W2], [P3, W3], [P4, W4]]);
const dyed = map => v => { const d = drawVranaFight(v), b = d.buf.d; for (let i = 0; i < b.length; i++) b[i] = map.get(b[i]) ?? b[i]; return d; }, drawSojka = dyed(JAY);

const DRAW = { ...soldiers(drawJira, drawVranaFight, drawRytir), ...ARENA, povest: drawPovest, kdozvoni: drawKdoZvoni, brus: drawBrus, olovnice: drawOlovnice, zrizenec: drawJira, stehovak: drawJira, meric: dyed(DYE.meric), ...TEACHERS, ...MONSTERS, ...BANDITS, vorar: drawVorar, jiskra: drawJiskra, rytir: drawRytir, stitNaZemi: drawDroppedShield, klin: drawJira, sojka: drawSojka, soudek: drawJira, mnisek: drawJira, udice: dyed(DYE.udice), lasicka: dyed(DYE.lasicka), cechy_rafa: drawJira, cechy_radim: drawJira, cechy_vesna: dyed(DYE.cechy_vesna), cechy_kalina: dyed(DYE.cechy_kalina), cechy_livie: dyed(DYE.cechy_livie), jira: drawJira, brawler: drawJira, vrana: drawVranaFight, zvon: drawZvon, dura: drawDura, cvrcek: drawCvrcek, dummy: drawStarosta, starosta: drawStarosta,
  kvicala: v => { drawKvicala(kb0, v.t, v.look || -1); return { buf: kb0, ox: 18, oy: 31 }; },
  vranaKul: v => { drawVrana(vb0, v.t, v.look || 1, false); return { buf: vb0, ox: 20, oy: 26 }; } };
const FALLS_OWN_WAY = new Set(['zvon', 'sliz', 'slizek', 'sliz_jantar', 'rudozrout', 'hejkal', 'mura', 'kostlivec', 'netopyr', 'mimik', 'pavouk', 'golem', 'obr', 'bedlak', 'baba', 'krtek', 'san', 'kralovna', 'plamen']);
export const FOES = Object.keys(DRAW);
/** Vůdce smečky má za zády praporek, aby ho bylo poznat z dálky. */
function pennant({ buf: b, ox, oy }, v) {
  const h = v.h ?? 28, x = ox - Math.max(8, (v.w ?? 14) * .5 + 3), y = Math.max(3, oy - h - 20), wave = i => Math.round(Math.sin(v.t * 7 - i * .7) * 1.4), put = (X, Y, c) => { if (!b.get(X | 0, Y | 0)) b.px(X, Y, c); };
  for (let j = y; j < oy - h * .4; j++) { put(x, j, C.W4); put(x - 1, j, C.P1); put(x + 1, j, C.P1); }
  for (let i = 0; i < 15; i++) { const n = 9 - (i > 9 ? Math.abs(i % 2) + 1 : 0); for (let j = -1; j <= n; j++) put(x - 2 - i, y + 1 + j + wave(i), j < 0 || j === n || i === 14 ? C.P1 : j === 4 && i % 3 ? C.P2 : j < 3 ? C.F3 : C.F2); }
  b.px(x, y - 1, C.B5); b.px(x, y - 2, C.P1);
}
/** Hlubší patra mají vlastní barvy: led ve sluji, žár v hlubině, hniloba pod kořeny. Přebarvuje jen srst, kámen a látku, nikdy hrdinovu červenou ani zeleň magie. */
const TINTS = Object.fromEntries(Object.entries({
  led: { V1: 'A1', V2: 'A1', V3: 'A2', V4: 'A3', B1: 'A1', B2: 'A2', B3: 'A3', W2: 'P3', W3: 'P4', P3: 'A1', P4: 'A2', F2: 'A3', F3: 'A4' },
  zar: { V1: 'P1', V2: 'P2', V3: 'F1', V4: 'F2', B1: 'P2', B2: 'P3', B3: 'W3', A2: 'F2', A3: 'F3', A4: 'F4', W2: 'P2', W4: 'F2', F1: 'P3', S2: 'F1' },
  hniloba: { B2: 'V2', B3: 'V4', B4: 'V5', P3: 'V1', P4: 'V3', W2: 'V1', W3: 'V2', F1: 'V1', F2: 'V3', F3: 'V5', S1: 'V1', S2: 'V3' },
}).map(([k, m]) => [k, new Map(Object.entries(m).map(([a, b]) => [C[a], C[b]]))]));
function dye(b, map) { const d = b.d; if (map) for (let i = 0; i < d.length; i++) { const c = map.get(d[i]); if (c !== undefined) d[i] = c; } }
export function drawFoe(kind, v) {
  const d = DRAW[kind](v); if (v.tint) dye(d.buf, TINTS[v.tint]); if (v.leader && v.anim !== 'dead') pennant(d, v); return v.anim === 'dead' && !FALLS_OWN_WAY.has(kind) && v.t > .16 ? layDown(d) : d;
}
