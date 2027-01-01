// Ulice před domem hrdiny, jak ji je vidět zblízka večer, kdy si pro něj přijde Rada vah. A věci, které kolem dveří přibývají: plomby, žebřík, list, stůl.
import { HOUSE, drawSign } from '../dum.js';
import { randomHouse } from '../houses.js';
import { TONES } from '../cloth.js';
import { A1, A2, A3, B1, B2, B3, B4, B5, D1, G, P1, P2, P3, ROCK, V1, W1, W2, W3, W4, W5, F3, F4, bush, canvas, house, ivy, lampPost, pavement, vista } from './city/kit.js';

/** Dveře domu a místo, kde se přes zábradlí leze po žebříku. */
export const DOOR = 480, LADDER = 634;
const RAILS = [[304, 416], [546, 712]];

export default function prah(place) {
  const w = place.width, p = canvas(w), k = ROCK.svetla;
  for (const [a, b] of RAILS) {
    for (let x = a; x < b; x += 16) { p.rect(x + 3, 198, 7, 22, k[2]); p.rect(x + 3, 198, 2, 22, k[4]); p.rect(x + 2, 204, 9, 8, k[3]); p.rect(x + 9, 199, 1, 20, k[0]); }
    p.rect(a, 192, b - a, 6, k[3]); p.rect(a, 192, b - a, 1, k[4]); p.rect(a, 198, b - a, 1, k[0]); p.rect(a, G - 4, b - a, 4, k[2]); p.rect(a, G - 4, b - a, 1, k[4]);
    for (const x of [a, b - 14]) { p.rect(x, 184, 14, 40, k[2]); p.rect(x, 184, 3, 40, k[4]); p.rect(x - 2, 182, 18, 4, k[3]); p.rect(x - 2, 182, 18, 1, k[4]); p.disc(x + 7, 176, 6, k[3]); p.disc(x + 5, 174, 3, k[4]); }
  }
  bush(p, 340, 216, 9, 3); bush(p, 358, 218, 7, 8); bush(p, 690, 217, 8, 5);
  for (const [x, seed, more] of [[24, 12, {}], [176, 5, { wall: 'medenka' }], [724, 9, { wall: 'slama' }], [850, 21, { wall: 'ruze' }]]) house(p, x, { ...randomHouse(seed), ...more });
  house(p, 420, HOUSE); ivy(p, 304, G, 60, 10, 6);
  const lamps = [[396, 158], [560, 158], [150, 160], [840, 160]]; for (const q of lamps) lampPost(p, ...q, true);
  const v = vista({ seed: 83, far: { base: 186, amp: 20 }, mid: { base: 206, amp: 22 }, ribs: 120 });
  return { ...v, main: p, lamps, ground: pavement(w, 41, [V1, B1, B2, B3, B4], { puddles: [[330, 250, 70, 6], [668, 244, 90, 7]], big: 15 }),
    signs: [{ x: 496, y: 140, draw: drawSign }], laundry: [{ from: 318, to: 408, y: 126, items: [['kosile', 330, TONES.platno], ['ponozka', 362, TONES.vino], ['kalhoty', 378, TONES.modra]] }],
    doves: [[318, 192], [676, 192], [590, 192]], cats: [[360, 192]] };
}

/** Plomba s olůvkem: drát přes dveře a razítko. k 0..1 = jak moc je přibitá (čerstvá ještě kmitá). */
const SPOTS = [[-7, -36, 8, -32], [7, -25, -8, -22], [-8, -15, 7, -12], [8, -40, -6, -42], [-3, -8, 9, -19]];
export function drawSeals(put, x, g, n, t = 0, fresh = 9) {
  for (let i = 0; i < Math.min(n, SPOTS.length); i++) {
    const [ax, ay, bx, by] = SPOTS[i], sh = i === n - 1 && fresh < .5 ? Math.sin(t * 60) * (1 - fresh * 2) * 1.6 : 0;
    for (let q = 0; q <= 22; q++) { const k = q / 22, X = x - 13 + 26 * k, Y = g + ay + (by - ay) * k; put(X, Y, B4); put(X, Y + 1, P1); }
    const X = x + (ax + bx) / 2 + sh, Y = g + (ay + by) / 2;
    for (let j = -4; j <= 4; j++) for (let m = -4; m <= 4; m++) { const d = m * m + j * j; if (d < 19) put(X + m, Y + j, d > 11 ? P1 : m + j < -2 ? B5 : m + j < 2 ? B3 : B2); }
    for (const [m, j] of [[-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [0, 0], [0, 1], [-1, 2], [1, 2]]) put(X + m, Y + j, P2);      // vyražené váhy
  }
}
/** Žebřík opřený zvenku o zábradlí. k 0..1 = jak vysoko už trčí. */
export function drawLadder(put, x, g, k) {
  if (k <= 0) return; const top = g - 32 - Math.round(38 * k);
  for (let y = top; y < g - 32; y++) for (const s of [-8, 7]) { put(x + s, y, W5); put(x + s + 1, y, W2); }
  for (let y = top + 5; y < g - 32; y += 8) for (let i = -7; i < 8; i++) { put(x + i, y, W4); put(x + i, y + 1, W1); }
  for (const s of [-8, 7]) { for (let i = -1; i < 3; i++) put(x + s + i, g - 33, B3); }
}
/** List Rady na dveřích: pečetě dole. */
export function drawLetter(put, x, g) { for (let j = 0; j < 13; j++) for (let i = 0; i < 10; i++) put(x - 5 + i, g - 37 + j, j === 12 || i === 9 ? B3 : j > 1 && j < 9 && j % 2 === 0 && i > 1 && i < 8 - (j === 8 ? 3 : 0) ? P3 : B5); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x + 1 + i, g - 28 + j, B1); put(x, g - 38, W2); }
/** Olověná cedule na sloupku: „konec Zvonice, obydleno“. */
export function drawPlate(put, x, g) {
  for (let y = g - 46; y < g; y++) { put(x - 1, y, W4); put(x, y, W3); put(x + 1, y, W1); }
  for (let j = 0; j < 15; j++) for (let i = 0; i < 31; i++) { const e = i === 0 || j === 0 || i === 30 || j === 14; put(x - 15 + i, g - 52 + j, e ? i === 30 || j === 14 ? P1 : B4 : j === 1 || i === 1 ? B3 : B2); }
  for (const [y, a, b] of [[-48, 5, 25], [-45, 8, 22], [-41, 4, 13], [-41, 15, 26]]) for (let i = a; i < b; i++) if ((i * 7) % 5) { put(x - 15 + i, g + y, P1); put(x - 15 + i, g + y + 1, B4); }
  for (const i of [3, 27]) put(x - 15 + i, g - 50, W5);
}
/** Dveře vysazené z pantů: tmavá chodba se světlem z pokoje, a venku z nich stůl na dvou sudech. */
export function drawOpenDoor(put, x, g) { for (let j = 0; j < 45; j++) for (let i = -11; i < 12; i++) { if (j < 11 && i * i + (j - 11) ** 2 > 130) continue; const d = Math.hypot(i * 1.2, (j - 30) * .8); put(x + i, g - 46 + j, d < 4 ? F4 : d < 8 ? F3 : d < 15 ? W4 : d < 23 ? W2 : P1); } }
export function drawTable(put, x, g) {
  for (const s of [-15, 15]) for (let j = 0; j < 17; j++) { const q = 6 + (j > 3 && j < 14 ? 1 : 0); for (let i = -q; i <= q; i++) put(x + s + i, g - 17 + j, j === 3 || j === 13 ? B2 : i === -q ? W4 : i === q ? W1 : i % 4 === 0 ? W2 : W3); }
  for (let i = -26; i <= 26; i++) { put(x + i, g - 21, W5); for (let j = 1; j < 4; j++) put(x + i, g - 21 + j, i === -26 || i === 26 ? P1 : i % 9 === 0 ? W1 : j === 1 ? W4 : W3); put(x + i, g - 17, P1); }
  for (const i of [-20, 18]) for (let j = 0; j < 4; j++) put(x + i, g - 21 + j, B1);                                    // panty zůstaly
  for (let i = -6; i < 7; i++) for (let j = 0; j < 6; j++) if ((i / 7) ** 2 + ((j - 6) / 6) ** 2 < 1) put(x - 8 + i, g - 27 + j, j < 2 ? W5 : i % 4 === 0 ? W5 : W4);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) put(x + 7 + i, g - 29 + j, i === 0 ? A3 : i === 5 ? A1 : A2); put(x + 13, g - 27, A2); put(x + 14, g - 26, A2); put(x + 13, g - 24, A2);
  for (let i = 0; i < 6; i++) { put(x + 17 + i, g - 22, D1); put(x + 17 + i, g - 23, i < 4 ? B4 : D1); }
}
