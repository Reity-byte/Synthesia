// Strážci pater: Krtčí král, Hlubinný zvoník, Slojová saň a Jantarová královna. Bedlí bába a Rampouchový obr jsou v deepfolk.js.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { foot, mix, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
import { bend, moved, base, grit } from './deepfolk.js';
const { P1, P2, P3, P4, P5, V1, W1, W2, W3, W4, W5, S2, S3, B1, B2, B3, B4, B5, D1, D2, R3, F1, F2, F3, F4, X1, X2 } = C;
const wave = (t, f) => Math.sin(t * f), R = Math.round, pained = v => v.anim === 'hurt' || v.flinch > .3;

// ============ Krtčí král: slepý, korunu má z hornických kahanů ============
const kb = new Pix(250, 150), KX = 110, KY = 126;
const K = o => ({ x: 0, hy: -13, lean: 7, f: [8, 0], b: [-9, 0], h: [23, -15], hb: [16, -12], hd: [0, 0], dig: 0, claw: .4, ...o });
const KT = {
  drapy: { s: [[.45, K({ x: -6, hy: -14, lean: -5, f: [11, 0], b: [-13, 0], h: [-9, -48], hb: [18, -20], claw: 1, hd: [0, -2] }), 'snap'], [1, K({ x: -9, hy: -13, lean: -8, f: [12, 0], b: [-15, 0], h: [-15, -50], hb: [18, -22], claw: 1, hd: [-1, -2] })]], a: [[.45, K({ x: 6, hy: -11, lean: 14, f: [16, 0], b: [-11, 0], h: [33, -36], hb: [4, -20], claw: 1 }), 'lin'], [1, K({ x: 8, hy: -9, lean: 17, f: [17, 0], b: [-11, 0], h: [31, -8], hb: [-6, -24], claw: 1, hd: [2, 2] })]], r: [[.5, K({ x: 7, hy: -9, lean: 15, f: [16, 0], b: [-10, 0], h: [29, -7], hb: [2, -14], hd: [2, 3] })]] },
  podkop: { s: [[.2, K({ hy: -8, lean: 15, h: [24, -2], hb: [15, -2], claw: 1, hd: [4, 6] }), 'snap'], [.45, K({ hy: -6, lean: 17, h: [16, -2], hb: [10, -2], claw: 1, hd: [4, 8], dig: 1 }), 'in'], [.62, K({ dig: 1, h: [12, -44], hb: [-8, -42], claw: 1 })], [1, K({ dig: .72, hy: -15, lean: 1, h: [13, -52], hb: [-10, -50], claw: 1, hd: [0, -4] })]], a: [[.6, K({ dig: 0, hy: -18, lean: 0, h: [20, -56], hb: [-17, -54], claw: 1, hd: [0, -5] }), 'snap'], [1, K({ hy: -17, lean: 1, h: [24, -48], hb: [-20, -46], claw: 1, hd: [0, -4] })]], r: [[.4, K({ hy: -9, lean: 11, h: [22, -3], hb: [9, -3], hd: [2, 4] })]] },
  zaval: { s: [[.45, K({ hy: -17, lean: -2, h: [16, -58], hb: [-12, -56], claw: 1, hd: [0, -5] }), 'snap'], [1, K({ hy: -18, lean: -3, h: [14, -62], hb: [-14, -60], claw: 1, hd: [-1, -6] })]], a: [[1, K({ hy: -9, lean: 11, f: [13, 0], b: [-13, 0], h: [26, -2], hb: [8, -2], claw: 1, hd: [2, 5] }), 'snap']], r: [[.6, K({ hy: -9, lean: 11, f: [13, 0], b: [-13, 0], h: [25, -2], hb: [8, -2], hd: [2, 5] })]] },
};
function molePose(v) {
  const s = wave(v.t, 2.2), I = K({ hy: -13 + (s > 0 ? 1 : 0), hd: [wave(v.t, 7) > .5 ? 1 : 0, 0] }), c = (v.stride || 0) / 30;
  switch (v.anim) {
    case 'walk': case 'run': return K({ hy: -13 + Math.abs(Math.sin(c * TAU)) * 2, lean: 10, f: foot(c, 9, 5, .55), b: foot(c + .5, 9, 5, .55), h: [22 + Math.sin(c * TAU) * 5, -9], hb: [13 - Math.sin(c * TAU) * 5, -9], hd: [1, 2] });
    case 'jump': case 'fall': return K({ hy: -16, f: [9, -5], b: [-8, -3], h: [24, -34], hb: [-14, -32], claw: 1 }); case 'hurt': return K({ x: -4, lean: 0, h: [18, -26], hb: [6, -28], hd: [-4, -1], claw: 1 });
    case 'stagger': { const w = wave(v.t, 5); return K({ x: w * 2, hy: -9, lean: 11 + w * 2, h: [24, -3], hb: [10, -3], hd: [2 + w * 2, 6] }); } case 'dead': { const k = Math.min(1, v.t / .5) ** 2; return K({ hy: mix(-12, -6, k), lean: 12 + k * 6, h: [30, -2], hb: [16, -2], hd: [3, 6 + k * 8], claw: .3 }); }
  } return moved(I, KT, v);
}
function drawMole(v) {
  const p = kb, q = flinch(molePose(v), K({ x: -5, lean: -1, h: [17, -27], hb: [4, -29], hd: [-5, -1], claw: 1 }), v), D = q.dig * 74; p.clear();
  if (q.dig < .97) {
    const x = KX + q.x, hy = KY + q.hy + D, sx = x + q.lean, sy = hy - 17, Hf = [x + q.h[0], KY + q.h[1] + D], Hb = [x + q.hb[0], KY + q.hb[1] + D];
    const paw = (at, c, m, el) => { p.disc(...at, 5, c); const a = Math.atan2(at[1] - el[1], at[0] - el[0]); for (let i = -2; i <= 2; i++) { const b = a + i * .34 * (.5 + q.claw * .5), s = [at[0] + Math.cos(b) * 4, at[1] + Math.sin(b) * 4], e = [at[0] + Math.cos(b) * (10 + q.claw * 4), Math.min(KY - 1 + D, at[1] + Math.sin(b) * (10 + q.claw * 4))]; p.limb(...s, ...e, 1.7, .7, m); p.px(...e, B5); } };
    const leg = (f, c) => { const X = KX + f[0], Y = KY + f[1] + D; p.limb(x, hy, X, Y - 3, 6, 4, c); p.limb(X - 2, Y - 2, X + 7, Y - 2, 2.4, 1.6, S2); };
    p.poly([[sx - 14, sy + 2], [sx - 2, sy - 7], [x - 6, hy + 8], [x - 23, KY - 1 + D], [x - 27, KY - 7 + D]], W1); p.poly([[sx - 12, sy + 3], [sx - 4, sy - 4], [x - 9, hy + 5], [x - 22, KY - 3 + D]], W2); for (let i = 0; i < 4; i++) p.line(x - 26 + i * 4, KY - 6 + i * 1.4 + D, x - 25 + i * 4, KY + D - 1, W3); p.rect(x - 17, hy - 4, 5, 5, W4); p.line(x - 18, hy - 5, x - 12, hy - 5, W5);   // plášť z pytloviny se záplatou
    let k = bend(p, sx - 5, sy + 5, ...Hb, 13, -1, 5, P2, P2); paw(Hb, P3, B3, k); leg(q.b, P2);
    p.limb(x, hy, sx, sy + 3, 13, 12, P3); p.limb(x + 3, hy, sx + 4, sy + 4, 9, 8, P4); for (let i = 0; i < 9; i++) p.line(sx - 8 + i * 2.4, sy + 5 + i % 3 * 5, sx - 9 + i * 2.4, sy + 8 + i % 3 * 5, i & 1 ? P5 : P3); leg(q.f, P3);
    const hx = sx + 11 + q.hd[0], hh = sy - 4 + q.hd[1]; p.limb(sx, sy, hx, hh, 10, 8, P3); p.limb(hx, hh, hx + 9, hh + 3, 7, 3.6, P4); const nose = [hx + 13, hh + 3 + (wave(v.t, 9) > .4 ? 1 : 0)]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + v.t * .4; p.line(...nose, nose[0] + Math.cos(a) * 5, nose[1] + Math.sin(a) * 5, i & 1 ? S3 : D1); } p.disc(...nose, 2, D2); p.line(hx + 2, hh - 2, hx + 5, hh - 1, P1); p.line(hx + 5, hh + 8, hx + 10, hh + 8, P1); for (const o of [6, 9]) p.rect(hx + o, hh + 8, 2, 3, B5); for (const o of [-2, 1]) p.line(hx + 8, hh + 5, hx + 17, hh + 8 + o * 2, B4);
    p.line(hx - 9, hh - 6, hx + 5, hh - 8, F2, 3); p.line(hx - 9, hh - 7, hx + 5, hh - 9, F3); for (let i = 0; i < 3; i++) { const X = hx - 8 + i * 6, Y = hh - 9 - i % 2 * 2; p.rect(X - 1, Y - 3, 4, 4, W4); p.disc(X + 1, Y - 5, 2, F3); p.px(X + 1 + wave(v.t * 13 + i, 1), Y - 8, F4); p.px(X + 1, Y - 5, F4); }
    k = bend(p, sx + 5, sy + 5, ...Hf, 13, -1, 5.4, P4, P3); paw(Hf, P4, B4, k); p.outline(P1);
  }
  for (let j = KY + 1; j < p.h; j++) for (let i = 0; i < p.w; i++) p.d[j * p.w + i] = 0; // co je pod zemí, není vidět
  if (q.dig > .03) { const h = 3 + Math.sin(Math.min(1, q.dig) * 3.1) * 7 + (v.phase === 'startup' && v.progress > .6 ? 4 : 0); for (let i = -22; i <= 22; i++) { const H = h * (1 - (i / 23) ** 2) + Math.sin(i * 2.1 + v.t * 40) * 1.2; for (let j = 0; j < H; j++) p.px(KX + i, KY - j, j > H - 2 ? W4 : (i + j) % 5 ? W2 : B2); } grit(p, KX, KY - h * .6, v, 10); }
  const claw = u => { const z = molePose(u); return [KX + z.x + z.h[0] + 6, KY + z.h[1]]; }; if (base(v) === 'drapy') { trail(p, claw, v, 7, .65); glint(p, ...claw(v), v, v.anim === 'drapy' ? .74 : .5); } if (v.anim === 'podkop') glint(p, KX, KY - 12, v, .7); if (v.anim === 'zaval') { glint(p, KX + q.h[0], KY + q.h[1] - 6, v); glint(p, KX + q.hb[0], KY + q.hb[1] - 6, v); }
  return { buf: p, ox: KX, oy: KY };
}

// ============ Hlubinný zvoník: hlava je puklý zvon zavěšený ve jhu, v ruce má vlastní srdce toho zvonu ============
const zb = new Pix(280, 190), ZX = 120, ZY = 162;
const Z = o => ({ x: 0, hy: -24, lean: 3, f: [8, 0], b: [-8, 0], h: [17, -25], hb: [12, -20], a: 1.2, sw: 0, ...o });
const ZT = {
  odbiti: { s: [[.45, Z({ x: -6, hy: -25, lean: -8, f: [12, 0], b: [-13, 0], h: [-7, -70], hb: [-4, -64], a: -2.2, sw: .4 }), 'snap'], [1, Z({ x: -9, hy: -24, lean: -11, f: [13, 0], b: [-16, 0], h: [-13, -72], hb: [-8, -66], a: -2.5, sw: .5 })]], a: [[.45, Z({ x: 6, hy: -21, lean: 13, f: [18, 0], b: [-12, 0], h: [29, -52], hb: [22, -48], a: -.4, sw: -.2 }), 'lin'], [1, Z({ x: 8, hy: -16, lean: 18, f: [19, 0], b: [-12, 0], h: [31, -18], hb: [24, -19], a: .4, sw: -.5 })]], r: [[.55, Z({ x: 7, hy: -16, lean: 17, f: [18, 0], b: [-11, 0], h: [30, -17], hb: [23, -18], a: .4, sw: -.3 })]] },
  rozhoupani: { s: [[.45, Z({ x: -5, hy: -20, lean: -4, f: [12, 0], b: [-13, 0], h: [-19, -27], hb: [-11, -27], a: 2.9, sw: .8 }), 'snap'], [1, Z({ x: -7, hy: -19, lean: -6, f: [13, 0], b: [-15, 0], h: [-24, -26], hb: [-15, -27], a: 3.05, sw: 1 })]], a: [[1, Z({ x: 6, hy: -20, lean: 11, f: [17, 0], b: [-12, 0], h: [28, -27], hb: [20, -27], a: 0, sw: -1 }), 'lin']], r: [[.5, Z({ x: 6, hy: -20, lean: 9, f: [16, 0], b: [-11, 0], h: [24, -30], hb: [17, -29], a: -.3, sw: -.5 })]] },
  ozvuk: { s: [[.45, Z({ hy: -26, lean: -1, h: [9, -62], hb: [5, -57], a: -1.57 }), 'snap'], [1, Z({ hy: -27, lean: -2, h: [8, -66], hb: [4, -61], a: -1.57, sw: .2 })]], a: [[1, Z({ x: 2, hy: -15, lean: 9, f: [13, 0], b: [-13, 0], h: [20, -34], hb: [15, -38], a: 1.5, sw: -.4 }), 'snap']], r: [[.6, Z({ x: 2, hy: -16, lean: 9, f: [13, 0], b: [-13, 0], h: [20, -34], hb: [15, -37], a: 1.5, sw: .2 })]] },
  umiracek: { s: [[.4, Z({ hy: -13, lean: 5, f: [13, 0], b: [-12, 0], h: [21, -34], hb: [-13, -22], a: 1.55, sw: 0 }), 'snap'], [1, Z({ hy: -12, lean: 4, f: [13, 0], b: [-12, 0], h: [21, -34], hb: [-15, -44], a: 1.55, sw: 1.3 })]], a: [[1, Z({ hy: -12, lean: 8, f: [13, 0], b: [-12, 0], h: [21, -34], hb: [-8, -20], a: 1.55, sw: -1.5 }), 'snap']], r: [[.7, Z({ hy: -14, lean: 6, f: [12, 0], b: [-11, 0], h: [20, -33], hb: [-6, -19], a: 1.5, sw: .6 })]] },
};
function bellPose(v) {
  const s = wave(v.t, 1.9), I = Z({ hy: -24 + (s > 0 ? 1 : 0), sw: s * .14, h: [17, -34], a: 1.45 }), c = (v.stride || 0) / 38;
  switch (v.anim) {
    case 'walk': case 'run': return Z({ hy: -24 + Math.abs(Math.sin(c * TAU)) * 2, lean: 6, f: foot(c, 11, 6, .55), b: foot(c + .5, 11, 6, .55), h: [4, -38], hb: [12 - Math.sin(c * TAU) * 6, -24], a: -2.6, sw: Math.sin(c * TAU) * .4 });
    case 'jump': case 'fall': return Z({ hy: -27, f: [9, -7], b: [-8, -4], h: [18, -50], hb: [-12, -44], a: -1.3 }); case 'hurt': return Z({ x: -4, lean: -6, h: [13, -34], hb: [5, -36], a: -1.8, sw: 1 });
    case 'stagger': { const w = wave(v.t, 5); return Z({ x: w * 2, hy: -14, lean: 9 + w * 2, h: [20, -33], hb: [15, -31], a: 1.45, sw: w * .9 }); } case 'dead': return Z({ lean: -3, h: [12, -30], hb: [-8, -24], a: -.6, sw: .6 });
  } return moved(I, ZT, v);
}
const BELL = [[0, 5], [2, 7], [4, 7.6], [8, 8], [12, 8.6], [15, 10], [18, 12.5], [20, 13]]; // výška, půlka šířky
function drawBell(v) {
  const p = zb, q = flinch(bellPose(v), Z({ x: -5, lean: -8, h: [11, -36], hb: [3, -38], a: -2, sw: 1.2 }), v), dead = v.anim === 'dead'; p.clear();
  const x = ZX + q.x, hy = ZY + q.hy, sx = x + q.lean, sy = hy - 24, Hf = [x + q.h[0], ZY + q.h[1]], Hb = [x + q.hb[0], ZY + q.hb[1]], ring = !dead && (v.anim === 'umiracek' || v.anim === 'ozvuk') && v.phase !== 'recovery';
  const leg = (f, c) => { const X = ZX + f[0], Y = ZY + f[1] - 1; bend(p, x, hy, X, Y - 2, 12.4, 1, 3.6, c); p.rect(X - 3, Y - 2, 11, 3, P2); }; leg(q.b, P2); bend(p, sx - 5, sy + 5, ...Hb, 14, -1, 3, P2, P3); p.disc(...Hb, 2.7, B3);
  leg(q.f, P3); p.poly([[sx - 11, sy + 1], [sx + 10, sy + 1], [x + 9, hy + 2], [x + 13, hy + 15], [x + 5, hy + 11], [x, hy + 17], [x - 6, hy + 11], [x - 14, hy + 16], [x - 9, hy]], P2); p.poly([[sx - 4, sy + 1], [sx + 10, sy + 1], [x + 9, hy + 2], [x + 11, hy + 12], [x + 4, hy + 9], [x - 3, hy + 4]], P3); p.line(sx + 5, sy + 4, x + 5, hy, P4); p.line(x - 9, hy - 2, x + 9, hy - 1, W4, 2); p.line(x + 4, hy, x + 5, hy + 12, W4); p.line(x + 6, hy, x + 8, hy + 9, W5);   // provaz místo pásu
  // jho na ramenou, dva sloupky a trám; zvon se v něm houpe
  const top = [sx + 2, sy - 27]; for (const o of [-13, 13]) p.line(sx + o * .8, sy + 3, top[0] + o, top[1] + 2, W2, 3); p.line(sx - 12, sy + 2, sx + 12, sy + 2, W2, 4); p.line(sx - 11, sy + 1, sx + 11, sy + 1, W3);
  const co = Math.cos(-q.sw * .42), si = Math.sin(-q.sw * .42), T = (X, Y) => [top[0] + X * co - Y * si, top[1] + 3 + X * si + Y * co], shape = k => [...BELL.map(([Y, w]) => T(w * k + (k < 1 ? 1.5 : 0), Y)), ...[...BELL].reverse().map(([Y, w]) => T(-w * k + (k < 1 ? 1.5 : 0), Y))];
  p.poly(shape(1), F1); p.poly(shape(.74), W4); p.poly(shape(.4), F3); p.line(...T(-10, 15), ...T(10, 15), W2); p.line(...T(-13, 20), ...T(13, 20), W5, 2); p.line(...T(3, 2), ...T(5, 9), F4); p.poly([T(-11, 20), T(11, 20), T(9, 23), T(-9, 23)], P1);
  const crack = [T(6, 20), T(4, 15), T(7, 12), T(3, 8), T(5, 5)], g = !dead && (ring || wave(v.t, 3) > -.2); for (let i = 0; i < 4; i++) { p.line(...crack[i], ...crack[i + 1], P1, 3); if (g) p.line(...crack[i], ...crack[i + 1], ring ? X2 : X1); }
  for (const o of [-1, 6]) { const e = T(o, 11); p.rect(R(e[0]) - 1, R(e[1]), 3, pained(v) || dead ? 1 : 3, P1); if (!dead) p.px(e[0], R(e[1]) + (pained(v) ? 0 : 1), X2); }
  p.line(top[0] - 16, top[1] + 1, top[0] + 16, top[1] + 1, W2, 5); p.line(top[0] - 15, top[1] - 1, top[0] + 15, top[1] - 1, W4); for (const o of [-13, 13]) p.disc(top[0] + o, top[1] + 1, 1.5, B2);
  // srdce zvonu jako kladivo
  const c = Math.cos(q.a), s = Math.sin(q.a), at = u => [Hf[0] + c * u, Hf[1] + s * u]; p.line(...at(-12), ...at(20), B1, 3); p.line(...at(-11), ...at(19), B3); p.disc(...at(24), 7, B1); p.disc(...at(24), 5.4, B2); p.disc(at(24)[0] + 1.5, at(24)[1] - 1.5, 2.6, B4); p.disc(...at(32), 2.4, B2); p.disc(...at(-12), 2.5, W4);
  bend(p, sx + 6, sy + 5, ...Hf, 14, -1, 3.4, P3, P4); p.disc(...Hf, 3, B4); p.outline(P1);
  if (ring && v.fx !== false) for (let r = 0; r < 3; r++) { const rr = 16 + ((v.t * 34 + r * 9) % 27); for (let a = 0; a < TAU; a += .12) if (Math.sin(a * 7 + r) > -.1) { const X = top[0] + Math.cos(a) * rr, Y = top[1] + 14 + Math.sin(a) * rr * .8; if (!p.get(R(X), R(Y))) p.px(R(X), R(Y), r & 1 ? X1 : X2); } }
  const tip = u => { const z = bellPose(u); return [ZX + z.x + z.h[0] + Math.cos(z.a) * 26, ZY + z.h[1] + Math.sin(z.a) * 26]; }, an = base(v); if (an === 'odbiti' || an === 'rozhoupani') { trail(p, tip, v, 7.5, .6); glint(p, ...tip(v), v, an === v.anim ? .74 : .5); } if (an === 'ozvuk') glint(p, ...tip(v), v); if (an === 'umiracek') glint(p, top[0] + 4, top[1] + 14, v);
  return { buf: p, ox: ZX, oy: ZY };
}

// ============ Slojová saň: drak z uhlí, který hoří zevnitř ============
const db = new Pix(380, 170), DX = 170, DY = 146;
const D = o => ({ x: 0, y: 0, tilt: 0, n: [34, -27], jaw: .1, tail: [-58, -8], wing: .1, hot: 0, l: 0, ...o });
const DT = {
  tesaky: { s: [[.45, D({ x: -8, tilt: -.1, n: [16, -48], jaw: .7, tail: [-60, -5], wing: .5 }), 'snap'], [1, D({ x: -12, tilt: -.14, n: [11, -51], jaw: 1, tail: [-60, -4], wing: .6 })]], a: [[.45, D({ x: 6, tilt: .05, n: [44, -28], jaw: 1, tail: [-56, -16], wing: .3 }), 'lin'], [1, D({ x: 9, tilt: .08, n: [47, -17], jaw: 0, tail: [-54, -20], wing: .2 })]], r: [[.5, D({ x: 8, tilt: .06, n: [42, -15], jaw: .1, tail: [-56, -12] })]] },
  ocas: { s: [[.45, D({ x: -3, n: [22, -30], tail: [-52, -48], wing: .3, jaw: .3 }), 'snap'], [1, D({ x: -6, n: [18, -32], tail: [-46, -58], wing: .4, jaw: .4 })]], a: [[.5, D({ x: 3, n: [28, -40], tail: [20, -7], wing: .7 }), 'lin'], [1, D({ x: 4, n: [28, -42], tail: [74, -7], wing: .7 })]], r: [[.5, D({ x: 3, n: [30, -36], tail: [30, -5], wing: .4 })]] },
  plamen: { s: [[.35, D({ x: -4, n: [22, -40], jaw: .1, hot: .5, tail: [-60, -5] }), 'snap'], [1, D({ x: -10, tilt: -.08, n: [14, -44], jaw: .3, hot: 1, tail: [-60, -4], wing: .5 })]], a: [[.2, D({ x: 4, tilt: .04, n: [34, -30], jaw: 1.2, hot: 1, wing: .8 }), 'snap'], [1, D({ x: 4, tilt: .05, n: [35, -27], jaw: 1.2, hot: 1, wing: .8 })]], r: [[.5, D({ x: 3, tilt: .05, n: [36, -14], jaw: .5, hot: .1 })]] },
  zar: { s: [[.45, D({ x: -6, tilt: -.34, n: [22, -58], jaw: .5, hot: .8, tail: [-60, -4], wing: 1 }), 'snap'], [1, D({ x: -8, tilt: -.42, n: [20, -63], jaw: .8, hot: 1, tail: [-60, -3], wing: 1.2 })]], a: [[1, D({ x: 4, y: 3, tilt: .08, n: [40, -14], jaw: .8, hot: 1, tail: [-58, -20], wing: .1 }), 'snap']], r: [[.6, D({ x: 3, y: 2, tilt: .06, n: [38, -14], jaw: .4, hot: .4 })]] },
};
function wyrmPose(v) {
  const s = wave(v.t, 1.7), I = D({ y: s > 0 ? 1 : 0, n: [34, -27 + s * 1.5], tail: [-58, -8 + wave(v.t, 1.3) * 4], hot: .15 + (s > .6 ? .2 : 0) }), c = (v.stride || 0) / 34;
  switch (v.anim) {
    case 'walk': case 'run': return D({ y: Math.abs(Math.sin(c * TAU)) * 1.5, n: [35 + Math.sin(c * TAU) * 2, -24], tail: [-58, -9 + Math.sin(c * TAU) * 6], l: c || .001, wing: .2 }); case 'jump': case 'fall': return D({ y: -3, n: [32, -36], wing: 1.2, jaw: .4 });
    case 'hurt': return D({ x: -4, tilt: -.08, n: [24, -34], jaw: .8, wing: .5 }); case 'stagger': { const w = wave(v.t, 4.5); return D({ x: w * 2, y: 7, n: [38 + w * 4, -9], jaw: .5, tail: [-60, -3] }); }
    case 'dead': { const k = Math.min(1, v.t / .6) ** 2; return D({ y: mix(0, 11, k), n: [mix(30, 48, k), mix(-30, -6, k)], jaw: .7, tail: [-62, -3], hot: 1 - k * 1.2 }); }
  } return moved(I, DT, v);
}
function drawWyrm(v) {
  const p = db, q = flinch(wyrmPose(v), D({ x: -5, tilt: -.1, n: [22, -36], jaw: .9, wing: .5 }), v), dead = v.anim === 'dead', hot = q.hot > .6; p.clear(); const co = Math.cos(q.tilt), si = Math.sin(q.tilt), T = (x, y) => [DX + q.x - 16 + (x + 16) * co - (y + 20) * si, DY - 20 + q.y + (x + 16) * si + (y + 20) * co], seam = dead && q.hot < .2 ? F1 : hot ? F4 : F2, seam2 = hot ? F3 : F1;
  const curve = (a, b, c, u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * c[1]];
  const leg = (x, i, c, d) => { const a = T(x, -16), lift = q.tilt < -.2 && x > 0, s = q.l ? foot(q.l + i * .25, 8, 5, .6) : [0, 0], X = lift ? a[0] + 11 : DX + q.x + x + s[0] + 2, Y = lift ? a[1] + 10 : DY - 1 + s[1]; p.limb(...a, X - 5, (a[1] + Y) / 2, 7, 5, c); p.limb(X - 5, (a[1] + Y) / 2, X, Y - 3, 5, 3.6, d); for (const o of [-1, 3, 7]) { p.limb(X + o - 1, Y - 2, X + o + 3, Y - 1, 1.8, .8, B1); p.px(X + o + 4, Y - 1, B4); } };
  const wing = (dx, c, m) => { const r = T(-4 + dx, -34), up = q.wing, f = [[-26, -10 - up * 32], [-34, 0 - up * 18], [-32, 9 - up * 5]].map(([a, b]) => [r[0] + a, r[1] + b]), k = [r[0] - 9, r[1] - 12 - up * 17]; p.poly([r, k, f[0], [mix(f[0][0], f[1][0], .5) + 5, mix(f[0][1], f[1][1], .5) + 2], f[1], [mix(f[1][0], f[2][0], .5) + 5, mix(f[1][1], f[2][1], .5) + 1], f[2], [r[0] - 8, r[1] + 7]], m); p.limb(...r, ...k, 3, 2, c); for (const t of f) p.line(...k, ...t, c, 2); };
  wing(6, P1, P2); leg(-15, 0, P2, P1); leg(15, 1, P2, P1);
  // ocas: řetěz balvanů
  const tail = () => { const a = T(-22, -20), e = [DX + q.x + q.tail[0], DY - 4 + q.tail[1]], front = q.tail[0] > 0, m = front ? [DX + q.x - 30, DY - 2] : [(a[0] + e[0]) / 2 - 4, Math.max(a[1], e[1]) + (q.tail[1] < -30 ? -4 : 8)]; for (let i = 0; i <= 26; i++) { const u = i / 26, c = curve(a, m, e, u), r = mix(9, 2.6, u), y = Math.min(DY - r, c[1]); p.disc(c[0], y, r, i % 4 < 2 ? P2 : P3); if (i % 4 === 0) p.line(c[0] - 1, y - r + 1, c[0] + 1, y + r - 1, seam2); } const y = Math.min(DY - 5, e[1]); p.disc(e[0], y, 6, P3); for (let i = 0; i < 6; i++) { const a2 = i / 6 * TAU + .3; p.poly([[e[0] + Math.cos(a2 - .4) * 4, y + Math.sin(a2 - .4) * 4], [e[0] + Math.cos(a2) * 11, Math.min(DY - 1, y + Math.sin(a2) * 11)], [e[0] + Math.cos(a2 + .4) * 4, y + Math.sin(a2 + .4) * 4]], B1); } p.disc(e[0], y, 2.4, seam); };
  if (q.tail[0] <= 0) tail();
  const b0 = T(-17, -21), b1 = T(14, -23); p.limb(...b0, ...b1, 14, 15.5, P2); p.limb(...T(-15, -25), ...T(13, -28), 9, 10, P3); p.limb(...T(-10, -10), ...T(17, -11), 4, 5, seam2); for (let i = 0; i < 6; i++) p.line(...T(-14 + i * 6, -14), ...T(-13 + i * 6, -6), P2, 2);
  for (const [a, b, c, d] of [[-22, -27, -14, -20], [-14, -20, -9, -29], [-9, -29, 0, -22], [0, -22, 8, -32], [8, -32, 18, -23], [0, -22, 3, -14], [-14, -20, -15, -13]]) { p.line(...T(a, b), ...T(c, d), seam2, 2); p.line(...T(a, b), ...T(c, d), seam); }
  for (let i = 0; i < 6; i++) { const a = T(-22 + i * 8, -33 - (i % 3)); p.poly([[a[0] - 4, a[1] + 3], [a[0] - 4 + si * 9, a[1] - 9 - i % 2 * 3], [a[0] + 4, a[1] + 3]], B1); p.line(a[0] - 3, a[1] - 6, a[0] + 2, a[1] + 1, B2); }
  leg(-9, 2, P3, P2); leg(21, 3, P3, P2); wing(0, P3, P4);
  // krk a hlava
  const n0 = T(17, -26), h = [DX + q.x + q.n[0], Math.min(DY - 11 - q.jaw * 9, DY + q.n[1])], nm = [n0[0] + 7, Math.min(n0[1], h[1]) - 5]; for (let i = 0; i <= 14; i++) { const u = i / 14, c = curve(n0, nm, h, u); p.disc(...c, mix(11, 7, u), i % 3 ? P3 : P2); if (i % 3 === 0) { p.line(c[0] - 4, c[1] - 6, c[0] + 5, c[1] + 6, seam2); p.poly([[c[0] - 5, c[1] - 6], [c[0] - 8, c[1] - 14], [c[0] + 1, c[1] - 7]], B1); } if (hot) p.disc(c[0] + 2, c[1] + 3, 2.6, i % 2 ? F3 : F4); }
  const j = q.jaw, [hx, hy] = h, lo = [hx + 21 * Math.cos(j * .45), hy + 6 + 19 * Math.sin(j * .6)]; p.poly([[hx - 5, hy + 2], [hx + 4, hy + 3], lo, [lo[0] - 3, lo[1] + 4], [hx - 1, hy + 10]], P2); if (j > .2) p.poly([[hx + 1, hy + 1], [hx + 18, hy - j * 5], [lo[0] - 3, lo[1]]], hot ? F3 : D2); p.poly([[hx - 9, hy - 7], [hx + 4, hy - 9 - j * 2], [hx + 23, hy - 4 - j * 8], [hx + 24, hy + 1 - j * 7], [hx + 3, hy + 4], [hx - 8, hy + 5]], P3); p.line(hx - 5, hy - 7, hx + 20, hy - 5 - j * 7, P4, 2);
  for (let i = 0; i < 4; i++) { p.line(hx + 7 + i * 4, hy + 3 - j * (2 + i * 1.6), hx + 7 + i * 4, hy + 6 - j * (2 + i * 1.6), B5); if (j > .3) p.px(hx + 8 + i * 3, hy + 5 + j * (2 + i * 2), B4); } for (const o of [0, 5]) p.poly([[hx - 7 + o, hy - 6], [hx - 21 + o, hy - 17 + o], [hx - 2 + o, hy - 8]], o ? B3 : B1); p.rect(R(hx + 5), R(hy - 5 - j * 3), 4, 2, P1); if (!dead) p.rect(R(hx + 6), R(hy - 5 - j * 3), pained(v) ? 1 : 3, 1, F4); p.px(hx + 21, hy - 3 - j * 7, seam);
  if (q.tail[0] > 0) tail(); p.outline(P1);
  if (v.anim === 'plamen' && v.phase === 'active') for (let i = 0; i < 150; i++) { const z = (i * 73 % 151) / 151, u = (z + v.t * 2.6) % 1, x = hx + 16 + u * 118, w = 4 + u * 21, y = Math.min(DY - 1, mix(hy + 2, DY - 24, Math.min(1, u * 1.3)) + Math.sin(i * 2.4 + v.t * 9) * w), r = (1 - Math.abs(u - .45)) * 5.5; p.disc(x, y, r, u < .3 ? F4 : u < .62 ? F3 : i % 3 ? F2 : F1); }
  if (hot && v.phase === 'startup' && v.fx !== false) for (let i = 0; i < 12; i++) { const u = (v.t * 1.7 + i / 12) % 1; p.px(hx + 20 - Math.sin(i * 2.4) * 14 * (1 - u), hy + 2 + Math.cos(i * 2.4) * 16 * (1 - u), u > .5 ? F4 : F3); }
  const mouth = u => { const z = wyrmPose(u); return [DX + z.x + z.n[0] + 18, DY + z.n[1] + 2]; }; if (v.anim === 'tesaky') { trail(p, mouth, v, 7, .6); glint(p, hx + 18, hy, v); } if (v.anim === 'ocas') { trail(p, u => { const z = wyrmPose(u); return [DX + z.x + z.tail[0], Math.min(DY - 5, DY - 4 + z.tail[1])]; }, v, 6, .6); glint(p, DX + q.x + q.tail[0], DY - 4 + q.tail[1], v); } if (v.anim === 'plamen' || v.anim === 'zar') glint(p, hx + 16, hy + 1, v);
  return { buf: p, ox: DX, oy: DY };
}

// ============ Jantarová královna: kapka pryskyřice, ve které uvízl celý dvůr ============
const qb = new Pix(340, 170), QX = 140, QY = 146;
const Q = o => ({ w: 33, h: 42, x: 0, y: 0, lean: 0, arm: 0, up: 0, ...o });
const QT = {
  zezlo: { s: [[.45, Q({ w: 30, h: 48, x: -10, lean: -16, arm: -.35, up: 26 }), 'snap'], [1, Q({ w: 28, h: 52, x: -14, lean: -21, arm: -.45, up: 30 })]], a: [[.4, Q({ w: 35, h: 33, x: 6, lean: 12, arm: 1 }), 'snap'], [1, Q({ w: 35, h: 33, x: 6, lean: 12, arm: 1 })]], r: [[.4, Q({ w: 36, h: 34, x: 4, lean: 6, arm: .4 })]] },
  dosednuti: { s: [[.36, Q({ w: 45, h: 21 }), 'snap'], [.46, Q({ w: 47, h: 18 })], [.6, Q({ w: 22, h: 62 }), 'snap'], [1, Q({ w: 34, h: 40 })]], a: [[.3, Q({ w: 42, h: 32 })], [1, Q({ w: 44, h: 30 })]], r: [[.12, Q({ w: 53, h: 17 }), 'snap'], [.55, Q({ w: 46, h: 24 })]] },
  smola: { s: [[.45, Q({ w: 26, h: 54, arm: .15, up: 44 }), 'snap'], [1, Q({ w: 24, h: 58, arm: .18, up: 50 })]], a: [[1, Q({ w: 46, h: 24, arm: .35, up: -20 }), 'snap']], r: [[.6, Q({ w: 43, h: 27, arm: .25, up: -16 })]] },
};
function queenPose(v) {
  const s = wave(v.t, 2.3), I = Q({ w: 33 + s * 1.4, h: 42 - s * 2 }), c = (v.stride || 0) / 40 % 1;
  switch (v.anim) {
    case 'walk': case 'run': { const u = Math.sin(c * TAU); return Q({ w: 34 - u * 5, h: 41 + u * 7, y: -Math.max(0, u) * 2, lean: 7 }); } case 'jump': return Q({ w: 27, h: 52 }); case 'fall': return Q({ w: 30, h: 47 }); case 'hurt': return Q({ w: 38, h: 34, lean: -12 });
    case 'stagger': { const w = wave(v.t, 6); return Q({ w: 43 + w * 2, h: 26 - w * 2, lean: w * 7 }); } case 'dead': { const k = Math.min(1, v.t / .5); return Q({ w: mix(38, 56, k), h: mix(38, 6, k) }); }
  } return moved(I, QT, v);
}
const LEAF = ['..g..', '.ggg.', 'ggwgg', '.gwg.', '..w..'], FLY = ['a...a', '.aba.', 'bbbbb', '.b.b.'], RING = ['.yyy.', 'y...y', 'y...y', '.yyy.'];
function drawQueen(v) {
  const p = qb, q = flinch(queenPose(v), Q({ w: 38, h: 33, lean: -13 }), v), x = QX + q.x, y = QY + q.y, dead = v.anim === 'dead', row = u => (u < .2 ? 1 - (.2 - u) * .3 : Math.sqrt(Math.max(0, 1 - ((u - .2) / .82) ** 2.5))), at = (X, Y) => [x + X * q.w + q.lean * Math.max(0, Y) ** 1.3, y - Y * q.h]; p.clear();
  const arm = Math.abs(q.arm) > .03; let tip = at(.9, .5); if (arm) { const s = at(.6, .55), L = q.arm * 62; tip = [s[0] + L + (q.arm > 0 ? 14 : -8), Math.min(y - 14, y - q.h * .45 - q.up)]; p.limb(...s, ...tip, 8, 4.5, F1); p.limb(s[0], s[1] - 1, tip[0], tip[1] - 1, 5, 2.6, F2); const d = q.arm > 0 ? Math.max(.1, 1 - q.up / 40) : -.3, e = [tip[0] + 15 * d, tip[1] - 13 * (1 - d) * Math.sign(q.up || 1)]; p.limb(...tip, ...e, 2.4, 2, W2); p.disc(...e, 5.5, W4); p.disc(...e, 4, F3); p.disc(e[0] + 1, e[1] - 1, 1.6, B5); tip = e; }   // žezlo z kořene
  for (let j = 0; j <= q.h; j++) { const u = j / q.h, half = row(u) * q.w + Math.sin(v.t * 5 + u * 7) * (q.h > 10 ? 1.2 : .3), cx = x + q.lean * u ** 1.3; for (let i = -R(half); i <= half; i++) { const e = i / half; let c = F2; if (e < -.8 || u < .06) c = W3; else if (e < -.55 || u < .13) c = F1; else if (e > .25 && u > .5 && e < .82 && u < .92) c = F3; else if (e < -.3 && (i + j) % 2) c = F1; p.px(cx + i, y - 1 - j, c); } }
  if (q.h > 14) { const f = (n, a) => Math.sin(v.t * (.7 + n * .2) + a), thing = (rows, X, Y, map) => { const [a, b] = at(X, Y); p.stamp(rows, R(a) - 2, R(b) - 2, map); };
    thing(LEAF, -.5 + f(0, 1) * .04, .3 + f(1, 0) * .04, { g: W2, w: W4 }); thing(FLY, .52 + f(1, 2) * .04, .33 + f(2, 1) * .04, { a: B5, b: P1 }); thing(RING, .2 + f(2, 0) * .05, .2 + f(0, 2) * .03, { y: F4 }); thing(FLY, -.2 + f(3, 0) * .04, .16, { a: B4, b: P2 });
    if (q.h > 24) { const s = at(-.3 + f(1, 1) * .04, .6); p.disc(...s, 5, B4); p.rect(s[0] - 3, s[1] + 3, 6, 3, B4); for (const o of [-2, 2]) p.rect(R(s[0] + o) - 1, R(s[1]) - 1, 2, 3, P1); for (let i = -2; i < 3; i += 2) p.px(s[0] + i, s[1] + 5, P1); }   // čí to byla lebka, nikdo neví
    // tvář
    const E = at(.36, .68); for (const o of [-5, 5]) { p.rect(R(E[0] + o) - 1, R(E[1]) - 1, 4, pained(v) ? 1 : 4, P1); if (!pained(v) && !dead) p.px(E[0] + o + 1, E[1], B5); p.line(E[0] + o - 2, E[1] - 4 + (o < 0 ? 0 : -1), E[0] + o + 3, E[1] - 4 + (o < 0 ? -1 : 0), W2); } p.line(E[0] - 2, E[1] + 8, E[0] + 4, E[1] + 8, W1); if (v.phase === 'startup') p.disc(E[0] + 1, E[1] + 8, 2.5, W1); }
  const cr = at(.02, 1), o = q.h > 14 ? 2 : -2; for (let i = -2; i <= 2; i++) { const X = cr[0] + i * 6, Y = cr[1] + Math.abs(i) * 1.3 + o; p.poly([[X - 4, Y + 1], [X + i, Y - 13 + Math.abs(i) * 2.4], [X + 4, Y + 1]], W4); p.line(X, Y, X + i, Y - 11 + Math.abs(i) * 2.4, W5); p.disc(X + i, Y - 13 + Math.abs(i) * 2.4, 1.6, i ? D1 : F4); } p.line(cr[0] - 15, cr[1] + 3 + o, cr[0] + 15, cr[1] + 3 + o, W2, 3);
  const sh = at(.55, .8); if (q.h > 14) { p.rect(R(sh[0]), R(sh[1]), 8, 2, B5); p.rect(R(sh[0]) + 6, R(sh[1]) + 2, 3, 4, F4); } for (let i = 0; i < 7; i++) { const u = (v.t * .5 + i / 7) % 1, c = at(-.6 + i * .2, u * .7); if (p.get(R(c[0]), R(c[1])) === F2) p.px(...c, F4); } p.outline(P1);
  if (v.anim === 'zezlo') { glint(p, ...tip, v); if (v.phase === 'active' && v.fx !== false) for (const i of [-1, 0, 1]) p.line(x + 26, tip[1] + i * 6, tip[0] - 16, tip[1] + i * 6, i ? F3 : B5); } if (v.anim === 'smola') glint(p, ...tip, v); if (v.anim === 'dosednuti') { glint(p, x, y - 3, v); if (v.phase === 'active') for (const i of [-2, -1, 0, 1, 2]) p.line(x + i * 14, y - q.h - 18, x + i * 14, y - q.h - 32, B5); }
  return { buf: p, ox: QX, oy: QY };
}
/** V dole je tma: tmavá srst a uhlí se o stupeň zesvětlí, aby se strážce neztratil ve skále. Obrys zůstává. */
const lit = (draw, pairs) => { const map = new Map(pairs); return v => { const d = draw(v), a = d.buf.d; for (let i = 0; i < a.length; i++) { const c = map.get(a[i]); if (c !== undefined) a[i] = c; } return d; }; };
export const WARDENS = { krtek: lit(drawMole, [[P2, P3], [P3, P5], [P4, S2], [P5, S3]]), zvonik: lit(drawBell, [[P2, P4], [P3, P5], [P4, S2]]), san: lit(drawWyrm, [[P2, P3], [P3, B1], [P4, B2]]), kralovna: drawQueen };
