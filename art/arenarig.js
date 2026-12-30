// Společné kosti bojovníků z městského kolbiště: póza podle stavu, končetiny, plátování, deska a řetěz.
import { C } from './palette.js';
import { ik, foot, TAU } from './rig.js';
import { track, flinch } from './motion.js';
const { P1, B1, B2, B3, B4, B5 } = C;
export const R = Math.round, wave = (t, f) => Math.sin(t * f), pained = v => v.anim === 'hurt' || (v.flinch ?? 0) > .3;

/**
 * Póza podle stavu. base = úplná póza v klidu; S = { idle(v), kryt, air, hurt, stagger(w), dead } a T = tabulka útoků pro track().
 * T.jmeno.from = z jaké pózy další rána vychází (druhá a třetí rána v řadě).
 */
export function poser(base, S, T, { stride = 38, step = 8, dash = 11, lift = 5 } = {}) {
  return v => {
    const c = (v.stride || 0) / stride, I = { ...base, ...S.idle?.(v) }, at = o => ({ ...I, ...o });
    if (T[v.anim]) { const m = T[v.anim]; const q = track(m.from ?? I, m, v); return m.live && v.phase === 'active' ? { ...q, ...m.live(v) } : q; }
    switch (v.anim) {
      case 'walk': case 'run': { const r = v.anim === 'run', a = r ? dash : step; return at({ hy: I.hy + Math.abs(Math.sin(c * TAU)) * 1.5, lean: I.lean + (r ? 5 : 2), f: foot(c, a, r ? lift + 2 : lift, r ? .46 : .55), b: foot(c + .5, a, r ? lift + 2 : lift, r ? .46 : .55), ...S[v.anim]?.(v, c) }); }
      case 'jump': case 'fall': return at({ hy: I.hy - 3, f: [7, -8], b: [-6, -3], ...S.air });
      case 'kryt': return at(S.kryt);
      case 'hurt': return at({ x: -3, lean: -7, hd: [-2, 0], ...S.hurt });
      case 'stagger': { const w = wave(v.t, 6); return at({ x: w * 2, hy: I.hy + 4, lean: 7 + w * 2, hd: [2, 4], ...S.stagger?.(w) }); }
      case 'dead': return at({ lean: -4, ...S.dead });
    }
    return I;
  };
}
/** Trhnutí po ráně pro libovolnou pózu. */
export const jolt = (q, v) => flinch(q, { ...q, x: q.x - 4, lean: q.lean - 8, hd: [q.hd[0] - 2, q.hd[1] - 1] }, v);
export function bend(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r, r - .5, c1); p.limb(...k, x1, y1, r - .5, Math.max(1, r - 1), c2); return k; }
/** Totéž i s vlastním obrysem: přes tělo a zbraň. */
export function over(p, x0, y0, x1, y1, L, d, r, c1, c2 = c1) { const k = ik(x0, y0, x1, y1, L, L, d); p.limb(x0, y0, ...k, r + 1, r + .5, P1); p.limb(...k, x1, y1, r + .5, Math.max(2, r), P1); p.limb(x0, y0, ...k, r, r - .5, c1); p.limb(...k, x1, y1, r - .5, Math.max(1, r - 1), c2); return k; }
/** Noha v holeni z plechu. */
export function legs(p, x, hy, f, oy, o, { L = 8.5, r = 3.8, cloth, steel = [B1, B2, B4], boot = B1 }) {
  const X = x.ox + f[0], Y = oy + f[1] - 2, k = ik(x.x + o, hy, X, Y, L, L, 1);
  p.limb(x.x + o, hy, ...k, r, r - .5, cloth); p.limb(...k, X, Y, r - .4, r - 1, steel[1]); p.line(k[0] + 1, k[1], X + 1, Y, steel[2]); p.disc(...k, r - .6, steel[1]); p.px(k[0] + 1, k[1] - 1, steel[2]); p.line(k[0] - r + 1, k[1] + 2, k[0] + r - 1, k[1] + 2, steel[0]);
  p.rect(R(X) - 3, R(Y) - 1, 9, 3, boot); p.line(R(X) - 1, R(Y) - 1, R(X) + 4, R(Y) - 1, steel[2]);
}
/** Zakřivený plát: kopule se světlem shora a nýtem. */
export function dome(p, x, y, r, [dark, mid, light, hot]) { p.disc(x, y, r, dark); p.disc(x + .6, y - .8, r - 1, mid); p.disc(x + 1.2, y - r * .4, r * .48, light); if (hot) p.px(x + r * .3, y - r * .6, hot); }
/** Otočená deska: pixel(u -w/2..w/2, v -h/2..h/2) vrací barvu nebo 0. */
export function slab(p, cx, cy, w, h, a, pixel) {
  const co = Math.cos(a), si = Math.sin(a), q = Math.ceil(Math.hypot(w, h) / 2) + 2;
  for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const u = i * co + j * si, v = -i * si + j * co; if (Math.abs(u) > w / 2 + 1 || Math.abs(v) > h / 2 + 1) continue; const c = pixel(u, v); if (c) p.px(cx + i, cy + j, c); }
}
/** Řetěz: články střídavě naležato a na hraně, sag = prověšení. */
export function chain(p, x0, y0, x1, y1, sag = 0, c = [B2, B4]) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, R(d / 4)), at = i => { const k = i / n; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag]; };
  for (let i = 0; i < n; i++) p.line(...at(i), ...at(i + 1), P1, 4);
  for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); if (i & 1) p.line(...a, ...b, c[1]); else { p.line(...a, ...b, c[0], 2); p.px((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, P1); } }
}
export const STEEL = [B1, B2, B4, B5], COPPER = [C.W3, C.W4, C.W5, C.F4], PATINA = [C.V2, C.V4, C.V5, C.V6];
