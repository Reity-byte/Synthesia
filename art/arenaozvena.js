// Ozvěna, mistryně kolbiště: zrcadlová zbroj a maska bez tváře. V ruce má odraz zbraně, kterou právě drží hrdina, na zápěstí jeho nit, jen bílou.
import { C, RGB } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { bladeOf, drawWeapon } from './weapons.js';
import { R, wave, pained, poser, jolt, bend, over, legs } from './arenarig.js';
const { P1, P2, P3, V1, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3, A4, D2, F3 } = C, TAU = Math.PI * 2;
const OX = 130, OY = 130, buf = new Pix(260, 156);
// g = ruka se zbraní, a = kam zbraň míří, len = zkrácení vodorovného švihu, h2 = druhá ruka
export const E = o => ({ x: 0, hy: -15, lean: 1, f: [6, 0], b: [-6, 0], g: [10, -22], a: -.9, len: 1, h2: [7, -26], hd: [0, 0], cape: 0, ...o });
const T = {
  ozRez: { s: [[.45, E({ x: -4, hy: -13, lean: -5, f: [11, 0], b: [-11, 0], g: [-10, -33], a: -2.4, h2: [12, -25], hd: [1, 0] }), 'snap'], [1, E({ x: -6, hy: -12, lean: -7, f: [12, 0], b: [-13, 0], g: [-13, -33], a: -2.65, h2: [13, -26], hd: [1, 0] })]], a: [[1, E({ x: 6, hy: -12, lean: 9, f: [17, 0], b: [-12, 0], g: [20, -17], a: .35, h2: [-6, -20], hd: [2, 1], cape: 5 }), 'lin']], r: [[.4, E({ x: 5, hy: -12, lean: 7, f: [16, 0], b: [-11, 0], g: [18, -16], a: .5, h2: [-4, -20] })]] },
  ozRez2: { from: E({ x: 6, hy: -12, lean: 9, f: [17, 0], b: [-12, 0], g: [20, -17], a: .35, h2: [-6, -20], hd: [2, 1] }), s: [[1, E({ x: 1, hy: -11, lean: 5, f: [14, 0], b: [-12, 0], g: [0, -13], a: 2.5, h2: [12, -22], hd: [2, 1] }), 'snap']], a: [[1, E({ x: 8, hy: -13, lean: 8, f: [18, 0], b: [-13, 0], g: [20, -32], a: -.7, h2: [-7, -20], hd: [2, 0], cape: 5 }), 'lin']], r: [[.5, E({ x: 7, hy: -13, lean: 7, f: [17, 0], b: [-12, 0], g: [19, -31], a: -.75, h2: [-6, -20] })]] },
  ozBlesk: { // zbraň u boku, čelo skoro na kolenou
    s: [[.4, E({ x: -5, hy: -10, lean: 9, f: [12, 0], b: [-15, 0], g: [-8, -16], a: 2.9, h2: [2, -16], hd: [2, 2] }), 'snap'], [1, E({ x: -9, hy: -8, lean: 12, f: [11, 0], b: [-20, 0], g: [-13, -14], a: 3, h2: [-3, -15], hd: [3, 3] })]], a: [[.3, E({ x: 2, hy: -10, lean: 13, f: [17, -2], b: [-19, -2], g: [21, -19], a: -.05, h2: [-9, -20], hd: [3, 2], cape: 10 }), 'snap'], [1, E({ x: 2, hy: -10, lean: 13, f: [18, -1], b: [-19, -2], g: [21, -19], a: -.05, h2: [-9, -20], hd: [3, 2], cape: 11 })]], r: [[.55, E({ hy: -9, lean: 8, f: [14, 0], b: [-13, 0], g: [17, -15], a: .2, h2: [-6, -14], hd: [2, 3] })]] },
  ozSrp: { // zbraň vodorovně za hlavou, volná ruka míří na tebe
    s: [[.45, E({ x: -4, hy: -15, lean: -4, f: [11, 0], b: [-9, 0], g: [-7, -40], a: 3.1, h2: [19, -30], hd: [1, 0] }), 'snap'], [1, E({ x: -6, hy: -14, lean: -7, f: [12, 0], b: [-11, 0], g: [-10, -41], a: 3.05, h2: [18, -31], hd: [1, 0] })]], a: [[1, E({ x: 5, hy: -12, lean: 8, f: [16, 0], b: [-11, 0], g: [20, -22], a: .05, h2: [-7, -22], hd: [2, 1], cape: 6 }), 'lin']], r: [[.4, E({ x: 4, hy: -13, lean: 5, f: [14, 0], b: [-10, 0], g: [18, -20], a: .3 })]] },
  ozSkok: { // hluboký podřep, skok a visí se zbraní nad hlavou hrotem dolů
    s: [[.36, E({ hy: -7, lean: 7, f: [9, 0], b: [-10, 0], g: [6, -10], a: 2.7, h2: [10, -10], hd: [2, 3] }), 'snap'], [.55, E({ hy: -20, lean: -2, f: [8, -14], b: [-6, -10], g: [2, -52], a: -1.6, h2: [6, -50] }), 'snap'], [1, E({ hy: -21, lean: -6, f: [10, -17], b: [-3, -15], g: [-5, -54], a: -2.1, h2: [0, -53], hd: [1, 1], cape: -4 })]], a: [[.35, E({ hy: -16, lean: 9, f: [10, -9], b: [-10, -11], g: [18, -20], a: .8, h2: [13, -24], hd: [2, 2], cape: 8 }), 'lin'], [1, E({ hy: -14, lean: 10, f: [11, -5], b: [-10, -8], g: [18, -17], a: .95, h2: [13, -20], hd: [2, 2], cape: 8 })]], r: [[.6, E({ hy: -8, lean: 10, f: [13, 0], b: [-12, 0], g: [18, -11], a: .7, h2: [13, -13], hd: [2, 4] })]] },
  ozKolo: { // rozkročí se, zbraň na natažené ruce daleko před sebe, pak kolo
    s: [[.45, E({ hy: -12, lean: -4, f: [12, 0], b: [-12, 0], g: [19, -29], a: -.2, h2: [-17, -29], hd: [-1, 0] }), 'snap'], [1, E({ x: -2, hy: -10, lean: -6, f: [13, 0], b: [-14, 0], g: [18, -28], a: .05, h2: [-21, -28], hd: [-1, 1] })]], a: [[1, E({ hy: -12 })]], live: v => { const u = v.progress * TAU * 2.2, c = Math.cos(u); return { hy: -12, lean: c * 3, g: [c * 17, -25], a: 0, len: c, h2: [-c * 13, -26], f: [7 + c * 5, 0], b: [-7 - c * 5, 0], cape: -c * 8 }; }, rFrom: E({ hy: -11, lean: 6, g: [17, -18], a: .4 }), r: [[.6, E({ hy: -10, lean: 8, f: [11, 0], b: [-11, 0], g: [15, -14], a: .9, hd: [2, 4] })]] },
  ozLom: { // nelze krýt: oba lokty vzad, dlaň otevřená u boku, zbraň svisle za zády
    s: [[.45, E({ x: -6, hy: -13, lean: -6, f: [10, 0], b: [-13, 0], g: [-13, -30], a: -1.5, h2: [-3, -27], hd: [2, 1] }), 'snap'], [1, E({ x: -9, hy: -12, lean: -9, f: [11, -4], b: [-16, 0], g: [-17, -29], a: -1.35, h2: [-7, -26], hd: [3, 1] })]], a: [[.5, E({ x: 9, hy: -12, lean: 12, f: [20, 0], b: [-14, 0], g: [-10, -23], a: -2.4, h2: [29, -26], hd: [1, 1], cape: 8 }), 'lin'], [1, E({ x: 10, hy: -12, lean: 13, f: [20, 0], b: [-14, 0], g: [-10, -23], a: -2.4, h2: [31, -26], hd: [1, 1], cape: 9 })]], r: [[.4, E({ x: 7, hy: -12, lean: 7, f: [17, 0], b: [-11, 0], g: [-4, -21], a: -1.8, h2: [20, -24] })]] },
  ozDotek: { // nit na zápěstí natáhne mezi rukama jako tětivu
    s: [[.45, E({ x: -2, hy: -15, lean: -3, f: [9, 0], b: [-8, 0], g: [-10, -14], a: 2.2, h2: [18, -34], hd: [1, -1] }), 'snap'], [1, E({ x: -4, hy: -14, lean: -6, f: [11, 0], b: [-10, 0], g: [-13, -14], a: 2.2, h2: [16, -35], hd: [1, -1] })]], a: [[1, E({ x: 4, hy: -14, lean: 6, f: [14, 0], b: [-9, 0], g: [-8, -13], a: 2.2, h2: [22, -34], hd: [2, 0], cape: 4 }), 'snap']], r: [[.4, E({ x: 2, lean: 3, g: [0, -16], a: 1.6, h2: [16, -29] })]] },
  ozZpet: { // otočí hlavu za sebe a zbraň drží obráceně pod paží
    s: [[.45, E({ hy: -12, lean: 5, f: [11, 0], b: [-10, 0], g: [9, -21], a: 3.14, h2: [13, -23], hd: [-3, 1] }), 'snap'], [1, E({ hy: -11, lean: 7, f: [12, 0], b: [-11, 0], g: [14, -21], a: 3.14, h2: [17, -23], hd: [-4, 1] })]], a: [[.45, E({ x: -5, hy: -12, lean: -9, f: [10, 0], b: [-16, 0], g: [-18, -21], a: 3.14, h2: [6, -24], hd: [-3, 1], cape: -7 }), 'lin'], [1, E({ x: 5, hy: -12, lean: 6, f: [16, 0], b: [-11, 0], g: [19, -22], a: 0, h2: [-7, -22], hd: [1, 1], cape: 6 }), 'lin']], r: [[.4, E({ x: 3, hy: -13, lean: 4, f: [13, 0], b: [-10, 0], g: [16, -20], a: .3 })]] },
  ozVzhuru: { s: [[.45, E({ hy: -9, lean: 4, f: [10, 0], b: [-10, 0], g: [4, -9], a: 1.2, h2: [8, -26], hd: [1, -1] }), 'snap'], [1, E({ hy: -7, lean: 4, f: [11, 0], b: [-11, 0], g: [2, -8], a: 1.0, h2: [9, -24], hd: [1, -2] })]], a: [[.5, E({ hy: -20, lean: 0, f: [4, -3], b: [-4, 0], g: [9, -45], a: -1.4, h2: [-7, -22], hd: [0, -2], cape: 3 }), 'lin'], [1, E({ hy: -20, lean: -1, f: [4, -4], b: [-4, 0], g: [7, -47], a: -1.6, h2: [-8, -21], hd: [0, -2], cape: 4 })]], r: [[.45, E({ hy: -14, g: [11, -30], a: -1.1 })]] },
};
T.ozSrp2 = { ...T.ozSrp, from: T.ozSrp.a[0][1], s: [[1, E({ x: 0, hy: -11, lean: 2, f: [13, 0], b: [-11, 0], g: [-8, -13], a: 2.5, h2: [17, -27], hd: [1, 1] }), 'snap']] };
/** Společné údery se zbraní libovolného druhu: berou si je i učitelé (art/teachers.js). */
export const BLOWS = T;
const pose = poser(E({}), {
  idle: v => { const s = wave(v.t, 2.4) > 0 ? 1 : 0; return { hy: -14 + s * .8, g: [10, -21 + s] }; }, walk: () => ({ g: [9, -17], a: .6 }), run: () => ({ g: [-7, -18], a: 2.7, h2: [9, -22], cape: 7 }),
  kryt: { hy: -12, g: [13, -20], a: -1.35, h2: [12, -29], f: [8, 0], b: [-9, 0] }, air: { g: [12, -30], a: -.5, cape: 3 }, hurt: { g: [9, -26], a: -1.6 }, stagger: w => ({ g: [13, -19], a: 1.35 + w * .04, h2: [9, -16] }), dead: { g: [8, -24], a: -1 },
}, T, { stride: 42, step: 9, dash: 13, lift: 6 });
const FISTS = { druh: null }, reach = w => w?.druh ? Math.min(58, bladeOf(w.druh)[1]) : 5;
/** Zbraň se nezaboří do země: položí se na ni. */
export const laid = (q, w) => { const L = reach(w), room = -q.g[1] - 3; if (!(Math.sin(q.a) * L > room)) return q; const u = Math.asin(Math.max(-1, Math.min(1, room / L))); return { ...q, a: Math.cos(q.a) < 0 ? Math.PI - u : u }; };
export const tipOf = (z, w, q = laid(z, w)) => [OX + q.g[0] + Math.cos(q.a) * reach(w) * q.len, Math.min(OY - 2, OY + q.g[1] + Math.sin(q.a) * reach(w))];
/** Barva z paměti hrdinovy zbraně -> stejně světlý odstín zrcadla. */
const GLASS = RGB.map((c, i) => { if (!i || i === P1) return i; const l = c[0] * .3 + c[1] * .55 + c[2] * .15; return l < 50 ? P1 : l < 95 ? A1 : l < 140 ? A2 : l < 185 ? A3 : l < 225 ? A4 : B5; });
const MASK = ['..aaaa..', '.aAAAAa.', 'aAAWWAAw', 'aAWWAAww', 'aAWAAAww', 'aAAAAAw.', '.aAAAw..', '..aaw...'];
export function drawOzvena(v) {
  const w = v.mirror?.druh ? v.mirror : FISTS, q = laid(jolt(pose(v), v), w), p = buf; p.clear(); const n = v.pieces ?? 3, x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 13, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]];
  const s = (v.sway || 0) * .6, fly = q.cape + Math.min(6, Math.abs(v.vx || 0) * .03), glide = (R(v.t * 9) % 26);
  // plášť ze střepů: každý cíp má jiný odstín a nikdy se nevlní naráz
  for (let i = 0; i < 5; i++) { const o = i * 2.4 - 6, u = Math.sin(v.t * 4 + i * 1.7) * 1.4; p.poly([[sx - 4 + o * .5, sy + 1], [sx - 1 + o * .5, sy + 1], [x - 8 - fly * (1.5 + i * .22) + o * .5 + s + u, hy + 9 - fly * .55 - i * 2]], [A1, P3, A2, P2, A1][i]); }
  const front = H[0] > sx + 6; if (!front) bend(p, sx - 3, sy + 3, ...H, 8.8, -1, 2.5, A1, n > 1 ? A2 : S2);
  legs(p, { ox: OX, x }, hy, q.b, OY, -2, { L: 8.4, r: 3, cloth: P2, steel: [A1, A1, A2], boot: A1 }); legs(p, { ox: OX, x }, hy, q.f, OY, 2, { L: 8.4, r: 3, cloth: P3, steel: [A1, A3, B5], boot: A2 });
  const body = [[sx - 7, sy + 1], [sx - 3, sy - 1], [sx + 5, sy - 1], [sx + 7, sy + 2], [x + 5, hy + 1], [x - 5, hy + 1]]; p.poly(body, n ? A2 : P3);
  if (n) { p.poly([[sx, sy - 1], [sx + 6, sy], [x + 3, hy - 4]], A3); p.poly([[sx - 6, sy + 1], [sx, sy], [x - 3, hy]], A1); p.poly([[x + 4, hy], [x - 1, hy], [sx + 3, sy + 7]], A4); for (let j = 0; j < 14; j++) { const X = R(sx - 8 + glide + (j >> 1)), Y = R(sy + 13 - j); if (p.get(X, Y)) { p.px(X, Y, B5); p.px(X + 1, Y, A4); } } if (n < 3) { p.line(sx + 2, sy + 2, sx - 1, sy + 7, P1); p.line(sx - 1, sy + 7, sx + 3, sy + 11, P1); p.line(sx - 1, sy + 7, sx - 5, sy + 6, P1); } }
  else { p.line(sx - 4, sy + 2, sx + 5, sy + 7, B4, 2); p.line(sx + 4, sy + 2, sx - 4, sy + 9, B3, 2); }
  p.poly([[x - 6, hy], [x + 6, hy], [x + 8, hy + 5], [x + 2, hy + 4], [x - 2, hy + 6], [x - 8, hy + 4]], n ? A1 : P2); p.line(x - 5, hy, x + 5, hy, A4);
  const hx = R(sx + q.hd[0]) - 3, hh = R(sy + q.hd[1]) - 9, turned = q.hd[0] < -2;
  for (let i = 0; i < 11; i++) p.disc(hx - i * (.7 + fly * .12) + s * i * .08, hh + 2 + i * Math.max(.4, 1.5 - fly * .1) + Math.sin(v.t * 5 - i * .6) * .8, 2.2 - i * .13, i % 4 === 3 ? A2 : B4);   // bílý ohon
  if (n > 1) { p.stamp(MASK, hx - 1, hh, { a: A2, A: A3, W: B5, w: A1 }, turned); p.line(hx + 3, hh - 1, hx + 1, hh - 5, A2, 2); p.line(hx + 4, hh - 2, hx + 3, hh - 6, B5); if (v.phase === 'startup') p.line(hx + (turned ? 0 : 4), hh + 3, hx + (turned ? 2 : 6), hh + 3, P1); if (n < 3) p.line(hx + 5, hh, hx + 2, hh + 6, P1); }
  else { p.stamp(['.BBBBB..', 'BBBBSSS.', 'BBSkSSk.', 'BBSSSSn.', '.BSSSS..', '..SmmS..', '...SS...'], hx, hh, { B: B4, S: S3, k: P1, n: S2, m: S2 }, turned); if (pained(v)) p.rect(hx + 3, hh + 2, 4, 1, P1); }
  p.outline(P1);
  const spin = v.anim === 'ozKolo' && v.phase === 'active';
  if (spin) for (let i = 0; i < 36; i++) { const u = v.progress * TAU * 2.2 - i * .1; p.disc(OX + Math.cos(u) * 42, OY - 25 + Math.sin(u) * 6, 4 * (1 - i / 38), i < 10 ? B5 : i < 22 ? A4 : A3); }
  if (['ozRez', 'ozRez2', 'ozVzhuru', 'ozZpet', 'ozSkok'].includes(v.anim)) trail(p, u => tipOf(pose(u), w), v, 5, .75); if (v.anim === 'ozLom') trail(p, u => { const z = pose(u); return [OX + z.h2[0], OY + z.h2[1]]; }, v, 6, .8);
  if (v.anim === 'ozBlesk' && v.phase === 'active') for (let i = 0; i < 7; i++) { const Y = OY - 7 - i * 5; p.line(x - 12 - i % 3 * 6, Y, x - 44 - i % 2 * 16, Y, i & 1 ? A4 : B5); }
  if (w.druh) { const d = drawWeapon({ druh: w.druh, vzhled: { ...w.vzhled, latka: undefined } }, { a: q.a, len: q.len, t: v.t }); for (let i = 0; i < d.buf.d.length; i++) { const c = d.buf.d[i]; if (c) p.px(R(G[0]) + i % d.buf.w - d.ox, R(G[1]) + (i / d.buf.w | 0) - d.oy, GLASS[c]); } }
  if (front) over(p, sx + 1, sy + 3, ...H, 8.8, -1, 2.4, A1, n > 1 ? A2 : S2); over(p, sx + 4, sy + 3, ...G, 8.8, G[1] < sy ? 1 : -1, 2.5, n ? A2 : P3, n > 1 ? A3 : S3);
  const fist = w.druh ? 2 : 3.4; p.disc(...G, fist + 1, P1); p.disc(...G, fist, w.druh ? S3 : A3); if (!w.druh) { p.px(G[0] + 1, G[1] - 2, B5); p.disc(...H, 4.2, P1); p.disc(...H, 3.2, A2); p.px(H[0] + 1, H[1] - 1, B5); }
  if (n > 2) for (const d of [-6, 5]) { p.poly([[sx + d - 5, sy + 5], [sx + d - 1, sy - 5], [sx + d + 5, sy + 4]], P1); p.poly([[sx + d - 3, sy + 4], [sx + d - 1, sy - 3], [sx + d + 3, sy + 3]], d < 0 ? A2 : A4); }
  // bílá nit: ozvěna té, kterou nosí hrdina
  let X = G[0], Y = G[1] + 1; for (let i = 0; i < 9; i++) { const nx = X - 1.2 - fly * .25, ny = Y + 1.1 - fly * .1 + Math.sin(v.t * 6 - i) * .6; p.line(X, Y, nx, ny, B5); X = nx; Y = ny; }
  if (v.anim === 'ozDotek' && v.phase === 'startup') { p.line(...G, ...H, A4); p.line(G[0], G[1] - 1, H[0], H[1] - 1, B5); }
  if (v.anim === 'ozLom' || v.anim === 'ozDotek') glint(p, ...H, v); else if (v.anim === 'ozBlesk') glint(p, ...G, v); else if (T[v.anim]) glint(p, ...tipOf(q, w), v, /2$/.test(v.anim) ? .3 : .74);
  return { buf: p, ox: OX, oy: OY };
}
