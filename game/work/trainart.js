// Nářadí v Ohradě před Zvonovým domem: kláda se stojanem a hrazda. A pózy, kterými na něm hrdina cvičí.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { bodyOf, current } from '../../art/look.js';
import { POSES, blend } from '../../art/rig.js';

const { P1, P2, W1, W2, W3, W4, W5, B1, B2, B3, B5 } = C;
export const GYM = { klada: 814, hrazda: 896, ground: 224, bar: 47 };
const G = GYM.ground, LOG = 22, pose = o => ({ ...POSES.recover(), ...o });

// ---- pózy s kládou podle výšky h: u země, na prsou, nad hlavou
const LOW = pose({ hy: -5, hx: -2, lean: 5, f: [7, 0], b: [-7, 0], hf: [6, 9], hb: [-4, 9], hd: [2, 3], hem: 1, out: 1 });
const CHEST = pose({ hy: -8, hx: 0, lean: 1, f: [7, 0], b: [-6, 0], hf: [7, 1], hb: [-5, 1], hd: [0, 1], hem: 1, out: 1 });
const HIGH = pose({ hy: -11, hx: 0, lean: 0, f: [6, 0], b: [-5, 0], hf: [7, -14], hb: [-6, -14], hd: [0, 1], hem: 0, out: 1 });
export const liftPose = h => h < .5 ? blend(LOW, CHEST, h * 2) : blend(CHEST, HIGH, Math.min(1.12, h * 2 - 1));
/** Jak vysoko nad zemí má kláda střed. Vyšší hrdina ji zvedne výš, proto se s ním posouvá i provaz. */
export function logAt(h) { const q = liftPose(h), b = bodyOf(current()); return -(q.hy + b.leg * q.hy / 11 - 9 - b.torso + 1 + q.hf[1]) + 3; }

/** Visí za ruce a otáčí se kolem hrazdy. a = úhel; nohy se za tělem opožďují. */
export function hangPose(a, v = 0, t = 0) {
  const b = bodyOf(current()), arm = 14 + b.arm, legs = 11 + b.leg, bend = a + v * .06, sx = Math.sin(a) * arm, sy = -GYM.bar + Math.cos(a) * arm;
  const hx = sx + Math.sin(bend) * 9, hy = sy + 9 + b.torso, foot = side => { const k = bend + v * .07 + side * .1 + Math.sin(t * 3 + side) * .02; return [Math.max(-24, Math.min(24, hx + Math.sin(k) * legs)), hy + Math.cos(k) * legs]; };
  return pose({ hx, hy: hy / (1 + b.leg / 11), lean: sx - hx, f: foot(1), b: foot(-1), hf: [2 - sx, -GYM.bar - sy - 1], hb: [-3 - sx, -GYM.bar - sy - 1], hd: [Math.sin(a) * 2, 1], hem: -v * 1.6, out: 1 });
}

/** Kláda: osekaný kmen s letokruhy na čele. */
export function drawLog(easel, x, y, tilt = 0) {
  const p = new Pix(64, 40), X = 32, Y = 20, at = i => Y + Math.round(i * tilt);
  for (let i = -LOG; i <= LOG; i++) for (let j = -4; j <= 4; j++) { const end = i > LOG - 4, r = Math.abs(j); if (r === 4 && (i === -LOG || i === LOG)) continue; p.px(X + i, at(i) + j, end ? r > 2 ? W3 : r === 1 && i === LOG - 1 ? W3 : W5 : j < -2 ? W4 : j < 2 ? Math.sin(i * .5 + j * 2) > .75 ? W2 : W3 : W2); }
  for (const i of [-13, 9]) for (let j = -4; j <= 4; j++) { p.px(X + i, at(i) + j, j < 0 ? B3 : B2); p.px(X + i + 1, at(i) + j, B1); }              // obruče, aby se nerozpadla
  p.rect(X - 4, at(-4) - 6, 3, 3, W2); p.px(X - 4, at(-4) - 6, W4);                                                                                  // pahýl větve
  p.outline(P1); p.blit(easel.fb, Math.round(easel.wx(x)) - X, Math.round(y) - Y, false, 4, easel.depth);
}

/** Pevné nářadí. marks = { start, now }: zářezy, kam hrdina dosáhl první den a kam dosáhne teď. touch = chvění provazu 0..1 */
export function drawGym(easel, t, { log = true, bend = 0, touch = 0, marks = null } = {}) {
  const post = (x, top, w = 5) => { x = Math.round(easel.wx(x)) - (w >> 1); easel.box(x - 1, top - 1, w + 2, G - top + 3, P1); easel.box(x, top, w, G - top + 2, W3); easel.box(x, top, 1, G - top + 2, W5); easel.box(x + w - 1, top, 1, G - top + 2, W2); for (let y = top + 9; y < G - 4; y += 13) easel.box(x + 1 + (y % 3), y, 1, 4, W2); };
  // stojan na kládu: mezi dvěma kůly je natažený provaz
  const { klada, hrazda } = GYM, rope = G - logAt(1) - 5;
  for (const s of [-1, 1]) { post(klada + s * 30, G - 56); const X = easel.wx(klada + s * 30); easel.box(X - 3, rope - 1, 7, 3, B2); easel.box(X - 3, rope - 1, 7, 1, B3); }
  for (let i = -27; i <= 27; i++) { const y = rope + Math.cos(i / 27 * Math.PI / 2) * (1.6 + Math.sin(t * 34) * touch * 2.5), X = easel.wx(klada + i); easel.put(X, y - 1, P1); easel.put(X, y, i % 4 ? W5 : B5); easel.put(X, y + 1, P1); }
  if (log) drawLog(easel, klada, G - 5);
  // hrazda: dva kůly se vzpěrou a břevno, které se pod tíhou prohne
  for (const s of [-1, 1]) { post(hrazda + s * 24, G - GYM.bar - 7, 6); const X = easel.wx(hrazda + s * 24); for (let i = 0; i < 11; i++) easel.box(X + s * (4 + i * .8), G - 11 + i, 3, 2, i % 3 ? W2 : W3); easel.box(X - 4, G - GYM.bar - 3, 9, 6, P1); easel.box(X - 3, G - GYM.bar - 2, 7, 4, B2); easel.box(X - 3, G - GYM.bar - 2, 7, 1, B3); }
  for (let i = -21; i <= 21; i++) { const y = G - GYM.bar + Math.round(Math.cos(i / 21 * Math.PI / 2) * bend); easel.box(easel.wx(hrazda + i), y - 2, 1, 5, P1); easel.box(easel.wx(hrazda + i), y - 1, 1, 3, W4); easel.put(easel.wx(hrazda + i), y - 1, W5); easel.put(easel.wx(hrazda + i), y + 1, i % 5 ? W2 : W1); }
  if (marks) for (const [h, c] of [[marks.start, W1], ...marks.now > marks.start ? [[marks.now, B5]] : []]) { easel.box(easel.wx(hrazda + 21), G - h, 6, 1, c); easel.put(easel.wx(hrazda + 21), G - h + 1, W1); }
}
/** Kam hrdina sahá temenem: výška zářezu v pixelech. */
export const crown = look => { const b = bodyOf(look); return Math.round(32 + b.leg + b.torso); };
export const SHADE = P2;
