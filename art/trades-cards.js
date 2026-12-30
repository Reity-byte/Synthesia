// Karetní stůl v Domě Sedmi: loď na suchu, za oknem voda pod mosty. A karty, které jde přečíst na první pohled.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
const { P1, P2, P3, P4, V1, V2, V3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, F1, F2, F3, F4 } = C;
export const LAMPS = [[96, 46], [384, 46]];

export function buildCardRoom() {
  const p = new Pix(481, 271), r = rng(17);
  for (let y = 0; y < 180; y++) for (let x = 0; x < 481; x++) { const n = Math.floor(x / 23), g = (x * 7 + n * 5) % 9 === 0 && Math.sin(y * .035 + x * 1.7) > .1; p.px(x, y, x % 23 === 0 ? P1 : x % 23 === 1 ? W2 : g ? (n % 3 ? W1 : P2) : n % 3 ? P2 : W1); }
  // kulaté okno: voda a světla z druhého břehu
  for (const cx of [58, 422]) { p.disc(cx, 98, 33, P1); p.disc(cx, 98, 31, W3); p.disc(cx, 98, 27, P1); p.disc(cx, 98, 26, A1); for (let i = 0; i < 40; i++) { const a = r() * 44 - 22, b = r() * 22; if (a * a + b * b < 560) p.rect(cx + a, 98 + b, 3 + r() * 5, 1, b < 6 ? F2 : A2); } for (let i = -20; i < 20; i += 7) { p.rect(cx + i, 88 - (i * i % 9), 5, 11 + (i * i % 9), P2); p.rect(cx + i + 2, 91, 1, 2, F3); } p.line(cx, 72, cx, 124, W2, 3); p.line(cx - 26, 98, cx + 26, 98, W2, 3); }
  // závěs za protihráčem, sedm nití se sedmi kostkami
  for (let x = 140; x < 341; x++) { const f = Math.sin(x * .19) + Math.sin(x * .07 + 1) * .6, end = 176; for (let y = 8 + Math.round(Math.abs(Math.sin((x - 140) * .063)) * 7); y < end; y++) p.px(x, y, f > .9 ? P4 : f < -.7 ? P1 : P3); }
  for (let i = 0; i < 7; i++) { const x = 156 + i * 28, l = 16 + (i * 5 % 4) * 7; p.line(x, 0, x, l, W5); p.rect(x - 3, l, 7, 7, B4); p.rect(x - 3, l + 6, 7, 1, B2); for (let k = 0; k <= i % 6; k++) p.px(x - 2 + k % 3 * 2, l + 1 + Math.floor(k / 3) * 3, P1); }
  // stůl z lodních dveří, uprostřed ošoupané plátno
  for (let x = 0; x < 481; x++) { const e = 164 + Math.round(((x - 240) / 240) ** 2 * 22); p.px(x, e - 1, P1); p.rect(x, e, 1, 4, W5); for (let y = e + 4; y < 271; y++) p.px(x, y, (x + Math.round((y - 200) * (x - 240) * .003)) % 46 < 1 ? P1 : Math.sin(x * .3 + Math.sin(y * .1)) > .9 ? W2 : W3); }
  for (let y = 178; y < 271; y++) for (let x = 40; x < 441; x++) { const e = ((x - 240) / 196) ** 4 + ((y - 226) / 47) ** 4 + Math.sin(x * .12) * .04; if (e < 1) p.px(x, y, e > .93 ? W5 : e > .87 ? V3 : r() < .03 ? V1 : V2); }
  for (const [x, y] of [[92, 190], [404, 244]]) for (let a = 0; a < 50; a++) p.px(x + Math.cos(a / 8) * 13, y + Math.sin(a / 8) * 5, V1);
  return p;
}

const PIP = [[[0, 0]], [[0, -1], [0, 1]], [[0, -1], [0, 0], [0, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]];
/** Karta 34 x 48: tolik zvonků, kolik platí. n = null je rub. Růžky jsou ohnuté, každá trochu jinak. */
export function drawCard(easel, x, y, n, { tilt = 0, seed = 0 } = {}) {
  const p = new Pix(76, 76), c = Math.cos(tilt), s = Math.sin(tilt), at = (u, v) => [38 + u * c - v * s, 38 + u * s + v * c], edge = [[-16, -21], [-13, -24], [13, -24], [16, -22], [17, 21], [13, 24], [-14, 24], [-17, 21]].map(([u, v], i) => at(u, v + (i === seed % 8 ? 2 : 0)));
  p.poly(edge, n === null ? P3 : B4); 
  if (n === null) { for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { const [a, b] = at(i * 6, j * 6.4); p.rect(Math.round(a) - 1, Math.round(b) - 1, 3, 3, (i + j) % 2 ? W4 : W5); } }
  else { p.line(...at(-13, -21), ...at(12, -21), B5); p.line(...at(16, -18), ...at(16, 19), B2); for (const [u, v] of PIP[n - 1]) { const [a, b] = at(u * 9.5, v * 14).map(Math.round), col = n >= 7 ? [F1, F2] : n <= 3 ? [B1, B2] : [W2, W4]; p.poly([[a - 1, b - 5], [a + 2, b - 5], [a + 4, b + 2], [a + 5, b + 4], [a - 4, b + 4], [a - 3, b + 2]], col[0]); p.rect(a - 1, b - 3, 1, 5, col[1]); p.rect(a, b + 4, 2, 2, col[0]); } }
  p.outline(P1); p.blit(easel.fb, Math.round(x) - 38, Math.round(y) - 38, false, 3, easel.depth);
}
