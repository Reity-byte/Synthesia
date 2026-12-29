// Obloha a dálka pro všechny denní doby. Barvy oblohy jsou konečné (vrstva 3 = nesvítí se).
import { C } from '../palette.js';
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
export function drawSky(fb, depth, cam, t, mood) {
  const s = SKY[mood], w = fb.w, h = fb.h;
  for (let x = 0; x < w; x++) {
    const wob = Math.sin((x + cam * .03) * .021) * 7 + Math.sin(x * .06 + 2) * 2.5, X = x + cam * .05 + t * 1.6;
    for (let y = 0, i = x; y < h; y++, i += w) { fb.d[i] = s.bands[Math.max(0, Math.min(5, (y + wob) / 37 | 0))]; depth[i] = 3; }
    for (let n = 0; n < 3; n++) { const cy = 34 + n * 33, e = Math.sin(X * (.013 + n * .004) + n * 2.1) * 9 + Math.sin(X * .05 + n) * 3.5 + Math.sin(X * .13) * 1.5 - 5; if (e > 0) for (let y = Math.ceil(cy - e); y < cy + 2 + e * .25; y++) fb.px(x, y, y < cy - e + 2 ? s.edge : s.cloud[n === 2 ? 1 : 0]); }
  }
  if (mood === 'noc' || mood === 'soumrak') for (let n = 0; n < (mood === 'noc' ? 40 : 9); n++) if ((t * 2 + n) % 9 > .4) fb.px((n * 97 + 13) % w, (n * 53) % 100, n % 5 ? A3 : B5);
  if (mood === 'soumrak') sun(fb, Math.round(372 - cam * .05), 122);
  if (mood === 'noc') moon(fb, Math.round(404 - cam * .04), 46);
}
// Zapadající slunce: dole ho řežou pásy oparu
function sun(fb, x, y) {
  for (let j = -27; j <= 27; j++) { const cut = j > 2 && (j * 3 + 60) % 9 < (j - 2) * .3; if (cut) continue; const r = Math.sqrt(27.4 ** 2 - j * j) | 0; for (let i = -r; i <= r; i++) fb.px(x + i, y + j, i * i + j * j > 23 * 23 ? D2 : S4); }
}
function moon(fb, x, y) {
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = i * i + j * j, bite = (i - 6) ** 2 + (j + 3) ** 2 < 100; if (d <= 124) fb.px(x + i, y + j, bite ? A1 : d > 96 && i > -4 ? A4 : B5); }
  for (const [i, j] of [[-8, 1], [-6, 6], [-3, 8]]) fb.rect(x + i, y + j, 2, 1, A4);
}
// Denní doba z hodin jádra (minuty 0-1439)
export const moodAt = m => m < 300 || m >= 1260 ? 'noc' : m < 480 ? 'usvit' : m < 690 ? 'dopoledne' : m < 870 ? 'poledne' : m < 1080 ? 'odpoledne' : 'soumrak';
