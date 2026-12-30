// Další nestvůry: Skřetí šaman, noční můra a Kostlivec. Stejná pravidla čitelnosti jako monsters.js, který je zapojuje do drawFoe.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, mix, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
const { P1, P2, P3, P4, V2, V3, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, D1, F1, F2, F3, F4, X1, X2 } = C;
const wave = (t, f) => Math.sin(t * f), R = Math.round, pained = v => v.anim === 'hurt' || v.flinch > .3;
function bend(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r, r - .4, c1); p.limb(...k, x1, y1, r - .4, r - .7, c2); return k; }

// ============ Skřetí šaman: soví maska, plášť z peří, hůl s ukradenými kravskými zvonci ============
const sb = new Pix(170, 124), SX = 80, SY = 100;
// h = ruka na holi, hb = druhá ruka, sa = kam hůl míří, fan = rozevřené peří, wrap = zabalený do pláště
const N = o => ({ x: 0, hy: -11, lean: 4, f: [4, 0], b: [-5, 0], h: [16, -14], hb: [10, -11], sa: -1.45, hd: [0, 0], fan: 0, wrap: 0, ...o });
const NT = {
  zablesk: { // zabalí se do peří a zmizí; za zády stojí s holí nad hlavou
    s: [[.18, N({ hy: -13, lean: 0, h: [8, -24], hb: [7, -22], fan: 1 })], [.36, N({ hy: -6, lean: 2, h: [5, -11], hb: [4, -9], hd: [0, 4], wrap: 1 }), 'snap'], [.41, N({ hy: -5, lean: 1, h: [4, -10], hb: [4, -8], hd: [0, 5], wrap: 1 })],
      [.52, N({ x: -4, hy: -14, lean: -5, f: [8, 0], b: [-9, 0], h: [-3, -37], hb: [0, -34], sa: -2.6, hd: [1, -1], fan: 1 }), 'snap'], [1, N({ x: -6, hy: -14, lean: -7, f: [8, 0], b: [-10, 0], h: [-6, -39], hb: [-2, -36], sa: -2.9, hd: [1, -1], fan: 1 })]],
    a: [[.5, N({ x: 5, hy: -9, lean: 10, f: [12, 0], b: [-8, 0], h: [17, -13], hb: [13, -14], sa: .1, hd: [2, 2] }), 'lin'], [1, N({ x: 6, hy: -8, lean: 11, f: [12, 0], b: [-8, 0], h: [17, -9], hb: [13, -10], sa: .45, hd: [2, 3] })]], r: [[.5, N({ x: 5, hy: -8, lean: 9, f: [11, 0], b: [-7, 0], h: [16, -9], hb: [12, -10], sa: .4, hd: [2, 3] })]] },
  trojhlas: { // hůl svisle nad hlavu, peří dokořán, zvonce se roztřesou
    s: [[.2, N({ hy: -8, lean: 5, h: [10, -9], hb: [8, -8], hd: [1, 2] })], [.5, N({ x: -1, hy: -16, lean: -2, f: [7, 0], b: [-7, 0], h: [6, -38], hb: [3, -36], sa: -1.57, hd: [0, -2], fan: 1 }), 'snap'], [1, N({ x: -1, hy: -17, lean: -3, f: [7, 0], b: [-7, 0], h: [6, -41], hb: [3, -39], sa: -1.57, hd: [0, -3], fan: 1.2 })]],
    a: [[1, N({ x: 1, hy: -7, lean: 6, f: [9, 0], b: [-8, 0], h: [12, -19], hb: [9, -17], sa: -1.57, hd: [1, 2], fan: .4 }), 'snap']], r: [[.5, N({ x: 1, hy: -7, lean: 6, f: [9, 0], b: [-8, 0], h: [12, -19], hb: [9, -17], sa: -1.5, hd: [1, 2] })]] },
  hul: { // hůl zboku vodorovně dozadu, tělo stočené
    s: [[.45, N({ x: -4, hy: -9, lean: -5, f: [8, 0], b: [-8, 0], h: [-8, -17], hb: [-2, -16], sa: 2.9, hd: [2, 1] }), 'snap'], [1, N({ x: -6, hy: -8, lean: -8, f: [9, 0], b: [-10, 0], h: [-12, -16], hb: [-5, -15], sa: 3.05, hd: [3, 1] })]],
    a: [[.5, N({ x: 4, hy: -9, lean: 7, f: [12, 0], b: [-8, 0], h: [14, -18], hb: [9, -17], sa: .05, hd: [1, 1] }), 'lin'], [1, N({ x: 5, hy: -9, lean: 8, f: [12, 0], b: [-8, 0], h: [12, -21], hb: [7, -20], sa: -.5, hd: [1, 1] })]], r: [[.4, N({ x: 4, hy: -9, lean: 6, f: [11, 0], b: [-7, 0], h: [11, -20], hb: [6, -18], sa: -.7 })]] },
};
function shamanPose(v) {
  const s = wave(v.t, 3) > 0 ? 1 : 0, I = N({ hy: -11 + s, h: [16, -14 + s], hb: [10, -10 + s], hd: [wave(v.t, 1.3) > .7 ? 1 : 0, 0] }), c = (v.stride || 0) / 24;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run'; return N({ hy: -11 + Math.abs(Math.sin(c * TAU)) * 2, lean: r ? 8 : 5, f: foot(c, r ? 8 : 5, 4, .5), b: foot(c + .5, r ? 8 : 5, 4, .5), h: r ? [3, -17] : [16 + Math.sin(c * TAU) * 2, -14], sa: r ? -2.7 : -1.4, hd: [1, 0] }); }
    case 'jump': case 'fall': return N({ hy: -14, f: [5, -5], b: [-5, -3], h: [8, -26], hb: [-7, -20], sa: -1.9, fan: 1 });
    case 'hurt': return N({ x: -3, lean: -7, h: [9, -20], hb: [6, -20], sa: -1, hd: [-2, 0], fan: .6 });
    case 'stagger': { const w = wave(v.t, 6); return N({ x: w * 2, hy: -7, lean: 4 + w * 2, h: [9, -10], hb: [-3, -4], sa: -1.1 + w * .1, hd: [w * 2, 4] }); }
    case 'dead': return N({ lean: -5, h: [8, -16], hb: [-6, -14], sa: -.4 });
  }
  return NT[v.anim] ? track(I, NT[v.anim], v) : I;
}
const FEATHER = [W2, V2, W3, W1, V3, W2, W3];
function drawShaman(v) {
  const p = sb, q = flinch(shamanPose(v), N({ x: -4, lean: -8, h: [7, -22], hb: [4, -20], sa: -1, f: [6, -2], hd: [-3, 0], fan: .5 }), v); p.clear();
  const x = SX + q.x, hy = SY + q.hy, sx = x + q.lean, sy = hy - 11, H = [x + q.h[0], SY + q.h[1]], Hb = [x + q.hb[0], SY + q.hb[1]], hx = sx + 1 + q.hd[0], hh = sy - 5 + q.hd[1], ring = v.anim === 'trojhlas' && v.phase === 'startup' && v.progress > .4 ? wave(v.t, 50) * 2 : wave(v.t, 2.6);
  for (const [f, c] of [[q.b, V2], [q.f, V3]]) { const X = SX + f[0], Y = SY + f[1] - 1; bend(p, x, hy, X, Y - 1, 6, 1, 2.2, c); p.rect(X - 2, Y, 7, 1, c); }
  // plášť: tři řady per, při kouzle se zvednou
  for (let row = 2; row >= 0; row--) for (let i = 0; i < 7; i++) {
    const u = i / 6, a = mix(2.5, .75, u) + (u < .5 ? 1 : -1) * q.fan * .75 * (1 - Math.abs(u - .5)), l = (9 + row * 5) * (1 + q.fan * .35), X = mix(sx - 4, sx + 3, u), sway = wave(v.t * 3 + i, 1) * .06;
    p.limb(X, sy + 1, X + Math.cos(a + sway) * l, Math.min(SY - 2, sy + 1 + Math.sin(a + sway) * l), 1.4, 2, FEATHER[(i + row * 2) % 7]);
    p.px(X + Math.cos(a + sway) * l, Math.min(SY - 2, sy + 1 + Math.sin(a + sway) * l), row === 2 ? W5 : W4);
  }
  if (q.wrap > .5) { p.poly([[sx - 9, sy + 2], [sx + 8, sy + 1], [x + 10, SY - 1], [x - 11, SY - 1]], W2); for (let i = 0; i < 6; i++) p.line(sx - 7 + i * 3, sy + 3, x - 9 + i * 4, SY - 2, FEATHER[i]); }
  const co = Math.cos(q.sa), si = Math.sin(q.sa), top = [H[0] + co * 20, H[1] + si * 20], end = [H[0] - co * 13, Math.min(SY - 1, H[1] - si * 13)];
  top[1] = Math.min(top[1], SY - 15);   // zvonce nesmí pod zem
  const staff = () => {
    p.line(...end, ...top, W4, 2); p.line(...top, top[0] - si * 5 + co * 2, top[1] + co * 5 + si * 2, W4, 2); p.line(...top, top[0] + si * 5 + co * 2, top[1] - co * 5 + si * 2, W4, 2);
    for (const [o, c1, c2] of [[-5, F1, F2], [5, W4, F3]]) { const bx = top[0] - si * o + co * 2 + ring * (o > 0 ? 1 : -1) * .8, by = top[1] + co * o + si * 2 + 2; p.poly([[bx - 2, by], [bx + 2, by], [bx + 4, by + 6], [bx - 4, by + 6]], c1); p.line(bx + 1, by + 1, bx + 2, by + 5, c2); p.px(bx + ring, by + 7, W2); }
  };
  if (!(q.wrap > .5)) bend(p, sx - 2, sy + 3, ...Hb, 8, -1, 1.9, V2, V3);
  if (!(q.wrap > .5)) bend(p, sx + 2, sy + 3, ...H, 8.5, -1, 2, V3, V4);
  // sova: kulatý obličej, dvě veliké oči, uši goblina po stranách
  for (const d of [-1, 1]) { p.poly([[hx + d * 4, hh - 1], [hx + d * 13, hh - 4 + wave(v.t, 2.1)], [hx + d * 4, hh + 3]], d < 0 ? V3 : V4); p.poly([[hx + d * 2, hh - 5], [hx + d * 6, hh - 12], [hx + d * 6, hh - 4]], W3); }
  p.disc(hx + .5, hh, 7, W4); p.disc(hx + .5, hh + 1, 5.6, B3); const wide = v.phase === 'startup' && v.progress > .45 ? 1 : 0;
  for (const d of [-1, 1]) { const ex = hx + 1.5 + d * 3; p.disc(ex, hh - 1, 2.7 + wide * .6, B5); if (pained(v)) p.line(ex - 2, hh - 1, ex + 1, hh - 1, P1); else { p.disc(ex + .4, hh - 1, 1.5, F3); p.px(R(ex), R(hh) - 1, P1); } }
  p.poly([[hx + .5, hh + 1], [hx + 4, hh + 1], [hx + 2.5, hh + 5]], F2); p.line(hx - 4, hh + 5, hx - 6, hh + 9, D1); p.rect(hx - 7, hh + 9, 2, 3, B4);
  if (!(q.wrap > .5) || v.progress < .3) staff(); if (!(q.wrap > .5)) p.disc(...H, 2.1, V4);
  p.outline(P1);
  const tip = u => { const z = shamanPose(u); return [SX + z.x + z.h[0] + Math.cos(z.sa) * 20, SY + z.h[1] + Math.sin(z.sa) * 20]; };
  if (v.anim === 'hul' || v.anim === 'zablesk') { trail(p, tip, v, 4.4); glint(p, ...tip(v), v); }
  if (v.anim === 'trojhlas') { glint(p, ...tip(v), v); if (v.phase === 'startup' && v.progress > .4 && v.fx !== false) for (let r = 0; r < 2; r++) { const k = (v.t * 2 + r / 2) % 1; for (let a = 0; a < TAU; a += .4) p.px(top[0] + Math.cos(a) * (6 + k * 15), top[1] + Math.sin(a) * (5 + k * 11), k < .5 ? X2 : X1); } }
  if (v.anim === 'zablesk' && v.phase === 'startup' && v.fx !== false) { const k = (v.progress - .41) / .16; if (k > -1 && k < 1) for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.abs(k) * (12 + i % 5 * 5); p.rect(x + Math.cos(a) * r, SY - 20 + Math.sin(a) * r * .9, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i & 1 ? X2 : X1); } }
  return { buf: p, ox: SX, oy: SY };
}

// ============ Noční můra: huňaté tělo, na křídlech dvě falešné oči, kterými straší ============
const mb = new Pix(150, 130), MX = 72, MY = 92;
// up = křídla nahoru (1) nebo dolů (-1), open = rozevření, tilt = kam hlava míří, dy = výška těla nad chodidly
const O = o => ({ x: 0, dy: -10, up: .4, open: 1, tilt: -.25, shake: 0, ...o });
const OT = {
  strmhlav: { // vztyčí se a ukáže oči, pak křídla sklapne a padá
    s: [[.2, O({ dy: -8, up: -.7, tilt: 0 })], [.42, O({ x: -5, dy: -17, up: 1.15, open: 1.25, tilt: -.95 }), 'snap'], [.8, O({ x: -7, dy: -19, up: 1.2, open: 1.3, tilt: -1.05, shake: 1 })], [1, O({ x: -5, dy: -18, up: 1.1, open: .5, tilt: .55 })]],
    a: [[1, O({ x: 2, dy: -11, up: .95, open: .28, tilt: .85 }), 'snap']], r: [[.12, O({ dy: -6, up: -.2, open: 1.1, tilt: .5 }), 'snap'], [.7, O({ dy: -5, up: -.12, open: 1.1, tilt: .3 })]] },
  prach: { // křídla předpaží a rozvibruje, před ní se sbírá oblak
    s: [[.3, O({ x: -4, dy: -13, up: 1, open: .8, tilt: -.5 }), 'snap'], [1, O({ x: -6, dy: -13, up: .75, open: .9, tilt: -.6, shake: 1.6 })]],
    a: [[1, O({ x: 4, dy: -10, up: -.9, open: 1.2, tilt: .2 }), 'snap']], r: [[.5, O({ x: 2, dy: -10, up: -.4, open: 1, tilt: 0 })]] },
};
function mothPose(v) {
  const f = wave(v.t, v.anim === 'run' ? 24 : 15), I = O({ up: .25 + f * .75, dy: -10 - f * 1.5, tilt: v.anim === 'run' ? .25 : -.2 });
  if (v.anim === 'hurt') return O({ x: -3, up: .9, open: .8, tilt: -.9 });
  if (v.anim === 'stagger') return O({ dy: -5, up: -.1 + wave(v.t, 20) * .12, open: 1.1, tilt: .35 });
  if (v.anim === 'dead') { const k = Math.min(1, v.t / .3); return O({ dy: mix(-9, -4, k), up: mix(.8, -.05, k), open: 1.1, tilt: .2 }); }
  return OT[v.anim] ? track(I, OT[v.anim], v) : I;
}
/** Křídlo jako vějíř: th = úhel přední hrany od svislice, side = na kterou stranu se rozkládá. */
function wing(p, X, Y, q, back) {
  const side = back && q.open > .55 ? 1 : -1, k = Math.min(1.2, q.open), L = (back ? 25 : 29) * (.7 + k * .28), th = mix(2.1, .3, (q.up + 1) / 2) + q.shake * wave(q.t, 70) * .1 + (back ? .1 : 0), sp = .35 + k * .75, [edge, main, vein] = back ? [P2, W2, W3] : [P3, W3, W4];
  const at = (u, w) => [X + side * Math.sin(th + w * sp) * L * u, Math.min(MY - 1, Y - Math.cos(th + w * sp) * L * u)];
  p.poly([[X, Y], at(1.05, 0), at(1, .35), at(.86, .6), at(.8, 1), at(.45, 1.25)], edge); p.poly([[X, Y], at(.86, .06), at(.82, .4), at(.68, .62), at(.62, .98), at(.36, 1.15)], main);
  for (const w of [.12, .5, .92]) p.line(...at(.15, w), ...at(.74, w), vein);
  if (q.open > .55) { const e = at(.62, .42), r = back ? 4 : 5; p.disc(...e, r, P1); p.disc(...e, r - 1, F3); p.disc(e[0], e[1], r - 2.8, P1); p.px(e[0] - 1, e[1] - 1, B5); }
}
function drawMoth(v) {
  const p = mb, q = { ...flinch(mothPose(v), O({ x: -4, up: 1, open: .8, tilt: -.9 }), v), t: v.t }; p.clear();
  const x = MX + q.x, y = MY + q.dy, co = Math.cos(q.tilt), si = Math.sin(q.tilt), hd = [x + co * 8, y + si * 8 - 2], tl = [x - co * 9, y - si * 9 + 2];
  wing(p, x + 1, y - 3, q, true);
  for (let i = 0; i < 3; i++) { const s = wave(v.t, 9 + i) * 1.4; p.line(x - 2 + i * 3, y + 4, x - 3 + i * 4 + s, Math.min(MY - 1, y + 10), P1); }
  p.limb(x, y, ...tl, 5.4, 2.6, W4); for (let i = 1; i < 4; i++) { const u = i / 4; p.line(mix(x, tl[0], u) - si * 4, mix(y, tl[1], u) - co * 4 + 1, mix(x, tl[0], u) + si * 4, mix(y, tl[1], u) + co * 4, W2); }
  p.disc(x + co * 2, y + si * 2 - 1, 6, B2); p.disc(x + co * 3, y + si * 3 - 2, 4.4, B3); for (let i = 0; i < 7; i++) p.px(x - 3 + i * 1.6, y + 3 + (i & 1), B3);
  p.disc(...hd, 4.2, W3); if (pained(v)) p.line(hd[0], hd[1] - 1, hd[0] + 3, hd[1], P1); else { p.disc(hd[0] + 1.6, hd[1] - .4, 2.3, P1); p.px(hd[0] + 2, hd[1] - 1, F4); }
  for (const d of [0, 1]) { const w = wave(v.t + d, 5), a = [hd[0] + 6 + d * 3, hd[1] - 10 - w - d]; p.line(hd[0] + d, hd[1] - 3, ...a, W5); for (let i = 1; i < 4; i++) p.px(mix(hd[0], a[0], i / 4) - 1, mix(hd[1] - 3, a[1], i / 4) - 1, W4); }
  wing(p, x, y - 2, q, false);
  p.outline(P1);
  if (v.anim === 'strmhlav') { glint(p, hd[0] + 2, hd[1], v); if (v.phase === 'active' && v.fx !== false) for (let i = 0; i < 4; i++) p.line(x - 14 - i * 4, y - 20 + i * 5, x - 26 - i * 5, y - 34 + i * 5, i & 1 ? B4 : B5); }
  if (v.anim === 'prach') { const M = [hd[0] + 12, hd[1] + 2]; if (v.phase === 'startup' && v.fx !== false) for (let i = 0; i < 26 * v.progress; i++) { const a = i * 2.4 + v.t * 4, r = (i % 7) * (1.6 - v.progress * .6) + 2; p.px(M[0] + Math.cos(a) * r, M[1] + Math.sin(a) * r * .8, i % 3 ? W5 : D1); } glint(p, ...M, v); }
  return { buf: p, ox: MX, oy: MY };
}

// ============ Kostlivec: rozsypaný voják. Poklička místo štítu, meč, který zrezivěl s ním ============
const kb = new Pix(180, 116), KX = 82, KY = 96;
// h = ruka s mečem, a = kam meč míří, hb = poklička
const K = o => ({ x: 0, hy: -15, lean: 1, f: [5, 0], b: [-5, 0], h: [10, -17], a: -.9, hb: [9, -22], hd: [0, 0], jaw: 0, ...o });
const KT = {
  rez: { // meč opře za záda až k zemi, pak ho přehodí obloukem
    s: [[.45, K({ x: -4, hy: -15, lean: -5, f: [8, 0], b: [-9, 0], h: [-5, -36], a: -2.7, hb: [13, -24], hd: [0, 0], jaw: 2 }), 'snap'], [1, K({ x: -6, hy: -14, lean: -7, f: [9, 0], b: [-11, 0], h: [-9, -36], a: -3.3, hb: [14, -25], hd: [-1, 0], jaw: 3 })]],
    a: [[.45, K({ x: 5, hy: -12, lean: 8, f: [14, 0], b: [-9, 0], h: [18, -24], a: -.3, hb: [-3, -20], hd: [2, 1], jaw: 2 }), 'lin'], [1, K({ x: 6, hy: -11, lean: 9, f: [14, 0], b: [-9, 0], h: [16, -13], a: .55, hb: [-5, -18], hd: [2, 2] })]], r: [[.45, K({ x: 5, hy: -11, lean: 8, f: [13, 0], b: [-8, 0], h: [15, -12], a: .5, hb: [-3, -18], hd: [2, 3] })]] },
  vypad: { // dřep, poklička před tělo, meč vodorovně u boku dozadu
    s: [[.4, K({ x: -5, hy: -9, lean: -2, f: [10, 0], b: [-10, 0], h: [-8, -15], a: 0, hb: [14, -19], hd: [2, 1], jaw: 0 }), 'snap'], [1, K({ x: -9, hy: -8, lean: -3, f: [11, 0], b: [-13, 0], h: [-13, -14], a: 0, hb: [13, -18], hd: [3, 1], jaw: 3 })]],
    a: [[.35, K({ x: 7, hy: -9, lean: 11, f: [18, 0], b: [-15, 0], h: [23, -18], a: 0, hb: [-8, -20], hd: [3, 2], jaw: 3 }), 'lin'], [1, K({ x: 8, hy: -9, lean: 12, f: [18, 0], b: [-16, 0], h: [24, -18], a: 0, hb: [-9, -20], hd: [3, 2], jaw: 3 })]], r: [[.4, K({ x: 7, hy: -9, lean: 9, f: [16, 0], b: [-12, 0], h: [18, -13], a: .5, hb: [-4, -16], hd: [2, 3] })]] },
};
function bonesPose(v) {
  const s = wave(v.t, 4) > .2 ? 1 : 0, I = K({ hy: -15 + s, h: [10, -17 + s], hb: [9, -22 + s], hd: [0, wave(v.t, 2.2) > .85 ? 1 : 0] }), c = (v.stride || 0) / 28;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run', g = r ? 10 : 6; return K({ hy: -15 + Math.abs(Math.sin(c * TAU)) * 2, lean: r ? 6 : 2, f: foot(c, g, 5, .5), b: foot(c + .5, g, 5, .5), h: r ? [-5, -16] : [10, -17], a: r ? 2.6 : -.8, hb: [11, -21], jaw: Math.abs(Math.sin(c * TAU * 2)) * 2 }); }
    case 'jump': case 'fall': return K({ hy: -17, f: [6, -4], b: [-6, -6], h: [8, -34], a: -1.4, hb: [-9, -30], jaw: 3 });
    case 'hurt': return K({ x: -4, lean: -7, h: [8, -26], a: -1.6, hb: [6, -28], hd: [-3, -1], jaw: 3 });
    case 'stagger': { const w = wave(v.t, 6); return K({ x: w * 2, hy: -10, lean: 4 + w * 2, h: [9, -6], a: 1.1, hb: [-5, -8], hd: [w * 3, 3], jaw: 3 }); }
  }
  return KT[v.anim] ? track(I, KT[v.anim], v) : I;
}
const SKULL = ['..BBBBB..', '.BBbBBBB.', '.BBBBBBBb', '.bBkkBkkb', '.bBkfBkfb', '..bBBnBb.', '..bBBBBb.'];
const lid = (p, x, y, a = 0) => { p.disc(x, y, 6.6, B1); p.disc(x + .6, y - .6, 5, B2); p.disc(x + 1, y - 1, 2.2, B3); p.rect(x - 1 + Math.cos(a), y - 1, 3, 2, W4); p.px(x + 4, y - 3, B4); };
function sword(p, x, y, a, L = 21) { if (y + Math.sin(a) * L > KY - 1) a = Math.asin(Math.max(-1, (KY - 1 - y) / L)); const c = Math.cos(a), s = Math.sin(a); p.line(x - c * 4, y - s * 4, x + c * 2, y + s * 2, W3, 2); p.line(x - s * 4 + c * 2, y + c * 4 + s * 2, x + s * 4 + c * 2, y - c * 4 + s * 2, W4); p.line(x + c * 3, y + s * 3, x + c * L, y + s * L, B2, 3); p.line(x + c * 3 + s, y + s * 3 - c, x + c * (L - 1) + s, y + s * (L - 1) - c, B4); for (const u of [6, 10, 11, 16]) p.px(x + c * u, y + s * u, u === 10 ? F1 : W4); p.px(x + c * 13 - s, y + s * 13 + c, P2); }
function drawBones(v) {
  const p = kb; p.clear(); if (v.anim === 'pile' || v.anim === 'dead') return heap(p, v);
  const q = flinch(bonesPose(v), K({ x: -5, lean: -8, h: [7, -27], a: -1.7, hb: [5, -29], f: [7, -2], hd: [-4, -1], jaw: 3 }), v), x = KX + q.x, hy = KY + q.hy, sx = x + q.lean, sy = hy - 13, H = [x + q.h[0], KY + q.h[1]], Hb = [x + q.hb[0], KY + q.hb[1]];
  const bone = (x0, y0, x1, y1, L, d, dark) => { const k = ik(x0, y0, x1, y1, L, L, d), c = dark ? B2 : B4; p.line(x0, y0, ...k, c, 2); p.line(...k, x1, y1, c, 2); p.disc(...k, 1.7, dark ? B2 : B5); };
  const leg = (f, dark) => { const X = KX + f[0], Y = KY + f[1] - 2; bone(x + (dark ? -2 : 2), hy, X, Y, 8, 1, dark); p.rect(X - 1, Y + 1, 7, 1, dark ? B2 : B4); };
  leg(q.b, true); if (q.hb[0] < 4) { bone(sx - 3, sy + 2, ...Hb, 8.5, -1, true); lid(p, ...Hb); } leg(q.f, false);
  p.line(x, hy, sx, sy, B3, 2); p.rect(x - 4, hy - 2, 9, 3, B3); p.px(x, hy - 1, P1); // páteř a pánev
  for (let i = 0; i < 4; i++) { const u = i / 4, X = mix(sx, x, u), Y = sy + 2 + i * 2.6, w = 6 - i * .8; p.line(X - w, Y, X + w, Y - 1, i ? B4 : B5); p.px(X + w, Y, B4); p.px(X - w, Y + 1, B2); }
  p.poly([[sx - 6, sy + 1], [sx - 1, sy], [sx - 3, sy + 9], [sx - 8, sy + 8 + wave(v.t, 6)]], P4); p.line(sx - 6, sy + 1, sx + 5, sy + 7, W3); // zbytek pláště a popruh
  const hx = sx + 1 + q.hd[0], hh = sy - 6 + q.hd[1]; p.line(sx, sy, hx - 1, hh + 3, B3, 2);
  p.stamp(SKULL, R(hx) - 4, R(hh) - 5, { B: B5, b: B3, k: P1, f: pained(v) ? P1 : F3, n: P2 }); p.rect(R(hx) - 2, R(hh) + 2 + R(q.jaw), 5, 2, B4); for (let i = 0; i < 3; i++) p.px(R(hx) - 1 + i * 2, R(hh) + 1 + R(q.jaw), B5);
  sword(p, ...H, q.a); bone(sx + 3, sy + 2, ...H, 8.5, -1, false); p.disc(...H, 1.8, B5);
  if (q.hb[0] >= 4) { bone(sx + 1, sy + 3, ...Hb, 8.5, -1, false); lid(p, Hb[0] + 2, Hb[1]); }
  p.outline(P1);
  const tip = u => { const z = bonesPose(u); return [KX + z.x + z.h[0] + Math.cos(z.a) * 20, KY + z.h[1] + Math.sin(z.a) * 20]; };
  if (KT[v.anim]) { trail(p, tip, v, v.anim === 'vypad' ? 2.8 : 4); glint(p, ...tip(v), v); }
  return { buf: p, ox: KX, oy: KY };
}
/** Hromádka: kosti spadnou, a když má Kostlivec vstát, začnou se třást a skládat. */
function heap(p, v) {
  const fall = Math.min(1, v.t / .28), rise = v.anim === 'pile' ? Math.max(0, Math.min(1, (v.t - 1.7) / .9)) : 0, e = fall * fall * (1 - rise * rise), j = rise > 0 ? wave(v.t, 46) * (1 + rise) : 0;
  const drop = (x, y, i) => [KX + x + j * (i & 1 ? 1 : -1) * .7, mix(KY - y - 8 + i % 3 * 4, KY - y * .16 - 2, e)];
  [[-9, 30, 7, .4], [7, 26, 8, -.3], [-4, 20, 9, .15], [10, 14, 7, .7], [-12, 10, 8, -.5], [2, 8, 10, 0], [-6, 4, 8, .3]].forEach(([x, y, l, a], i) => { const [X, Y] = drop(x * (1 + e * .5), y, i), t = mix(1.4, a, e), c = Math.cos(t) * l / 2, s = Math.sin(t) * l / 2; p.line(X - c, Y - s, X + c, Y + s, i & 1 ? B4 : B3, 2); p.disc(X - c, Y - s, 1.5, B5); p.disc(X + c, Y + s, 1.5, B4); });
  lid(p, ...(q => [q[0], Math.min(q[1], KY - 5)])(drop(14, 20, 2))); const [wx, wy] = drop(-10, 26, 4); sword(p, wx - 6, Math.min(wy, KY - 3), mix(-1.2, .06, e), 20);
  const [hx, hy] = drop(1, 42, 3); p.stamp(SKULL, R(hx) - 4, R(Math.min(hy, KY - 8)) - 5, { B: B5, b: B3, k: P1, f: rise > 0 ? F3 : P1, n: P2 }); p.outline(P1);
  return { buf: p, ox: KX, oy: KY };
}
export const NIGHTFOLK = { saman: drawShaman, mura: drawMoth, kostlivec: drawBones };
