// Kryštof Pověst, kočovný herec: škraboška, klobouk s pérem, okrový plášť a nápovědova hůl. Ostatní „zbraně“ jsou rekvizity z papíru, plechu a latí.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, chain } from './arenarig.js';
import { anchor } from './arenakotva.js';
const { P1, P2, P3, P4, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A2, F3, F4 } = C, TAU = Math.PI * 2;
const OX = 200, OY = 150, buf = new Pix(420, 172), LEN = 42;
// g = ruka s holí, a = kam hůl míří, h2 = druhá ruka, k = rekvizita, hat = klobouk od hlavy, cape = plášť dozadu, wrap = jak moc je do něj zabalený
const Q = o => ({ x: 0, hy: -17, lean: 0, f: [7, 0], b: [-6, 0], g: [13, -22], a: 1.45, h2: [-11, -20], hd: [0, 0], k: [12, -26], hat: [0, 0], cape: 0, wrap: 0, ...o });
const T = {
  berla: { // hůl u ramene jako šavle, druhá ruka vysoko za hlavou, výpad
    s: [[.45, Q({ x: -4, hy: -15, lean: -5, f: [13, 0], b: [-11, 0], g: [-8, -30], a: .1, h2: [-16, -44], hd: [2, 0] }), 'snap'], [1, Q({ x: -7, hy: -14, lean: -7, f: [14, 0], b: [-14, 0], g: [-13, -30], a: .06, h2: [-19, -45], hd: [2, 0] })]],
    a: [[1, Q({ x: 8, hy: -12, lean: 11, f: [22, 0], b: [-16, 0], g: [27, -28], a: .04, h2: [-16, -33], hd: [2, 1], cape: 8 }), 'lin']], r: [[.45, Q({ x: 7, hy: -12, lean: 9, f: [21, 0], b: [-14, 0], g: [24, -25], a: .2, h2: [-14, -28] })]] },
  papzvon: { // papírový zvon na laně nad hlavou, oběma rukama
    s: [[.3, Q({ hy: -13, lean: -4, f: [11, 0], b: [-11, 0], g: [-4, -44], h2: [-9, -42], a: 2.3, k: [-26, -38], hd: [0, -1] }), 'snap'], [1, Q({ x: -4, hy: -18, lean: -8, f: [14, -3], b: [-14, 0], g: [-7, -52], h2: [-11, -50], a: 2.3, k: [-18, -74], hd: [0, -2] })]],
    a: [[.5, Q({ x: 5, hy: -15, lean: 8, f: [18, 0], b: [-13, 0], g: [20, -42], h2: [15, -40], a: 2.3, k: [44, -52], hd: [2, 0], cape: 7 }), 'lin'], [1, Q({ x: 7, hy: -11, lean: 14, f: [21, 0], b: [-14, 0], g: [26, -26], h2: [20, -25], a: 2.3, k: [42, -14], hd: [2, 3], cape: 8 }), 'lin']],
    r: [[.6, Q({ x: 7, hy: -11, lean: 12, f: [20, 0], b: [-13, 0], g: [23, -22], h2: [18, -21], a: 2.3, k: [40, -13], hd: [2, 4] })]] },
  smeknuti: { // dřep, klobouk u země, pak ho vymrští nahoru
    s: [[.45, Q({ hy: -10, lean: 5, f: [12, 0], b: [-11, 0], g: [-10, -16], a: 2.2, h2: [14, -8], hat: [14, 24], hd: [1, 0] }), 'snap'], [1, Q({ hy: -8, lean: 6, f: [13, 0], b: [-12, 0], g: [-12, -15], a: 2.2, h2: [13, -6], hat: [12, 26], hd: [1, -2] })]],
    a: [[.5, Q({ hy: -20, lean: -1, f: [5, -2], b: [-5, 0], g: [-11, -20], a: 2, h2: [9, -48], hat: [9, -40], hd: [0, -2] }), 'lin'], [1, Q({ hy: -20, lean: -2, f: [5, -3], b: [-5, 0], g: [-11, -20], a: 2, h2: [8, -50], hat: [8, -46], hd: [0, -2] })]], r: [[.5, Q({ hy: -15, h2: [9, -42], hat: [7, -14] })]] },
  potlesk: { // noha vpřed, klobouk ve velkém oblouku a hluboká úklona: pozná se na první pohled
    s: [[.18, Q({ x: -2, hy: -18, lean: -4, h2: [15, -46], hat: [14, -4], g: [-12, -26], a: 2, hd: [0, -2] }), 'snap'], [.5, Q({ hy: -15, lean: 5, f: [14, 0], b: [-9, 0], h2: [24, -32], hat: [24, 11], g: [-16, -32], a: 2.5, hd: [2, 2] })], [1, Q({ hy: -13, lean: 15, f: [17, 0], b: [-10, 0], h2: [27, -12], hat: [20, 21], g: [-18, -33], a: 2.7, hd: [5, 8], cape: -3 })]],
    a: [[1, Q({ hy: -18, lean: -4, h2: [18, -47], hat: [18, -8], g: [-17, -45], a: -2, hd: [0, -2] }), 'snap']], r: [[.5, Q({ hy: -18, lean: -3, h2: [14, -40], hat: [5, -6], g: [-15, -40], a: -2 })]] },
  plechkotva: { // roztočí plechovou kotvu za zády
    s: [[.3, Q({ x: -4, hy: -15, lean: -6, f: [13, 0], b: [-13, 0], g: [-13, -38], h2: [10, -28], a: 2.4, k: [-22, -48] }), 'snap'], [1, Q({ x: -8, hy: -13, lean: -9, f: [14, 0], b: [-18, 0], g: [-17, -35], h2: [6, -29], a: 2.4, k: [-34, -36], hd: [2, 0] })]],
    a: [[.55, Q({ x: 8, hy: -12, lean: 12, f: [21, 0], b: [-15, 0], g: [25, -25], h2: [-10, -18], a: 2.4, k: [152, -24], hd: [2, 1], cape: 8 }), 'lin'], [1, Q({ x: 8, hy: -12, lean: 12, f: [21, 0], b: [-15, 0], g: [25, -25], h2: [-10, -18], a: 2.4, k: [154, -24], hd: [2, 1], cape: 8 })]],
    r: [[.12, Q({ x: 5, hy: -12, lean: 4, f: [18, 0], b: [-14, 0], g: [20, -25], k: [136, -22] })], [.6, Q({ x: -4, hy: -13, lean: -8, f: [13, 0], b: [-15, 0], g: [2, -24], k: [30, -14] })]] },
  kulisa: { // schová se za malovanou bránu, opře se do ní a běží
    s: [[.35, Q({ x: -3, hy: -14, lean: -4, f: [10, 0], b: [-12, 0], g: [14, -34], h2: [14, -18], a: 1.5, k: [20, -4] }), 'snap'], [1, Q({ x: -10, hy: -11, lean: 8, f: [3, 0], b: [-24, 0], g: [9, -31], h2: [9, -17], a: 1.5, k: [15, 0], hd: [3, 3] })]],
    a: [[1, Q({ x: 0, hy: -12, lean: 11, g: [18, -32], h2: [18, -18], a: 1.5, k: [25, 0], cape: 11, hd: [2, 2] })]], live: v => { const c = v.t * 3.2 * TAU, s = Math.sin(c), d = Math.cos(c); return { f: [s * 14 - 2, Math.min(0, -d * 6)], b: [-s * 14 - 2, Math.min(0, d * 6)], hy: -12 - Math.abs(s) * 2, lean: 11, g: [18, -32], h2: [18, -18], k: [25, -Math.abs(s) * 2], cape: 11, hd: [2, 2] }; },
    rFrom: Q({ x: 2, hy: -13, lean: 5, g: [18, -31], h2: [17, -18], k: [25, 0] }), r: [[.5, Q({ hy: -13, lean: -3, f: [11, 0], b: [-10, 0], g: [15, -32], h2: [14, -18], k: [20, 0] })]] },
  opona: { // zabalí se do pláště, zmizí a za zády hrdiny plášť zase rozevře nad hlavou
    s: [[.3, Q({ hy: -14, lean: 2, g: [4, -30], h2: [6, -24], a: 1.5, wrap: 1, hd: [1, 2] }), 'snap'], [.42, Q({ hy: -12, lean: 2, g: [4, -28], h2: [6, -22], a: 1.5, wrap: 1, hd: [1, 3] })], [.58, Q({ x: -3, hy: -18, lean: -6, f: [13, 0], b: [-12, 0], g: [-9, -52], h2: [10, -52], a: -1.9, cape: -6, hd: [1, -2] }), 'snap'], [1, Q({ x: -6, hy: -18, lean: -9, f: [14, -3], b: [-14, 0], g: [-13, -53], h2: [5, -54], a: -2.1, cape: -8, hd: [1, -2] })]],
    a: [[1, Q({ x: 7, hy: -11, lean: 14, f: [21, 0], b: [-15, 0], g: [26, -22], h2: [-8, -24], a: .5, hd: [2, 2], cape: 10 }), 'lin']], r: [[.5, Q({ x: 6, hy: -12, lean: 11, f: [20, 0], b: [-13, 0], g: [24, -20], a: .6, h2: [-9, -22] })]] },
};
const pose = poser(Q({}), {
  idle: v => { const s = wave(v.t, 2) > 0 ? 1 : 0; return { hy: -17 + s, h2: [-11, -20 + s], g: [13, -23 + s] }; }, walk: () => ({ g: [12, -23], a: 1.35 }), run: () => ({ g: [9, -20], a: 2.6, h2: [-10, -24], cape: 8 }),
  air: { g: [13, -30], a: 1, cape: 4 }, hurt: { g: [11, -27], a: 1.1, hat: [-3, -4] }, stagger: w => ({ g: [15, -18], a: 1.5, h2: [-13, -28 + w], hat: [-6, 3] }), dead: { g: [9, -22], hat: [-16, -10] },
  talk: v => { const s = wave(v.t, 5); return { h2: [-17, -38 + s * 3], g: [13, -23], lean: s > 0 ? 1 : 0, hd: [s > .3 ? 1 : 0, 0] }; },
}, T, { stride: 44, step: 9, dash: 13, lift: 6 });
const tipOf = q => [OX + q.g[0] + Math.cos(q.a) * LEN, Math.min(OY - 2, OY + q.g[1] + Math.sin(q.a) * LEN)];
const FACE = ['.PPPPPP.', 'PPSSSSS.', 'PWWWWWW.', 'PWkWWkWW', 'PSWWWSSn', '.SSSSSS.', '.SPPPPS.', '..SPPS..'];

function hat(p, x, y, t, tilt = 0) { // široká krempa a pero, které nikdy není v klidu
  const wob = Math.sin(t * 3) * .8; p.poly([[x - 14, y + tilt], [x + 13, y - tilt], [x + 11, y + 3 - tilt], [x - 12, y + 3 + tilt]], W2); p.line(x - 13, y + tilt, x + 12, y - tilt, W4);
  p.poly([[x - 6, y], [x - 5, y - 7], [x + 1, y - 9], [x + 6, y - 6], [x + 6, y]], W3); p.poly([[x - 6, y], [x - 5, y - 7], [x - 1, y - 8], [x - 1, y]], W4); p.rect(x - 6, y - 2, 13, 2, P3);
  let X = x - 3, Y = y - 3; for (let i = 0; i < 9; i++) { const nx = X - 2.2 + i * .1, ny = Y - 2.6 + i * .62 + wob * i * .08; p.limb(X, Y, nx, ny, 2.3 - Math.abs(i - 4) * .25, 2.2 - Math.abs(i - 4) * .25, i % 3 === 2 ? B4 : B5); X = nx; Y = ny; } p.px(x - 3, y - 2, F4);
}
function paperBell(p, x, y, hx, hy, squash = 1) { // Zvon z lepenky: pruhy novin, šev a provázek místo řetězu
  p.line(hx, hy, x, y - 15, W5); const w = u => 6 + u * u * 9 + (u > .86 ? 3 : 0);
  for (let j = -15; j <= 13; j++) { const u = (j + 15) / 28, W = w(u) * squash; for (let i = -Math.round(W); i <= W; i++) { const e = Math.abs(i) > W - 1.3 || j === -15 || j === 13, line = (j + (i >> 3)) % 4 === 0 && (i * 7 + j * 3) % 5 > 1; p.px(x + i, y + j, e ? P1 : line ? B2 : i < -W * .35 ? B5 : i > W * .5 ? B3 : B4); } }
  p.line(x + 3, y - 13, x + 6, y + 11, W4); for (let j = -10; j < 10; j += 5) p.line(x + 1 + j * .1, y + j, x + 7 + j * .1, y + j + 1, W3); p.disc(x, y + 15, 3, P1); p.disc(x, y + 15, 2, W4);   // místo srdce cibule
}
function flat(p, x, y, t) { // kulisa: natažené plátno, na něm křivě namalovaná brána, zezadu latě
  const w = 15; for (let j = -60; j <= 0; j++) for (let i = -w; i <= w; i++) { const e = Math.abs(i) >= w || j <= -59 || j === 0, in_ = Math.abs(i) < 8 && (j > -30 || i * i + (j + 30) ** 2 < 64), ba = (j + 60) % 8 === 0 || ((i + ((j + 60) >> 3) * 5 + 40) % 11) === 0; if (j < -52 && Math.floor((i + 15) / 5) & 1) continue; p.px(x + i, y + j, e ? P1 : in_ ? (Math.abs(i) < 7 && (i + 20) % 4 && j > -28 ? W2 : P2) : ba ? V2 : i < -6 ? V4 : V3); }
  p.line(x - 5, y - 44, x + 4, y - 47, W5); p.disc(x + 9, y - 46, 2.5, F3); p.line(x - 14, y - 6, x - 18, y, W3, 2); p.rect(x - 15, y - 3, 31, 2, W4);
}
export function drawPovest(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 15, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]], k = [OX + q.k[0], OY + q.k[1]], A = v.anim, going = Boolean(v.phase);
  const fly = q.cape + Math.max(-4, Math.min(8, Math.abs(v.vx || 0) * .035)), s = (v.sway || 0) * .6, staff = !['papzvon', 'plechkotva', 'kulisa'].includes(A), vanish = A === 'opona' && v.phase === 'startup';
  if (A === 'papzvon' && q.k[0] < 10) paperBell(p, k[0], k[1], ...G);
  if (A === 'plechkotva' && q.k[0] < 0) { chain(p, ...G, ...k, 0); anchor(p, k[0], k[1], Math.PI, OY - 2); }
  // plášť: okrová látka se světlou podšívkou, lem dozadu
  const tail = [x - 13 - fly * 2.1 + s, Math.min(OY - 2, hy + 14 - fly * 1.1)], mid = [x - 15 - fly * 1.3 + Math.sin(v.t * 4) * 1.2, hy + 2 - fly * .3];
  p.poly([[sx - 7, sy], [sx + 4, sy], [x + 2, hy + 12 - fly * .4], tail, mid], W3); p.poly([[sx - 7, sy], [sx - 3, sy], [x - 6 - fly * .8, hy + 13 - fly * .8], tail, mid], W4); p.line(sx - 6, sy + 1, mid[0] + 1, mid[1], W5); p.line(tail[0], tail[1], x + 2, hy + 12 - fly * .4, B4);
  if (q.h2[0] < 4) bend(p, sx - 5, sy + 3, ...H, 10, 1, 2.8, P3, W4);
  for (const [f, o, c, c2] of [[q.b, -2, P2, W2], [q.f, 2, P3, W3]]) { const X = OX + f[0], Y = OY + f[1] - 2; bend(p, x + o, hy, X, Y, 9, 1, 3.2, c, c); p.rect(R(X) - 3, R(Y) - 1, 9, 3, W1); p.line(X - 2, Y - 5, X + 2, Y - 5, c2, 2); p.rect(R(X) + 2, R(Y) - 2, 2, 2, W5); }
  // kabátec s pruhy, nabírané kalhoty, límec jako talíř
  p.poly([[sx - 8, sy + 1], [sx + 7, sy + 1], [x + 7, hy + 2], [x - 7, hy + 2]], W4); for (const i of [-4, 1]) p.line(sx + i, sy + 2, x + i, hy + 1, P3, 2); p.line(sx + 6, sy + 2, x + 6, hy + 1, W3, 2); p.line(sx - 7, sy + 3, x - 6, hy, W5);
  for (const i of [-5, 4]) { p.disc(x + i, hy + 3, 5, W3); p.disc(x + i - 1, hy + 2, 3.6, W4); p.line(x + i, hy - 1, x + i, hy + 6, P3); } p.line(x - 7, hy - 1, x + 7, hy - 1, W1, 2);
  const hx = R(sx + q.hd[0]), hh = R(sy + q.hd[1]); for (let i = -9; i <= 9; i++) { const j = (i & 1); p.rect(sx + i, sy - 1 + j, 1, 3, j ? B4 : B5); }
  p.stamp(FACE, hx - 4, hh - 9, { P: P3, S: S3, W: B5, k: P1, n: S2 }); if (pained(v) || A === 'stagger' || A === 'dead') p.rect(hx - 1, hh - 3, 3, 2, P1); else if (A === 'talk') p.rect(hx, hh - 3, 2, Math.sin(v.t * 14) > 0 ? 2 : 1, P1);
  if (q.hat[0] || q.hat[1]) { if (!q.hd[1]) p.rect(hx - 4, hh - 10, 7, 2, P3); } hat(p, hx + q.hat[0], hh - 9 + q.hat[1], v.t, q.hat[1] > 8 ? 2 : 0);
  if (q.h2[0] >= 4) over(p, sx + 3, sy + 3, ...H, 10, -1, 2.6, P3, W4);
  if (q.wrap > .4) { const w = q.wrap * 12; p.poly([[sx - 8, sy - 2], [sx + 9, sy - 2], [x + w, hy + 2], [x + w - 1, OY - 2], [x - w, OY - 2], [x - w, hy]], W3); for (let i = -2; i < 3; i++) p.line(sx + i * 3, sy, x + i * 5, OY - 3, i & 1 ? W2 : W4, 1); p.line(sx + 8, sy - 1, x + w - 1, OY - 3, W5); }
  p.outline(P1);
  if (staff) { const t = tipOf(q), b = [G[0] - Math.cos(q.a) * 12, G[1] - Math.sin(q.a) * 12]; if (q.wrap < .4) { p.line(...b, ...t, P1, 4); p.line(...b, ...t, W2, 2); p.line(b[0], b[1] - 1, t[0], t[1] - 1, W4); const e = q.a > .8 && q.a < 2.2 ? b : t; p.disc(...e, 4.2, P1); p.disc(...e, 3.2, W5); p.px(e[0] - 1, e[1] - 1, B5); } }
  if (A === 'berla' || A === 'opona') trail(p, u => tipOf(pose(u)), v, 6, .8);
  if (A === 'smeknuti') trail(p, u => { const z = pose(u); return [OX + z.h2[0], OY + z.h2[1] - 8]; }, v, 8, .9);
  if (A === 'papzvon') { trail(p, u => { const z = pose(u); return [OX + z.k[0], OY + z.k[1]]; }, v, 12, .7); if (q.k[0] >= 10) paperBell(p, k[0], k[1], ...G, v.phase === 'recovery' ? 1.25 : 1); }
  if (A === 'plechkotva' && q.k[0] >= 0) { chain(p, ...G, ...k, going && v.phase === 'recovery' ? 3 : 0); anchor(p, k[0], k[1], 0, OY - 2); }
  if (A === 'kulisa') flat(p, k[0], k[1] + OY - OY, v.t);
  if (q.wrap < .4) { over(p, sx + 4, sy + 3, ...G, 10, G[1] < sy ? 1 : -1, 2.6, W4, W4); p.disc(...G, 3.4, P1); p.disc(...G, 2.4, B5); p.disc(...H, 2.6, B5); }
  if (A === 'potlesk' && v.phase === 'startup') for (let i = 0; i < 7; i++) { const u = (v.t * .9 + i / 7) % 1, a = i * 2.4; p.px(OX + Math.cos(a) * 26 + 6, OY - 8 - u * 62, i & 1 ? F4 : F3); p.px(OX + Math.cos(a) * 26 + 7, OY - 8 - u * 62, F4); }   // prach ve světle ramp
  if (A === 'papzvon' || A === 'plechkotva') glint(p, ...k, v); else if (A === 'smeknuti') glint(p, ...H, v); else if (A === 'kulisa') glint(p, k[0], k[1] - 34, v, .6); else if ((A === 'berla' || vanish)) glint(p, ...tipOf(q), v);
  return { buf: p, ox: OX, oy: OY };
}
