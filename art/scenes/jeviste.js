// Jeviště na Velkém trhu a Kámen prvního jména. Svět 960 px, zem 224, hraje se mezi 240 a 720.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { LAYER } from '../light.js';
import { timber } from '../houses.js';
import { backRow } from './city/kit.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F2, F3, F4, R1, R2, R3, A1, A2, A3, D1 } = C;
export const W = 960, G = 224, BOARD = 40, CLOTH = { x0: 384, x1: 576, y0: 44, y1: 132 }, LAMPS = [{ x: 262, y: 118 }, { x: 366, y: 62 }, { x: 594, y: 62 }, { x: 698, y: 118 }];
export const buildHouses = () => backRow(W, [[10, 5], [120, 12], [236, 31], [640, 8], [752, 22], [858, 40]], { lean: 0 });

/** Bednění kolem prken: nízká stěna, za kterou stojí diváci, a nad ní trámy s oponou. */
export function buildBoards() {
  const p = new Pix(W, 270); // sukno kolem jeviště: tmavé, aby na něm byl herec i hrdina dobře vidět
  for (let x = 196; x < 764; x++) for (let y = G - BOARD; y < G; y++) { const u = (x - 196) % 71 / 71, sag = 9 + Math.sin(u * Math.PI) * 9, j = y - G + BOARD, f = Math.sin(x * .42 + Math.sin(x * .09) * 2); p.px(x, y, j < sag ? (j > sag - 2 ? W5 : f > .3 ? V3 : V2) : f > .75 ? P3 : f > -.5 ? P2 : P1); }
  for (let x = 196; x <= 764; x += 71) { p.disc(x, G - BOARD + 9, 3, W5); p.line(x, G - BOARD + 12, x, G - BOARD + 19, W4); }
  p.rect(194, G - BOARD - 3, 572, 4, W3); p.rect(194, G - BOARD - 3, 572, 1, W5); p.rect(194, G - BOARD + 1, 572, 2, P1); p.rect(196, G - 2, 568, 2, P1);
  for (const x of [196, 758]) timber(p, x, 92, x, G, 7);
  return p;
}
export function buildFrame() { // oblouk z trámů, na kterém visí malované plátno
  const p = new Pix(W, 270); for (const x of [358, 602]) { timber(p, x, 30, x, G, 7); p.line(x + (x < 480 ? 4 : -4), 56, x + (x < 480 ? 22 : -22), 36, W2, 3); } timber(p, 350, 34, 610, 34, 7); p.rect(350, 29, 261, 1, W5); for (let x = 366; x < 600; x += 18) { p.disc(x, 41, 2, W4); p.line(x, 42, x, 46, W5); } return p;
}
export function buildPlanks() { // podlaha: prkna do dálky, křídové značky, kde má kdo stát
  const p = new Pix(W, 270), r = rng(11);
  for (let y = G; y < 270; y++) for (let x = 0; x < W; x++) { const d = y - G, row = d < 3 ? 0 : d < 9 ? 1 : d < 18 ? 2 : d < 30 ? 3 : 4, edge = [0, 3, 9, 18, 30].includes(d), stage = x > 204 && x < 756, seam = (x + row * 57) % 118 === 0; p.px(x, y, !stage ? (edge || (x + row * 23) % 34 < 1 ? P2 : (x * 3 + y * 7) % 23 < 2 ? P5 : row > 2 ? P3 : P4) : edge ? (d ? W1 : W5) : seam ? P2 : (x * 5 + row * 31 + (y & 1)) % 41 < 9 ? W4 : row > 2 ? W2 : W3); }
  for (let i = 0; i < 90; i++) { const x = 210 + r() * 540, y = G + 2 + r() * 38; p.rect(x, y, 2 + r() * 7, 1, r() > .5 ? W4 : W1); }
  for (const x of [330, 600]) for (let i = -5; i <= 5; i++) { p.px(x + i, G + 13 + i * .5, B4); p.px(x + i, G + 13 - i * .5, B4); }
  for (const x of [205, 754]) p.rect(x, G, 2, 46, P1);
  return p;
}
/** Malované plátno za jevištěm. act 1 až 3, close 0..1 = jak moc je zatažená opona. */
export function drawCloth(put, t, act, close) {
  const { x0, x1, y0, y1 } = CLOTH, w = x1 - x0, mid = (x0 + x1) / 2;
  for (let x = x0; x < x1; x++) { const sway = Math.round(Math.sin(t * .9 + x * .03) * 1.2), side = Math.min(x - x0, x1 - 1 - x), covered = side < 15 + close * (w / 2 - 14);
    for (let y = y0; y < y1 + (covered ? 8 : 0); y++) {
      const X = x - x0, Y = y - y0; let c;
      if (covered) { const f = Math.sin(X * .55 + Math.sin(t * 2 + Y * .05) * (close > 0 && close < 1 ? 1.4 : .3)); c = Y > y1 - y0 + 4 ? W5 : f > .55 ? V4 : f > -.3 ? V3 : f > -.8 ? V2 : P2; }
      else if (act === 1) { const hill = 58 + Math.sin(X * .05) * 5, bell = Math.abs(X - 96) < 7 + Math.max(0, (Y - 22) / 26) ** 2 * 12 && Y > 22 && Y < 50; c = bell ? (X < 90 ? W5 : X > 104 ? W3 : W4) : Math.abs(X - 96) < 2 && Y <= 22 ? P3 : Y > hill + 10 ? ((X + 4) % 12 < 2 ? W1 : W3) : Y > hill ? V3 : (X - 150) ** 2 + (Y - 18) ** 2 < 80 ? B5 : (Y * 3 + X) % 19 < 2 ? A3 : A2; }
      else if (act === 2) { const u = ((X + 6) % 30) - 15, hole = Y > 30 && Math.abs(u) < 9 && (Y > 42 || u * u + (Y - 42) ** 2 < 80); c = hole ? P2 : Y > 74 ? W5 : Y < 8 + (Math.floor(X / 9) & 1) * 5 ? A2 : (Y % 9 === 0 || (X + Math.floor(Y / 9) * 7) % 15 === 0) ? B1 : B2; }
      else { const seam = X % 48 === 0 || Y === 44; c = seam ? B2 : X > 120 && X < 142 && Y > 20 && Y < 36 ? (X === 121 || X === 141 || Y === 21 || Y === 35 ? W2 : B3) : (X + Y * 5) % 37 === 0 ? B3 : B4; if (Math.abs(X - 84) < 20 && Y > 52 && Y < 64 && (Y - 52) % 5 === 0) c = B1; }   // třetí dějství nikdo nenamaloval
      put(x, y + sway, c, LAYER.BACK);
    } }
  if (close > 0) for (const s of [-1, 1]) { const x = mid + s * (w / 2 - 14) * (1 - close); for (let y = y0; y < y1 + 8; y++) put(Math.round(x), y, W5, LAYER.BACK); }
}
/** Praporky v davu: k = kolik jich je hrdinových (0..1). Rumělka patří hrdinovi, okr Pověstovi. */
const FLAGS = [304, 331, 355, 380, 405, 431, 458, 502, 525, 547, 570, 594, 619, 661, 682, 704], ORDER = [7, 2, 12, 5, 9, 0, 14, 4, 10, 1, 13, 6, 11, 3, 15, 8];
export function drawFlags(put, t, k, cheer = 0) {
  const red = Math.round(k * FLAGS.length);
  FLAGS.forEach((x, i) => { const mine = ORDER[i] < red, [hi, mid, lo] = mine ? [R3, R2, R1] : [B4, W5, W4], lift = (i % 3) * 4 + Math.max(0, Math.sin(t * 7 + i * 1.9)) * (2 + cheer * 5), X = Math.round(x + Math.sin(t * 1.7 + i) * 1.5), Y = Math.round(G - 92 - lift);
    for (let j = 0; j < 26; j++) put(X, Y + j, j & 1 ? W2 : W3, LAYER.CROWD); for (let a = 0; a < 14; a++) { const o = Math.round(Math.sin(t * 8 - a * .6 + i) * a * .14), h = 9 - Math.abs(a - 5) * .2 - (a > 9 ? (a - 9) * 1.4 : 0); for (let b = 0; b < h; b++) put(X + 1 + a, Y + b + o, b < 1 ? hi : b > h - 3 ? lo : mid, LAYER.CROWD); } });
}
const LETTERS = [[0, 5], [7, 9], [18, 4], [24, 8], [1, 7], [10, 5], [17, 9], [3, 6], [11, 10]];
/** Kámen prvního jména. x, y = pata; mark = '' | 'jmeno' | 'spolu' | 'prazdny', write 0..1 = kolik písma už je vidět, glow = jak moc dav fandí hrdinovi. */
export function drawNameStone(put, x, y, { mark = '', write = 1, glow = 0, t = 0 } = {}, layer = LAYER.NEAR) {
  const H = 74, half = j => j < 12 ? Math.sqrt(1 - ((12 - j) / 12) ** 2) * 19 : 19 + (j - 12) * .07;
  for (let j = 0; j < H; j++) { const w = half(j); for (let i = -Math.ceil(w); i <= w; i++) { const e = Math.abs(i) > w - 1.2, vein = Math.abs(i - Math.sin(j * .14) * 7 - 3) < .8 && j > 20; put(x + i, y - H + j, e ? P1 : i < -w + 4 ? B4 : i > w - 4 ? B1 : vein ? B3 : (i * 5 + j * 3) % 29 === 0 ? B1 : B2, layer); } }
  for (let j = 0; j < 7; j++) for (let i = -25; i <= 25; i++) put(x + i, y - 7 + j, j === 0 ? B3 : j === 6 || Math.abs(i) === 25 ? P1 : (i + 30 + (j > 3 ? 6 : 0)) % 13 === 0 ? P2 : P4, layer);
  const shine = (t * 22) % 130 - 20; for (let j = 14; j < 62; j++) { const i = Math.round(shine - j * .5); if (Math.abs(i) < 16) put(x + i, y - H + j, B4, layer); }
  const cut = (a, b, n) => { for (let i = 0; i < n; i++) { const X = x - 13 + a + i; if (X > x + 13) return; put(X, y - H + b, i % 3 === 1 ? P2 : P1, layer); put(X, y - H + b + 2, i % 2 ? P2 : B2, layer); put(X, y - H + b + 3, B4, layer); } };
  if (mark === 'jmeno' || mark === 'spolu') { const all = LETTERS.length * write; LETTERS.slice(0, Math.ceil(all)).forEach(([a, n], i) => cut(a, 18 + Math.floor(i / 4) * 9 + (i > 6 ? 0 : 0), Math.round(n * Math.min(1, all - i)))); }
  if (mark === 'spolu') for (let i = -8; i < 9; i++) if (i % 4) put(x + i, y - 20, P1, layer);
  if (mark === 'prazdny') for (const [i, c, c2] of [[-30, W5, B5], [-26, D1, B4], [31, W5, B4], [27, A3, B5]]) { for (let j = 0; j < 7; j++) put(x + i, y - j, V3, layer); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + i + a, y - 8 + b, a || b ? c : c2, layer); }
  if (glow > 0) for (let i = 0; i < 9; i++) { const u = (t * .5 + i / 9) % 1, a = i * 2.3; if (i / 9 < glow) { put(Math.round(x + Math.sin(a + t) * 20), Math.round(y - 12 - u * 72), i & 1 ? F3 : F4, LAYER.RAW); } }
}
/** Dřevěné pódium a plakát, které po finále zůstanou na trhu. */
export function drawPoster(put, x, y, who = 0) { for (let j = 0; j < 46; j++) { put(x - 14, y - j, W2); put(x - 13, y - j, W4); put(x + 13, y - j, W3); put(x + 14, y - j, W1); } for (let j = 0; j < 34; j++) for (let i = -11; i <= 11; i++) { const e = Math.abs(i) === 11 || j === 0 || j === 33; put(x + i, y - 46 + j, e ? W2 : j > 5 && j < 9 && Math.abs(i) < 8 ? P3 : j > 24 && j % 3 === 0 && Math.abs(i) < 7 + (j % 2) ? B1 : (i - (who ? 4 : 0)) ** 2 + (j - 16) ** 2 < 22 ? (who ? R2 : P4) : who && (i + 5) ** 2 + (j - 16) ** 2 < 22 ? W4 : (i + j) % 11 === 0 ? B3 : B4); } }
/** Světla rampy u nohou diváků. */
export function drawFootlight(put, x, y, t) { for (let j = 0; j < 8; j++) { const w = 7 - j * .5; for (let i = -Math.round(w); i <= w; i++) put(x + i, y - j, Math.abs(i) > w - 1 || j === 0 ? P1 : j > 5 ? W5 : i < 0 ? W4 : W3, LAYER.RAW); } const f = Math.round(Math.sin(t * 9 + x)); for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + j < 5) put(x + i, y - 9 - j + (f > 0 ? 0 : 1), j < 2 ? F3 : F4, LAYER.RAW); }
