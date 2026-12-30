// Kdo žije v dolech: netopýr, Truhlík, Zasypaný havíř, drúzový pavouk, golem s výdřevou, Bedlák a ork s rozcestníkem.
// Rampouchový obr a Bedlí bába jsou větší příbuzní golema a Bedláka: tatáž kostra, jiné tělo.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, mix, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3, A4, D1, F1, F2, F3, F4 } = C;
const wave = (t, f) => Math.sin(t * f), R = Math.round, pained = v => v.anim === 'hurt' || v.flinch > .3;
export function bend(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r, r - .4, c1); p.limb(...k, x1, y1, r - .4, r - .7, c2); return k; }
/** Póza útoku. Druhá a další rána téhož útoku začíná tam, kde skončila předchozí. */
export function moved(I, T, v) { const name = v.anim.replace(/\d$/, ''), q = T[name]; return q ? track(name === v.anim ? I : q.a[q.a.length - 1][1], q, v) : I; }
export const base = v => v.anim.replace(/\d$/, '');
/** Kameny a prach od nohou. */
export const grit = (p, x, y, v, n = 8, c = [W4, B2]) => { if (v.fx !== false) for (let i = 0; i < n; i++) { const u = (v.t * 2.2 + i / n) % 1; p.rect(x + (i % 2 ? 1 : -1) * (5 + u * 16), y - 1 - Math.sin(u * 3) * (3 + i), 2, 2, c[i & 1]); } };

// ============ Netopýr: skoro samé uši. Je slepý, tak poslouchá ============
const nb = new Pix(110, 96), NX = 54, NY = 66;
const N = o => ({ x: 0, dy: -8, up: .3, open: 1, tilt: 0, gape: 0, ear: 0, ...o });
const NT = {
  nalet: { s: [[.35, N({ x: -3, dy: -14, up: 1, tilt: -.5, ear: 2 }), 'snap'], [1, N({ x: -5, dy: -16, up: 1.15, tilt: -.7, gape: .7, ear: 3 })]], a: [[1, N({ x: 2, dy: -8, up: .9, open: .35, tilt: .7, gape: 1, ear: -4 }), 'snap']], r: [[.5, N({ dy: -4, up: -.3, tilt: .2, ear: -3 })]] },
  pisk: { s: [[.4, N({ x: -2, dy: -10, up: -.7, open: .7, tilt: -.2, ear: -2 }), 'snap'], [1, N({ x: -4, dy: -11, up: -.9, open: .6, tilt: -.35, gape: .3, ear: 5 })]], a: [[1, N({ x: 3, dy: -9, up: .5, open: 1.2, tilt: .1, gape: 1.4, ear: 5 }), 'snap']], r: [[.5, N({ x: 2, up: .2, gape: .5, ear: 2 })]] },
};
function batPose(v) {
  const f = wave(v.t, v.anim === 'run' ? 30 : 21), I = N({ up: .1 + f * .8, dy: -9 - f * 1.5, tilt: v.anim === 'run' ? .3 : 0, ear: wave(v.t, 2.6) > .6 ? 2 : 0 });
  if (v.anim === 'hurt') return N({ x: -3, up: .9, open: .7, tilt: -.8, gape: 1, ear: -5 });
  if (v.anim === 'stagger') return N({ dy: -4, up: -.2 + wave(v.t, 24) * .1, tilt: .3, gape: .5, ear: -5 });
  if (v.anim === 'dead') { const k = Math.min(1, v.t / .3); return N({ dy: mix(-8, -3, k), up: mix(.8, -.1, k), tilt: .3, ear: -6 }); }
  return moved(I, NT, v);
}
function drawBat(v) {
  const p = nb, q = flinch(batPose(v), N({ x: -3, up: .9, open: .7, tilt: -.8, gape: 1, ear: -5 }), v); p.clear(); const x = NX + q.x, y = NY + q.dy, co = Math.cos(q.tilt), si = Math.sin(q.tilt);
  const wing = (side, c, m) => { // tři prsty a blána mezi nimi
    const th = mix(2.05, .35, (q.up + 1) / 2), L = 21 * (.55 + q.open * .45), at = (a, l) => [x + side * Math.sin(a) * l, Math.min(NY - 1, y - 2 - Math.cos(a) * l)], tips = [0, .42, .85, 1.25].map((o, i) => at(th + o * q.open, L * (1 - i * .13)));
    const pts = [[x, y - 3]]; tips.forEach((t, i) => { pts.push(t); if (i < 3) pts.push(at(th + (i + .5) * .42 * q.open, L * (.62 - i * .06))); }); pts.push([x, y + 4]); p.poly(pts, m); for (const t of tips) p.line(x, y - 2, ...t, c); p.px(...tips[0], B4);
  };
  wing(1, P3, P2); wing(-1, P5, P4);
  for (const o of [-2, 1]) p.line(x + o, y + 4, x + o - 1, Math.min(NY - 1, y + 8), P1);
  p.disc(x, y, 5.4, W2); p.disc(x + 1, y - 1, 4, W3); for (let i = 0; i < 5; i++) p.px(x - 2 + i, y + 2 + i % 2, W5);
  const hx = x + co * 5, hy = y - 4 + si * 5; for (const [o, c, m] of [[-3, W2, D1], [2, W3, D1]]) { const t = [hx + o * 2.2 - q.ear * .6, hy - 14 + Math.abs(q.ear) * .7]; p.poly([[hx + o - 3, hy - 1], [t[0] - 2, t[1]], [t[0] + 2, t[1] + 1], [hx + o + 3, hy - 1]], c); p.line(hx + o, hy - 3, t[0], t[1] + 3, m, 2); }
  p.disc(hx, hy, 4, W3); p.disc(hx + 2.5, hy + 1, 2.4, W4); p.px(hx + 4, hy, P1); p.line(hx - 1, hy - 1, hx + 1, hy - 1, P1); if (q.gape > .2) { p.disc(hx + 3, hy + 3, 1 + q.gape * 1.6, P1); p.px(hx + 2, hy + 2, B5); p.px(hx + 4, hy + 2, B5); }
  p.outline(P1); if (NT[v.anim]) glint(p, hx + 5, hy + 1, v); if (v.anim === 'nalet' && v.phase === 'active' && v.fx !== false) for (let i = 0; i < 3; i++) p.line(x - 9 - i * 4, y - 10 + i * 4, x - 18 - i * 5, y - 20 + i * 4, B4);
  return { buf: p, ox: NX, oy: NY };
}

// ============ Truhlík: truhla, které narostly čtyři ruce. Vypadá jako poklad, dokud nejdeš blízko ============
const tb = new Pix(210, 104), TX = 84, TY = 84;
// lid = otevření víka, h = výška nad zemí, tg = jazyk 0..1
const M = o => ({ x: 0, h: 6, lid: .12, tilt: 0, tg: 0, eye: 1, ...o });
const MT = {
  klapnuti: { s: [[.45, M({ x: -6, h: 9, lid: 1.5, tilt: -.25 }), 'snap'], [1, M({ x: -9, h: 11, lid: 1.9, tilt: -.38 })]], a: [[.5, M({ x: 8, h: 6, lid: .5, tilt: .15 }), 'lin'], [1, M({ x: 9, h: 5, lid: 0, tilt: .12 })]], r: [[.4, M({ x: 7, h: 3, lid: 0, tilt: .06, eye: .5 })]] },
  jazyk: { s: [[.4, M({ x: -5, h: 3, lid: .3, tilt: .12 }), 'snap'], [1, M({ x: -9, h: 2, lid: .8, tilt: .16, tg: .08 })]], a: [[.35, M({ x: 3, h: 4, lid: 1, tg: 1 }), 'snap'], [1, M({ x: 3, h: 4, lid: 1, tg: 1 })]], r: [[.35, M({ x: 1, h: 4, lid: .7, tg: .4 })]] },
  mince: { s: [[.5, M({ x: -3, h: 8, lid: .02, tilt: -.5 }), 'snap'], [1, M({ x: -5, h: 9, lid: .05, tilt: -.62 })]], a: [[1, M({ x: 3, h: 7, lid: 1.2, tilt: -.1 }), 'snap']], r: [[.5, M({ x: 2, h: 5, lid: .4 })]] },
};
function boxPose(v) {
  const s = wave(v.t, 4) > 0 ? 1 : 0, I = M({ h: 6 + s, lid: .14 + (wave(v.t, 2.2) > .7 ? .2 : 0) });
  switch (v.anim) {
    case 'sleep': return M({ h: 0, lid: v.t % 5 > 4.7 ? .1 : 0, eye: 0 });
    case 'walk': case 'run': { const c = (v.stride || 0) / 20; return M({ h: 6 + Math.abs(Math.sin(c * TAU)) * 4, lid: .15 + Math.abs(Math.cos(c * TAU)) * (v.anim === 'run' ? .5 : .2), tilt: Math.sin(c * TAU) * .08 }); }
    case 'jump': case 'fall': return M({ h: 9, lid: .8 }); case 'hurt': return M({ x: -4, h: 5, lid: .9, tilt: -.2 });
    case 'stagger': { const w = wave(v.t, 7); return M({ x: w * 2, h: 2, lid: 1.2, tilt: w * .08, tg: .12, eye: .5 }); }
    case 'dead': { const k = Math.min(1, v.t / .3); return M({ h: mix(5, 0, k), lid: 1.8 * k, tg: .15, eye: 0 }); }
  } return moved(I, MT, v);
}
function drawMimic(v) {
  const p = tb, q = flinch(boxPose(v), M({ x: -4, h: 5, lid: .9, tilt: -.2 }), v); p.clear(); const co = Math.cos(q.tilt), si = Math.sin(q.tilt), O = [TX + q.x, TY - 1 - q.h], T = (x, y) => [O[0] + x * co - y * si, O[1] + x * si + y * co];
  const hand = (x, i, dark) => { if (q.h < 1.5) return; const [X, Y] = T(x, -1), s = v.anim === 'walk' || v.anim === 'run' ? foot((v.stride || 0) / 20 + i * .27, 5, 4, .5) : [0, 0], fx = TX + q.x + x * 1.15 + s[0], fy = TY - 2 + s[1]; p.limb(X, Y, fx, fy, 2, 1.6, dark ? S1 : S2); for (let k = 0; k < 3; k++) p.px(fx - 1 + k * 2, TY - 1 + s[1], dark ? S2 : S3); };
  hand(-9, 0, true); hand(7, 1, true);
  const inside = T(0, -11), a = -q.lid; // víko se otáčí kolem zadní hrany
  const H = T(-12, -11), la = q.tilt + a, lc = Math.cos(la), ls = Math.sin(la), U = (x, y) => [H[0] + x * lc - y * ls, H[1] + x * ls + y * lc];
  if (q.lid > .05) { p.poly([T(-11, -9), T(12, -9), U(24, 0), U(1, 0)], P2); p.poly([T(-9, -9), T(11, -9), U(20, 0)], P1); if (q.eye > .2) for (const o of [9, 15]) { const e = U(o, 2.5 + q.lid); p.disc(...e, 1.8, F2); p.px(R(e[0]), R(e[1]), F4); } }
  if (q.tg > .03) { const s = T(8, -10), len = 78 * q.tg, n = Math.max(3, R(len / 3)); for (let i = 0; i <= n; i++) { const u = i / n, X = s[0] + u * len, Y = s[1] - Math.sin(u * 3.1) * 3 + wave(v.t * 20 + i, 1) * .5 + u * (TY - 13 - s[1]); p.disc(X, Y, 2.6 + (i === n ? 1.6 : 0), D1); p.px(X, Y - 1, S3); } }
  p.poly([T(-12, 0), T(12, 0), T(13, -11), T(-13, -11)], W2); p.poly([T(-11, -1), T(11, -1), T(12, -10), T(-12, -10)], W3); for (const y of [-4, -7]) p.line(...T(-12, y), ...T(12, y), W2); for (const x of [-9, 7]) { p.poly([T(x, 0), T(x + 3, 0), T(x + 3, -11), T(x, -11)], B1); p.line(...T(x + 1, 0), ...T(x + 1, -11), B3); }
  p.poly([U(0, 0), U(25, 0), U(24, -5), U(19, -8), U(5, -8), U(1, -5)], W2); p.poly([U(1, -1), U(24, -1), U(22, -5), U(18, -7), U(6, -7), U(2, -5)], W4); p.line(...U(2, -4), ...U(22, -4), W3); for (const x of [3, 19]) { p.line(...U(x, 0), ...U(x + 1, -7), B1, 2); p.line(...U(x + 1, 0), ...U(x + 2, -7), B3); }
  if (q.lid > .25) for (let i = 0; i < 6; i++) { p.poly([U(3 + i * 4, 0), U(6 + i * 4, 0), U(4.5 + i * 4, 4)], B5); p.poly([T(-10 + i * 4, -11), T(-7 + i * 4, -11), T(-8.5 + i * 4, -15)], B4); }
  const lock = U(24, -1); p.disc(...lock, 2.6, F2); p.disc(lock[0] + .5, lock[1] - .5, 1.4, F4); p.px(...lock, P1); if (q.lid > .7) for (let i = 0; i < 4; i++) { const c = T(-6 + i * 4, -11); p.disc(...c, 1.7, F3); p.px(...c, F4); }
  hand(-5, 2, false); hand(11, 3, false); p.outline(P1);
  const jaw = u => { const z = boxPose(u); return [TX + z.x + 13, TY - 12 - z.h - z.lid * 12]; }; if (v.anim === 'klapnuti') { trail(p, jaw, v, 5); glint(p, ...U(23, 2), v); } if (v.anim === 'jazyk') glint(p, ...T(12, -11), v); if (base(v) === 'mince') glint(p, ...lock, v, v.anim === 'mince' ? .74 : .5);
  return { buf: p, ox: TX, oy: TY };
}

// ============ Zasypaný havíř: zkameněl s krumpáčem v ruce. Kahan na přilbě pořád hoří ============
const hb = new Pix(190, 124), HX = 84, HY = 104;
const H = o => ({ x: 0, hy: -14, lean: 5, f: [6, 0], b: [-6, 0], h: [12, -17], hb: [8, -14], a: -1.1, hd: [0, 0], lamp: 1, ...o });
const HT = {
  krumpac: { s: [[.45, H({ x: -5, hy: -15, lean: -5, f: [9, 0], b: [-10, 0], h: [-3, -45], hb: [-1, -41], a: -2.3, hd: [0, -1] }), 'snap'], [1, H({ x: -7, hy: -14, lean: -8, f: [10, 0], b: [-12, 0], h: [-7, -46], hb: [-4, -42], a: -2.8, hd: [-1, -1] })]], a: [[.45, H({ x: 5, hy: -12, lean: 11, f: [14, 0], b: [-9, 0], h: [21, -31], hb: [16, -28], a: -.3, hd: [2, 1] }), 'lin'], [1, H({ x: 6, hy: -9, lean: 14, f: [14, 0], b: [-9, 0], h: [21, -13], hb: [16, -14], a: .45, hd: [3, 3] })]], r: [[.55, H({ x: 5, hy: -9, lean: 13, f: [13, 0], b: [-8, 0], h: [20, -12], hb: [15, -13], a: .45, hd: [3, 3] })]] },
  podseknuti: { s: [[.45, H({ x: -5, hy: -9, lean: 1, f: [10, 0], b: [-10, 0], h: [-12, -11], hb: [-6, -11], a: 2.95, hd: [2, 2] }), 'snap'], [1, H({ x: -7, hy: -8, lean: 0, f: [11, 0], b: [-12, 0], h: [-16, -10], hb: [-9, -10], a: 3.05, hd: [3, 2] })]], a: [[1, H({ x: 5, hy: -8, lean: 10, f: [14, 0], b: [-10, 0], h: [17, -8], hb: [11, -9], a: .05, hd: [2, 3] }), 'lin']], r: [[.5, H({ x: 5, hy: -9, lean: 9, f: [13, 0], b: [-9, 0], h: [16, -9], hb: [11, -10], a: -.1, hd: [2, 2] })]] },
  kahan: { s: [[.35, H({ hy: -13, lean: 2, h: [-5, -13], hb: [6, -36], a: 2.6, hd: [0, 1] })], [.6, H({ x: -5, hy: -13, lean: -7, f: [9, 0], b: [-10, 0], h: [-9, -11], hb: [-13, -42], a: 2.6, hd: [0, 0], lamp: 2 }), 'snap'], [1, H({ x: -7, hy: -12, lean: -10, f: [10, 0], b: [-12, 0], h: [-11, -11], hb: [-17, -41], a: 2.6, hd: [0, 0], lamp: 2 })]], a: [[1, H({ x: 5, hy: -12, lean: 9, f: [12, 0], b: [-8, 0], h: [-5, -13], hb: [20, -28], a: 2.4, hd: [2, 1], lamp: 0 }), 'lin']], r: [[.7, H({ x: 4, hy: -12, lean: 7, f: [11, 0], b: [-7, 0], h: [2, -13], hb: [14, -19], a: 1.8, hd: [2, 1], lamp: 0 })]] },
};
function minerPose(v) {
  const s = wave(v.t, 2.4) > 0 ? 1 : 0, I = H({ hy: -14 + s, h: [12, -17 + s], hb: [8, -14 + s] }), c = (v.stride || 0) / 26;
  switch (v.anim) {
    case 'walk': case 'run': return H({ hy: -14 + Math.abs(Math.sin(c * TAU)) * 2, lean: v.anim === 'run' ? 9 : 6, f: foot(c, 7, 4, .55), b: foot(c + .5, 7, 4, .55), h: [2, -21], hb: [10 - Math.sin(c * TAU) * 3, -14], a: -2.5, hd: [1, 1] });
    case 'jump': case 'fall': return H({ hy: -16, f: [6, -5], b: [-5, -3], h: [10, -28], hb: [-8, -26], a: -1.6 }); case 'hurt': return H({ x: -4, lean: -6, h: [9, -24], hb: [6, -26], a: -1.8, hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 5); return H({ x: w * 2, hy: -9, lean: 9 + w * 2, h: [14, -14], hb: [12, -11], a: .5, hd: [2, 4] }); } case 'dead': return H({ lean: -4, h: [8, -18], hb: [-6, -15], a: -.6, lamp: 0 });
  } return moved(I, HT, v);
}
function pick(p, x, y, a, L = 19) { const c = Math.cos(a), s = Math.sin(a), t = [x + c * L, y + s * L]; p.line(x - c * 9, y - s * 9, ...t, W3, 2); p.line(x, y, ...t, W4); for (const d of [-1, 1]) { const m = [t[0] - s * 6 * d, t[1] + c * 6 * d], e = [t[0] - s * 12 * d - c * 4, t[1] + c * 12 * d - s * 4]; p.limb(...t, ...m, 2.2, 1.8, B1); p.limb(...m, ...e, 1.8, .7, B2); p.px(...e, B5); } }
function drawMiner(v) {
  const p = hb, q = flinch(minerPose(v), H({ x: -5, lean: -8, h: [8, -25], hb: [5, -27], a: -1.9, hd: [-3, 0] }), v); p.clear();
  const x = HX + q.x, hy = HY + q.hy, sx = x + q.lean, sy = hy - 14, Hf = [x + q.h[0], HY + q.h[1]], Hb = [x + q.hb[0], HY + q.hb[1]]; const leg = (f, c, d) => { const X = HX + f[0], Y = HY + f[1] - 1; bend(p, x, hy, X, Y - 1, 7.6, 1, 3, c, d); p.rect(X - 3, Y - 2, 9, 3, P2); p.rect(X - 3, Y - 2, 6, 1, W2); };
  leg(q.b, B1, B1); bend(p, sx - 3, sy + 4, ...Hb, 9.5, -1, 2.6, B1, B2); p.disc(...Hb, 2.4, B2);
  for (const [o, l, a] of [[-7, 13, -2.4], [-4, 17, -2], [-8, 9, -2.9]]) { const e = [sx + o + Math.cos(a) * l, sy + 5 + Math.sin(a) * l]; p.poly([[sx + o - 3, sy + 3], e, [sx + o + 3, sy + 6]], A2); p.line(sx + o, sy + 4, ...e, A3); p.px(...e, A4); }   // co ho zasypalo, z něj teď roste
  leg(q.f, B2, B1); p.poly([[sx - 8, sy + 2], [sx + 5, sy], [sx + 8, sy + 5], [x + 6, hy + 2], [x - 6, hy + 2]], B2); p.poly([[sx - 8, sy + 2], [sx - 3, sy + 1], [x - 2, hy + 2], [x - 6, hy + 2]], B1); p.poly([[sx - 1, sy + 3], [sx + 6, sy + 3], [x + 6, hy + 4], [x - 1, hy + 5]], W2); p.line(sx, sy, x + 4, hy, W4); p.line(sx - 5, sy + 5, x - 3, hy - 3, P2); p.px(sx + 3, sy + 7, W4); p.line(sx - 6, sy + 8, sx - 2, sy + 11, A3);
  const hx = sx + 3 + q.hd[0], hh = sy - 5 + q.hd[1]; p.disc(hx, hh, 5.2, B2); p.disc(hx + 1.5, hh, 3.6, B3); p.poly([[hx - 2, hh + 2], [hx + 6, hh + 1], [hx + 4, hh + 10], [hx, hh + 8]], B1); p.line(hx + 1, hh + 3, hx + 2, hh + 8, B2); for (const o of [0, 4]) { p.rect(R(hx + o), R(hh) - 1, 2, 2, P1); if (!pained(v) && v.anim !== 'dead') p.px(R(hx + o) + 1, R(hh) - 1, A4); }
  p.poly([[hx - 7, hh - 2], [hx - 6, hh - 7], [hx, hh - 10], [hx + 5, hh - 7], [hx + 8, hh - 3]], W3); p.line(hx - 7, hh - 2, hx + 9, hh - 3, W4, 2); p.line(hx - 4, hh - 7, hx + 2, hh - 9, W5);
  const flame = (X, Y) => { p.rect(R(X) - 2, R(Y), 4, 3, W4); const f = wave(v.t, 17); p.disc(X, Y - 2, 2.2, F2); p.disc(X + f * .5, Y - 3, 1.5, F3); p.px(X + f, Y - 5, F4); }; if (q.lamp === 1 || q.lamp > .5 && q.lamp < 1.5) flame(hx + 5, hh - 9);
  pick(p, ...Hf, q.a); bend(p, sx + 4, sy + 4, ...Hf, 9.5, -1, 2.8, B2, B3); p.disc(...Hf, 2.5, B3); if (q.lamp >= 1.5) flame(Hb[0], Hb[1] - 4); p.outline(P1);
  const tip = u => { const z = minerPose(u); return [HX + z.x + z.h[0] + Math.cos(z.a) * 20, HY + z.h[1] + Math.sin(z.a) * 20]; }; if (v.anim === 'krumpac' || v.anim === 'podseknuti') { trail(p, tip, v, 4.6); glint(p, ...tip(v), v); } if (v.anim === 'kahan') glint(p, Hb[0], Hb[1] - 6, v);
  return { buf: p, ox: HX, oy: HY };
}

// ============ Drúzový pavouk: zadek je puklý kámen, uvnitř krystaly ============
const pb = new Pix(180, 116), PX = 84, PY = 92;
const Q = o => ({ x: 0, y: -11, tilt: 0, fr: 0, jaw: .2, ab: 0, tuck: 0, ...o });
const QT = {
  kusadla: { s: [[.5, Q({ x: -6, y: -13, tilt: -.35, fr: 1, jaw: 1 }), 'snap'], [1, Q({ x: -9, y: -14, tilt: -.45, fr: 1.2, jaw: 1.3 })]], a: [[1, Q({ x: 9, y: -9, tilt: .15, fr: .3, jaw: 0 }), 'lin']], r: [[.4, Q({ x: 7, y: -9, tilt: .1, jaw: .2 })]] },
  pavucina: { s: [[.4, Q({ x: 2, y: -10, tilt: .3, ab: .8 }), 'snap'], [1, Q({ x: 1, y: -9, tilt: .5, ab: 1.5 })]], a: [[1, Q({ x: -4, y: -12, tilt: .3, ab: 2 }), 'snap']], r: [[.5, Q({ x: -2, y: -10, tilt: .1, ab: .6 })]] },
  seskok: { s: [[.36, Q({ y: -5, tilt: 0, jaw: 0 }), 'snap'], [.44, Q({ y: -4 })], [.6, Q({ y: -15, tuck: .8, tilt: -.15, jaw: .8 }), 'snap'], [1, Q({ y: -15, tuck: 1, jaw: 1 })]], a: [[1, Q({ y: -13, tuck: .5, fr: .8, jaw: 1 })]], r: [[.15, Q({ y: -4, jaw: 0 }), 'snap'], [.6, Q({ y: -6, jaw: .1 })]] },
};
function spiderPose(v) {
  const s = wave(v.t, 3), I = Q({ y: -11 + (s > 0 ? 1 : 0), jaw: .2 + (s > .7 ? .3 : 0) }), c = (v.stride || 0) / 18;
  switch (v.anim) {
    case 'walk': case 'run': return Q({ y: -11 + Math.sin(c * TAU * 2), jaw: .3 }); case 'jump': case 'fall': return Q({ y: -14, tuck: .7 }); case 'hurt': return Q({ x: -4, tilt: -.25, fr: .6, jaw: .9 });
    case 'stagger': { const w = wave(v.t, 8); return Q({ x: w * 2, y: -6, tilt: w * .08, jaw: .7 }); } case 'dead': { const k = Math.min(1, v.t / .35); return Q({ y: mix(-10, -7, k), tuck: k * 1.4 }); }
  } return moved(I, QT, v);
}
function drawSpider(v) {
  const p = pb, q = flinch(spiderPose(v), Q({ x: -4, tilt: -.25, fr: .6, jaw: .9 }), v); p.clear(); const co = Math.cos(q.tilt), si = Math.sin(q.tilt), T = (x, y) => [PX + q.x + x * co - y * si, PY + q.y + x * si + y * co], run = v.anim === 'walk' || v.anim === 'run', c = (v.stride || 0) / 18;
  const leg = (i, near) => { const a = T(5 - i * 4, 0), front = i === 0 && q.fr > .1, s = run ? foot(c + i * .25 + (near ? 0 : .5), 5, 5, .5) : [0, 0], gx = PX + q.x * .4 + [23, 11, -9, -22][i] + (near ? 2 : -2) + s[0], g = [mix(gx, PX + q.x + (i < 2 ? 8 : -8), q.tuck * .7), mix(PY - 1 + s[1], PY + q.y + 9, Math.min(1, q.tuck))], e = front ? [mix(g[0], a[0] + 21, Math.min(1, q.fr)), mix(g[1], a[1] - 20 + wave(v.t * 9 + near, 1) * 2, Math.min(1, q.fr))] : g, k = [mix(a[0], e[0], .55), Math.min(a[1], e[1]) - 10 + i % 3 * 2 + q.tuck * 5]; p.limb(...a, ...k, 1.8, 1.5, near ? B2 : P3); p.limb(...k, ...e, 1.4, .7, near ? B1 : P2); if (near) { p.px(...k, B4); p.px(...e, A3); } };
  for (let i = 3; i >= 0; i--) leg(i, false);
  const A = T(-13, -5 - q.ab * 6), r = 10.5; p.disc(...A, r, B1); p.disc(A[0] + 1, A[1] - 1, r - 2, B2); p.disc(A[0] - 1, A[1], r - 4, P2); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .2, o = [A[0] - 1 + Math.cos(a) * (r - 4), A[1] + Math.sin(a) * (r - 4)], n = [A[0] - 1 + Math.cos(a) * 2, A[1] + Math.sin(a) * 2]; p.poly([[o[0] - Math.sin(a) * 2, o[1] + Math.cos(a) * 2], n, [o[0] + Math.sin(a) * 2, o[1] - Math.cos(a) * 2]], i % 3 ? A2 : A3); if (Math.sin(v.t * 3 + i * 2) > .6) p.px(...n, A4); } p.line(A[0] - 7, A[1] - 7, A[0] - 2, A[1] - 9, B4);
  p.disc(...T(0, 0), 6, P3); p.disc(...T(1, -1), 4.6, P4); const E = T(8, -1); p.disc(...E, 5, P3); p.disc(E[0] + .5, E[1] - 1, 3.6, P4); for (const [a, b] of [[1, -3], [4, -2], [2, 0], [5, 1]]) { p.px(E[0] + a, E[1] + b, pained(v) || v.anim === 'dead' ? B5 : F3); }
  for (const d of [-1, 1]) { const o = q.jaw * 4 * d; p.limb(E[0] + 3, E[1] + 3 + d, E[0] + 8, E[1] + 4 + o, 1.6, 1.1, B1); p.limb(E[0] + 8, E[1] + 4 + o, E[0] + 11, E[1] + 5 + o * .4, 1, .6, B5); }
  for (let i = 3; i >= 0; i--) leg(i, true); p.outline(P1);
  if (v.anim === 'kusadla') { glint(p, E[0] + 9, E[1] + 3, v); if (v.phase === 'active') for (const s of [-1, 1]) p.line(E[0] + 6, E[1] + s * 8, E[0] + 16, E[1] + s * 2, B5, 2); } if (v.anim === 'pavucina') { const e = T(-20, -8 - q.ab * 7); glint(p, ...e, v); p.disc(...e, 2 + (v.phase === 'startup' ? v.progress * 2 : 0), B5); } if (v.anim === 'seskok') { glint(p, PX + q.x, PY + q.y + 4, v); if (v.phase === 'active') for (const i of [-1, 0, 1]) p.line(PX + i * 11, PY - 30, PX + i * 11, PY - 42, B5); }
  return { buf: p, ox: PX, oy: PY };
}

// ============ Golem s výdřevou a Rampouchový obr: balvany, které drží pohromadě ruda (nebo led) ============
const gb = new Pix(300, 176), GX = 124, GY = 148;
const G = o => ({ x: 0, hy: -16, lean: 3, f: [8, 0], b: [-9, 0], h: [16, -14], hb: [-12, -13], hd: [0, 0], load: 0, ...o });
const PUNCH = { s: [[.45, G({ x: -5, hy: -17, lean: -6, f: [12, 0], b: [-13, 0], h: [-10, -52], hb: [16, -22], hd: [0, -1] }), 'snap'], [1, G({ x: -8, hy: -16, lean: -9, f: [13, 0], b: [-15, 0], h: [-16, -55], hb: [17, -24], hd: [-1, -1] })]], a: [[.45, G({ x: 5, hy: -14, lean: 10, f: [17, 0], b: [-11, 0], h: [35, -38], hb: [-14, -18], hd: [2, 1] }), 'lin'], [1, G({ x: 8, hy: -10, lean: 14, f: [18, 0], b: [-11, 0], h: [36, -7], hb: [-16, -16], hd: [3, 3] })]], r: [[.6, G({ x: 7, hy: -10, lean: 13, f: [17, 0], b: [-10, 0], h: [34, -5], hb: [-14, -14], hd: [3, 3] })]] };
const STOMP = { s: [[.35, G({ hy: -12, lean: 6, h: [18, -10], hb: [-8, -10] })], [.65, G({ x: -4, hy: -18, lean: -5, f: [15, -19], b: [-8, 0], h: [-19, -36], hb: [-22, -30], hd: [0, -1] }), 'snap'], [1, G({ x: -5, hy: -18, lean: -7, f: [16, -22], b: [-8, 0], h: [-21, -38], hb: [-24, -32], hd: [0, -1] })]], a: [[1, G({ x: 4, hy: -9, lean: 9, f: [16, 0], b: [-10, 0], h: [22, -9], hb: [-14, -9], hd: [3, 3] }), 'snap']], r: [[.6, G({ x: 3, hy: -10, lean: 8, f: [15, 0], b: [-10, 0], h: [20, -9], hb: [-13, -9], hd: [2, 3] })]] };
const CALL = { s: [[.45, G({ hy: -18, lean: -2, h: [18, -60], hb: [-16, -60], hd: [0, -3] }), 'snap'], [1, G({ hy: -19, lean: -4, h: [16, -66], hb: [-18, -66], hd: [-1, -4] })]], a: [[1, G({ x: 3, hy: -10, lean: 9, f: [13, 0], b: [-13, 0], h: [24, -3], hb: [6, -3], hd: [3, 4] }), 'snap']], r: [[.7, G({ x: 3, hy: -10, lean: 8, f: [13, 0], b: [-13, 0], h: [23, -3], hb: [6, -3], hd: [3, 4] })]] };
const GT = { pest: PUNCH, ledopest: PUNCH, dupnuti: STOMP, ledotres: STOMP, rampouchy: CALL,
  balvan: { s: [[.35, G({ hy: -8, lean: 11, h: [20, -4], hb: [12, -4], hd: [2, 4] })], [.65, G({ x: -4, hy: -17, lean: -5, f: [11, 0], b: [-12, 0], h: [3, -60], hb: [-9, -59], load: 1, hd: [0, -1] }), 'snap'], [1, G({ x: -7, hy: -16, lean: -9, f: [12, 0], b: [-14, 0], h: [-3, -61], hb: [-15, -58], load: 1, hd: [-1, -1] })]], a: [[1, G({ x: 6, hy: -12, lean: 13, f: [16, 0], b: [-10, 0], h: [32, -33], hb: [26, -28], hd: [3, 2] }), 'lin']], r: [[.6, G({ x: 5, hy: -12, lean: 10, f: [14, 0], b: [-9, 0], h: [26, -18], hb: [14, -16], hd: [2, 2] })]] } };
function golemPose(v) {
  const s = wave(v.t, 1.8) > 0 ? 1 : 0, I = G({ hy: -16 + s, h: [16, -14 + s], hb: [-12, -13 + s] }), c = (v.stride || 0) / 34;
  switch (v.anim) {
    case 'walk': case 'run': return G({ hy: -16 + Math.abs(Math.sin(c * TAU)) * 2, lean: 6, f: foot(c, 9, 6, .6), b: foot(c + .5, 9, 6, .6), h: [15 - Math.sin(c * TAU) * 8, -13], hb: [-9 + Math.sin(c * TAU) * 8, -13], hd: [1, 1] });
    case 'jump': case 'fall': return G({ hy: -18, f: [9, -6], b: [-8, -4], h: [22, -34], hb: [-20, -32] }); case 'hurt': return G({ x: -3, lean: -4, h: [14, -22], hb: [-6, -22], hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 4.5); return G({ x: w * 2, hy: -9, lean: 9 + w * 2, h: [22, -2], hb: [-8, -2], hd: [3, 5] }); } case 'dead': { const k = Math.min(1, v.t / .5) ** 2; return G({ hy: mix(-14, -5, k), lean: 5 + k * 5, h: [18 + k * 9, -4], hb: [-12 - k * 9, -4], hd: [k * 14, 4 + k * 12] }); }
  } return moved(I, GT, v);
}
function rock(p, x, y, r, [c0, c1, c2], n = 0) { const pts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + n, k = r * (.86 + ((i * 5 + R(n * 7)) % 4) * .07); pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } p.poly(pts, c1); p.poly(pts.map(([X, Y]) => [mix(x + r * .25, X, .62), mix(y - r * .3, Y, .6)]), c2); for (const [X, Y] of pts) if (Y > y + r * .3) p.disc(X * .85 + x * .15, Y * .9 + y * .1, r * .22, c0); }
function drawGolem(v) {
  const ice = v.kind === 'obr', S = ice ? 1.32 : 1, p = gb, q = flinch(golemPose(v), G({ x: -4, lean: -6, h: [12, -24], hb: [-4, -26], hd: [-3, 0] }), v), dead = v.anim === 'dead'; p.clear();
  const st = ice ? [A1, A2, A3] : [B1, B2, B3], dk = ice ? [P3, A1, A2] : [P3, B1, B2], seam = ice ? A4 : F2, hot = ice ? B5 : F3, x = GX + q.x * S, hy = GY + q.hy * S, sx = x + q.lean * S, sy = hy - 17 * S, Hf = [GX + (q.x + q.h[0]) * S, Math.min(GY - 6 * S, GY + q.h[1] * S)], Hb = [GX + (q.x + q.hb[0]) * S, Math.min(GY - 6 * S, GY + q.hb[1] * S)], glow = v.phase === 'startup' || v.phase === 'active' || Math.sin(v.t * 3) > .3;
  const leg = (f, t, n) => { const X = GX + f[0] * S, Y = GY + f[1] * S; p.line(x, hy, X, Y - 6 * S, seam, 3); rock(p, mix(x, X, .55), mix(hy, Y, .5), 5.4 * S, t, n); rock(p, X + 1, Y - 5 * S, 5.6 * S, t, n + 1); p.rect(X - 6 * S, Y - 2, 14 * S, 2, t[0]); };
  const arm = (o, at, t, big, n) => { const a = [sx + o * S, sy + 3 * S], k = ik(...a, ...at, 15 * S, 15 * S, -1); p.line(...a, ...k, seam, 3); p.line(...k, ...at, seam, 3); rock(p, ...a, 6.4 * S, t, n); rock(p, mix(a[0], k[0], .85), mix(a[1], k[1], .85), 4.8 * S, t, n + 2); rock(p, ...at, big * S, t, n + 1); if (glow && !dead) p.line(at[0] - 3, at[1] - 2, at[0] + 2, at[1] + 3, hot); };
  arm(-8, Hb, dk, 6.6, 1); leg(q.b, dk, 2);
  if (ice) for (const [o, l, a] of [[-10, 18, -2.1], [-4, 25, -1.8], [3, 20, -1.45], [-14, 11, -2.6]]) { const b = [sx + o * S, sy + 1], e = [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l]; p.poly([[b[0] - 4, b[1] + 3], e, [b[0] + 4, b[1] + 3]], A3); p.line(...b, ...e, A4); p.px(...e, B5); }
  else for (const [o, l] of [[-12, 25], [-6, 20]]) { p.line(sx + o, sy + 14, sx + o - 5, sy + 14 - l, W2, 4); p.line(sx + o + 1, sy + 14, sx + o - 4, sy + 14 - l, W4); p.rect(sx + o - 7, sy + 13 - l, 5, 2, W5); }   // výdřeva, kterou vyrval ze štoly
  p.line(sx - 3 * S, sy, x, hy, seam, R(9 * S)); rock(p, x, hy, 8.4 * S, dk, .4); rock(p, mix(sx, x, .3), mix(sy, hy, .35), 12.5 * S, st, .9); if (!ice) { p.line(sx - 13, sy + 3, sx + 9, sy + 15, W3, 3); p.line(sx - 12, sy + 2, sx + 9, sy + 14, W4); }
  for (const [a, b, c, d] of [[-6, 2, 0, 8], [0, 8, 6, 6], [0, 8, -2, 14]]) p.line(sx + a * S, sy + b * S, sx + c * S, sy + d * S, glow && !dead ? hot : seam); leg(q.f, st, 3);
  if (!ice) for (let i = -9; i < 8; i += 3) { p.disc(sx + i, sy - 7 + Math.abs(i) * .3, 1.8, i % 2 ? V3 : V4); }
  const hx = sx + (6 + q.hd[0]) * S, hh = sy - (6 - q.hd[1]) * S; rock(p, hx, hh, 6.6 * S, st, .2); p.poly([[hx - 4 * S, hh - 2 * S], [hx + 7 * S, hh - 2 * S], [hx + 6 * S, hh + 1 * S], [hx - 3 * S, hh + 1 * S]], P1); if (!dead) for (const o of [0, 4]) p.rect(R(hx + o * S), R(hh - 1 * S), pained(v) ? 1 : 2, pained(v) ? 1 : 2, ice ? B5 : F3); if (ice) for (let i = 0; i < 4; i++) p.poly([[hx - 5 + i * 4, hh + 5 * S], [hx - 2 + i * 4, hh + 5 * S], [hx - 3.5 + i * 4, hh + 5 * S + 5 + i % 2 * 4]], A4);
  arm(9, Hf, st, 8.4, 2); if (q.load > .5) { const m = [(Hf[0] + Hb[0]) / 2, (Hf[1] + Hb[1]) / 2 - 11]; rock(p, ...m, 9, dk, 1.7); } p.outline(P1);
  const fist = u => { const z = golemPose(u); return [GX + (z.x + z.h[0]) * S, GY + z.h[1] * S]; }, an = v.anim; if (GT[an] === PUNCH) { trail(p, fist, v, 7 * S, .65); glint(p, ...fist(v), v); } if (GT[an] === STOMP) { glint(p, GX + q.f[0] * S + 4, GY + q.f[1] * S - 3, v); if (v.phase === 'active') grit(p, GX + 16 * S, GY, v, 12); } if (GT[an] === CALL) { glint(p, ...Hf, v); glint(p, ...Hb, v); } if (an === 'balvan') glint(p, (Hf[0] + Hb[0]) / 2, (Hf[1] + Hb[1]) / 2 - 12, v);
  return { buf: p, ox: GX, oy: GY };
}

// ============ Bedlák a Bedlí bába: klobouk místo hlavy, tvář schovaná pod ním ============
const bb = new Pix(230, 170), BX = 100, BY = 144;
const K = o => ({ x: 0, hy: -5, lean: 1, f: [4, 0], b: [-4, 0], h: [10, -9], hb: [-7, -9], cap: 0, sq: 0, ...o });
const BUTT = { s: [[.45, K({ x: -4, lean: -8, f: [6, 0], b: [-6, 0], h: [-10, -15], hb: [-13, -13], cap: -.5, sq: -.1 }), 'snap'], [1, K({ x: -6, lean: -11, f: [7, 0], b: [-8, 0], h: [-13, -16], hb: [-16, -14], cap: -.65, sq: -.15 })]], a: [[.45, K({ x: 4, lean: 8, f: [9, 0], b: [-6, 0], h: [6, -8], hb: [-6, -10], cap: .7 }), 'lin'], [1, K({ x: 6, hy: -4, lean: 12, f: [10, 0], b: [-6, 0], h: [5, -7], hb: [-6, -9], cap: 1.15 })]], r: [[.5, K({ x: 5, hy: -4, lean: 10, f: [9, 0], b: [-5, 0], h: [5, -6], hb: [-5, -7], cap: 1 })]] };
const PUFF = { s: [[.4, K({ hy: -3, lean: 0, sq: .3, h: [9, -4], hb: [-9, -4] }), 'snap'], [1, K({ hy: -3, lean: -1, sq: .42, h: [12, -3], hb: [-12, -3], cap: -.1 })]], a: [[1, K({ hy: -7, lean: 1, sq: -.28, h: [13, -18], hb: [-13, -18] }), 'snap']], r: [[.5, K({ hy: -5, sq: -.08, h: [11, -13], hb: [-10, -13] })]] };
const BT = { klobouk: BUTT, kloboucnice: BUTT, vytrusy: PUFF, mracno: PUFF, podhoubi: { s: [[.45, K({ hy: -7, lean: -2, h: [9, -33], hb: [-9, -33], cap: -.2, sq: -.1 }), 'snap'], [1, K({ hy: -8, lean: -3, h: [8, -36], hb: [-10, -36], cap: -.3, sq: -.15 })]], a: [[1, K({ x: 2, hy: -2, lean: 5, h: [14, 0], hb: [-6, 0], cap: .35, sq: .2 }), 'snap']], r: [[.7, K({ x: 2, hy: -2, lean: 5, h: [14, 0], hb: [-6, 0], cap: .3, sq: .15 })]] } };
function capPose(v) {
  const s = wave(v.t, 2.6), I = K({ sq: s * .03, cap: s * .04, h: [10, -9 + (s > 0 ? 1 : 0)] }), c = (v.stride || 0) / 18;
  switch (v.anim) {
    case 'walk': case 'run': return K({ hy: -5 - Math.abs(Math.sin(c * TAU)) * 2, lean: 3, f: foot(c, 5, 4, .5), b: foot(c + .5, 5, 4, .5), h: [9 - Math.sin(c * TAU) * 3, -9], hb: [-6 + Math.sin(c * TAU) * 3, -9], cap: Math.sin(c * TAU) * .1 });
    case 'jump': case 'fall': return K({ hy: -7, f: [5, -4], b: [-5, -3], h: [12, -19], hb: [-12, -19], sq: -.15 }); case 'hurt': return K({ x: -3, lean: -6, h: [8, -17], hb: [-4, -18], cap: -.4, sq: .1 });
    case 'stagger': { const w = wave(v.t, 6); return K({ x: w * 2, hy: -3, lean: w * 3, cap: w * .25, sq: .2, h: [10, -3], hb: [-10, -3] }); } case 'dead': { const k = Math.min(1, v.t / .4); return K({ hy: mix(-4, -1, k), sq: k * .75, cap: k * .25, h: [13, -1], hb: [-13, -1] }); }
  } return moved(I, BT, v);
}
function drawCap(v) {
  const old = v.kind === 'baba', S = old ? 2 : 1, p = bb, q = flinch(capPose(v), K({ x: -4, lean: -8, h: [7, -18], hb: [-3, -20], cap: -.5, sq: .1 }), v); p.clear();
  const x = BX + q.x * S, hy = BY + q.hy * S, L = 13 * S * (1 - q.sq * .8), sx = x + q.lean * S, sy = hy - L, [c0, c1, c2, c3] = old ? [P2, P4, P5, D1] : [F1, F1, F2, F3], dead = v.anim === 'dead';
  const leg = (f, c) => { p.limb(x + f[0] * .5 * S, hy, BX + f[0] * S, BY - 2 + f[1] * S, 2.6 * S, 2.8 * S, c); p.rect(BX + (f[0] - 3) * S, BY - 2 + f[1] * S, 8 * S, 2, c); }; const arm = (at, c, o) => { bend(p, sx + o * S, sy + (old ? 9 : 4) * S, BX + (q.x + at[0]) * S, BY - 2 + at[1] * S, 7 * S, -1, 1.7 * S, c); p.disc(BX + (q.x + at[0]) * S, BY - 2 + at[1] * S, 1.9 * S, c); };
  arm(q.hb, B2, -3); leg(q.b, B2); leg(q.f, B3); p.limb(x, hy, sx, sy, 6.2 * S, 5 * S, B3); p.limb(x + 1.5 * S, hy, sx + 1.5 * S, sy, 3.6 * S, 3 * S, B4); for (let i = -4; i < 5; i += 2) p.line(x + i * S, hy + 1, x + i * S * 1.1, hy + 4 * S, i & 2 ? B2 : B3);
  if (old) { p.poly([[x - 16, hy - 6], [x + 14, hy - 7], [x + 19, BY - 3], [x - 21, BY - 2]], W2); for (let i = 0; i < 7; i++) p.line(x - 13 + i * 4.4, hy - 6, x - 18 + i * 6, BY - 3 - i % 2 * 2, i % 2 ? W3 : P3); p.line(x - 16, hy - 6, x + 14, hy - 7, W5, 2); }   // zástěra z kůry
  p.poly([[sx - 7 * S, sy + 1 * S], [sx + 7 * S, sy + 1 * S], [sx + 8.5 * S, sy + 4 * S], [sx, sy + 5.5 * S], [sx - 8.5 * S, sy + 4 * S]], B5); // prsten
  const ex = sx + 2.5 * S, ey = sy + (old ? 13 : 8); for (const o of [-1, 3]) { p.rect(R(ex + o * S), R(ey), R(1.6 * S), pained(v) || dead ? 1 : R(2 * S), P1); if (old && !dead) p.px(R(ex + o * S) + 1, R(ey) + 1, F3); } p.line(ex, ey + 4 * S, ex + 3 * S, ey + 4 * S, P2); if (old) { p.limb(ex + 4, ey + 3, ex + 10, ey + 6, 2, 1.2, B3); p.px(ex + 9, ey + 4, P3); }
  const co = Math.cos(q.cap), si = Math.sin(q.cap), W = 15 * S * (1 + q.sq * .4), Hh = 13 * S * (1 - q.sq * .5), at = (X, Y) => [sx + X * co - Y * si, sy + 2 * S + X * si + Y * co];
  p.poly([at(-W, 1), at(W, 1), at(W * .7, 4 * S), at(-W * .7, 4 * S)], B2); for (let i = -5; i <= 5; i++) p.line(...at(i * W / 6, 1), ...at(i * W / 8, 4 * S), B4);
  const dome = k => { const a = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * Math.PI; a.push(at(-Math.cos(u) * W * k, -(Math.max(0, Math.sin(u)) ** .8) * Hh * k + (1 - k) * -3)); } return a; }; p.poly(dome(1), c1); p.poly(dome(.82).map(([X, Y]) => [X + 2 * S, Y - 1]), c2); if (!old) p.poly(dome(1).slice(0, 5).concat([at(-W * .3, 0)]), c0);
  for (const [a, b, r] of [[-.55, -.4, 2], [-.1, -.78, 2.4], [.38, -.5, 2.1], [.7, -.22, 1.5], [-.2, -.3, 1.6]]) { const [X, Y] = at(a * W, b * Hh); p.disc(X, Y, r * S, B4); p.px(X - 1, Y - 1, B5); if (old) p.px(X + 1, Y + 2, c3); }
  if (old) for (const [a, l] of [[-.8, 9], [.82, 7], [-.4, 5]]) { const [X, Y] = at(a * W, 2); p.line(X, Y, X + wave(v.t + a, 2) * 2, Y + l, V4); p.disc(X, Y + l, 2, D1); }
  arm(q.h, B4, old ? 5.5 : 3); p.outline(P1); const top = u => { const z = capPose(u); const X = BX + (z.x + z.lean) * S, Y = BY + (z.hy - 11) * S; return [X + Math.sin(z.cap) * 13 * S + 5, Y - Math.cos(z.cap) * 11 * S]; }, an = base(v);
  if (BT[an] === BUTT) { trail(p, top, v, 7 * S); glint(p, ...top(v), v); } if (BT[an] === PUFF) { const g = at(0, -Hh); glint(p, ...g, v, an === v.anim ? .74 : .5); if (v.phase === 'startup' && v.fx !== false) for (let i = 0; i < 12; i++) { const u = (v.t * 1.5 + i / 12) % 1; p.px(...at(Math.cos(i * 2.4) * W * .8, 4 + u * 12), i % 3 ? W5 : D1); } } if (an === 'podhoubi') { glint(p, BX + (q.x + q.h[0]) * S, BY + q.h[1] * S, v); glint(p, BX + (q.x + q.hb[0]) * S, BY + q.hb[1] * S, v); }
  return { buf: p, ox: BX, oy: BY };
}

// ============ Ork: za kyj má utržený rozcestník, na hrudi dveře od něčí stodoly ============
const ob = new Pix(260, 158), OX = 112, OY = 136;
const O = o => ({ x: 0, hy: -17, lean: 4, f: [8, 0], b: [-8, 0], h: [15, -18], hb: [10, -14], a: -1.2, hd: [0, 0], ...o });
const OT = {
  rozcesti: { s: [[.45, O({ x: -6, hy: -18, lean: -7, f: [12, 0], b: [-12, 0], h: [-6, -54], hb: [-3, -49], a: -2.2, hd: [0, -1] }), 'snap'], [1, O({ x: -9, hy: -17, lean: -10, f: [13, 0], b: [-15, 0], h: [-11, -55], hb: [-7, -50], a: -2.6, hd: [-1, -1] })]], a: [[.45, O({ x: 6, hy: -15, lean: 11, f: [17, 0], b: [-11, 0], h: [26, -38], hb: [20, -35], a: -.4, hd: [2, 1] }), 'lin'], [1, O({ x: 8, hy: -11, lean: 15, f: [18, 0], b: [-11, 0], h: [25, -14], hb: [19, -15], a: .3, hd: [3, 3] })]], r: [[.55, O({ x: 7, hy: -11, lean: 14, f: [17, 0], b: [-10, 0], h: [24, -13], hb: [18, -14], a: .28, hd: [3, 3] })]] },
  smerovka: { s: [[.45, O({ x: -4, hy: -14, lean: -4, f: [11, 0], b: [-11, 0], h: [-15, -27], hb: [-8, -26], a: 3.0, hd: [3, 0] }), 'snap'], [1, O({ x: -6, hy: -13, lean: -6, f: [12, 0], b: [-13, 0], h: [-19, -26], hb: [-11, -26], a: 3.15, hd: [4, 0] })]], a: [[1, O({ x: 6, hy: -14, lean: 8, f: [15, 0], b: [-11, 0], h: [22, -24], hb: [16, -24], a: -.02, hd: [1, 1] }), 'lin']], r: [[.5, O({ x: 6, hy: -14, lean: 7, f: [14, 0], b: [-10, 0], h: [19, -28], hb: [14, -26], a: -.5, hd: [1, 1] })]] },
  rozbeh: { s: [[.4, O({ x: -4, hy: -12, lean: 9, f: [10, 0], b: [-14, 0], h: [-8, -12], hb: [16, -22], a: 2.7, hd: [4, 4] }), 'snap'], [1, O({ x: -9, hy: -11, lean: 12, f: [8, 0], b: [-18, 0], h: [-13, -12], hb: [18, -23], a: 2.8, hd: [6, 5] })]], a: [[1, O({ x: 3, hy: -13, lean: 15, f: [14, 0], b: [-15, 0], h: [-12, -16], hb: [22, -26], a: 2.7, hd: [6, 5] })]], r: [[.5, O({ x: 2, hy: -14, lean: 2, f: [14, 0], b: [-9, 0], h: [12, -16], hb: [9, -14], a: -.6, hd: [1, 2] })]] },
};
function orcPose(v) {
  const s = wave(v.t, 2.2) > 0 ? 1 : 0, I = O({ hy: -17 + s, h: [15, -18 + s], hb: [10, -14 + s] }), c = (v.stride || 0) / 34;
  switch (v.anim) {
    case 'walk': case 'run': return O({ hy: -17 + Math.abs(Math.sin(c * TAU)) * 2, lean: v.anim === 'run' ? 9 : 6, f: foot(c, 10, 6, .55), b: foot(c + .5, 10, 6, .55), h: [3, -29], hb: [12 - Math.sin(c * TAU) * 6, -18], a: -2.6, hd: [1, 1] });
    case 'jump': case 'fall': return O({ hy: -19, f: [9, -7], b: [-8, -4], h: [14, -40], hb: [-12, -36], a: -1.6 }); case 'hurt': return O({ x: -4, lean: -6, h: [12, -26], hb: [6, -28], a: -1.9, hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 5); return O({ x: w * 2, hy: -11, lean: 9 + w * 2, h: [17, -22], hb: [14, -18], a: .55, hd: [2, 4] }); } case 'dead': return O({ lean: -4, h: [10, -22], hb: [-8, -18], a: -.5 });
  } return moved(I, OT, v.anim === 'rozbeh' && v.phase === 'active' ? { ...v, progress: 1 } : v);
}
function signpost(p, x, y, a) { const c = Math.cos(a), s = Math.sin(a), at = (u, n) => [x + c * u - s * n, y + s * u + c * n]; p.line(...at(-12, 0), ...at(34, 0), W2, 4); p.line(...at(-11, -1), ...at(33, -1), W4); for (const [u, d, t] of [[19, -1, W5], [28, 1, W4]]) { p.poly([at(u - 3, d * 12), at(u, d * 15), at(u + 3, d * 12), at(u + 3, -d * 6), at(u - 3, -d * 6)], t); p.line(...at(u, d * 11), ...at(u, -d * 4), W2); } p.disc(...at(-12, 0), 3, V2); p.disc(...at(34, 0), 2.6, B2); }
function drawOrc(v) {
  const p = ob, q = flinch(orcPose(v), O({ x: -5, lean: -8, h: [10, -28], hb: [4, -30], a: -2, hd: [-3, 0] }), v), run = v.anim === 'rozbeh' && v.phase === 'active'; p.clear(); if (run) { const c = v.t * 3.4; q.f = foot(c, 14, 8, .45); q.b = foot(c + .5, 14, 8, .45); }
  const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 17, Hf = [x + q.h[0], OY + q.h[1]], Hb = [x + q.hb[0], OY + q.hb[1]], leg = (f, c, d) => { const X = OX + f[0], Y = OY + f[1] - 1; bend(p, x, hy, X, Y - 2, 9.4, 1, 4.2, c, d); p.rect(X - 4, Y - 3, 12, 4, W2); p.line(X - 4, Y - 3, X + 4, Y - 3, W4); };
  leg(q.b, V1, V2); bend(p, sx - 5, sy + 4, ...Hb, 12, -1, 3.8, V1, V2); p.disc(...Hb, 3.4, V2); leg(q.f, V2, V3); p.poly([[x - 9, hy - 2], [x + 9, hy - 2], [x + 11, hy + 8], [x + 3, hy + 6], [x - 3, hy + 9], [x - 10, hy + 6]], W2);
  p.poly([[sx - 13, sy + 3], [sx - 6, sy - 3], [sx + 7, sy - 3], [sx + 13, sy + 4], [x + 9, hy + 1], [x - 9, hy + 1]], V3); p.poly([[sx - 13, sy + 3], [sx - 6, sy - 3], [x - 4, hy + 1], [x - 9, hy + 1]], V2);
  p.poly([[sx - 5, sy + 1], [sx + 11, sy + 2], [x + 10, hy], [x - 4, hy]], W3); for (const o of [0, 5]) p.line(sx + o, sy + 2, x + o, hy - 1, W2); p.line(sx - 4, sy + 5, sx + 11, sy + 6, B1, 2); p.line(x - 3, hy - 4, x + 10, hy - 4, B1, 2); p.disc(sx + 8, sy + 11, 1.6, F2); p.line(sx - 4, sy + 1, sx - 8, sy - 1, W5, 2);   // dveře na řemeni
  const hx = sx + 6 + q.hd[0], hh = sy - 7 + q.hd[1]; p.disc(sx + 1, sy - 2, 6, V2); for (const d of [-1, 1]) p.poly([[hx + d * 5, hh - 2], [hx + d * 13, hh - 6], [hx + d * 6, hh + 2]], d < 0 ? V2 : V4); p.disc(hx, hh, 7, V3); p.disc(hx + 1, hh - 1, 5.4, V4); p.poly([[hx - 4, hh + 2], [hx + 8, hh + 1], [hx + 8, hh + 6], [hx - 1, hh + 8]], V3); p.line(hx - 2, hh - 3, hx + 7, hh - 2, V1, 2);
  for (const o of [1, 5]) p.px(R(hx + o), R(hh) - 1, pained(v) ? P1 : F3); for (const o of [0, 7]) { p.line(hx + o, hh + 4, hx + o + (o ? 1 : -1), hh, B5); p.px(hx + o, hh + 3, B4); } p.line(hx + 2, hh + 5, hx + 5, hh + 5, P1); p.poly([[hx - 6, hh - 4], [hx - 3, hh - 13], [hx + 1, hh - 6]], P2); p.line(hx - 3, hh - 12, hx - 8, hh - 9, P3, 2);
  signpost(p, ...Hf, q.a); bend(p, sx + 7, sy + 4, ...Hf, 12, -1, 4.2, V3, V4); p.disc(...Hf, 3.6, V4); p.line(Hf[0] - 5, Hf[1] - 1, Hf[0] - 2, Hf[1] - 4, W4, 2); p.outline(P1);
  const tip = u => { const z = orcPose(u); return [OX + z.x + z.h[0] + Math.cos(z.a) * 31, OY + z.h[1] + Math.sin(z.a) * 31]; }; if (v.anim === 'rozcesti' || v.anim === 'smerovka') { trail(p, tip, v, 6, .6); glint(p, ...tip(v), v); } if (v.anim === 'rozbeh') { glint(p, hx + 9, hh + 2, v); if (v.phase === 'startup') grit(p, OX - 16, OY, v); if (run) for (let i = 0; i < 5; i++) p.line(x - 20 - i % 2 * 6, sy + i * 7, x - 36 - (v.t * 200 + i * 31) % 18, sy + i * 7, i & 1 ? B4 : B5); }
  return { buf: p, ox: OX, oy: OY };
}
export const DEEPFOLK = { netopyr: drawBat, mimik: drawMimic, havir: drawMiner, pavouk: drawSpider, golem: drawGolem, obr: drawGolem, bedlak: drawCap, baba: drawCap, ork: drawOrc };
