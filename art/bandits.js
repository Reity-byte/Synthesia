// Bandité ze Zubatých skal: vyhnaný sedlák s cepem a zběh s kuší. Stejná pravidla čitelnosti jako foes.js.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { ik, foot, mix, TAU } from './rig.js';
import { track, trail, glint, flinch } from './motion.js';
const { P1, P2, P3, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3 } = C;
const wave = (t, f) => Math.sin(t * f), pained = v => v.anim === 'hurt' || v.flinch > .3, R = Math.round;
function bend(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r, r - .5, c1); p.limb(...k, x1, y1, r - .5, r - 1, c2); return k; }

// ============ Vyhnaný sedlák: pytel přes hlavu, cep na dlouhé násadě ============
const cb = new Pix(230, 160), CX = 104, CY = 130;
// g = ruce, a = kam míří násada, z = kam míří biják na jejím konci
const K = o => ({ x: 0, hy: -16, lean: 2, f: [7, 0], b: [-6, 0], g: [10, -21], a: -1.25, z: 1.3, hd: [0, 0], ...o });
const KT = {
  cep: { // násada kolmo vzhůru, biják visí za zády, pak celé tělo spadne dopředu
    s: [[.2, K({ x: 2, hy: -14, lean: 6, g: [14, -18], a: -.5, z: 1.4 })], [.5, K({ x: -6, hy: -17, lean: -8, f: [12, 0], b: [-13, 0], g: [-6, -43], a: -1.9, z: 2.4, hd: [0, -1] }), 'snap'], [1, K({ x: -9, hy: -18, lean: -11, f: [13, -4], b: [-15, 0], g: [-10, -46], a: -2.1, z: 2.1, hd: [-1, -1] })]],
    a: [[.35, K({ x: 2, hy: -14, lean: 6, f: [18, 0], b: [-12, 0], g: [14, -38], a: -.7, z: -1.9 }), 'lin'], [.7, K({ x: 8, hy: -11, lean: 14, f: [21, 0], b: [-13, 0], g: [23, -17], a: .3, z: -.4, hd: [2, 2] }), 'lin'], [1, K({ x: 9, hy: -10, lean: 15, f: [21, 0], b: [-13, 0], g: [23, -13], a: .33, z: .12, hd: [2, 3] }), 'lin']],
    r: [[.55, K({ x: 9, hy: -10, lean: 14, f: [21, 0], b: [-13, 0], g: [23, -12], a: .3, z: .1, hd: [2, 3] })], [.75, K({ x: 4, hy: -14, lean: 5, f: [13, 0], b: [-10, 0], g: [15, -20], a: -.4, z: 1.3 })]] },
  mlaceni: { // předklon jako na mlatě: biják krouží nízko nad zemí
    s: [[.45, K({ x: -4, hy: -11, lean: 9, f: [13, 0], b: [-13, 0], g: [2, -20], a: -2.75, z: -3, hd: [2, 3] }), 'snap'], [1, K({ x: -6, hy: -10, lean: 9, f: [14, 0], b: [-15, 0], g: [-2, -19], a: -2.95, z: -3.4, hd: [2, 3] })]],
    a: [[.6, K({ x: 4, hy: -10, lean: 12, f: [17, 0], b: [-13, 0], g: [18, -14], a: .12, z: -.2, hd: [2, 3] }), 'lin'], [1, K({ x: 5, hy: -10, lean: 12, f: [17, 0], b: [-13, 0], g: [18, -13], a: .18, z: .2, hd: [2, 3] })]], r: [[.4, K({ x: 5, hy: -11, lean: 10, f: [16, 0], b: [-12, 0], g: [17, -14], a: .1, z: .4, hd: [2, 3] })]] },
};
function flailPose(v) {
  const s = wave(v.t, 2.1) > 0 ? 1 : 0, I = K({ hy: -16 + s, g: [10, -21 + s], z: 1.45 + wave(v.t, 2.1) * .12 }), c = (v.stride || 0) / 36, an = v.anim.replace(/\d$/, '');
  switch (an) {
    case 'walk': case 'run': { const r = an === 'run'; return K({ hy: -16 + Math.abs(Math.sin(c * TAU)) * 1.5, lean: r ? 7 : 3, f: foot(c, r ? 11 : 8, 5, .52), b: foot(c + .5, r ? 11 : 8, 5, .52), g: [6, -27], a: -2.5, z: 1.9 + Math.sin(c * TAU) * .4, hd: [1, 0] }); }   // cep na rameni
    case 'jump': case 'fall': return K({ hy: -19, f: [6, -7], b: [-6, -3], g: [8, -30], a: -1.6, z: an === 'fall' ? -1.2 : 1.4 });
    case 'hurt': return K({ x: -3, lean: -7, g: [7, -25], a: -1.7, z: 2, hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 5.5); return K({ x: w * 2, hy: -13, lean: 8 + w * 2, f: [9, 0], b: [-8, 0], g: [15, -19], a: 1.35, z: .2, hd: [2, 4] }); }
    case 'dead': return K({ lean: -4, g: [7, -21], a: -1.5, z: 1.8 });
  }
  if (!KT[an]) return I; const T = KT[an]; return /\d$/.test(v.anim) ? track(T.a[1][1], { ...T, s: [[1, T.s[1][1], 'snap']] }, v) : track(I, T, v);
}
const POLE = 27, BEAT = 17, SACK = ['..bbbb..', '.bBBBBb.', 'bBBBBBBb', 'bBkkBkkb', 'bBkkBkkb', 'bBBBBBBb', '.bBsssB.', '.wwwwww.'];
const joint = z => [CX + z.x + z.g[0] + Math.cos(z.a) * POLE, Math.min(CY - 3, CY + z.g[1] + Math.sin(z.a) * POLE)], beater = z => { const j = joint(z); return [j[0] + Math.cos(z.z) * BEAT, Math.min(CY - 2, j[1] + Math.sin(z.z) * BEAT)]; };
function drawFlail(v) {
  const p = cb, q = flinch(flailPose(v), K({ x: -5, lean: -10, g: [5, -28], a: -1.9, z: 2.3, f: [9, -2], hd: [-2, 0] }), v), an = v.anim.replace(/\d$/, ''); p.clear();
  const x = CX + q.x, hy = CY + q.hy, sx = x + q.lean, sy = hy - 15, G = [x + q.g[0], CY + q.g[1]], co = Math.cos(q.a), si = Math.sin(q.a), J = joint(q), E = beater(q);
  const leg = (f, c, c2) => { const X = CX + f[0], Y = CY + f[1] - 1, k = bend(p, x, hy, X, Y - 1, 9, 1, 3.8, c, c2); p.line(k[0] - 3, k[1] + 2, k[0] + 3, k[1] + 3, B2); p.rect(R(X) - 3, R(Y) - 2, 9, 3, W2); p.rect(R(X) - 3, R(Y) - 2, 9, 1, W4); };   // dřeváky, hadry kolem lýtek
  leg(q.b, W1, V1); bend(p, sx - 5, sy + 3, G[0] - co * 7, G[1] - si * 7, 10, -1, 3, S1);
  leg(q.f, W2, V2);
  p.poly([[sx - 9, sy], [sx + 8, sy - 1], [sx + 8, sy + 6], [x + 7, hy + 3], [x - 7, hy + 3]], A2); p.poly([[sx - 9, sy], [sx - 3, sy], [x - 3, hy + 3], [x - 7, hy + 3]], A1); p.line(sx + 3, sy + 1, sx + 7, sy, A3);
  p.poly([[x - 3, hy - 9], [x + 7, hy - 9], [x + 8, hy + 7], [x + 1, hy + 9 + (wave(v.t, 6) > 0 ? 1 : 0)], [x - 4, hy + 7]], B3); p.poly([[x - 3, hy - 9], [x, hy - 9], [x - 1, hy + 8], [x - 4, hy + 7]], B2); p.rect(R(x) + 2, R(hy) - 1, 3, 3, W3); p.line(x - 7, hy - 1, x + 7, hy - 2, W3);   // zástěra se záplatou
  const hx = R(sx + 1 + q.hd[0]), hh = R(sy + q.hd[1]) - 9; p.stamp(SACK, hx - 4, hh, { b: B2, B: B3, k: P1, s: W2, w: W3 }); p.line(hx - 4, hh - 1, hx - 7, hh - 4, B2, 2); p.px(hx + 1, hh + 1, B4); if (!pained(v)) { p.px(hx - 1, hh + 4, B5); p.px(hx + 3, hh + 4, B5); } if (v.phase === 'startup') p.line(hx - 2, hh + 2, hx + 3, hh + 2, B1);
  p.limb(G[0] - co * 12, G[1] - si * 12, ...J, 1.4, 1.3, W4); p.line(G[0] - co * 12, G[1] - si * 12, ...J, W3);
  bend(p, sx + 4, sy + 3, G[0] + co * 3, G[1] + si * 3, 10, -1, 3.2, A2, S2); p.disc(G[0] + co * 3, G[1] + si * 3, 2.6, S3); p.outline(P1);
  p.limb(...J, ...E, 3.4, 3.8, P1); p.limb(...J, ...E, 2.3, 2.8, W3); p.line(J[0], J[1] - 1, E[0], E[1] - 1, W5); p.disc(...E, 2.8, B1); p.px(R(E[0]) - 1, R(E[1]) - 1, B4); p.disc(...J, 1.6, B2);   // biják s kováním
  const at = u => beater(flailPose(u)); if (KT[an]) { trail(p, at, v, 6, .7); glint(p, ...E, v, an === 'cep' ? .74 : v.anim === 'mlaceni' ? .74 : .4); }
  if (an === 'cep' && v.phase === 'recovery' && v.progress < .5) for (const [a, b] of [[-13, 1], [12, 2], [-6, 3], [5, 4]]) p.line(E[0] + a * .3, CY, E[0] + a, CY + b, P1);
  return { buf: p, ox: CX, oy: CY };
}

// ============ Zběh s kuší: rezavý klobouk, tabard s vypáraným znakem ============
const zb = new Pix(180, 120), ZX = 80, ZY = 96;
// g = pažba, a = kam kuše míří, str = 0..1 natažená tětiva, kneel
const Z = o => ({ x: 0, hy: -15, lean: 2, f: [6, 0], b: [-6, 0], g: [7, -19], a: .7, str: 1, hd: [0, 0], ...o });
const ZT = {
  sipka: { // poklekne, přiloží k líci a dlouho míří
    s: [[.28, Z({ hy: -14, lean: 2, g: [8, -24], a: -.5 })], [.45, Z({ x: -3, hy: -9, lean: 3, f: [11, 0], b: [-8, 0], g: [5, -23], a: 0, hd: [2, 2] }), 'snap'], [1, Z({ x: -4, hy: -9, lean: 3, f: [11, 0], b: [-9, 0], g: [4, -23], a: 0, hd: [2, 2] })]],
    a: [[1, Z({ x: -8, hy: -10, lean: -3, f: [10, 0], b: [-11, 0], g: [0, -25], a: -.25, str: 0, hd: [0, 1] }), 'snap']], r: [[.2, Z({ x: -5, hy: -12, lean: 0, g: [4, -22], a: -.1, str: 0 })], [.45, Z({ hy: -11, lean: 9, f: [9, 0], g: [13, -14], a: 1.5, str: 0, hd: [2, 4] })], [.8, Z({ hy: -14, lean: 5, f: [9, 0], g: [12, -17], a: 1.5, str: 1, hd: [1, 2] })]] },   // zapře nohu do třmenu a natáhne
  pazba: { // kuši obrátí a pažbou za ucho
    s: [[.45, Z({ x: -4, hy: -14, lean: -6, f: [9, 0], b: [-10, 0], g: [-8, -31], a: -2.6, hd: [1, 0] }), 'snap'], [1, Z({ x: -6, hy: -14, lean: -8, f: [10, 0], b: [-12, 0], g: [-11, -32], a: -2.8, hd: [1, 0] })]],
    a: [[.6, Z({ x: 6, hy: -13, lean: 9, f: [15, 0], b: [-10, 0], g: [17, -23], a: 2.9, hd: [2, 1] }), 'lin'], [1, Z({ x: 6, hy: -13, lean: 9, f: [15, 0], b: [-10, 0], g: [18, -21], a: 2.8, hd: [2, 1] })]], r: [[.4, Z({ x: 5, hy: -13, lean: 7, f: [13, 0], b: [-8, 0], g: [14, -20], a: 2.4, hd: [1, 1] })]] },
};
function bowPose(v) {
  const s = wave(v.t, 2.6) > 0 ? 1 : 0, I = Z({ hy: -15 + s, g: [7, -19 + s] }), c = (v.stride || 0) / 34;
  switch (v.anim) {
    case 'walk': case 'run': { const r = v.anim === 'run'; return Z({ hy: -15 + Math.abs(Math.sin(c * TAU)) * 1.5, lean: r ? 7 : 3, f: foot(c, r ? 11 : 7, 6, .48), b: foot(c + .5, r ? 11 : 7, 6, .48), g: [8, -18], a: .5, hd: [1, 0] }); }
    case 'jump': return Z({ hy: -18, f: [5, -7], b: [-6, -2], g: [8, -24], a: .2 }); case 'fall': return Z({ hy: -18, f: [6, -4], b: [-6, -6], g: [8, -26], a: -.2 });
    case 'hurt': return Z({ x: -3, lean: -7, g: [6, -24], a: -.8, hd: [-2, 0] });
    case 'stagger': { const w = wave(v.t, 6); return Z({ x: w * 2, hy: -11, lean: 5 + w * 2, g: [9, -10], a: 1.3, hd: [2, 4] }); }
    case 'dead': return Z({ lean: -4, g: [7, -20], a: -.6 });
  }
  return ZT[v.anim] ? track(I, ZT[v.anim], v) : I;
}
const FACE = ['sSSSSS.', 'sSkSkS.', 'sSSSSnn', 'bbSbbb.', '.bbkb..', '..bb...'];
function drawBow(v) {
  const p = zb, q = flinch(bowPose(v), Z({ x: -5, lean: -10, g: [5, -26], a: -1, f: [8, -2], hd: [-2, 0] }), v); p.clear();
  const x = ZX + q.x, hy = ZY + q.hy, sx = x + q.lean, sy = hy - 14, G = [x + q.g[0], ZY + q.g[1]], co = Math.cos(q.a), si = Math.sin(q.a), T = (u, w) => [G[0] + co * u - si * w, G[1] + si * u + co * w];
  const leg = (f, c, c2) => { const X = ZX + f[0], Y = ZY + f[1] - 1; bend(p, x, hy, X, Y - 1, 8.4, 1, 3, c, c2); p.limb(X - 1, Y - 5, X, Y - 1, 2.3, 2, W2); p.rect(R(X) - 2, R(Y) - 1, 7, 2, W1); };
  leg(q.b, B1, V1); for (let i = 0; i < 4; i++) p.line(sx - 7 - i, sy + 3 + i, sx - 11 - i, sy - 5 + i, i & 1 ? B4 : W5); p.limb(sx - 6, sy + 4, sx - 3, hy - 1, 2.6, 2.4, W2);   // toulec na zádech
  bend(p, sx - 3, sy + 3, ...T(2, 1), 8.5, -1, 2.4, B1, S1); leg(q.f, B2, V2);
  p.poly([[sx - 7, sy], [sx + 6, sy - 1], [x + 5, hy + 2], [x - 5, hy + 2]], B1); p.poly([[sx - 5, sy], [sx + 5, sy - 1], [x + 6, hy + 6], [x + 1, hy + 8 + (wave(v.t, 7) > 0 ? 1 : 0)], [x - 5, hy + 6]], V3); p.poly([[sx - 5, sy], [sx - 2, sy], [x - 2, hy + 7], [x - 5, hy + 6]], V2);
  const m = [(sx + x) / 2 + 1, (sy + hy) / 2]; p.disc(...m, 3, V4); p.line(m[0] - 3, m[1] - 3, m[0] + 3, m[1] + 3, P3); p.line(m[0] + 3, m[1] - 3, m[0] - 3, m[1] + 3, P3); p.line(x - 5, hy, x + 5, hy - 1, W3);   // znak si sám přeškrtl
  const hx = R(sx + 1 + q.hd[0]) - 3, hh = R(sy + q.hd[1]) - 7; p.stamp(FACE, hx, hh, { S: S3, s: S2, k: P1, n: S2, b: W3 }); if (pained(v)) { p.rect(hx + 2, hh + 1, 4, 1, P1); p.rect(hx + 3, hh + 4, 2, 2, P1); }
  p.poly([[hx - 4, hh + 1], [hx - 1, hh - 1], [hx + 8, hh - 1], [hx + 11, hh + 1], [hx + 8, hh], [hx - 1, hh]], B2); p.poly([[hx - 1, hh], [hx, hh - 5], [hx + 6, hh - 5], [hx + 8, hh]], B2); p.line(hx + 4, hh - 4, hx + 6, hh - 1, B4); p.px(hx + 1, hh - 3, W3); p.px(hx + 2, hh - 2, W3); p.px(hx, hh - 1, W2); p.line(hx - 4, hh + 1, hx + 11, hh + 1, B1);
  // kuše: pažba, luk, tětiva, šipka
  const nut = mix(12, 4, q.str); p.line(...T(-7, 1), ...T(15, 0), W3, 3); p.line(...T(-6, 0), ...T(14, -1), W5); p.line(...T(13, -9), ...T(16, 0), B2, 2); p.line(...T(16, 0), ...T(13, 9), B1, 2); p.outline(P1); p.line(...T(13, -9), ...T(nut, 0), B5); p.line(...T(13, 9), ...T(nut, 0), B4); if (q.str > .9 && v.phase !== 'recovery') { p.line(...T(4, -1), ...T(19, -1), B4); p.px(...T(20, -1).map(R), B5); }
  p.limb(sx + 3, sy + 3, ...ik(sx + 3, sy + 3, ...T(-1, 2), 8.5, 8.5, -1), 2.6, 2.2, B2); p.limb(...ik(sx + 3, sy + 3, ...T(-1, 2), 8.5, 8.5, -1), ...T(-1, 2), 2.2, 1.7, S3); p.disc(...T(-1, 2), 2, S3); p.disc(...T(9, 2), 1.8, S2);
  if (v.anim === 'sipka') glint(p, ...T(20, -1), v, .7); if (v.anim === 'pazba') { const at = u => { const z = bowPose(u); return [ZX + z.x + z.g[0] - Math.cos(z.a) * 7, ZY + z.g[1] - Math.sin(z.a) * 7]; }; trail(p, at, v, 4); glint(p, ...at(v), v); }
  return { buf: p, ox: ZX, oy: ZY };
}
export const BANDITS = { cepnik: drawFlail, kusnik: drawBow };
