// Obloha a dálka pro všechny denní doby. Barvy oblohy jsou konečné (vrstva 3 = nesvítí se).
import { C } from '../palette.js';
import { amount, mixColor } from '../light.js';
import { bayer } from '../pix.js';
const { P1, P2, P3, P4, P5, V1, W5, S2, S3, S4, B2, B3, B4, B5, A1, A2, A3, A4, D1, D2 } = C;
export const SKY = {
  usvit: { bands: [A2, A3, A4, D2, D1, D2], edge: B5, cloud: [D2, D1] },
  dopoledne: { bands: [B1(), A2, A3, A3, A4, A4], edge: A4, cloud: [B3, B2] },
  poledne: { bands: [A2, A2, A3, A3, A4, A4], edge: B5, cloud: [B4, A4] },
  odpoledne: { bands: [A3, A3, A4, A4, W5, D2], edge: B5, cloud: [D2, W5] },
  soumrak: { bands: [P3, P4, P5, S2, S3, W5], edge: S3, cloud: [P4, P5] },
  noc: { bands: [P1, V1, V1, A1, A1, A1], edge: A2, cloud: [A1, A1] },
};
function B1() { return C.B1; }
// Mezi soumrakem a nocí je modrá hodina, jinak by obloha tmavla přes hnědou.
const BLUE = { bands: [P2, P3, P3, B1(), B1(), A1], edge: A2, cloud: [P3, B1()] };
const SUN = { soumrak: 1 }, MOON = { noc: 1 }, STARS = { soumrak: 9, noc: 40 };
/** mood = název nálady, nebo přechod { from, to, k }. Slunce při stmívání klesá ke střechám, měsíc nad ně vychází. */
export function drawSky(fb, depth, cam, t, mood) {
  const q = typeof mood === 'string' ? { from: mood, to: mood, k: 1 } : mood, blue = q.from === 'soumrak' && q.to === 'noc', early = q.k < .5, w = fb.w, h = fb.h;
  const A = blue && !early ? BLUE : SKY[q.from], B = blue && early ? BLUE : SKY[q.to], k = !blue ? q.k : early ? q.k * 2 : q.k * 2 - 1;
  const cells = (a, b) => Uint8Array.from({ length: 16 }, (_, c) => mixColor(a, b, k, c, true));
  const bands = A.bands.map((a, i) => cells(a, B.bands[i])), edge = cells(A.edge, B.edge), cloud = A.cloud.map((a, i) => cells(a, B.cloud[i]));
  for (let x = 0; x < w; x++) {
    const wob = Math.sin((x + cam * .03) * .021) * 7 + Math.sin(x * .06 + 2) * 2.5, X = x + cam * .05 + t * 1.6;
    for (let y = 0, i = x; y < h; y++, i += w) { fb.d[i] = bands[Math.max(0, Math.min(5, (y + wob) / 37 | 0))][bayer[(y & 3) * 4 + (x & 3)]]; depth[i] = 3; }
    for (let n = 0; n < 3; n++) { const cy = 34 + n * 33, e = Math.sin(X * (.013 + n * .004) + n * 2.1) * 9 + Math.sin(X * .05 + n) * 3.5 + Math.sin(X * .13) * 1.5 - 5; if (e > 0) for (let y = Math.ceil(cy - e); y < cy + 2 + e * .25; y++) fb.px(x, y, (y < cy - e + 2 ? edge : cloud[n === 2 ? 1 : 0])[bayer[(y & 3) * 4 + (x & 3)]]); }
  }
  const stars = Math.round(amount(q, STARS)), sunny = amount(q, SUN), moony = amount(q, MOON);
  for (let n = 0; n < stars; n++) if ((t * 2 + n) % 9 > .4) fb.px((n * 97 + 13) % w, (n * 53) % 100, n % 5 ? A3 : B5);
  if (sunny) sun(fb, Math.round(372 - cam * .05), Math.round(q.to === 'soumrak' ? 122 - (1 - sunny) * 155 : 122 + (1 - sunny) * 110));
  if (moony) moon(fb, Math.round(404 - cam * .04), Math.round(46 + (1 - moony) * 170));
}
// Zapadající slunce: dole ho řežou pásy oparu
function sun(fb, x, y) {
  for (let j = -27; j <= 27; j++) { const cut = j > 2 && (j * 3 + 60) % 9 < (j - 2) * .3; if (cut) continue; const r = Math.sqrt(27.4 ** 2 - j * j) | 0; for (let i = -r; i <= r; i++) fb.px(x + i, y + j, i * i + j * j > 23 * 23 ? D2 : S4); }
}
function moon(fb, x, y) {
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = i * i + j * j, bite = (i - 6) ** 2 + (j + 3) ** 2 < 100; if (d <= 124) fb.px(x + i, y + j, bite ? A1 : d > 96 && i > -4 ? A4 : B5); }
  for (const [i, j] of [[-8, 1], [-6, 6], [-3, 8]]) fb.rect(x + i, y + j, 2, 1, A4);
}
// Denní doba z hodin jádra (minuty 0-1439): odkdy která platí
const HOURS = [[0, 'noc'], [300, 'usvit'], [480, 'dopoledne'], [690, 'poledne'], [870, 'odpoledne'], [1080, 'soumrak'], [1260, 'noc'], [1440, 'noc']];
export const moodAt = m => HOURS.findLast(([from]) => m >= from)[1];
/** Kolik minut předem se začne měnit světlo. V začátku denní doby už je celé hotové. */
export const DRIFT = 60;
export function skyAt(m) {
  const next = HOURS.find(([from]) => m < from) ?? HOURS.at(-1), from = moodAt(m), k = 1 - (next[0] - m) / DRIFT;
  return k > 0 && next[1] !== from ? { from, to: next[1], k: Math.min(1, k) } : { from, to: from, k: 1 };
}
