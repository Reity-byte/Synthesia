// Vyzyvatelé, kteří přicházejí do Ohrady po výhře nad Zvonem. Stejná pravidla čitelnosti jako foes.js: každý útok má vlastní siluetu.
// Volá je drawFoe(kdo, stav) z foes.js. Navíc čtou view.form (fáze soupeře) a view.guarding (drží štít před sebou).
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, blend, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
const { P1, P4, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, A3, F1, F2, F3, F4, D1 } = C;
const wave = (t, f) => Math.sin(t * f), pained = v => v.anim === 'hurt' || v.flinch > .3;
/** Končetina s kloubem. Vrací kloub. */
function bend(p, x0, y0, x1, y1, a, b, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, a, b, d); p.limb(x0, y0, ...k, r, r - .5, c1); p.limb(...k, x1, y1, r - .5, r - 1, c2); return k; }

// ============ Matouš Bidlo, vorař: slaměný klobouk a bidlo delší než dva lidi ============
const mb = new Pix(280, 190), MX = 140, MY = 110;
// g = kde bidlo drží, pa = kam míří hrot, fwd = kolik ho je před rukama, len = celé (kratší = míří k nám)
const M = o => ({ x: 0, hy: -16, lean: 1, f: [6, 0], b: [-5, 0], g: [11, -25], pa: -1.57, fwd: 60, len: 84, hd: [0, 0], tail: 0, ...o });
const MT = {
  bodnuti: { // celé bidlo zatáhne za sebe, vpředu kouká jen hrot, tělo sedne na zadní nohu
    s: [[.2, M({ x: 2, g: [10, -26], pa: -.9, fwd: 50 })], [.45, M({ x: -7, hy: -12, lean: -5, f: [12, 0], b: [-15, 0], g: [-8, -23], pa: .02, fwd: 28, hd: [1, 1] }), 'snap'], [1, M({ x: -10, hy: -11, lean: -7, f: [12, 0], b: [-18, 0], g: [-13, -22], pa: .02, fwd: 27, hd: [2, 1] })]],
    a: [[.4, M({ x: 8, hy: -12, lean: 11, f: [21, 0], b: [-15, 0], g: [18, -22], pa: .01, fwd: 55, hd: [2, 1] }), 'lin'], [1, M({ x: 9, hy: -12, lean: 11, f: [21, 0], b: [-15, 0], g: [18, -22], pa: .02, fwd: 54, hd: [2, 1] })]],
    r: [[.35, M({ x: 8, hy: -12, lean: 8, f: [20, 0], b: [-13, 0], g: [15, -21], pa: .1, fwd: 52 })]] },
  podmet: { // přikrčí se a hrot položí daleko za sebe na zem, pak jím mete
    s: [[.2, M({ x: 1, g: [8, -30], pa: -1.9 })], [.5, M({ x: -5, hy: -10, lean: 7, f: [13, 0], b: [-13, 0], g: [-3, -17], pa: -3.36, fwd: 62, hd: [2, 3] }), 'snap'], [1, M({ x: -7, hy: -8, lean: 8, f: [14, 0], b: [-15, 0], g: [-6, -15], pa: -3.34, fwd: 66, hd: [3, 4] })]],
    a: [[.4, M({ x: 0, hy: -9, lean: 7, f: [15, 0], b: [-13, 0], g: [6, -15], pa: -4.71, fwd: 13, len: 22, hd: [2, 3] }), 'lin'], [.75, M({ x: 5, hy: -9, lean: 6, f: [17, 0], b: [-13, 0], g: [12, -14], pa: -6.08, fwd: 52, len: 76, hd: [2, 3] }), 'lin'], [1, M({ x: 6, hy: -10, lean: 5, f: [17, 0], b: [-13, 0], g: [13, -15], pa: -6.18, fwd: 52, len: 80, hd: [2, 2] }), 'lin']],
    rFrom: M({ x: 6, hy: -10, lean: 5, f: [17, 0], b: [-13, 0], g: [13, -15], pa: .1, fwd: 52, len: 80, hd: [2, 2] }), r: [[.4, M({ x: 5, hy: -11, lean: 4, f: [16, 0], b: [-11, 0], g: [12, -17], pa: -.1, fwd: 52 })]] },
  preskok: { // zapíchne bidlo před sebe, vyhoupne se po něm a dopadne oběma nohama
    s: [[.16, M({ x: -5, hy: -14, lean: -4, g: [5, -34], pa: -.9, f: [8, 0], b: [-12, 0] })], [.4, M({ x: -2, hy: -10, lean: 7, f: [12, 0], b: [-11, 0], g: [10, -27], pa: .92, fwd: 34, hd: [2, 1] }), 'snap'], [.6, M({ x: 0, hy: -24, lean: -3, f: [8, -20], b: [2, -15], g: [9, -30], pa: 1.45, fwd: 58, hd: [1, 0] }), 'lin'], [1, M({ x: 0, hy: -26, lean: -6, f: [13, -27], b: [7, -24], g: [6, -27], pa: 1.62, fwd: 74, hd: [2, 1] })]],
    a: [[.3, M({ x: 0, hy: -19, lean: -11, f: [18, -3], b: [14, -8], g: [-12, -32], pa: 2.5, fwd: 44, hd: [2, 2], tail: 6 }), 'snap'], [1, M({ x: 0, hy: -19, lean: -11, f: [19, -2], b: [15, -7], g: [-13, -33], pa: 2.6, fwd: 44, hd: [2, 2], tail: 7 })]],
    r: [[.12, M({ hy: -8, lean: 8, f: [13, 0], b: [-11, 0], g: [-6, -18], pa: 2.9, fwd: 42, hd: [2, 4] }), 'snap'], [.55, M({ hy: -9, lean: 7, f: [12, 0], b: [-10, 0], g: [-2, -17], pa: 2.98, fwd: 42, hd: [2, 3] })], [.75, M({ hy: -13, lean: 3, g: [9, -24], pa: 4.3, fwd: 56 })], [.98, M({ pa: 4.71 })]] },
};
function vorarPose(v) {
  const s = wave(v.t, 2.2) > 0 ? 1 : 0, I = M({ hy: -16 + s * .8, g: [11, -25 + s] }), c = (v.stride || 0) / 38;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run', a = r ? 11 : 8; return M({ hy: -16 + Math.abs(Math.sin(c * TAU)) * 1.4, lean: r ? 6 : 3, f: foot(c, a, r ? 7 : 4, r ? .44 : .56), b: foot(c + .5, a, r ? 7 : 4, r ? .44 : .56), g: [9, -29], pa: r ? -.42 : -.75, fwd: r ? 46 : 50, hd: [1, 0], tail: r ? 5 : 2 }); }   // nese ho šikmo před sebou
    case 'jump': case 'fall': return M({ hy: -20, f: [6, -8], b: [-5, -3], g: [9, -34], pa: -.6 });
    case 'bodnuti': return track(I, MT.bodnuti, v);
    case 'podmet': return track(I, MT.podmet, v);
    case 'preskok': return track(I, MT.preskok, v);
    case 'hurt': return M({ x: -3, lean: -7, g: [7, -29], pa: -1.95, hd: [-1, 0] });
    case 'stagger': { const w = wave(v.t, 6); return M({ x: w * 2, hy: -13, lean: 6 + w * 2, g: [13, -22], pa: -1.5 + w * .06, hd: [2, 4], f: [7, 0], b: [-7, 0] }); }   // drží se bidla, aby neupadl
    case 'dead': return M({ lean: -4, g: [6, -26], pa: -1.62, fwd: 48, len: 74 });
  }
  return I;
}
const MHEAD = ['.SSSSS.', 'sSSSSSS', 'sSkSSk.', 'sSSSSnn', 'bbSbbb.', '.bbkb..', '..bb...'];
export function drawVorar(v) {
  const raw = flinch(vorarPose(v), M({ x: -5, lean: -10, g: [6, -30], pa: -1.9, f: [9, -2], hd: [-2, -1] }), v), q = v.anim === 'dead' ? { ...raw, fwd: 40, len: 66 } : raw, p = mb; p.clear();
  const x = MX + q.x, hy = MY + q.hy, sx = x + q.lean, sy = hy - 15, G = [MX + q.g[0], MY + q.g[1]], co = Math.cos(q.pa), si = Math.sin(q.pa);
  const tipOf = z => [MX + z.g[0] + Math.cos(z.pa) * z.fwd, MY + z.g[1] + Math.sin(z.pa) * z.fwd], tip = tipOf(q), end = [G[0] - co * (q.len - q.fwd), G[1] - si * (q.len - q.fwd)], ground = v.onGround === false || v.anim === 'preskok' ? 1e9 : MY - 1;
  const leg = (f, c, skin) => { const X = MX + f[0], Y = MY + f[1] - 1, k = ik(x, hy, X, Y - 1, 9, 9, 1); p.limb(x, hy, ...k, 3.6, 3.2, c); p.disc(...k, 3.2, c); p.limb(...k, X, Y - 1, 2, 1.6, skin); p.line(k[0] - 2, k[1] + 3, k[0] + 3, k[1] + 3, A3); p.rect(Math.round(X) - 2, Math.round(Y) - 1, 7, 2, skin); };   // vyhrnuté nohavice, bosé nohy
  leg(q.b, A1, S1);
  const grip = d => [G[0] + co * d, G[1] + si * d], hb = grip(-7), hf = grip(7);
  bend(p, sx - 3, sy + 3, ...hb, 9.5, 9.5, -1, 2.6, S1);
  leg(q.f, A2, S2);
  // trup: holá hruď, nepromokavá vesta, přes rameno smotané lano
  p.poly([[sx - 7, sy], [sx + 6, sy - 1], [x + 5, hy + 2], [x - 5, hy + 2]], S2); p.poly([[sx + 1, sy], [sx + 5, sy], [x + 3, hy - 1], [x + 1, hy - 1]], S3);
  p.poly([[sx - 8, sy], [sx - 1, sy - 1], [x, hy + 3], [x - 7 - q.tail * .4, hy + 5 + (wave(v.t, 7) > 0 ? 1 : 0)]], V2); p.poly([[sx + 4, sy - 1], [sx + 7, sy + 1], [x + 7, hy + 3], [x + 4, hy + 2]], V3); p.line(sx - 1, sy, x, hy + 2, V4);
  p.rect(Math.round(x) - 5, Math.round(hy), 11, 2, W3); p.line(sx - 6, sy + 1, x + 4, hy - 2, W4, 2); for (let i = 0; i < 5; i++) p.px(sx - 5 + i * 2 + (x - sx) * i / 6, sy + 1 + i * 2.6, W2);
  const hx = Math.round(sx + q.hd[0]) - 3, hh = Math.round(sy + q.hd[1]) - 9;
  p.stamp(MHEAD, hx, hh, { S: S3, s: S2, k: P1, n: S2, b: W2 }); if (pained(v)) { p.rect(hx + 2, hh + 2, 4, 1, P1); p.rect(hx + 3, hh + 5, 2, 2, P1); }
  p.outline(P1);
  // klobouk: široká střecha, na kraji prosvítá, kus chybí
  p.poly([[hx - 7, hh + 1], [hx - 4, hh - 1], [hx + 10, hh - 1], [hx + 14, hh + 2], [hx + 9, hh + 1], [hx - 2, hh + 2]], W4); p.line(hx - 6, hh, hx + 11, hh - 1, W5); p.poly([[hx - 1, hh], [hx, hh - 5], [hx + 6, hh - 6], [hx + 8, hh]], W4); p.line(hx, hh - 5, hx + 5, hh - 6, W5); p.rect(hx - 1, hh - 1, 9, 1, V2); p.px(hx - 6, hh + 1, W2); p.px(hx + 12, hh + 1, W3); p.px(hx + 2, hh - 3, W3); p.px(hx + 5, hh - 4, W3);
  p.line(hx - 7, hh + 2, hx - 3, hh + 3, P1); p.line(hx + 9, hh + 2, hx + 13, hh + 3, P1); p.line(hx - 8, hh + 1, hx - 5, hh - 2, P1); p.line(hx + 10, hh - 2, hx + 14, hh + 1, P1); p.line(hx - 1, hh - 6, hx + 6, hh - 7, P1); p.line(hx - 5, hh - 2, hx - 2, hh - 2, P1); p.line(hx + 9, hh - 3, hx + 10, hh - 2, P1); p.line(hx - 2, hh - 5, hx - 2, hh - 2, P1); p.line(hx + 8, hh - 6, hx + 9, hh - 2, P1);
  // stopa: bodnutí je přímka, podmet oblouk po zemi, dopad čáry shora
  if (v.anim === 'bodnuti') trail(p, u => tipOf(vorarPose(u)), v, 3.4); if (v.anim === 'podmet') trail(p, u => { const e = tipOf(vorarPose(u)); return [e[0], Math.min(MY - 4, e[1])]; }, v, 4, .8);
  if (v.anim === 'preskok' && v.phase === 'active') for (let i = 0; i < 6; i++) p.line(sx - 4 - i * 4, sy - 12 - i * 2, sx - 16 - i * 4, sy - 27 - i * 2, i & 1 ? B4 : B5);
  // bidlo: vlastní obrys, suky, dole okované dvojzubcem na odstrkování
  const at = (k, o = 0) => [end[0] + (tip[0] - end[0]) * k - si * o, Math.min(ground, end[1] + (tip[1] - end[1]) * k + co * o)];
  p.line(...at(0), ...at(1), P1, 4); p.line(...at(0), ...at(1), W4, 2); p.line(...at(.02, -.6), ...at(.93, -.6), W5); for (const k of [.18, .4, .63, .8]) p.px(...at(k, .6), W2);
  if (q.len > 40) { p.line(...at(.92), ...at(1), P1, 5); p.line(...at(.92), ...at(1), B2, 3); p.line(...at(.93, -1), ...at(1, -1), B4); const hook = at(.95, 5), root = at(.9, 1); p.limb(...root, ...hook, 1.8, 1.4, P1); p.limb(...root, ...hook, .9, .6, B2); }
  // přední paže přes bidlo
  const kf = ik(sx + 4, sy + 3, ...hf, 9.5, 9.5, -1); p.limb(sx + 4, sy + 3, ...kf, 3.8, 3.2, P1); p.limb(...kf, ...hf, 3.2, 2.9, P1); p.disc(...hb, 3, P1); p.disc(...hb, 2, S2); p.limb(sx + 4, sy + 3, ...kf, 2.8, 2.2, S3); p.limb(...kf, ...hf, 2.2, 1.8, S3); p.disc(...hf, 2.2, S3); p.px(sx + 3, sy + 1, S4); p.line(kf[0], kf[1], hf[0], hf[1] - 1, S4);
  if (v.phase === 'startup' && v.fx !== false) {
    if (v.anim === 'podmet' && v.progress > .45) for (let i = 0; i < 6; i++) { const k = (v.t * 3 + i / 6) % 1; p.rect(tip[0] + 3 + k * 13, MY - 1 - Math.sin(k * 3) * (3 + i), 2, 2, i & 1 ? W5 : W4); }
    if (v.anim === 'preskok' && v.progress > .22 && v.progress < .5) for (let i = 0; i < 6; i++) { const k = (v.t * 3 + i / 6) % 1; p.rect(tip[0] + (i & 1 ? 1 : -1) * k * 12, Math.min(MY - 1, tip[1]) - Math.sin(k * 3) * 5, 2, 2, i & 1 ? W5 : W4); }
  }
  if (v.anim === 'preskok') glint(p, MX + q.f[0] + 2, MY + q.f[1] - 2, v, .8); else if (MT[v.anim]) glint(p, tip[0], Math.min(tip[1], MY - 3), v);
  return { buf: p, ox: MX, oy: MY };
}

// ============ Rozárka Jiskra, kejklířka: pochodeň, kuželky a dva drdoly se stuhami ============
const jb = new Pix(220, 130), RX = 110, RY = 110;
// hf, hb = ruce vůči ramenům; hb nese pochodeň, ta = kam míří plamen
const R = o => ({ x: 0, hy: -13, lean: 1, f: [5, 0], b: [-5, 0], hf: [9, 4], hb: [-9, 3], ta: -1.75, hd: [0, 0], puff: 0, spin: 0, ...o });
const RT = {
  kuzelky: { // žongluje: tři kuželky krouží nad hlavou, pak letí jedna po druhé
    s: [[.18, R({ hy: -12, hf: [9, -2], hb: [-10, 1] })], [.45, R({ x: -2, hy: -13, lean: -2, hf: [8, -7], hb: [-10, -5], f: [7, 0], b: [-7, 0], hd: [0, -1] }), 'snap'], [1, R({ x: -4, hy: -12, lean: -5, hf: [-7, -12], hb: [-11, 0], f: [10, 0], b: [-8, 0], hd: [1, 0] })]],
    a: [[1, R({ x: 3, hy: -12, lean: 6, hf: [17, -6], hb: [-11, 4], f: [11, 0], b: [-9, 0], hd: [1, 0] }), 'snap']], r: [[.3, R({ x: 2, lean: 3, hf: [13, 1], f: [9, 0], b: [-7, 0] })]] },
  dalsi: { s: [[1, R({ x: -4, hy: -12, lean: -5, hf: [-7, -12], hb: [-11, 0], f: [10, 0], b: [-8, 0], hd: [1, 0] }), 'snap']], a: [[1, R({ x: 3, hy: -12, lean: 6, hf: [17, -6], hb: [-11, 4], f: [11, 0], b: [-9, 0], hd: [1, 0] }), 'snap']], r: [[.3, R({ x: 2, lean: 3, hf: [13, 1], f: [9, 0], b: [-7, 0] })]] },
  ohen: { // napije se z láhve, zakloní se s nafouknutými tvářemi a pochodeň natáhne před sebe
    s: [[.12, R({ hf: [6, -5], hb: [-8, 4] })], [.36, R({ x: -1, lean: -3, hf: [5, -8], hb: [-9, 2], hd: [-1, -1] }), 'snap'], [.56, R({ x: -5, hy: -11, lean: -8, hf: [-8, 5], hb: [21, -7], ta: -1.45, f: [11, 0], b: [-10, 0], hd: [-2, -1], puff: 1 }), 'snap'], [1, R({ x: -7, hy: -10, lean: -11, hf: [-11, 6], hb: [22, -8], ta: -1.4, f: [12, 0], b: [-12, 0], hd: [-3, -1], puff: 2 })]],
    a: [[.2, R({ x: 5, hy: -11, lean: 7, hf: [-10, 1], hb: [16, -3], ta: -.5, f: [15, 0], b: [-11, 0], hd: [3, 1] }), 'snap'], [1, R({ x: 5, hy: -11, lean: 8, hf: [-11, 0], hb: [16, -3], ta: -.4, f: [15, 0], b: [-11, 0], hd: [3, 1] })]],
    r: [[.3, R({ x: 3, hy: -9, lean: 7, hf: [7, 5], hb: [-7, 5], f: [11, 0], b: [-9, 0], hd: [2, 3] })], [.75, R({ x: 1, hy: -10, lean: 6, hf: [7, 3], hb: [-8, 5], f: [9, 0], b: [-8, 0], hd: [2, 3] })]] },
  hvezda: { // ruce nad hlavu, noha vysoko dopředu, pak hvězda přes celé bojiště
    s: [[.2, R({ x: -2, hy: -10, lean: 2, hf: [6, 9], hb: [-8, 8] })], [.5, R({ x: -5, hy: -15, lean: -5, hf: [5, -17], hb: [-6, -17], ta: -1.6, f: [15, -13], b: [-5, 0], hd: [0, -1] }), 'snap'], [1, R({ x: -7, hy: -15, lean: -7, hf: [4, -18], hb: [-7, -18], ta: -1.6, f: [17, -17], b: [-6, 0], hd: [0, -1] })]],
    a: [[1, R({ hy: -17, lean: 0, spin: 1 })]], rFrom: R({ hy: -9, lean: 5, f: [9, 0], b: [-9, 0], hf: [12, -4], hb: [-12, -4] }), r: [[.4, R({ hy: -9, lean: 4, f: [9, 0], b: [-9, 0], hf: [12, -3], hb: [-12, -3] })]] },
};
function jiskraPose(v) {
  const s = wave(v.t, 4.4), I = R({ hy: -13 + (s > 0 ? .8 : 0), hf: [9, 3 + s], hb: [-9, 3 - s] }), c = (v.stride || 0) / 42;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run', a = r ? 11 : 8; return R({ hy: -13 + wave(c, TAU * 2), lean: r ? 6 : 3, f: foot(c, a, 6, .45), b: foot(c + .5, a, 6, .45), hf: [6 - wave(c, TAU) * 6, 5], hb: [-10, 0], ta: r ? -2.4 : -2, hd: [1, 0] }); }
    case 'jump': case 'fall': return R({ hy: -17, f: [6, -9], b: [-6, -4], hf: [12, -8], hb: [-12, -8] });
    case 'kuzelky': return track(I, RT.kuzelky, v);
    case 'kuzelky2': case 'kuzelky3': return track(RT.kuzelky.a[0][1], RT.dalsi, v);
    case 'ohen': return track(I, RT.ohen, v);
    case 'hvezda': return track(I, RT.hvezda, v);
    case 'hurt': return R({ x: -3, lean: -7, hf: [9, -4], hb: [-8, -5], hd: [-1, 0] });
    case 'stagger': { const w = wave(v.t, 6); return R({ x: w * 2, hy: -9, lean: 5 + w * 2, hf: [7, 9], hb: [-7, 9], ta: -1.9, hd: [1, 4], f: [8, 0], b: [-8, 0] }); }
    case 'dead': return R({ lean: -4, hf: [9, -6], hb: [-9, -5] });
  }
  return I;
}
/** Plamen: kapka ze čtyř odstínů, hrot vlaje. */
function flame(p, x, y, a, size, t) {
  for (const [c, r, l] of [[F1, 1, 1], [F2, .78, .86], [F3, .52, .66], [F4, .28, .4]]) { const w = Math.sin(t * 17 + l * 5) * .22, n = 6; for (let i = 0; i <= n; i++) { const k = i / n; p.disc(x + Math.cos(a + w * k) * size * 2.6 * l * k, y + Math.sin(a + w * k) * size * 2.6 * l * k, size * r * (1 - k * .8), c); } }
}
/** Kuželka: bříško, krček a modrý proužek. a = natočení. */
export function drawClub(put, x, y, a) {
  const co = Math.cos(a), si = Math.sin(a), dot = (u, r, c) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + .3) put(Math.round(x + co * u + i), Math.round(y + si * u + j), c); };
  for (const [e, c] of [[1, P1], [0, W5]]) { dot(3, 2 + e, c); dot(1, 2 + e, c); dot(-2, 1 + e, c); dot(-5, 1 + e, c); }
  dot(3, 1, B5); dot(-1, 1, A2); dot(-6, 0, W3);
}
const RHEAD = ['.hhhhh.', 'hhHHhhS', 'hHhSSSS', 'hhSkSSk', '.sSSSSS', '.sSSmm.', '..sSS..'];
export function drawJiskra(v) {
  const q = flinch(jiskraPose(v), R({ x: -5, lean: -10, hf: [10, -6], hb: [-9, -6], f: [8, -2], hd: [-2, -1] }), v), p = jb; p.clear();
  const spinning = q.spin > .5 && v.phase === 'active', x = RX + q.x, hy = RY + q.hy, sx = x + q.lean, sy = hy - 12;
  if (spinning) return star(p, v);
  const HB = [sx + q.hb[0], sy + 2 + q.hb[1]], HF = [sx + q.hf[0], sy + 2 + q.hf[1]], torch = [HB[0] + Math.cos(q.ta) * 9, HB[1] + Math.sin(q.ta) * 9];
  const sway = (v.sway || 0) * .5 + wave(v.t, 3) * .8;
  const holdTorch = () => { p.line(HB[0] - Math.cos(q.ta) * 4, HB[1] - Math.sin(q.ta) * 4, ...torch, W3, 2); p.disc(...torch, 2.4, W1); };
  const front = v.anim === 'ohen' && q.hb[0] > 5;                 // pochodeň před tělem
  if (!front) { bend(p, sx - 3, sy + 2, ...HB, 7.6, 7.6, 1, 2.2, S2); holdTorch(); }
  const leg = (f, c, d, o) => { const X = RX + f[0], Y = RY + f[1] - 2, k = ik(x + o, hy, X, Y, 7.8, 7.8, 1); p.limb(x + o, hy, ...k, 4, 3.6, c); p.limb(...k, X, Y - 1, 3.6, 2, c); for (const u of [.3, .75]) p.rect(Math.round(x + o + (k[0] - x - o) * u) - 1, Math.round(hy + (k[1] - hy) * u), 3, 3, d); p.rect(Math.round(X) - 2, Math.round(Y), 7, 2, W2); p.px(X + 5, Y - 1, W4); };   // nabírané kalhoty, každá nohavice jiná
  leg(q.b, P4, D1, -1); leg(q.f, B3, A2, 1);
  p.poly([[sx - 5, sy], [sx + 5, sy], [x + 4, hy], [x - 4, hy]], V2); p.poly([[sx + 1, sy], [sx + 5, sy], [x + 4, hy], [x + 1, hy]], V3); for (let i = 0; i < 4; i++) p.px(sx + 1 + (x - sx) * i / 4, sy + 2 + i * 2.6, W5);
  p.poly([[x - 6, hy - 1], [x + 6, hy - 1], [x + 8 - sway, hy + 5], [x + 3, hy + 3], [x - sway, hy + 6], [x - 4, hy + 3], [x - 9 - sway, hy + 5]], W5); p.poly([[x - 6, hy - 1], [x - 1, hy - 1], [x - 4, hy + 3], [x - 9 - sway, hy + 5]], W4); p.rect(Math.round(x) - 5, Math.round(hy) - 2, 11, 2, W3);
  const hx = Math.round(sx + q.hd[0]) - 3, hh = Math.round(sy + q.hd[1]) - 9;
  for (const [ox, oy, c] of [[-1, -1, W3], [6, -2, W4]]) { p.disc(hx + ox + .5, hh + oy, 3.2, c); p.px(hx + ox, hh + oy - 2, W5); }
  for (const [i, oy] of [[0, 0], [1, 3]]) { let X = hx - 3, Y = hh + oy; for (let n = 0; n < 9; n++) { const nx = X - 1.7, ny = Y + .9 + Math.sin(v.t * 7 + n * .8 + i) * .9 - Math.min(0, sway) * .1; p.line(X, Y, nx, ny, i ? A3 : A2, 2); X = nx; Y = ny; } }   // stuhy
  p.stamp(RHEAD, hx, hh, { h: W3, H: W4, S: S3, s: S2, k: P1, m: S1 });
  if (q.puff > .4) { p.disc(hx + 5, hh + 5, 2.2, S3); p.px(hx + 6, hh + 5, S4); p.rect(hx + 3, hh + 3, 4, 1, P1); }
  if (pained(v)) { p.rect(hx + 3, hh + 3, 4, 1, P1); p.rect(hx + 4, hh + 5, 2, 2, P1); }
  p.outline(P1);
  const armF = () => { const k = ik(sx + 3, sy + 2, ...HF, 7.6, 7.6, 1); p.limb(sx + 3, sy + 2, ...k, 3, 2.7, P1); p.limb(...k, ...HF, 2.7, 2.5, P1); p.limb(sx + 3, sy + 2, ...k, 2, 1.7, S3); p.limb(...k, ...HF, 1.7, 1.4, S3); p.line(...k, k[0] + (HF[0] - k[0]) * .4, k[1] + (HF[1] - k[1]) * .4, A2, 2); };
  armF();
  if (front) { const k = ik(sx + 1, sy + 2, ...HB, 11, 11, 1); p.limb(sx + 1, sy + 2, ...k, 3, 2.7, P1); p.limb(...k, ...HB, 2.7, 2.5, P1); p.line(HB[0] - 4, HB[1] + 2, ...torch, P1, 4); p.limb(sx + 1, sy + 2, ...k, 2, 1.7, S3); p.limb(...k, ...HB, 1.7, 1.4, S3); holdTorch(); }
  flame(p, torch[0], torch[1] - 1, v.anim === 'ohen' && v.phase === 'active' ? -.2 : -1.57 - Math.max(-1, Math.min(1, (v.vx || 0) * (v.facing || 1) / 160)) * .9, front && v.phase === 'startup' ? 4.6 + v.progress : 3.8, v.t);
  if (v.anim === 'ohen' && v.phase === 'startup' && v.progress > .1 && v.progress < .42) { p.rect(HF[0] - 1, HF[1] - 5, 5, 6, P1); p.rect(HF[0], HF[1] - 4, 3, 4, V4); p.rect(HF[0], HF[1] - 6, 2, 2, W4); }   // láhev
  if (v.anim === 'ohen' && v.phase === 'active') fire(p, hx + 6, hh + 5, v.progress, v.t);
  if (v.anim === 'ohen' && v.phase === 'recovery' && v.progress < .7) for (let i = 0; i < 5; i++) { const k = (v.t * 1.4 + i / 5) % 1; p.disc(hx + 9 + k * 14, hh + 3 - k * 15 + i, 2.6 * (1 - k * .7), i & 1 ? B2 : B1); }   // odkašle si
  // kuželky: kolik jich ještě zbývá
  const left = { kuzelky: 3, kuzelky2: 2, kuzelky3: 1 }[v.anim] ?? 0, put = (X, Y, c) => p.px(X, Y, c);
  if (v.phase === 'startup' && left) { const held = left - 1; for (let i = 0; i < held; i++) { const a = v.t * 7 + i * TAU / Math.max(2, held) + 1; drawClub(put, sx + Math.cos(a) * 13, sy - 24 + Math.sin(a) * 9, a * 2); } drawClub(put, HF[0], HF[1] - 5, -1.9 + v.progress * .4); }
  else if (!left && v.anim !== 'dead' && v.phase !== 'active') for (const o of [0, 3]) { p.line(x - 6 - o, hy, x - 8 - o, hy + 6, P1, 3); p.line(x - 6 - o, hy + 1, x - 8 - o, hy + 5, W5); }   // zbylé má za pasem
  if (left) { if (left === 3) glint(p, HF[0], HF[1] - 8, v); else if (v.phase === 'startup') glint(p, HF[0], HF[1] - 8, v, .5); }
  if (v.anim === 'ohen') glint(p, torch[0], torch[1] - 3, v); if (v.anim === 'hvezda') glint(p, RX + q.f[0] + 3, RY + q.f[1] - 2, v);
  return { buf: p, ox: RX, oy: RY };
}
/** Hvězda: celé tělo se točí kolem pasu, pochodeň kreslí ohnivý kruh. */
function star(p, v) {
  const a = v.progress * TAU * 1.5 - .6, cx = RX, cy = RY - 19, at = (b, r) => [cx + Math.cos(a + b) * r, Math.min(RY - 2, cy + Math.sin(a + b) * r)];
  for (let i = 0; i < 16; i++) { const [X, Y] = at(-1.9 - i * .13, 24); p.disc(X, Y, 4 * (1 - i / 17), i < 4 ? F4 : i < 8 ? F3 : i < 12 ? F2 : F1); }
  const limb = (b0, b1, r, c, w, end) => { p.limb(...at(b0, 5), ...at(b1, r), w, w - 1.2, c); p.disc(...at(b1, r), 2, end); };
  limb(1.2, 1.15, 18, P4, 4, W2); limb(-1.2, -1.9, 17, S2, 2.6, S3); p.limb(...at(3.14, 7), ...at(0, 5), 5, 5, V3); p.disc(...at(2.4, 5), 3, W5); limb(1.9, 2.1, 18, B3, 4, W2); limb(-1.6, -1.2, 17, S3, 2.4, S3);
  const h = at(-1.57, 12); p.disc(...h, 4.4, W3); p.disc(h[0] + 1, h[1], 2.8, S3); p.disc(...at(-1.9, 17), 2.6, W4); p.disc(...at(-1.25, 17), 2.6, W4); p.line(...at(-1.57, 16), ...at(-2.5, 21), A3, 2);
  p.outline(P1); flame(p, ...at(-1.9, 22), a - 1.9 - 1.2, 4, v.t);
  return { buf: p, ox: RX, oy: RY };
}
/** Oheň z úst: kužel, který vyletí, drží a roztrhá se. */
function fire(p, x, y, k, t) {
  const reach = 54 * Math.min(1, k * 4), torn = Math.max(0, k - .7) / .3;
  for (const [c, w, l] of [[F1, 1, 1], [F2, .8, .94], [F3, .55, .8], [F4, .3, .58]]) for (let i = 0; i <= 26; i++) { const u = i / 26; if (u > l || u < torn * .8) continue; const h = (2 + u * 15) * w * (1 - Math.max(0, u - .75) * 2.2); p.disc(x + u * reach, y + u * 4 + Math.sin(t * 31 + i * .9) * (1 + u * 3), Math.max(.8, h * (.85 + Math.sin(t * 23 + i * 1.7) * .15)), c); }
}

// ============ Bořek z Prázdné Lhoty, rytíř bez koně: hrncová přilba, štít, meč ============
const bb = new Pix(260, 150), QX = 130, QY = 126;
// sh = střed štítu, h = ruka s mečem, a = kam míří čepel, two = drží ho oběma
const Q = o => ({ x: 0, dip: 0, lean: 1, f: [7, 0], b: [-7, 0], sh: [15, -23], h: [-9, -22], a: -2.2, two: 0, hd: [0, 0], plume: 0, ...o });
const QT = {
  sek: { // meč oběma rukama kolmo nad hlavu, štít stranou
    s: [[.18, Q({ x: 2, dip: 3, lean: 4, h: [-6, -18], a: -2.5 })], [.45, Q({ x: -4, dip: -3, lean: -6, sh: [-13, -22], h: [-3, -54], a: -1.75, f: [11, 0], b: [-11, 0], hd: [0, -1] }), 'snap'], [1, Q({ x: -6, dip: -4, lean: -8, sh: [-15, -21], h: [-6, -56], a: -1.95, f: [12, -3], b: [-12, 0], hd: [-1, -1] })]],
    a: [[.5, Q({ x: 7, dip: 9, lean: 11, sh: [-10, -18], h: [21, -17], a: .5, f: [19, 0], b: [-13, 0], hd: [2, 2], plume: 5 }), 'lin'], [1, Q({ x: 7, dip: 10, lean: 11, sh: [-10, -18], h: [21, -15], a: .52, f: [19, 0], b: [-13, 0], hd: [2, 2], plume: 5 })]],
    r: [[.6, Q({ x: 7, dip: 9, lean: 10, sh: [-9, -18], h: [20, -15], a: .52, f: [19, 0], b: [-13, 0], hd: [2, 2] })], [.75, Q({ x: 3, dip: 4, lean: 3, sh: [4, -20], h: [10, -20], a: -.6 })]] },
  stit: { // schová se za štít a sedne na zadní nohu, pak jím vrazí
    s: [[.4, Q({ x: -7, dip: 7, lean: -3, sh: [4, -22], h: [-18, -16], a: -2.9, f: [8, 0], b: [-15, 0], hd: [1, 3] }), 'snap'], [1, Q({ x: -10, dip: 9, lean: -5, sh: [0, -22], h: [-21, -14], a: -3, f: [7, 0], b: [-18, 0], hd: [2, 4] })]],
    a: [[.5, Q({ x: 8, dip: 3, lean: 9, sh: [28, -22], h: [-13, -18], a: -2.8, f: [18, 0], b: [-13, 0], hd: [2, 1], plume: 6 }), 'lin'], [1, Q({ x: 8, dip: 3, lean: 9, sh: [28, -22], h: [-13, -18], a: -2.8, f: [18, 0], b: [-13, 0], hd: [2, 1], plume: 6 })]], r: [[.35, Q({ x: 7, dip: 3, lean: 6, sh: [22, -22], f: [16, 0], b: [-11, 0] })]] },
  klani: { // meč vodorovně jako kopí, dupe jako kůň
    s: [[.2, Q({ x: -4, dip: -2, lean: -4, h: [-8, -36], a: -.9 })], [.42, Q({ x: -7, dip: 5, lean: 4, sh: [5, -18], h: [-7, -24], a: .02, f: [6, 0], b: [-15, 0], hd: [2, 1] }), 'snap'], [1, Q({ x: -10, dip: 7, lean: 5, sh: [3, -17], h: [-12, -23], a: .02, f: [5, 0], b: [-18, 0], hd: [3, 2] })]],
    a: [[1, Q({ x: 3, dip: 5, lean: 11, sh: [8, -16], h: [8, -22], a: .02, hd: [3, 1], plume: 8 })]],
    r: [[.15, Q({ x: -2, dip: -1, lean: -8, sh: [-12, -26], h: [10, -34], a: -.9, f: [10, -2], b: [-8, 0] }), 'snap'], [.7, Q({ dip: 6, lean: 6, sh: [4, -18], h: [11, -17], a: 1.1, hd: [2, 3] })]] },
};
const VIR = Q({ x: -5, dip: 7, lean: -5, h: [-17, -26], a: -3.05, two: 1, f: [12, 0], b: [-13, 0], hd: [1, 1] });
function rytirPose(v) {
  const late = (v.form ?? 1) > 1, s = wave(v.t, 2.4) > 0 ? 1 : 0, c = (v.stride || 0) / 38;
  const I = late ? Q({ dip: 1 + s, lean: 2, h: [8, -25 + s], a: -1.05, two: 1, f: [9, 0], b: [-8, 0] }) : Q({ dip: s, sh: [15, -23 + s], h: [-9, -21 + s], ...(v.guarding ? { dip: 3 + s, sh: [16, -23 + s], f: [9, 0], b: [-9, 0] } : {}) });
  const both = z => late ? { ...z, two: 1 } : z;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run', a = r ? 10 : 7; return { ...I, dip: I.dip + Math.abs(wave(c, TAU)) * 1.5, lean: r ? 5 : 3, f: foot(c, a, 5, .54), b: foot(c + .5, a, 5, .54), plume: r ? 5 : 2 }; }
    case 'jump': case 'fall': return { ...I, f: [6, -5], b: [-6, -2] };
    case 'sek': return both(track(I, QT.sek, v));
    case 'stit': return track(I, QT.stit, v);
    case 'klani': {
      if (v.phase === 'active') { const g = v.t * 3.2; return both({ ...QT.klani.a[0][1], dip: 5 + Math.abs(wave(g, TAU)) * 3, f: foot(g, 14, 9, .45), b: foot(g + .5, 14, 9, .45) }); }
      const p = track(I, QT.klani, v); if (v.phase === 'startup' && v.progress > .42) { const u = (v.progress - .42) / .58 * 3 % 1; p.f = u < .5 ? [5 + u * 6, -wave(u / .5, Math.PI) * 9] : [8 - (u - .5) * 6, 0]; } return both(p);   // hrabe kopytem, které nemá
    }
    case 'vir': {
      if (v.phase === 'startup') return blend(I, VIR, 1 - (1 - Math.min(1, v.progress * 2)) ** 3);
      if (v.phase === 'active') { const g = v.progress * 2; return Q({ dip: 4, lean: 2, two: 1, h: [Math.cos(g * TAU + 3.1) * 15, -26 + Math.sin(g * TAU + 3.1) * 3], a: g * TAU - 3.1, f: foot(g, 9, 4, .6), b: foot(g + .5, 9, 4, .6), plume: 6 }); }
      return blend(Q({ dip: 9, lean: 8, two: 1, h: [16, -14], a: .7, hd: [2, 4], f: [11, 0], b: [-11, 0] }), I, Math.max(0, (v.progress - .65) / .35));   // motá se mu hlava, opírá se o meč
    }
    case 'hurt': return Q({ x: -3, lean: -6, h: [-8, -26], a: -2.4, two: late ? 1 : 0 });
    case 'stagger': { const w = wave(v.t, 5); return Q({ x: w, dip: 11 + w, lean: 6, sh: [-15, -15], h: [15, -16], a: 1.5, two: late ? 1 : 0, f: [11, 0], b: [-10, 0], hd: [1, 4] }); }
    case 'dead': return Q({ lean: -4, sh: [-12, -20], h: [11, -26], a: -.7, two: late ? 1 : 0 });
  }
  return I;
}
/** Štít: modré pole a na něm vybledlý obrys koně, který na něm býval. */
function shield(p, x, y, w = 1) {
  const row = j => j < 15 ? 9 : 9 * Math.sqrt(Math.max(0, 1 - ((j - 15) / 11) ** 2));
  for (let j = -1; j < 27; j++) { const h = row(Math.max(0, j)) * w + 1; for (let i = -Math.round(h); i <= h; i++) p.px(x + i, y - 13 + j, P1); }
  for (let j = 0; j < 26; j++) { const h = row(j) * w; for (let i = -Math.round(h); i <= h; i++) { const rim = Math.abs(i) > h - 1.4 || j < 2 || j > 23; p.px(x + i, y - 13 + j, rim ? (i < 0 ? W3 : W5) : i < -3 ? A1 : A2); } }
  if (w > .7) { p.stamp(['....o.', '...ooo', '..oooo', '.oooo.', 'ooooo.', 'ooooo.', '.ooooo', '..oo..'], x - 3, y - 7, { o: A3 }); p.px(x + 1, y - 5, A1); p.line(x - 6, y + 4, x - 2, y + 8, A1); p.line(x + 3, y - 10, x + 5, y - 7, A1); p.line(x - 4, y - 9, x - 7, y - 5, W1); }   // šrámy
}
const HELM = ['..bBBBb..', '.bBBBBBb.', '.bBBBBwBb', '.kkkkkkkk', '.bBBBBwBb', '.bBkBkwkb', '.bBBBBwBb', '.bBkBkwBb', '..bBBBBb.', '...bbbb..'];
const OLD = ['..hhh....', '.hhSSSSS.', '.hSSSSSS.', '.hSkkSkk.', '.hSSkSSk.', '.sSSSSSnn', '.hhhhhhhh', 'hhhhkkhhh', '..hhhhh..', '...hh....'];
export function drawRytir(v) {
  const q = flinch(rytirPose(v), { ...rytirPose(v), x: -4, lean: -8, hd: [-2, -1] }, v), p = bb, late = (v.form ?? 1) > 1; p.clear();
  const x = QX + q.x, hy = QY - 15 + q.dip * .7, sx = x + q.lean, sy = QY - 32 + q.dip, H = [QX + q.h[0], QY + q.h[1]], co = Math.cos(q.a), si = Math.sin(q.a), tipOf = z => [QX + z.h[0] + Math.cos(z.a) * 36, Math.min(QY - 1, QY + z.h[1] + Math.sin(z.a) * 36 * (v.anim === 'vir' && v.phase === 'active' ? .3 : 1))], tip = tipOf(q);
  const leg = (f, o, c, d) => { const X = QX + f[0], Y = QY + f[1] - 2, k = ik(x + o, hy, X, Y, 8, 8, 1); p.limb(x + o, hy, ...k, 4, 3.4, c); p.limb(...k, X, Y, 3.2, 2.8, d); p.disc(...k, 2.6, d); p.px(k[0] + 1, k[1] - 1, B4); p.rect(Math.round(X) - 3, Math.round(Y) - 1, 9, 3, d); };   // plát jen na holeních, na víc nezbylo
  leg(q.b, -4, W1, B1);
  const sh = [QX + q.sh[0], QY + q.sh[1]];
  if (!late && q.sh[0] < 0) shield(p, Math.round(sh[0]), Math.round(sh[1]), .6);
  const HB = q.two > .5 || v.anim === 'sek' ? [H[0] - co * 5, H[1] - si * 5] : late ? H : sh;
  bend(p, sx + 5, sy + 4, ...HB, 9.5, 9.5, 1, 3.4, B1, B1);
  leg(q.f, 4, W2, B2);
  // varkoč půlený do dvou barev, otrhaný lem, pod ním kroužky
  const f = (v.sway || 0) * .6 - q.plume * .5, body = [[sx - 10, sy + 2], [sx - 5, sy - 1], [sx + 6, sy - 1], [sx + 10, sy + 3], [x + 9, hy + 1], [x - 9, hy + 1]];
  p.poly(body, B1); for (let j = 3; j < 16; j += 2) for (let i = -8; i < 9; i += 2) if (p.get(sx + i | 0, sy + j | 0) === B1) p.px(sx + i + (j >> 1 & 1), sy + j, B2);
  p.poly([[sx - 7, sy], [sx, sy - 1], [x, hy + 8], [x - 5 + f * .5, hy + 6], [x - 10 + f, hy + 9]], W5); p.poly([[sx, sy - 1], [sx + 7, sy], [x + 9 + f * .5, hy + 8], [x + 5, hy + 6], [x, hy + 8]], V3); p.line(sx - 6, sy + 2, x - 8 + f, hy + 7, W4); p.line(sx + 6, sy + 2, x + 7, hy + 6, V4); p.rect(x - 4, hy + 2, 3, 3, W3); p.rect(Math.round(x) - 8, Math.round(hy) - 1, 17, 2, W2); p.rect(Math.round(x) + 1, Math.round(hy) - 1, 3, 2, W5);
  const hx = Math.round(sx + q.hd[0]) - 4, hh = Math.round(sy + q.hd[1]) - 10;
  if (!late) { // chochol: jediné pero, zlomené
    let X = hx + 3, Y = hh; for (let n = 0; n < 9; n++) { const nx = X - 1.2 - q.plume * .12, ny = Y - (n < 5 ? 1.5 : -1.3) + Math.sin(v.t * 5 + n) * .3; p.limb(X, Y, nx, ny, 1.6, 1.3, n & 1 ? A3 : A2); X = nx; Y = ny; }
    p.stamp(HELM, hx, hh, { b: B1, B: B2, k: P1, w: B4 }); p.px(hx + 3, hh + 1, B4); p.disc(hx + 3, hh + 7, 1, B1);
  } else { p.stamp(OLD, hx, hh, { h: B3, S: S3, s: S2, k: P1, n: S2 }); if (pained(v)) { p.rect(hx + 3, hh + 4, 2, 1, P1); p.rect(hx + 6, hh + 4, 2, 1, P1); } }
  p.outline(P1);
  const an = v.anim; if (an === 'sek') trail(p, u => tipOf(rytirPose(u)), v, 5.5, .7); if (an === 'vir') trail(p, u => tipOf(rytirPose(u)), v, 6, .34, .1);
  if (an === 'stit' && v.phase === 'active') for (let i = 0; i < 4; i++) p.line(sh[0] - 12 - i * 2, sh[1] - 9 + i * 6, sh[0] - 28 - (i & 1) * 6, sh[1] - 9 + i * 6, i & 1 ? B4 : B5, 2);
  if (an === 'klani' && v.phase === 'active') for (let i = 0; i < 7; i++) { const Y = QY - 6 - i * 5, o = (v.t * 190 + i * 37) % 26; p.line(QX - 22 - o, Y, QX - 38 - o * .6, Y, i & 1 ? B4 : B5, i % 3 ? 1 : 2); }
  const blade = () => { const g = [H[0] + co * 4, H[1] + si * 4], e = [tip[0], tip[1]]; p.line(...g, ...e, P1, 5); p.line(...g, ...e, B3, 3); p.line(g[0] - si * -.8, g[1] - .8, e[0], e[1] - .8, B5); p.line(g[0] - si * 6, g[1] + co * 6, g[0] + si * 6, g[1] - co * 6, P1, 4); p.line(g[0] - si * 5, g[1] + co * 5, g[0] + si * 5, g[1] - co * 5, W4, 2); p.limb(...H, H[0] - co * 6, H[1] - si * 6, 2.4, 2.6, P1); p.limb(...H, H[0] - co * 5, H[1] - si * 5, 1.2, 1.6, W3); };
  blade();
  const k = ik(sx - 6, sy + 4, ...H, 10.5, 10.5, -1); p.limb(sx - 6, sy + 4, ...k, 4.8, 4, P1); p.limb(...k, ...H, 4, 3.4, P1); p.disc(sx - 6, sy + 3, 5.4, P1);
  p.limb(sx - 6, sy + 4, ...k, 3.6, 2.8, B1); p.limb(...k, ...H, 2.8, 2.2, B1); p.disc(sx - 6, sy + 3, 4.2, B2); p.disc(sx - 7, sy + 1.6, 1.8, B4); p.disc(...H, 2.6, W3); p.px(H[0], H[1] - 1, W5); p.disc(...k, 2, B2);
  if (q.two > .5) { p.disc(...HB, 3, P1); p.disc(...HB, 2, W3); }
  if (!late && q.sh[0] >= 0) shield(p, Math.round(sh[0]), Math.round(sh[1]), q.sh[0] < 8 ? .85 : 1);
  if (v.phase === 'startup' && v.fx !== false && an === 'klani' && v.progress > .42) for (let i = 0; i < 6; i++) { const u = (v.t * 2.6 + i / 6) % 1; p.rect(QX - 12 - u * 20, QY - 1 - Math.sin(u * 3) * (4 + i), 2, 2, i & 1 ? W5 : W4); }
  if (an === 'vir' && v.phase === 'recovery' && v.progress < .7) for (let i = 0; i < 3; i++) { const u = v.t * 5 + i * TAU / 3; p.rect(hx + 4 + Math.cos(u) * 10, hh - 3 + Math.sin(u) * 3, 2, 2, i & 1 ? W5 : B5); }
  if (an === 'stit') glint(p, sh[0] + 6, sh[1] - 8, v); else if (an === 'sek' || an === 'klani' || an === 'vir') glint(p, tip[0] - co * 4, tip[1] - si * 4, v);
  return { buf: p, ox: QX, oy: QY };
}
const db = new Pix(48, 24);
/** Odhozený štít leží v prachu. */
export function drawDroppedShield() {
  const p = db; p.clear();
  for (let i = -14; i <= 14; i++) { const h = 3.4 * Math.sqrt(1 - (i / 15) ** 2); for (let j = -h; j <= h; j++) p.px(24 + i, 17 + j, j < -h + 1.2 ? W5 : i < -8 ? W3 : (i + j | 0) % 9 === 0 ? A1 : A2); }
  p.outline(P1); return { buf: p, ox: 24, oy: 20 };
}
