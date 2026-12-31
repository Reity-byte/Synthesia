// Němá zvonice: kostel zapadlý pod Kamenný kruh. Zvony visí na řetězech a každý má jazyk omotaný hadrem.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { plank } from './rocks.js';
const { P1, P2, P3, P4, P5, W1, W2, W3, W4, B1, B2, B3, B4, B5, A1, D1, F1, F2, F3, X1 } = C;
const FLOOR = 224;

/** Zdivo: řady kvádrů, každý trochu jiný. tones = [spára, stín, tělo, světlo] */
function brick(x, y, bw, bh, [d, l, b, h], s = 0) { const row = Math.floor(y / bh), X = x + (row & 1) * (bw >> 1), n = Math.floor(X / bw), u = ((X % bw) + bw) % bw, v = ((y % bh) + bh) % bh, k = Math.abs(Math.sin(n * 12.9 + row * 78.2 + s) * 437.5) % 1; if (u < 1 || v < 1) return d; if (v < 2 && k > .3) return h; return u > bw - 3 || v > bh - 2 ? l : k < .18 ? l : k > .88 ? h : b; }
/** Zvon s hadrem místo hlasu. */
function mute(p, x, y, s, [c0, c1, c2], rag) {
  const at = (u, n) => [x + u * s, y + n * s], L = [[-10, 0], [-7.6, -4], [-6.5, -13], [-3.5, -17], [3.5, -17], [6.5, -13], [7.6, -4], [10, 0]].map(q => at(...q));
  p.poly(L, c0); p.poly([at(-7.6, -4), at(-6.5, -13), at(-3.5, -17), at(-1, -17), at(-2, 0), at(-10, 0)], c1); p.poly([at(-5.4, -5), at(-4.6, -13), at(-3, -15), at(-3, -5)], c2); p.line(...at(-10, 0), ...at(10, 0), c2, Math.max(1, s * 1.2)); p.line(...at(-7, -6), ...at(7, -6), c0, 1);
  p.limb(...at(0, 0), ...at(0, 4), 1.6 * s, 2.6 * s, rag[0]); p.line(...at(-1, 1), ...at(-1.4, 5), rag[1], 1); p.line(...at(1, 5), ...at(2, 9), rag[0], Math.max(1, s * .6));
}
export function belfry(place) {
  const w = place.width, h = place.height, main = new Pix(w, h), far = new Pix(1500, h), near = new Pix(2300, h), r = rng(77), cw = w >> 4, solid = new Uint8Array(cw * (h >> 4)), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h || solid[(y >> 4) * cw + (x >> 4)];
  for (const [a, b, c, d] of place.rock) for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) solid[y * cw + x] = 1;
  // dálka: zeď s lomenými okny, za kterými není nic
  for (let y = 0; y < h; y++) for (let x = 0; x < far.w; x++) far.px(x, y, brick(x, y, 26, 13, [P2, P2, P3, P3]));
  for (let X = 90; X < far.w; X += 170) for (let y = 48; y < 190; y++) { const half = y < 84 ? Math.sqrt(Math.max(0, 1 - ((84 - y) / 38) ** 1.6)) * 21 : 21; for (let i = -half - 3; i <= half + 3; i++) far.px(X + i, y, Math.abs(i) > half ? P4 : Math.abs(i) < 1.2 || (y - 84) % 34 === 0 ? P4 : y > 150 && Math.sin(i * .5 + y * .2) > .6 ? A1 : P1); }
  // blíž: pilíře s oblouky a zvony mezi nimi
  for (let X = 0, n = 0; X < near.w; X += 230, n++) {
    for (let y = 0; y < h; y++) { const wd = y < 52 ? 14 + (52 - y) * .5 : y > 196 ? 18 : 13; for (let i = -wd; i <= wd; i++) near.px(X + i, y, i < -wd + 2 ? B1 : i > wd - 4 ? P2 : brick(i + 60, y, 15, 16, [P2, P3, P4, P5], n)); }
    for (let a = 0; a <= Math.PI; a += .004) for (let q = 0; q < 10; q++) near.px(X + 115 + Math.cos(a) * (102 + q), 62 - Math.sin(a) * (56 + q), q < 2 ? P5 : q > 8 ? P2 : (a * 14 | 0) % 2 ? P4 : P3);
    const s = [2.4, 1.5, 3, 1.9][n % 4], y = [120, 98, 134, 110][n % 4]; for (let j = 0; j < y - 17 * s; j += 6) { near.rect(X + 114, j, 2, 4, j % 12 ? P5 : W2); near.rect(X + 113, j + 4, 4, 1, P2); } mute(near, X + 115, y, s, [W1, W2, W4], [P5, D1]);
  }
  // síně: dlažba a klenba
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) { const top = !at(x, y - 1), under = !at(x, y + 1), d = y - FLOOR; main.px(x, y, d >= 0 && d < 9 ? d < 1 ? B4 : d < 2 ? B3 : x % 46 < 1 ? P2 : d > 7 ? P3 : (x / 46 | 0) % 3 ? B1 : B2 : under ? B2 : top ? B3 : brick(x, y, 23, 12, d > 0 ? [P1, P2, P3, P3] : [P1, P2, P3, P4], 4)); }
  for (let x = 50; x < w - 40; x += 9 + r() * 20) { if (at(x, 40) || r() < .3) continue; const l = 6 + r() * 30; for (let j = 0; j < l; j++) main.rect(x + Math.sin(j * .2 + x) * 1.5, 32 + j, j < l * .6 ? 3 : 2, 1, x % 3 < 1 ? P5 : x % 3 < 2 ? B1 : D1); }   // cáry ze stropu
  for (const l of place.ledges) { plank(main, l, 3); for (const x of [l.x0 + 6, l.x1 - 10]) { main.rect(x, l.y + 5, 4, FLOOR - l.y - 5, W2); main.rect(x, l.y + 5, 1, FLOOR - l.y - 5, W3); } main.rect(l.x0 + 8, l.y + 24, l.x1 - l.x0 - 16, 3, W1); }
  const lamps = [], candle = (x, y, n) => { main.rect(x - 1, y - n, 4, n, B4); main.rect(x - 1, y - n, 1, n, B3); main.rect(x + 2, y - n + 2, 1, n >> 1, B5); main.rect(x - 3, y - 1, 8, 1, B3); lamps.push([x, y - n - 3]); };
  for (let x = 130; x < w - 160; x += 96 + r() * 70) { const k = 1 + r() * 3 | 0; for (let i = 0; i < k; i++) candle(Math.round(x + i * 7), FLOOR, 5 + (r() * 11 | 0)); }
  for (let x = 250; x < w - 260; x += 310) { for (let j = 0; j < 5; j++) main.line(x + j * 5, FLOOR - 26 + (j & 1) * 3, x + j * 5, FLOOR - 1 - 26 + 14, W3); main.rect(x - 3, FLOOR - 30, 30, 3, W4); main.rect(x - 3, FLOOR - 12, 30, 3, W3); main.rect(x - 2, FLOOR - 9, 3, 9, W2); main.rect(x + 23, FLOOR - 9, 3, 9, W2); }     // lavice, na které si nikdo nesedl
  // schody ven
  const e = place.exits[0].x; for (let i = 0; i < 9; i++) { main.rect(e - 34 - i, FLOOR - 8 - i * 9, 26 - i * 2, 9, i & 1 ? B1 : B2); main.rect(e - 34 - i, FLOOR - 8 - i * 9, 26 - i * 2, 1, B4); }
  // na konci němý zvon, větší než člověk
  const bx = 3300, by = FLOOR - 28; for (const o of [-30, 0, 30]) for (let j = 32; j < by - 66; j += 7) { main.rect(bx + o * (1 - (j - 32) / 160), j, 3, 5, W4); main.rect(bx + o * (1 - (j - 32) / 160) + 1, j + 5, 1, 2, F1); }
  mute(main, bx, by, 4.1, [F1, F2, F3], [B2, B4]); for (let i = 0; i < 26; i++) { const a = -2.7 + i * .09; main.px(bx + Math.cos(a) * 30, by - 28 + Math.sin(a) * 7, i % 3 ? W2 : X1); } main.line(bx + 12, by - 1, bx + 7, by - 21, P1, 2); main.line(bx + 7, by - 21, bx + 14, by - 38, P1);
  return { main, void: P1, lamps, layers: [{ pix: far, k: .3, x: 0, depth: 'FAR' }, { pix: near, k: .6, x: 0, depth: 'NEAR' }], dust: [B3, P5] };
}
