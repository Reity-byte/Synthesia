// Stará výheň: kovárna postavená do obrova žebra. Svět 960 px, zem 224, hraje se mezi 240 a 720.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { LAYER } from '../light.js';
import { hotShape } from '../../game/items/hotiron.js';
import { stones } from './paint.js';
const { P1, P2, P3, V1, V2, V3, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F1, F2, F3, F4 } = C;
export const W = 960, G = 224, HEARTH = 388, ANVIL = 480, CRACK = { x: 608, y: 190 };
const TAU = Math.PI * 2;

/** Jedno žebro: od paty ve zdi se ohýbá ke hřebeni nad hlavou. */
function rib(p, foot, top, r0, r1, tone, seed) {
  const r = rng(seed), [dark, mid, light, hot] = tone, n = 260;
  const at = u => [foot + (top - foot) * (1 - Math.cos(u * Math.PI / 2)) - Math.sin(u * Math.PI) * (foot < top ? 26 : -26), G - 2 - Math.sin(u * Math.PI / 2) * 226];
  for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(u), w = r0 + (r1 - r0) * u + Math.sin(u * 23 + seed) * .8, s = foot < top ? 1 : -1; for (let k = -w - 1; k <= w + 1; k += .5) { const e = Math.abs(k) > w, v = k * s / w; p.px(x + k, y, e ? P1 : v > .55 ? light : v > -.25 ? mid : dark); p.px(x + k, y + 1, e ? P1 : v > .55 ? light : v > -.25 ? mid : dark); } if (r() > .8) { const o = (r() - .5) * w * 1.3; p.line(x + o, y, x + o + 1, y + 4 + r() * 8, r() > .4 ? dark : hot); } }
}
export function buildCave() {
  const p = new Pix(W, 270); p.rect(0, 0, W, G, P2); stones(p, 0, W, 0, G, 51, [P1, P2, V1], .7);
  for (let x = 0; x < W; x++) { const s = 34 + Math.sin(x * .021) * 10 + Math.sin(x * .09) * 4; for (let y = 0; y < s; y++) p.px(x, y, y < s - 8 || (x + y) & 1 ? P1 : P2); }
  for (const [f, t] of [[176, 352], [300, 420], [716, 566], [836, 634]]) rib(p, f, t, 9, 5, [P3, V1, B1, B1], f);
  // police se vším, co tu poslední mistr nechal, a řetězy ze stropu
  for (const [x, y] of [[246, 138], [664, 146]]) { p.line(x - 34, y, x + 34, y + 1, W2, 4); p.line(x - 34, y - 1, x + 34, y, W4); for (let i = 0; i < 6; i++) { const X = x - 28 + i * 11, h = 6 + (i * 7 + x) % 11; p.rect(X, y - h, 7, h - 1, i % 3 === 1 ? W2 : i % 3 ? B1 : V2); p.rect(X, y - h, 2, h - 1, i % 3 === 1 ? W4 : B2); } for (const o of [-28, 28]) p.line(x + o, y + 3, x + o * .8, y + 13, W2, 2); }
  for (const [x, n] of [[276, 11], [436, 7], [532, 9], [688, 13], [126, 15], [846, 12]]) { for (let i = 0; i < n; i++) p.rect(x + (i & 1), 20 + i * 5, i & 1 ? 1 : 3, 5, i % 3 ? B1 : B2); p.line(x - 3, 20 + n * 5, x + 3, 25 + n * 5, B2, 2); }
  // brusný kámen v koutě a schody ven
  for (let i = 0; i < 7; i++) { p.rect(36 - i * 2, G - 7 * (7 - i), 16 + i * 14, 7, i & 1 ? V2 : V1); p.rect(36 - i * 2, G - 7 * (7 - i), 16 + i * 14, 1, V3); } p.poly([[22, 175], [22, 120], [34, 108], [52, 108], [64, 120], [64, 175]], W5); p.poly([[26, 175], [26, 122], [36, 112], [50, 112], [60, 122], [60, 175]], W4);
  return p;
}
export function buildRoom() { // vlastní výheň, blízká žebra a to prasklé
  const p = new Pix(W, 270), BONE = [B1, B2, B3, B4];
  rib(p, 214, 430, 13, 7, BONE, 3); rib(p, 746, 530, 13, 7, BONE, 8);
  for (let y = 0; y < G; y++) { const u = (G - y) / G, x = CRACK.x + 16 - Math.sin(u * 1.6) * 22 * u, w = 15 - u * 6 + Math.sin(y * .1) * .7; for (let k = -w - 1; k <= w + 1; k++) { const v = k / w; p.px(x + k, y, Math.abs(k) > w ? P1 : v > .6 ? B1 : v > -.1 ? B2 : v > -.7 ? B3 : B4); } if ((y * 7) % 31 < 3) p.px(x - w * .3 + y % 5, y, B1); }
  // prasklina: z paty vzhůru, rozvětvená
  let X = CRACK.x + 4, Y = CRACK.y + 30; for (let i = 0; i < 26; i++) { const nx = X + Math.sin(i * 2.3) * 2.6, ny = Y - 3.4; p.line(X, Y, nx, ny, P1, i > 6 && i < 20 ? 3 : 2); p.px(nx - 2, ny, B5); if (i === 9 || i === 16) p.line(nx, ny, nx + (i === 9 ? 9 : -7), ny - 9, P1); X = nx; Y = ny; }
  // výheň: oblouk z kamenů, komín zapřený o žebro
  p.poly([[HEARTH - 32, 0], [HEARTH + 20, 0], [HEARTH + 32, 134], [HEARTH - 38, 134]], P2); stones(p, HEARTH - 33, HEARTH + 27, 0, 130, 19, [P1, P2, P3], .4);
  for (let y = 40; y < 134; y++) { p.px(HEARTH - 33 - (y > 100 ? (y - 100) * .15 : 0), y, P1); p.px(HEARTH + 27 + (y > 90 ? (y - 90) * .12 : 0), y, P1); }
  p.rect(HEARTH - 44, 128, 86, 8, B1); p.rect(HEARTH - 44, 128, 86, 1, B2); p.rect(HEARTH - 44, 135, 86, 2, P1);
  for (const x of [HEARTH - 42, HEARTH + 28]) for (let y = 137; y < G; y += 11) { p.rect(x, y, 13, 10, y % 22 < 11 ? P3 : B1); p.rect(x, y + 10, 13, 1, P1); p.px(x + 1, y + 1, B2); }
  p.rect(HEARTH - 29, 137, 57, 50, P1); p.rect(HEARTH - 31, 186, 61, 4, B1); p.rect(HEARTH - 31, 186, 61, 1, B2); p.rect(HEARTH - 29, 190, 57, 34, P2); stones(p, HEARTH - 29, HEARTH + 28, 190, G, 6, [P2, P2, P3], .3);
  for (let i = 0; i < 9; i++) p.px(HEARTH - 22 + i * 5, 131, i % 3 ? P2 : P1);   // vyryté: Nebe, hora, obr
  p.poly([[HEARTH - 82, 172], [HEARTH - 48, 180], [HEARTH - 48, 187], [HEARTH - 82, 202], [HEARTH - 94, 187]], W2); for (let i = 0; i < 5; i++) p.line(HEARTH - 82 + i * 6, 174 + i * 2, HEARTH - 82 + i * 6, 199 - i * 3, i & 1 ? W1 : W4); p.rect(HEARTH - 88, 202, 4, G - 202, W2); p.rect(HEARTH - 62, 196, 4, G - 196, W2);
  p.rect(0, G, W, 46, W1); const r = rng(77); for (let x = 0; x < W; x++) { p.px(x, G, W3); p.px(x, G + 1, W2); }
  for (let i = 0; i < 420; i++) { const x = r() * W, y = G + 4 + r() * 40; p.rect(x, y, 2 + r() * 8, 1, i % 6 ? W2 : P2); } for (let i = 0; i < 110; i++) { const x = ANVIL + (r() + r() - 1) * 130; p.px(x, G + 3 + r() * 16, i % 4 ? B1 : B3); }
  return p;
}
/** Oheň ve výhni; k = jak moc je rozdmýchaný. */
export function drawFire(put, t, k) {
  for (let i = -24; i <= 24; i++) { const e = 1 - (i / 26) ** 2, coal = 181 - e * 4 - Math.abs(Math.sin(i * 1.7)) * 2; for (let y = coal; y < 186; y++) put(HEARTH - 1 + i, y, Math.sin(i * 2.3 + y * 1.9 + t * 2) > 1.2 - k * 1.4 ? F2 : y > coal + 2 ? P2 : F1, LAYER.RAW);
    const h = e * (5 + k * 32) * (.55 + .45 * Math.sin(t * 9 + i * .7) * Math.sin(t * 5.3 - i * .35)); for (let j = 0; j < h; j++) put(HEARTH - 1 + i + Math.sin(t * 6 + j * .3) * j * .06, coal - j, j < h * .3 ? F4 : j < h * .68 ? F3 : F2, LAYER.RAW); }
}
/** Hřeb naležato, hrotem doleva. Barvy podle žáru [světlá, střední, tmavá]. */
export function nailOnAnvil(put, x, y, [hi, mid, low], shake = 0) {
  const { pix, w, h } = hotShape('hreb'), at = (i, j) => pix.get(i, j); for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const c = at(i, j), Y = y + j + (shake ? Math.sin(i * .4) * shake : 0); if (c) put(x + i, Y, c === 1 ? hi : c === 2 ? mid : c === 3 ? low : P1); else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) put(x + i, Y, P1); }
}
/** Hřeb v prasklině: k 0..1 = jak hluboko už je. Hrot míří doprava a mizí v kosti. */
export function nailInRib(put, k, t) {
  const { pix, w, h } = hotShape('hreb'), step = Math.min(1, Math.floor(k * 4 + .15) / 4), wall = CRACK.x + 2, x0 = wall - w + 2 + step * (w - 14); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = pix.get(w - 1 - i, j), X = x0 + i; if (!c || X > wall) continue; put(X, CRACK.y - 8 + j, k < 1 ? c === 1 ? F4 : c === 2 ? F3 : c === 3 ? F2 : P1 : c === 1 ? B5 : c === 2 ? B3 : c === 3 ? B2 : P1, LAYER.NEAR); if (!pix.get(w - 1 - i, j - 1)) put(X, CRACK.y - 9 + j, P1, LAYER.NEAR); if (!pix.get(w - 1 - i, j + 1)) put(X, CRACK.y - 7 + j, P1, LAYER.NEAR); }
  if (k > .2) for (let i = 0; i < 16; i++) { const u = i / 16; if (u < k) put(CRACK.x + 4 + Math.sin(i * 2.3) * 3, CRACK.y + 26 - i * 5, Math.sin(t * 3 - i * .6) > 0 ? F3 : F4, LAYER.RAW); }   // prasklinou projde teplo
}
/** Sto hřebíků: vyletí z kovadliny a dopadnou do řady. */
export function drawNails(put, k, t) {
  for (let i = 0; i < 34; i++) { const u = Math.max(0, Math.min(1, k * 1.7 - i * .02)); if (!u) continue; const to = ANVIL + (i - 16.5) * 8.4, x = ANVIL + (to - ANVIL) * u, y = 200 + 22 * u * u - Math.sin(u * Math.PI) * (46 + i * 7 % 40), a = u < 1 ? t * 14 + i : Math.PI / 2 + (i % 5 - 2) * .1, c = u < .8 ? F4 : u < 1 ? F3 : i % 2 ? B4 : B3, dx = Math.cos(a), dy = Math.sin(a); for (let n = 0; n < 7; n++) put(x - dx * n, y - dy * n, c, LAYER.RAW); put(x - dx * 7, y - dy * 7, c, LAYER.RAW); put(x - dx * 7 - dy, y - dy * 7 + dx, c, LAYER.RAW); put(x - dx * 7 + dy, y - dy * 7 - dx, c, LAYER.RAW); }
}
/** Zpěv hřebu: dva prstence, které doběhnou přesně tam, kam dosáhne. */
export function drawRing(put, t, x, y, reach) {
  if (t > .55) return; const k = 1 - (1 - t / .55) ** 2; for (const [o, c, c2] of [[0, F4, B5], [.16, F3, F4]]) { const r = (k - o) * reach; if (r < 4) continue; for (let a = 0; a < TAU; a += .9 / r) { const n = Math.sin(a * 13 + o * 40); if (n > t * 3 - 1.1) { const Y = y + Math.sin(a) * r * .5; if (Y < G + 3) { put(x + Math.cos(a) * r, Y, n > .5 ? c2 : c); if (!o) put(x + Math.cos(a) * (r - 1), Y, c); } } } }
}
/** Vchod v Kovárnách: oblouk z kosti mezi trubkami. Po finále je na něm vidět, jak to dopadlo. */
export function drawArch(put, x, y, { t = 0, hot = false, jak = '' } = {}) {
  const H = 58, half = j => j < 20 ? Math.sqrt(Math.max(0, 1 - ((20 - j) / 20) ** 2)) * 21 : 21, glowing = hot && jak !== 'hrot';
  for (let j = 0; j < H; j++) { const w = half(j), Y = y - H + j; for (let i = -Math.ceil(w); i <= w; i++) { const d = w - Math.abs(i), top = j < 7, bone = d < 6 || top; if (bone) put(x + i, Y, d < 1 || j === 0 ? P1 : (i < 0 ? d < 3 : d > 4) || j < 3 ? B4 : d > 4.4 || (j + i) % 13 === 0 ? B1 : j % 9 === 0 ? B2 : B3); else { const deep = (H - j) / H; put(x + i, Y, glowing ? j > 38 && Math.abs(i) < (j - 34) * .55 + Math.sin(t * 7 + j) * 1.5 ? j > 50 ? F3 : F2 : deep < .5 && (i + j) % 2 ? F1 : P2 : j > 46 && (i + j) % 3 === 0 ? P3 : P1, glowing && j > 38 ? LAYER.RAW : 1); } } }
  for (let i = -24; i <= 24; i++) { put(x + i, y - 2, V3); put(x + i, y - 1, V2); }
  if (glowing) for (let i = 0; i < 4; i++) { const u = (t * .22 + i / 4) % 1; put(x - 6 + i * 4 + Math.sin(t + i) * 3, y - 20 - u * 46, u < .5 ? F3 : F2, LAYER.RAW); }
  if (jak === 'drzi') { for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const q = i * i + j * j; if (q < 30) put(x + i, y - H - 1 + j, q > 20 ? P1 : i + j < -3 ? B5 : i + j < 2 ? B4 : B2); } put(x - 1, y - H - 2, B5); }
  if (jak === 'sto') { // prkno nad vchodem a na prvních hřebících to, co kdo potřeboval pověsit
    const top = y - H - 21, dot = (X, Y, c) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!ink.has(`${X + a},${Y + b}`)) put(X + a, Y + b, P1); put(X, Y, c); ink.add(`${X},${Y}`); }, ink = new Set();
    for (let j = -1; j < 8; j++) for (let i = -36; i <= 23; i++) put(x + i, top + j, j < 0 || j > 6 || i < -35 || i > 22 ? P1 : j === 0 ? W5 : (i + j * 9) % 17 === 0 ? W2 : j > 4 ? W3 : W4);
    [-31, -19, -7, 5, 17].forEach((i, n) => { const X = x + i, Y = top + 6; for (let k = -2; k <= 2; k++) dot(X + k, Y - 2, B5); dot(X, Y - 1, B4); dot(X, Y, B3);
      if (n % 3 === 0) for (let a = 0; a < 30; a++) { const q = -.7 + a / 30 * 4.6; dot(Math.round(X + Math.cos(q) * 4), Math.round(Y + 6 - Math.sin(q) * 5), a % 9 === 4 ? B1 : B4); } else if (n % 3 === 1) for (let b = 1; b < 10; b++) for (let k = -4; k <= 4; k++) { if (Math.abs(k) < 2.6 + b * .2) dot(X + k, Y + b, b === 9 ? F3 : k < -1 ? F4 : k > 2 ? W3 : W5); } else for (let b = 1; b < 11; b++) { dot(X, Y + b, F3); if (b < 4) { dot(X - 2, Y + b, F3); dot(X + 2, Y + b, F3); } if (b > 7 && b % 2 === 0) { dot(X + 1, Y + b, F3); dot(X + 2, Y + b, F3); } } });
  }
}

