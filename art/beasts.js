// Zvěř: zajíc, bažant, srnec, kanec a bílý jelen. Kostra s klouby jako u lidí, nohy jdou podle ujeté dráhy, takže nekloužou.
// drawBeast(druh, view) vrací { buf, ox, oy }, kouká doprava. view = { anim, t, stride, alert 0..1, progress, seed }
// anim: idle (pase se), alert, walk, run, dead a podle druhu: hop, fly, rozbeh, kly, stagger, hurt.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { foot, ik, mix } from './rig.js';
const { P1, P2, P3, P4, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, B1, B2, B3, B4, B5, A2, A3, A4, D1 } = C;
const X = 56, Y = 76, TAU = Math.PI * 2, buf = new Pix(112, 88);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Čtyři nohy, trup a kde sedí krk. o: L výška nohou, len délka trupu, hind/fore poloměry, coat [stín, tělo, světlo]. */
function body(p, v, o) {
  const { L, len, hind, fore, coat, leg = coat, hoof = P2, step = 9, leap = 17, thin = 1.2 } = o, run = v.anim === 'run' || v.anim === 'rozbeh', walk = v.anim === 'walk', ph = v.stride / (run ? leap * 3.4 : step * 3.4);
  const wave = run ? Math.sin(ph * TAU) : 0, air = run ? Math.max(0, Math.cos(ph * TAU)) * o.jump : 0, breathe = !run && !walk && Math.sin(v.t * 2.2 + (v.seed ?? 0)) > .5 ? .6 : 0, bend = o.bend ?? 0;
  const hip = [X - len / 2, Y - L - air - wave * 2.2 + bend * .3], sho = [X + len / 2, Y - L - air + wave * 2.4 + breathe + bend];
  const at = (n, s) => run ? foot(ph + n, leap * .55, L * .42, .34) : walk ? foot(ph + n, step * .5, L * .22, .62) : [s, 0];
  const limb = (from, [fx, fy], back, c, lift) => { const x1 = from[0] + fx, y1 = Math.min(Y, Y + fy - lift), k = ik(from[0], from[1], x1, y1, L * .56, L * .56, back ? -1 : 1);
    p.limb(...from, ...k, back ? thin * 2.1 : thin * 1.7, thin * 1.1, c); p.limb(...k, x1, y1 - 1, thin, thin * .75, c); p.rect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 2, hoof); };
  const lift = air * .9;
  limb([hip[0] - 1, hip[1]], at(.12, -2), true, leg[0], lift); limb([sho[0] - 1, sho[1]], at(.62, 2), false, leg[0], lift);
  const back = () => { p.disc(hip[0], hip[1] - 1, hind, coat[1]); p.disc(sho[0], sho[1] - 1, fore, coat[1]); p.poly([[hip[0], hip[1] - hind], [mix(hip[0], sho[0], .5), mix(hip[1], sho[1], .5) - hind + (o.sag ?? 1.4)], [sho[0], sho[1] - fore - .5], [sho[0], sho[1] + fore - 1], [mix(hip[0], sho[0], .45), mix(hip[1], sho[1], .45) + hind - (o.tuck ?? 2)], [hip[0], hip[1] + hind - 1]], coat[1]); };
  back();
  // světlo zleva shora, břicho ve stínu
  for (let x = Math.floor(hip[0] - hind); x <= sho[0] + fore; x++) { let y0 = -1, y1 = -1; for (let y = 0; y < p.h; y++) if (p.get(x, y) === coat[1]) { if (y0 < 0) y0 = y; y1 = y; } if (y0 < 0) continue; p.px(x, y0, coat[2]); if (x < sho[0] - 2) p.px(x, y0 + 1, coat[2]); p.px(x, y1, o.belly ?? coat[0]); if (y1 - y0 > 7) p.px(x, y1 - 1, o.belly ?? coat[0]); }
  limb([hip[0] + 1, hip[1]], at(0, 1), true, leg[1], lift); limb([sho[0] + 1, sho[1]], at(.5, -1), false, leg[1], lift);
  return { hip, sho, run, walk, ph, wave };
}
/** Hlava dolů k trávě, nebo nahoru a poslouchá. Vrací 0 (pase se) až 1 (hlídá). */
const raised = v => v.anim === 'alert' ? 1 : v.anim === 'idle' ? Math.max(v.alert ?? 0, (v.t * .23 + (v.seed ?? 0) * .37) % 1 > .72 ? .8 : 0) : v.anim === 'walk' ? .72 : .6;
const twitch = v => Math.sin(v.t * 13 + (v.seed ?? 0)) * Math.max(0, Math.sin(v.t * 1.7 + (v.seed ?? 0) * 3)) * 1.4;

function antlers(p, x, y, big, c, hi) {
  const side = (o, k, col) => { const x0 = x + o, tip = [x0 - 5 * k, y - 15 * k], mid = [x0 - 5.5 * k, y - 7 * k]; p.line(x0, y, ...mid, col, big ? 2 : 1); p.line(...mid, ...tip, col, big ? 2 : 1); p.line(...mid, x0 + 1 * k, y - 12 * k, col); p.line(x0 - 2, y - 2.5 * k, x0 + 3.5 * k, y - 6 * k, col); if (big) { p.line(x0 - 5 * k, y - 11 * k, x0 - 10 * k, y - 15 * k, col); p.line(...tip, x0 - 1 * k, y - 19 * k, col); p.line(...tip, x0 - 8 * k, y - 20 * k, col); } };
  side(2, big ? 1 : .55, c); side(0, big ? 1 : .55, hi);
}
function deer(p, v, { coat, white = false, scale = 1, horn }) {
  const L = 17 * scale, b = body(p, v, { L, len: 17 * scale, hind: 5 * scale, fore: 5.2 * scale, coat, leg: [coat[0], coat[1]], belly: white ? B3 : B3, step: 10, leap: 22, jump: 9 * scale, thin: 1.15 * scale, tuck: 2.4 }), up = raised(v), { hip, sho, run } = b;
  // ocásek a bílé zrcátko: při útěku svítí
  p.disc(hip[0] - 4 * scale, hip[1], run ? 2.8 : 2, B5); if (run) p.line(hip[0] - 4 * scale, hip[1] - 3, hip[0] - 7 * scale, hip[1] - 7, B5, 2); else p.line(hip[0] - 5 * scale, hip[1] - 3, hip[0] - 6 * scale, hip[1] + 1 + Math.max(0, twitch(v)), coat[0], 2);
  const nx = sho[0] + 3 * scale, ny = sho[1] - 3 * scale, hx = nx + mix(9, 6, up) * scale + (run ? 3 : 0), hy = mix(Y - 5, ny - 13 * scale, up) + (run ? 2 : 0);
  p.limb(nx, ny, hx, hy + 1, 4 * scale, 2.4 * scale, coat[1]); p.limb(nx + 1.5, ny + 2, hx + 1, hy + 2, 2 * scale, 1.2, B3); p.limb(nx - 2, ny - 1, hx - 1.5, hy, 1.2, 1, coat[2]);
  const down = up < .4, jx = hx + (down ? 3.5 : 6.5) * scale, jy = hy + (down ? 4 : 2) * scale; p.limb(hx, hy, jx, jy, 2.7 * scale, 1.5 * scale, coat[1]); p.limb(hx - .5, hy - 1.5, jx - 2, jy - 1.6, .9, .7, coat[2]); p.rect(Math.round(jx), Math.round(jy) - 1, 2, 2, P1); p.limb(jx - 2, jy + 1.4, jx, jy + 1.2, .8, .7, B4);
  const ear = twitch(v), e = v.anim === 'alert' || up > .9 ? -6 : -3; p.limb(hx - 2, hy - 1, hx - 6 * scale + ear, hy + e * scale, 1.6, .8, coat[0]); p.limb(hx - 1, hy - 2, hx - 3.5 * scale - ear * .4, hy + (e - 1.5) * scale, 1.6, .8, coat[2]);
  if (horn) antlers(p, hx, hy - 2, horn > 1, white ? B3 : W2, white ? B5 : W4);
  p.outline(P1); p.rect(Math.round(hx + 1.5), Math.round(hy) - 1, 2, 2, P1); p.px(Math.round(hx + 1.5), Math.round(hy) - 1, white ? A4 : B4);
}
const DRAW = {
  srnec: (p, v) => deer(p, v, { coat: [W2, W3, W4], horn: 1 }),
  bilyjelen: (p, v) => deer(p, v, { coat: [B2, B4, B5], white: true, scale: 1.28, horn: 2 }),
  zajic(p, v) {
    const run = v.anim === 'run', ph = v.stride / 44, k = run ? (ph % 1 + 1) % 1 : 0, wave = Math.sin(k * TAU), air = run ? Math.max(0, wave) * 7 : 0, up = v.anim === 'alert' ? 1 : v.anim === 'idle' ? (v.alert ?? 0) * .8 : 0, y = Y - 5 - air, long = run ? 3 + Math.cos(k * TAU) * 3 : 0;
    const hop = v.anim === 'walk' ? Math.abs(Math.sin(v.stride / 7)) * 3 : 0, hipX = X - 4 - long * .5, shX = X + 3 + long * .6 - up * 2, shY = y - hop - 1 - up * 6;
    p.limb(hipX, y - hop + 1, hipX - (run ? 4 + long * wave : -3), Y - air * .7 - 1, 2, 1.1, W2); if (!run) p.rect(Math.round(hipX) - 1, Y - 1, 6, 2, W3);
    p.limb(shX, shY + 2, shX + (run ? 4 + long * .6 : 1), up > .5 ? shY + 6 : Y - air * .8 - 1, 1.3, 1, W2);
    p.disc(hipX, y - hop - 1, 4.6, W3); p.limb(hipX, y - hop - 1, shX, shY, 4.2, 3.1, W3); p.limb(hipX - 1, y - hop - 4, shX - 1, shY - 2, 1.2, 1, W4); p.limb(hipX + 1, y - hop + 2, shX, shY + 2, 1.2, 1.2, B3); p.disc(hipX - 4.6, y - hop - 1, 1.8, B5);
    const hx = shX + 3.5 + (run ? 1.5 : 0), hy = shY - 3 + (v.anim === 'idle' && up < .3 ? 3 : 0), tw = twitch(v); p.disc(hx, hy, 2.9, W3); p.disc(hx + 1.6, hy + .8, 1.8, W4); p.px(hx + 3.4, hy + .6, D1);
    if (run) { p.limb(hx - 1, hy - 2, hx - 8, hy - 4 + wave, 1.3, .9, W2); p.limb(hx, hy - 2, hx - 7, hy - 6 + wave, 1.2, .9, W4); } else { const lean = up > .5 ? 0 : 3; p.limb(hx - 1, hy - 2, hx - 3 - lean + tw, hy - 9 + lean, 1.3, 1, W2); p.limb(hx + .5, hy - 2, hx - .5 - lean - tw * .5, hy - 10 + lean, 1.3, 1, W4); p.px(hx - 3 - lean + tw, hy - 10 + lean, P1); }
    p.outline(P1); p.rect(Math.round(hx) + 1, Math.round(hy) - 1, 1, 2, P1); p.px(Math.round(hx) + 1, Math.round(hy) - 1, B5);
  },
  bazant(p, v) {
    const fly = v.anim === 'fly', y = Y - (fly ? 12 : 7), peck = v.anim === 'idle' && (v.alert ?? 0) < .4 && (v.t * .6 + (v.seed ?? 0)) % 1 < .5, run = v.anim === 'run' || v.anim === 'walk', s = Math.sin(v.stride / 3.2);
    if (!fly) for (const q of [-1, 1]) { const o = run ? s * q * 3 : q; p.line(X + q * .8, y + 3, X + o, Y - 1, W4); p.rect(Math.round(X + o), Y - 1, 3, 1, W4); }
    const tail = fly ? [X - 21, y + 3 + Math.sin(v.t * 9)] : [X - 19, y - 3 + (peck ? -3 : 2)]; p.poly([[X - 4, y - 2], [X - 4, y + 2], [tail[0], tail[1] + 1], [tail[0] - 1, tail[1] - 1]], W4); for (let i = 7; i < 19; i += 3) p.line(X - i, mix(y, tail[1], (i - 4) / 16) - 1, X - i, mix(y, tail[1], (i - 4) / 16) + 1, W1);
    p.poly([[X - 7, y - 1], [X - 2, y - 4], [X + 4, y - 4], [X + 7, y], [X + 3, y + 4], [X - 3, y + 4]], S1); p.line(X - 5, y - 2, X + 3, y - 4, W4); for (const [a, b] of [[-3, 0], [0, 2], [3, 0], [1, -2], [-5, 1]]) p.px(X + a, y + b, W5); p.line(X - 2, y + 4, X + 3, y + 4, P3);
    const hx = X + (peck ? 9 : 8), hy = peck ? Y - 4 : y - 8 - (v.anim === 'alert' ? 2 : 0) + (fly ? 4 : 0); p.limb(X + 5, y - 2, hx, hy + 1, 2.2, 1.6, V3); p.rect(Math.round((X + 5 + hx) / 2) - 1, Math.round((y - 2 + hy) / 2) + 1, 4, 1, B5); p.disc(hx, hy, 2.4, V3); p.px(hx - 1, hy - 1, V5); p.rect(hx, hy, 2, 1, S2); p.line(hx + 3, hy + (peck ? 1 : 0), hx + 4, hy + (peck ? 2 : 0), W5); p.line(hx - 1, hy - 2, hx - 4, hy - 4, V4);
    if (fly) { const f = Math.floor(v.t * 22) % 3; p.poly(f === 0 ? [[X - 4, y - 2], [X + 3, y - 3], [X - 2, y - 17], [X - 9, y - 13]] : f === 1 ? [[X - 5, y - 1], [X + 3, y - 3], [X - 8, y - 6], [X - 15, y - 2]] : [[X - 4, y], [X + 3, y - 1], [X, y + 12], [X - 7, y + 9]], W3); p.line(X - 3, y - 2, X + (f === 0 ? -8 : f === 1 ? -14 : -6), y + (f === 0 ? -13 : f === 1 ? -3 : 9), B3); }
    p.outline(P1); p.px(Math.round(hx) + 1, Math.round(hy) - 1, P1);
  },
  kanec(p, v) {
    const charge = v.anim === 'rozbeh', gore = v.anim === 'kly', k = v.progress ?? 0, wind = (charge || gore) && v.phase === 'startup', shake = v.anim === 'stagger' ? Math.sin(v.t * 14) * 1.5 : 0;
    const u = charge && v.phase === 'active' ? { ...v, anim: 'run' } : { ...v, anim: v.anim === 'walk' || v.anim === 'run' ? v.anim : 'idle' }, coat = [W1, W2, W3];
    const paw = wind ? Math.sin(v.t * 22) * 3 : 0, b = body(p, u, { L: 12, len: 20, hind: 7.4, fore: 9, coat, leg: [P2, W1], belly: W1, hoof: P1, step: 8, leap: 17, jump: 4, thin: 1.7, sag: .5, tuck: .5, bend: wind ? 2 : 0 }), { hip, sho } = b;
    // hřeben štětin, ježí se, když má zlost
    const mad = v.alert ?? (wind ? 1 : 0); for (let i = 0; i < 13; i++) { const q = i / 12, x = mix(hip[0] - 2, sho[0] + 6, q), y = mix(hip[1] - 7, sho[1] - 9, q), h = 2 + Math.sin(q * Math.PI) * (2 + mad * 3); p.line(x, y + 1, x - 2, y - h, i % 3 ? P2 : W1); }
    for (let i = 0; i < 16; i++) { const x = hip[0] - 4 + (i * 7) % 28, y = hip[1] - 3 + (i * 5) % 9; if (p.get(x | 0, y | 0) === W2) p.line(x, y, x - 1, y + 2, i % 3 ? W1 : W3); }
    p.line(hip[0] - 7, hip[1] - 4, hip[0] - 10, hip[1] + Math.sin(v.t * 6) * 2, W2);
    const up = raised(v), low = charge || gore && k < .5 && wind ? 7 : v.anim === 'idle' ? mix(7, 0, up) : 1, toss = gore && v.phase === 'active' ? -9 * k : 0, hx = sho[0] + 10 + shake + (gore && v.phase === 'active' ? 5 : 0), hy = sho[1] - 1 + low + toss;
    p.limb(sho[0] + 4, sho[1] - 2, hx, hy, 7.6, 5, W2); p.limb(hx, hy, hx + 9, hy + 3.4 + (toss ? -4 : 0), 4.4, 2.6, W2); p.limb(sho[0] + 3, sho[1] - 7, hx + 1, hy - 4, 1.6, 1.2, W3); p.limb(hx + 1, hy - 3.4, hx + 8, hy + 1, 1, .8, W3); p.limb(sho[0] + 3, sho[1] + 5, hx + 2, hy + 4, 1.4, 1, W1);
    const nx = Math.round(hx + 11), ny = Math.round(hy + 3 + (toss ? -4 : 0)); p.rect(nx - 1, ny - 2, 3, 5, S1); p.px(nx + 1, ny, P1);
    p.limb(hx - 2, hy - 5, hx - 5, hy - 10 - mad * 1.5, 2, .8, P2); p.limb(hx + 1, hy - 5, hx - 1, hy - 10 + twitch(v), 1.8, .8, W2);
    if (wind) p.limb(sho[0] + 2, sho[1] + 4, sho[0] + 4 + paw, Y - 2, 1.8, 1.3, W1);
    p.outline(P1); const ty = ny + 2; for (const [i, j, c] of [[-4, 2, B4], [-3, 1, B5], [-3, 0, B5], [-2, -1, B5], [-2, -2, B4], [-5, 2, P1], [-1, -2, P1], [-1, -1, P1]]) p.px(nx + i, ty + j, c);
    p.rect(Math.round(hx + 2), Math.round(hy) - 2, 2, 1, mad > .5 ? C.F2 : B4); if (wind && k > .15) { const g = Math.min(1, k * 1.3); for (let i = 0; i < 3; i++) { p.px(nx + 4 + i * 2 + g * 3, ny + i - 1, B3); p.px(nx + 5 + i * 2 + g * 3, ny - i, B4); } }
  },
};
/** Leží na boku: trup u země, nohy natažené, hlava položená. */
function lying(p, kind) {
  const [L, H, coat, head, leg, belly] = { srnec: [20, 9, [W2, W3, W4], 7, 13, B3], bilyjelen: [26, 11, [B2, B4, B5], 9, 16, B3], kanec: [26, 13, [W1, W2, W3], 12, 8, W1], zajic: [10, 6, [W2, W3, W4], 4, 5, B3], bazant: [9, 6, [P3, S1, W4], 3, 3, W5] }[kind], x0 = X - L / 2, x1 = X + L / 2, y = Y - H / 2;
  for (const [x, k, up] of [[x0 + 1, -.8, 2], [x0 + 1, -1, 0], [x1 - 2, .55, -1], [x1 - 1, .9, 1]]) { const kx = x + leg * k * .5, ex = x + leg * k; p.limb(x, y + 1, kx, Y - 3 - up, 1.9, 1.2, coat[up ? 0 : 1]); p.limb(kx, Y - 3 - up, ex, Y - 1 - Math.max(0, up), 1.2, .9, coat[up ? 0 : 1]); p.rect(Math.round(ex) - 1, Math.round(Y - 1 - Math.max(0, up)) - 1, 2, 2, P2); }
  p.limb(x0, y + .5, x1, y + .5, H / 2 + .4, H / 2, coat[1]); p.limb(x0, y - H / 2 + 1.5, x1 - 2, y - H / 2 + 1.5, 1.2, 1, coat[2]); p.limb(x0 + 2, Y - 1, x1 - 1, Y - 1, 1.2, 1, belly);
  const hx = x1 + head * .8, hy = Y - 5; p.limb(x1 - 1, y - 1, hx, hy, H / 2.6, 2.6, kind === 'bazant' ? V3 : coat[1]); p.limb(hx, hy, hx + head * .7, Y - 3, 2.2, 1.3, kind === 'bazant' ? V3 : coat[1]);
  if (kind === 'zajic') { p.limb(hx - 1, hy - 1, hx - 7, hy - 4, 1.2, 1, W4); p.disc(x0 - 3, y, 1.8, B5); } if (kind === 'srnec') antlers(p, hx - 1, hy - 1, false, W2, W4); if (kind === 'bilyjelen') antlers(p, hx - 1, hy - 1, true, B3, B5);
  if (kind === 'bazant') { p.poly([[x0, y - 2], [x0, y + 2], [x0 - 16, Y - 1], [x0 - 16, Y - 2]], W4); for (let i = 3; i < 15; i += 3) p.px(x0 - i, mix(y, Y - 2, i / 16), W1); }
  p.outline(P1); if (kind === 'kanec') { p.line(hx + 6, hy - 1, hx + 7, hy - 4, B5); p.rect(Math.round(hx + 9), hy, 2, 3, S1); } p.line(Math.round(hx) + 1, hy - 1, Math.round(hx) + 2, hy - 1, P1);
}
export const BEASTS = Object.keys(DRAW);
export function drawBeast(kind, v) {
  buf.clear(); if (v.anim === 'dead') lying(buf, kind); else DRAW[kind](buf, { seed: 0, stride: 0, ...v }); return { buf, ox: X, oy: Y };
}
