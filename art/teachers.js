// Učitelé boje a magie. Tělo má každý své, údery se zbraní sdílí s Ozvěnou (BLOWS). Zbraň jim do ruky dává lekce přes v.mirror, jinak drží svou věc.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { bend, jolt, legs, over, pained, poser, wave, R } from './arenarig.js';
import { BLOWS, E, laid, tipOf } from './arenaozvena.js';
import { glint, trail } from './motion.js';
import { drawWeapon } from './weapons.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, A1, A2, A3, A4, D1, D2 } = C;
const OX = 130, OY = 130, buf = new Pix(260, 156), TAU = Math.PI * 2;

/** idle = postoj, w = půl ramen, coat, sleeve = [rukáv, předloktí], skirt = sukně až na zem, hold = čím si krátí čekání */
const WHO = {
  valcha: { idle: v => ({ hy: -12, lean: 4 + wave(v.t, 2.2) * .4, g: v.mirror ? [11, -20] : [10, -15 + wave(v.t, 2.2) * .5], h2: v.mirror ? [8, -24] : [5, -13], f: [6, 0], b: [-6, 0], hd: [1, 1] }), w: 8, coat: [V1, V2, V3], sleeve: [V3, S3], skirt: 5, cloth: W1 },
  jilek: { idle: v => ({ hy: -16, lean: 0, g: v.mirror ? [12, -22] : [9, -20 + wave(v.t, 1.8) * .5], a: -1.1, h2: [-7, -18], f: [5, 0], b: [-5, 0], hd: [0, 0] }), w: 6, coat: [P2, A1, A2], sleeve: [A1, A2], cloth: P3 },
  sidlo: { idle: v => ({ hy: -11, lean: 5, g: [10, -18 + wave(v.t, 4) * .6], a: -.6 + wave(v.t, 4) * .2, h2: [8, -14], f: [8, 0], b: [-7, 0], hd: [2, 1] }), w: 5.5, coat: [P1, P2, P3], sleeve: [P2, P3], cloth: P2 },
  beta: { idle: v => ({ hy: -14, lean: 1, g: [12, -16], a: v.mirror ? -1.2 : 1.35, h2: [-9, -15], f: [8, 0], b: [-8, 0], hd: [0, 0] }), w: 10, coat: [W1, P3, P4], sleeve: [S2, S3], cloth: P2 },
  andela: { idle: v => ({ hy: -16, lean: 1, g: [10, -22 + wave(v.t, 1.6) * .5], a: -1.35, h2: [7, -17], f: [5, 0], b: [-5, 0], hd: [1, 0] }), w: 6, coat: [W1, W2, W3], sleeve: [B3, B4], skirt: 4, cloth: W1 },
  ladicka: { idle: v => ({ hy: -15, lean: 0, g: [10, -26 + wave(v.t, 1.4)], a: -1.4, h2: [-6, -16], f: [4, 0], b: [-4, 0], hd: [0, 0] }), w: 6, coat: [A1, A2, A3], sleeve: [A2, A3], skirt: 4, cloth: P2 },
};
const POSE = Object.fromEntries(Object.entries(WHO).map(([id, k]) => [id, poser(E({}), {
  idle: k.idle, run: () => ({ g: [-5, -19], a: 2.6, h2: [9, -22], cape: 5 }), air: { g: [12, -30], a: -.5 }, hurt: { g: [9, -24], a: -1.6 }, stagger: w => ({ g: [12, -17], a: 1.2 + w * .04, h2: [8, -15] }), dead: { g: [8, -22], a: -1 },
}, BLOWS, { stride: 40, step: k.skirt ? 6 : 9, dash: k.skirt ? 9 : 12, lift: k.skirt ? 3 : 5 })]));

function face(p, x, y, v, skin = [S1, S2, S3]) {
  p.disc(x, y, 4.6, skin[1]); p.disc(x + .4, y - .4, 3.7, skin[2]); p.rect(x + 5, y, 1, 2, skin[2]); p.px(x + 4, y + 4, skin[0]); const shut = v.t % 3.6 < .13;
  if (pained(v)) { p.rect(x + 1, y - 1, 3, 1, P1); p.rect(x + 2, y + 3, 2, 1, P1); return; }
  p.rect(x + 1, y - (shut ? 0 : 1), 1, shut ? 1 : 2, P1); p.rect(x + 4, y - (shut ? 0 : 1), 1, shut ? 1 : 2, P1); if (v.talking && Math.floor(v.t * 9) % 2) p.rect(x + 2, y + 2, 2, 2, P1); else p.rect(x + 2, y + 3, 2, 1, skin[0]);
}
/** Vlasy, čepice a všechno, podle čeho se člověk pozná i z dálky. x, y = střed hlavy. */
const HEAD = {
  valcha(p, x, y, v) { face(p, x, y, v); p.poly([[x - 6, y + 4], [x - 6, y - 3], [x - 2, y - 7], [x + 4, y - 6], [x + 6, y - 2], [x + 1, y - 3], [x - 1, y + 1], [x - 2, y + 5]], V4); p.line(x - 5, y - 3, x - 1, y - 6, V5); p.line(x, y - 3, x + 5, y - 3, B4); p.poly([[x - 6, y + 1], [x - 10, y + 5], [x - 7, y + 6]], V4); p.px(x + 5, y + 2, S1); },
  jilek(p, x, y, v) { p.poly([[x - 5, y - 4], [x + 3, y - 6], [x + 4, y - 3], [x - 2, y - 2], [x - 4, y + 4], [x - 6, y + 1]], B3); face(p, x, y, v); p.poly([[x - 5, y - 3], [x, y - 6], [x + 4, y - 5], [x + 1, y - 3], [x - 2, y - 2], [x - 3, y + 3], [x - 5, y + 2]], B3); p.disc(x - 3, y - 7, 2.2, B4); p.poly([[x + 1, y + 3], [x + 5, y + 3], [x + 4 + wave(v.t, 2) * .6, y + 12], [x + 2, y + 8]], B4); p.line(x + 4, y + 4, x + 4, y + 9, B5); p.rect(x + 1, y - 3, 2, 1, B4); p.rect(x + 4, y - 3, 2, 1, B4); },
  sidlo(p, x, y, v) { face(p, x, y, v, [P3, S1, S2]); p.poly([[x - 6, y + 5], [x - 6, y - 4], [x - 1, y - 8], [x + 5, y - 6], [x + 7, y - 2], [x + 2, y - 3], [x - 1, y], [x - 1, y + 5]], V1); p.line(x - 5, y - 3, x, y - 7, V3); p.line(x, y - 7, x + 5, y - 5, V3); p.poly([[x - 2, y + 2], [x + 6, y + 2], [x + 5, y + 5], [x - 1, y + 7]], P4); p.line(x - 2, y + 2, x + 5, y + 2, P5); },
  beta(p, x, y, v) { face(p, x, y, v); p.poly([[x - 5, y + 2], [x - 6, y - 3], [x - 2, y - 7], [x + 3, y - 7], [x + 6, y - 4], [x + 2, y - 3], [x - 2, y - 2], [x - 3, y + 2]], F1); p.line(x - 4, y - 5, x + 2, y - 6, F2); p.line(x - 5, y - 2, x + 5, y - 4, B2); p.px(x + 3, y + 1, P4); p.px(x, y + 2, P4); },
  andela(p, x, y, v) { p.limb(x - 4, y + 2, x - 7 - (v.sway || 0) * .3, y + 14, 1.8, 1, B2); p.px(x - 7, y + 13, W5); face(p, x, y, v, [P3, S1, S3]); p.poly([[x - 5, y - 2], [x - 3, y - 8], [x + 3, y - 8], [x + 5, y - 3]], W5); p.poly([[x - 11, y - 1], [x - 4, y - 4], [x + 5, y - 4], [x + 11, y - 2], [x + 4, y - 2], [x - 4, y - 2]], W4); p.line(x - 9, y - 2, x + 9, y - 3, W5); p.line(x - 4, y - 4, x + 4, y - 4, W2); },
  ladicka(p, x, y, v) { face(p, x, y, v); p.poly([[x - 5, y + 4], [x - 6, y - 3], [x - 2, y - 7], [x + 4, y - 6], [x + 6, y - 2], [x + 3, y - 4], [x, y - 3], [x - 2, y + 1], [x - 2, y + 4]], B4); p.line(x - 4, y - 4, x + 2, y - 6, B5); const s = wave(v.t, 3) * .8; p.line(x - 2, y + 3, x - 2 + s, y + 5, W4); p.poly([[x - 3 + s, y + 5], [x - 1 + s, y + 5], [x + s, y + 8], [x - 4 + s, y + 8]], F3); },
};
/** Šaty přes trup: x boky, y boky, sx, sy ramena. */
const WEAR = {
  valcha(p, x, y, sx, sy, v) { p.disc(sx - 2, sy + 4, 7, V2); p.poly([[sx - 1, sy + 3], [sx + 7, sy + 3], [x + 9, y + 1], [x + 9, Math.min(OY - 4, y + 9)], [x - 2, Math.min(OY - 3, y + 10)], [x - 2, y]], B4); p.line(x + 8, y + 2, x + 8, Math.min(OY - 5, y + 8), B3); p.line(x - 1, y, x + 8, y, B2); for (const [i, j] of [[2, 5], [5, 8]]) p.px(x + i, y + j, A3); },
  jilek(p, x, y, sx, sy, v) { const s = (v.sway || 0) * .4 + wave(v.t, 2) * .5; p.poly([[x - 5, y - 1], [x + 1, y], [x - 5 - s, y + 11], [x - 11 - s, y + 9]], A1); p.line(x - 5, y, x - 10 - s, y + 9, A2); p.poly([[sx + 1, sy], [sx + 5, sy], [x + 4, y], [x + 1, y]], B3); p.line(sx + 1, sy + 1, x + 1, y, P2); p.rect(x - 5, y - 1, 11, 2, W3); p.px(x + 3, y - 1, F3); },
  sidlo(p, x, y, sx, sy) { p.line(sx - 5, sy + 2, x + 4, y - 1, W3, 2); for (let i = 0; i < 4; i++) { const X = sx - 3 + i * 2, Y = sy + 3 + i * 2; p.line(X, Y, X + 1, Y + 3, i & 1 ? B4 : A3); } p.rect(x - 5, y - 1, 11, 2, W2); },
  beta(p, x, y, sx, sy) { p.poly([[sx - 5, sy + 4], [sx + 7, sy + 4], [x + 8, y + 9], [x - 7, y + 9]], W3); p.line(sx - 5, sy + 4, x - 7, y + 8, W4); p.line(sx - 5, sy + 4, sx - 6, sy, W2); p.line(sx + 6, sy + 4, sx + 5, sy, W2); p.rect(x - 8, y - 1, 17, 2, W1); p.rect(x + 1, y - 1, 3, 2, B2); for (const [i, j] of [[-2, 4], [3, 6]]) p.px(x + i, y + j, P2); },
  andela(p, x, y, sx, sy) { p.poly([[sx - 2, sy], [sx + 5, sy], [x + 4, y], [x - 1, y]], B3); p.line(sx + 5, sy + 1, x + 4, y, B4); p.rect(x - 6, y - 1, 12, 2, W4); p.line(x + 3, y + 1, x + 4, y + 7, W5); p.poly([[x + 2, y + 3], [x + 6, y + 3], [x + 5, y + 9]], V3); },
  ladicka(p, x, y, sx, sy, v) { p.line(sx + 2, sy, x + 1, y, B5); p.line(sx + 3, sy, x + 3, Math.min(OY - 4, y + 11), B4); p.rect(x - 5, y - 1, 11, 2, W4); for (let i = 0; i < 3; i++) { const s = wave(v.t + i, 2.5) * .6, X = x - 4 + i * 4; p.line(X, y + 1, X + s, y + 4, W2); p.poly([[X - 1 + s, y + 4], [X + 1 + s, y + 4], [X + 2 + s, y + 7], [X - 2 + s, y + 7]], i & 1 ? F2 : F3); } },
};
/** Co drží, když zrovna neučí. */
const THING = {
  valcha(p, [x, y], [X, Y]) { p.poly([[x - 1, y - 9], [x + 7, y - 7], [x + 5, y + 9], [x - 3, y + 7]], W4); for (let i = -5; i < 7; i += 2) p.line(x - 1 - i * .12, y + i, x + 5 - i * .12, y + i + 1, i & 2 ? B3 : W2); p.line(x - 1, y - 9, x + 6, y - 7, W5); p.limb(X, Y, X + 4, Y + 3, 2, 2.6, B4); },
  jilek(p, [x, y]) { p.line(x, y + 3, x + 1, y - 3, W3, 2); p.line(x - 3, y - 4, x + 5, y - 3, B3, 2); p.disc(x, y + 4, 1.6, F3); p.px(x + 1, y - 6, B4); },               // jen jílec, čepel dávno nemá
  ladicka(p, [x, y], _, v) { p.line(x, y + 4, x, y - 3, B3, 2); p.line(x - 2, y - 4, x - 2, y - 13, B4); p.line(x + 2, y - 4, x + 2, y - 13, B4); p.line(x - 2, y - 4, x + 2, y - 4, B3); const k = v.t % 2.4; if (k < .8) { const q = R(k * 14); for (const s of [-1, 1]) { p.px(x + s * (4 + q), y - 11, C.X2); p.px(x + s * (4 + q), y - 9, C.X1); p.px(x + s * (3 + q), y - 13, C.X1); } } },
};
const OWN = { sidlo: { druh: 'dyky' }, beta: { druh: 'kladivo' }, andela: { druh: 'kosa' } }, LOOK = { kov: 'zelezo', rukojet: 'drevo' };

export function drawTeacher(kind, v) {
  const k = WHO[kind], held = v.mirror?.druh ? v.mirror : v.mirror ? { druh: null } : OWN[kind] ?? { druh: null }, w = { druh: held.druh }, q = laid(jolt(POSE[kind](v), v), w), p = buf; p.clear();
  const x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 12, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]], s = (v.sway || 0) * .5;
  const front = H[0] > sx + 5; if (!front) bend(p, sx - 3, sy + 3, ...H, 8.6, -1, 2.4, ...k.sleeve);
  legs(p, { ox: OX, x }, hy, q.b, OY, -2, { L: 8.6, r: 3, cloth: k.cloth, steel: [W1, W1, W2], boot: W1 }); legs(p, { ox: OX, x }, hy, q.f, OY, 2, { L: 8.6, r: 3, cloth: k.cloth, steel: [W1, W2, W3], boot: W1 });
  const [d, m, l] = k.coat, W = k.w;
  if (k.skirt) { const a = Math.min(q.b[0], -W) - k.skirt * .5, b = Math.max(q.f[0], W) + k.skirt * .5, lo = OY - 3 + Math.max(q.f[1], q.b[1]); p.poly([[x - W + 1, hy - 1], [x + W - 1, hy - 1], [OX + b - s, lo], [OX + a - s, lo]], m); for (const u of [.25, .5, .75]) p.line(x - W + 2 * W * u, hy + 2, OX + a + (b - a) * u - s, lo - 1, d); p.line(x - W + 1, hy, OX + a + 1 - s, lo - 1, l); p.line(OX + a - s, lo, OX + b - s, lo, d); }
  p.poly([[sx - W, sy + 1], [sx - W + 3, sy - 1], [sx + W - 2, sy - 1], [sx + W, sy + 2], [x + W * .8, hy + 1], [x - W * .8, hy + 1]], m); p.line(sx - W + 1, sy + 1, x - W * .8 + 1, hy, l); p.line(sx + W - 1, sy + 2, x + W * .8 - 1, hy, d);
  WEAR[kind](p, x, hy, sx, sy, v); p.rect(R(sx) - 1, R(sy) - 3, 4, 3, S2);
  HEAD[kind](p, R(sx + q.hd[0]) + 1, R(sy + q.hd[1]) - 6, v);
  if (!w.druh && !v.mirror) THING[kind]?.(p, G.map(R), H.map(R), v);
  p.outline(P1);
  if (v.anim === 'ozKolo' && v.phase === 'active') for (let i = 0; i < 36; i++) { const u = v.progress * TAU * 2.2 - i * .1; p.disc(OX + Math.cos(u) * 42, OY - 25 + Math.sin(u) * 6, 4 * (1 - i / 38), i < 10 ? B5 : i < 22 ? B4 : B3); }
  if (['ozRez', 'ozRez2', 'ozVzhuru', 'ozZpet', 'ozSkok'].includes(v.anim)) trail(p, u => tipOf(POSE[kind](u), w), v, 5, .75);
  if (v.anim === 'ozLom') trail(p, u => { const z = POSE[kind](u); return [OX + z.h2[0], OY + z.h2[1]]; }, v, 6, .8);
  if (v.anim === 'ozBlesk' && v.phase === 'active') for (let i = 0; i < 6; i++) { const Y = OY - 7 - i * 5; p.line(x - 12 - i % 3 * 6, Y, x - 42 - i % 2 * 14, Y, i & 1 ? B3 : B5); }
  const steel = (at, a, off) => { const o = drawWeapon({ druh: w.druh, vzhled: { ...LOOK, ...held.vzhled, latka: undefined } }, { a, len: q.len, t: v.t, off }); for (let i = 0; i < o.buf.d.length; i++) { const c = o.buf.d[i]; if (c) p.px(R(at[0]) + i % o.buf.w - o.ox, R(at[1]) + (i / o.buf.w | 0) - o.oy, c); } };
  if (w.druh === 'dyky') steel(H, q.a + .5, true); if (w.druh) steel(G, q.a, false);
  if (front) over(p, sx + 1, sy + 3, ...H, 8.6, -1, 2.3, ...k.sleeve); over(p, sx + W - 3, sy + 3, ...G, 8.6, G[1] < sy ? 1 : -1, 2.4, ...k.sleeve);
  const fist = w.druh ? 1.9 : v.mirror ? 3 : 2; for (const at of [G, ...(front ? [H] : [])]) { p.disc(...at, fist + 1, P1); p.disc(...at, fist, S3); p.px(at[0], at[1] - 1, S4); }
  if (BLOWS[v.anim]) glint(p, ...(v.anim === 'ozLom' ? H : v.anim === 'ozBlesk' ? G : tipOf(q, w)), v, /2$/.test(v.anim) ? .3 : .74);
  return { buf: p, ox: OX, oy: OY };
}
export const TEACHERS = Object.fromEntries(Object.keys(WHO).map(id => [id, v => drawTeacher(id, v)]));
