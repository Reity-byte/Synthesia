// Zbrojmistr Brus: vysoký, samý pant. Kabát podšitý noži, skřipec, brusný kámen na zádech a radlice na tyči místo kopí.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, chain } from './arenarig.js';
const { P1, P2, P3, V1, V2, V3, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A2, F2, F3, F4 } = C, TAU = Math.PI * 2;
const OX = 190, OY = 150, buf = new Pix(400, 172), LEN = 36;
// g = přední ruka na tyči, a = kam míří ostří, h2 = zadní ruka, w = kolo (brusný kámen), k = kleště, open = jak moc je rozevřený kabát
const Q = o => ({ x: 0, hy: -19, lean: 1, f: [7, 0], b: [-6, 0], g: [12, -24], a: -1.25, h2: [-9, -21], hd: [0, 0], w: [-12, -32], k: [-12, -20], open: 0, coat: 0, ...o });
const T = {
  radlice: { // tyč vodorovně daleko za tělem, pak dlouhý kosý švih
    s: [[.45, Q({ x: -4, hy: -16, lean: -5, f: [13, 0], b: [-11, 0], g: [-10, -28], h2: [-3, -32], a: 2.9, hd: [3, 0] }), 'snap'], [1, Q({ x: -7, hy: -15, lean: -7, f: [14, 0], b: [-14, 0], g: [-15, -28], h2: [-6, -33], a: 2.75, hd: [3, 0] })]],
    a: [[.5, Q({ x: 4, hy: -14, lean: 6, f: [20, 0], b: [-15, 0], g: [12, -32], h2: [3, -28], a: .5, coat: 7 }), 'lin'], [1, Q({ x: 8, hy: -13, lean: 11, f: [22, 0], b: [-16, 0], g: [26, -27], h2: [13, -25], a: .05, hd: [2, 1], coat: 9 }), 'lin']], r: [[.45, Q({ x: 7, hy: -13, lean: 9, f: [21, 0], b: [-14, 0], g: [23, -20], h2: [11, -22], a: .5 })]] },
  prekovat: { // obouruč nad hlavu, ostří do stropu, a dolů
    s: [[.35, Q({ hy: -15, lean: -4, f: [11, 0], b: [-11, 0], g: [-3, -46], h2: [-8, -38], a: -2, hd: [0, -1] }), 'snap'], [1, Q({ x: -4, hy: -20, lean: -8, f: [14, -3], b: [-14, 0], g: [-6, -56], h2: [-9, -47], a: -2.2, hd: [0, -2] })]],
    a: [[.5, Q({ x: 5, hy: -17, lean: 8, f: [18, 0], b: [-13, 0], g: [18, -46], h2: [9, -40], a: -.7, hd: [2, 0], coat: 7 }), 'lin'], [1, Q({ x: 7, hy: -12, lean: 14, f: [21, 0], b: [-14, 0], g: [24, -21], h2: [14, -24], a: .5, hd: [2, 3], coat: 9 }), 'lin']], r: [[.6, Q({ x: 7, hy: -12, lean: 12, f: [20, 0], b: [-13, 0], g: [22, -18], h2: [12, -20], a: .55, hd: [2, 4] })]] },
  vypichnout: { // přikrčí se a píchne kolmo vzhůru
    s: [[.45, Q({ hy: -11, lean: 5, f: [12, 0], b: [-11, 0], g: [7, -17], h2: [4, -9], a: -1.5, hd: [1, 0] }), 'snap'], [1, Q({ hy: -9, lean: 6, f: [13, 0], b: [-12, 0], g: [7, -13], h2: [4, -5], a: -1.5, hd: [1, -2] })]],
    a: [[1, Q({ hy: -22, lean: -1, f: [5, -2], b: [-5, 0], g: [7, -50], h2: [5, -40], a: -1.52, hd: [0, -2] }), 'lin']], r: [[.5, Q({ hy: -17, g: [9, -36], h2: [5, -28], a: -1.5 })]] },
  vrh: { // rozevře kabát, sáhne si pro nůž a hodí ho od ucha
    s: [[.4, Q({ x: -2, hy: -17, lean: -2, g: [-7, -25], h2: [4, -27], a: -2.1, open: 1, hd: [1, 1] }), 'snap'], [1, Q({ x: -5, hy: -16, lean: -8, f: [13, 0], b: [-12, 0], g: [-12, -24], h2: [-13, -46], a: -2.1, open: 1, hd: [2, 0] })]],
    a: [[1, Q({ x: 6, hy: -15, lean: 9, f: [18, 0], b: [-13, 0], g: [-8, -22], h2: [26, -32], a: -2.1, open: .6, hd: [2, 0], coat: 6 }), 'lin']], r: [[.5, Q({ x: 4, hy: -16, lean: 5, f: [15, 0], g: [-7, -23], h2: [18, -24], a: -2.1 })]] },
  jiskreni: { // kolo na zem před sebe, ostří na něj a jiskry letí
    s: [[.4, Q({ x: -3, hy: -14, lean: -2, f: [12, 0], b: [-13, 0], g: [0, -38], h2: [-8, -34], a: -.9, w: [18, -12] }), 'snap'], [1, Q({ x: -5, hy: -12, lean: -4, f: [11, 0], b: [-15, 0], g: [-4, -36], h2: [-12, -31], a: -.5, w: [17, -11], hd: [2, 1] })]],
    a: [[1, Q({ x: 0, hy: -11, lean: 8, f: [13, 0], b: [-15, 0], g: [3, -27], h2: [-8, -25], a: .45, w: [17, -11], hd: [3, 2], coat: -3 }), 'lin']], r: [[.5, Q({ hy: -15, lean: 1, g: [6, -30], h2: [-5, -28], a: -.6, w: [12, -14] })]] },
  brusko: { // roztočí kolo, opře se do něj a tlačí ho před sebou
    s: [[.3, Q({ x: -3, hy: -14, lean: -5, f: [10, 0], b: [-12, 0], g: [10, -44], h2: [2, -42], a: -2.6, w: [14, -46] }), 'snap'], [1, Q({ x: -11, hy: -12, lean: 9, f: [2, 0], b: [-25, 0], g: [12, -21], h2: [9, -15], a: -2.6, w: [22, -13], hd: [4, 2] })]],
    a: [[1, Q({ x: 0, hy: -13, lean: 13, g: [19, -23], h2: [16, -16], a: -2.6, w: [29, -13], hd: [4, 2], coat: 11 })]], live: v => { const c = v.t * 3.2 * TAU, s = Math.sin(c), d = Math.cos(c); return { f: [s * 14 - 2, Math.min(0, -d * 6)], b: [-s * 14 - 2, Math.min(0, d * 6)], hy: -13 - Math.abs(s) * 2 }; },
    rFrom: Q({ x: 2, hy: -14, lean: 5, g: [18, -24], h2: [14, -18], a: -2.6, w: [27, -13] }), r: [[.5, Q({ hy: -15, lean: -3, f: [11, 0], b: [-10, 0], g: [12, -26], a: -2, w: [14, -18] })]] },
  uchop: { // kleště na řetězu nad hlavou, kolem dokola, čím dál rychleji
    s: [[.15, Q({ hy: -18, lean: -3, f: [10, 0], b: [-9, 0], g: [-10, -25], a: -2, h2: [8, -54], k: [30, -58], hd: [0, -2] }), 'snap'], [1, Q({ x: -3, hy: -19, lean: -6, f: [13, 0], b: [-12, 0], g: [-12, -25], a: -2, h2: [4, -56], k: [30, -60], hd: [0, -3] })]],
    a: [[1, Q({ x: 7, hy: -15, lean: 11, f: [20, 0], b: [-14, 0], g: [-9, -22], a: -2, h2: [27, -32], k: [92, -26], hd: [3, 0], coat: 7 }), 'snap']], r: [[.5, Q({ x: 0, hy: -16, lean: -4, f: [12, 0], b: [-11, 0], g: [-9, -23], a: -2, h2: [8, -26], k: [22, -20] })]] },
};
const pose = poser(Q({}), {
  idle: v => { const s = wave(v.t, 1.8) > 0 ? 1 : 0; return { hy: -19 + s, g: [12, -24 + s], h2: [-8, -20 + s] }; }, walk: () => ({ g: [12, -25], a: -1.1 }), run: () => ({ g: [8, -20], a: -2.5, h2: [-10, -24], coat: 8 }),
  air: { g: [13, -32], a: -.8, coat: 4 }, hurt: { g: [9, -29], a: -1.7 }, stagger: w => ({ g: [14, -18], a: -1.1, h2: [-13, -30 + w], open: .6 }), dead: { g: [9, -22] },
  talk: v => { const s = wave(v.t, 4); return { h2: [13, -33 + s * 2], open: .5, lean: 2, hd: [s > .3 ? 1 : 0, 0] }; },
}, T, { stride: 48, step: 10, dash: 14, lift: 6 });
const tip = q => [OX + q.g[0] + Math.cos(q.a) * LEN, OY + q.g[1] + Math.sin(q.a) * LEN];
// dlouhý obličej, knír jako dva nože, vlasy uhlazené dozadu
const FACE = ['.gggggg.', 'gggSSSS.', 'ggSSSSS.', 'gSSkSSkS', 'gSSSSSSn', '.SSSSSSn', '.SggSgg.', 'gg.SS.gg', '..SSSS..', '...SS...'];

function wheel(p, x, y, r, spin) { // brusný kámen: pískovec s výstupky, ať je vidět, že se točí
  p.disc(x, y, r + 1, P1); p.disc(x, y, r, B1); p.disc(x - .6, y - .8, r - 1.4, B2); for (let i = 0; i < 7; i++) { const a = spin + i / 7 * TAU; p.line(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), i % 3 ? B1 : B4); } p.disc(x, y, 2.6, W2); p.px(x, y, W5);
}
function share(p, x, y, a) { // radlice z pluhu: tři hrany a stopa hlíny
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; p.poly([at(-9, -4), at(2, -8), at(17, 1), at(1, 6), at(-9, 3)], P1); p.poly([at(-7, -3), at(2, -6.5), at(14, .6), at(1, 4.5), at(-7, 2)], B2); p.poly([at(-7, -3), at(2, -6.5), at(14, .6), at(1, -1.5)], B4); p.line(...at(2, -6.5), ...at(14, .6), B5); p.line(...at(-6, 1.5), ...at(0, 3), W3, 2);
}
function nail(p, g, a, hot) { // hřeb držený jako kopí: hlava u lokte, hrot k hrdinovi
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [g[0] + c * u - s * v, g[1] + s * u + c * v]; p.poly([at(-24, -5), at(42, 0), at(-24, 5)], P1); p.poly([at(-23, -3.6), at(38, 0), at(-23, 3.6)], F2); p.poly([at(-23, -3.6), at(38, 0), at(-23, 0)], hot); p.line(...at(-22, -1), ...at(30, -.4), F4); p.poly([at(-32, -8), at(-25, -8), at(-25, 8), at(-32, 8)], P1); p.poly([at(-31, -6.6), at(-26, -6.6), at(-26, 6.6), at(-31, 6.6)], F3); p.line(...at(-28, -6), ...at(-28, 5), F4);
}
function tongs(p, x, y, a, shut) { const c = Math.cos(a), s = Math.sin(a), o = shut ? 1.5 : 5; for (const m of [-1, 1]) { const A = [x + c * 6 - s * o * m, y + s * 6 + c * o * m], B = [x + c * 13 - s * (shut ? .5 : 3) * m, y + s * 13 + c * (shut ? .5 : 3) * m]; p.line(x, y, ...A, P1, 4); p.line(...A, ...B, P1, 4); p.line(x, y, ...A, B3, 2); p.line(...A, ...B, B4, 2); } p.disc(x, y, 2.4, P1); p.disc(x, y, 1.4, B5); }

export function drawBrus(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 17, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]], A = v.anim;
  const fly = q.coat + Math.max(-4, Math.min(8, Math.abs(v.vx || 0) * .035)), s = (v.sway || 0) * .6, W = [OX + q.w[0] + (q.w[0] < 0 ? q.lean : 0), OY + q.w[1]], out = q.w[0] > 0, spin = A === 'brusko' || A === 'jiskreni' ? v.t * (v.phase === 'startup' ? 8 + v.progress * 16 : 22) : 0, pulled = A === 'uchop';
  if (!out) { wheel(p, W[0], W[1], 9.5, 0); p.line(sx + 4, sy + 1, W[0] - 2, W[1] + 6, W1, 2); }
  // kabát až ke kotníkům, vzadu rozstřižený
  const tailX = x - 9 - fly * 1.8 + s, tailY = Math.min(OY - 3, hy + 15 - fly * .8); p.poly([[sx - 8, sy + 1], [sx + 2, sy], [x + 2, hy + 8], [x - 1, tailY], [tailX, tailY - 1], [x - 9 - fly * .6, hy]], V1); p.line(sx - 8, sy + 2, tailX, tailY - 1, V2);
  if (q.h2[0] < 2) bend(p, sx - 6, sy + 3, ...H, 11, 1, 3, V1, V2);
  for (const [f, o, c] of [[q.b, -2, P2], [q.f, 2, P3]]) { const X = OX + f[0], Y = OY + f[1] - 2; bend(p, x + o, hy, X, Y, 10, 1, 3, c, c); p.rect(R(X) - 3, R(Y) - 4, 6, 4, W1); p.rect(R(X) - 3, R(Y) - 1, 10, 3, W1); p.rect(R(X) + 3, R(Y) - 1, 4, 1, B2); }
  p.poly([[sx - 9, sy + 1], [sx - 4, sy - 2], [sx + 5, sy - 2], [sx + 9, sy + 2], [x + 7, hy + 2], [x - 7, hy + 2]], V2); p.poly([[sx - 1, sy], [sx + 6, sy], [x + 5, hy + 1], [x - 1, hy + 1]], W2); p.line(sx + 2, sy + 2, x + 2, hy, W4); for (let i = 0; i < 3; i++) p.px(sx + 4, sy + 4 + i * 4, F3);
  // přední šos: rozevřený ukáže nože v řadě
  const o = q.open * 13; p.poly([[sx + 6, sy + 1], [sx + 9, sy + 3], [x + 9 + o + fly * .3, hy + 2], [x + 8 + o * .7, tailY - 2], [x + 2, tailY - 4], [x + 4, hy]], V2); p.line(sx + 9, sy + 3, x + 9 + o, hy + 2, V3); p.line(x + 9 + o, hy + 2, x + 8 + o * .7, tailY - 2, V3);
  if (q.open > .3) for (let i = 0; i < 4; i++) { const X = sx + 7 + i * (2 + q.open * 2), Y = sy + 6 + i * 3; p.line(X, Y, X, Y + 6, B4); p.line(X + 1, Y, X + 1, Y + 5, B2); p.px(X, Y - 1, W5); p.px(X, Y - 2, W4); }
  p.line(x - 7, hy, x + 7, hy, W1, 3); p.rect(x + 1, hy - 1, 4, 3, W5);
  const hx = R(sx + q.hd[0]), hh = R(sy + q.hd[1]); p.rect(hx - 3, hh - 3, 6, 4, S1); p.poly([[sx - 7, sy + 2], [sx - 6, sy - 4], [sx - 1, sy]], V3); p.stamp(FACE, hx - 4, hh - 12, { g: B3, S: S3, k: P1, n: S2 }); p.rect(hx - 4, hh - 12, 5, 1, B4);
  const shine = Math.sin(v.t * 1.3) > .8; for (const i of [-1, 3]) { p.px(hx + i - 1, hh - 9, W5); p.px(hx + i + 1, hh - 9, W5); p.px(hx + i, hh - 10, W5); p.px(hx + i, hh - 8, W5); p.px(hx + i, hh - 9, shine ? B5 : A2); } p.px(hx + 1, hh - 9, W5);
  if (pained(v) || A === 'stagger' || A === 'dead') p.rect(hx, hh - 4, 3, 2, P1); else if (A === 'talk') p.rect(hx + 1, hh - 4, 2, Math.sin(v.t * 14) > 0 ? 2 : 1, P1);
  p.outline(P1);
  if (out) { wheel(p, W[0], W[1], 11.5, spin); if (A === 'jiskreni') { p.line(W[0] - 9, OY - 1, W[0], W[1], W2, 3); p.line(W[0] + 9, OY - 1, W[0], W[1], W3, 3); } }
  const t = tip(q); if (v.nail) nail(p, G, q.a, v.nail); else { const b = [G[0] - Math.cos(q.a) * 24, G[1] - Math.sin(q.a) * 24]; if (b[1] > OY - 2) b[1] = OY - 2; p.line(...b, ...t, P1, 4); p.line(...b, ...t, W3, 2); p.line(b[0], b[1] - 1, t[0], t[1] - 1, W5); share(p, ...t, q.a); }
  if (['radlice', 'prekovat', 'vypichnout'].includes(A)) trail(p, u => { const z = pose(u), e = tip(z); return [e[0] + Math.cos(z.a) * 8, e[1] + Math.sin(z.a) * 8]; }, v, 8, .8);
  if (A === 'vrh' && v.phase === 'startup' && v.progress > .35) { p.line(H[0] - 2, H[1] - 1, H[0] - 9, H[1] - 5, P1, 3); p.line(H[0] - 2, H[1] - 1, H[0] - 9, H[1] - 5, B5); }
  if (pulled) { let k = [OX + q.k[0], OY + q.k[1]], a = 0; if (v.phase === 'startup') { const turn = v.t * (5 + v.progress * 9); k = [H[0] + Math.cos(turn) * 30, H[1] - 5 + Math.sin(turn) * 8]; a = Math.atan2(k[1] - H[1], k[0] - H[0]); } chain(p, ...H, ...k, v.phase === 'recovery' ? 5 : 0); tongs(p, k[0], k[1], a, v.phase !== 'startup'); glint(p, k[0], k[1], v, .6); }
  if (A === 'jiskreni' && v.phase === 'active' || A === 'brusko' && v.phase === 'active') { const cone = A === 'jiskreni', n = cone ? 54 : 18; for (let i = 0; i < n; i++) { const u = (v.t * (3 + i % 4) + i * .37) % 1, an = (cone ? -.62 + (i * .618 % 1) * .72 : Math.PI + .1 + (i * .618 % 1) * .7), L = (cone ? 88 : 34) * u, X = W[0] + Math.cos(an) * (8 + L), Y = W[1] + Math.sin(an) * (8 + L) + u * u * 12; p.line(X, Y, X - Math.cos(an) * 5, Y - Math.sin(an) * 5, u < .4 ? B5 : u < .7 ? F4 : F3); } }
  over(p, sx + 5, sy + 4, ...G, 11, G[1] < sy ? 1 : -1, 2.8, V2, V3); if (q.h2[0] >= 2) over(p, sx - 2, sy + 4, ...H, 11, H[1] < sy ? 1 : -1, 2.8, V2, V3);
  for (const h of [G, H]) { p.disc(...h, 3.2, P1); p.disc(...h, 2.2, W4); p.px(h[0] - 1, h[1] - 1, W5); }
  if (['radlice', 'prekovat', 'vypichnout'].includes(A)) glint(p, t[0] + Math.cos(q.a) * 8, t[1] + Math.sin(q.a) * 8, v); else if (A === 'vrh') glint(p, H[0] - 8, H[1] - 4, v, .6); else if (A === 'jiskreni' || A === 'brusko') glint(p, W[0], W[1], v, .6);
  return { buf: p, ox: OX, oy: OY };
}
/** Nabroušené věci z domácnosti: lžíce, klíč a podkova. Všechny letí ostřím napřed. */
export function drawSharpened(easel, v, t) {
  const x = easel.wx(v.x), y = v.y - 5, kind = Math.abs(Math.round((v.vx || 0) * 3)) % 3, a = v.state === 'spent' ? t * 20 : t * 16 * Math.sign(v.vx || 1), c = Math.cos(a), s = Math.sin(a), at = (u, w) => [x + c * u - s * w, y + s * u + c * w], dot = (u, w, col) => easel.put(...at(u, w), col, 3);
  for (let u = -7; u <= 7; u += .7) { for (const w of [-1.6, 1.6]) dot(u, w, P1); dot(u, -.5, B3); dot(u, .5, B4); }
  if (kind === 0) for (let b = 0; b < TAU; b += .3) { dot(7 + Math.cos(b) * 3, Math.sin(b) * 3.4, B5); dot(7 + Math.cos(b), Math.sin(b) * 1.4, B2); } else if (kind === 1) { for (let b = 0; b < TAU; b += .4) dot(-7 + Math.cos(b) * 3, Math.sin(b) * 3, F3); dot(5, 2.4, B5); dot(5, 3.4, B5); dot(7, 2.4, B5); } else for (let b = -2.2; b < 2.2; b += .25) dot(6 - Math.cos(b) * 5, Math.sin(b) * 5, B5);
  for (let i = 1; i < 5; i++) easel.put(x - (v.vx || 0) * i * .012, y - (v.vy || 0) * i * .012, i < 3 ? B4 : B2, 3);
}
