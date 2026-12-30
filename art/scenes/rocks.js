// Zubaté skály, štola pod nimi a skřetí doupě. Štola je po dlaždicích (place.rock), ostatní má křivku země.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { moss } from './paint.js';
import { boulder, bush, hillLayer, jag, pine, soil } from './nature.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, S1, S2, D1, D2, F3, A4 } = C;
export const HIDEOUT = 1180, MOUTH = 2010;
const mod = (a, b) => ((a % b) + b) % b;
const hash = (a, b, s) => { const n = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const cells = new Map();
/** Střepy si pamatujeme: velká štola by se jinak počítala vteřinu. */
const cellsOf = s => { let m = cells.get(s); if (!m) { m = new Float32Array(65536 * 3); for (let a = 0; a < 256; a++) for (let c = 0; c < 256; c++) { const i = (a << 8 | c) * 3, A = a > 127 ? a - 256 : a, D = c > 127 ? c - 256 : c; m[i] = hash(A, D, s); m[i + 1] = .1 + m[i] * .8; m[i + 2] = .1 + hash(D, A, s + 3) * .8; } cells.set(s, m); } return m; };
/** Lomená stěna: nepravidelné střepy, každý nakloněný jinak. Světlo zleva shora chytá jen některé hrany. tones = [spára, stín, tělo, světlo, hrana] */
export function facet(x, y, s, [d, l, b, h, e]) {
  const u = (x + y * .35) / 27, v = (y - x * .12) / 21, a = Math.floor(u), c = Math.floor(v), mem = cellsOf(s); let m = 9, n = 9, M = 0, vx = 0, vy = 0, wx = 0, wy = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = ((a + i & 255) << 8 | c + j & 255) * 3, k = mem[o], px = a + i + mem[o + 1], py = c + j + mem[o + 2], dx = Math.abs(px - u), dy = Math.abs(py - v), q = dx * .8 + dy + (dx > dy ? dx : dy) * .5; if (q < m) { n = m; wx = vx; wy = vy; m = q; M = k; vx = px; vy = py; } else if (q < n) { n = q; wx = px; wy = py; } }
  const edge = n - m, lit = (wx - vx) * .8 + (wy - vy); if (edge < .07) return M > .35 ? d : l; if (edge < .16 && lit < -.25) return M > .45 ? e : h; if (edge < .2 && lit > .3) return l;
  return M < .3 ? l : M > .8 ? h : b;
}
function cliff(p, x0, x1, top, g, seed, tones) { for (let x = x0; x < x1; x++) { const edge = Math.min(x - x0, x1 - 1 - x), t = Math.round(top + Math.max(0, 26 - edge) ** 1.3 * .75 + jag(x * 1.9, seed) * 9 + 5); for (let y = t; y < g(x) + 5; y++) p.px(x, y, y === t ? tones[4] : facet(x * 1.5, y * .62 + x * .22, seed, tones)); } }
const shelf = (p, l, tones) => { for (let x = l.x0; x < l.x1; x++) { const d = 9 + Math.sin(x * .4) * 2 + Math.min(6, Math.min(x - l.x0, l.x1 - x) * .5); for (let j = 0; j < d; j++) p.px(x, l.y + j, j < 1 ? B5 : j < 3 ? tones[4] : j > d - 3 ? P3 : facet(x, l.y + j, 3, tones)); } };
export const plank = (p, l, s = 0) => { for (let x = l.x0; x < l.x1; x++) { p.px(x, l.y, W5); p.rect(x, l.y + 1, 1, 3, (x - l.x0 + s) % 15 === 0 ? P1 : W3); p.px(x, l.y + 4, W1); } for (let x = l.x0 + 7; x < l.x1; x += 15) p.px(x, l.y + 2, B2); };
const ROCK = [P3, B1, B2, B2, B3];
export function rocks(place, ground) {
  const w = place.width, main = new Pix(w, 270), g = x => Math.round(ground(x)), L = id => place.ledges.find(l => l.id === id);
  const far = hillLayer(1000, 2, 176, 118, [B4, A2, A2], { shape: jag }), mid = hillLayer(1500, 9, 208, 96, [B4, B2, B1], { shape: jag }), near = hillLayer(2000, 4, 226, 44, [B3, B1, P4], { shape: jag, trees: [.16, 24, [V2, V3]], pines: true });
  for (const [p, s, a] of [[far, 1, .5], [mid, 4, .8]]) for (let x = 0; x < p.w; x++) for (let y = p.top[x] | 0; y < p.top[x] + 60 * a; y++) { const f = facet(x, y, s, [0, 0, 1, 2, 3]); if (f === 3) p.px(x, y, B4); else if (f === 2 && p === mid) p.px(x, y, B3); }
  cliff(main, 482, 612, 120, g, 2, ROCK); cliff(main, 586, 724, 84, g, 5, ROCK); cliff(main, 690, 752, 142, g, 6, ROCK); cliff(main, 1562, 1682, 130, g, 7, ROCK); cliff(main, 1656, 1796, 92, g, 9, ROCK); cliff(main, 1770, 1836, 158, g, 3, ROCK);
  soil(main, ground, w, 270, 21, { rim: B4, turf: B2, under: B1, body: P3, deep: P2, stone: [B1, B3] }, x => x > 760 && x < 1460 ? 1 : 0);
  for (let i = 0; i < 4; i++) shelf(main, L(`rimsa-${i}`), ROCK); for (const [x, y] of [[530, 132], [640, 96], [1610, 142], [1700, 104]]) moss(main, x, y, 30, x);
  mouth(main, g(MOUTH)); hideout(main, g, L); crevice(main, place.exits.find(e => e.id === 'sluj'));
  for (const [x, h, s] of [[70, 96, 2], [150, 74, 3], [736, 66, 4], [1500, 90, 6], [1884, 72, 8]]) pine(main, x, g(x) + 3, h, s); for (const [x, q, s] of [[330, 11, 3], [900, 9, 4], [1462, 12, 6], [1930, 9, 7]]) bush(main, x, g(x) + 2, q, s, [V1, V2, V3, V4, V4]);
  for (const [x, bw, h] of [[210, 36, 22], [440, 22, 13], [806, 40, 26], [835, 20, 11], [1010, 26, 15], [1540, 30, 18], [1824, 34, 22], [2130, 60, 44]]) boulder(main, x, g(x) + 3, bw, h, x, [P4, B1, B2, B4]);
  return { main, layers: [{ pix: far, k: .1, x: 0, depth: 'DEEP' }, { pix: mid, k: .26, x: 0, depth: 'FAR' }, { pix: near, k: .6, x: 0, depth: 'MID' }], grass: { height: 5, tones: [V2, V3, V4], step: 4, skip: x => Math.sin(x * .017) < .1 || Math.abs(x - MOUTH) < 40 }, dust: [B3, B2], shade: cam => [[MOUTH - 20 - cam, g(MOUTH) - 40, 40, 40]] };
}
/** Trhlina, ze které táhne zima. */
function crevice(p, { x, y }) { for (let j = 0; j < 40; j++) { const q = 13 * Math.sqrt(1 - (j / 41) ** 2) + jag(j * 3, 4) * 3, o = Math.sin(j * .12) * 4; for (let i = -q - 3; i <= q + 3; i++) p.px(x + i + o, y - 1 - j, Math.abs(i) > q ? j % 5 ? A2 : A4 : Math.abs(i) > q - 3 ? A1 : P1); } for (let k = -3; k <= 3; k++) { const l = 5 + (k * 7 & 7); for (let j = 0; j < l; j++) p.px(x + k * 4 + 3, y - 38 + Math.abs(k) * 5 + j, j > l - 2 ? B5 : A4); } for (let i = -22; i < 23; i++) if (Math.sin(i * .7) > -.6) p.px(x + i, y - 1, i & 1 ? B5 : A4); }
function mouth(p, g) { // ústí štoly: skála, trámy a koleje ven
  const x = MOUTH; for (let i = -110; i < 150; i++) { const t = 96 + Math.abs(i + 14) ** 1.25 * .22 + jag(i, 4) * 13; for (let y = t | 0; y < g + 3; y++) p.px(x + i, y, y < t + 2 ? B4 : facet((x + i) * 1.5, y * .62 + i * .2, 11, ROCK)); }
  for (let i = -23; i <= 23; i++) for (let y = g - 54 + Math.abs(i) ** 2 * .012; y < g + 2; y++) p.px(x + i, y, Math.abs(i) > 17 && (y + i) % 5 ? P2 : P1);
  for (const s of [-1, 1]) { p.rect(x + s * 25 - 4, g - 58, 8, 60, W2); p.rect(x + s * 25 - 4, g - 58, 2, 60, W4); p.rect(x + s * 25 + 3, g - 58, 1, 60, P1); p.line(x + s * 22, g - 42, x + s * 10, g - 56, W3, 3); } p.rect(x - 35, g - 65, 70, 9, W3); p.rect(x - 35, g - 65, 70, 2, W5); p.rect(x - 35, g - 57, 70, 1, P1); for (let i = -30; i < 34; i += 12) p.px(x + i, g - 61, W1);
  for (let k = -70; k < 24; k += 9) p.rect(x + k, g + 1, 6, 2, W2); p.rect(x - 74, g - 1, 98, 1, B3); const v = x - 86; p.poly([[v - 15, g - 18], [v + 16, g - 18], [v + 12, g - 4], [v - 11, g - 4]], W2); p.line(v - 16, g - 18, v + 16, g - 18, B3, 2); p.line(v - 5, g - 17, v - 3, g - 5, W4); p.line(v + 6, g - 17, v + 5, g - 5, W1); for (const o of [-8, 8]) { p.disc(v + o, g - 2, 3.4, P1); p.disc(v + o, g - 2, 1.8, B2); } boulder(p, v - 3, g - 17, 22, 9, 3);
}
function hideout(p, g, L) { // tábor banditů: ostrokůl, stan z cizích plachet, hlídka
  for (let x = 962; x < 1440; x += 8) { if (Math.abs(x - 1080) < 26 || Math.sin(x * .31) > .93) continue; const y = g(x), h = 30 + Math.sin(x * .7) * 5; p.poly([[x - 3, y + 2], [x - 3, y - h], [x, y - h - 6], [x + 3, y - h], [x + 3, y + 2]], W1); p.line(x - 3, y, x - 3, y - h, W3); } p.rect(962, g(1000) - 20, 92, 2, B3); p.rect(1108, g(1200) - 20, 330, 2, B3);
  const x = HIDEOUT, y = g(x) + 1; for (let j = 0; j < 58; j++) { const k = j / 58, hw = 6 + k ** .8 * 46; for (let i = -hw | 0; i <= hw; i++) { const strip = Math.floor((i / hw) * 5 + 10); p.px(x + i, y - 58 + j, Math.abs(i) > hw - 1.5 ? P1 : i > hw * .5 ? S1 : strip % 2 ? S2 : (strip * 3 + (j >> 4)) % 5 === 0 ? A1 : W4); } } p.poly([[x - 3, y - 36], [x - 13, y + 1], [x + 10, y + 1]], P1); p.line(x - 3, y - 36, x - 15, y + 1, D1, 2); p.line(x - 6, y - 66, x + 4, y - 54, W2, 2); p.line(x + 6, y - 66, x - 3, y - 54, W3, 2);
  p.rect(x + 14, y - 26, 9, 9, B3); p.rect(x + 15, y - 25, 7, 1, B5); p.line(x + 14, y - 26, x + 23, y - 17, B2);   // záplata
  for (const id of ['hlidka-0', 'hlidka-1']) { const l = L(id); for (const q of [l.x0 + 6, l.x1 - 8]) { p.rect(q, l.y + 4, 4, g(q) - l.y, W2); p.rect(q, l.y + 4, 1, g(q) - l.y, W4); } p.line(l.x0 + 8, g(l.x0) - 2, l.x1 - 8, l.y + 6, W1, 2); plank(p, l); }
  const a = L('hlidka-1'); for (let q = a.x0; q < a.x1; q += 7) p.line(q, a.y - 1, q + 1, a.y - 13, W3, 2); p.line(a.x0, a.y - 10, a.x1, a.y - 9, W4); for (const [q, s] of [[1000, 14], [1016, 12], [1008, 11]]) { const b = g(q) + 1 - (q === 1008 ? 14 : 0); p.rect(q, b - s, s, s, W3); p.rect(q, b - s, s, 1, W5); p.line(q, b - s, q + s, b, W1, 2); p.rect(q + s - 1, b - s, 1, s, P1); }
}

// ---- Štola ----
export const LAMPS = [[132, 78], [330, 92], [620, 84], [900, 80], [1180, 86], [1420, 78], [1640, 84], [1860, 80], [250, 340], [560, 356], [1130, 340], [1300, 338], [1530, 350], [1760, 340]];
export const FALLS = [[474, 96], [1004, 90], [668, 356], [1392, 340]];
export function mine(place) {
  const w = place.width, h = place.height, main = new Pix(w, h), wall = new Pix(1500, h), r = rng(5), solid = new Uint8Array((w >> 4) * (h >> 4)), cw = w >> 4, at = (x, y) => x < 0 || y < 0 || x >= w || y >= h || solid[(y >> 4) * cw + (x >> 4)];
  for (const [a, b, c, d] of place.rock) for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) solid[y * cw + x] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < wall.w; x++) wall.px(x, y, facet(x * .8, y * .8, 8, [P2, P3, P3, P4, P4]));
  for (let x = 60; x < wall.w; x += 180) { wall.rect(x, 0, 8, h, W1); wall.rect(x, 0, 2, h, W2); wall.rect(x - 30, 130 + (x * 7) % 60, 70, 5, W1); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) {
    let d = 14; for (let q = 1; q < 14; q++) if (!at(x - q, y) || !at(x + q, y) || !at(x, y - q) || !at(x, y + q)) { d = q; break; }
    const roof = !at(x, y - d) && d < 5, rough = d + Math.sin(x * .3 + y * .2) * 1.4; main.px(x, y, roof ? (d === 1 ? B4 : d < 3 ? B2 : B1) : d === 1 ? B1 : rough < 12.4 ? facet(x, y, 6, [P3, P4, B1, B1, B2]) : facet(x, y, 6, [P1, P2, P2, P3, P3]));
  }
  for (let x = 8; x < w; x += 7 + r() * 11) for (const y of [48, 64, 80, 96, 288]) if (at(x, y - 2) && !at(x, y + 1)) { const l = 3 + r() * 12; for (let j = 0; j < l; j++) main.rect(x - (1 - j / l) * 2.4, y + j, (1 - j / l) * 4.8 + 1, 1, j < 2 ? P4 : r() > .5 ? B1 : B2); }   // krápníky
  const beam = (x, top, g, half) => { for (const s of [-1, 1]) { main.rect(x + s * half - 3, top, 7, g - top, W2); main.rect(x + s * half - 3, top, 2, g - top, W4); main.rect(x + s * half + 3, top, 1, g - top, P1); main.line(x + s * (half - 3), top + 18, x + s * (half - 15), top + 5, W3, 3); } main.rect(x - half - 9, top, half * 2 + 18, 7, W3); main.rect(x - half - 9, top, half * 2 + 18, 1, W5); main.rect(x - half - 9, top + 6, half * 2 + 18, 1, P1); };
  for (const x of [160, 420, 680, 910, 1130, 1500, 1690]) { let t = 60; while (!at(x, t) && t > 40) t--; while (at(x, t)) t++; beam(x, t + 1, 224, 34); } for (const x of [260, 480, 640, 1140, 1570, 1800]) { let t = 420; while (!at(x, t - 1)) t--; beam(x, t + 1, 496, 38); }
  for (const l of place.ledges) { plank(main, l, 4); main.line(l.x0 + 3, l.y + 4, l.x0 + 3, l.y + 13, W1, 2); main.line(l.x1 - 4, l.y + 4, l.x1 - 4, l.y + 13, W1, 2); }
  for (const [a, b, g] of [[20, 720, 224], [864, 1340, 224], [1474, 1900, 224], [130, 900, 496], [1090, 1900, 496]]) { for (let x = a; x < b; x += 11) if (at(x, g + 2) && !at(x, g - 2) && r() > .12) { main.rect(x, g, 7, 2, W2); main.rect(x, g, 7, 1, W3); } for (let x = a; x < b; x++) if (!at(x, g - 2) && Math.sin(x * .013) > -.85) main.px(x, g - 1, x % 17 ? B2 : B4); }   // koleje, někde chybí
  for (const [v, g] of [[372, 224], [1610, 224], [1180, 496]]) { main.poly([[v - 15, g - 19], [v + 16, g - 19], [v + 12, g - 5], [v - 11, g - 5]], W2); main.line(v - 16, g - 19, v + 16, g - 19, B3, 2); main.line(v - 5, g - 17, v - 3, g - 6, W4); main.disc(v - 8, g - 3, 3.4, P1); main.disc(v + 8, g - 3, 3.4, P1); main.disc(v - 8, g - 3, 1.6, B2); main.disc(v + 8, g - 3, 1.6, B2); }
  for (let i = -20; i <= 20; i++) for (let y = 172 + i * i * .02; y < 225; y++) main.px(76 + i, y, y < 178 + i * i * .02 || Math.abs(i) > 17 ? A2 : y > 206 + Math.sin(i * .3) * 3 ? V4 : A3); beam(76, 164, 224, 26);   // světlo zvenku
  for (const [x, y] of LAMPS) { let t = y; while (!at(x, t - 1) && t > 0) t--; main.line(x, t, x, y - 7, P4); main.rect(x - 3, y - 7, 7, 2, B2); main.rect(x - 3, y - 5, 1, 8, B1); main.rect(x + 3, y - 5, 1, 8, B1); main.rect(x - 3, y + 3, 7, 2, B2); main.rect(x - 2, y - 5, 5, 8, F3); }
  { const { x, y } = place.exits.find(e => e.id === 'hlubina'); for (let i = -23; i <= 23; i++) for (let j = 0; j < 15; j++) if (Math.abs(i) < 23 - Math.max(0, j - 9) * 1.6) main.px(x + i, y + j, P1); for (const s of [-1, 1]) { main.rect(x + s * 25 - 3, y - 7, 7, 13, W2); main.rect(x + s * 25 - 3, y - 7, 7, 2, W5); main.rect(x + s * 7 - 1, y - 21, 3, 34, W3); main.line(x + s * 25, y - 6, x + s * 3, y - 62, W2, 3); main.line(x + s * 25 - 1, y - 6, x + s * 3 - 1, y - 62, W4); } for (let j = -17; j < 12; j += 8) main.rect(x - 6, y + j, 13, 2, W4); main.disc(x, y - 60, 6, B1); main.disc(x, y - 60, 3, B3); main.line(x, y - 54, x, y - 22, W5); }   // sestup do Hlubiny pod trojnožkou
  return { main, void: P1, layers: [{ pix: wall, k: .5, ky: .7, x: 0, depth: 'NEAR' }], dust: [B2, B1] };
}

// ---- Skřetí doupě: všechno je tu kradené a nic se k ničemu nehodí ----
export const TORCHES = [[170, 170], [440, 158], [700, 176], [950, 164], [1150, 152], [1276, 150], [1520, 166]];
export const THRONE = 1420, POT = 760;
export function den(place, ground) {
  const w = place.width, main = new Pix(w, 270), wall = new Pix(1100, 270), g = x => Math.round(ground(x)), r = rng(8);
  for (let y = 0; y < 270; y++) for (let x = 0; x < wall.w; x++) wall.px(x, y, facet(x * .8, y * .8, 12, [P2, P3, V1, V2, V2])); for (let x = 90; x < wall.w; x += 150) { for (let k = -9; k < 90; k++) { const a = k / 90 * 2.6; wall.disc(x + Math.cos(a + .3) * 60, 214 - Math.sin(a) * 150, 4 - k * .025, k % 9 ? P4 : P5); } }   // žebra něčeho obrovského
  for (let x = 0; x < w; x++) { const t = 34 + Math.sin(x * .017) * 13 + jag(x, 3) * 15 + (x < 30 ? (30 - x) * .5 : 0) - (Math.abs(x - 1600) < 40 ? 70 : 0); for (let y = 0; y < t; y++) main.px(x, y, y > t - 2 ? B1 : y > t - 16 ? facet(x, y, 4, [P2, P4, P4, B1, B2]) : facet(x, y, 4, [P1, P2, P2, P3, P3])); if (r() > .9) for (let j = 0, l = 4 + r() * 16; j < l; j++) main.rect(x - (1 - j / l) * 2, t + j, (1 - j / l) * 4 + 1, 1, j & 1 ? P4 : B1); }
  soil(main, ground, w, 270, 25, { rim: B3, turf: B1, under: P4, body: P3, deep: P1, stone: [B1, B3] });
  for (const l of place.ledges) { for (const q of [l.x0 + 7, l.x1 - 11]) { main.line(q, l.y + 4, q + (q & 3) - 1, g(q) + 2, W1, 4); main.line(q - 1, l.y + 4, q + (q & 3) - 2, g(q) + 2, W3); } main.line(l.x0 + 9, g(l.x0) - 6, l.x1 - 9, l.y + 8, W2, 2); plank(main, l, l.x0); for (let q = l.x0 + 4; q < l.x1; q += 19) { main.rect(q, l.y - 1, 5, 7, B2); main.px(q + 2, l.y + 6, B2); } }   // provazy místo hřebíků
  main.line(680, 143, 720, 143, W2, 2); for (let x = 682; x < 720; x += 6) main.rect(x, 143, 4, 2, W4);
  for (const [x, y] of [[600, 142], [760, 142], [1370, 136]]) { main.poly([[x - 26, y], [x - 18, y - 26], [x + 3, y - 35], [x + 21, y - 24], [x + 26, y]], W2); for (let k = -20; k < 22; k += 7) main.line(x + k, y - 1, x + k * .5, y - 31, k % 2 ? W3 : B1, 2); main.poly([[x - 7, y], [x - 4, y - 17], [x + 6, y - 16], [x + 8, y]], P1); main.rect(x + 11, y - 16, 7, 6, F3); main.line(x - 27, y - 1, x - 18, y - 27, W5); }
  const p = g(POT); main.line(POT - 24, p + 1, POT, p - 38, W2, 3); main.line(POT + 24, p + 1, POT, p - 38, W2, 3); main.line(POT, p - 38, POT, p - 27, B2); for (let j = 0; j < 17; j++) { const q = Math.sqrt(1 - ((j - 5) / 13) ** 2) * 15; main.rect(POT - q, p - 26 + j, q * 2, 1, P1); main.rect(POT - q, p - 26 + j, 4, 1, B1); } main.rect(POT - 15, p - 27, 31, 2, B2); main.line(POT - 9, p, POT + 8, p - 5, W1, 3); main.line(POT + 9, p, POT - 7, p - 5, W2, 3);
  const y = g(THRONE); for (let k = 0; k < 9; k++) { const a = (k - 4) * .23; main.line(THRONE + k * 3 - 12, y - 32, THRONE + Math.sin(a) * 46, y - 40 - Math.cos(a) * 24, k & 1 ? B3 : W3, 2); } main.poly([[THRONE - 20, y + 1], [THRONE - 17, y - 42], [THRONE + 17, y - 42], [THRONE + 20, y + 1]], W2); main.poly([[THRONE - 12, y - 14], [THRONE - 11, y - 37], [THRONE + 11, y - 37], [THRONE + 12, y - 14]], A1); main.rect(THRONE - 22, y - 18, 44, 5, W4); main.rect(THRONE - 22, y - 13, 44, 1, P1); main.disc(THRONE, y - 47, 6, B3); main.rect(THRONE - 3, y - 48, 2, 3, P1); main.rect(THRONE + 2, y - 48, 2, 3, P1);
  for (const [x, s] of [[250, 1], [560, 2], [980, 3], [1190, 4], [1330, 5], [1490, 6]]) { const b = g(x) + 1; for (let k = 0; k < 9; k++) { const a = x + (r() - .5) * 38, q = b - r() * 8; main.line(a, q, a + 4 + r() * 6, q - 2 + r() * 4, k % 3 ? B3 : B2, 2); } main.disc(x, b - 9, 4, B4); main.px(x - 1, b - 9, P1); main.px(x + 2, b - 9, P1); }
  for (const x of [380, 1110]) { const b = g(x) + 1; main.rect(x, b - 22, 21, 22, W2); main.rect(x, b - 22, 21, 2, W5); main.rect(x, b - 12, 21, 2, B2); main.poly([[x + 4, b - 22], [x + 12, b - 32], [x + 24, b - 22]], S2); main.rect(x + 23, b - 13, 12, 13, W3); main.rect(x + 23, b - 13, 12, 1, W5); }
  const e = 1600, eg = g(e); for (let k = 0; k < 2; k++) main.line(e - 9 + k * 17, 0, e - 8 + k * 17, eg + 2, k ? W2 : W4, 2); for (let q = 6; q < eg; q += 11) main.line(e - 8, q, e + 8, q + (q % 3) - 1, W3, 2);
  for (const [x, q] of TORCHES) { main.line(x, q, x - 1, q + 13, W2, 3); main.rect(x - 3, q - 1, 6, 4, B2); }
  return { main, void: P1, layers: [{ pix: wall, k: .4, x: 0, depth: 'NEAR' }], dust: [B2, P5] };
}
