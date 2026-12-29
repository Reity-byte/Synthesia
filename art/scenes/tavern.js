// Vnitřek krčmy: lokál, výčep a stůl. Buildery vracejí Pix, hýbe se jen oheň a lidé (game/tavern.js).
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { barrel, stones } from './paint.js';
const { P1, P2, P3, P4, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F1, A2, A3, D2 } = C;
export const TAVERN = { w: 480, h: 270, ground: 216, door: 44, hearth: 136, table: 236, bar: 372, keeper: 410, window: 312, lamps: [[210, 78], [338, 74]] };
const G = TAVERN.ground;

export function buildTavern() {
  const p = new Pix(480, 270), r = rng(88);
  p.rect(0, 0, 480, G, W3); for (let i = 0; i < 900; i++) { const x = r() * 480, y = 36 + r() * 120; p.rect(x, y, 2 + r() * 7, 1, r() > .6 ? W4 : W2); }
  for (let x = 0; x < 480; x++) { const s = 52 + Math.sin(x * .05) * 6 + Math.sin(x * .13) * 4 + Math.max(0, 34 - Math.abs(x - TAVERN.hearth) * .6); for (let y = 30; y < s; y++) if (y < s - 9 || (x + y) % 2) p.px(x, y, W2); }   // očouzený strop
  p.rect(0, 160, 480, 56, W1); for (let x = 0; x < 480; x += 13) { p.rect(x + 1, 163, 11, 53, W2); p.rect(x + 1, 163, 1, 53, W3); if (r() > .5) p.rect(x + 5, 172 + r() * 30, 2, 3, W1); } p.rect(0, 158, 480, 4, W3); p.rect(0, 158, 480, 1, W5); p.rect(0, 162, 480, 1, P1);   // obložení
  // strop a trámy
  p.rect(0, 0, 480, 24, P2); for (let y = 4; y < 24; y += 7) for (let x = 0; x < 480; x++) if ((x * 7 + y * 31) % 83 > 3) p.px(x, y, P1);
  for (let x = 0; x < 480; x++) { const s = Math.round(Math.sin(x * .017) * 2); p.rect(x, 24 + s, 1, 9, W1); p.px(x, 24 + s, W3); p.px(x, 33 + s, P1); }
  for (const x of [84, 186, 288, 468]) { for (let y = 32; y < G; y++) { const o = Math.round(Math.sin(y * .05 + x)); p.rect(x + o, y, 8, 1, W2); p.px(x + o, y, W4); p.px(x + o + 7, y, P2); } p.line(x + 7, 52, x + 25, 34, W1, 4); p.line(x, 52, x - 18, 34, W1, 4); }
  for (let i = 0; i < 7; i++) { const x = 196 + i * 13, h = 8 + i * 5 % 9; p.line(x, 34, x, 34 + h, W1); p.disc(x, 37 + h, 2.6, i % 3 ? V3 : W5); p.disc(x, 41 + h, 2, i % 3 ? V4 : B3); }   // česnek a byliny
  // podlaha
  p.rect(0, G, 480, 54, W1); for (let y = G + 1, k = 0; y < 270; y += 8 + k, k++) { p.rect(0, y, 480, 7 + k, W2); p.rect(0, y, 480, 1, W3); for (let x = (k * 37) % 60; x < 480; x += 70 + (k * 17) % 20) p.rect(x, y, 1, 7 + k, W1); }
  for (let i = 0; i < 90; i++) p.rect(r() * 480, G + 3 + r() * 46, 2 + r() * 4, 1, i % 4 ? W1 : W5);
  // dveře
  p.rect(22, 128, 46, G - 128, P1); p.rect(25, 131, 40, G - 131, W3); for (let x = 25; x < 65; x += 10) { p.rect(x, 131, 1, G - 131, W1); p.rect(x + 1, 131, 1, G - 131, W4); } p.rect(25, 146, 40, 3, B1); p.rect(25, 194, 40, 3, B1); p.disc(59, 176, 2, B3); p.rect(36, 152, 14, 14, P1); p.rect(37, 153, 12, 12, A3); p.rect(42, 153, 1, 12, W2); p.rect(25, G - 2, 40, 2, D2);
  // krb s kotlem
  const h = TAVERN.hearth; p.poly([[h - 24, 34], [h + 24, 34], [h + 36, 132], [h - 36, 132]], V2); stones(p, h - 26, h + 26, 38, 130, 17, [V1, V2, V3], .4); p.rect(h - 40, 130, 80, 6, W4); p.rect(h - 40, 130, 80, 1, W5); p.rect(h - 40, 136, 80, 2, P1);
  stones(p, h - 36, h + 36, 138, G, 5, [V1, V3, V4], .5); p.poly([[h - 24, G], [h - 24, 160], [h - 16, 150], [h + 16, 150], [h + 24, 160], [h + 24, G]], P1); p.rect(h - 26, G - 4, 52, 4, B1);
  p.line(h, 150, h, 172, B1, 2); p.poly([[h - 12, 172], [h + 12, 172], [h + 14, 182], [h + 8, 191], [h - 8, 191], [h - 14, 182]], P2); p.rect(h - 14, 171, 28, 3, B1); p.rect(h - 14, 171, 28, 1, B2);
  for (const [x, c, k] of [[h - 32, B3, 8], [h - 20, W5, 6], [h + 14, V5, 9], [h + 27, B2, 7]]) { p.rect(x, 130 - k, 6, k, c); p.rect(x + 4, 130 - k, 2, k, P3); }
  // okno do ulice
  const w = TAVERN.window; p.rect(w - 19, 92, 40, 42, P1); p.rect(w - 17, 94, 36, 38, A3); for (let y = 0; y < 38; y++) for (let x = 0; x < 36; x++) if ((x + y) % 9 === 0 || (x - y + 90) % 9 === 0) p.px(w - 17 + x, 94 + y, W2); p.rect(w - 22, 132, 46, 4, W4); p.rect(w - 22, 132, 46, 1, W5); p.rect(w - 14, 126, 8, 6, F1); p.disc(w - 11, 124, 4, V4); p.disc(w - 8, 122, 3, V5);
  // police za výčepem
  for (const y of [104, 128]) { p.rect(368, y, 92, 3, W4); p.rect(368, y, 92, 1, W5); p.rect(368, y + 3, 92, 1, P1); }
  for (let i = 0; i < 10; i++) { const x = 371 + i * 9, k = 7 + i * 7 % 5; p.rect(x, 104 - k, 6, k, [B2, V3, W2, A2, B1][i % 5]); p.rect(x, 104 - k, 1, k, [B4, V5, W4, A3, B3][i % 5]); if (i % 3) { p.rect(x, 121, 6, 7, B1); p.rect(x, 121, 2, 7, B3); p.rect(x + 6, 123, 1, 3, B1); } }
  barrel(p, 438, G - 24); barrel(p, 452, G - 47);
  // Zvonův plakát z Ohrady
  p.rect(232, 104, 26, 34, B3); p.rect(232, 104, 26, 1, B5); p.rect(256, 106, 2, 32, B2); p.disc(245, 116, 5, P3); p.rect(239, 121, 12, 7, P3); p.rect(236, 131, 18, 1, P2); p.rect(238, 134, 13, 1, P2); p.disc(245, 105, 1, B1);
  return p;
}
/** Stůl, lavice a výčep stojí před lidmi. */
export function buildTavernFront() {
  const p = new Pix(480, 270), t = TAVERN.table, b = TAVERN.bar;
  p.rect(t - 44, G - 19, 88, 5, W4); p.rect(t - 44, G - 19, 88, 1, W5); p.rect(t - 44, G - 14, 88, 1, P1); for (const x of [t - 36, t + 30]) { p.rect(x, G - 13, 6, 14, W2); p.rect(x, G - 13, 1, 14, W4); } p.rect(t - 30, G - 6, 60, 3, W2);
  for (const x of [t - 26, t - 4, t + 20]) { p.rect(x, G - 26, 6, 7, B1); p.rect(x, G - 26, 2, 7, B3); p.rect(x, G - 27, 6, 2, B5); p.rect(x + 6, G - 24, 1, 3, B1); }
  p.poly([[t + 5, G - 21], [t + 16, G - 21], [t + 14, G - 19], [t + 7, G - 19]], W5);
  p.rect(b, G - 28, 66, 5, W4); p.rect(b, G - 28, 66, 1, W5); p.rect(b, G - 23, 66, 1, P1); p.rect(b + 2, G - 22, 62, 23, W2); for (let x = b + 2; x < b + 64; x += 12) { p.rect(x, G - 22, 1, 23, W1); p.rect(x + 1, G - 22, 1, 23, W3); } p.rect(b + 10, G - 34, 6, 6, B2); p.rect(b + 10, G - 34, 2, 6, B4); p.rect(b + 10, G - 35, 6, 2, B5);
  return p;
}
