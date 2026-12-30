// Lovecká mapa shora: vydělaná kůže na stole, vypálená krajina, cesty, žetony toho, co se dá přinést nebo skolit.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { icon } from './guild.js';
import { materialPix } from '../game/items/art.js';
const { P1, P2, P3, V1, V2, V3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F3, A1, A2, R1, R2, R3 } = C;

export const HIDE = { x0: 14, x1: 466, y0: 6, y1: 118 }, TOKENS = 137;
/** Souřadnice papírové mapy na kůži. */
export const spot = ([x, y]) => [Math.round(50 + (x - 130) * .796), Math.round(30 + (y - 74) * .208)];      // z papíru hrdiny (game/wilds/places.js) na kůži
const HOME = spot([130, 262]);
export const homeSpot = HOME;
const LAND = {
  louka(p, x, y) { for (const [i, j] of [[-9, 3], [-3, 5], [4, 2], [9, 5], [0, -2]]) { p.line(x + i, y + j, x + i - 2, y + j - 4, V2); p.line(x + i, y + j, x + i, y + j - 5, V3); p.line(x + i, y + j, x + i + 2, y + j - 4, V2); } },
  les(p, x, y) { for (const [i, j, h] of [[-9, 4, 11], [7, 3, 12], [-1, 6, 14], [13, 6, 9]]) { p.rect(x + i, y + j - 2, 2, 3, W1); p.poly([[x + i - 5, y + j - 2], [x + i + 1, y + j - h], [x + i + 6, y + j - 2]], V1); p.line(x + i - 2, y + j - 4, x + i + 1, y + j - h + 1, V3); } },
  kruh(p, x, y) { for (const [i, j, h] of [[-9, 2, 8], [-3, -2, 7], [4, -2, 7], [10, 2, 8], [0, 6, 9]]) { p.rect(x + i - 1, y + j - h, 4, h, B1); p.rect(x + i - 1, y + j - h, 1, h, B3); } },
  skaly(p, x, y) { for (const [i, w, h] of [[-8, 9, 12], [7, 10, 15], [0, 7, 9]]) { p.poly([[x + i - w, y + 6], [x + i, y + 6 - h], [x + i + w, y + 6]], B1); p.poly([[x + i - w, y + 6], [x + i, y + 6 - h], [x + i - 1, y + 6]], B2); p.line(x + i, y + 6 - h, x + i + 2, y + 8 - h, B4); } },
  stola(p, x, y) { p.poly([[x - 14, y + 7], [x - 8, y - 6], [x, y - 10], [x + 9, y - 5], [x + 14, y + 7]], W2); p.disc(x, y, 5, P1); p.rect(x - 5, y, 11, 8, P1); p.rect(x - 7, y - 4, 2, 11, W4); p.rect(x + 6, y - 4, 2, 11, W4); p.rect(x - 8, y - 6, 17, 2, W4); },
  doupe(p, x, y) { p.disc(x, y - 1, 9, P3); p.rect(x - 9, y - 1, 19, 8, P3); p.disc(x - 4, y - 1, 2, P1); p.disc(x + 4, y - 1, 2, P1); p.px(x - 4, y - 1, F3); p.px(x + 4, y - 1, F3); for (let i = -7; i < 8; i += 3) p.poly([[x + i - 1, y + 3], [x + i + 1, y + 3], [x + i, y + 7]], B4); },
  dul(p, x, y) { LAND.stola(p, x, y); for (let i = 0; i < 3; i++) p.rect(x - 4 + i, y + 2 + i * 2, 9 - i * 2, 1, B1); },
};
/** Kůže s krajinou. nodes = [{ map, biome, from: [x, y] souseda k městu }]. */
export function buildAtlas(nodes) {
  const p = new Pix(481, 271), r = rng(29), { x0, x1, y0, y1 } = HIDE, edge = (i, k) => Math.round(Math.sin(i * .06 + k) * 3 + Math.sin(i * .19 + k * 2) * 1.5);
  for (let x = x0; x < x1; x++) for (let y = y0 + edge(x, 0) + 3; y < y1 + edge(x, 3); y++) { const l = x0 + 4 + edge(y, 5), q = x1 - 6 + edge(y, 8); if (x < l || x > q) continue; const rim = y < y0 + edge(x, 0) + 5 || x < l + 2 || x > q - 2 || y > y1 + edge(x, 3) - 3; p.px(x, y, rim ? W3 : (Math.sin(x * .021) + Math.sin(y * .05 + x * .012)) > 1.1 ? W4 : W5); }
  for (let i = 0; i < 420; i++) p.over(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r() > .5 ? W4 : B5);
  for (let x = x0; x < x1; x++) for (let k = 1; k < 3; k++) { const y = y1 + edge(x, 3) + k - 1; if (!p.get(x, y)) p.px(x, y, P1); }
  for (const [x, y] of [[x0 + 9, y0 + 9], [x1 - 12, y0 + 8], [x0 + 10, y1 - 8], [x1 - 13, y1 - 8]]) { p.disc(x, y, 3, W1); p.disc(x, y, 2, B2); p.px(x - 1, y - 1, B5); }
  // řeka přes kraj kůže, větrník bez růžice
  for (let x = x0 + 8; x < 150; x++) { const y = Math.round(97 + Math.sin(x * .05) * 5); p.rect(x, y, 1, 3, A2); p.over(x, y, A1); }
  for (const { map, from } of nodes) { const [ax, ay] = from, [bx, by] = spot(map), n = Math.hypot(bx - ax, by - ay); for (let i = 0; i < n; i++) if (i % 6 < 3) { const k = i / n, o = Math.sin(k * Math.PI) * 5; p.rect(ax + (bx - ax) * k, ay + (by - ay) * k + o, 2, 1, W1); } }
  for (const { map, biome } of nodes) { const [x, y] = spot(map); (LAND[biome] ?? LAND.stola)(p, x, y); }
  const [hx, hy] = HOME; p.rect(hx - 12, hy - 4, 25, 10, B1); p.rect(hx - 12, hy - 4, 25, 1, B3); for (let i = -12; i < 13; i += 5) p.rect(hx + i, hy - 7, 3, 3, B1); p.rect(hx - 4, hy - 13, 9, 19, B2); p.poly([[hx - 6, hy - 13], [hx, hy - 20], [hx + 6, hy - 13]], P2); p.rect(hx - 2, hy, 5, 6, P1); p.px(hx, hy - 9, F3);
  return p;
}
/** Hrdinova nit od města k vybranému místu, s uzlem na konci. */
export function drawThread(easel, [bx, by], t) { const [ax, ay] = HOME, n = Math.max(8, Math.hypot(bx - ax, by - ay)); for (let i = 0; i <= n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k - Math.sin(k * Math.PI) * 9 + Math.sin(k * 9 + t * 1.2) * .8; easel.put(x, y + 1, W2, 1); easel.put(x, y, i % 5 ? R2 : R3, 1); } easel.disc(bx, by, 2, R1, 1); easel.disc(bx, by, 1, R3, 1); }
/** Kde je po cestě skupina, k = 0..1 tam a zpátky. */
export function drawPawn(easel, [bx, by], k) { const [ax, ay] = HOME, q = k < .5 ? k * 2 : 2 - k * 2, x = Math.round(ax + (bx - ax) * q), y = Math.round(ay + (by - ay) * q); easel.box(x - 4, y + 1, 9, 3, P1, 1); easel.box(x - 3, y + 1, 7, 2, W3, 1); easel.box(x - 2, y - 5, 5, 6, P1, 1); easel.box(x - 1, y - 5, 3, 6, W5, 1); easel.disc(x, y - 7, 2, P1, 1); easel.disc(x, y - 7, 1, B5, 1); }
/** Drápanec u místa, kde je dnes vypsaný lov. */
export function drawClaw(easel, [x, y], t) { const b = Math.sin(t * 3) > 0 ? 0 : 1; for (const i of [-4, 0, 4]) { easel.seg(x + 13 + i, y - 17 + b, x + 10 + i, y - 9 + b, P1, 1); easel.seg(x + 12 + i, y - 17 + b, x + 9 + i, y - 9 + b, C.F1, 1); } }
const buf = new Pix(40, 40);
/** Žeton: surovina na dřevěném kolečku, nestvůra na štítku z kůže. */
export function drawToken(easel, x, y, { material = null, picture = null, on = false, plain = false, pin = null }) {
  const p = buf; p.clear(); if (material) { p.disc(20, 20, 11, plain ? W1 : W3); p.disc(20, 20, 9.4, plain ? W2 : W4); materialPix(material).blit(p, 11, 11); } else { p.poly([[5, 7], [20, 4], [35, 7], [34, 24], [20, 35], [6, 24]], plain ? W2 : W4); p.poly([[8, 9], [20, 7], [32, 9], [31, 23], [20, 32], [9, 23]], plain ? B2 : B4); icon(p, picture, 20, 19); }
  p.outline(P1); for (let i = -11; i < 12; i++) easel.put(x + i, y + 13, P1, 1); easel.blit(p, x - 20, y - 20 - (on ? 4 : 0), { depth: 1 });
  if (on) for (let i = -14; i < 15; i++) if ((i + 14) % 7 < 5) easel.put(x + i, y + 15, B5, 3);
  if (pin) easel.blit(pin, x + 6, y - 26 - (on ? 4 : 0), { depth: 1 });
}
