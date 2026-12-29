// Vnitřek Ohrady. Svět 960 px (60 dlaždic), země y = 224, kruh 240-720, zvon nad středem 480.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { buildHouse, timber, wallStone, STONE, PAD } from '../houses.js';
import { crate, barrel } from './paint.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, A4, D1 } = C;
export const YARD = {
  w: 960, ground: 224, ring: [240, 720], bell: { x: 480, y: 70, r: 18, h: 36 },
  posts: [{ tile: 17, h: 2 }, { tile: 39, h: 3 }, { tile: 42, h: 4 }], // plošiny: vršek na ground - h*16, šířka 16
  trough: { x: 178, w: 44 }, dura: { x: 118 }, starosta: { x: 156 }, cvrcek: { x: 268, y: 204 }, gate: [40, 96],
  torches: [{ x: 300, y: 158 }, { x: 660, y: 158 }, { x: 34, y: 150 }],
  crowd: [316, 344, 372, 402, 440, 512, 540, 566, 596, 624, 690, 708],
  moods: ['dopoledne', 'poledne', 'odpoledne', 'soumrak'],
};
const G = YARD.ground, W = YARD.w;

export function buildYardBack() { // za plotem: šibenice se zvonem, tribuna, Zvonův dům
  const p = new Pix(W, 270);
  const h = buildHouse({ bays: 4, style: 'hrazdeny', wall: 'kost', stone: 'svestka', stoneBase: 1, ground: ['okno', 'dvere', 'prazdno', 'okno'], roof: 'stit', roofH: 84, roofKind: 'bridlice', chimney: 120, lean: 3, seed: 71, glass: 1, shutter: 1 });
  h.pix.blit(p, 762 - PAD, G - h.h); p.windows = h.windows.map(w => ({ ...w, x: w.x + 762 - PAD, y: w.y + G - h.h }));
  for (const [x, l] of [[424, 3], [536, -3]]) { timber(p, x + l, 56, x, G, 9); for (let y = 80; y < G - 50; y += 37) { p.rect(x - 6, y, 13, 3, B1); p.rect(x - 6, y, 13, 1, B2); } }
  timber(p, 408, 60, 552, 57, 10); timber(p, 430, 96, 456, 64, 5); timber(p, 531, 96, 504, 64, 5);
  for (const x of [466, 494]) { p.rect(x, 52, 5, 17, B1); p.rect(x, 52, 1, 17, B3); }
  p.rect(300, G - 30, 420, 30, W1); p.rect(300, G - 30, 420, 2, W3); // tribuna, na které stojí diváci
  return p;
}
export function buildYardFence() { // plot a všechno, co stojí v ohradě
  const p = new Pix(W, 270), r = rng(23);
  for (let x = 0; x < W;) {
    const w = 7 + (r() * 4 | 0), hh = 38 + (r() * 13 | 0), lean = (r() - .5) * 4, t = r();
    if (x > 34 && x < 100 || x > 752 && x < 940) { x += w; continue; }
    if (r() > .05) for (let j = 0; j < hh; j++) { const o = lean * j / hh, cut = j > hh - 5 ? j - hh + 5 : 0, k = Math.sin(j * .5 + x) > .93; for (let i = cut; i < w - cut * .5; i++) p.px(x + i + o, G - 1 - j, i === 0 ? W3 : i > w - 3 ? P2 : k ? W1 : t > .85 && i < 4 ? W3 : W2); p.px(x + w + o, G - 1 - j, P1); }
    if (t > .92) { p.rect(x + 1, G - 26, w - 3, 7, B3); p.px(x + 2, G - 25, B1); p.px(x + 4, G - 22, B1); } // vyspravený kůl
    x += w + 1;
  }
  for (const [a, b] of [[0, 36], [100, 752], [940, W]]) for (const y of [G - 31, G - 11]) { p.line(a, y, b, y, W1, 4); p.line(a, y - 2, b, y - 2, W3); p.line(a, y + 2, b, y + 2, P1); for (let x = a + 9; x < b; x += 23) { p.line(x - 2, y - 3, x + 2, y + 3, W4, 2); p.line(x + 2, y - 3, x - 2, y + 3, W3); } }
  // vrata
  for (const x of [36, 100]) { p.rect(x - 6, 128, 12, G - 128, W2); p.rect(x - 6, 128, 3, G - 128, W4); p.rect(x + 4, 128, 2, G - 128, W1); }
  p.poly([[20, 122], [116, 117], [118, 128], [22, 133]], W3); p.line(20, 122, 116, 117, W5); p.line(22, 133, 118, 128, P1);
  // nářadí u plotu: lopata, provaz, prkna
  p.line(214, G - 1, 226, G - 48, W4, 2); p.poly([[208, G - 1], [213, G - 13], [220, G - 11], [217, G - 1]], B2); p.line(208, G - 1, 213, G - 13, B3);
  for (let a = 0; a < 40; a++) p.disc(735 + Math.cos(a * .5) * 6, G - 22 + Math.sin(a * .5) * 7, 1, a & 1 ? W5 : W4);
  crate(p, 722, G - 16); barrel(p, 740, G - 24);
  // koryto
  const T = YARD.trough; p.rect(T.x + 4, G - 5, 6, 5, W1); p.rect(T.x + T.w - 10, G - 5, 6, 5, W1); p.poly([[T.x, G - 18], [T.x + T.w, G - 18], [T.x + T.w - 4, G - 4], [T.x + 4, G - 4]], W3); p.line(T.x, G - 18, T.x + T.w, G - 18, W5, 2); p.line(T.x + 3, G - 10, T.x + T.w - 4, G - 10, W2); p.line(T.x + 4, G - 5, T.x + T.w - 5, G - 5, W1); p.rect(T.x + 3, G - 16, T.w - 6, 2, A2); for (const x of [8, 22, 31]) p.rect(T.x + x, G - 16, 5, 1, A4);
  // tři kůly k vyskočení
  for (const o of YARD.posts) { const x = o.tile * 16, y = G - o.h * 16; for (let j = y; j < G + 2; j++) for (let i = 2; i < 14; i++) p.px(x + i, j, i === 2 || i === 13 ? P1 : i < 5 ? W4 : i > 10 ? W2 : Math.sin(j * .3 + i * 2) > .9 ? W2 : W3);
    for (const j of [10, 12, 14, 22, 24]) { p.rect(x + 1, y + j, 14, 2, j & 2 ? B3 : B2); p.px(x + 1, y + j, B1); } // omotaný provazem od tréninku
    p.rect(x, y, 16, 4, W5); p.rect(x, y + 3, 16, 1, W2); p.rect(x + 3, y + 1, 9, 1, W4); p.rect(x, y + 4, 16, 1, P1); p.px(x + 6, y + 1, W3); }
  return p;
}
export function buildYardGround() { // udupaná hlína, kruh posypaný pilinami
  const p = new Pix(W, 270), r = rng(91);
  for (let x = 0; x < W; x++) for (let y = G; y < 270; y++) { const n = Math.sin(x * .031 + y * .2) + Math.sin(x * .083 - y * .33) * .6 + Math.sin(x * .011) * .8, d = y - G; p.px(x, y, d < 2 ? W4 : d < 5 ? W3 : n > 1.35 ? W3 : n < -1.3 || d > 38 + n * 3 ? P2 : W2); }
  for (let i = 0; i < 520; i++) { const x = r() * W, y = G + 5 + r() * 40, k = r(); if (k > .9) { p.rect(x, y, 5, 3, W1); p.rect(x, y, 4, 1, B1); } else if (k > .45) p.rect(x, y, 2 + r() * 5, 1, k > .7 ? W3 : W1); else p.px(x, y, W4); }
  for (let i = 0; i < 460; i++) { const x = 240 + r() * 480, y = G + r() ** 2 * 16; p.line(x, y, x + 2 + r() * 2, y, r() > .5 ? W5 : W4); }
  for (const x of [240, 720]) for (let y = G + 1; y < 262; y++) p.rect(x + (y - G) * (x < 480 ? -.35 : .35) + Math.sin(y) * .6, y, 2, 1, y % 9 < 7 ? B3 : W4); // křídová čára
  return p;
}
// Prasklý zvon. angle = kyv, fall = o kolik px spadl (utržený z háku)
export function drawBell(p, cam, angle = 0, fall = 0) {
  const { x, y, h } = YARD.bell, cx = x - cam, S = [0, 1, 2, 1, 0, 1, 2, 3, 2, 1];
  for (let j = -4; j < h; j++) {
    const k = j / h, w = j < 0 ? 4 : j < 4 ? 6 + j : k < .75 ? 10 + k * 5 : 14 + (k - .75) * 22, o = Math.sin(angle) * (j + 8), Y = y + j + fall + Math.round((1 - Math.cos(angle)) * 6);
    for (let i = Math.round(-w); i <= w; i++) { const u = i / w, crack = j > 12 && (i === 5 - S[j % 10] || (j > 24 && i === 4 - S[j % 10])); let c = j < 0 ? (Math.abs(i) < 2 ? 0 : B1) : Math.abs(i) >= w - .6 || j === h - 1 ? P1 : crack ? P1 : u < -.72 ? W2 : u < -.35 ? W5 : u < -.1 ? W4 : u > .62 ? W2 : W3; if (c && !crack && Math.abs(i) < w - 1 && (j === 7 || j === 27)) c = u < 0 ? W5 : W4; if (!crack && (j === 8 || j === 28) && Math.abs(i) < w - 1) c = W2; if (u > .3 && u < .6 && k > .4 && Math.sin(j * 1.7 + i) > .8) c = V4; if (c) p.px(cx + o + i, Y, c); } // měděnka
  }
}
export function drawTorch(p, x, y, t) {
  p.line(x, y, x, y + 22, W3, 3); p.rect(x - 3, y - 2, 7, 5, B1); p.rect(x - 3, y - 2, 7, 1, B2);
  for (let i = -3; i <= 3; i++) { const hh = 7 + Math.sin(t * 11 + i * 1.8) * 2.5 + Math.sin(t * 17 + i) * 1.5 - Math.abs(i) * 1.7; for (let j = 0; j < hh; j++) p.px(x + i, y - 3 - j, j < hh * .35 ? F4 : j < hh * .7 ? F3 : F2); }
}
// Diváci: nalada 'klid' | 'napeti' | 'jasot' | 'nuda'. focus = x hrdiny ve světě. Kreslí se před plot.
const HAIR = [W3, B2, P3, W5, S1, B3], COAT = [V3, P4, A1, W4, B1, P5, V2, W2];
export function drawCrowd(p, cam, t, mood = 'klid', focus = 480) {
  YARD.crowd.forEach((wx, n) => {
    const x = wx - cam; if (x < -14 || x > p.w + 14) return;
    const beat = Math.sin(t * (mood === 'jasot' ? 9 : 2) + n * 2.1), up = mood === 'jasot' ? Math.max(0, beat) * 7 : mood === 'napeti' ? 1 + (n & 1) : beat > .4 ? 1 : 0, y = Math.round(G - 47 - up - (n * 5 % 4)), look = focus > wx ? 1 : -1, coat = COAT[n % 8], hair = HAIR[n * 5 % 6], X = Math.round(x + (mood === 'napeti' ? look : 0));
    p.rect(X - 7, y + 4, 15, 26, P1); p.rect(X - 6, y + 5, 13, 24, coat); p.rect(X - 6, y + 5, 3, 24, P2);
    if (mood === 'jasot') for (const s of [-1, 1]) { const w = Math.sin(t * 9 + n * 2.1 + s) * 2; p.limb(X + s * 6, y + 6, X + s * 9 + w, y - 8, 2.6, 2.4, P1); p.limb(X + s * 6, y + 6, X + s * 9 + w, y - 8, 1.7, 1.4, coat); p.disc(X + s * 9 + w, y - 9, 1.9, S3); }
    if (mood === 'nuda' && n % 3 === 0) { p.disc(X + look * 6, y + 1, 1.8, S3); }
    p.rect(X - 5, y - 6, 11, 11, P1); p.rect(X - 4, y - 5, 9, 9, n % 4 === 3 ? S2 : S3); p.rect(look > 0 ? X - 4 : X + 3, y - 5, 2, 7, hair); p.rect(X - 4, y - 5, 9, 3, hair);
    const e = X + (look > 0 ? 1 : -2); if ((t + n * .7) % 3.1 > .12) { p.px(e, y - 1, P1); p.px(e + 3, y - 1, P1); } if (mood === 'jasot' || mood === 'napeti') p.rect(e + 1, y + 1, 2, mood === 'jasot' ? 2 : 1, P1); else p.rect(e + 1, y + 2, 2, 1, S1);
    if (n % 3 === 0) { p.rect(X - 6, y - 7, 13, 2, P1); p.rect(X - 6, y - 8, 13, 2, HAIR[n % 6]); p.rect(X - 4, y - 12, 9, 5, HAIR[n % 6]); p.rect(X - 4, y - 9, 9, 1, P2); } else if (n % 3 === 1) { p.rect(X - 5, y - 7, 11, 4, coat === P4 ? B3 : P4); p.px(X, y - 7, B4); }
    if (n % 5 === 2) p.rect(X - 2, y + 2, 6, 3, hair);
  });
}
export { drawSky } from './sky.js';
