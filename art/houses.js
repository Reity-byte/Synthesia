// Stavebnice domů. Jeden předpis (objekt) = jeden dům. Základ, ze kterého se staví celé město.
// Mřížka: pole 40 px, přízemí 80 px, patro 64 px, střecha po 7 px řadách. Dveře 24x46 (hrdina má 33 px).
import { C } from './palette.js';
import { Pix, rng, bayer } from './pix.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, D1, D2 } = C;
export const BAY = 40, GROUND = 80, FLOOR = 64, PAD = 30;

// ---- materiály: [hluboký stín, stín, základ, světlo, hrana]
export const WALLS = {
  ruze: [P2, P3, P4, P5, D1], medenka: [V1, V2, V3, V4, V5], slama: [W2, W3, W4, W5, S4], kost: [B1, B2, B3, B4, B5], modra: [V1, A1, A2, A3, V6],
};
export const STONE = { medena: [V1, V2, V3, V4], svestka: [P1, P2, P3, P4], kost: [P3, B1, B2, B3] };
export const ROOFS = { medenka: [V1, V2, V3, V4, V5], palena: [P2, S1, S2, S3, S4], bridlice: [P1, P2, P3, B1, B2], doskova: [W1, W2, W3, W4, W5] };

const h2 = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5; return n - Math.floor(n); };
function noise(x, y, s) { // hladký šum pro shluky
  const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h2(X, Y, s) * (1 - u) + h2(X + 1, Y, s) * u) * (1 - v) + (h2(X, Y + 1, s) * (1 - u) + h2(X + 1, Y + 1, s) * u) * v;
}
const dith = (x, y) => (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16;

// ---- zdi
export function wallStone(p, x0, x1, y0, y1, [j, d, b, l], seed, calm = .55) {
  const r = rng(seed);
  for (let y = y0, row = 0; y < y1; row++) {
    const h = Math.min(y1 - y, 7 + (r() * 3 | 0));
    for (let x = x0 - (row & 1) * 7; x < x1;) {
      const w = 11 + (r() * 9 | 0), tone = r(), c = tone > .78 + (.55 - calm) ? l : tone < .2 ? d : b, quiet = noise(x / 40, y / 24, seed) > calm;
      for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) {
        const X = x + i; if (X < x0 || X >= x1) continue;
        const e = i === w - 1 || k === h - 1, corner = (i === 0 || i === w - 2) && (k === 0 || k === h - 2);
        p.px(X, y + k, e ? (quiet ? d : j) : corner ? d : quiet ? b : k === 0 ? (c === l ? l : l) : k === h - 2 && c !== d ? d : c);
      }
      x += w;
    }
    y += h;
  }
}
export function wallPlaster(p, x0, x1, y0, y1, [dd, d, b, l, hi], seed) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const n = noise(x / 26, y / 17, seed) + .16 * noise(x / 5, y / 5, seed + 1), top = y - y0, bot = y1 - y;
    let c = n > .78 ? l : n < .2 ? d : b;
    const sh = 7 + 3 * noise(x / 9, 0, seed); // stín pod okapem nebo patrem
    if (top < sh - 3) c = dd; else if (top < sh + 3 && (sh + 3 - top) / 6 > dith(x, y)) c = d;
    const damp = 5 + 12 * noise(x / 11, 3, seed) ** 2; if (bot < damp) c = bot < damp - 2 || dith(x, y) > .5 ? d : c;
    const brick = noise(x / 15 + 9, y / 10, seed + 5); // opadaná omítka: cihly, světlá hrana dole, stín nahoře
    if (brick > .77) { const up = noise(x / 15 + 9, (y - 1) / 10, seed + 5) <= .77, dn = noise(x / 15 + 9, (y + 1) / 10, seed + 5) <= .77, ry = y >> 2; c = up ? dd : dn ? hi : y % 4 === 3 || (x + (ry & 1) * 4) % 8 === 0 ? P2 : h2((x + (ry & 1) * 4) >> 3, ry, seed) > .6 ? S1 : P3; }
    p.px(x, y, c);
  }
  const r = rng(seed + 3);
  for (let n = 0; n < (x1 - x0) / 45; n++) { let x = x0 + r() * (x1 - x0), y = y0 + 12 + r() * 14; for (let k = 0; k < 9 + r() * 12; k++) { if (x > x0 && x < x1 && y < y1) p.px(x, y, d); x += r() > .5 ? 1 : r() > .5 ? -1 : 0; y++; } }
}
export function wallPlanks(p, x0, x1, y0, y1, seed) {
  const r = rng(seed);
  for (let x = x0; x < x1;) {
    const w = 6 + (r() * 4 | 0), t = r(), b = t > .75 ? W4 : t < .25 ? W2 : W3, cut = r() > .8 ? r() * 6 | 0 : 0, nail = y0 + 9 + (r() * 3 | 0);
    for (let y = y0; y < y1 - cut; y++) for (let i = 0; i < w && x + i < x1; i++) p.px(x + i, y, i === w - 1 ? W1 : i === 0 ? (b === W4 ? W5 : W4) : y - y0 < 5 ? W1 : noise((x + i) * .9, y / 13, seed) > .78 ? W2 : b);
    p.px(x + 2, nail, B2); p.px(x + 2, y1 - 9, B2);
    if (r() > .82) { const y = y0 + 16 + r() * (y1 - y0 - 34); p.rect(x - 2, y, w + 5, 8, W4); p.rect(x - 2, y, w + 5, 1, W5); p.rect(x - 2, y + 7, w + 5, 1, W1); p.px(x, y + 3, P1); p.px(x + w, y + 4, P1); }
    x += w;
  }
}
// ---- trámy: tesaný trám s létem dřeva a kolíky
export function timber(p, x0, y0, x1, y1, t = 5) {
  const L = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1, v = Math.abs(y1 - y0) > Math.abs(x1 - x0), a = -(t >> 1);
  for (let k = 0; k <= L; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / L), y = Math.round(y0 + (y1 - y0) * k / L);
    for (let i = 0; i < t; i++) { const c = i === 0 ? W4 : i === t - 1 ? W1 : h2(k >> 3, i, x0 + y0) > .8 ? W3 : i === t - 2 ? W2 : (k % 19 < 2 && i === 2 ? W1 : W2); v ? p.px(x + a + i, y, c) : p.px(x, y + a + i, c); }
    v ? p.over(x + a + t, y, P2) : p.over(x, y + a + t, P2);
  }
}
const peg = (p, x, y) => { p.px(x, y, W5); p.px(x + 1, y, W1); p.px(x, y + 1, W1); };

// ---- střecha
function tileRow(p, xa, xb, y, m, row, seed, clip) {
  for (let x = xa - (row & 1) * 4 - 8; x < xb + 8; x += 8) {
    const n = noise(x / 34, row / 2.6, seed) + .3 * h2(x, row, seed), c = n > .92 ? m[3] : n < .34 ? m[1] : m[2], gone = h2(x, row, seed + 9) > .985;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) {
      if (j > 6 && (i < j - 6 || i > 13 - j)) continue; const X = x + i, Y = y + j; if (X < xa || X >= xb || (clip && !clip(X, Y))) continue;
      const edge = i === 7 || (j >= 7 && (i === j - 6 || i === 13 - j)) || j === 8;
      p.px(X, Y, gone ? m[0] : edge ? m[0] : j === 0 ? m[1] : i === 0 && j < 7 ? (c === m[1] ? m[2] : m[3]) : j === 6 && i > 1 && i < 5 && n > .8 ? m[4] : c);
    }
  }
}
export function roofSide(p, x0, x1, yb, h, kind, seed, slope = 5) {
  const m = ROOFS[kind], rows = Math.round(h / 7), w = x1 - x0, sag = x => Math.round(Math.sin((x - x0) / w * Math.PI) * 2);
  p.rect(x0 - 2, yb, w + 4, 4, P1);
  for (let r = 0; r < rows; r++) { const y = yb - h + r * 7, ex = (rows - 1 - r) * slope; tileRow(p, x0 - 9 + ex, x1 + 9 - ex, y, m, r, seed); }
  const a = x0 - 9 + (rows - 1) * slope, b = x1 + 9 - (rows - 1) * slope; // hřebenáče
  for (let x = a - 2; x < b + 2; x += 9) { p.rect(x, yb - h - 3, 8, 5, m[2]); p.rect(x, yb - h - 3, 7, 1, m[4]); p.rect(x + 8, yb - h - 3, 1, 5, m[0]); p.rect(x, yb - h + 2, 8, 1, m[0]); }
  for (let r = 0; r < rows; r++) { const y = yb - h + r * 7, ex = (rows - 1 - r) * slope; p.rect(x0 - 11 + ex, y, 3, 8, W3); p.rect(x0 - 11 + ex, y, 1, 8, W4); p.rect(x1 + 8 - ex, y, 3, 8, W2); p.rect(x1 + 10 - ex, y, 1, 8, P1); }
  for (let x = x0 - 4; x < x1 + 4; x += 12) { p.rect(x, yb + 2, 4, 5, W2); p.rect(x, yb + 2, 1, 5, W4); p.rect(x, yb + 7, 4, 1, P1); } // hlavy krokví
  p.rect(x0 - 11, yb + 1, w + 22, 2, B1); p.rect(x0 - 11, yb + 1, w + 22, 1, B2); // okap
  for (let i = 0; i < w; i++) { const n = noise(i / 13, 1, seed + 4); if (n > .66) for (let j = 0; j < (n - .66) * 26; j++) p.over(x0 + i, yb - 1 - j, j > 3 ? V3 : (i + j) % 3 ? V4 : V5); } // mech
}
function roofGable(p, x0, x1, yb, h, kind, seed) { // štít do ulice; zeď už je hotová
  const m = ROOFS[kind], cx = (x0 + x1) / 2, L = x1 - cx + 12, T = 13;
  for (let k = 0; k <= L; k++) for (const s of [-1, 1]) {
    const y = yb + 6 - (1 - k / L) * (h + 8), x = Math.round(cx + s * k);
    for (let j = 0; j < T + 6; j++) {
      const seg = Math.floor(k / 7), u = k % 7, c = h2(seg, s, seed) > .75 ? m[3] : h2(seg, s, seed) < .25 ? m[1] : m[2];
      p.px(x, y + j, j === 0 ? m[4] : j < 8 ? (u === 6 ? m[0] : j === 7 ? m[0] : u === 0 ? m[3] : c) : j < 13 ? (j === 8 ? W4 : j === 12 ? W1 : W3) : P2);
    }
  }
  p.rect(cx - 3, yb - h - 8, 7, 12, W3); p.rect(cx - 3, yb - h - 8, 2, 12, W5); p.rect(cx + 3, yb - h - 8, 1, 12, W1); p.poly([[cx - 4, yb - h - 8], [cx + .5, yb - h - 14], [cx + 5, yb - h - 8]], W4);
}
export function chimney(p, x, y, h, seed) {
  wallStone(p, x, x + 18, y, y + h, STONE.svestka, seed); p.rect(x, y, 2, h, P4); p.rect(x + 16, y, 2, h, P1);
  p.rect(x - 3, y - 2, 24, 5, P4); p.rect(x - 3, y - 2, 24, 1, P5); p.rect(x - 3, y + 3, 24, 1, P1);
  for (const i of [2, 10]) { p.rect(x + i, y - 8, 6, 6, S1); p.rect(x + i, y - 8, 1, 6, S2); p.rect(x + i - 1, y - 9, 8, 2, S2); p.rect(x + i + 1, y - 9, 4, 1, P1); }
}

// ---- okno. Kreslí se každý snímek, protože reaguje na hrdinu.
// o: {lit, shut, peek 0..1, look -1/1, who, blink, style 0..2, flowers, night, t}
export function drawWindow(p, x, y, o = {}) {
  const w = 16, h = 24, lit = o.lit && !o.shut, st = o.style || 0;
  p.rect(x - 11, y - 4, 22, h + 6, W2); p.rect(x - 11, y - 4, 22, 1, W4); p.rect(x - 11, y - 4, 1, h + 6, W4); p.rect(x + 10, y - 3, 1, h + 5, W1); // rám
  p.rect(x - 13, y - 6, 26, 3, W3); p.rect(x - 13, y - 6, 26, 1, W5); p.rect(x - 12, y - 3, 24, 1, P1); // římsa
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = lit ? (j < 5 ? F2 : i > 3 && i < 12 && j > 8 && j < 19 ? F4 : F3) : o.night ? P1 : j < 4 ? P1 : (i + j) % 17 < 3 ? A1 : P2; // odlesk oblohy ve skle
    if (st === 2 && j < 5 && (i < 4 - j || i > 11 + j)) c = W2; p.px(x - 8 + i, y + j, c);
  }
  if (lit) for (let j = 0; j < h; j++) for (let i = 0; i < 4 - (j >> 3); i++) { p.px(x - 8 + i, y + j, i === 0 ? D1 : D2); p.px(x + 7 - i, y + j, i === 0 ? D1 : D2); } // závěsy
  if (o.peek > .1 && !o.shut) {
    const up = y + h - Math.round(o.peek * 15), hair = [W3, B3, P3, W5][o.who % 4], coat = [V4, P5, A2, W4][o.who % 4], q = (dx, dy, bw, bh, c) => p.rect(x + dx, up + dy, bw, Math.max(0, Math.min(bh, y + h - up - dy)), c);
    q(-5, 0, 10, 15, P1); q(-4, 1, 8, 4, hair); q(-4, 4, 8, 7, S3); q(-4, 4, 2, 5, hair); q(-4, 11, 8, 4, coat); q(-1, 8, 3, 1, S2);
    if (!o.blink && o.peek > .6) { p.px(x - 2 + (o.look > 0 ? 2 : 0), up + 6, P1); p.px(x + 1 + (o.look > 0 ? 1 : 0), up + 6, P1); }
  }
  if (!o.shut) { // příčky: kříž nebo olověné kosočtverce
    if (st === 1) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if ((i + j) % 8 === 0 || (i - j + 64) % 8 === 0) p.px(x - 8 + i, y + j, lit ? W3 : B1); }
    else { p.rect(x - 1, y, 2, h, W3); p.rect(x - 8, y + 10, w, 1, W3); p.rect(x - 8, y + 11, w, 1, W1); }
  }
  for (const s of [-1, 1]) { // okenice s panty a výřezem
    const sx = o.shut ? (s < 0 ? x - 8 : x) : s < 0 ? x - 19 : x + 11, m = o.shutter || [V1, V2, V3, V5];
    p.rect(sx, y - 1, 8, 26, m[2]); p.rect(sx, y - 1, 8, 1, m[3]); p.rect(sx, y - 1, 1, 26, m[3]); p.rect(sx + 7, y, 1, 25, m[0]); p.rect(sx, y + 24, 8, 1, m[0]);
    for (let j = 9; j < 22; j += 3) { p.rect(sx + 2, y + j, 4, 1, m[1]); p.rect(sx + 2, y + j + 1, 4, 1, m[3]); }
    p.px(sx + 3, y + 3, P1); p.px(sx + 4, y + 3, P1); p.px(sx + 3, y + 4, P1); p.px(sx + 4, y + 4, P1); p.px(sx + 3, y + 5, m[0]);
    for (const j of [2, 20]) p.rect(s < 0 ? sx + 5 : sx, y + j, 3, 1, B2);
  }
  p.rect(x - 13, y + h, 26, 3, W4); p.rect(x - 13, y + h, 26, 1, W5); p.rect(x - 13, y + h + 3, 26, 1, P1); for (const s of [-10, 8]) p.rect(x + s, y + h + 4, 2, 3, W2);
  if (o.flowers) { // truhlík
    p.rect(x - 10, y + h - 3, 20, 5, W2); p.rect(x - 10, y + h - 3, 20, 1, W4);
    for (let i = 0; i < 19; i++) { const g = 2 + h2(i, o.who, 3) * 4 | 0, sw = Math.sin((o.t || 0) * 1.4 + i * .5) > .5 ? 1 : 0; for (let j = 0; j < g; j++) p.px(x - 9 + i + (j > 2 ? sw : 0), y + h - 4 - j, j === 0 ? V2 : i % 3 ? V3 : V4); if (i % 4 === 1) { p.px(x - 9 + i + sw, y + h - 4 - g, o.who % 2 ? D1 : W5); p.px(x - 8 + i + sw, y + h - 4 - g, B4); } if (i % 6 === 2) p.rect(x - 9 + i, y + h + 2, 1, 3, V3); }
  }
}
export function door(p, x, yb, kind = 0, stone = STONE.svestka) { // x = střed
  const w = 24, h = 46, y = yb - h, l = x - 12;
  for (let a = 0; a <= 24; a++) { const t = Math.PI * (1 + a / 24); if (kind === 0) p.disc(x + Math.cos(t) * 14, y + 11 + Math.sin(t) * 14, 2.6, a % 4 === 0 ? stone[0] : a % 4 === 1 ? stone[3] : stone[2]); }
  for (let j = kind ? -4 : 11; j < h; j += 7) for (const s of [l - 5, l + w]) { const hh = Math.min(7, h - j); p.rect(s, y + j, 5, hh, stone[2]); p.rect(s, y + j, 5, 1, stone[3]); p.rect(s, y + j + hh - 1, 5, 1, stone[0]); }
  if (kind) { p.rect(l - 7, y - 6, w + 14, 5, W3); p.rect(l - 7, y - 6, w + 14, 1, W5); p.rect(l - 7, y - 1, w + 14, 1, P1); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (kind === 0 && j < 11 && (i - 11.5) ** 2 + (j - 11) ** 2 > 140) continue;
    const e = i === 0 || i === w - 1, k = i % 6; p.px(l + i, y + j, e || j < 2 ? P1 : k === 5 ? W1 : k === 0 ? W4 : noise(i, j / 9, x) > .72 ? W2 : W3);
  }
  for (const j of [13, 36]) { p.rect(l + 1, y + j, 15, 2, B1); p.rect(l + 1, y + j, 15, 1, B2); p.rect(l + 16, y + j - 1, 2, 4, B1); for (const i of [3, 8, 13]) p.px(l + i, y + j, B3); }
  p.rect(l + 9, y + 18, 6, 6, W1); p.rect(l + 10, y + 19, 4, 4, P1); p.rect(l + 12, y + 18, 1, 6, B1); // špehýrka
  p.rect(l + 19, y + 26, 2, 5, W5); p.px(l + 19, y + 31, F1); p.rect(l + 19, y + 32, 2, 1, P1);
  p.rect(l - 7, yb - 4, w + 14, 4, stone[2]); p.rect(l - 7, yb - 4, w + 14, 1, stone[3]); p.rect(l - 7, yb - 1, w + 14, 1, stone[0]); p.rect(l + 5, yb - 4, 9, 1, stone[2]); // prošlapaný schod
}
export function shop(p, x, yb, wall) { // výkladní pult se zbožím, 34 px
  p.rect(x - 17, yb - 52, 34, 30, W2); p.rect(x - 15, yb - 50, 30, 26, P1); p.rect(x - 15, yb - 39, 30, 2, W3); p.rect(x - 15, yb - 37, 30, 1, W1);
  for (let i = 0; i < 5; i++) { const c = [W4, B3, V4, S2, P5][i], X = x - 14 + i * 6; p.rect(X, yb - 44, 4, 5, c); p.rect(X, yb - 44, 1, 5, B4); p.rect(X, yb - 45, 3, 1, W2); }
  for (let i = 0; i < 4; i++) { const X = x - 14 + i * 8; p.rect(X, yb - 28, 6, 4, i & 1 ? W5 : V4); p.rect(X + 1, yb - 29, 4, 1, i & 1 ? S4 : V5); }
  p.rect(x - 20, yb - 24, 40, 4, W4); p.rect(x - 20, yb - 24, 40, 1, W5); p.rect(x - 20, yb - 20, 40, 1, P1); p.rect(x - 17, yb - 19, 34, 12, W2); for (let i = 0; i < 34; i += 8) p.rect(x - 17 + i, yb - 19, 1, 12, W1); p.rect(x - 17, yb - 54, 34, 3, W3); p.rect(x - 17, yb - 54, 34, 1, W5);
}
const ICON = {
  chleb: ['..wwwww..', '.wyywyyw.', 'wyywyywyw', 'wwwwwwwww', '.ooooooo.'], kovadlina: ['bbbbbbbbb', '.llllllbb', '...bbb...', '...bbb...', '..bbbbb..'],
  dzban: ['.lllll...', '.wwwwwoo.', '.wywww.o.', '.wywwwoo.', '.wwwww...'], bota: ['...ww....', '...ww....', '...www...', '..wwwwww.', '..ooooooo'], klic: ['.yyy.....', 'y...yyyyy', 'y...y.y.y', '.yyy.....'], luzko: ['w........', 'wll......', 'wllyyyyyw', 'wyyyyyyyw', 'w.......w'],
};
export function sign(p, x, y, icon, dir = 1) {
  p.rect(dir > 0 ? x : x - 22, y, 22, 2, B1); p.rect(dir > 0 ? x : x - 22, y, 22, 1, B2); p.line(x, y + 8, x + 8 * dir, y + 1, B1);
  const l = dir > 0 ? x + 5 : x - 20; p.rect(l + 2, y + 2, 1, 3, B2); p.rect(l + 12, y + 2, 1, 3, B2);
  p.rect(l, y + 5, 15, 13, W1); p.rect(l + 1, y + 6, 13, 11, V2); p.rect(l, y + 5, 15, 1, W4); p.rect(l, y + 5, 1, 13, W4);
  p.stamp(ICON[icon], l + 3, y + 9, { w: W4, y: W5, o: W2, b: B1, l: B3 });
}
export function ivy(p, x, yb, h, w, seed) { // břečťan: trsy listů, stín dole, světlo nahoře
  const r = rng(seed * 13 + 5), clump = [];
  for (let k = 0; k < 26; k++) { const v = r() ** 1.5, y = yb - 4 - v * h, sp = w * (1 - v * .55); clump.push([x + (r() - .5) * 2 * sp + Math.sin(v * 5) * 5, y, 3 + r() * 4]); }
  clump.sort((a, b) => a[1] - b[1]);
  for (const [cx, cy, q] of clump) for (let j = -q; j <= q; j++) for (let i = -q - 1; i <= q + 1; i++) { const e = (i / (q + 1)) ** 2 + (j / q) ** 2 + (h2(cx + i | 0, cy + j | 0, seed) - .5) * .7; if (e < 1 && cy + j < yb) p.over(cx + i, cy + j, j > q * .45 ? V1 : j < -q * .35 && i < q * .5 ? ((i + j) & 1 ? V5 : V4) : (i + j * 2) % 5 === 0 ? V2 : V3); }
}

// ---- složení domu
// Pole: 'okno' 'dvere' 'kram' 'prazdno'. style: 'hrazdeny' | 'omitka' | 'kamen' | 'prkna'
export function buildHouse(s) {
  const w = s.bays * BAY, up = s.floors || [], roofH = s.roofH || 49, H = GROUND + up.length * FLOOR + roofH + 34, p = new Pix(w + PAD * 2, H);
  const x0 = PAD, x1 = PAD + w, yb = H, wall = WALLS[s.wall || 'ruze'], stone = STONE[s.stone || 'svestka'], seed = s.seed || 1, windows = [], r = rng(seed * 31);
  const body = (a, b, c, d, style, k) => style === 'kamen' ? wallStone(p, a, b, c, d, stone, seed + k) : style === 'prkna' ? wallPlanks(p, a, b, c, d, seed + k) : wallPlaster(p, a, b, c, d, wall, seed + k);
  const frame = (a, b, y0, y1, bays, k) => { // hrázdění
    const n = bays.length, bw = (b - a) / n;
    for (let i = 0; i < n; i++) { const L = a + i * bw + 3, R = L + bw - 5; if (bays[i] === 'okno') { timber(p, L, y1 - 17, R, y1 - 17, 3); } else if (bays[i] === 'prazdno') { const t = r(); if (t > .5) timber(p, L, y1 - 4, R, y0 + 5, 4); if (t < .5 || t > .78) timber(p, R, y1 - 4, L, y0 + 5, 4); } }
    timber(p, a, y0 + 3, b - 1, y0 + 3, 5); for (let i = 0; i <= n; i++) { const X = Math.min(b - 3, a + i * bw + (i ? 0 : 2)); timber(p, X, y0 + 4, X, y1, 5); peg(p, X, y0 + 4); peg(p, X, y1 - 16); }
  };
  const place = (bays, a, b, yb2, isUp) => bays.forEach((t, i) => {
    const cx = Math.round(a + (i + .5) * (b - a) / bays.length);
    if (t === 'okno') windows.push({ x: cx, y: yb2 - (isUp ? 47 : 52), style: s.glass || 0, flowers: h2(i, isUp, seed) > .55, who: (seed + i * 3 + isUp * 5) % 8, shutter: SHUT[s.shutter || 0] });
    if (t === 'dvere') door(p, cx, yb2, s.doorKind || 0, stone); if (t === 'kram') shop(p, cx, yb2);
  });
  // přízemí
  const gy = yb - GROUND, gs = s.style === 'hrazdeny' ? (s.stoneBase ? 'kamen' : 'omitka') : s.style;
  body(x0, x1, gy, yb, gs, 1);
  if (gs !== 'kamen') { wallStone(p, x0 - 2, x1 + 2, yb - 15, yb, stone, seed + 9); p.rect(x0 - 3, yb - 17, w + 6, 2, stone[3]); p.rect(x0 - 3, yb - 15, w + 6, 1, stone[0]); }
  if (gs === 'kamen' || s.quoins) for (let y = gy, k = 0; y < yb; y += 10, k++) for (const side of [0, 1]) { const q = k & 1 ? 12 : 8, X = side ? x1 - q + 1 : x0 - 1; p.rect(X, y, q, 9, stone[3]); p.rect(X, y + 8, q, 1, stone[1]); p.rect(X, y + 9, q, 1, stone[0]); p.rect(side ? X : X + q - 1, y, 1, 9, stone[1]); }
  if (s.style === 'hrazdeny' && gs !== 'kamen') for (let i = 0; i <= s.bays; i++) { const X = i === s.bays ? x1 - 3 : x0 + i * BAY + (i ? 0 : 2); timber(p, X, gy + 4, X, yb - 17, 5); }
  if (s.ivy != null) ivy(p, x0 + s.ivy, yb, 66, 15, seed);
  place(s.ground, x0, x1, yb, 0);
  // patra, každé o kousek předsazené
  let y = gy, jut = 0;
  up.forEach((bays, f) => {
    jut += s.jut ?? 5; const a = x0 - jut, b = x1 + jut, t = y - FLOOR;
    body(a, b, t, y, s.style, 20 + f); if (s.style === 'hrazdeny') frame(a, b, t, y, bays, f);
    place(bays, a, b, y, 1);
    for (let i = 0; i <= s.bays; i++) { const X = a + 4 + i * (b - a - 10) / s.bays; for (let j = 0; j < 8; j++) { p.rect(X, y + 5 + j, 5, 1, j > 6 - (jut ? 0 : 3) ? W1 : W2); p.px(X, y + 5 + j, W4); } p.px(X + 2, y + 9, W1); } // krakorce
    timber(p, a - 3, y + 2, b + 2, y + 2, 7); for (let X = a + 6; X < b; X += 26) { p.rect(X, y + 1, 3, 3, W1); p.px(X, y + 1, W5); }
    y = t;
  });
  const a = x0 - jut, b = x1 + jut, cx = (a + b) / 2;
  if (s.chimney != null && s.roof !== 'stit') chimney(p, x0 + s.chimney, y - roofH - 16, 34, seed + 7);
  if (s.roof === 'stit') {
    if (s.chimney != null) chimney(p, x0 + s.chimney, y - roofH * .72, roofH * .72, seed + 7);
    const tri = new Pix(p.w, p.h), keep = p.d.slice(); body(a, b, y - roofH, y, s.style === 'kamen' ? 'omitka' : s.style, 40);
    if (s.style !== 'prkna') { timber(p, a, y - 2, b, y - 2, 5); timber(p, a, y - roofH * .45, b, y - roofH * .45, 4); for (const k of [-.5, .5]) { timber(p, cx + k * (b - a) * .5, y - 4, cx + k * (b - a) * .5, y - roofH * .45, 4); timber(p, cx + k * (b - a) * .9, y - 4, cx + k * (b - a) * .52, y - roofH * .42, 4); } timber(p, cx, y - roofH * .45, cx, y - roofH, 4); }
    tri.poly([[a - 2, y + 1], [cx, y - roofH - 2], [b + 2, y + 1]], 1); for (let i = 0; i < keep.length; i++) if (!tri.d[i] && i < y * p.w) p.d[i] = keep[i];
    if (roofH > 60) windows.push({ x: Math.round(cx), y: Math.round(y - 38), style: 1, who: seed % 8, shutter: SHUT[s.shutter || 0], attic: 1 });
    roofGable(p, a, b, y, roofH, s.roofKind || 'medenka', seed);
  } else {
    roofSide(p, a, b, y, roofH, s.roofKind || 'medenka', seed + 3, s.slope ?? 5);
    for (const d of s.dormers || []) { // vikýř
      const X = x0 + d, Y = y - 12; wallPlaster(p, X - 11, X + 12, Y - 22, Y, wall, seed + d); p.rect(X - 11, Y - 22, 2, 22, W3); p.rect(X + 10, Y - 22, 2, 22, W2); p.rect(X - 11, Y, 23, 1, P1);
      p.rect(X - 6, Y - 17, 13, 15, W2); p.rect(X - 5, Y - 16, 11, 13, F3); p.rect(X - 5, Y - 16, 11, 3, F2); p.rect(X, Y - 16, 1, 13, W2); p.rect(X - 5, Y - 10, 11, 1, W2); p.rect(X - 7, Y - 2, 15, 2, W4);
      const m = ROOFS[s.roofKind || 'medenka']; for (let k = 0; k <= 17; k++) for (const q of [-1, 1]) for (let j = 0; j < 7; j++) p.px(X + q * k, Y - 34 + k * .85 + j, j === 0 ? m[4] : j > 5 ? P1 : j === 5 ? W4 : k % 6 === 5 ? m[0] : m[2]);
    }
  }
  if (s.pipe) { const X = x1 - 5; p.rect(X, y + 3, 4, yb - y - 8, B1); p.rect(X, y + 3, 1, yb - y - 8, B2); for (let j = y + 18; j < yb - 14; j += 30) { p.rect(X - 1, j, 6, 3, B2); p.rect(X - 1, j + 2, 6, 1, P1); } p.rect(X + 1, yb - 7, 7, 4, B1); p.rect(X + 1, yb - 7, 7, 1, B2); }
  if (s.sign) sign(p, x0 + s.sign[1], yb - 78, s.sign[0], s.sign[2] || 1);
  // křivost: celý dům se nakloní o pár pixelů
  const lean = s.lean || 0;
  if (lean) { const c = p.d.slice(); for (let j = 0; j < H; j++) { const o = Math.round(lean * (1 - j / H) * (.6 + .4 * Math.sin(j * .02))); for (let i = 0; i < p.w; i++) p.d[j * p.w + i] = i - o >= 0 && i - o < p.w ? c[j * p.w + i - o] : 0; } for (const q of windows) q.x += Math.round(lean * (1 - q.y / H) * (.6 + .4 * Math.sin(q.y * .02))); }
  return { pix: p, windows, w: p.w, h: H };
}
const SHUT = [[V1, V2, V3, V5], [P1, P3, P4, P5], [V1, A1, A2, A3], [W1, W2, W3, W5], [P3, B1, B2, B4]];

// ---- hotové předpisy
export const PRESETS = {
  'Hrázděný dům': { bays: 6, style: 'hrazdeny', wall: 'ruze', ground: ['okno', 'prazdno', 'prazdno', 'dvere', 'okno', 'prazdno'], floors: [['okno', 'prazdno', 'okno', 'okno', 'prazdno', 'okno']], roofH: 49, roofKind: 'medenka', dormers: [70, 172], chimney: 24, lean: 2, seed: 21, pipe: 1 },
  'Pekárna': { bays: 4, style: 'hrazdeny', wall: 'medenka', stone: 'medena', ground: ['prazdno', 'prazdno', 'prazdno', 'dvere'], roof: 'stit', roofH: 88, roofKind: 'palena', chimney: 118, lean: -2, seed: 41, sign: ['chleb', 118], shutter: 1 },
  'Krčma': { bays: 5, style: 'hrazdeny', stoneBase: 1, wall: 'slama', stone: 'svestka', ground: ['okno', 'dvere', 'okno', 'okno', 'prazdno'], floors: [['okno', 'prazdno', 'okno', 'prazdno', 'okno']], roofH: 42, roofKind: 'bridlice', chimney: 150, dormers: [100], sign: ['dzban', 42], lean: -3, seed: 8, glass: 1, shutter: 3, ivy: 182 },
  'Činžák': { bays: 3, style: 'omitka', wall: 'kost', stone: 'kost', ground: ['dvere', 'okno', 'okno'], floors: [['okno', 'okno', 'okno'], ['okno', 'prazdno', 'okno']], jut: 2, roofH: 35, roofKind: 'palena', chimney: 84, lean: 4, seed: 15, pipe: 1, shutter: 2 },
  'Kovárna': { bays: 4, style: 'kamen', wall: 'slama', stone: 'kost', ground: ['dvere', 'kram', 'prazdno', 'okno'], roofH: 49, roofKind: 'bridlice', chimney: 116, sign: ['kovadlina', 36], lean: 1, seed: 33, glass: 1, shutter: 3, doorKind: 1 },
  'Kupec': { bays: 3, style: 'hrazdeny', wall: 'modra', stone: 'medena', ground: ['kram', 'dvere', 'okno'], floors: [['okno', 'prazdno', 'okno']], roof: 'stit', roofH: 72, roofKind: 'medenka', lean: -2, seed: 52, sign: ['klic', 78], shutter: 4 },
  'Chatrč': { bays: 3, style: 'prkna', stone: 'svestka', ground: ['okno', 'dvere', 'prazdno'], roofH: 42, roofKind: 'doskova', lean: 7, seed: 64, shutter: 3, doorKind: 1, ivy: 104 },
};
// Náhodný dům ze stejných dílů
export function randomHouse(seed) {
  const r = rng(seed * 7919 + 1); for (let i = 0; i < 5; i++) r(); const pick = a => a[r() * a.length | 0], bays = 3 + (r() * 3 | 0), nf = pick([0, 1, 1, 2]);
  const row = d => { const a = Array.from({ length: bays }, () => pick(['okno', 'okno', 'prazdno'])); if (d) { a[r() * bays | 0] = 'dvere'; if (r() > .5) { const i = a.indexOf('okno'); if (i >= 0) a[i] = 'kram'; } } return a; };
  const gable = bays < 5 && r() > .55, style = pick(['hrazdeny', 'hrazdeny', 'omitka', 'kamen', nf ? 'omitka' : 'prkna']), wall = pick(Object.keys(WALLS));
  return { bays, style, wall, stone: pick(Object.keys(STONE)), stoneBase: r() > .6 ? 1 : 0, ground: row(1), floors: Array.from({ length: nf }, () => row(0)), roof: gable ? 'stit' : 'dlouha', roofH: gable ? bays * 22 : nf > 1 ? 35 : 49, roofKind: pick(Object.keys(ROOFS)), chimney: r() > .3 ? 14 + r() * (bays * 40 - 46) | 0 : null, dormers: !gable && r() > .5 ? [bays * 20] : [], jut: pick([2, 4, 5]), lean: (r() - .5) * 9 | 0, seed, glass: r() > .5 ? 1 : 0, shutter: r() * 5 | 0, pipe: r() > .5, ivy: r() > .6 ? 20 + r() * (bays * 40 - 40) | 0 : null, sign: r() > .5 ? [pick(Object.keys(ICON)), BAY * (1 + (r() * (bays - 1) | 0)) - 6] : null };
}
