// Burza u Vah: síň, kde každý podnik visí jako závaží na laně. Čím dražší, tím výš. Jen barvy palety.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
const { P1, P2, P3, P4, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F2, F3, F4, A1, A2, A3, R2, R3, S2 } = C;
export const LANES = [62, 128, 194, 260, 326, 392], TOP = 44, LOW = 168, FLOOR = 214;

export function buildHall() {
  const p = new Pix(481, 271), r = rng(91);
  // kvádry stěny; u stropu tmavnou
  for (let y = 0; y < FLOOR; y += 18) for (let x = -((y / 18) % 2) * 17; x < 481; x += 34) { const k = r(); for (let j = 0; j < 18; j++) for (let i = 0; i < 34; i++) p.px(x + i, y + j, j === 17 || i === 33 ? P1 : j === 0 ? (y < 40 ? P3 : B1) : k > .8 && y > 30 ? P4 : y < 28 ? P2 : P3); }
  // tabule: tmavá břidlice za lany, každá deska jinak ulomená
  for (const x of LANES) { const top = i => 54 + Math.round(Math.sin(i * .3 + x) * 2 + Math.sin(i * .9 + x) * 1.2), end = i => 184 + Math.round(Math.sin(i * .24 + x * 2) * 2.4); for (let i = -28; i < 28; i++) { for (let y = top(i); y < end(i); y++) p.px(x + i, y, y === top(i) ? V3 : i === -28 ? V2 : i === 27 || y === end(i) - 1 ? P1 : r() < .02 ? V2 : V1); } p.line(x - 26, 118, x + 25, 118, V2); }
  // sloupy po stranách, mezi nimi trám s kladkami
  for (const x of [14, 466]) for (let y = 0; y < FLOOR; y++) { const w = y < 14 ? 18 - (y >> 1) : y > FLOOR - 14 ? 11 + (y - FLOOR + 14 >> 1) : 11; for (let i = -w; i <= w; i++) p.px(x + i, y, Math.abs(i) === w ? P1 : i < -w + 4 ? B3 : i > w - 5 ? P4 : (i + 40) % 5 === 0 ? B1 : B2); }
  for (let x = 25; x < 456; x++) { const o = Math.round(Math.sin(x * .014) * 1.6); p.rect(x, 18 + o, 1, 14, W2); p.rect(x, 18 + o, 1, 2, W4); p.rect(x, 23 + o, 1, 1, Math.sin(x * .17) > .3 ? W1 : W3); p.rect(x, 31 + o, 1, 2, P1); }
  for (const x of LANES) { p.disc(x, 34, 8, P1); p.disc(x, 34, 6.6, W5); p.disc(x, 34, 4, W3); p.disc(x, 34, 1.6, P1); p.rect(x - 2, 20, 5, 9, B1); p.rect(x - 2, 20, 2, 9, B3); }
  // podlaha z leštěného kamene
  for (let y = FLOOR; y < 271; y++) for (let x = 0; x < 481; x++) { const d = (y - FLOOR + 6) * .9, u = (x - 240) / d, k = Math.floor(u * 2.2 + 40) + Math.floor(Math.log(d) * 4.4); p.px(x, y, y === FLOOR ? P1 : y === FLOOR + 1 ? B3 : k % 2 ? B1 : P4); }
  return p;
}

/** Závaží podle podniku, 34 x 30: cívka, sůl, krumpáč v rudě, komín, člun, rakev. */
const icons = {};
export function firmPix(id) {
  if (icons[id]) return icons[id]; const p = icons[id] = new Pix(38, 34);
  if (id === 'nit') { p.rect(9, 5, 20, 4, W4); p.rect(9, 25, 20, 4, W3); p.rect(12, 9, 14, 16, A2); for (let y = 10; y < 25; y += 3) p.line(12, y + 1, 25, y, A3); p.rect(23, 9, 3, 16, A1); p.rect(10, 5, 18, 1, W5); p.line(26, 20, 33, 27, A3); }
  if (id === 'vozka') { p.poly([[10, 11], [15, 5], [23, 5], [28, 11], [30, 27], [8, 27]], B3); p.poly([[10, 11], [15, 5], [18, 6], [13, 27], [8, 27]], B4); p.poly([[25, 9], [28, 11], [30, 27], [24, 27]], B2); p.line(13, 8, 25, 8, W3, 2); p.disc(19, 18, 5, W3); p.disc(19, 18, 3.4, B3); for (const [a, b] of [[14, 18], [24, 18], [19, 13], [19, 23]]) p.line(19, 18, a, b, W3); }
  if (id === 'dul') { p.poly([[6, 27], [9, 14], [17, 8], [28, 12], [32, 27]], B1); p.poly([[9, 14], [17, 8], [19, 16], [11, 22]], B2); p.poly([[28, 12], [32, 27], [22, 27], [23, 17]], P3); for (const [x, y] of [[14, 22], [21, 14], [26, 22], [18, 25]]) { p.rect(x, y, 3, 3, A2); p.px(x, y, A3); } p.line(11, 27, 27, 5, W4, 2); p.line(19, 3, 32, 11, B4, 3); }
  if (id === 'hut') { p.poly([[10, 28], [13, 10], [25, 10], [28, 28]], S2); p.poly([[23, 10], [25, 10], [28, 28], [23, 28]], P3); for (let y = 13; y < 27; y += 4) p.line(11, y, 26, y, P3); p.rect(11, 6, 16, 4, B1); p.rect(11, 6, 16, 1, B3); p.rect(15, 21, 8, 7, P1); p.rect(16, 23, 6, 5, F2); p.rect(17, 25, 4, 3, F3); }
  if (id === 'lod') { p.poly([[4, 16], [34, 15], [28, 27], [10, 27]], W3); p.line(5, 17, 33, 16, W5, 2); p.line(8, 22, 30, 22, W2); p.line(18, 4, 18, 16, W4, 2); p.poly([[20, 4], [30, 13], [20, 14]], B4); p.poly([[16, 6], [9, 13], [16, 14]], B3); }
  if (id === 'rakev') { p.poly([[14, 4], [24, 4], [29, 12], [25, 30], [13, 30], [9, 12]], W2); p.poly([[14, 4], [18, 4], [16, 30], [13, 30], [9, 12]], W3); p.rect(18, 9, 3, 15, B3); p.rect(14, 13, 11, 3, B3); }
  p.outline(P1); return p;
}

/** Lano s podnikem. y = kde visí, history = výšky za poslední dny, n = kolik na něm má hrdina (minus = sázka na pád). */
export function drawLane(easel, i, id, { y, t, history, n, on, jolt = 0 }) {
  const x = LANES[i], sway = Math.sin(t * 1.1 + i * 2) * (on ? 1.6 : .8) + Math.sin(t * 22) * jolt * 2, X = x + sway, pix = firmPix(id);
  const step = 48 / Math.max(1, history.length - 1); history.forEach((h, k) => { if (!k) return; const a = x - 24 + (k - 1) * step, b = x - 24 + k * step; easel.seg(a, history[k - 1], b, h, k === history.length - 1 ? B5 : B2, 3); easel.put(b, h - 1, k === history.length - 1 ? B5 : B2, 3); });
  easel.seg(x, 41, X, y - 14, P1, 1); easel.seg(x + 1, 41, X + 1, y - 14, W5, 1); for (let q = 46; q < y - 16; q += 4) easel.put(x + 1 + sway * (q - 41) / (y - 55 || 1), q, W3, 1);
  easel.blit(pix, X - 19, y - 16, { depth: on ? 3 : 1 });
  // hrdinovo je na červené niti: mosazná závažíčka pod podílem, u sázky na pád kameny, které ho tahají dolů
  const m = Math.abs(n); if (!m) return;
  easel.seg(X, y + 13, X, y + 19 + Math.ceil(m / 5) * 9, R3, 3);
  for (let k = 0; k < m; k++) { const row = Math.floor(k / 5), a = X + (k % 5 - (Math.min(5, m - row * 5) - 1) / 2) * 8, b = y + 21 + row * 9; if (n > 0) { easel.box(a - 3, b, 7, 6, P1, 3); easel.box(a - 2, b + 1, 5, 4, W4, 3); easel.box(a - 2, b + 1, 2, 3, F4, 3); easel.box(a - 1, b - 1, 3, 1, W5, 3); } else { easel.disc(Math.round(a), b + 2, 3, P1, 3); easel.disc(Math.round(a), b + 2, 2, B1, 3); easel.put(a - 1, b + 1, B4, 3); } }
}
