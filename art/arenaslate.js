// Břidlicová tabule nad kolbištěm: co o hrdinovi vědí, nakreslené křídou. Žádná čísla: tenká čárka = všimli si, silná v kroužku = umí to zpaměti.
import { C } from './palette.js';
const { P1, P2, P3, B1, B2, B3, B4, B5, W2, W3, W4, W5, A1 } = C;
/** Pořadí na tabuli: nahoře jak útočí, dole jak se brání. */
export const CELLS = ['mackani', 'tezke', 'vzduch', 'kouzla', 'kryt', 'odraz', 'uskok', 'odstup'];
const man = (x, y, lean = 0) => [[x + lean, y - 9, x + lean, y - 9, 2], [x + lean, y - 6, x, y - 1], [x, y - 1, x - 3, y + 5], [x, y - 1, x + 3, y + 5]];
/** Čáry každého znaku kolem středu buňky: [x0, y0, x1, y1, r?]; r = kolečko. */
const SIGN = {
  mackani: [[-9, 5, -4, -6], [-4, 5, 1, -6], [1, 5, 6, -6], [6, 5, 10, -6]],                                   // pořád stejný škrt
  tezke: [[-7, -7, 7, -7], [-7, -7, -7, -2], [7, -7, 7, -2], [-7, -2, 7, -2], [0, -2, 0, 6], [-4, 6, 4, 6]],     // kladivo
  vzduch: [...man(0, -1), [-9, 7, -6, 3], [9, 7, 6, 3], [-3, 8, 3, 8]],                                       // panáček nad zemí
  kouzla: [[0, 0, 0, 0, 1.4], [0, 0, 0, 0, 4], [0, 0, 0, 0, 7.4], [7, -6, 10, -9]],                              // kruhy zvuku
  kryt: [[-6, -7, 6, -7], [-6, -7, -6, 1], [6, -7, 6, 1], [-6, 1, 0, 7], [6, 1, 0, 7], [0, -7, 0, 7]],            // štít
  odraz: [[-6, -8, -6, 8], [-8, -8, -4, -8], [-8, 8, -4, 8], [9, -7, -3, 0], [-3, 0, 9, 7], [9, 7, 5, 7], [9, 7, 9, 3]],                        // odražená šipka
  uskok: [...man(-5, 1, 2), [1, 2, 3, 2], [5, 2, 7, 2], [9, 2, 11, 2], [11, 2, 8, -1], [11, 2, 8, 5]],             // panáček a čárkovaný skok
  odstup: [[-8, -6, -8, 6], [8, -6, 8, 6], [-5, 0, 5, 0], [-5, 0, -2, -3], [-5, 0, -2, 3], [5, 0, 2, -3], [5, 0, 2, 3]],                       // šipka od kraje ke kraji
};
const rough = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Jeden znak. k = kolik z něj je nakresleno (0..1), level 1 nebo 2. */
export function drawSign(put, habit, x, y, level = 1, k = 1) {
  const lines = SIGN[habit], n = lines.length;
  lines.forEach(([x0, y0, x1, y1, r], i) => {
    const part = Math.max(0, Math.min(1, k * n - i)); if (!part) return;
    const dot = (X, Y, j) => { if (rough(j, i + habit.length) < (level > 1 ? .06 : .2)) return; put(Math.round(x + X), Math.round(y + Y), level > 1 ? B5 : B3); if (level > 1) put(Math.round(x + X), Math.round(y + Y) + 1, B4); };
    if (r) { const m = Math.ceil(r * 7); for (let j = 0; j < m * part; j++) dot(x0 + Math.cos(j / m * 6.283 - 1.5) * r, y0 + Math.sin(j / m * 6.283 - 1.5) * r, j); return; }
    const m = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let j = 0; j <= m * part; j++) dot(x0 + (x1 - x0) * j / m, y0 + (y1 - y0) * j / m, j);
  });
  if (level > 1 && k >= 1) for (let j = 0; j < 84; j++) if (rough(j, 5) > .14) put(Math.round(x + Math.cos(j / 84 * 6.6) * (14.4 + j * .012)), Math.round(y + Math.sin(j / 84 * 6.6) * (12.6 + j * .01)), j % 9 ? B5 : B3);
}
/**
 * Celá tabule na řetězech. levels = { zvyk: 0|1|2 }, fresh = { zvyk: 0..1 } právě se kreslí, hand(x, y) = kde zrovna škrábe křída.
 */
export function drawSlate(put, x, y, w, h, levels, fresh = {}, t = 0) {
  for (const X of [x + 10, x + w - 11]) for (let j = -40; j < 0; j++) { put(X, y + j, j % 4 < 2 ? B1 : B2); if (j % 4 > 1) { put(X - 1, y + j, P2); put(X + 1, y + j, B3); } }
  const chip = (i, j) => i + j < 7 || w - i + j < 5 || i + h - j < 4 || w - i + h - j < 9;
  for (let j = -4; j < h + 4; j++) for (let i = -4; i < w + 4; i++) {
    const inside = i >= 0 && j >= 0 && i < w && j < h; if (inside && !chip(i, j)) { const v = Math.sin(i * .07 + j * .3) + Math.sin(i * .19 - j * .11); put(x + i, y + j, v > 1.55 ? P3 : rough(i * 3 + j * 71, 2) > .985 ? B1 : P2); continue; }
    if (i < -3 || j < -3 || i > w + 2 || j > h + 2) put(x + i, y + j, P1); else put(x + i, y + j, j < 0 ? (j === -3 ? W5 : W4) : i < 0 ? W4 : j >= h ? W2 : i >= w ? W2 : W3);
  }
  for (const [X, Y] of [[-2, -2], [w, -2], [-2, h], [w, h]]) { put(x + X, y + Y, B4); put(x + X + 1, y + Y, B1); }
  CELLS.forEach((id, n) => { const cx = x + 18 + (n % 4) * 36, cy = y + 17 + (n >> 2) * 32, level = levels[id] ?? 0; if (level) drawSign(put, id, cx, cy, level, fresh[id] ?? 1); else if (fresh[id] !== undefined) for (let j = 0; j < 40; j++) if (rough(j, n) > fresh[id]) put(Math.round(cx - 10 + rough(j, 3) * 20), Math.round(cy - 7 + rough(j, 7) * 14), P3); });
  for (let i = 8; i < w - 8; i++) if (rough(i, 9) > .4) put(x + i, y + 33, P3);
}
