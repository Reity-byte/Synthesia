// Kolbiště v městských hradbách: arkády pro ty, kdo si zaplatili, kamenná zeď do pasu, bílý písek. Svět 960 px, zem 224, kruh 240 až 720.
import { C } from '../palette.js';
import { Pix, bayer, rng } from '../pix.js';
import { STONE, timber, wallStone } from '../houses.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, F3 } = C;
export const W = 960, G = 224;
export const LAMPS = [{ x: 214, y: 128 }, { x: 330, y: 176 }, { x: 684, y: 176 }, { x: 746, y: 128 }];

/** Klenutý otvor. */
function arch(p, x, y, w, h, c, rim) { for (let j = 0; j < h; j++) { const r = w / 2, half = j < r ? Math.sqrt(r * r - (r - j) ** 2) : r; for (let i = -Math.round(half) - 2; i <= half + 2; i++) { const out = Math.abs(i) > half; p.px(x + i, y + j, out ? (i < 0 ? rim[2] : rim[0]) : j < 3 || i < -half + 3 ? P1 : c); } } p.rect(x - 1, y - 3, 3, 5, rim[2]); }
export function buildArcade() { // zadní stěna: dvě patra oblouků, rozeklaná koruna, za ní už jen obloha a žebra
  const p = new Pix(W, 270), r = rng(41);
  const top = x => 74 + (x < 226 || x > 734 ? -26 : 0) + (Math.floor(x / 13) & 1 ? 7 : 0);
  wallStone(p, 0, W, 40, G, STONE.kost, 77, .5);
  for (let x = 0; x < W; x++) for (let y = 0; y < top(x) + 4; y++) p.px(x, y, y < top(x) ? 0 : y < top(x) + 1 ? B4 : B2);
  for (let x = 0; x < W; x++) for (const y of [108, 109, 110]) p.px(x, y, y === 108 ? B4 : y === 109 ? B2 : P3);          // římsa
  for (let n = 0; n < 22; n++) { const x = 24 + n * 44; if (Math.abs(x - 120) < 60 || x > 380 && x < 580) continue; arch(p, x, 82 - (x < 226 || x > 734 ? 18 : 0), 18, 22 + (x < 226 || x > 734 ? 18 : 0), P2, [P3, B2, B4]); if (n % 3 === 1) { p.rect(x - 5, 98, 11, 6, W2); p.rect(x - 5, 98, 11, 1, W4); } }
  for (let n = 0; n < 16; n++) { const x = 262 + n * 29; if (x > 720) break; arch(p, x, 118, 21, 50, P2, [P3, B1, B3]); }   // spodní oblouky, před nimi stojí dav
  for (let x = 236; x < 726; x++) for (let y = 156; y < G; y++) p.px(x, y, y < 158 ? W4 : y < 160 ? W2 : (x % 27) < 2 ? P1 : W1);     // lavice
  // věž u vchodu a zvednutá mříž
  for (let y = 116; y < G; y++) for (let x = 74; x < 166; x++) { const u = (x - 120) / 40, a = y < 156 ? Math.sqrt(1 - Math.min(1, ((156 - y) / 40) ** 2)) : 1; if (Math.abs(u) < a) p.px(x, y, Math.abs(u) > a - .1 ? (u < 0 ? B4 : P3) : y < 140 + (Math.floor(x / 2) % 5 === 0 ? 6 : 0) && x % 10 < 3 ? B1 : y > 206 ? P3 : P1); }
  for (let y = 134; y < 140; y++) p.rect(86, y, 68, 1, y === 134 ? B2 : P2); for (let i = 0; i < 7; i++) p.poly([[86 + i * 10, 140], [91 + i * 10, 140], [88 + i * 10, 147]], B2);
  for (let i = 0; i < 160; i++) { const x = r() * W, y = 60 + r() * 100, l = 3 + r() * 12; if (p.get(x | 0, y | 0) === B2) for (let j = 0; j < l; j++) p.over(x + Math.sin(j * .7), y + j, B1); }   // prasklé kameny
  for (const x of [20, 190, 236, 724, 800, 930]) for (let j = 0; j < 26; j++) { const w = 7 * (1 - j / 30); for (let i = -w; i < w; i++) if ((bayer[(j & 3) * 4 + (x + i & 3)] / 16) > j / 30) p.over(x + i, G - 62 + j - 90, i < 0 ? V4 : V3); }   // břečťan z koruny
  return p;
}
export function buildParapet() { // zeď kolem písku: kameny, okovaná hrana, zářezy za každý zápas
  const p = new Pix(W, 270), r = rng(63), H = 42;
  wallStone(p, 196, 764, G - H, G, STONE.svestka, 19, .45);
  for (let x = 196; x < 764; x++) { p.px(x, G - H - 3, P1); p.px(x, G - H - 2, B4); p.px(x, G - H - 1, B3); p.px(x, G - H, B1); p.px(x, G - H + 1, P1); p.px(x, G - 2, P2); p.px(x, G - 1, P1); if (x % 34 < 2) p.px(x, G - H - 1, P2); }
  for (let n = 0; n < 9; n++) { const x = 262 + n * 54.5; for (let a = 0; a < 6.28; a += .12) p.px(x + Math.cos(a) * 5, G - 24 + Math.sin(a) * 6, a < 3.1 ? P5 : B2); p.rect(x - 2, G - 33, 5, 4, B1); p.px(x, G - 32, B3); }   // kruhy, ke kterým se přivazovalo
  for (let n = 0; n < 15; n++) { const x = 276 + r() * 420, y = G - 36 + r() * 14; for (let i = 0; i < 4; i++) p.line(x + i * 3, y, x + i * 3 - 1, y + 6, P5); if (r() > .4) p.line(x - 2, y + 4, x + 11, y + 1, P5); }   // zářezy
  for (const [x, l] of [[300, 9], [452, 14], [571, 8], [655, 12]]) for (let j = 0; j < l; j++) { p.px(x + (j >> 1) * (j & 2 ? 1 : -1) * .6, G - 40 + j * 2, P1); p.px(x + 1, G - 39 + j * 2, P2); }
  // stojany po stranách: co po kom zbylo
  for (const x0 of [772, 852]) { timber(p, x0, G - 46, x0, G, 5); timber(p, x0 + 62, G - 46, x0 + 62, G, 5); timber(p, x0 - 4, G - 40, x0 + 66, G - 41, 4); timber(p, x0 - 4, G - 14, x0 + 66, G - 14, 4); }
  p.disc(790, G - 24, 9, P1); p.disc(790, G - 24, 8, B2); p.disc(790, G - 24, 5, W3); p.disc(789, G - 25, 2, B4);
  for (const [x, c] of [[808, W4], [816, W3], [824, W4]]) { p.line(x, G - 50, x + 2, G - 2, P1, 4); p.line(x, G - 50, x + 2, G - 2, c, 2); p.poly([[x - 3, G - 48], [x, G - 61], [x + 4, G - 48]], B3); p.line(x, G - 60, x, G - 49, B5); }
  p.poly([[866, G - 40], [886, G - 40], [890, G - 22], [876, G - 12], [862, G - 22]], P1); p.poly([[868, G - 38], [884, G - 38], [887, G - 23], [876, G - 15], [865, G - 23]], B1); p.line(869, G - 37, 866, G - 24, B3); p.line(876, G - 38, 876, G - 16, P2); p.disc(904, G - 28, 8, P1); p.disc(904, G - 28, 7, B2); p.rect(897, G - 28, 15, 3, P1); p.line(899, G - 33, 906, G - 35, B4); p.rect(896, G - 21, 17, 4, B1);
  // psací stůl u vchodu: tady se písař vyptává, než vyleze nahoru
  p.poly([[180, G - 23], [208, G - 27], [210, G - 24], [182, G - 19]], W4); p.line(180, G - 23, 208, G - 27, W5); p.rect(192, G - 23, 5, 22, W2); p.rect(187, G - 3, 15, 3, W1); p.rect(192, G - 23, 1, 22, W4); p.rect(201, G - 32, 5, 6, P1); p.rect(202, G - 31, 3, 4, A1);
  return p;
}
export function buildSand() { // bílý písek uhrabaný do oblouků, dvojitý křídový kruh
  const p = new Pix(W, 270), r = rng(29);
  for (let x = 0; x < W; x++) for (let y = G; y < 270; y++) { const d = y - G, n = Math.sin(x * .027 + y * .31) + Math.sin(x * .071 - y * .2) * .5, sand = x > 206 + Math.sin(y) * 2 && x < 754; p.px(x, y, d < 1 ? (sand ? B4 : W4) : sand ? (d > 34 + n * 3 ? W2 : d > 20 + n * 3 ? W3 : d < 9 && n > -.6 ? W5 : W4) : d < 4 ? P5 : n > .9 ? P4 : d > 24 + n * 4 ? P2 : P3); }
  for (let k = 0; k < 9; k++) for (let x = 236; x < 724; x++) { const y = G + 4 + k * 3.4 + Math.sin(x * .012 + k * .6) * 2.4; if ((x + k * 13) % 61 > 7 && y < G + 30) p.px(x, y, k < 4 ? W4 : W3); }        // stopy hrábí
  for (let i = 0; i < 260; i++) { const x = 212 + r() * 536, y = G + 2 + r() ** 1.6 * 36, k = r(); p.px(x, y, k > .6 ? B4 : W3); if (k > .93) p.rect(x, y, 2, 1, B2); }
  for (const x of [240, 720]) for (let y = G + 1; y < 266; y++) for (const o of [0, 5]) p.rect(x + ((y - G) * -.5 - o) * (x < 480 ? 1 : -1) + Math.sin(y * .8) * .6, y, 2, 1, y % 11 < 9 ? B5 : W5);
  for (let i = 0; i < 40; i++) { const x = i < 20 ? r() * 196 : 768 + r() * 190, y = G + 3 + r() * 34; p.rect(x, y, 3 + r() * 6, 1, r() > .5 ? P5 : P2); }
  return p;
}
/** Kazatelna písaře: soudek z prken na kovovém rameni, na okraji kniha. x, y = kam si písař stoupne. */
export function drawPulpitBack(put, x, y) { for (let j = 0; j < 44; j++) for (let i = -3; i <= 3; i++) put(x + i + j * .15, y + 2 + j, Math.abs(i) === 3 ? P1 : i < 0 ? B2 : B1); for (let i = -13; i <= 13; i++) for (let j = -30; j < 0; j++) if (Math.abs(i) > 11) put(x + i, y + j, i < 0 ? W3 : W2); }
export function drawPulpitFront(put, x, y, page = 0) {
  for (let j = -15; j < 6; j++) { const w = j < -12 ? 18 : 16 - Math.max(0, j) * 1.4; for (let i = -Math.round(w); i <= w; i++) { const e = Math.abs(i) > w - 1; put(x + i, y + j, e || j === 5 ? P1 : j === -15 ? W5 : j < -12 ? W4 : j === -12 ? P1 : j === -5 || j === 2 ? (i < 0 ? B2 : B1) : (i + 40) % 7 === 0 ? W1 : i < -8 ? W4 : i > 9 ? W2 : W3); } }
  // rozevřená kniha, stránka se obrací, když něco přibylo
  for (let i = -11; i <= 11; i++) { const b = Math.round(Math.abs(Math.sin(i / 11 * 3.1)) * -2); for (let j = -3; j <= 1; j++) put(x + i, y - 17 + j + b, j === -3 || Math.abs(i) === 11 ? P1 : i === 0 ? B2 : j === 1 ? W2 : (i + j * 3) % 4 === 0 ? B3 : B5); }
  if (page > 0) { const a = Math.PI * page, X = Math.cos(a) * 11, Y = Math.sin(a) * 12; for (let k = 0; k <= 12; k++) for (let j = 0; j < 3; j++) put(x + X * k / 12, y - 20 - Y * k / 12 + j, j === 2 ? P1 : j ? B3 : B5); }
}
/** Lucerna na háku. */
export function drawLamp(put, x, y, t, on) { for (let j = -9; j < -5; j++) put(x, y + j, P1); const s = Math.round(Math.sin(t * 1.4 + x) * .8); for (let j = -5; j <= 6; j++) { const w = j < -3 ? 2 : j > 4 ? 4 : 3; for (let i = -w; i <= w; i++) put(x + i + s, y + j, Math.abs(i) === w || j === -5 || j === 6 ? P1 : j < -2 || j > 3 ? W4 : on ? (Math.abs(i) < 2 ? C.F4 : F3) : A2); } }
