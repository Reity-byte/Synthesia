// Oldřich Cvik, hodinář radniční věže: na prsou ciferník, v zádech natahovací klíč, v rukou velká ručička.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, legs } from './arenarig.js';
const { P1, P2, P3, P4, V1, V2, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3, F3 } = C, TAU = Math.PI * 2;
const OX = 150, OY = 130, buf = new Pix(300, 160);
// g = ruce na ručičce, a = kam míří hrot, fwd a back = kolik je jí před a za rukama
const K = o => ({ x: 0, hy: -17, lean: 0, f: [6, 0], b: [-6, 0], g: [9, -24], a: -1.35, fwd: 40, back: 20, hd: [0, 0], ...o });
const beat = (a, o = {}) => K({ x: 7, hy: -13, lean: 8, f: [17, 0], b: [-12, 0], g: [18, -22], a, fwd: 30, back: 28, hd: [2, 1], ...o });
const T = {
  ctvrt: { // čtvrthodina: ručička naležato, zatažená až za záda
    s: [[.45, K({ x: -6, hy: -13, lean: -5, f: [12, 0], b: [-14, 0], g: [-10, -25], a: 0, fwd: 34, back: 30, hd: [1, 1] }), 'snap'], [1, K({ x: -10, hy: -12, lean: -8, f: [13, 0], b: [-18, 0], g: [-17, -25], a: 0, fwd: 33, back: 30, hd: [2, 1] })]],
    a: [[.4, K({ x: 9, hy: -12, lean: 13, f: [22, 0], b: [-15, 0], g: [22, -25], a: 0, fwd: 52, back: 12, hd: [2, 1] }), 'lin'], [1, K({ x: 10, hy: -12, lean: 13, f: [22, 0], b: [-15, 0], g: [23, -25], a: 0, fwd: 52, back: 12, hd: [2, 1] })]], r: [[.4, K({ x: 7, hy: -13, lean: 8, f: [18, 0], b: [-12, 0], g: [17, -24], a: 0 })]] },
  pul: { // půl: ručička svisle nad hlavou, padá z dvanáctky na šestku
    s: [[.18, K({ hy: -14, lean: 4, g: [12, -18], a: -.8 })], [.5, K({ x: -4, hy: -19, lean: -5, f: [11, 0], b: [-10, 0], g: [-3, -50], a: -1.75, fwd: 42, back: 16, hd: [0, -1] }), 'snap'], [1, K({ x: -6, hy: -19, lean: -7, f: [12, -3], b: [-12, 0], g: [-6, -53], a: -1.95, fwd: 42, back: 16, hd: [-1, -1] })]],
    a: [[.45, K({ x: 5, hy: -14, lean: 9, f: [18, 0], b: [-12, 0], g: [20, -34], a: -.5, fwd: 44, back: 14, hd: [2, 1] }), 'lin'], [1, K({ x: 8, hy: -11, lean: 15, f: [20, 0], b: [-13, 0], g: [24, -14], a: .28, fwd: 40, back: 14, hd: [2, 3] }), 'lin']], r: [[.55, K({ x: 8, hy: -11, lean: 14, f: [20, 0], b: [-13, 0], g: [24, -13], a: .3, fwd: 40, back: 14, hd: [2, 3] })]] },
  odbijeni: { // tři rány krátkým držením: ručičku chytí uprostřed a kýve jí jako srdcem zvonu
    s: [[.5, K({ x: -4, hy: -13, lean: -4, f: [11, 0], b: [-11, 0], g: [-3, -30], a: -2.5, fwd: 30, back: 28, hd: [1, 0] }), 'snap'], [1, K({ x: -6, hy: -13, lean: -6, f: [12, 0], b: [-13, 0], g: [-6, -31], a: -2.75, fwd: 30, back: 28, hd: [1, 0] })]],
    a: [[1, beat(.12), 'lin']], r: [[.5, beat(.3)]] },
  odbijeni2: { from: beat(.12), s: [[1, beat(.95, { x: 2, lean: 3, g: [12, -15] }), 'snap']], a: [[1, beat(-.45, { g: [19, -27] }), 'lin']], r: [[.5, beat(-.4)]] },
  odbijeni3: { from: beat(-.45), s: [[1, beat(-1.5, { x: 1, lean: 1, g: [9, -34] }), 'snap']], a: [[1, beat(.35, { x: 10, lean: 12, g: [22, -19] }), 'lin']], r: [[.6, beat(.4, { x: 9, lean: 11, g: [21, -17], hd: [2, 3] })]] },
  pulnoc: { // půlnoc: vytáhne se na špičky, ručička naležato nad hlavou, klíč v zádech se protáčí, pak se celý roztočí
    s: [[.2, K({ hy: -12, lean: 3, g: [6, -18], a: -.3 })], [.45, K({ hy: -20, f: [3, -2], b: [-3, -1], g: [0, -54], a: 0, fwd: 36, back: 34, hd: [0, -1] }), 'snap'], [1, K({ hy: -21, f: [3, -3], b: [-3, -2], g: [0, -56], a: .001, fwd: 38, back: 36, hd: [0, -1] })]],
    a: [[1, K({ hy: -15, g: [0, -25], a: 0, fwd: 48, back: 40 })]], live: v => { const u = v.progress * TAU * 3, c = Math.cos(u); return { a: c >= 0 ? .001 : Math.PI, fwd: 16 + Math.abs(c) * 32, back: 12 + Math.abs(c) * 26, g: [c * 6, -25], lean: Math.sin(u) * 2, f: [5 + c * 3, 0], b: [-5 - c * 3, 0] }; },
    rFrom: K({ hy: -12, lean: 6, g: [12, -20], a: .2, f: [10, 0], b: [-10, 0] }), r: [[.75, K({ hy: -11, lean: 9, g: [14, -30], a: 1.4, fwd: 28, back: 26, f: [9, 0], b: [-9, 0], hd: [2, 5] })]] },
  kyvadlo: { // kyvadlo: dřep, hrot daleko vzadu na zemi, pak smete zem na obě strany
    s: [[.45, K({ x: -3, hy: -10, lean: 5, f: [13, 0], b: [-13, 0], g: [-5, -14], a: 2.95, fwd: 46, back: 16, hd: [2, 2] }), 'snap'], [1, K({ x: -4, hy: -9, lean: 6, f: [14, 0], b: [-14, 0], g: [-8, -13], a: 2.93, fwd: 48, back: 14, hd: [2, 3] })]],
    a: [[.3, K({ hy: -10, lean: 6, f: [13, 0], b: [-12, 0], g: [3, -13], a: 1.75, fwd: 12, back: 12, hd: [2, 2] }), 'lin'], [.65, K({ x: 3, hy: -10, lean: 7, f: [15, 0], b: [-12, 0], g: [11, -13], a: .2, fwd: 46, back: 14, hd: [2, 2] }), 'lin'], [1, K({ x: 1, hy: -10, lean: 4, f: [14, 0], b: [-12, 0], g: [-7, -13], a: 2.95, fwd: 48, back: 14, hd: [0, 2] }), 'lin']],
    r: [[.5, K({ hy: -10, lean: 3, f: [13, 0], b: [-12, 0], g: [-6, -14], a: 2.9, fwd: 46, back: 14, hd: [1, 3] })]] },
  poledne: { // poledne: sedne až na paty a hrot míří přímo vzhůru
    s: [[.45, K({ hy: -8, lean: 2, f: [11, 0], b: [-10, 0], g: [8, -13], a: -1.57, fwd: 34, back: 10, hd: [1, 0] }), 'snap'], [1, K({ hy: -6, lean: 2, f: [12, 0], b: [-11, 0], g: [8, -11], a: -1.57, fwd: 32, back: 9, hd: [1, -1] })]],
    a: [[.4, K({ hy: -21, lean: 2, f: [4, 0], b: [-4, 0], g: [7, -46], a: -1.57, fwd: 48, back: 14, hd: [0, -2] }), 'lin'], [1, K({ hy: -21, lean: 2, f: [4, 0], b: [-4, 0], g: [7, -47], a: -1.57, fwd: 48, back: 14, hd: [0, -2] })]], r: [[.4, K({ hy: -16, g: [8, -34], a: -1.5 })]] },
};
const pose = poser(K({}), {
  idle: v => { const s = Math.floor(v.t * 2) & 1; return { hy: -17 + s, g: [9, -24 + s], a: -1.35 + s * .05 }; },              // tiká, nepluje
  walk: () => ({ g: [8, -25], a: -1.1 }), run: () => ({ g: [5, -23], a: 2.75, fwd: 42 }), kryt: { hy: -14, f: [9, 0], b: [-9, 0], g: [15, -27], a: -1.45, fwd: 30, back: 24, hd: [-1, 2] }, air: { g: [9, -32], a: -.9 },
  hurt: { g: [6, -29], a: -1.9 }, stagger: w => ({ g: [15, -26], a: 1.45 + w * .05, fwd: 24, back: 30, f: [8, 0], b: [-8, 0] }), dead: { g: [6, -26], a: -1.6 },
}, T, { stride: 40, step: 9, dash: 13 });
const tipOf = q => [OX + q.g[0] + Math.cos(q.a) * q.fwd, Math.min(OY - 2, OY + q.g[1] + Math.sin(q.a) * q.fwd)];
/** Ručička radničních hodin: dřík, kroužek a srdcový hrot. */
export function clockHand(p, x, y, a, fwd, back, put = (X, Y, c, t) => p.disc(X, Y, t, c)) {
  const co = Math.cos(a), si = Math.sin(a), at = (u, w = 0) => [x + co * u - si * w, y + si * u + co * w], n = Math.sign(fwd) || 1;
  for (const e of [1, 0]) { const ink = e ? P1 : 0; p.line(...at(-back), ...at(fwd - 12), ink || A1, e ? 5 : 3); if (!e) p.line(...at(-back, -1), ...at(fwd - 12, -1), A2);
    for (let i = 0; i <= 15; i++) { const w = i < 8 ? 1 + i * .62 : (15 - i) * .82; for (let k = -w - e; k <= w + e; k++) { const q = at(fwd - 15 + i, k); p.px(q[0], q[1], ink || (k < -w + 1.5 ? B5 : Math.abs(k) < 1.2 && i < 9 && i > 3 ? P1 : k > w - 1.2 ? A1 : A3)); } }
    const c = at(-back); p.disc(...c, 3.4 + e, ink || W4); if (!e) p.disc(...c, 1.3, P1); }
}
const HEAD = ['..kkkkk..', '..KKKKk..', '.WWWWWWW.', '..hSSSS..', '.hhSgSk..', '..hSSSnn.', '..sSmmm..', '...sSS...'];
export function drawCvik(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const n = v.pieces ?? 3;
  const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 16, G = [OX + q.g[0], OY + q.g[1]], co = Math.cos(q.a), si = Math.sin(q.a), wound = v.phase === 'startup' ? v.progress * 14 : v.t * .8;
  // šosy kabátu a natahovací klíč
  const s = (v.sway || 0) * .7 - (v.vx || 0) * (v.facing || 1) * .02; for (const [o, c] of [[-3, P2], [2, P3]]) p.poly([[x - 5 + o, hy - 3], [x + 2 + o, hy - 3], [x + o + s * .6, hy + 11], [x - 6 + o + s, hy + 13], [x - 8 + o + s, hy + 9]], c);
  if (n) { const kx = x - 11 + (sx - x) * .6, ky = sy + 8, w = Math.cos(wound); p.line(kx + 5, ky, kx, ky, W4, 2); for (const d of [-1, 1]) { p.disc(kx - 1, ky + d * 4 * w, 3, W4); p.disc(kx - 1, ky + d * 4 * w, 1.2, P1); } }
  legs(p, { ox: OX, x }, hy, q.b, OY, -2, { L: 9.4, r: 3, cloth: P2, steel: [P2, A1, A2], boot: P2 });
  const grip = d => [G[0] + co * d, G[1] + si * d], hb = grip(-8), hf = grip(6);
  bend(p, sx - 4, sy + 3, ...hb, 10.5, -1, 2.8, P3, n > 1 ? W3 : B3);
  legs(p, { ox: OX, x }, hy, q.f, OY, 2, { L: 9.4, r: 3, cloth: P3, steel: [P2, A1, A3], boot: P2 });
  p.poly([[sx - 8, sy + 1], [sx - 3, sy - 1], [sx + 6, sy - 1], [sx + 8, sy + 2], [x + 5, hy + 1], [x - 5, hy + 1]], P4); p.poly([[sx - 8, sy + 1], [sx - 3, sy - 1], [x - 2, hy + 1], [x - 5, hy + 1]], P3);
  const cx = sx + 1 + (x - sx) * .4, cy = sy + 7;
  if (n) { // ciferník na prsou ukazuje, kolik má do dalšího útoku
    p.disc(cx, cy, 7.6, W3); p.disc(cx, cy, 6.6, W5); p.disc(cx, cy, 5.4, B5); for (let i = 0; i < 12; i++) p.px(cx + Math.cos(i / 12 * TAU) * 4.6, cy + Math.sin(i / 12 * TAU) * 4.6, i % 3 ? B2 : P1);
    const h = v.phase === 'startup' ? -1.57 + v.progress * TAU : -1.57 + Math.floor(v.t) / 12 * TAU; p.line(cx, cy, cx + Math.cos(h) * 4, cy + Math.sin(h) * 4, P1); p.line(cx, cy, cx + Math.cos(h / 12 + 1) * 2.6, cy + Math.sin(h / 12 + 1) * 2.6, P1); if (n < 3) { p.line(cx - 3, cy - 5, cx, cy - 1, B1); p.line(cx, cy - 1, cx - 2, cy + 4, B1); }
  } else { p.line(sx + 1, sy, x + 1, hy, B4, 3); for (let i = 0; i < 4; i++) p.px(sx + 2 + (x - sx) * i / 4, sy + 3 + i * 3, W4); p.disc(cx - 4, cy + 1, 2, W4); p.line(cx - 4, cy + 3, cx - 3 + s * .3, cy + 9, W5); }   // zbyly kapesní hodinky
  p.rect(R(x) - 6, R(hy) - 1, 12, 2, W3);
  const hx = R(sx + q.hd[0]) - 3, hh = R(sy + q.hd[1]) - 10; p.stamp(HEAD, hx - 1, hh, { k: P2, K: P4, W: W4, h: B3, S: S3, s: S2, g: B5, n: S2, m: B4 }); p.disc(hx + 3, hh + 4, 1.7, W5); p.px(hx + 3, hh + 4, v.phase === 'startup' && v.progress > .5 ? F3 : A3); if (pained(v)) p.rect(hx + 5, hh + 4, 2, 1, P1);
  if (n > 1) { p.rect(hx - 1, hh - 7, 9, 9, A1); p.rect(hx, hh - 7, 2, 8, A2); p.rect(hx - 3, hh + 1, 13, 2, A1); p.line(hx - 2, hh + 1, hx + 9, hh + 1, A2); p.rect(hx - 1, hh - 1, 9, 2, W4); p.px(hx + 5, hh - 1, B5); for (const i of [0, 3, 6]) p.rect(hx + i, hh - 9, 2, 2, A1); }   // cylindr jako věžička s cimbuřím
  p.outline(P1);
  const spin = v.anim === 'pulnoc' && v.phase === 'active';
  if (['ctvrt', 'pul', 'kyvadlo', 'poledne', 'odbijeni', 'odbijeni2', 'odbijeni3'].includes(v.anim)) trail(p, u => tipOf(pose(u)), v, v.anim === 'ctvrt' || v.anim === 'poledne' ? 3.4 : 5, .7);
  if (spin) for (let i = 0; i < 40; i++) { const u = v.progress * TAU * 3 - i * .1, r = 50; p.disc(OX + Math.cos(u) * r, OY - 25 + Math.sin(u) * 7, 3.4 * (1 - i / 42), i < 12 ? B5 : i < 26 ? B4 : B3); }
  clockHand(p, ...G, q.a, q.fwd, q.back);
  over(p, sx + 5, sy + 3, ...hf, 10.5, -1, 2.5, P4, n > 1 ? A2 : B4); p.disc(...hb, 2.8, P1); p.disc(...hb, 1.9, B4); p.disc(...hf, 3, P1); p.disc(...hf, 2.1, B5);
  if (n > 2) { const gx = sx - 6, gy = sy + 1; for (let i = 0; i < 8; i++) { const u = i / 8 * TAU + wound; p.disc(gx + Math.cos(u) * 5, gy + Math.sin(u) * 5, 2.1, P1); } for (let i = 0; i < 8; i++) { const u = i / 8 * TAU + wound; p.disc(gx + Math.cos(u) * 5, gy + Math.sin(u) * 5, 1.2, W4); } p.disc(gx, gy, 4.6, W4); p.disc(gx + .5, gy - .6, 3, W5); p.disc(gx, gy, 1.2, P1); }   // ozubené kolo na rameni
  if (T[v.anim] && v.anim !== 'pulnoc') glint(p, ...tipOf(q), v, /[23]$/.test(v.anim) ? .3 : .74); if (v.anim === 'pulnoc') glint(p, OX + q.g[0], OY + q.g[1] - 6, v);
  return { buf: p, ox: OX, oy: OY };
}
