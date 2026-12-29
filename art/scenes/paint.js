// Stavební díly města. Pravidlo: nic není v pravém úhlu a detail je ve shlucích, zbytek plochy zůstává klidný.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { PRESETS, PAD, STONE, buildHouse, timber, wallStone } from '../houses.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, S2, D1, D2, A1, A2, F1 } = C;
export const WATER_PX = 60; // značka: sem se kreslí odraz

export function stones(p, x0, x1, y0, y1, seed, [joint, base, top], calm = .5) {
  const r = rng(seed);
  for (let y = y0; y < y1;) {
    const h = Math.min(y1 - y, 7 + (r() * 4 | 0));
    for (let x = x0 - (r() * 9 | 0); x < x1;) {
      const w = 9 + (r() * 12 | 0), show = r() > calm;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const X = x + i, Y = y + j; if (X < x0 || X >= x1) continue;
        const corner = (i < 1 || i > w - 2) && (j < 1 || j > h - 2);
        p.px(X, Y, show && (j === h - 1 || i === w - 1 || corner) ? joint : show && j === 0 && i > 1 && i < w - 3 ? top : base);
      }
      x += w;
    }
    y += h;
  }
}
export function moss(p, x, y, w, seed) {
  const r = rng(seed);
  for (let i = 0; i < w; i++) { const h = 1 + r() * 4 * Math.sin(i / w * Math.PI) | 0; for (let j = 0; j < h; j++) p.px(x + i, y + j, j ? V3 : V4); if (r() > .85) p.line(x + i, y + h, x + i, y + h + 3, V3); }
}
export function crate(p, x, y, s = 16) {
  p.rect(x, y, s, s, W3); for (let i = 4; i < s; i += 5) p.line(x, y + i, x + s - 1, y + i, W2);
  p.line(x + 1, y + s - 2, x + s - 2, y + 1, W2, 2);
  p.rect(x, y, s, 2, W4); p.rect(x, y + s - 2, s, 2, W2); p.rect(x, y, 2, s, W4); p.rect(x + s - 2, y, 2, s, W2);
  p.line(x, y + s, x + s, y + s, P1); p.line(x + s, y, x + s, y + s, P1); p.line(x - 1, y, x - 1, y + s, P1); p.px(x + 2, y + 2, P1); p.px(x + s - 4, y + s - 3, P1);
}
export function barrel(p, x, y) { // 18x24
  for (let j = 0; j < 24; j++) { const b = Math.round(Math.sin(j / 23 * Math.PI) * 2); for (let i = -b; i < 14 + b; i++) p.px(x + 2 + i, y + j, i < 2 ? W4 : i > 10 ? W2 : i % 4 === 0 ? W2 : W3); }
  for (const j of [4, 18]) p.line(x, y + j, x + 17, y + j, B1, 2); p.line(x + 2, y, x + 15, y, A2, 1); p.line(x + 2, y + 1, x + 15, y + 1, P1);
}

export const G = 216, W = 1240;

export const HOUSES = [['Hrázděný dům', 284], ['Pekárna', 625]];
export function buildMain() {
  const p = new Pix(W, 270), r = rng(7); p.windows = [];
  // A: slepá zeď uličky
  wallStone(p, 0, 262, 0, G, [V1, V1, V2, V3], 11, .36);
  for (let x = 0; x < 262; x++) for (let y = G - 26 - (Math.sin(x * .05) * 8 | 0); y < G; y++) if (p.get(x, y) === V2) p.px(x, y, V1);
  p.rect(224, 26, 38, 190, V1); stones(p, 228, 262, 0, G, 5, [V1, V2, V3], .3); // nároží
  for (let y = 0; y < G; y++) { const row = y / 13 | 0, w = row & 1 ? 13 : 8; for (let x = 262 - w; x < 262 + (row % 3 === 0 ? 1 : 0); x++) p.px(x, y, y % 13 === 12 || x === 262 - w ? V1 : y % 13 === 0 ? V5 : V3); }
  // zazděný oblouk: kdysi tu něco bylo
  for (let a = 0; a <= 60; a++) { const t = Math.PI * (1 + a / 60); p.line(176 + Math.cos(t) * 26, 118 + Math.sin(t) * 28, 176 + Math.cos(t) * 34, 118 + Math.sin(t) * 37, a % 8 ? V3 : V1, 2); }
  for (const x of [142, 203]) for (let y = 118; y < 184; y += 11) { p.rect(x, y, 8, 10, V3); p.line(x, y + 10, x + 7, y + 10, V1); }
  p.stamp(['B.....', 'B..B..', 'B..B.B', 'B..B.B', 'B..B..', 'B.....'], 170, 140, { B: B2 }); // čárky po někom, kdo počítal dny
  for (let i = 0; i < 3; i++) p.line(182 + i * 3, 140, 181 + i * 3, 147, B2);
  p.rect(33, 0, 7, G - 14, B1); p.rect(33, 0, 2, G - 14, B2); p.rect(39, 0, 1, G - 14, P2); for (const y of [30, 88, 146]) { p.rect(31, y, 11, 4, B2); p.rect(31, y + 3, 11, 1, P2); }
  p.line(36, G - 15, 44, G - 9, B1, 6);
  moss(p, 44, 60, 50, 3); moss(p, 100, 96, 34, 4); moss(p, 228, 150, 30, 5); moss(p, 0, 20, 30, 6); moss(p, 196, 30, 30, 9);
  // domy ze stavebnice
  for (const [name, x] of HOUSES) { const b = buildHouse(PRESETS[name]); b.pix.blit(p, x - PAD, G - b.h); for (const w of b.windows) p.windows.push({ ...w, x: w.x + x - PAD, y: w.y + G - b.h }); }
  timber(p, 606, 92, 607, G, 5); timber(p, 598, 95, 615, 94, 3); // sloup na prádlo
  // pec
  wallStone(p, 640, 690, 166, G, STONE.svestka, 14); for (let a = 0; a <= 40; a++) { const t = Math.PI * (1 + a / 40); p.line(665, 192, 665 + Math.cos(t) * 15, 192 + Math.sin(t) * 16, P1, 2); } p.rect(650, 192, 31, 12, P1); p.rect(646, 204, 39, 4, P5); p.rect(646, 207, 39, 1, P2);
  // chleby na prkně
  p.rect(704, 184, 32, 3, W4); p.rect(704, 187, 32, 1, W1); for (const x of [706, 716, 726]) { p.rect(x, 180, 8, 4, W4); p.rect(x + 1, 179, 6, 1, W5); p.px(x + 3, 180, W5); p.px(x + 5, 181, W2); }
  // D: plot cvičiště z křivých kůlů
  for (let x = 846; x < W;) {
    const w = 7 + (r() * 4 | 0), h = 40 + (r() * 15 | 0), lean = (r() - .5) * 5;
    if (x > 1008 && x < 1062) { x += w; continue; }
    if (r() > .1) for (let j = 0; j < h; j++) { const o = lean * j / h, cut = j > h - 5 ? (j - h + 5) : 0; for (let i = cut; i < w - cut * .5; i++) p.px(x + i + o, G - 1 - j, i === 0 ? W4 : i > w - 3 ? W2 : (j * 7 + x) % 23 === 0 ? W2 : W3); p.px(x + w + o, G - 1 - j, P1); p.px(x - 1 + o, G - 1 - j, P1); }
    x += w + 1;
  }
  for (const [a, b] of [[846, 1006], [1064, W]]) for (const y of [G - 34, G - 13]) { p.line(a, y, b, y + 1, W2, 4); p.line(a, y - 2, b, y - 1, W4); for (let x = a + 6; x < b; x += 21) { p.line(x - 2, y - 3, x + 2, y + 3, W5, 2); } }
  for (const x of [1006, 1062]) { p.rect(x - 5, 128, 10, G - 128, W2); p.rect(x - 5, 128, 3, G - 128, W4); p.rect(x + 3, 128, 2, G - 128, W1); }
  p.poly([[990, 122], [1078, 117], [1080, 126], [992, 132]], W3); p.line(990, 122, 1078, 117, W5); p.line(992, 131, 1080, 126, W1);
  crate(p, 152, G - 16); crate(p, 169, G - 16); crate(p, 160, G - 33); barrel(p, 204, G - 24); crate(p, 560, G - 16); barrel(p, 582, G - 24);
  return p;
}

export const PUDDLES = [[96, 226, 62, 9], [212, 240, 74, 11], [386, 229, 118, 13], [548, 244, 60, 9], [628, 228, 80, 12], [776, 238, 110, 12], [986, 230, 96, 12]];
export function buildStreet() {
  const p = new Pix(W, 270), r = rng(77);
  p.rect(0, G, W, 54, V1);
  for (let row = 0, y = G + 1; y < 270; row++) { // dlažba, k divákovi větší
    const h = 4 + row, wd = 10 + row * 3;
    for (let x = -(r() * wd); x < W; x += wd + (r() * 5 | 0)) {
      const c = r() > .72 ? V3 : V2, w = wd - 1 + (r() * 3 | 0);
      p.rect(x + 1, y, w - 2, h, c); p.rect(x, y + 1, w, h - 2, c);
      if (r() > .45) p.line(x + 2, y, x + w * .6, y, r() > .7 ? V5 : V4);
      if (r() > .94) p.rect(x + w / 2, y + 1, 3, 2, V4);
    }
    y += h + 1;
  }
  p.rect(0, G, W, 1, V4); for (let x = 0; x < W; x++) if (Math.sin(x * .21) + Math.sin(x * .07) > .6) p.px(x, G, V5);
  for (const [cx, cy, w, h] of PUDDLES) for (let j = -h; j <= h; j++) for (let i = -w / 2; i <= w / 2; i++) {
    const e = (i / (w / 2)) ** 2 + (j / h) ** 2 + .16 * Math.sin(i * .23 + cx) + .1 * Math.sin(j * 1.3 + i * .1);
    if (e < .95 && cy + j > G + 1) p.px(cx + w / 2 + i, cy + j, WATER_PX); else if (e < 1.12 && j < 0 && cy + j > G) p.px(cx + w / 2 + i, cy + j, V1);
  }
  return p;
}

// Panorama: město postavené v žebrech něčeho obrovského
export function buildRibs() {
  const p = new Pix(760, 270);
  const H = [70, 112, 148, 172, 180, 166, 138, 100, 60];
  H.forEach((h, n) => {
    const bx = 120 + n * 58, base = 206;
    for (let k = 0; k <= 1; k += .0025) {
      const x = bx + Math.sin(k * 2) * h * .3 - k * k * k * h * .22, y = base - Math.sin(k * 1.57) * h, t = 9 * (1 - k * k * .8);
      for (let i = -t; i <= t; i++) p.px(x + i, y, i < -t * .35 ? D2 : i < t * .3 ? D1 : P5);
    }
    for (let j = 0; j < 3; j++) p.line(bx - 4 + j * 5, base - 20 - j * 13, bx + 3 + j * 4, base - 22 - j * 13, P5);
  });
  for (let n = 1; n < 7; n++) for (let x = 0; x < 58; x++) { const X = 122 + n * 58 + x; p.px(X, 122 + Math.sin(x / 58 * Math.PI) * 9, P5); if (x % 9 === 0) p.px(X, 123 + Math.sin(x / 58 * Math.PI) * 9, P4); } // lávky mezi žebry
  return p;
}
export function buildRoofs(w, seed, base, amp, [c, hi, win]) {
  const p = new Pix(w, 270), r = rng(seed);
  for (let x = -10; x < w;) {
    const bw = 26 + r() * 36 | 0, top = base - r() * amp | 0, peak = 12 + r() * 20, off = r() * .6 + .2;
    p.rect(x, top, bw, 270 - top, c);
    p.poly([[x - 5, top + 1], [x + bw * off, top - peak], [x + bw + 5, top + 1]], c); p.line(x - 5, top, x + bw * off, top - peak, hi);
    if (r() > .4) { const cx = x + bw * .7 | 0; p.rect(cx, top - peak, 5, peak, c); p.line(cx - 1, top - peak, cx + 5, top - peak, hi); }
    for (let n = 0; n < 2; n++) if (r() > .45) p.rect(x + 6 + n * 14, Math.min(186, top + 9 + r() * 12), 4, 6, win);
    x += bw - 2;
  }
  return p;
}
export function buildFront() { // tmavé popředí, dává ulici hloubku
  const p = new Pix(1700, 270);
  const post = (x, w) => { for (let y = 0; y < 270; y++) for (let i = 0; i < w; i++) p.px(x + i + Math.sin(y * .02) * 3, y, i > w - 3 ? P3 : P2); };
  for (const [a, b, d] of [[350, 640, 34], [640, 1010, 42]]) for (let i = 0; i <= 400; i++) { const k = i / 400; p.rect(a + (b - a) * k, -6 + Math.sin(k * Math.PI) * d, 2, 2, P2); }
  for (const x of [430, 480, 520, 720, 800]) { const y = (x < 640 ? 24 : 27) + (x % 3) * 2; p.poly([[x, y], [x + 16, y + 1], [x + 8, y + 19]], P3); }
  return p;
}
