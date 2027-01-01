// Zvonové patro za rána, kdy zvon nezazvoní. Svět 960 px, prkna ve výšce 224, hraje se mezi 240 a 720.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { LAYER } from '../light.js';
import { ROCK, arch, ashlar, cornice } from './city/kit.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, F2, F3, F4, X1, X2, R3 } = C;
export const W = 960, G = 224, BAYS = [172, 300, 428, 532, 660, 788], LAMPS = [{ x: 236, y: 150 }, { x: 724, y: 150 }];
const SILL = 188;
/** Okna dole ve městě, která platí za návraty: [x v dálce, y, čí]. */
export const PAYERS = [[196, 172], [262, 180], [318, 168]];

/** Zdi věže s oblouky, kterými je vidět město. Průhledné pixely jsou otvory. */
export function buildWalls() {
  const p = new Pix(W, 270), k = ROCK.zed, r = rng(41); ashlar(p, 0, 0, W, G, k, 17, 13, 29);
  for (const x of BAYS) arch(p, x, 84, 132, k, () => 0, SILL);
  cornice(p, 120, 840, SILL, k, 4);
  // čárky a jména: každý sloupek mezi oblouky je popsaný, čím blíž zvonu, tím hustěji
  const scratch = (x0, x1, y0, y1, many) => { for (let y = y0; y < y1; y += 5) for (let x = x0; x < x1;) { const n = 3 + r() * 9 | 0; if (r() < many) for (let i = 0; i < n && x + i < x1; i++) { const c = p.get(x + i, y); if (c) { p.px(x + i, y + (r() > .6 ? 1 : 0), i % 3 === 1 ? B1 : P1); if (i % 4 === 0) p.px(x + i, y - 1, P1); } } x += n + 3; } };
  for (const [a, m] of [[226, .55], [354, .8], [598, .8], [726, .55]]) scratch(a, a + 20, 74, 184, m); scratch(478, 484, 90, 180, .9); scratch(20, 112, 60, 190, .35); scratch(848, 940, 40, 200, .35); scratch(240, 720, 196, 221, .6);
  // kout, kde někdo čtyřicet let spí: deka, svíčky, hromada křídy
  p.rect(138, 206, 74, 18, W2); p.rect(138, 206, 74, 2, W4); p.rect(140, 220, 4, 4, W1); p.rect(206, 220, 4, 4, W1); p.poly([[142, 198], [166, 195], [208, 200], [212, 208], [138, 208]], V2); p.poly([[142, 198], [166, 195], [172, 208], [138, 208]], V3); p.line(150, 200, 206, 204, V4); p.rect(140, 196, 16, 8, B3); p.rect(140, 196, 16, 2, B4);
  return p;
}
/** Trámová stolice, na které zvon visí, a kolo, přes které jde lano. */
export function buildFrame() {
  const p = new Pix(W, 270), beam = (x0, y0, x1, y1, t) => { p.line(x0, y0, x1, y1, P1, t + 2); p.line(x0, y0, x1, y1, W2, t); p.line(x0, y0 - t / 2 + 1, x1, y1 - t / 2 + 1, W4); };
  beam(120, 12, 840, 12, 11); beam(330, 52, 408, 14, 6); beam(630, 52, 552, 14, 6); for (const x of [330, 630]) { p.rect(x - 5, 46, 10, 12, B2); p.rect(x - 5, 46, 10, 2, B4); }
  for (let x = 140; x < 830; x += 47) { p.px(x, 10, B3); p.px(x, 14, P1); } p.disc(480, 18, 13, P1); p.disc(480, 18, 12, W3); p.disc(480, 18, 9, W1); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p.line(480, 18, 480 + Math.cos(a) * 11, 18 + Math.sin(a) * 11, W4); } p.disc(480, 18, 4, B1); p.disc(479, 17, 2, B3);
  return p;
}
export function buildFloor() {
  const p = new Pix(W, 270), r = rng(23);
  for (let y = G; y < 270; y++) for (let x = 0; x < W; x++) { const d = y - G, row = d < 3 ? 0 : d < 10 ? 1 : d < 20 ? 2 : d < 33 ? 3 : 4, edge = [0, 3, 10, 20, 33].includes(d); p.px(x, y, d === 0 ? W5 : edge ? W1 : (x + row * 73) % 134 === 0 ? P2 : ((x + row * 57) / 21 | 0) * 7919 % 5 === (y - G) % 5 ? W4 : row > 2 ? W2 : W3); }
  for (let i = 0; i < 120; i++) { const x = r() * W, y = G + 2 + r() * 42; p.rect(x, y, 2 + r() * 8, 1, r() > .6 ? W4 : W1); }
  // vyježděná stopa pod zvonem: kudy se houpe, tam jsou prkna světlá
  for (let x = 366; x <= 594; x++) { const k = 1 - Math.abs(x - 480) / 115; for (let y = G + 4; y < G + 4 + k * 15; y++) if ((x * 7 + y * 13) % 11 < 5 * k + 1) p.px(x, y, W5); }
  for (const x of [366, 594]) for (let j = 0; j < 12; j++) p.px(x, G + 4 + j, j % 3 ? B3 : B2);
  return p;
}
/**
 * Velký zvon. x, y = závěs, len = délka závěsu ke spodnímu okraji, a = výchylka v radiánech.
 * whole = vrácený chybějící kousek. Kreslí se otočený, pixel po pixelu, aby se při houpání netrhal.
 */
export function drawGreatBell(put, x, y, len, a, { whole = false, t = 0 } = {}, layer = LAYER.NEAR) {
  const H = 58, co = Math.cos(a), si = Math.sin(a), cx = x + si * (len - H / 2), cy = y + co * (len - H / 2), R = 46;
  for (let v = 8; v < len - H; v++) { const X = x + si * v, Y = y + co * v, l = (v >> 2) % 3; for (let i = -2; i <= 2; i++) put(X + co * i, Y - si * i, Math.abs(i) === 2 ? P1 : l === 2 ? B1 : i < 0 ? B3 : B2, layer); }
  const half = k => k < 0 ? 0 : k < .1 ? 9 + k * 70 : 16 + (k - .1) * 7 + Math.max(0, k - .55) ** 2 * 52;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const u = i * co - j * si, v = i * si + j * co + H / 2, k = v / H; if (k < -.06 || k > 1) continue;
    if (k < 0) { if (Math.abs(u) < 6) put(cx + i, cy + j, Math.abs(u) > 4 ? P1 : B2, layer); continue; }
    const w = half(k), s = u / w; if (Math.abs(s) > 1) continue;
    const gap = !whole && u > 5 + Math.abs((v * .7 % 6) - 3) * .6 && u < 17 - (H - v) * .25 + Math.abs((v * .9 % 5) - 2) && v > H - 21; if (gap) continue;
    const rim = Math.abs(s) > 1 - 1.3 / w || k > .975, band = Math.abs(k - .2) < .018 || Math.abs(k - .24) < .018 || Math.abs(k - .8) < .02, mend = whole && v > H - 21 && u > 4 && u < 18 && (Math.abs(u - 5 - Math.abs((v * .7 % 6) - 3) * .6) < .8 || Math.abs(u - 17 + (H - v) * .25) < .8);
    put(cx + i, cy + j, mend ? F4 : rim ? P1 : band ? (s < -.2 ? V6 : V3) : s < -.72 ? V3 : s < -.42 ? V6 : s < -.1 ? V5 : s < .45 ? V4 : s < .8 ? V3 : V2, layer);
  }
  // žádné srdce uvnitř: jen prázdný hák
  for (let v = 0; v < 9; v++) put(x + si * (len + v - 4), y + co * (len + v - 4), v > 6 ? B3 : B1, layer); void t;
}
/** Lano s vlněným úchopem, které visí vedle a nikdo ho nedrží. */
export function drawCord(put, x, y, t, lit = false, top = 0) {
  const o = j => Math.sin(t * .8 + x) * (j - top) * .012; for (let j = top; j < y - 24; j++) { put(x + o(j), j, j % 5 < 2 ? W2 : W4); put(x + 1 + o(j), j, j % 5 < 2 ? W4 : W5); put(x + 2 + o(j), j, P1); }
  for (let j = 0; j < 18; j++) { const q = j < 2 || j > 15 ? 1 : 2, X = x + o(y - 40); for (let i = -q; i <= q + 1; i++) put(X + i, y - 42 + j, i === q + 1 ? P1 : (j >> 1) % 3 === 0 ? A2 : (j >> 1) % 3 === 1 ? B5 : B4); }
  for (let j = 0; j < 8; j++) put(x + o(y - 24) + (j & 1), y - 24 + j, W4); if (lit) for (let i = 0; i < 5; i++) { const u = (t * .3 + i / 5) % 1; put(x + Math.sin(i * 2.6 + t) * 8, y - 14 - u * 40, i & 1 ? F3 : F4, LAYER.RAW); }
}
/** Okna platících dole ve městě: svítí, dokud ten den někomu patří. paid = kolik jich už zhaslo. */
export function drawPayers(put, cam, paid, t, back = 0) {
  PAYERS.forEach(([x, y], i) => { const X = Math.round(x - cam * .3 + 90), on = i >= paid || back > i / 3; for (let j = 0; j < 7; j++) for (let q = 0; q < 5; q++) put(X + q, y + j, q === 2 || j === 3 ? P2 : on ? (Math.sin(t * 5 + i) > .7 ? F4 : F3) : P2, LAYER.RAW); });
}
/** Kruh, který se rozběhne, když se někdo vrátí: jedovatá zeleň patří návratu po smrti. */
export function drawReturn(put, x, y, k) { const r = (1 - k) * 330; for (let q = 0; q < 3; q++) { const R = r - q * 16; if (R < 6) continue; for (let a = 0; a < Math.PI * 2; a += 1 / R) if (Math.sin(a * 17 + q * 2) > -.2 + (1 - k) * .8) put(x + Math.cos(a) * R, y + Math.sin(a) * R * .8, q & 1 ? X1 : X2, LAYER.RAW); } }
/** Co zbylo na zdi: jména mizí (vrácená rána), přibývá další (kdo zvoní), nebo je někdo zabílil (louže). */
export function drawWriting(put, mark, k) { if (!mark) return; const r = rng(9); for (let i = 0; i < 260 * k; i++) { const x = 244 + r() * 470, y = 198 + r() * 22, n = 3 + r() * 9; if (mark === 'lano') for (let j = 0; j < n; j++) put(x + j, y, j % 3 ? B5 : B4); else for (let j = 0; j < n + 4; j++) for (let q = 0; q < 3; q++) put(x + j, y + q, mark === 'vratit' ? B3 : B4); } }
