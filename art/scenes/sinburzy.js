// Síň burzy zevnitř, tak jak ji vidí ten, kdo v ní stojí: pod klenbou trám s kladkami, dole pulty, vzadu dav za zábradlím.
// Lana s podniky jsou živá, jejich výšky dává game/endings/krach.js. Jen barvy palety.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { firmPix } from '../trades-hall.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, W1, W2, W3, W4, W5, S2, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, D1, D2 } = C;
export const W = 480, G = 224, BEAM = 30, WINDOWS = [88, 240, 392], LAMPS = [[12, 112], [164, 104], [316, 104], [468, 112]];

export function buildWall() {
  const p = new Pix(481, 271), r = rng(417);
  for (let y = 0; y < G; y += 16) for (let x = -((y / 16) % 2) * 15; x < 481; x += 30) { const k = r(); for (let j = 0; j < 16; j++) for (let i = 0; i < 30; i++) p.px(x + i, y + j, j === 15 || i === 29 ? P1 : j === 0 ? (y < 48 ? P3 : P5) : k > .78 && y > 32 ? P4 : y < 32 ? P2 : P3); }
  // tři vysoká okna: za nimi soumrak, pruty a obrys města
  for (const X of WINDOWS) {
    for (let x = X - 27; x <= X + 27; x++) { const u = (x - X) / 27, top = 46 + Math.round((1 - Math.sqrt(1 - u * u)) * 26); for (let y = top - 4; y < 152; y++) p.px(x, y, y < top || Math.abs(x - X) > 23 ? (x < X ? B2 : B1) : y < 74 ? P5 : y < 96 ? D1 : y < 128 ? D2 : F3); }
    const roof = rng(X); for (let x = X - 23; x < X + 24;) { const w = 5 + Math.floor(roof() * 9), h = 10 + Math.floor(roof() * 18); for (let i = 0; i < w && x + i < X + 24; i++) { const peak = Math.round(Math.abs(i - w / 2) * .9); for (let y = 152 - h + peak; y < 152; y++) p.px(x + i, y, i === 0 ? P4 : P3); } if (roof() > .5) p.rect(x + 2, 146 - roof() * 4, 1, 2, F4); x += w; }
    for (const o of [-12, 0, 12]) for (let y = 48 + Math.abs(o) * .5; y < 152; y++) p.px(X + o, y, P1); for (const y of [74, 100, 126]) p.rect(X - 23, y, 47, 1, P1); p.rect(X - 31, 152, 63, 4, B2); p.rect(X - 31, 152, 63, 1, B4); p.rect(X - 31, 156, 63, 1, P1);
  }
  // pilíře se svazky a zavěšené pruhy s váhami
  for (const x of [12, 164, 316, 468]) for (let y = 0; y < G; y++) { const w = y < 44 ? 9 + Math.round((44 - y) * .3) : y > G - 16 ? 12 : 9; for (let i = -w; i <= w; i++) p.px(x + i, y, Math.abs(i) === w ? P1 : i < -w + 4 ? B2 : i > w - 4 ? P3 : (i + 30) % 4 === 0 ? P4 : B1); if (y === 44 || y === G - 16) p.rect(x - w - 1, y, w * 2 + 3, 2, B3); }
  return p;
}
/** Zábradlí, za kterým se tlačí dav, a podlaha. Kreslí se až přes dav. */
export function buildFloor() {
  const p = new Pix(481, 271), r = rng(88);
  for (let x = 0; x < 481; x++) { p.rect(x, 189, 1, 5, W3); p.px(x, 189, W5); p.px(x, 194, P1); if (x % 13 < 5) for (let y = 195; y < G - 4; y++) { const b = Math.sin((y - 195) / 25 * Math.PI) * 1.6, i = x % 13 - 2; if (Math.abs(i) < 1.2 + b) p.px(x, y, i < 0 ? W4 : i > 0 ? W2 : W3); } p.rect(x, G - 4, 1, 4, W2); p.px(x, G - 4, W4); }
  for (let y = G; y < 271; y++) for (let x = 0; x < 481; x++) { const d = (y - G + 7) * .9, k = Math.floor((x - 240) / d * 2.1 + 40) + Math.floor(Math.log(d) * 4.6); p.px(x, y, y === G ? P1 : y === G + 1 ? B3 : k % 2 ? B1 : P4); }
  for (let i = 0; i < 46; i++) { const x = r() * 470, y = G + 5 + r() * 38, w = 4 + r() * 4; p.line(x, y, x + w, y - 1, B4); p.line(x + 1, y + 1, x + w + 1, y, B3); }      // prodejní lístky, po kterých se šlape
  return p;
}
/** Trám s kladkami. */
export function buildBeam() {
  const p = new Pix(481, 60); for (let x = 0; x < 481; x++) { const o = Math.round(Math.sin(x * .013) * 1.4); p.rect(x, 12 + o, 1, 13, W2); p.rect(x, 12 + o, 1, 2, W4); p.px(x, 17 + o, Math.sin(x * .19) > .2 ? W1 : W3); p.px(x, 21 + o, Math.sin(x * .11 + 2) > .5 ? W1 : W2); p.rect(x, 25 + o, 1, 2, P1); } return p;
}
/** Pult písaře (výška 38) a visutá police s knihami (výška 78). Stojí se na nich. */
export function drawShelf(easel, l) {
  const { x0, x1, y } = l, w = x1 - x0, low = y > 170; easel.box(x0 - 1, y - 1, w + 2, 6, P1, 1); easel.box(x0, y, w, 1, W5, 1); easel.box(x0, y + 1, w, 2, W4, 1); easel.box(x0, y + 3, w, 1, W2, 1);
  if (low) { for (const x of [x0 + 3, x1 - 6]) { easel.box(x - 1, y + 5, 5, G - y - 5, P1, 1); easel.box(x, y + 5, 2, G - y - 5, W3, 1); easel.box(x + 2, y + 5, 1, G - y - 5, W1, 1); } easel.box(x0 + 7, y + 20, w - 14, 2, W2, 1); easel.box(x0 + 9, y + 11, w - 18, 9, B3, 1); easel.box(x0 + 9, y + 11, w - 18, 1, B5, 1); }
  else { for (const x of [x0 + 2, x1 - 3]) for (let j = BEAM; j < y; j++) easel.put(x, j, j % 3 ? B1 : B3, 1); let x = x0 + 4; for (const [bw, h, c, d] of [[5, 13, P2, P5], [4, 10, V1, V3], [6, 12, W2, W4], [4, 14, A1, B2]]) { easel.box(x, y + 5, bw, h, c, 1); easel.box(x, y + 5, 1, h, d, 1); easel.box(x, y + 8, bw, 1, W5, 1); x += bw + 1; } }
}
/** Jedno lano: kladka s lucernou, podnik, závaží. r = lano z krach.js, trays = { podnik, zavazi } jako [x0, x1, y]. */
export function drawRope(easel, r, trays, { t, calm, on, hold }) {
  const px = r.x - 1, hot = r.panic > 0 || r.prop > 0, shake = (calm ? .3 : 1) * ((hot ? Math.sin(t * 26 + r.i) * .9 : 0) + Math.sin(t * 34) * r.jolt * 1.6), low = !r.broken && hold && r.h < 58;
  easel.disc(px, BEAM + 4, 8, P1, 1); easel.disc(px, BEAM + 4, 6, W5, 1); easel.disc(px, BEAM + 4, 4, W3, 1); const a = -r.h * .13; for (const q of [0, 2.1, 4.2]) easel.put(px + Math.cos(a + q) * 3, BEAM + 4 + Math.sin(a + q) * 3, P1, 1); easel.disc(px, BEAM + 4, 1, P1, 1);
  const rope = (x0, y0, x1, y1, fray) => { const n = Math.max(1, Math.round(y1 - y0)); for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * j / n + Math.sin(j * .1 + t * 20) * shake * .5 * Math.sin(j / n * Math.PI); easel.put(x - 1, y0 + j, P1, 1); easel.put(x, y0 + j, (j + Math.floor(r.h)) % 4 < 2 ? W5 : W3, 1); if (fray && j % 9 === 4) { easel.put(x + 2, y0 + j - 1, W5, 1); easel.put(x - 2, y0 + j, W4, 1); } } };
  if (r.broken) { rope(px - 7, BEAM + 6, px - 8 + Math.sin(t * 1.4 + r.i) * 4, BEAM + 34, true); const pix = firmPix(r.id), X = r.x - 15; for (let i = -21; i <= 21; i++) { easel.put(X + i, G - 3 + Math.abs(i * 7 % 3) - (i > 0 ? i >> 3 : 0), W3, 1); easel.put(X + i, G - 2, P1, 1); } easel.blit(pix, X - 19, G - 29, { depth: 1, flip: r.i % 2 === 1 }); easel.seg(X - 6, G - 27, X + 1, G - 14, P1, 1); easel.seg(X + 1, G - 14, X - 3, G - 6, P1, 1); return; }
  const fray = r.strands < 2;
  { const [x0, x1, y] = trays.podnik, m = (x0 + x1) / 2, mx = m + shake; rope(px - 7, BEAM + 6, mx, y - 26, fray); for (const s of [-1, 1]) easel.seg(mx, y - 26, mx + s * (x1 - x0 - 3) / 2, y - 1, W4, 1);
    easel.blit(firmPix(r.id), Math.round(mx) - 19, y + 2, { depth: on?.side === 'podnik' ? 3 : 1 }); easel.box(x0 + shake, y - 1, x1 - x0, 6, P1, 1); easel.box(x0 + 1 + shake, y, x1 - x0 - 2, 3, W4, 1); easel.box(x0 + 1 + shake, y, x1 - x0 - 2, 1, hot ? F3 : W5, 1); easel.box(x0 + 1 + shake, y + 3, x1 - x0 - 2, 1, W2, 1);
    if (low && Math.floor(t * 5) % 2) for (let i = -20; i <= 20; i += 4) easel.box(m + i, G + 2, 2, 1, F2, 3); }
  { const [x0, x1, y] = trays.zavazi, m = (x0 + x1) / 2, mx = m - shake * .6; rope(px + 7, BEAM + 6, mx, y - 20, false); for (const s of [-1, 1]) easel.seg(mx, y - 20, mx + s * (x1 - x0 - 3) / 2, y - 1, B3, 1);
    for (const [k, w, h] of [[-7, 7, 9], [1, 9, 12]]) { easel.box(mx + k - 1, y + 3, w + 2, h + 2, P1, 1); easel.box(mx + k, y + 4, w, h, W4, 1); easel.box(mx + k, y + 4, 2, h, F3, 1); easel.box(mx + k, y + 4, w, 1, F4, 1); } easel.box(x0, y - 1, x1 - x0, 5, P1, 1); easel.box(x0 + 1, y, x1 - x0 - 2, 2, B3, 1); easel.box(x0 + 1, y, x1 - x0 - 2, 1, B5, 1); easel.box(x0 + 1, y + 2, x1 - x0 - 2, 1, B1, 1); }
  // lucerna nad podnikem: svítí, když se lano trhá nebo když ho Rada drží
  const ly = trays.podnik[2] - 32, lx = (trays.podnik[0] + trays.podnik[1]) / 2 + shake; easel.box(lx - 4, ly, 9, 10, P1, 3); easel.box(lx - 3, ly + 1, 7, 8, hot ? F2 : B1, hot ? 3 : 1); if (hot) easel.box(lx - 2, ly + 2, 5, 6, Math.floor(t * 8) % 2 ? F4 : F3, 3); else easel.box(lx - 3, ly + 1, 2, 8, B2, 1);
}
/** Přesýpací hodiny na trámu, left 1..0. Dvě rysky dělí čas na tři vlny. */
export function drawGlass(easel, left, t) {
  const X = 240, Y = 2; easel.box(X - 12, Y, 25, 3, W4, 3); easel.box(X - 12, Y + 32, 25, 3, W4, 3); easel.box(X - 12, Y, 25, 1, W5, 3); easel.box(X - 12, Y + 32, 25, 1, W5, 3); for (const s of [-11, 11]) easel.box(X + s, Y + 3, 1, 29, W3, 3);
  for (let j = 0; j < 29; j++) { const k = Math.abs(j - 14) / 14, w = Math.round(1 + k ** .7 * 7), up = j < 14, sand = up ? 1 - j / 14 < left : (j - 14) / 14 > left; for (let i = -w; i <= w; i++) easel.put(X + i, Y + 3 + j, Math.abs(i) === w ? B4 : sand ? (i + j) % 3 ? F3 : F4 : P1, 3); } if (left > 0) for (let j = 14; j < 27; j++) if ((j + Math.floor(t * 30)) % 3) easel.put(X, Y + 3 + j, F4, 3);
}
/** Balík účetních knih, který letí ze stropu, a jeho stín. */
export function drawBooks(easel, s, t) {
  if (s.warn > 0) { const w = Math.round(5 + (1 - s.warn) * 9); for (let j = -1; j <= 1; j++) for (let i = -w; i <= w; i++) if ((i / w) ** 2 + (j / 1.6) ** 2 < 1) easel.put(s.x + i, G + 3 + j, P1, 3); for (let k = 0; k < 4; k++) easel.put(s.x + Math.sin(k * 9 + t * 11) * 7, BEAM + 4 + (t * 60 + k * 17) % 46, B4, 1); return; }
  const k = Math.floor(t * 12 + s.seed) % 2; easel.box(s.x - 8, s.y - 15, 17, 15, P1, 3); for (const [j, c, d, o] of [[-14, P4, P5, k], [-9, W2, W4, -k], [-4, V2, V3, k]]) { easel.box(s.x - 7 + o, s.y + j, 14, 4, c, 3); easel.box(s.x - 7 + o, s.y + j, 3, 4, d, 3); easel.box(s.x + 5 + o, s.y + j + 1, 2, 2, B5, 3); } easel.box(s.x - 1, s.y - 15, 2, 15, B3, 3);
}
export const DUST = [W5, B3, B4, W3], ASH = [F4, F2, B2];
