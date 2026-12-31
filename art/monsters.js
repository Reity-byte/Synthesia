// Nestvůry z venku: goblini, Světlonoš, sliz, rudožrout a hejkal. Stejná pravidla čitelnosti jako foes.js.
// Volá je drawFoe(kdo, stav) z foes.js. Kyselá zelená (X) je jen tam, kde je opravdu magie: lucerna a jádro slizu.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, blend, mix, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
import { NIGHTFOLK } from './nightfolk.js';
import { DEEPFOLK } from './deepfolk.js';
import { WARDENS } from './wardens.js';
import { CULT } from './cult.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S3, B1, B2, B3, B4, B5, A1, A2, A3, A4, F2, F3, F4, D1, X1, X2 } = C;
const wave = (t, f) => Math.sin(t * f), pained = v => v.anim === 'hurt' || v.flinch > .3, R = Math.round;
/** Končetina s kloubem. */
function bend(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r, r - .4, c1); p.limb(...k, x1, y1, r - .4, r - .8, c2); return k; }
/** Tečky prachu, které odlétají za nohama. */
const dirt = (p, x, y, v, n = 6) => { if (v.fx !== false) for (let i = 0; i < n; i++) { const u = (v.t * 2.8 + i / n) % 1; p.rect(x - u * 20, y - 1 - Math.sin(u * 3) * (3 + i), 2, 2, i & 1 ? W5 : W4); } };

// ============ Goblini: malí, nahrbení, uši do stran. Každý nosí něco, co lidem ukradl a nepochopil ============
const gb = new Pix(150, 100), GX = 74, GY = 78;
// h = ruka se zbraní, hb = druhá, a = kam zbraň míří, roll = 1: schovaný v hrnci
const G = o => ({ x: 0, hy: -9, lean: 3, f: [4, 0], b: [-4, 0], h: [9, -8], hb: [4, -7], a: -.6, hd: [0, 0], ear: 0, roll: 0, ...o });
const GT = {
  sekacek: { // vyskočí a sekáček drží oběma rukama vysoko nad hrncem
    s: [[.25, G({ hy: -5, lean: 6, h: [6, -5], hb: [4, -5], a: .6, ear: 3 })], [.55, G({ x: -4, hy: -15, lean: -4, f: [4, -7], b: [-5, -5], h: [-5, -33], hb: [-2, -31], a: -2.5, hd: [-1, 0], ear: -5 }), 'snap'], [1, G({ x: -6, hy: -17, lean: -6, f: [5, -9], b: [-6, -7], h: [-8, -35], hb: [-5, -33], a: -2.8, hd: [-1, 0], ear: -6 })]],
    a: [[.5, G({ x: 6, hy: -7, lean: 9, f: [11, 0], b: [-7, 0], h: [17, -7], hb: [14, -7], a: .7, hd: [2, 2], ear: 5 }), 'lin'], [1, G({ x: 7, hy: -6, lean: 9, f: [11, 0], b: [-7, 0], h: [17, -8], hb: [14, -8], a: .4, hd: [2, 3], ear: 4 })]],
    r: [[.55, G({ x: 6, hy: -6, lean: 8, f: [10, 0], b: [-6, 0], h: [16, -7], hb: [13, -7], a: .4, hd: [2, 3] })]] },
  kotoul: { // stáhne si hrnec přes uši, zaleze do něj a roztočí se
    s: [[.2, G({ hy: -10, lean: 0, h: [4, -24], hb: [-3, -24], a: -2.4, ear: -6 })], [.42, G({ hy: -5, lean: 1, h: [4, -14], hb: [-3, -14], f: [3, 0], b: [-3, 0], hd: [0, 5], ear: -9, roll: .55 }), 'snap'], [1, G({ x: -6, hy: -4, lean: 0, f: [2, 0], b: [-2, 0], hd: [0, 6], roll: 1 })]],
    a: [[1, G({ hy: -4, roll: 1 })]], r: [[.15, G({ hy: -4, roll: 1 })], [.3, G({ hy: -7, lean: -5, f: [7, 0], b: [-5, 0], h: [10, -16], hb: [-9, -15], hd: [-1, 1], ear: 5 }), 'snap'], [.8, G({ hy: -7, lean: -3, f: [7, 0], b: [-5, 0], h: [9, -14], hb: [-8, -13], ear: 3 })]] },
  kamen: { // prak točí nad hlavou jako vrtuli
    s: [[.2, G({ lean: 0, h: [2, -20], hb: [9, -10] })], [1, G({ x: -4, hy: -9, lean: -5, f: [8, 0], b: [-8, 0], h: [-4, -32], hb: [13, -15], hd: [1, 0], ear: -3 })]],
    a: [[1, G({ x: 4, hy: -8, lean: 7, f: [10, 0], b: [-7, 0], h: [18, -14], hb: [-5, -8], hd: [2, 1], ear: 5 }), 'lin']], r: [[.4, G({ x: 3, hy: -8, lean: 6, f: [9, 0], b: [-6, 0], h: [14, -7], hb: [-4, -8], hd: [2, 1] })]] },
  hlavicka: { // zakloní se až k zemi, pak čelem dopředu
    s: [[.45, G({ x: -5, hy: -8, lean: -9, f: [9, 0], b: [-8, 0], h: [-12, -7], hb: [-14, -10], hd: [-4, 2], ear: -6 }), 'snap'], [1, G({ x: -7, hy: -8, lean: -11, f: [9, 0], b: [-10, 0], h: [-15, -6], hb: [-16, -9], hd: [-5, 3], ear: -7 })]],
    a: [[.5, G({ x: 6, hy: -8, lean: 12, f: [8, 0], b: [-11, 0], h: [-6, -9], hb: [-7, -11], hd: [6, 4], ear: 8 }), 'lin'], [1, G({ x: 7, hy: -8, lean: 12, f: [8, 0], b: [-11, 0], h: [-6, -9], hb: [-7, -11], hd: [6, 4], ear: 8 })]], r: [[.4, G({ x: 5, hy: -8, lean: 8, f: [8, 0], b: [-9, 0], hd: [3, 3] })]] },
};
function goblinPose(v) {
  const s = wave(v.t, 5) > 0 ? 1 : 0, sling = v.kind === 'prakac', I = G({ hy: -9 + s, h: sling ? [8, -6 + s] : [10, -9 + s], hb: sling ? [6, -10 + s] : [5, -7], ear: wave(v.t, 2.3) > .8 ? -3 : 0, hd: [wave(v.t, 1.7) > .6 ? 1 : 0, 0] }), c = (v.stride || 0) / 24;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run'; return G({ hy: -9 + Math.abs(Math.sin(c * TAU)) * 2, lean: r ? 7 : 4, f: foot(c, r ? 8 : 5, 5, .5), b: foot(c + .5, r ? 8 : 5, 5, .5), h: r ? [-7, -14] : [9, -9], hb: r ? [-9, -10] : [4 - Math.sin(c * TAU) * 3, -7], a: r ? -2.6 : -.6, hd: [1, 1], ear: r ? 7 : 2 }); }
    case 'jump': return G({ hy: -13, f: [4, -6], b: [-5, -2], h: [9, -20], hb: [-6, -18], a: -1, ear: 7 });
    case 'fall': return G({ hy: -13, f: [5, -4], b: [-5, -6], h: [10, -22], hb: [-8, -22], a: -1.4, ear: -8 });
    case 'hurt': return G({ x: -3, lean: -6, h: [8, -16], hb: [6, -18], a: -2, hd: [-2, 0], ear: 7 });
    case 'stagger': { const w = wave(v.t, 6); return G({ x: w * 2, hy: -7, lean: 2 + w * 2, h: [7, -4], hb: [-5, -4], a: 1.3, hd: [w * 2, 3], ear: 5 }); }
    case 'dead': return G({ lean: -5, h: [8, -14], hb: [-7, -13], a: -2, ear: 6 });
  }
  return GT[v.anim] ? track(I, GT[v.anim], v) : I;
}
const GHEAD = ['.gGGGg..', 'gGGGGGg.', 'gkkGkkGg', 'gkykykGG', 'ggGGGnnN', '.gmmmgn.', '..gGg...'];
function ears(p, x, y, e, c, hi) { for (const [d, o] of [[-1, 0], [1, 2]]) { p.poly([[x + d * 3, y - 2], [x + d * (13 - Math.abs(e) * .2), y - 4 + e * .7], [x + d * 3, y + 3]], o ? c : hi); p.line(x + d * 4, y, x + d * 8, y - 1 + e * .5, D1); } }
function pot(p, x, y, tilt = 0) { // hrnec dnem vzhůru, ucho trčí dozadu
  p.poly([[x - 7, y + 1 + tilt], [x - 6, y - 7 + tilt * .5], [x + 6, y - 8], [x + 7, y]], B1); p.poly([[x - 1, y - 7], [x + 5, y - 8], [x + 6, y], [x + 1, y]], B2); p.line(x + 3, y - 6, x + 4, y - 2, B3); p.line(x - 8, y + 1 + tilt, x + 8, y, B2, 2); p.line(x + 1, y, x + 8, y, B4);
  p.line(x - 7, y - 5, x - 10, y - 4, B2); p.line(x - 10, y - 4, x - 9, y - 1, B2); p.px(x - 3, y - 5, W3); p.px(x - 4, y - 4, W2); p.px(x + 1, y - 3, P2);
}
function drawGoblin(v) {
  const p = gb, sling = v.kind === 'prakac', q = flinch(goblinPose(v), G({ x: -4, lean: -8, h: [6, -20], hb: [4, -21], a: -2, f: [6, -2], hd: [-3, 0], ear: 8 }), v); p.clear();
  if (q.roll > .8) return potBall(p, q, v);
  const x = GX + q.x, hy = GY + q.hy, sx = x + q.lean, sy = hy - 8, H = [x + q.h[0], GY + q.h[1]], Hb = [x + q.hb[0], GY + q.hb[1]];
  const skin = sling ? [V2, V3, V4] : [V3, V4, V5];
  const leg = (f, c, shoe) => { const X = GX + f[0], Y = GY + f[1] - 1; bend(p, x, hy, X, Y - 1, 5, 1, 2.2, c); if (shoe) { p.rect(X - 3, Y - 2, 8, 3, W2); p.rect(X - 3, Y - 2, 5, 1, W4); } else { p.rect(X - 2, Y, 6, 1, c); p.px(X + 3, Y - 1, c); } };   // jedna bota, na druhou nezbylo
  leg(q.b, skin[0], false); bend(p, sx - 2, sy + 2, ...Hb, 7, -1, 1.8, skin[0], skin[1]); p.disc(...Hb, 1.8, skin[1]);
  if (sling) { p.disc(sx - 7, sy + 5, 5, W2); p.disc(sx - 8, sy + 4, 3, W3); p.disc(sx - 5, sy, 2, B2); p.disc(sx - 9, sy, 1.8, B1); }   // pytel kamenů
  leg(q.f, skin[1], true);
  // cizí vesta, velká a zapnutá nakřivo
  p.poly([[sx - 5, sy], [sx + 4, sy - 1], [x + 5, hy + 2], [x - 5, hy + 3]], skin[1]);
  const [c0, c1, c2] = sling ? [P3, P4, P5] : [W2, W3, W4];
  p.poly([[sx - 6, sy], [sx, sy - 1], [x + 1, hy + 4], [x - 7, hy + 6 + (wave(v.t, 6) > 0 ? 1 : 0)]], c1); p.poly([[sx - 6, sy], [sx - 3, sy], [x - 4, hy + 5], [x - 7, hy + 5]], c0); p.poly([[sx + 2, sy - 1], [sx + 5, sy], [x + 6, hy + 3], [x + 3, hy + 4]], c2); p.px(x + 1, hy - 3, W5); p.px(x + 1, hy, W5);
  const hx = sx + 1 + q.hd[0], hh = sy - 5 + q.hd[1];
  if (sling) ears(p, hx, hh, q.ear, skin[1], skin[0]);
  p.stamp(GHEAD, R(hx) - 4, R(hh) - 4, { g: skin[0], G: skin[1], n: skin[2], N: skin[2], k: P1, y: F3, m: P2 });
  if (pained(v)) { p.rect(R(hx) - 3, R(hh) - 1, 6, 1, P1); p.rect(R(hx) - 1, R(hh) + 1, 3, 2, P1); }
  else if (v.phase === 'startup') { p.rect(R(hx) - 2, R(hh) + 1, 4, 1, B5); }                                   // cení zuby
  if (sling) { // dámský čepec s mašlí
    p.poly([[hx - 6, hh - 1], [hx - 7, hh - 6], [hx - 1, hh - 10], [hx + 4, hh - 7], [hx + 4, hh - 3], [hx - 2, hh - 4]], B4); p.line(hx - 6, hh - 5, hx - 3, hh - 8, B3); for (let i = 0; i < 4; i++) p.px(hx - 1 + i * 2, hh - 3 - (i & 1), B5); p.line(hx - 5, hh, hx - 2, hh + 4, D1); p.rect(hx - 3, hh + 4, 3, 2, D1);
  } else { pot(p, hx, hh - 4 + q.roll * 6, q.ear * .2); ears(p, hx - 1, hh, q.ear, skin[2], skin[1]); }
  if (sling) sling_(p, H, q, v); else { const co = Math.cos(q.a), si = Math.sin(q.a), tip = [H[0] + co * 13, Math.min(GY - 4, H[1] + si * 13)]; p.line(...H, H[0] + co * 4, H[1] + si * 4, W3, 2); p.poly([[H[0] + co * 4 + si * 2, H[1] + si * 4 - co * 2], [tip[0] + si * 2, tip[1] - co * 2], [tip[0] - si * 5, tip[1] + co * 5], [H[0] + co * 5 - si * 5, H[1] + si * 5 + co * 5]], B3); p.line(H[0] + co * 5 - si * 5, H[1] + si * 5 + co * 5, tip[0] - si * 5, tip[1] + co * 5, B5); }
  bend(p, sx + 1, sy + 2, ...H, 8, -1, 2, skin[1], skin[2]); p.disc(...H, 2, skin[2]);
  p.outline(P1);
  const tipOf = u => { const z = goblinPose(u); return u.anim === 'hlavicka' ? [GX + z.x + z.lean + z.hd[0] + 7, GY + z.hy - 13 + z.hd[1]] : [GX + z.x + z.h[0] + Math.cos(z.a) * 11, GY + z.h[1] + Math.sin(z.a) * 11]; };
  if (v.anim === 'sekacek' || v.anim === 'hlavicka') { trail(p, tipOf, v, 3.6); glint(p, ...tipOf(v), v); }
  return { buf: p, ox: GX, oy: GY };
}
/** Prak: v nápřahu se točí nad hlavou, jinak visí. */
function sling_(p, H, q, v) {
  if (v.anim === 'kamen' && v.phase === 'startup' && v.progress > .2) {
    const a = v.progress ** 1.5 * TAU * 5, at = b => [H[0] + Math.cos(b) * 17, H[1] - 4 + Math.sin(b) * 6];
    for (let i = 1; i < 9; i++) p.px(...at(a - i * .2).map(R), i < 5 ? B4 : B2); const e = at(a); p.line(...H, ...e, W4); p.disc(...e, 2.8, B2); p.px(e[0] - 1, e[1] - 1, B4); glint(p, ...e, v);
  } else if (v.phase === 'active') p.line(...H, H[0] + 13, H[1] + 3, W4); else { const s = wave(v.t, 3) * 2; p.line(...H, H[0] + s, H[1] + 6, W4); p.line(...H, H[0] + s + 2, H[1] + 6, W3); }
}
/** Goblin zalezlý v hrnci: koule s ušima, která se kutálí. */
function potBall(p, q, v) {
  const spin = v.phase === 'active' ? v.t * 19 : v.phase === 'startup' ? v.progress ** 2 * 14 : 0, x = GX + q.x, y = GY - 9, at = (a, r) => [x + Math.cos(spin + a) * r, y + Math.sin(spin + a) * r];
  if (v.phase === 'active') for (let i = 0; i < 5; i++) p.line(x - 13 - i % 2 * 5, y - 7 + i * 4, x - 24 - (v.t * 170 + i * 31) % 16, y - 7 + i * 4, i & 1 ? B4 : B5);
  p.limb(...at(1.7, 8), ...at(1.9, 15), 2, 1, V4); p.limb(...at(1.2, 8), ...at(1, 15), 2, 1, V3);
  p.disc(x, y, 9, B1); p.disc(...at(-1.5, 2.5), 6, B2); p.disc(...at(-1.5, 5), 2.6, B3); p.line(...at(.25, 9), ...at(2.9, 9), B4, 2); p.disc(...at(1.57, 6), 3.4, P1); for (const o of [-.3, .3]) p.px(...at(1.57 + o, 6).map(R), F3); p.disc(...at(-.2, 11), 1.6, B2);
  p.outline(P1); if (v.phase === 'startup') { dirt(p, x - 8, GY, v); glint(p, x + 8, y - 4, v); }
  return { buf: p, ox: GX, oy: GY };
}

// ============ Světlonoš: talíř místo tváře, plášť ze záclon, před sebou na prutu lucernu s chycenou bludičkou ============
const sb = new Pix(200, 130), SX = 90, SY = 104;
// g = ruce na prutu, pa = kam prut míří, len = délka, sw = výkyv lucerny, open = lucerna otevřená
const L = o => ({ x: 0, hy: -13, lean: 3, f: [5, 0], b: [-5, 0], g: [9, -20], pa: -1, len: 27, sw: 0, hd: [0, 0], open: 0, hem: 0, ...o });
const LT = {
  bludicky: { // prut vztyčí kolmo, dvířka se otevřou, a mrskne jím jako udicí
    s: [[.25, L({ lean: 1, g: [6, -26], pa: -1.5 })], [.6, L({ x: -5, lean: -5, f: [9, 0], b: [-10, 0], g: [-3, -32], pa: -2.2, open: 1, hd: [0, -1], hem: 4 }), 'snap'], [1, L({ x: -7, lean: -7, f: [10, 0], b: [-12, 0], g: [-6, -33], pa: -2.35, open: 1, hd: [0, -1], hem: 5 })]],
    a: [[1, L({ x: 4, lean: 8, f: [11, 0], b: [-8, 0], g: [16, -24], pa: -.35, open: 1, hd: [2, 1], hem: -5, sw: .8 }), 'lin']], r: [[.35, L({ x: 4, lean: 6, f: [10, 0], b: [-7, 0], g: [14, -22], pa: -.4, open: 1, hd: [1, 1] })]] },
  kruh: { // klekne, lucernu postaví na zem a druhou rukou do ní sáhne
    s: [[.3, L({ hy: -10, lean: 6, g: [12, -18], pa: -.3 })], [.55, L({ x: -2, hy: -6, lean: 9, f: [12, 0], b: [-9, 0], g: [10, -16], pa: .25, len: 20, open: 1, hd: [3, 3] }), 'snap'], [1, L({ x: -2, hy: -5, lean: 10, f: [12, 0], b: [-10, 0], g: [10, -15], pa: .3, len: 20, open: 1, hd: [3, 4] })]],
    a: [[1, L({ x: 0, hy: -15, lean: -6, f: [7, 0], b: [-7, 0], g: [7, -44], pa: -1.45, open: 1, hd: [-1, -2], hem: 6 }), 'snap']], r: [[.6, L({ x: 0, hy: -15, lean: -5, f: [7, 0], b: [-7, 0], g: [7, -43], pa: -1.45, open: 1, hd: [-1, -2], hem: 4 })]] },
  lucerna: { // prut přes rameno dozadu a lucernou zboku jako palcátem
    s: [[.45, L({ x: -5, lean: -6, f: [9, 0], b: [-9, 0], g: [-9, -26], pa: -3.3, len: 25, hd: [1, 1], hem: 4 }), 'snap'], [1, L({ x: -7, lean: -8, f: [10, 0], b: [-11, 0], g: [-12, -24], pa: -3.5, len: 25, hd: [1, 1], hem: 5 })]],
    a: [[.4, L({ x: 2, lean: 3, f: [12, 0], b: [-8, 0], g: [6, -32], pa: -1.6, len: 27, hd: [1, 0] }), 'lin'], [.8, L({ x: 7, lean: 10, f: [15, 0], b: [-8, 0], g: [18, -22], pa: .05, len: 27, hd: [2, 1], hem: -6, sw: 1.2 }), 'lin'], [1, L({ x: 7, lean: 10, f: [15, 0], b: [-8, 0], g: [17, -18], pa: .35, len: 25, hd: [2, 2], hem: -5, sw: 1 })]], r: [[.4, L({ x: 6, lean: 8, f: [14, 0], b: [-7, 0], g: [15, -17], pa: .3, len: 25, hd: [2, 2] })]] },
};
function lampPose(v) {
  const s = wave(v.t, 2), I = L({ hy: -13 + (s > 0 ? 1 : 0), sw: s * .25, hem: s }), c = (v.stride || 0) / 28;
  switch (v.anim) {
    case 'walk': case 'run': return L({ hy: -13 + Math.abs(Math.sin(c * TAU)) * 1.5, lean: 5, f: foot(c, 6, 3, .56), b: foot(c + .5, 6, 3, .56), g: [10, -21], pa: -.8, sw: Math.sin(c * TAU) * .5, hem: -4 });
    case 'jump': case 'fall': return L({ hy: -16, f: [4, -5], b: [-5, -3], g: [8, -28], pa: -1.3, sw: -.8, hem: v.anim === 'fall' ? 6 : -2 });
    case 'hurt': return L({ x: -3, lean: -6, g: [6, -24], pa: -1.7, sw: 1, hd: [-2, 0], hem: 4 });
    case 'stagger': { const w = wave(v.t, 5); return L({ x: w * 2, hy: -9, lean: 6 + w * 2, g: [11, -13], pa: -.1, len: 22, sw: w * .4, hd: [2, 4] }); }
    case 'dead': return L({ lean: -4, g: [7, -20], pa: -1.2, hd: [-1, 0] });
  }
  const T = LT[v.anim.replace(/\d$/, '')]; return T ? track(v.anim.endsWith('2') ? T.a[0][1] : I, T, v) : I;
}
/** Lucerna s bludičkou. open: světlo z ní leze ven. */
export function drawLantern(put, x, y, t, open = 0, full = true) {
  x = R(x); y = R(y); const box = (a, b, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + a + i, y + b + j, c); };
  box(-5, 0, 11, 13, P1); box(-4, 2, 9, 9, full ? X1 : P2); box(-4, 1, 9, 1, W4); box(-4, 11, 9, 1, W3); box(-1, -2, 3, 2, W4); box(-5, 2, 1, 9, W3); box(5, 2, 1, 9, W2);
  if (full) { const a = t * 5, X = R(Math.cos(a) * 2), Y = R(6 + Math.sin(a * 1.3) * 2); box(X - 1, Y - 1, 4, 4, X2); box(X, Y, 2, 2, B5); }
  if (!open) box(0, 2, 1, 9, W2); else if (full) for (let i = 0; i < 7; i++) { const u = (t * 1.4 + i / 7) % 1, a = i * 2.4 + t; put(x + Math.cos(a) * (4 + u * 13), y + 6 - u * 15 + Math.sin(a) * 4, u < .5 ? X2 : X1); }
}
function drawLamp(v) {
  const p = sb, q = flinch(lampPose(v), L({ x: -5, lean: -9, g: [5, -26], pa: -1.9, sw: 1.2, f: [7, -2], hd: [-2, 0], hem: 7 }), v), an = v.anim.replace(/\d$/, ''); p.clear();
  const x = SX + q.x, hy = SY + q.hy, sx = x + q.lean, sy = hy - 12, Gp = [x + q.g[0], SY + q.g[1]], tipOf = z => [SX + z.x + z.g[0] + Math.cos(z.pa) * z.len, SY + z.g[1] + Math.sin(z.pa) * z.len], tip = tipOf(q), hang = z => { const e = tipOf(z); return [e[0] - Math.sin(z.sw) * 5, Math.min(SY - 13, e[1] + 3)]; }, lamp = hang(q);
  for (const [f, c] of [[q.b, P2], [q.f, P3]]) { const X = SX + f[0], Y = SY + f[1] - 1; bend(p, x, hy, X, Y - 1, 7, 1, 2, c); p.poly([[X - 2, Y - 1], [X + 6, Y], [X + 5, Y + 1], [X - 2, Y + 1]], c === P2 ? V2 : V3); }
  bend(p, sx - 3, sy + 4, Gp[0] - Math.cos(q.pa) * 6, Gp[1] - Math.sin(q.pa) * 6, 9, -1, 2, V2, V3);
  // plášť ze záclon: dlouhé pruhy s roztřepeným lemem
  const hem = SY - 5, w = 9; p.poly([[sx - 6, sy], [sx + 5, sy - 1], [x + w - 1 + q.hem * .4, hem], [x - w - 2 + q.hem, hem + 1]], P4);
  for (let i = 0; i < 6; i++) { const k = i / 5, X0 = mix(sx - 5, sx + 4, k), X1_ = mix(x - w - 1 + q.hem, x + w - 2 + q.hem * .4, k), fl = Math.sin(v.t * 5 + i * 1.4); p.poly([[X0 - 1, sy + 1], [X0 + 1, sy + 1], [X1_ + 2, hem + (i % 2 ? 3 : 1) + fl], [X1_ - 1, hem + (i % 2 ? 4 : 0) + fl]], i % 3 === 0 ? P5 : i % 3 === 1 ? P3 : P4); }
  for (let i = 0; i < 5; i++) p.px(mix(x - 7, x + 6, i / 4), hem - 6 - (i & 1) * 4, D1);
  p.disc(sx, sy, 4.6, P3); p.disc(sx - 3, sy + 1, 4, P2); p.line(sx - 6, sy - 2, sx + 1, sy - 4, P5);
  // talíř místo tváře, na něm někdo nakreslil úsměv
  const hx = sx + 2 + q.hd[0], hh = sy - 7 + q.hd[1]; p.disc(hx - 4, hh, 6, P3); for (const [a, b] of [[-9, -7], [-6, -10]]) p.limb(hx - 4, hh - 3, hx + a, hh + b, 1.4, .8, V3);
  p.disc(hx, hh, 6.4, B2); p.disc(hx + .5, hh - .3, 5.4, B4); p.disc(hx + 1, hh - 1, 3.6, B5); const E = [R(hx), R(hh)]; p.rect(E[0] - 2, E[1] - 2, 2, 3, P1); p.rect(E[0] + 3, E[1] - 2, 2, 3, P1); if (v.phase || an === 'stagger') { p.px(E[0] - 2, E[1] - 1, X2); p.px(E[0] + 3, E[1] - 1, X2); }
  p.px(E[0] - 3, E[1] + 1, A2); p.line(E[0] - 2, E[1] + 2, E[0] + 4, E[1] + 2, A2); p.px(E[0] + 5, E[1] + 1, A2); if (pained(v) || an === 'stagger' || an === 'dead') { p.line(E[0] + 1, E[1] - 6, E[0] - 1, E[1] - 2, P1); p.line(E[0] - 1, E[1] - 2, E[0] + 2, E[1] + 5, P1); }   // prasklina
  // prut a lucerna
  const back = [Gp[0] - Math.cos(q.pa) * 11, Gp[1] - Math.sin(q.pa) * 11]; p.line(...back, ...tip, W3, 2); p.line(...Gp, ...tip, W4);
  bend(p, sx + 3, sy + 4, ...Gp, 9, -1, 2.2, V3, V4); p.disc(...Gp, 2.2, V4); p.outline(P1);
  p.line(...tip, lamp[0], lamp[1] - 2, W5); drawLantern((X, Y, c) => p.px(X, Y, c), ...lamp, v.t, q.open, an !== 'dead');
  const at = u => { const e = hang(lampPose(u)); return [e[0], e[1] + 6]; };
  if (an === 'lucerna') trail(p, at, v, 6, .6); if (LT[an]) glint(p, ...at(v), v, v.anim.endsWith('2') ? .5 : .74);
  return { buf: p, ox: SX, oy: SY };
}

// ============ Sliz: louže, která si nechává, co snědla. Uvnitř bota, mince, kost a jiskra cizí zelené ============
const lb = new Pix(170, 110), LX = 70, LY = 90;
const SW = o => ({ w: 15, h: 19, x: 0, y: 0, lean: 0, arm: 0, bulge: 0, ...o });
const ST = {
  chapadlo: { // celý se nahrne dozadu a vepředu vyklopí špičku
    s: [[.5, SW({ w: 14, h: 24, x: -7, lean: -9, bulge: .6 }), 'snap'], [1, SW({ w: 12, h: 27, x: -10, lean: -13, bulge: 1 })]], a: [[.45, SW({ w: 15, h: 12, x: 3, lean: 6, arm: 1 }), 'snap'], [1, SW({ w: 15, h: 12, x: 3, lean: 6, arm: 1 })]], r: [[.4, SW({ w: 17, h: 13, x: 2, lean: 3, arm: .3 })]] },
  placnuti: { // rozplácne se do placky, vystřelí nahoru a dopadne jako deka
    s: [[.36, SW({ w: 24, h: 8 }), 'snap'], [.45, SW({ w: 24, h: 7 })], [.58, SW({ w: 9, h: 30 }), 'snap'], [1, SW({ w: 17, h: 17, bulge: 1 })]], a: [[.3, SW({ w: 23, h: 12 })], [1, SW({ w: 24, h: 11 })]], r: [[.12, SW({ w: 29, h: 6 }), 'snap'], [.55, SW({ w: 26, h: 8 })]] },
};
ST.skocek = ST.placnuti;
function slimePose(v) {
  const s = wave(v.t, 3.4), I = SW({ w: 15 + s * .9, h: 19 - s * 1.3 }), c = (v.stride || 0) / 26 % 1;
  switch (v.anim) {
    case 'walk': case 'run': { const u = Math.sin(c * TAU); return SW({ w: 15 - u * 4, h: 19 + u * 6, y: -Math.max(0, u) * (v.anim === 'run' ? 7 : 3), lean: 4 }); }
    case 'jump': return SW({ w: 11, h: 25 }); case 'fall': return SW({ w: 13, h: 22 });
    case 'hurt': return SW({ w: 19, h: 14, lean: -7 });
    case 'stagger': { const w = wave(v.t, 7); return SW({ w: 21 + w, h: 11 - w, lean: w * 4 }); }
    case 'dead': { const k = Math.min(1, v.t / .35); return SW({ w: mix(17, 27, k), h: mix(17, 3, k) }); }
  }
  return ST[v.anim] ? track(I, ST[v.anim], v) : I;
}
const BOOT = ['www..', 'wWw..', 'wWw..', 'wWWww', 'kkkkk'], BONE = ['b...b', 'bBBBb', 'b...b'];
function drawSlime(v) {
  const p = lb, small = v.kind === 'slizek', q = flinch(slimePose(v), SW({ w: 20, h: 13, lean: -8 }), v), S = small ? .52 : 1; p.clear();
  const w = q.w * S, h = q.h * S, x = LX + q.x * S, y = LY + q.y * S, ln = q.lean * S, wob = a => Math.sin(v.t * 6 + a * 3) * (h > 6 ? .9 : .3) * S;
  const row = u => (u < .22 ? 1 - (.22 - u) * .35 : Math.sqrt(Math.max(0, 1 - ((u - .22) / .8) ** 2.3)));   // u = 0 dole, 1 nahoře
  const at = (X, Y) => [x + X * w + ln * Math.max(0, Y) ** 1.3, y - Y * h];
  if (q.arm > .05) { const len = 41 * q.arm * S; p.limb(x + w * .5, y - h * .5, x + w * .7 + len, y - 9 * S, 5.5 * S, 3.5 * S, A2); p.limb(x + w * .5, y - h * .6, x + w * .6 + len * .9, y - 11 * S, 2 * S, 1.2 * S, A3); p.disc(x + w * .7 + len, y - 9 * S, 5 * S, A2); p.disc(x + w * .7 + len + 1, y - 10 * S, 2.4 * S, A4); }
  for (let j = 0; j <= h; j++) {
    const u = j / h, half = row(u) * w + wob(u), cx = x + ln * u ** 1.3;
    for (let i = -Math.round(half); i <= half; i++) { const e = i / half; let c = A2; if (e < -.72 || u < .1) c = A1; else if (e > .3 && u > .55 && e < .8 && u < .88) c = A3; else if (e < -.35 && u < .4) c = (i + j) % 2 ? A1 : A2; p.px(cx + i, y - 1 - j, c); }
  }
  if (h > 5) { // co je uvnitř, plave
    const f = (n, a) => Math.sin(v.t * (1.1 + n * .3) + a), thing = (rows, X, Y, map) => { const [a, b] = at(X, Y); p.stamp(rows, R(a) - 2, R(b) - 2, map); };
    if (!small && h > 9) { thing(BOOT, -.42 + f(0, 1) * .06, .42 + f(1, 0) * .06, { w: W2, W: W3, k: P2 }); thing(BONE, .3 + f(2, 2) * .08, .28 + f(0, 3) * .05, { b: B3, B: B4 }); const m = at(-.02 + f(1, 4) * .1, .78 + f(2, 0) * .04); p.rect(R(m[0]), R(m[1]), 3, 3, W4); p.px(R(m[0]) + 1, R(m[1]), W5); }
    const k = at(.12 + f(3, 0) * .12, .5 + f(2, 1) * .08), r = (small ? 1.8 : 3) + q.bulge * 1.4; p.disc(...k, r, X1); p.disc(k[0], k[1], r * .6, X2);
  }
  const sh = at(.42, .74); if (h > 8) { p.rect(R(sh[0]), R(sh[1]), small ? 2 : 4, 1, A4); p.px(R(sh[0]) + (small ? 1 : 3), R(sh[1]) + 1, A4); }
  p.outline(P1);
  if (v.anim === 'walk' || v.anim === 'run') for (let i = 0; i < 4; i++) p.px(x - w - 3 - i * 4, LY - 1, i & 1 ? A2 : A3);
  if (v.anim === 'chapadlo') glint(p, x + w * .9, y - h * .5, v); if (v.anim === 'placnuti' || v.anim === 'skocek') { glint(p, x, y - 2, v, small ? .8 : .74); if (v.phase === 'active') for (const i of [-1, 0, 1]) p.line(x + i * 9 * S, y - h - 4, x + i * 9 * S, y - h - 14 * S, B5); }
  return { buf: p, ox: LX, oy: LY };
}

// Jantarový sliz: tentýž tvor, který spolkl pryskyřici. Uvnitř se mu pění a jednou bouchne.
const AMBER = new Map([[A1, C.F1], [A2, F2], [A3, F3], [A4, F4], [X1, W2], [X2, P1], [W5, B5]]);
function drawAmber(v) { const d = drawSlime(v), b = d.buf, src = b.d; for (let i = 0; i < src.length; i++) src[i] = AMBER.get(src[i]) ?? src[i]; if (v.anim !== 'dead') for (let i = 0; i < 6; i++) { const u = (v.t * .7 + i / 6) % 1, x = LX - 8 + i * 3.2, y = LY - 3 - u * 13; if (b.get(R(x), R(y)) === F2) { b.px(x, y, F4); b.px(x + 1, y, F3); } } return d; }

// ============ Rudožrout: nízký, široký, na zádech mu roste to, co sežral ============
const ub = new Pix(200, 120), UX = 96, UY = 98;
const U = o => ({ x: 0, y: 0, tilt: 0, head: [0, 0], jaw: 0, l: 0, curl: 0, rear: 0, ...o });
const UT = {
  chramst: { // vzepře se na zadních a rozevře čelisti
    s: [[.5, U({ x: -6, tilt: -.32, head: [-1, -9], jaw: .9, rear: 1 }), 'snap'], [1, U({ x: -8, tilt: -.4, head: [-2, -11], jaw: 1.15, rear: 1 })]], a: [[.45, U({ x: 8, tilt: .1, head: [9, 3], jaw: .05 }), 'lin'], [1, U({ x: 8, tilt: .1, head: [9, 3], jaw: 0 })]], r: [[.4, U({ x: 6, tilt: .06, head: [5, 3], jaw: .25 })]] },
  valeni: { s: [[.3, U({ x: -3, y: 2, head: [-9, 5], curl: .5 }), 'snap'], [.45, U({ x: -5, curl: 1 })], [1, U({ x: -10, curl: 1 })]], a: [[1, U({ curl: 1 })]], r: [[.2, U({ curl: 1 })], [.4, U({ y: 3, head: [-2, 5], jaw: .4 }), 'snap']] },
  krystaly: { // zabere, zvedne celý předek a dupne; krystaly na zádech se rozsvítí
    s: [[.35, U({ y: 3, head: [-3, 5] })], [.65, U({ x: -6, tilt: -.55, head: [-4, -8], rear: 1.5 }), 'snap'], [1, U({ x: -8, tilt: -.65, head: [-5, -10], rear: 1.7 })]], a: [[1, U({ x: 4, y: 2, tilt: .12, head: [2, 6] }), 'snap']], r: [[.6, U({ x: 3, y: 2, tilt: .1, head: [2, 6], jaw: .3 })]] },
};
function orePose(v) {
  const s = wave(v.t, 2.2) > 0 ? 1 : 0, I = U({ y: s, head: [0, s], jaw: wave(v.t, 1.3) > .9 ? .3 : .08 });
  switch (v.anim) {
    case 'walk': case 'run': { const c = (v.stride || 0) / 22; return U({ y: Math.abs(Math.sin(c * TAU)) * 1.5, head: [1 + Math.sin(c * TAU), 1], l: c || .001, jaw: .1 }); }
    case 'jump': case 'fall': return U({ y: -2, tilt: -.1, head: [0, -3] });
    case 'hurt': return U({ x: -3, tilt: -.12, head: [-5, 2], jaw: .6 });
    case 'stagger': { const w = wave(v.t, 6); return U({ y: 5, x: w * 2, tilt: w * .05, head: [3 + w * 2, 8], jaw: .5 }); }
    case 'dead': return U({ y: 6, tilt: 0, head: [2, 9], jaw: .4 });
  }
  return UT[v.anim] ? track(I, UT[v.anim], v) : I;
}
const CRYST = [[-15, -17, 6, -2.2], [-9, -21, 9, -1.95], [-3, -23, 12, -1.7], [3, -23, 10, -1.45], [9, -20, 8, -1.1]];
function drawOre(v) {
  const p = ub, q = flinch(orePose(v), U({ x: -4, tilt: -.14, head: [-6, 3], jaw: .7 }), v), bare = v.form === 2, dead = v.anim === 'dead', hot = v.anim === 'krystaly' && v.phase === 'startup' && v.progress > .4; p.clear();
  const co = Math.cos(q.tilt), si = Math.sin(q.tilt), O = [UX + q.x - 12, UY - 4 - q.rear * 4], T = (x, y) => [O[0] + (x + 12) * co - (y + 4) * si, O[1] + (x + 12) * si + (y + 4) * co + q.y];   // otáčí se kolem zadních nohou
  const gem = (x, y, len, a, base = T) => { const b = base(x, y), an = a + (base === T ? q.tilt : 0), l = bare ? len * .4 : len, t = [b[0] + Math.cos(an) * l, b[1] + Math.sin(an) * l], n = [-Math.sin(an) * 2.6, Math.cos(an) * 2.6]; p.poly([[b[0] - n[0], b[1] - n[1]], t, [b[0] + n[0], b[1] + n[1]]], hot ? A4 : A2); p.poly([b, t, [b[0] + n[0], b[1] + n[1]]], hot ? B5 : A3); if (bare) return; p.px(R(t[0]), R(t[1]), hot ? B5 : A4); };
  if (q.curl > .8) { // koule z plátů a krystalů
    const spin = v.phase === 'active' ? v.t * 15 : v.phase === 'startup' ? v.progress ** 2.4 * 16 : 0, x = UX + q.x, y = UY - 14, at = (a, r) => [x + Math.cos(spin + a) * r, y + Math.sin(spin + a) * r];
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .3; gem(0, 0, 9, spin + a, () => at(a, 11)); }
    p.disc(x, y, 13, V1); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; p.poly([at(a, 3), at(a, 13), at(a + .8, 13)], i & 1 ? V2 : B1); p.line(...at(a, 4), ...at(a, 13), P1); } p.disc(x, y, 4, V2); p.disc(x + 2, y - 5, 3, B2);
    p.outline(P1); if (v.phase === 'startup') { dirt(p, x - 14, UY, v, 9); glint(p, x + 12, y - 6, v); } if (v.phase === 'active') for (let i = 0; i < 6; i++) p.line(x - 20 - i % 2 * 6, y - 11 + i * 4, x - 34 - (v.t * 210 + i * 37) % 22, y - 11 + i * 4, i & 1 ? B4 : B5);
    return { buf: p, ox: UX, oy: UY };
  }
  const leg = (x, i, c, front) => { const a = T(x, -7), up = front && q.rear > .4, s = q.l ? foot(q.l + i * .25, 5, 4, .6) : [0, 0], X = up ? a[0] + 7 : UX + q.x + x + s[0], Y = up ? a[1] + 3 + Math.sin(v.t * 14 + i) * 1.5 : UY + s[1] - 1; p.limb(...a, X, Y - 1, 3.6, 2.8, c); p.rect(R(X) - 3, R(Y) - 1, 8, 2, c); for (const o of [-2, 1, 4]) p.px(R(X) + o, R(Y) + (up ? 1 : 0), B4); };
  leg(-9, 0, V1, false); leg(12, 1, V1, true);
  for (const g of CRYST) gem(...g);
  // hlava: klín se dvěma čelistmi, malé rozzlobené oko
  const hd = T(17, -11), hx = hd[0] + q.head[0], hy = hd[1] + q.head[1], j = q.jaw + q.tilt * .5; p.limb(...T(12, -12), hx, hy, 7, 5.6, V2);
  p.poly([[hx - 3, hy + 1], [hx + 12 * Math.cos(j * .5), hy + 3 + 12 * Math.sin(j * .7)], [hx + 9 * Math.cos(j * .5), hy + 6 + 11 * Math.sin(j * .7)], [hx - 3, hy + 6]], B1); p.poly([[hx - 4, hy - 6], [hx + 5, hy - 5 - j * 4], [hx + 14, hy + 1 - j * 9], [hx + 12, hy + 3 - j * 8], [hx - 2, hy + 2]], V2); p.line(hx - 3, hy - 5, hx + 6, hy - 4 - j * 5, V4);
  for (let i = 0; i < 3; i++) { p.px(hx + 4 + i * 3, hy + 3 - j * (4 + i * 2), B5); p.px(hx + 4 + i * 3, hy + 4 + j * (4 + i * 2), B4); } if (j > .5) p.disc(hx + 4, hy + 1, 2.4, P2);
  const eye = [R(hx + 2), R(hy - 3 - j * 2)]; p.rect(eye[0] - 1, eye[1] - 1, 3, 2, P1); if (!dead) p.px(eye[0], eye[1] - 1, pained(v) ? B5 : F3);
  // krunýř: čtyři pláty přes sebe
  const PL = [[-20, -8, 11], [-12, -12, 13], [-3, -13, 14], [7, -12, 12]]; for (let i = 0; i < 4; i++) { const [x, y, r] = PL[i], c = T(x + 2, y + 2); p.disc(...c, r * .74, P2); p.disc(c[0] + .5, c[1] - .6, r * .7, i & 1 ? V2 : B1); p.disc(c[0] + 1, c[1] - 3, r * .42, i & 1 ? V3 : B2); if (bare) { p.line(c[0] - 4, c[1] - 5, c[0], c[1], P1); p.line(c[0], c[1], c[0] + 3, c[1] - 3, P1); } }
  p.limb(...T(-24, -5), ...T(-31, -2 + wave(v.t, 3)), 3.4, 1.4, V2); p.poly([T(-18, -5), T(14, -5), T(12, -2), T(-16, -2)], W4); p.line(...T(-16, -4), ...T(12, -4), W3);
  leg(-14, 2, V2, false); leg(8, 3, V2, true); p.outline(P1);
  if (v.anim === 'chramst') { glint(p, hx + 10, hy, v); if (v.phase === 'active') for (const s of [-1, 1]) p.line(hx + 6, hy + s * 9, hx + 18, hy + s * 3, B5, 2); } if (v.anim === 'krystaly') glint(p, ...T(0, -32), v);
  return { buf: p, ox: UX, oy: UY };
}

// ============ Hejkal: padlý strom, který vstal. Hlava je dutina, ruce až na zem ============
const hb = new Pix(260, 150), HX = 96, HY = 126;
const H = o => ({ x: 0, dip: 0, lean: 4, f: [8, 0], b: [-9, 0], h: [19, -12], hb: [-13, -11], hd: [0, 0], gape: .25, spread: 0, ...o });
const HT = {
  drapanec: { // celá paže za záda, prsty roztažené proti obloze
    s: [[.2, H({ lean: 7, h: [22, -20], hb: [-8, -12] })], [.5, H({ x: -7, dip: 2, lean: -9, f: [13, 0], b: [-15, 0], h: [-27, -57], hb: [19, -28], hd: [2, 2], spread: 1, gape: .5 }), 'snap'], [1, H({ x: -10, dip: 3, lean: -12, f: [14, 0], b: [-18, 0], h: [-32, -60], hb: [20, -30], hd: [3, 2], spread: 1.2, gape: .5 })]],
    a: [[.45, H({ x: 5, dip: 4, lean: 13, f: [20, 0], b: [-14, 0], h: [39, -40], hb: [-14, -24], spread: 1.1, hd: [3, 2], gape: .8 }), 'lin'], [1, H({ x: 9, dip: 9, lean: 17, f: [22, 0], b: [-14, 0], h: [40, -8], hb: [-18, -22], spread: .9, hd: [3, 4], gape: .8 }), 'lin']], r: [[.4, H({ x: 8, dip: 9, lean: 15, f: [21, 0], b: [-13, 0], h: [36, -4], hb: [-16, -18], spread: .6, hd: [3, 4] })]] },
  hejkani: { // zapře se rukama o zem, zakloní se, nabere dech, a dutina se rozevře
    s: [[.25, H({ dip: 4, lean: 8, h: [22, -6], hb: [-6, -8], gape: 0, hd: [1, 3] })], [.6, H({ x: -7, dip: -3, lean: -14, f: [12, 0], b: [-14, 0], h: [-24, -30], hb: [-31, -24], gape: .1, hd: [-5, 0], spread: .8 }), 'snap'], [1, H({ x: -10, dip: -5, lean: -18, f: [13, 0], b: [-16, 0], h: [-29, -34], hb: [-35, -28], gape: .15, hd: [-7, 1], spread: 1 })]],
    a: [[.25, H({ x: 5, dip: 3, lean: 12, f: [16, 0], b: [-15, 0], h: [14, -3], hb: [-20, -4], gape: 1.5, hd: [6, 2], spread: .5 }), 'snap'], [1, H({ x: 5, dip: 3, lean: 12, f: [16, 0], b: [-15, 0], h: [14, -3], hb: [-20, -4], gape: 1.4, hd: [6, 2], spread: .5 })]], r: [[.6, H({ x: 4, dip: 6, lean: 11, f: [15, 0], b: [-13, 0], h: [15, -2], hb: [-15, -3], gape: .5, hd: [4, 4] })]] },
  koreny: { // obě paže vrazí po lokty do země
    s: [[.4, H({ x: 0, dip: -5, lean: 0, h: [13, -72], hb: [-9, -73], spread: 1.2, hd: [0, -2], gape: .4 }), 'snap'], [1, H({ x: -2, dip: -7, lean: -3, h: [11, -77], hb: [-12, -78], spread: 1.4, hd: [-1, -3], gape: .5 })]],
    a: [[1, H({ x: 4, dip: 13, lean: 13, f: [16, 0], b: [-15, 0], h: [25, 1], hb: [10, 1], hd: [3, 6], gape: .7 }), 'snap']], r: [[.75, H({ x: 4, dip: 13, lean: 12, f: [16, 0], b: [-15, 0], h: [25, 1], hb: [10, 1], hd: [3, 6], gape: .4 })]] },
};
function hejkalPose(v) {
  const s = wave(v.t, 1.5), I = H({ dip: s > 0 ? 1 : 0, h: [19, -12 + s], hb: [-13, -11 - s], hd: [wave(v.t, .7) > .5 ? 1 : 0, 0] }), c = (v.stride || 0) / 46;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run'; return H({ dip: Math.abs(Math.sin(c * TAU)) * 2 + (r ? 5 : 0), lean: r ? 14 : 7, f: foot(c, 12, 6, .55), b: foot(c + .5, 12, 6, .55), h: [20 + Math.cos(c * TAU) * 12, -4 - Math.max(0, Math.sin(c * TAU)) * 8], hb: [2 - Math.cos(c * TAU) * 12, -4 - Math.max(0, -Math.sin(c * TAU)) * 8], hd: [2, r ? 4 : 1] }); }   // opírá se i o ruce
    case 'jump': case 'fall': return H({ dip: -6, f: [8, -8], b: [-8, -4], h: [24, -40], hb: [-20, -38], spread: 1 });
    case 'hurt': return H({ x: -3, lean: -6, h: [18, -24], hb: [6, -30], gape: .8, hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 4.5); return H({ x: w * 2, dip: 15, lean: 10 + w * 2, f: [13, 0], b: [-13, 0], h: [24, 0], hb: [-9, 0], hd: [3, 6], gape: .6 }); }
    case 'dead': { const k = Math.min(1, v.t / .7) ** 2; return H({ dip: 4 + k * 30, lean: 6 + k * 16, f: [12, 0], b: [-15, 0], h: [28 + k * 8, 0], hb: [-6, 0], hd: [k * 10, 4 + k * 3], gape: .3 }); }
  }
  return HT[v.anim] ? track(I, HT[v.anim], v) : I;
}
function drawHejkal(v) {
  const p = hb, q = flinch(hejkalPose(v), H({ x: -5, lean: -8, h: [14, -28], hb: [4, -34], hd: [-3, 0], gape: 1, f: [12, 0] }), v), dead = v.anim === 'dead'; p.clear();
  const x = HX + q.x, hy = HY - 21 + q.dip * .7, sx = x + q.lean, sy = HY - 45 + q.dip, F = [HX + q.h[0], HY + q.h[1]], Fb = [HX + q.hb[0], HY + q.hb[1]];
  const leg = (f, c, d) => { const X = HX + f[0], Y = HY + f[1] - 1, k = bend(p, x, hy, X, Y - 1, 11.5, 1, 4, c, d); p.disc(...k, 3.6, c); for (const o of [-7, -2, 4, 9]) p.limb(X, Y - 3, X + o, Math.min(HY - 1, Y), 2, .8, d); };   // místo chodidel kořeny
  const claw = (at, from, c, hi, tip) => { const a0 = Math.atan2(at[1] - from[1], at[0] - from[0]); for (let i = -1.5; i <= 1.5; i++) { const a = a0 + i * (.24 + q.spread * .22), e = [at[0] + Math.cos(a) * (10 + q.spread * 3), Math.min(HY - 1, at[1] + Math.sin(a) * (10 + q.spread * 3))]; p.limb(...at, ...e, 1.9, .7, i > 0 ? c : hi); p.px(R(e[0]), R(e[1]), tip); } };
  const arm = (o, at, c, hi, tip) => { const k = ik(sx + o, sy + 5, ...at, 24, 24, -1); p.limb(sx + o, sy + 5, ...k, 4, 3, c); p.limb(...k, ...at, 3, 2.4, c); p.disc(...k, 3.8, hi); p.line(sx + o - 1, sy + 4, k[0] - 1, k[1] - 1, hi); p.line(k[0], k[1] - 1, at[0], at[1] - 1, hi); claw(at, k, c, hi, tip); for (let i = 1; i < 4; i++) { const X = mix(sx + o, k[0], i / 4), Y = mix(sy + 5, k[1], i / 4) + 3; p.line(X, Y, X + wave(v.t + i, 2), Y + 4 + i % 2 * 3, i & 1 ? V3 : V4); } };   // z paží visí lišejník
  arm(-7, Fb, W1, W2, B2); leg(q.b, W1, W2);
  // větve na zádech, na nich pár posledních listů
  for (const [a, l, n] of [[-2.35, 22, 1], [-1.9, 27, 2], [-2.8, 16, 0]]) { const s = a - q.lean * .012 + wave(v.t + n, 1.3) * .03, e = [sx - 6 + Math.cos(s) * l, sy + 2 + Math.sin(s) * l], m = [sx - 6 + Math.cos(s) * l * .55, sy + 2 + Math.sin(s) * l * .55]; p.limb(sx - 6, sy + 3, ...e, 2.2, .8, W2); p.limb(...m, m[0] + Math.cos(s + .8) * 9, m[1] + Math.sin(s + .8) * 9, 1.2, .7, W2); for (const [X, Y] of [e, [m[0] + Math.cos(s + .8) * 9, m[1] + Math.sin(s + .8) * 9]]) { p.disc(X, Y, 1.6, V4); p.px(R(X), R(Y) - 1, V5); } }
  leg(q.f, W2, W3);
  // kmen: kůra ve svislých pruzích, mech na ramenou
  p.poly([[sx - 12, sy + 1], [sx - 6, sy - 3], [sx + 8, sy - 3], [sx + 13, sy + 3], [x + 8, hy + 5], [x - 8, hy + 5]], W2); p.poly([[sx - 12, sy + 1], [sx - 6, sy - 3], [sx - 3, sy + 4], [x - 3, hy + 5], [x - 8, hy + 5]], W1);
  for (const [a, b, c] of [[-1, -2, W1], [4, 2, W3], [8, 5, W3], [2, 0, W1]]) p.line(sx + a, sy + 1, x + b, hy + 4, c); p.disc((sx + x) / 2 + 3, (sy + hy) / 2 + 1, 2.4, P1); p.px((sx + x) / 2 + 2, (sy + hy) / 2, W3);
  for (let i = -12; i <= 12; i += 3) { p.disc(sx + i, sy + Math.abs(i) * .22, 2.6, i < -3 ? V2 : V3); p.px(sx + i, sy - 2 + Math.abs(i) * .22, V5); if (i % 2) p.line(sx + i, sy + 2, sx + i + wave(v.t + i, 1.7), sy + 7, V3); }
  // hlava: ulomený kmen s dutinou místo úst, dvě světýlka hluboko uvnitř
  const hx = sx + 7 + q.hd[0], hh = sy - 7 + q.hd[1], g = q.gape; p.poly([[hx - 8, hh + 7], [hx - 9, hh - 5], [hx - 6, hh - 12], [hx - 3, hh - 7], [hx, hh - 14], [hx + 3, hh - 8], [hx + 7, hh - 10], [hx + 9, hh - 2], [hx + 8 + g * 2, hh + 8 + g * 3], [hx - 2, hh + 9 + g * 3]], W3); p.poly([[hx - 8, hh + 7], [hx - 9, hh - 5], [hx - 6, hh - 12], [hx - 4, hh - 5], [hx - 4, hh + 8]], W2); p.line(hx + 6, hh - 8, hx + 8, hh - 2, W4); p.line(hx, hh - 12, hx + 1, hh - 7, W4);
  p.disc(hx + 3, hh + 3 + g * 1.5, 2.2 + g * 3.4, P1); if (g > .7) { p.disc(hx + 3, hh + 3 + g * 1.5, 1 + g * 1.7, P2); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5, r = 2.2 + g * 3.2; p.px(R(hx + 3 + Math.cos(a) * r), R(hh + 3 + g * 1.5 + Math.sin(a) * r), B3); } }
  for (const o of [-1, 5]) { p.rect(R(hx + o) - 1, R(hh) - 5, 3, 3, P1); if (!dead && v.t % 4 > .12) p.rect(R(hx + o), R(hh) - 4, pained(v) ? 1 : 2, 1, v.phase ? F2 : F4); }
  arm(9, F, W2, W3, B4); p.outline(P1);
  const fist = u => { const z = hejkalPose(u); return [HX + z.h[0] + 7, HY + z.h[1] + 2]; };
  if (v.anim === 'drapanec') { trail(p, fist, v, 6, .7); if (v.phase === 'active') trail(p, u => { const f = fist(u); return [f[0] - 7, f[1] - 9]; }, v, 3, .7); glint(p, ...F, v); }
  if (v.anim === 'hejkani') { const M = [hx + 5, hh + 5]; glint(p, ...M, v); if (v.phase === 'startup' && v.progress > .5 && v.fx !== false) for (let i = 0; i < 9; i++) { const u = 1 - (v.t * 2.4 + i / 9) % 1, a = -.9 + i * .24; p.line(M[0] + Math.cos(a) * u * 46, M[1] + Math.sin(a) * u * 40, M[0] + Math.cos(a) * (u * 46 + 5), M[1] + Math.sin(a) * (u * 40 + 4), i & 1 ? B4 : V6); } if (v.phase === 'active') howl(p, ...M, v); }   // nasává vzduch i listí
  if (v.anim === 'koreny') { glint(p, ...F, v); glint(p, ...Fb, v); }
  return { buf: p, ox: HX, oy: HY };
}
/** Hejkání: oblouky zvuku, které se rozevírají od úst. */
function howl(p, x, y, v) {
  for (let i = 0; i < 5; i++) { const u = (v.progress * 2.2 + i / 5) % 1, r = 8 + u * 84, th = 2.6 * (1 - u * .6); for (let a = -.62; a <= .5; a += .6 / r) { const torn = Math.sin(a * 23 + i * 4 + v.t * 40) > .55 - u * .6; if (torn && u > .3) continue; for (let o = 0; o < th; o++) p.px(x + Math.cos(a) * (r + o), y + Math.sin(a) * (r + o) * .8, o < 1 ? B5 : u < .5 ? B4 : V6); } }
}

export const MONSTERS = { ...NIGHTFOLK, ...DEEPFOLK, ...WARDENS, ...CULT, sliz_jantar: drawAmber, goblin: drawGoblin, prakac: drawGoblin, svetlonos: drawLamp, sliz: drawSlime, slizek: drawSlime, rudozrout: drawOre, hejkal: drawHejkal };
