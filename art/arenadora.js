// Dora Veřej, strážkyně zrušené brány: nosí jedno její křídlo a bije klepadlem se lví hlavou. Ve druhé fázi drží jen spodní půlku.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, legs, dome, slab, STEEL } from './arenarig.js';
const { P1, P2, P3, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F2, F3, D1 } = C;
const OX = 130, OY = 140, buf = new Pix(260, 160);
// g = ruka s klepadlem, a = kam klepadlo míří, d = střed křídla, da = náklon, dw = kolik ho vidíme (1 = naplocho)
const D = o => ({ x: 0, hy: -15, lean: 1, f: [7, 0], b: [-7, 0], g: [-13, -20], a: -2, d: [13, -22], da: 0, dw: 1, hd: [0, 0], ...o });
const T = {
  klepadlo: { // křídlo odsune stranou, klepadlo vytáhne vysoko za hlavu
    s: [[.2, D({ g: [-10, -14], a: 2.4, lean: 4 })], [.5, D({ x: -4, hy: -16, lean: -7, f: [12, 0], b: [-11, 0], g: [-6, -50], a: -1.9, d: [-13, -22], da: -.12, dw: .8, hd: [0, -1] }), 'snap'], [1, D({ x: -6, hy: -16, lean: -9, f: [13, -3], b: [-12, 0], g: [-10, -52], a: -2.2, d: [-15, -21], da: -.16, dw: .8, hd: [-1, -1] })]],
    a: [[.5, D({ x: 6, hy: -12, lean: 11, f: [19, 0], b: [-13, 0], g: [24, -26], a: .3, d: [-12, -20], da: -.2, dw: .8, hd: [2, 2] }), 'lin'], [1, D({ x: 7, hy: -11, lean: 13, f: [19, 0], b: [-13, 0], g: [27, -12], a: .7, d: [-12, -20], da: -.2, dw: .8, hd: [2, 3] }), 'lin']],
    r: [[.5, D({ x: 6, hy: -11, lean: 11, f: [18, 0], b: [-12, 0], g: [26, -11], a: .8, d: [-10, -20], da: -.15, dw: .8, hd: [2, 3] })]] },
  prirazit: { // schová se celá za křídlo a stáhne ho k tělu, pak přirazí
    s: [[.45, D({ x: -8, hy: -10, lean: 2, f: [6, 0], b: [-17, 0], g: [-22, -13], a: 2.7, d: [2, -21], da: -.14, hd: [2, 4] }), 'snap'], [1, D({ x: -11, hy: -9, lean: 2, f: [5, 0], b: [-20, 0], g: [-26, -12], a: 2.8, d: [-2, -21], da: -.18, hd: [2, 5] })]],
    a: [[.5, D({ x: 8, hy: -13, lean: 9, f: [18, 0], b: [-14, 0], g: [-9, -15], a: 2.4, d: [28, -22], da: .1, hd: [2, 1] }), 'lin'], [1, D({ x: 8, hy: -13, lean: 9, f: [18, 0], b: [-14, 0], g: [-9, -15], a: 2.4, d: [29, -22], da: .1, hd: [2, 1] })]], r: [[.4, D({ x: 6, hy: -13, lean: 5, f: [15, 0], b: [-11, 0], d: [22, -22] })]] },
  pruvan: { // křídlo položí naležato před sebe jako beranidlo, hrabe nohou
    s: [[.18, D({ x: -2, d: [14, -30], da: .3 })], [.42, D({ x: -9, hy: -12, lean: 6, f: [6, 0], b: [-18, 0], g: [2, -17], a: 0, d: [6, -23], da: 1.57, hd: [3, 2] }), 'snap'], [1, D({ x: -13, hy: -10, lean: 7, f: [4, 0], b: [-23, 0], g: [-3, -16], a: 0, d: [0, -21], da: 1.57, hd: [4, 3] })]],
    a: [[1, D({ x: 0, hy: -12, lean: 13, g: [8, -17], a: 0, d: [14, -23], da: 1.57, hd: [3, 1] })]], live: v => { const c = v.t * 3.4, k = i => { const u = (c + i) % 1; return u < .5 ? [14 - u * 56, 0] : [-14 + (u - .5) * 56, -Math.sin((u - .5) * 6.28) * 8]; }; return { f: k(0), b: k(.5) }; },
    r: [[.3, D({ hy: -13, lean: -6, f: [12, 0], b: [-9, 0], d: [14, -21], da: .5 })], [.8, D({ hy: -11, lean: 9, f: [9, 0], b: [-8, 0], d: [15, -20], da: .06, hd: [2, 4] })]] },
  petlice: { // rozpaží: vepředu křídlo na hraně, vzadu klepadlo, pak se celá otočí
    s: [[.45, D({ hy: -12, lean: 0, f: [12, 0], b: [-12, 0], g: [-27, -24], a: 3.14, d: [22, -24], da: 0, dw: .3, hd: [-1, 0] }), 'snap'], [1, D({ hy: -10, lean: -2, f: [13, 0], b: [-14, 0], g: [-31, -25], a: 3.14, d: [23, -24], da: .1, dw: .22, hd: [-2, 1] })]],
    a: [[.35, D({ hy: -11, f: [6, 0], b: [-6, 0], g: [4, -20], a: 1.2, d: [-4, -24], dw: .9 }), 'lin'], [.75, D({ hy: -11, lean: 3, f: [14, 0], b: [-12, 0], g: [29, -20], a: 0, d: [-25, -22], dw: .3, hd: [1, 0] }), 'lin'], [1, D({ hy: -11, lean: 4, f: [14, 0], b: [-12, 0], g: [31, -18], a: .1, d: [-27, -22], dw: .3, hd: [1, 1] })]],
    r: [[.5, D({ hy: -10, lean: 7, f: [13, 0], b: [-11, 0], g: [27, -12], a: .6, d: [-19, -20], dw: .5, hd: [2, 3] })]] },
  nadprazi: { // podřepne a křídlo má jako stříšku nad hlavou, pak ho vyrazí vzhůru
    s: [[.45, D({ hy: -8, lean: 1, f: [11, 0], b: [-11, 0], g: [-10, -25], a: -1.5, d: [2, -39], da: 1.5, hd: [0, 2] }), 'snap'], [1, D({ hy: -6, lean: 1, f: [12, 0], b: [-12, 0], g: [-11, -23], a: -1.5, d: [2, -35], da: 1.52, hd: [0, 3] })]],
    a: [[.5, D({ hy: -19, f: [5, 0], b: [-5, 0], g: [-8, -52], a: -1.5, d: [2, -68], da: 1.57, hd: [0, -1] }), 'snap'], [1, D({ hy: -19, f: [5, 0], b: [-5, 0], g: [-8, -53], a: -1.5, d: [2, -69], da: 1.57, hd: [0, -1] })]], r: [[.45, D({ hy: -14, lean: 3, d: [10, -44], da: 1, g: [-10, -26], a: -1.6 })]] },
};
const pose = poser(D({}), {
  idle: v => { const s = wave(v.t, 2.1) > 0 ? 1 : 0; return { hy: -15 + s, g: [-13, -19 + s], d: [v.guarding ? 14 : 12, -22 + s * .5] }; },
  run: () => ({ d: [15, -24], da: .16, g: [-15, -17], a: 2.7 }), kryt: { hy: -12, f: [10, 0], b: [-11, 0], d: [16, -22], hd: [1, 3], x: -2 }, air: { d: [11, -28], g: [-14, -28] },
  hurt: { g: [-15, -27], a: -2.4, d: [15, -20], da: -.2 }, stagger: w => ({ g: [-15, -7], a: 1.9, d: [15, -20], da: .22 + w * .04, f: [9, 0], b: [-9, 0] }), dead: { g: [-12, -28], a: -1.8, d: [15, -21] },
}, T, { stride: 40 });
const MACE = 13, tipOf = q => [OX + q.g[0] + Math.cos(q.a) * MACE, Math.min(OY - 3, OY + q.g[1] + Math.sin(q.a) * MACE)];
/** Křídlo brány: půloblouk nahoře, tři pláty pantů, uvnitř průhled s mříží. */
export function doorLeaf(p, cx, cy, a, w = 1, broken = false) {
  const W = Math.max(5, 23 * w), H = 46, top = u => { const k = (u / W + .5); return -H / 2 + 12 * (1 - Math.sqrt(Math.max(0, 1 - (1 - k) ** 2))); }, rip = u => 1 + Math.sin(u * 2.3) * 3 + (Math.floor(u / 3) & 1 ? 4 : -2);
  const inside = (u, v) => Math.abs(u) <= W / 2 && v <= H / 2 && v >= (broken ? rip(u) : top(u));
  slab(p, cx, cy, W + 2, H + 2, a, (u, v) => {
    if (!inside(u, v)) return inside(u - 1, v) || inside(u + 1, v) || inside(u, v - 1) || inside(u, v + 1) ? P1 : 0;
    if (broken && v < rip(u) + 2) return W5;
    const x = u + W / 2, edge = x < 2 || x > W - 2 || v > H / 2 - 2, band = Math.abs(v - 14) < 2.2 || Math.abs(v + 8) < 2.2;
    if (w > .5 && !broken && Math.abs(u - 1) < 4 && Math.abs(v + 1) < 4 && !band) return Math.abs(u - 1) < 1 || Math.abs(v + 1) < 1 ? B3 : P2;                     // průhled s mříží
    if (band) return w > .4 && Math.abs(x % 5 - 2.5) < 1 && Math.abs(v - (v > 0 ? 14 : -8)) < 1 ? B5 : v - (v > 0 ? 14 : -8) < -1 ? B3 : B1;
    if (edge) return x < 2 ? W5 : W2;
    if (w <= .5) return W3;
    const plank = Math.floor(x / 5); return x % 5 < 1 ? W1 : (Math.floor(v / 7 + plank * 1.7) + plank) % 5 === 0 ? W4 : plank & 1 ? W3 : (R(v + plank * 3) % 11 === 0 ? W2 : W3);
  });
}
const FACE = ['.sSSSS.', '.sSSSSS', '.sSkSSk', 'WsSSSnn', 'WsSSSS.', '.ssmmS.', '..sss..'];
export function drawDora(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const n = v.pieces ?? 3, broken = (v.form ?? 1) > 1;
  const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 15, G = [OX + q.g[0], OY + q.g[1]], M = tipOf(q), DR = [OX + q.d[0], OY + q.d[1]], behind = q.dw < .85 && q.d[0] < 0, flat = Math.abs(q.da) > 1;
  if (behind) { bend(p, sx + 5, sy + 4, ...DR, 10, 1, 3.4, V2, B1); doorLeaf(p, R(DR[0]), R(DR[1]), q.da, q.dw, broken); }
  legs(p, { ox: OX, x }, hy, q.b, OY, -4, { cloth: V1 }); legs(p, { ox: OX, x }, hy, q.f, OY, 4, { cloth: V2 });
  // vycpávaná suknice s rozparky, brigantina samý nýt, na pase kruh klíčů
  const s = (v.sway || 0) * .5; p.poly([[x - 9, hy - 2], [x + 9, hy - 2], [x + 12 + s, hy + 7], [x + 4, hy + 6], [x + 1, hy + 8], [x - 5, hy + 6], [x - 13 + s, hy + 8]], V3); for (let i = -9; i < 11; i += 4) p.line(x + i, hy, x + i * 1.25 + s, hy + 6, V2);
  p.poly([[sx - 11, sy + 2], [sx - 6, sy - 1], [sx + 7, sy - 1], [sx + 11, sy + 3], [x + 9, hy + 1], [x - 9, hy + 1]], n ? W2 : V4);
  if (n) for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const X = sx + (x - sx) * j / 5 - 9 + i * 3.6 + (j & 1), Y = sy + 2 + j * 3; p.rect(X, Y, 3, 2, j < 2 ? B2 : W3); p.px(X + 1, Y, j < 3 ? B5 : W5); }
  else { p.line(sx - 6, sy + 2, x + 5, hy, V2); p.line(sx + 5, sy + 1, x + 7, hy, V5s); p.rect(sx - 2, sy, 5, 4, S2); }
  p.rect(R(x) - 9, R(hy) - 1, 19, 3, W1); p.rect(R(x) - 1, R(hy) - 1, 4, 3, W5); for (const [i, l] of [[-7, 6], [-5, 8], [-3, 6]]) { p.line(x + i, hy + 2, x + i + s * .4, hy + l, W5); p.px(x + i + 1, hy + l, W4); }
  const hx = R(sx + q.hd[0]) - 3, hh = R(sy + q.hd[1]) - 9;
  for (let i = 0; i < 9; i++) p.disc(hx - 1 - i * .5 - (v.vx || 0) * .003 * i + s * i * .06, hh + 4 + i * 1.7, i & 1 ? 1.6 : 2.1, i & 1 ? W3 : W4); p.rect(hx - 6 + s * .5, hh + 19, 3, 2, B4);   // cop
  p.stamp(FACE, hx, hh, { S: S3, s: S2, k: P1, n: S2, m: S1, W: W4 }); p.line(hx + 2, hh + 1, hx + 6, hh + 1, W3); if (pained(v)) { p.rect(hx + 2, hh + 2, 5, 1, P1); p.rect(hx + 3, hh + 5, 2, 2, P1); }
  if (n > 1) { p.disc(hx + 3, hh - 1, 4.6, B2); p.rect(hx - 4, hh, 16, 2, B3); p.rect(hx - 4, hh + 2, 16, 1, B1); p.line(hx + 2, hh - 5, hx + 5, hh - 4, B5); p.rect(hx - 1, hh, 9, 1, B5); p.rect(hx + 2, hh - 7, 3, 3, W5); }   // klobouk jako víko studny
  else { p.disc(hx + 2, hh, 3.6, W4); p.rect(hx - 1, hh - 1, 7, 2, W4); p.line(hx, hh - 2, hx + 4, hh - 3, W5); }
  p.outline(P1);
  if (!behind) { const hand = flat ? [DR[0] + (q.d[1] < -30 ? 12 : -2), DR[1] + (q.d[1] < -30 ? 9 : 2)] : [DR[0] - 5, DR[1]]; bend(p, sx + 5, sy + 4, ...hand, 10, 1, 3.2, V3, B2); doorLeaf(p, R(DR[0]), R(DR[1]), q.da, q.dw, broken); if (flat) { p.disc(...hand, 3, P1); p.disc(...hand, 2.1, S3); } }
  // klepadlo: krátký topor, lví hlava s kruhem v tlamě
  if (T[v.anim] && !['prirazit', 'pruvan', 'nadprazi'].includes(v.anim)) trail(p, u => tipOf(pose(u)), v, 6, .7);
  over(p, sx - 4, sy + 4, ...G, 10, G[1] < sy ? 1 : -1, 3.2, V3, n > 1 ? B2 : S3); if (n > 1) { p.disc(sx - 6, sy + 3, 5.4, P1); dome(p, sx - 6, sy + 3, 4.4, STEEL); }
  const co = Math.cos(q.a), si = Math.sin(q.a); p.line(G[0] - co * 4, G[1] - si * 4, ...M, P1, 4); p.line(G[0] - co * 4, G[1] - si * 4, ...M, W3, 2); p.disc(...G, 3, P1); p.disc(...G, 2.1, S3);
  p.disc(...M, 6.6, P1); p.disc(...M, 5.6, W4); p.disc(M[0] + .5, M[1] - .8, 4, W5); p.px(M[0] - 1, M[1] - 1, P1); p.px(M[0] + 2, M[1] - 1, P1); p.rect(M[0] - 1, M[1] + 1, 4, 1, W2); for (let i = 0; i < 14; i++) { const u = i / 14 * 6.28; p.px(M[0] + .5 + Math.cos(u) * 4.2, M[1] + 5 + Math.sin(u) * 4, i < 7 ? B3 : B5); }
  if (v.anim === 'klepadlo' || v.anim === 'petlice') glint(p, ...M, v); if (v.anim === 'prirazit') glint(p, DR[0] + 9, DR[1] - 6, v); if (v.anim === 'pruvan') glint(p, DR[0] + 23, DR[1], v); if (v.anim === 'nadprazi') glint(p, DR[0] + 4, DR[1] - 10, v);
  if (v.anim === 'pruvan' && v.phase === 'active') for (let i = 0; i < 6; i++) { const X = x - 16 - i * 7 - (v.t * 120 + i * 13) % 16, Y = OY - 8 - i * 6; p.line(X, Y, X - 13, Y, i & 1 ? B4 : B5); }
  if (v.anim === 'pruvan' && v.phase === 'startup' && v.progress > .42) for (let i = 0; i < 5; i++) { const k = (v.t * 3 + i / 5) % 1; p.rect(OX + q.b[0] - k * 14, OY - 1 - Math.sin(k * 3) * 5, 2, 2, i & 1 ? W5 : W4); }
  return { buf: p, ox: OX, oy: OY };
}
const V5s = C.V5;
