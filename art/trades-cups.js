// Stolek pod mostem: oblouk, černá voda se světly z druhého břehu, dvě prkna na sudech. Kelímky a hrášek.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { barrel, crate } from './scenes/paint.js';
const { P1, P2, P3, P4, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, F2, F3 } = C;
export const PLACES = [160, 240, 320], CUP_Y = 232, LANTERN = [118, 40], LEDGE = 116;

export function buildUnderBridge() {
  const p = new Pix(481, 271), r = rng(29);
  // voda a druhý břeh za obloukem
  for (let y = 0; y < 190; y++) for (let x = 0; x < 481; x++) p.px(x, y, y < 74 ? P2 : y < 78 ? P1 : Math.sin(x * .11 + y * 1.9) + Math.sin(x * .043 - y * .8) > 1.35 ? A2 : (y + (x >> 3)) % 9 === 0 ? A1 : V1);
  for (let x = 40; x < 450;) { const w = 14 + r() * 22 | 0, h = 12 + r() * 30 | 0; p.rect(x, 74 - h, w, h, P1); p.poly([[x - 2, 74 - h], [x + w / 2, 66 - h - r() * 8], [x + w + 1, 74 - h]], P1); for (let k = 0; k < 3; k++) if (r() > .35) { const a = x + 3 + r() * (w - 6) | 0, b = 72 - r() * (h - 4) | 0; p.rect(a, b - 2, 2, 3, F3); for (let q = 0; q < 6; q++) p.rect(a - 1 + (q % 2), 84 + q * 7 + (74 - b), 3, 1, F2); } x += w + (r() * 5 | 0); }
  // ochoz podél vody: tudy chodí stráž
  p.rect(0, LEDGE, 481, 74, P2); for (let row = 0, y = LEDGE; y < 190; row++, y += 11) for (let x = -(row % 2) * 13; x < 481; x += 26) { const k = r(); p.rect(x + 1, y + 1, 24, 9, k > .8 ? B1 : k > .3 ? P3 : P2); if (k > .55) p.line(x + 2, y + 1, x + 17, y + 1, P4); } p.rect(0, LEDGE, 481, 3, B1); p.rect(0, LEDGE, 481, 1, B2);
  // klenba mostu, kvádry jdou po oblouku
  for (let y = 0; y < 190; y++) for (let x = 0; x < 481; x++) { const u = (x - 240) / 214, v = (y - 150) / 140, d = Math.hypot(u, Math.min(0, v)); if (d < 1) continue; const ring = d < 1.12, a = Math.atan2(v, u), joint = ring ? Math.abs(a * 11 % 1) < .07 || d < 1.012 : y % 15 === 0 || (x + (Math.floor(y / 15) % 2) * 17) % 34 === 0; p.px(x, y, joint ? P1 : ring ? d < 1.03 ? B2 : (Math.floor(a * 11) % 3 ? B1 : P4) : (Math.floor(x / 34) * 7 + Math.floor(y / 15) * 5) % 6 > 3 ? P4 : P3); }
  for (let i = 0; i < 26; i++) { const x = r() * 90 + (i % 2 ? 390 : 0), y = 20 + r() * 120; for (let k = 0; k < 10; k++) p.over(x + r() * 9, y + k, k % 3 ? V2 : V3); }
  for (const [x, y] of [[8, 152], [27, 152], [17, 129]]) barrel(p, x, y); crate(p, 440, 152, 24); crate(p, 416, 158, 18);
  // dlažba po stranách stolu
  p.rect(0, 178, 481, 93, P1); for (let y = 179, row = 0; y < 271; row++, y += 10 + row) for (let x = -(row % 2) * 12; x < 481; x += 27) { p.rect(x, y, 25, 8 + row, (x + row * 3) % 4 ? P2 : P3); p.line(x + 1, y, x + 18, y, P3); }
  // stůl: dvě prkna a flekatý ubrus
  for (let x = 24; x < 457; x++) { const e = 178 + Math.round(Math.sin(x * .02) * 1.5); p.px(x, e - 1, P1); p.rect(x, e, 1, 3, W5); for (let y = e + 3; y < 271; y++) p.px(x, y, y - e === 44 ? P1 : Math.sin(y * .55 + Math.sin(x * .02) * 4) > .88 ? W2 : W3); }
  for (let y = 192; y < 264; y++) for (let x = 84; x < 397; x++) { const e = Math.max(Math.abs(x - 240) / 154, Math.abs(y - 228) / 35) + Math.sin(x * .21) * .008 + Math.sin(y * .3) * .006; if (e < 1) p.px(x, y, e > .965 ? V5 : e > .93 ? V2 : (x + y * 3) % 37 === 0 ? V2 : (x * 3 + y) % 53 === 0 ? V4 : V3); }
  for (const [x, y, w] of [[118, 210, 11], [366, 248, 14], [208, 254, 7]]) for (let a = 0; a < 40; a++) p.over(x + Math.cos(a / 6.4) * w, y + Math.sin(a / 6.4) * w * .5, V2);
  return p;
}
const cup = new Pix(50, 56);
(() => { cup.poly([[14, 6], [36, 6], [43, 48], [7, 48]], W3); cup.poly([[14, 6], [20, 6], [16, 48], [7, 48]], W4); cup.poly([[31, 6], [36, 6], [43, 48], [35, 48]], W2); for (const [y, a, b] of [[13, 13, 37], [38, 9, 41]]) { cup.rect(a, y, b - a, 3, B2); cup.rect(a, y, 8, 1, B4); cup.rect(b - 7, y, 7, 3, B1); } cup.rect(15, 4, 20, 3, W5); cup.rect(6, 46, 38, 4, W5); cup.rect(6, 49, 38, 1, W2); cup.line(18, 20, 16, 34, W5); cup.line(27, 18, 28, 36, W2); cup.outline(P1); })();
/** Kelímek dnem vzhůru, stojí na (x, y). lift 0..1 ho zvedne. */
export function drawShell(easel, x, y, lift = 0) { if (lift < .3) for (let i = -21; i < 24; i++) for (let j = -1; j < 4; j++) if ((i / 22) ** 2 + (j / 4) ** 2 < 1) easel.put(x + i, y + j, V1, 1); cup.blit(easel.fb, Math.round(x - 25), Math.round(y - 50 - lift * 34), false, 3, easel.depth); }
export function drawPea(easel, x, y) { easel.disc(x, y - 4, 5, P1, 3); easel.disc(x, y - 4, 4, V5, 3); easel.disc(x - 1, y - 5, 2, V6, 3); easel.put(x - 2, y - 6, B5, 3); }
