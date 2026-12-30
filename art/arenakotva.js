// Ctibor Kotva, bývalý potápěč z přístavu: měděný zvon na hlavě, krunýř se zelenou patinou a kotva na řetězu.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, legs, dome, chain, PATINA, COPPER } from './arenarig.js';
const { P1, P2, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3, A4, F2, F3 } = C, TAU = Math.PI * 2;
const OX = 200, OY = 150, buf = new Pix(420, 172);
// g = ruka, k = kotva (oko, kde je uvázaná), a = kam míří její dřík od oka k ramenům, sag = prověšení řetězu
const K = o => ({ x: 0, hy: -16, lean: 1, f: [9, 0], b: [-8, 0], g: [14, -22], k: [16, -22], a: 1.45, sag: 0, hd: [0, 0], h2: [-14, -14], ...o });
const T = {
  zakotvit: { // kotvu nad hlavu oběma rukama, zakloní se, pak ji zarazí do země
    s: [[.2, K({ hy: -12, lean: 7, g: [16, -14], k: [17, -14] })], [.5, K({ x: -3, hy: -18, lean: -5, f: [13, 0], b: [-12, 0], g: [-1, -52], h2: [4, -52], k: [0, -54], a: -1.6, hd: [0, -1] }), 'snap'], [1, K({ x: -6, hy: -18, lean: -8, f: [14, -4], b: [-14, 0], g: [-6, -53], h2: [-1, -54], k: [-5, -56], a: -1.85, hd: [-1, -2] })]],
    a: [[.45, K({ x: 6, hy: -13, lean: 12, f: [20, 0], b: [-13, 0], g: [22, -33], h2: [17, -31], k: [24, -33], a: .1, hd: [2, 1] }), 'lin'], [1, K({ x: 8, hy: -9, lean: 17, f: [21, 0], b: [-14, 0], g: [28, -25], h2: [23, -24], k: [30, -24], a: 1.35, hd: [2, 4] }), 'lin']],
    r: [[.7, K({ x: 8, hy: -9, lean: 16, f: [21, 0], b: [-14, 0], g: [28, -25], h2: [23, -24], k: [30, -24], a: 1.35, hd: [2, 4] })]] },
  vlec: { // roztáčí kotvu za sebou na krátkém řetězu, pak ji hodí rovně a přitáhne
    s: [[.3, K({ x: -4, hy: -14, lean: -5, f: [13, 0], b: [-13, 0], g: [-14, -36], k: [-24, -44], a: -2.5, h2: [8, -27] }), 'snap'], [1, K({ x: -8, hy: -13, lean: -9, f: [14, 0], b: [-18, 0], g: [-18, -34], k: [-32, -36], a: 3.1, h2: [2, -27], hd: [2, 0] })]],
    a: [[.55, K({ x: 8, hy: -12, lean: 12, f: [21, 0], b: [-15, 0], g: [25, -24], k: [158, -23], a: 0, h2: [-10, -18], hd: [2, 1] }), 'lin'], [1, K({ x: 8, hy: -12, lean: 12, f: [21, 0], b: [-15, 0], g: [25, -24], k: [160, -23], a: 0, h2: [-10, -18], hd: [2, 1] })]],
    r: [[.1, K({ x: 5, hy: -12, lean: 4, f: [18, 0], b: [-14, 0], g: [21, -24], h2: [12, -22], k: [145, -22], a: 0 })], [.5, K({ x: -4, hy: -11, lean: -10, f: [13, 0], b: [-15, 0], g: [2, -22], h2: [10, -23], k: [34, -14], a: .4, sag: 2 })], [.75, K({ x: -1, hy: -13, lean: -3, g: [12, -22], k: [18, -20], a: 1.2 })]] },
  kyl: { // rameno a zvon dopředu, kotvu veze za sebou po zemi
    s: [[.45, K({ x: -7, hy: -11, lean: 4, f: [8, 0], b: [-18, 0], g: [-14, -17], k: [-24, -8], a: 2.9, h2: [12, -22], hd: [4, 5] }), 'snap'], [1, K({ x: -11, hy: -10, lean: 4, f: [6, 0], b: [-22, 0], g: [-18, -17], k: [-29, -8], a: 2.95, h2: [8, -21], hd: [5, 7] })]],
    a: [[.5, K({ x: 9, hy: -12, lean: 15, f: [21, 0], b: [-16, 0], g: [0, -19], k: [-22, -9], a: 2.8, h2: [20, -20], hd: [5, 5] }), 'lin'], [1, K({ x: 10, hy: -12, lean: 16, f: [21, 0], b: [-16, 0], g: [1, -19], k: [-23, -8], a: 2.8, h2: [20, -20], hd: [5, 5] })]], r: [[.4, K({ x: 7, hy: -12, lean: 10, f: [18, 0], b: [-13, 0], g: [-6, -14], k: [-10, -10], a: 2.4 })]] },
  virnik: { // kotvu spustí na řetězu k zemi, nakročí široko a začne se točit
    s: [[.45, K({ hy: -12, lean: -3, f: [16, 0], b: [-15, 0], g: [13, -33], k: [27, -22], a: 1.1, h2: [8, -31], sag: 2 }), 'snap'], [1, K({ x: -2, hy: -10, lean: -8, f: [17, 0], b: [-17, 0], g: [14, -30], k: [38, -15], a: .5, h2: [8, -28], sag: 3, hd: [-1, 1] })]],
    a: [[1, K({ hy: -13 })]], live: v => { const u = v.progress * TAU * 2.4, c = Math.cos(u), s = Math.sin(u); return { hy: -13, lean: -c * 5, g: [c * 13, -26], h2: [c * 13 + 1, -24], k: [c * 46, -24 + s * 5], a: c >= 0 ? s * .3 : Math.PI - s * .3, f: [8 + c * 5, 0], b: [-8 - c * 5, 0] }; },
    rFrom: K({ hy: -12, lean: 9, g: [18, -18], k: [26, -13], a: .8 }), r: [[.75, K({ hy: -11, lean: 9, g: [16, -16], k: [22, -12], a: 1, hd: [2, 5] })]] },
  stozar: { // podřep, kotva mezi koleny, pak ji vymrští kolmo vzhůru
    s: [[.45, K({ hy: -10, lean: 5, f: [15, 0], b: [-13, 0], g: [10, -9], k: [10, -14], a: -1.5, h2: [4, -9], hd: [0, 1] }), 'snap'], [1, K({ hy: -8, lean: 6, f: [16, 0], b: [-14, 0], g: [9, -7], k: [9, -11], a: -1.5, h2: [3, -7], hd: [0, 1] })]],
    a: [[.45, K({ hy: -19, lean: 0, f: [6, 0], b: [-6, 0], g: [11, -47], k: [13, -72], a: -1.57, h2: [6, -44], hd: [0, -2] }), 'lin'], [1, K({ hy: -19, lean: 0, f: [6, 0], b: [-6, 0], g: [11, -47], k: [13, -74], a: -1.57, h2: [6, -44], hd: [0, -2] })]], r: [[.45, K({ hy: -14, lean: 3, g: [15, -30], k: [19, -34], a: -.4 })]] },
};
const pose = poser(K({}), {
  idle: v => { const s = wave(v.t, 1.8) > 0 ? 1 : 0; return { hy: -16 + s, g: [14, -22 + s], k: [16, -21 + s] }; },
  walk: () => ({ g: [8, -36], k: [4, -38], a: 2.7 }), run: () => ({ g: [8, -37], k: [4, -38], a: 2.8 }), kryt: { hy: -13, g: [15, -31], k: [18, -34], a: 1.5, h2: [15, -18], f: [12, 0], b: [-11, 0], hd: [-1, 2] }, air: { g: [10, -34], k: [8, -36], a: 2.4 },
  hurt: { g: [12, -26], k: [15, -22] }, stagger: w => ({ g: [17, -22], k: [18, -21], a: 1.57, h2: [15, -24], f: [11, 0], b: [-9, 0] }), dead: { g: [12, -24], k: [14, -22], a: 1.2 },
}, T, { stride: 46, step: 9, dash: 12, lift: 6 });
const LEN = 21, tipOf = q => [OX + q.k[0] + Math.cos(q.a) * LEN, Math.min(OY - 3, OY + q.k[1] + Math.sin(q.a) * LEN)];
/** Kotva: oko, příčka, dřík a dvě lopaty. */
export function anchor(p, x, y, a, floor = 1e9) {
  const co = Math.cos(a), si = Math.sin(a), at = (u, w) => [x + co * u - si * w, Math.min(floor, y + si * u + co * w)];
  for (const e of [1, 0]) { const c = e ? P1 : B1; p.line(...at(2, 0), ...at(LEN, 0), c, e ? 6 : 4); p.line(...at(6, -7), ...at(6, 7), c, e ? 5 : 3);
    for (const d of [-1, 1]) { let last = at(LEN, 0); for (let i = 1; i <= 7; i++) { const u = i / 7 * 1.25, n = at(LEN + 1 - (1 - Math.cos(u)) * 13, d * Math.sin(u) * 14); p.limb(...last, ...n, 2.4 + e, 2.2 + e, c); last = n; } p.poly([at(LEN - 13 - e, d * (15 + e)), at(LEN - 6, d * (17 + e)), at(LEN - 5, d * (8 - e))], e ? P1 : B2); }
    p.disc(...at(-1, 0), 3.4 + e, e ? P1 : W3); if (!e) { p.disc(...at(-1, 0), 1.5, P1); p.line(...at(4, -1), ...at(LEN - 1, -1), B4); p.line(...at(6, -6), ...at(6, 6), B3); p.px(...at(LEN, -1), B5); for (const [u, w] of [[9, 1], [14, 0], [LEN - 1, 5], [LEN - 3, -8]]) p.px(...at(u, w), W3); } }
}
const FACE = ['.BBBBB..', 'BBSSSSS.', 'BSSkSSk.', 'BSSSSnnn', 'bBBBBBB.', 'bBBmmBB.', '.bBBBB..', '..bBB...'];
export function drawKotva(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const n = v.pieces ?? 3, x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 17, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]], A = [OX + q.k[0], OY + q.k[1]], rear = q.k[0] < -6 || Math.cos(q.a) < -.5 && q.k[0] < 8;
  const spin = v.anim === 'virnik' && v.phase === 'active', two = Math.hypot(G[0] - H[0], G[1] - H[1]) < 14;
  const iron = () => { if (Math.hypot(A[0] - G[0], A[1] - G[1]) > 7) chain(p, ...G, ...A, q.sag); anchor(p, ...A, q.a, OY - 2); };
  if (rear && !spin) iron();
  if (!two) bend(p, sx - 9, sy + 4, ...H, 10.5, 1, 4, A1, S2);
  legs(p, { ox: OX, x }, hy, q.b, OY, -5, { L: 9, r: 4.8, cloth: V1, steel: [W2, W3, W5], boot: W2 }); legs(p, { ox: OX, x }, hy, q.f, OY, 5, { L: 9, r: 4.8, cloth: A1, steel: [W2, W3, W5], boot: W2 });
  // trup: plátěný kabátec, přes něj měděný krunýř s velkým průhledem na břiše
  const body = [[sx - 13, sy + 3], [sx - 7, sy - 1], [sx + 8, sy - 1], [sx + 13, sy + 4], [x + 12, hy - 3], [x + 9, hy + 3], [x - 9, hy + 3], [x - 12, hy - 3]];
  p.poly(body, n ? V3 : A2); p.poly([body[0], body[1], [x - 3, hy + 3], [x - 9, hy + 3], [x - 12, hy - 3]], n ? V2 : A1);
  if (n) { p.poly([[sx - 1, sy], [sx + 7, sy], [sx + 11, sy + 4], [x + 9, hy - 4], [x + 1, hy - 3]], V4); p.line(sx + 1, sy + 1, sx + 9, sy + 3, V6); p.line(sx + 9, sy + 4, x + 9, hy - 5, V5); const cx = sx + 2 + (x - sx) * .55, cy = sy + 10; p.disc(cx, cy, 5.2, W3); p.disc(cx, cy, 4.4, W5); p.disc(cx, cy, 3, P1); p.line(cx - 1, cy + 1, cx + 1, cy - 1, A2); for (let i = 0; i < 6; i++) p.px(cx + Math.cos(i * 1.05) * 4.4, cy + Math.sin(i * 1.05) * 4.4, W2); for (const i of [-8, -4, 8]) p.px(sx + i, sy + 3, W5); if (n < 3) { p.line(sx - 6, sy + 3, sx - 3, sy + 8, P1); p.line(sx - 3, sy + 8, sx - 6, sy + 12, P1); } }
  else { for (let i = 0; i < 4; i++) p.line(sx - 11, sy + 4 + i * 4, sx + 11, sy + 4 + i * 4, i & 1 ? B4 : A1, 2); p.disc(sx + 5, sy + 4, 2, S3); }
  p.rect(R(x) - 11, R(hy) - 2, 23, 4, W2); p.line(x - 10, hy - 2, x + 11, hy - 2, W4); p.rect(R(x) - 7, R(hy) - 2, 4, 6, B1); p.px(x - 6, hy - 1, B3); p.rect(R(x) + 4, R(hy) - 2, 4, 6, B1); p.px(x + 5, hy - 1, B3);   // olověná závaží
  const hx = R(sx + q.hd[0]), hh = R(sy + q.hd[1]);
  if (n > 1) { // potápěčský zvon s mřížkou, uvnitř se odráží světlo
    p.rect(hx - 8, hh - 3, 17, 4, W3); p.line(hx - 7, hh - 3, hx + 8, hh - 3, W5); for (const i of [-6, -1, 4]) p.px(hx + i, hh - 1, B4); p.disc(hx + .5, hh - 9, 8, W3); p.disc(hx + 1.5, hh - 10, 6.8, W4); p.disc(hx + 2, hh - 13, 3.2, W5); p.px(hx + 3, hh - 14, B5); p.rect(hx - 6, hh - 8, 3, 5, V4); p.px(hx - 5, hh - 5, V5);
    p.disc(hx + 5, hh - 8, 4.6, W2); p.disc(hx + 5.4, hh - 8, 3.7, P1); p.disc(hx + 5.8, hh - 7.6, 2.4, A1); const lit = v.phase === 'startup' || pained(v); p.rect(hx + 4, hh - 9, 1, 2, lit ? F3 : A4); p.rect(hx + 7, hh - 9, 1, 2, lit ? F3 : A4); p.line(hx + 1, hh - 6, hx + 9, hh - 6, W5); p.rect(hx, hh - 19, 3, 3, W3); p.disc(hx - 5, hh - 12, 2.2, W2); p.px(hx - 5, hh - 12, W5);
  } else { p.stamp(FACE, hx - 3, hh - 9, { B: B4, b: B2, S: S3, k: P1, n: S1, m: S1 }); p.disc(hx + 1, hh - 9, 3.4, B4); p.line(hx - 2, hh - 9, hx + 5, hh - 9, A2, 2); if (pained(v)) p.rect(hx, hh - 6, 5, 1, P1); }
  p.outline(P1);
  if (spin) for (let i = 0; i < 44; i++) { const u = v.progress * TAU * 2.4 - i * .09; p.disc(OX + Math.cos(u) * 62, OY - 24 + Math.sin(u) * 8, 5.5 * (1 - i / 46), i < 12 ? B5 : i < 28 ? B4 : B3); }
  if (['zakotvit', 'kyl', 'stozar'].includes(v.anim)) trail(p, u => v.anim === 'kyl' ? [OX + pose(u).x + pose(u).lean + 14, OY - 27] : tipOf(pose(u)), v, v.anim === 'zakotvit' ? 9 : 6, .7);
  if (!rear || spin) iron();
  if (v.anim === 'vlec' && v.phase === 'active') for (const d of [-9, 0, 9]) p.line(A[0] - 8, A[1] + d, A[0] - 40, A[1] + d * .7, d ? B4 : B5);
  if (two) over(p, sx - 7, sy + 5, ...H, 10.5, -1, 3.8, A1, S2); over(p, sx + 8, sy + 5, ...G, 10.5, G[1] < sy ? 1 : -1, 4, n ? V3 : A2, S3); p.disc(...G, 3.8, P1); p.disc(...G, 2.8, W2); p.px(G[0], G[1] - 2, W4);
  if (n > 2) for (const d of [-9, 9]) { p.disc(sx + d, sy + 3, 6.4, P1); dome(p, sx + d, sy + 3, 5.4, PATINA); p.line(sx + d - 4, sy + 6, sx + d + 4, sy + 6, W4); }
  if (n > 1 && n < 3) { p.disc(sx - 9, sy + 3, 6.4, P1); dome(p, sx - 9, sy + 3, 5.4, PATINA); }
  if (v.anim === 'kyl') glint(p, sx + 12, sy + 2, v); else if (v.anim === 'virnik') glint(p, ...tipOf(q), v); else if (T[v.anim]) glint(p, ...tipOf(q), v);
  if (v.anim === 'zakotvit' && v.phase === 'recovery' && v.progress < .7) for (const [a, b] of [[-20, 1], [18, 2], [-9, 3], [8, 4]]) p.line(A[0] + 5 + a * .3, OY, A[0] + 5 + a, OY + b, P1);
  return { buf: p, ox: OX, oy: OY };
}
