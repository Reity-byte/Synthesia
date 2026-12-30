// Velká huť zevnitř: pec s křídovou čárou, kelímek na řetězu, forma v písku a police, na které leží všechno, co se tu dá mít.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { arch, ashlar, cornice } from '../../art/scenes/city/kit.js';
import { glow } from '../work/smithart.js';
const { P1, P2, P3, P4, B1, B2, B3, B4, B5, W1, W2, W3, W4, W5, F1, F2, F3, F4 } = C, STONE = [P1, P2, P3, P4, B2], BRICK = [P1, W1, W2, W3, W4];

export const FLOOR = 222, FIRE = 78, MOUTH = 74, SHELF = 86, CUP = [196, 138], MOLD = [292, 210], STAND = 404;
export const SLOTS = [...Array(6).keys()].map(i => 160 + i * 28).concat([0, 1, 2].map(i => 356 + i * 34));
/** Výška plamene v peci pro žár 0–1. Křídová čára leží na stejné stupnici. */
export const flameY = heat => FLOOR - 8 - Math.round(heat * 92);

export function buildSmelter() {
  const p = new Pix(481, 271), r = rng(44); ashlar(p, 0, 0, 481, FLOOR, STONE, 12, 13, 30);
  ashlar(p, 8, 0, 148, FLOOR, BRICK, 5, 8, 17); for (let y = 0; y < FLOOR; y++) { p.px(8, y, W4); p.px(147, y, P1); p.px(148, y, P1); if (y & 1) p.px(149, y, P1); }
  cornice(p, 4, 153, 82, BRICK, 6); arch(p, FIRE, MOUTH, 112, BRICK, (x, y) => y > FLOOR - 7 ? W1 : P1, FLOOR);
  for (let i = 0; i < 26; i++) p.disc(FIRE - 33 + r() * 66, FLOOR - 2 - r() * 4, 2, r() > .5 ? P2 : W1);
  for (let y = 0; y < 80; y += 26) { p.rect(6, y + 8, 144, 3, B1); p.rect(6, y + 8, 144, 1, B2); for (let x = 14; x < 148; x += 22) p.px(x, y + 9, B4); }      // obruče komína
  p.rect(146, SHELF, 312, 5, W3); p.rect(146, SHELF, 312, 1, W5); p.rect(146, SHELF + 5, 312, 2, P1); for (const x of [152, 334, 448]) { p.poly([[x, SHELF + 6], [x + 7, SHELF + 6], [x, SHELF + 18]], W2); p.line(x, SHELF + 6, x, SHELF + 18, W4); }
  p.rect(0, 26, 481, 6, W2); p.rect(0, 26, 481, 1, W4); p.rect(0, 32, 481, 1, P1);                // trám, po kterém jezdí řetěz
  for (let y = FLOOR; y < 271; y++) for (let x = 0; x < 481; x++) { const k = (y - FLOOR) / 49, row = Math.floor(Math.sqrt(k) * 5), seam = Math.abs((x - 240) / (1 + k) + row * 17) % 38 < 1; p.px(x, y, y === FLOOR ? B2 : seam || Math.floor(Math.sqrt((y + 1 - FLOOR) / 49) * 5) !== row ? P1 : r() > .96 ? P4 : row & 1 ? P2 : P3); }
  const [mx, my] = MOLD; p.poly([[mx - 34, my + 3], [mx + 34, my + 3], [mx + 39, my + 22], [mx - 39, my + 22]], W2); p.line(mx - 34, my + 3, mx + 34, my + 3, W4); p.line(mx - 39, my + 22, mx + 39, my + 22, P1); for (let i = 0; i < 90; i++) p.px(mx - 31 + r() * 62, my + 4 + r() * 5, r() > .5 ? W5 : W3); for (const s of [-24, 14]) { p.rect(mx + s, my + 11, 10, 2, B1); p.px(mx + s + 1, my + 11, B3); }
  return p;
}
export function drawFire(easel, heat, t, zar) {
  for (let i = -34; i <= 34; i++) {
    const n = Math.sin(t * 7 + i * .55) * .5 + Math.sin(t * 11.3 + i * .27) * .5, k = 1 - Math.abs(i / 35) ** 2.2, h = Math.max(2, (FLOOR - 8 - flameY(heat)) * k * (.86 + n * .14));
    for (let j = 0; j < h; j++) { const u = j / h + Math.abs(i) / 80; easel.put(FIRE + i, FLOOR - 7 - j, u < .22 ? F4 : u < .52 ? F3 : u < .8 ? F2 : F1, 3); }
  }
  if (zar === null) return; const y = flameY(zar);
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) for (const o of [0, 1]) if ((i * 7 + o * 3) % 11) easel.put(FIRE + s * (MOUTH / 2 + 2 + i), y + o + (i > 11 ? 1 : 0), B5, 3);
}
/** Kelímek na řetězu. tilt 0–1 = jak moc se naklání, heat = barva obsahu. */
export function drawCup(easel, x, y, tilt, heat, full) {
  for (let j = 33; j < y - 15; j += 5) { easel.box(x - 1, j, 3, 4, B1, 1); easel.put(x, j + 1, P1, 1); easel.put(x - 1, j, B3, 1); }
  const a = tilt * .95, c = Math.cos(a), s = Math.sin(a), at = (i, j) => [x + i * c - j * s, y + i * s + j * c], colors = glow(heat);
  for (let j = -13; j <= 13; j += .5) { const w = 14 - Math.max(0, j) ** 2 * .035 - (j > 11 ? 3 : 0); for (let i = -w; i <= w; i += .5) { const [X, Y] = at(i, j), rim = j < -10; easel.put(X, Y, Math.abs(i) > w - 1 || j > 12 ? P1 : rim ? full && Math.abs(i) < w - 3 ? colors[1] : B3 : i < -w * .5 ? B3 : i < w * .25 ? B2 : B1, rim && full ? 3 : 1); } }
  for (const q of [-1, 1]) { const [X, Y] = at(q * 14, -9); easel.seg(X, Y, x, y - 18, P1, 1); easel.seg(X, Y - 1, x, y - 19, B2, 1); }
  return at(14, -12);
}
export function drawStream(easel, x, y, to, t) { for (let j = y; j < to; j++) for (let i = -1; i <= 1; i++) easel.put(x + i + Math.sin(j * .3 - t * 20) * .6, j, i ? F3 : F4, 3); }
/** Otevřená forma na prut: kov stoupá k vyryté čáře. level 1 = přesně po čáru. */
export function drawMold(easel, level, tone, line) {
  const [x, y] = MOLD, w = 24, top = y - 22, full = 18; easel.box(x - w - 3, top - 5, w * 2 + 7, 30, P1, 1); easel.box(x - w - 2, top - 4, w * 2 + 5, 28, B1, 1); easel.box(x - w - 2, top - 4, 1, 28, B3, 1); easel.box(x - w - 2, top - 4, 3, 1, B4, 1); easel.box(x + w, top - 4, 3, 1, B4, 1); easel.box(x - w, top - 4, w * 2, 26, P1, 1);
  const h = Math.round(Math.min(1.2, level) * full); for (let j = 0; j < h; j++) easel.box(x - w, y + 1 - j - 1, w * 2, 1, j === h - 1 ? tone[2] : j < h * .35 ? tone[0] : tone[1], 3);
  if (line) for (let i = -w; i < w; i++) if ((i + 40) % 7 < 5) easel.put(x + i, y + 1 - full, B5, 3);
}
