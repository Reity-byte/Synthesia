// Kresba stánku na trhu: pohled přes pult na kupce Pytlíka. Jen barvy palety.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { ik } from '../../art/rig.js';
import { buildSkyline } from '../../art/scenes/paint.js';
import { VW, VH } from '../easel.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, D1, A2, A3 } = C;
export const BINS = { sul: 66, platno: 158, zelezo: 322, koreni: 414 };
export const COUNTER = 206;

/** Pozadí ulice za stánkem; vrací vrstvu, která se kreslí daleko. */
export const buildStreetFar = () => buildSkyline(620, 17, { base: 150, amp: 26, size: .9, tower: .2 });
export function buildStall() {
  const p = new Pix(VW, VH), r = rng(63);
  // zadní plachta a sloupky
  for (const x of [10, 462]) for (let y = 20; y < COUNTER; y++) { const o = Math.round(Math.sin(y * .05 + x) * 1.2); p.rect(x + o, y, 9, 1, W3); p.px(x + o, y, W5); p.px(x + o + 8, y, W1); if (y % 23 === x % 23) p.rect(x + o + 2, y, 4, 1, W2); }
  for (let x = 98; x < 384; x++) { const s = Math.sin((x - 98) / 286 * Math.PI), y1 = 188 - Math.abs(Math.sin(x * .05)) * 4; for (let y = 34; y < y1; y++) p.px(x, y, Math.sin(x * .16 + Math.sin(y * .03)) > .6 ? P4 : Math.sin(x * .16 + 2) > .8 ? P2 : P3); }
  for (let y = 60; y < 180; y += 36) for (let x = 110; x < 376; x += 28) { const o = (y / 36 | 0) % 2 * 14; p.disc(x + o, y, 2, P5); p.px(x + o, y, W4); }   // vyšívané puntíky
  // plachta nad hlavou, pruhy prověšené
  for (let x = 0; x < VW; x++) { const k = (x / 40 | 0) % 2, sag = Math.sin((x % 160) / 160 * Math.PI) * 7, y1 = 20 + sag; for (let y = 0; y < y1; y++) p.px(x, y, k ? V3 : B3); p.rect(x, y1 - 5 | 0, 1, 5, k ? V2 : B2); const sc = Math.sin((x % 20) / 20 * Math.PI) * 8 | 0; p.rect(x, y1 | 0, 1, sc, k ? V3 : B4); p.px(x, (y1 | 0) + sc, P1); }
  // pult: tlustá prkna, na přední straně visí pytlovina
  p.rect(0, COUNTER, VW, 7, W4); p.rect(0, COUNTER, VW, 1, W5); p.rect(0, COUNTER + 7, VW, 1, P1); p.rect(0, COUNTER + 8, VW, VH, W2);
  for (let i = 0; i < 46; i++) p.rect(r() * VW, COUNTER + 2 + (i % 3) * 2, 8 + r() * 26, 1, W3);
  for (let x = 0; x < VW; x += 58) { p.rect(x + (r() * 6 | 0), COUNTER + 8, 1, 60, W1); p.rect(x + 1, COUNTER + 8, 1, 60, W3); }
  for (let x = 128; x < 352; x++) { const y1 = 250 + Math.sin(x * .11) * 3; for (let y = COUNTER + 8; y < y1; y++) p.px(x, y, Math.sin(x * .2 + y * .01) > .7 ? B2 : (y % 6 === 0 && x % 4 < 2) || (y % 6 === 3 && (x + 2) % 4 < 2) ? B2 : B3); p.rect(x, y1 - 4 | 0, 1, 2, P5); }
  for (const x of Object.values(BINS)) basket(p, x, COUNTER - 1);
  for (const [id, x] of Object.entries(BINS)) slate(p, x, id);
  return p;
}
function basket(p, x, y) {
  for (let j = 0; j < 20; j++) { const w = 32 - Math.round(j * .28); for (let i = -w; i <= w; i++) p.px(x + i, y - 19 + j, (i + (j >> 2) * 4 & 7) < 4 ? (j % 4 ? W4 : W5) : j % 4 === 3 ? W2 : W3); p.px(x - w - 1, y - 19 + j, P1); p.px(x + w + 1, y - 19 + j, P1); }
  p.rect(x - 34, y - 21, 69, 3, W5); p.rect(x - 34, y - 18, 69, 1, W2); p.rect(x - 34, y - 22, 69, 1, P1);
}
function slate(p, x) { for (const s of [-1, 1]) p.line(x + s * 18, 24, x + s * 24, 62, W4); p.poly([[x - 32, 61], [x + 31, 63], [x + 33, 111], [x - 31, 109]], W3); p.poly([[x - 28, 65], [x + 28, 66], [x + 29, 107], [x - 27, 105]], P1); p.line(x - 32, 61, x + 31, 63, W5); for (let i = 0; i < 6; i++) p.line(x - 20 + i * 6, 96 - i, x - 12 + i * 6, 95 - i, P2); }

/** Zboží v koši; n = kolik ho kupec ještě má. */
export function drawGoods(easel, id, x, n) {
  const y = COUNTER - 22, h = 3 + n * 2;
  if (id === 'sul') for (let i = -28; i <= 28; i++) { const k = Math.round(h * (1 - (i / 29) ** 2) + Math.sin(i * 1.7)); for (let j = 0; j < k; j++) easel.put(x + i, y - j, j === k - 1 ? B5 : i > 8 ? B3 : B4, 1); }
  if (id === 'platno') for (let k = 0; k < n; k++) { const c = [[P4, P5], [V3, V4], [W4, W5]][k % 3], X = x - 21 + (k % 3) * 20, Y = y - (k / 3 | 0) * 10; easel.box(X - 9, Y - 8, 20, 9, P1); easel.box(X - 8, Y - 7, 18, 7, c[0]); easel.box(X - 8, Y - 7, 18, 2, c[1]); easel.box(X + 6, Y - 6, 3, 5, B3); easel.put(X + 7, Y - 4, P1); }
  if (id === 'zelezo') for (let k = 0; k < n; k++) { const X = x - 22 + k * 9, L = 14 + (k * 7) % 9; for (let j = 0; j < L; j++) { easel.box(X + j * .3, y - j, 6, 1, P1); easel.box(X + 1 + j * .3, y - j, 4, 1, B1); easel.put(X + 1 + j * .3, y - j, B3); } }
  if (id === 'koreni') for (let k = 0; k < 3; k++) { const X = x - 20 + k * 20, m = Math.max(0, Math.min(2, n - k * 2)) * 4, c = [[F1, F2], [W4, W5], [S1, S2]][k]; easel.box(X - 9, y - 4, 19, 6, P3); for (let i = -8; i <= 8; i++) { const q = Math.round(m * (1 - (i / 9) ** 2)); for (let j = 0; j < q; j++) easel.put(X + i, y - 4 - j, i < 0 || j === q - 1 ? c[1] : c[0]); } }
}

// ---- Pytlík: koule v kožichu, čepice z lišky, knír jako kormidlo
const pb = new Pix(150, 140), PX = 75, PY = 138;
export function drawPytlik({ t = 0, talk = false, blink = false, gesture = 0, side = 1, sad = false }) {
  const p = pb; p.clear(); const b = Math.sin(t * 1.6) > .2 ? 1 : 0, x = PX, sy = 74 + b, hx = x + Math.round(Math.sin(t * .7) * 1.5), hy = 48 + b;
  p.poly([[x - 40, PY], [x - 42, sy + 26], [x - 32, sy + 5], [x - 14, sy - 6], [x + 14, sy - 6], [x + 32, sy + 5], [x + 42, sy + 26], [x + 40, PY]], V2); p.poly([[x - 40, PY], [x - 42, sy + 26], [x - 32, sy + 5], [x - 24, sy + 2], [x - 31, sy + 30], [x - 28, PY]], V1);
  p.poly([[x - 9, sy - 2], [x + 9, sy - 2], [x + 14, PY], [x - 14, PY]], W5); for (let y = sy + 6; y < PY; y += 11) { p.disc(x, y, 2, W2); p.px(x, y, W4); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.disc(x + s * (10 + i * .7), sy - 2 + i * 8, 5, i % 2 ? W3 : W4);    // lem kožichu
  const arm = (hand, s) => { const q = [x + s * 32, sy + 12], k = ik(...q, ...hand, 24, 22, s); p.limb(...q, ...k, 10, 8.5, V2); p.limb(...k, ...hand, 8.5, 6.5, V2); p.disc(mixn(k[0], hand[0], .85), mixn(k[1], hand[1], .85), 6.5, W4); p.disc(...hand, 5, S3); for (const f of [-3, 0, 3]) p.limb(...hand, hand[0] + f, hand[1] + (gesture && s === side ? -7 : 6), 1.8, 1.5, S3); p.rect(hand[0] - 2, hand[1] + (gesture && s === side ? -4 : 3), 4, 2, W5); };
  arm(side < 0 && gesture ? [x - 46, sy + 26 - gesture * 22] : [x - 24, sy + 44], -1); arm(side > 0 && gesture ? [x + 46, sy + 26 - gesture * 22] : [x + 24, sy + 44], 1);
  // hlava bez krku, tváře, knír
  p.disc(hx, hy + 6, 21, S2); p.disc(hx + 1, hy + 5, 19.5, S3); p.disc(hx + 11, hy + 10, 4, D1); p.disc(hx - 11, hy + 10, 4, D1); p.poly([[hx - 14, hy + 20], [hx + 14, hy + 20], [hx + 9, hy + 27], [hx - 9, hy + 27]], S2);
  for (const s of [-1, 1]) { const e = hx + s * 7; if (blink) p.rect(e - 2, hy + 3, 5, 1, P1); else { p.rect(e - 2, hy + 1, 5, 4, B5); p.rect(e - 1 + side * (gesture ? 1 : 0), hy + 2, 2, 3, P1); } p.line(e - 3, hy - 2 - (sad ? s : 0) * 2, e + 3, hy - 2 + (sad ? s : 0) * 2, W2, 2); }
  p.disc(hx, hy + 9, 4.2, S2); p.disc(hx - .5, hy + 8, 3, D1); const m = talk && Math.sin(t * 16) > 0; p.rect(hx - 4, hy + 17, 9, m ? 5 : 2, P1);
  for (const s of [-1, 1]) { p.limb(hx + s * 2, hy + 14, hx + s * 13, hy + 15 - (m ? 1 : 0), 3.6, 2.6, W2); p.limb(hx + s * 13, hy + 15, hx + s * 19, hy + 9, 2.2, 1, W2); p.line(hx + s * 3, hy + 13, hx + s * 12, hy + 14, W4); }
  p.poly([[hx - 24, hy - 3], [hx - 22, hy - 15], [hx - 10, hy - 25], [hx + 10, hy - 26], [hx + 22, hy - 15], [hx + 24, hy - 3]], W3); for (let i = -23; i < 24; i += 5) p.disc(hx + i, hy - 4, 3.6, i % 2 ? W4 : W5); p.disc(hx - 6, hy - 18, 5, W4); p.limb(hx + 22, hy - 4, hx + 31, hy + 16 + Math.sin(t * 2) * 2, 5, 3, W4); p.disc(hx + 31, hy + 18 + Math.sin(t * 2) * 2, 3, B4);
  p.outline(P1); return { buf: p, ox: PX, oy: PY };
}
const mixn = (a, b, k) => a + (b - a) * k;
