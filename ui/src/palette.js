// Barvy bere výhradně z palety grafiky; tady se jen přiřazují rolím v rozhraní.
import { RAMPS } from '../../art/palette.js';
export const W = 480, H = 270;
const { stin: P, medenka: V, drevo: D, kost: B, ohen: F, rumelka: R, voda: A, cizi: X } = RAMPS;
export const PAL = {
  ink: P[0],
  wall: [P[0], P[1], P[1], P[2], P[3], D[2], D[3], D[4]], // zeď v menu: teplé světlo lucerny
  lamp: { frame: D[1], rim: D[3], fire: F },
  stone: [P[0], P[1], V[0], V[1], V[2], V[3], V[4], V[5]], // od stínu po místo, kam dopadá světlo
  water: [P[0], P[0], V[0], A[0], A[1], A[2], A[3], B[4]],
  text: [B[0], B[1], B[2], B[4]],
  cloth: [P[2], R[0], R[1], R[1], R[2]],
  hemp: [D[1], D[2], D[3], D[4]],
  lid: [P[1], P[2], P[4]], wood: D, sack: [B[0], P[4], B[1]], thoughts: A[2],
  thread: B[2], guard: [A[0], A[2]], rain: A[0], ring: [P[2], P[3], P[4], B[1]], magic: X, spark: F[3],
};
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => 1 - (1 - clamp(t)) ** 3;
// blíží se k cíli stejně rychle při 30 i 144 fps
export const toward = (v, target, speed, dt) => lerp(target, v, Math.exp(-speed * dt));
export const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
/** Průhlednost v paletě není; místo ní se pixely prolínají rastrem. */
export const dither = (x, y, a) => a >= 1 || BAYER[(y & 3) * 4 + (x & 3)] < a;
