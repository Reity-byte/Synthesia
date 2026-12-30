// Pláně za zdí: louky, mlýn, který nemele, kupky, rozvalina a rozcestí. Polohy bere z game/wilds/places.js.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { STONE, ivy, wallStone } from '../houses.js';
import { buildRibs, moss } from './paint.js';
import { boulder, bush, hillLayer, leafy, soil } from './nature.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, D1, D2, S2 } = C;
export const MILL = { x: 1066, hub: 96, r: 62 };
const POST = 1452;

export function plains(place, ground) {
  const w = place.width, main = new Pix(w, 270), r = rng(31), g = x => Math.round(ground(x));
  const ribs = buildRibs(), hills = hillLayer(1100, 3, 168, 60, [A3, A2, A2]), fields = hillLayer(1700, 8, 200, 46, [V6, V5, V4], { fields: 1, trees: [.16, 9, [V3, V4]] }), hedge = hillLayer(2500, 14, 222, 26, [V5, V4, V3], { trees: [.3, 17, [V2, V3]] });
  const hut = (p, x, s) => { const y = p.top[x] | 0; p.rect(x, y - 6 * s, 11 * s, 8 * s, B3); p.rect(x + 8 * s, y - 6 * s, 3 * s, 8 * s, B2); p.poly([[x - 2, y - 6 * s], [x + 5 * s, y - 12 * s], [x + 13 * s, y - 6 * s]], S2); p.rect(x + 3 * s, y - 3 * s, 2 * s, 5 * s, P4); };
  for (const x of [410, 432, 460, 1180, 1204]) hut(fields, x, 1); hut(hedge, 1490, 2);
  soil(main, ground, w, 270, 5, { rim: V5, turf: V4, under: V2, body: W2, deep: P2, stone: [B1, B3] }, x => .5 + Math.sin(x * .019) * .35 + Math.sin(x * .0077 + 1) * .3 - (x > 1520 ? .12 : 0));
  wall(main);
  mill(main, g(MILL.x));
  for (const l of place.ledges.filter(q => q.id.startsWith('stoh'))) hay(main, l, g);
  ruin(main, place, g);
  for (const [x, h, s] of [[300, 92, 4], [1286, 104, 9], [2060, 84, 12], [2760, 110, 17]]) leafy(main, x, g(x) + 2, h, s);
  for (const [x, q, s] of [[212, 13, 2], [246, 9, 3], [980, 12, 5], [1334, 14, 7], [1500, 10, 8], [1830, 15, 9], [2110, 12, 10], [2290, 10, 11], [2700, 16, 13], [2830, 20, 14]]) bush(main, x, g(x) + 2, q, s);
  for (const [x, bw, bh, s] of [[540, 22, 13, 3], [1392, 30, 17, 4], [1704, 26, 14, 6], [2440, 34, 20, 8]]) boulder(main, x, g(x) + 3, bw, bh, s);
  // plůtek podél cesty: někde chybí tyčka
  for (const [a, b] of [[480, 676], [1140, 1270], [2470, 2540]]) { let last = null; for (let x = a; x < b; x += 23) { const y = g(x), lean = (r() - .5) * 4; main.line(x, y + 2, x + lean, y - 17, W2, 3); main.line(x - 1, y + 1, x + lean - 1, y - 17, W4); if (last && r() > .18) for (const o of [-13, -6]) { main.line(last[0], last[1] + o, x, y + o + (r() - .5) * 2, W3, 2); main.line(last[0], last[1] + o - 1, x, y + o - 1, W5); } last = [x, y]; } }
  post(main, POST - 22, g(POST - 22));
  return { main, layers: [{ pix: ribs, k: .1, x: -150, depth: 'DEEP' }, { pix: hills, k: .16, x: 0, depth: 'DEEP' }, { pix: fields, k: .34, x: 0, depth: 'FAR' }, { pix: hedge, k: .66, x: 0, depth: 'MID' }], grass: { height: 9, tones: [V3, V4, V5], flowers: [[B5, B3], [D2, D1], [A3, A2], [W5, B5]], skip: x => x > 46 && x < 122 }, chimneys: [[1494, 176, .66]] };
}
/** Městská zeď zvenčí: cimbuří, branka a břečťan. Nahoře na ní nikdo nestojí, a přesto tam svítí. */
function wall(p) {
  const e = 158; wallStone(p, 0, e, 34, 232, STONE.kost, 77, .5);
  for (let x = 0; x < e; x += 25) { p.rect(x, 20, 15, 16, B2); p.rect(x, 20, 15, 2, B4); p.rect(x, 20, 2, 16, B3); p.rect(x + 14, 21, 1, 15, P3); } p.rect(0, 35, e + 3, 5, B2); p.rect(0, 35, e + 3, 1, B4); p.rect(0, 40, e + 3, 2, P3);
  for (let y = 44, k = 0; y < 230; y += 11, k++) { const q = k & 1 ? 13 : 9; p.rect(e - q, y, q + 2, 10, B2); p.rect(e - q, y, q + 2, 1, B4); p.rect(e - q, y + 10, q + 2, 1, P3); }
  const d = 84; for (let k = 0; k <= 26; k++) { const t = Math.PI * (1 + k / 26); p.disc(d + Math.cos(t) * 18, 184 + Math.sin(t) * 18, 3.4, k % 4 ? B1 : B3); } for (let y = 184; y < 224; y += 9) for (const o of [-22, 15]) { p.rect(d + o, y, 7, 8, B1); p.rect(d + o, y, 7, 1, B3); }
  for (let y = 168; y < 225; y++) for (let i = -14; i <= 14; i++) if (y > 184 || i * i + (y - 184) ** 2 < 210) p.px(d + i, y, i < -12 ? P1 : (i + 15) % 7 === 0 ? W1 : (i + 15) % 7 === 1 ? W4 : W3); for (const y of [188, 210]) { p.rect(d - 13, y, 27, 3, B1); p.rect(d - 13, y, 27, 1, B2); } p.disc(d + 8, 201, 2, B3); p.rect(d - 18, 223, 37, 3, B2); p.rect(d - 18, 223, 37, 1, B4);
  for (const x of [28, 128]) { p.rect(x, 78, 5, 15, P1); p.rect(x - 1, 93, 7, 2, B4); } ivy(p, 148, 226, 96, 12, 6); ivy(p, 14, 226, 150, 16, 9); moss(p, 40, 41, 60, 4);
}
function mill(p, g) { // tělo mlýna, křídla kreslí scéna
  const { x, hub } = MILL; for (let y = hub - 6; y < g + 4; y++) { const k = (y - hub) / (g - hub), w = 17 + k * 11; for (let i = -Math.round(w); i <= w; i++) { const u = i / w, row = (y / 6 | 0), brick = (i + (row & 1) * 5 + 60) % 11 === 0 || y % 6 === 0; p.px(x + i, y, u > .62 ? (brick ? P3 : B1) : u < -.75 ? B4 : brick && (row * 7 + (i + 60) / 11 | 0) % 3 ? B2 : B3); } }
  p.poly([[x - 23, hub - 4], [x - 14, hub - 22], [x + 2, hub - 31], [x + 15, hub - 20], [x + 22, hub - 4]], P4); p.line(x - 23, hub - 4, x - 14, hub - 22, D1); p.line(x - 14, hub - 22, x + 2, hub - 31, D1); p.rect(x - 24, hub - 4, 48, 3, P2); for (let y = hub - 24; y < hub - 5; y += 5) for (let i = -16; i < 17; i++) if ((i * 3 + y) % 8 === 0) p.over(x + i, y, P3);
  p.rect(x - 7, g - 30, 15, 33, P1); p.rect(x - 5, g - 28, 11, 30, W2); p.line(x - 5, g - 6, x + 6, g - 25, W4, 2); p.rect(x - 6, 136, 9, 12, P1); p.rect(x - 5, 137, 7, 10, A1); p.rect(x - 2, 137, 1, 10, W3); p.rect(x + 5, 158, 6, 8, P1);   // zatlučené dveře
  p.disc(x + 34, g - 5, 9, B1); p.disc(x + 33, g - 6, 7.4, B3); p.disc(x + 33, g - 6, 2, P1); for (let a = 0; a < 6; a++) p.line(x + 33, g - 6, x + 33 + Math.cos(a) * 7, g - 6 + Math.sin(a) * 7, B2);   // mlýnský kámen
}
function hay(p, { x0, x1, y }, g) { // kupka sena, odrazí jako peřina
  const m = (x0 + x1) / 2, r = rng(x0), base = g(m) + 3, half = (x1 - x0) / 2 + 9;
  for (let j = y; j < base; j++) { const k = (j - y) / (base - y), w = (x1 - x0) / 2 - 4 + (half - (x1 - x0) / 2 + 4) * Math.sin(k * 1.9); for (let i = -w; i <= w; i++) p.px(m + i, j, i / w < -.5 ? W5 : i / w > .5 || k > .85 ? W3 : W4); }
  for (let n = 0; n < 130; n++) { const X = m + (r() - .5) * half * 1.9, Y = y + r() * (base - y); if (p.get(X | 0, Y | 0) >= W2 && p.get(X | 0, Y | 0) <= W5) p.line(X, Y, X + (r() - .5) * 7, Y + 2 + r() * 3, r() > .5 ? W5 : r() > .5 ? W3 : W2); }
  p.line(m, y - 11, m, y + 3, W2, 2); p.rect(m - 5, y - 2, 11, 2, W5); for (const s of [-1, 1]) p.line(m + s * half * .8, base - 6, m + s * half * 1.2, base, W4);
}
function ruin(p, place, g) { // rozvalená strážnice: dvě zdi, po kterých se dá vylézt
  const [a, b] = place.ledges.filter(l => l.id.startsWith('zed')); wallStone(p, a.x0, a.x1, a.y, g(a.x0) + 6, STONE.kost, 12, .4); wallStone(p, b.x0, b.x1, b.y, g(b.x0) + 6, STONE.kost, 13, .4);
  for (const l of [a, b]) { p.rect(l.x0 - 2, l.y, l.x1 - l.x0 + 4, 4, B3); p.rect(l.x0 - 2, l.y, l.x1 - l.x0 + 4, 1, B5); p.rect(l.x0 - 2, l.y + 4, l.x1 - l.x0 + 4, 1, P3); moss(p, l.x0 + 6, l.y - 1, 30, l.x0); }
  p.poly([[b.x1, b.y + 6], [b.x1 + 15, b.y + 34], [b.x1 + 9, b.y + 50], [b.x1 + 22, g(b.x1) + 4], [b.x1 - 2, g(b.x1) + 4]], B2); const m = (b.x0 + b.x1) / 2; for (let k = 0; k <= 22; k++) { const t = Math.PI * (1 + k / 22); p.disc(m + Math.cos(t) * 13, 176 + Math.sin(t) * 15, 2.6, k % 3 ? B2 : B4); } p.poly([[m - 11, g(m) + 4], [m - 11, 176], [m - 6, 166], [m + 6, 166], [m + 11, 176], [m + 11, g(m) + 4]], P2);
  for (const [x, w, h] of [[b.x1 + 34, 16, 9], [a.x0 - 18, 14, 8], [a.x0 - 34, 9, 5]]) boulder(p, x, g(x) + 2, w, h, x); ivy(p, b.x1 - 4, g(b.x1), 80, 8, 3);
}
function post(p, x, g) { // rozcestník: tři prkna, každé jinudy
  p.rect(x - 2, g - 62, 5, 65, W2); p.rect(x - 2, g - 62, 1, 65, W5); p.rect(x + 2, g - 62, 1, 65, P1);
  for (const [y, dir, len, c] of [[-58, 1, 32, W4], [-44, -1, 30, W4], [-30, 1, 27, W3]]) { const a = dir > 0 ? x - 6 : x + 6, b = a + dir * len; p.poly([[a, g + y], [b, g + y - 1], [b + dir * 6, g + y + 4], [b, g + y + 9], [a, g + y + 9]], c); p.line(a, g + y, b, g + y - 1, W5); p.line(a, g + y + 9, b, g + y + 9, P1); for (let k = 7; k < len - 5; k += 4) p.rect(a + dir * k, g + y + 3 + (k & 1), 2, 2, W1); }
  p.disc(x, g - 64, 3, B2); p.px(x - 1, g - 65, B4); boulder(p, x - 9, g + 2, 13, 7, 3); boulder(p, x + 9, g + 2, 10, 5, 5);
}
