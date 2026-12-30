// Šeptavý les a kamenný kruh za ním. Obří stromy jsou schody nahoru, mezi nimi zůstávají mezery pro systémy z game/wilds.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { moss } from './paint.js';
import { boulder, bush, crown, hillLayer, leafy, pine, soil, trunk } from './nature.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, S1, S2, S3, D1 } = C;
export const CAMP = 540, FIRE = 614;
/** Oči v dutinách: dívají se, a když je hrdina blízko, zavřou se. */
export const EYES = [[214, 150], [816, 138], [1322, 128], [1980, 146], [2650, 140]];

function standing(w, seed, gap, base, tones, leaves, top) { // stěna kmenů, nahoře spojená listím
  const p = new Pix(w, 270), r = rng(seed); for (let x = r() * gap; x < w; x += gap * (.5 + r())) { const tw = 5 + r() * gap * .16; trunk(p, x, 0, base + r() * 10, tw, { lean: (r() - .5) * 18, seed: x, tones }); for (let k = 0; k < 2; k++) { const y = 40 + r() * 70, s = r() > .5 ? 1 : -1; p.limb(x, y, x + s * (12 + r() * 22), y - 8 - r() * 14, 2.4, 1, tones[1]); } }
  for (let x = -10; x < w + 10; x += 17) crown(p, x, top * .35 + r() * top * .3, 17 + r() * 10, top * .4 + r() * 12, seed + x, leaves);
  for (let x = 0; x < w; x++) for (let y = base + Math.sin(x * .04 + seed) * 5 | 0; y < 270; y++) p.px(x, y, leaves[1]); for (let x = 0; x < w; x += 13) bush(p, x, base + 8, 9 + r() * 8, seed * 3 + x, leaves);
  return p;
}
function giantTree(p, x, g, n, ledges, at = () => g) {
  trunk(p, x, -4, g + 3, 34, { lean: n & 1 ? 8 : -8, seed: n * 7 + 2 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.limb(x + s * (10 + k * 3), g - 14 + k * 4, x + s * (30 + k * 13), at(x + s * (30 + k * 13)) + 5, 5 - k, 1.4, k === 1 && s < 0 ? W2 : W1);
  for (const l of ledges) { const s = l.x1 < x ? -1 : 1, near = s < 0 ? l.x1 : l.x0, far = s < 0 ? l.x0 : l.x1; p.limb(x + s * 8, l.y + 20, near + s * 6, l.y + 6, 7, 5, W1); p.limb(near - s * 6, l.y + 5, far, l.y + 3, 4.6, 2.4, W2); for (let X = l.x0; X < l.x1; X++) { p.px(X, l.y, W4); p.px(X, l.y + 1, W3); if (Math.sin(X * .23 + n) > .1) { p.px(X, l.y - 1, V4); p.px(X, l.y, V3); if (Math.sin(X * .9) > .5) p.rect(X, l.y + 1, 1, 3 + Math.abs(Math.sin(X)) * 6, V3); } } crown(p, far - s * 2, l.y + 13, 13, 8, X0(l) + n, [V1, V2, V3, V4, V4]); p.limb(far, l.y + 4, far + s * 13, l.y - 4, 2, 1, W2); crown(p, far + s * 15, l.y - 2, 11, 8, X0(l) + 5); }
  crown(p, x - 34, 12, 46, 24, n * 5 + 1); crown(p, x + 36, 8, 50, 26, n * 5 + 2); crown(p, x, 2, 40, 22, n * 5 + 3, [V1, V2, V3, V4, V4]);
  const hy = g - 62; p.disc(x - 2, hy, 5.4, W1); p.disc(x - 2, hy + 1, 3.8, P1); for (let k = 0; k < 5; k++) { const y = g - 22 - k * 17, s = k & 1 ? 14 : -15; p.rect(x + s - 4, y, 10, 2, k & 1 ? S3 : D1); p.rect(x + s - 4, y + 2, 9, 1, S1); }   // dutina a choroše
}
const X0 = l => l.x0;
/** Osa padlého kmene: leží na zemi oběma konci, i ve svahu. */
const lying = (g, x, len, r) => i => Math.round(g(x) + (g(x + len) - g(x)) * i / len) - r;
const mushroom = (p, x, g, s = 1) => { p.rect(x - 1, g - 4 * s, 2, 4 * s + 1, B4); p.poly([[x - 4 * s, g - 3 * s], [x - 2 * s, g - 7 * s], [x + 2 * s, g - 7 * s], [x + 4 * s, g - 3 * s]], S2); p.line(x - 2 * s, g - 7 * s, x + s, g - 7 * s, S3); p.px(x - 1, g - 5 * s, B5); };
const fern = (p, x, g, s) => { for (let k = -3; k <= 3; k++) for (let i = 0; i < 13 * s; i++) { const u = i / 13 / s, X = x + k * 3.6 * u * s, Y = g - Math.sin(u * 2) * (13 - Math.abs(k) * 2.4) * s; p.px(X, Y, k < 0 ? V5 : V4); if (i % 2) { p.px(X + 1, Y + 1, V3); p.px(X - 1, Y + 1, V3); } } };
function logs(p, x, at) { const tilt = (at(x + 34) - at(x)) / 34; for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]]) { const a = x + i * 11, b = at(x) + 1 + tilt * i * 11 - 5 - j * 9; p.disc(a, b, 5.4, W1); p.disc(a, b, 4.5, W4); p.disc(a, b, 3, W3); p.disc(a, b, 1.6, W5); } for (const o of [-9, 39]) p.rect(x + o, at(x + o) - 15, 3, 18, W2); }
function camp(p, g) { // dřevorubci: přístřešek z plachty, špalek, narovnané dříví
  const x = CAMP, y = g(x) + 1; for (const [a, h] of [[-52, 44], [-4, 52]]) { p.line(x + a, y + 2, x + a + 3, y - h, W1, 4); p.line(x + a - 1, y + 2, x + a + 2, y - h, W4); }
  for (let i = 0; i <= 62; i++) { const k = i / 62, Y = y - 43 - k * 9 + Math.sin(k * 3.1) * 5; for (let j = 0; j < 9 + k * 3 + Math.sin(i * .5) * 1.5; j++) p.px(x - 58 + i, Y + j, j < 1 ? B5 : (i / 8 | 0) & 1 ? B3 : j > 7 ? B2 : B4); } p.line(x - 58, y - 43, x - 74, y + 1, B2);
  logs(p, x + 102, g);   // stůl a pařez u přístřešku patří dřevorubci (game/wilds/sber.js)
  const f = g(FIRE) + 1; for (const o of [-10, -5, 5, 10]) boulder(p, FIRE + o, f + 1, 7, 5, o + 20); p.line(FIRE - 8, f - 1, FIRE + 6, f - 5, W1, 3); p.line(FIRE + 8, f - 1, FIRE - 5, f - 5, W2, 3);
}
export function forest(place, ground) {
  const w = place.width, main = new Pix(w, 270), r = rng(77), g = x => Math.round(ground(x));
  const far = hillLayer(1300, 5, 190, 50, [V6, V5, V4], { trees: [.8, 46, [V4, V5]], pines: true }), mid = standing(1900, 21, 74, 206, [V2, V2, V3, V4], [V2, V3, V3, V4, V5], 60), near = standing(2500, 33, 150, 216, [V1, V1, V2, V3], [V1, V2, V2, V3, V4], 34);
  soil(main, ground, w, 270, 9, { rim: V4, turf: V3, under: V1, body: P3, deep: P2, stone: [B1, B2] }, x => Math.sin(x * .011) * .4 + .25);
  camp(main, g);
  for (let k = 0; k < 26; k++) { const x = 60 + k * 111 + r() * 40; if (Math.abs(x - CAMP) > 90) fern(main, x, g(x) + 2, .8 + r() * .5); }
  // Pozn.: stromy na kácení staví systém dřeva, tady stojí jen obři, houští a padlé kmeny
  for (const [x, len] of [[1220, 62], [2130, 74]]) { const on = lying(g, x, len, 5), y = on(len); for (let i = 0; i < len; i++) for (let j = -7; j < 8; j++) main.px(x + i, on(i) + j + Math.sin(i * .1) * 1.4, j < -5 ? V4 : j < -3 && i % 9 < 6 ? V3 : j > 4 ? W1 : (i * 3 + j * 7) % 13 === 0 ? W1 : W2); main.disc(x + len, y, 7, W4); main.disc(x + len, y, 5, W3); main.disc(x + len, y, 2.6, W5); mushroom(main, x + 18, on(18) - 7); mushroom(main, x + 25, on(25) - 6); }
  EYES.forEach(([x, y], n) => { trunk(main, x, -4, g(x) + 3, 17, { seed: n * 3 + 1, lean: 5, tones: [P1, V1, V2, V3] }); main.disc(x + 1, y, 6.5, V1); main.disc(x + 1, y, 5.4, P1); crown(main, x - 12, 16, 30, 19, n + 40, [V1, V1, V2, V3, V4]); crown(main, x + 22, 22, 24, 16, n + 60, [V1, V1, V2, V3, V4]); });
  place.ledges.reduce((all, l) => { const n = +l.id.split('-')[1]; (all[n] ??= []).push(l); return all; }, []).forEach((ls, n) => { const x = ls[0].x1 + 8; giantTree(main, x, g(x), n, ls, g); });
  for (const [x, q, s] of [[60, 18, 2], [310, 12, 3], [780, 14, 5], [1010, 11, 7], [1510, 14, 9], [1816, 12, 10], [2290, 15, 12], [2480, 12, 13], [2830, 20, 14]]) { bush(main, x, g(x) + 3, q, s); }
  for (const [x, s] of [[330, 1], [452, 1], [1040, 2], [1046, 1], [1560, 1], [1752, 2], [2340, 1], [2446, 2], [2590, 1]]) mushroom(main, x, g(x) + 1, s);
  { const x = place.exits.find(e => e.id === 'hvozd').x, y = g(x); for (const [s, l] of [[-1, 7], [1, -9]]) trunk(main, x + s * 25, 96, g(x + s * 25) + 3, 9, { seed: x + s, lean: l * s * -2, tones: [P1, P2, W1, W2] }); for (let i = -24; i <= 24; i++) for (let j = 0; j < 62 - (i / 24) ** 2 * 26; j++) main.px(x + i, y + 1 - j, j > 58 - (i / 24) ** 2 * 26 ? V2 : j < 6 - Math.abs(i) * .15 ? W2 : (i * 3 + j) % 17 === 0 ? V1 : P2); crown(main, x, y - 66, 34, 11, 71, [V1, V2, V3, V4, V4]); main.line(x + 33, y + 1, x + 33, y - 27, W2, 3); main.poly([[x + 22, y - 30], [x + 44, y - 30], [x + 50, y - 25], [x + 44, y - 20], [x + 22, y - 20]], W4); main.rect(x + 26, y - 26, 13, 1, P1); }
  const front = new Pix(w * 1.3 + 700 | 0, 270); for (let x = 90; x < front.w; x += 210 + r() * 190) for (let k = -5; k <= 5; k++) for (let i = 0; i < 40; i++) { const u = i / 40; front.disc(x + k * 9 * u, 276 - Math.sin(u * 2) * (22 - Math.abs(k) * 2.2), 1.6 * (1 - u) + .6, P1); }
  return { main, front, layers: [{ pix: far, k: .2, x: 0, depth: 'DEEP' }, { pix: mid, k: .45, x: 0, depth: 'FAR' }, { pix: near, k: .72, x: 0, depth: 'MID' }], grass: { height: 7, tones: [V2, V3, V4], flowers: [[B5, B3]] }, dust: [V3, W2] };
}

// ---- Starý hvozd: kmeny širší než dveře, světlo jen v pruzích, pod nohama mech ----
export function oldwood(place, ground) {
  const w = place.width, main = new Pix(w, 270), r = rng(131), g = x => Math.round(ground(x)), T = [P1, P2, V1, V2];
  const far = standing(1500, 51, 60, 200, [V2, V2, V3, V3], [V2, V2, V3, V3, V4], 74), mid = standing(2100, 63, 96, 212, [V1, V1, V2, V3], [V1, V2, V2, V3, V3], 62), near = standing(2900, 77, 190, 218, [P2, V1, V1, V2], [P2, V1, V1, V2, V3], 44);
  soil(main, ground, w, 270, 19, { rim: V5, turf: V4, under: V2, body: P3, deep: P2, stone: [B1, B2] });
  for (let k = 0; k < 40; k++) { const x = 40 + k * 80 + r() * 40; fern(main, x, g(x) + 2, .8 + r() * .7); }
  for (const [x, len] of [[980, 90], [1950, 70], [2600, 84]]) { const on = lying(g, x, len, 6), y = on(len); for (let i = 0; i < len; i++) for (let j = -9; j < 9; j++) main.px(x + i, on(i) + j + Math.sin(i * .09) * 1.6, j < -6 ? V5 : j < -3 && i % 9 < 7 ? V4 : j > 5 ? P2 : (i * 3 + j * 7) % 13 === 0 ? P2 : W1); main.disc(x + len, y, 9, W3); main.disc(x + len, y, 6, W2); main.disc(x + len, y, 3, W4); for (const o of [14, 24, 40]) mushroom(main, x + o, on(o) - 8); }
  place.ledges.reduce((all, l) => { const n = +l.id.split('-')[1]; (all[n] ??= []).push(l); return all; }, []).forEach((ls, n) => { const x = ls[0].x1 + 8; giantTree(main, x, g(x), n + 9, ls, g); });
  // vchod do Kořenů: vyvrácený obr, pod ním díra
  const x = place.exits.find(e => e.id === 'koreni').x, y = g(x); trunk(main, x + 44, -4, y + 3, 40, { seed: 5, lean: 26, tones: T.map((c, i) => [P2, W1, W2, W3][i]) }); crown(main, x + 60, 10, 60, 30, 5, [V1, V1, V2, V3, V4]);
  for (let i = -30; i <= 30; i++) for (let j = 0; j < 46 * Math.sqrt(1 - (i / 30) ** 2); j++) main.px(x + i, y + 2 - j, P1); for (let k = 0; k < 9; k++) { const a = -1.5 + k * .37; let X = x + 42 - k * 3, Y = y - 58 + Math.abs(k - 4) * 3; for (let i = 0; i < 64; i++) { X += Math.sin(a) * 1.15 - .55; Y += .95; if (Y > y + 3) break; main.disc(X, Y, 3.4 - i * .035, i % 7 ? W2 : W1); main.px(X - 2, Y - 1, W4); } }
  for (const s of [-1, 1]) main.rect(x + s * 7 - 1, y - 24, 3, 25, W3); for (let j = 4; j < 24; j += 7) main.rect(x - 6, y - j, 13, 2, W5); for (const o of [-36, 34, 52]) mushroom(main, x + o, g(x + o) + 1, 2);
  for (let k = 0; k < 14; k++) { const q = 70 + k * 226 + r() * 60; if (Math.abs(q - x) > 70) bush(main, q, g(q) + 3, 11 + r() * 8, k + 50, [V1, V2, V3, V4, V4]); }
  const front = new Pix(w * 1.3 + 700 | 0, 270); for (let q = 90; q < front.w; q += 190 + r() * 170) for (let k = -5; k <= 5; k++) for (let i = 0; i < 40; i++) { const u = i / 40; front.disc(q + k * 9 * u, 276 - Math.sin(u * 2) * (25 - Math.abs(k) * 2.2), 1.6 * (1 - u) + .6, P1); }
  return { main, front, layers: [{ pix: far, k: .24, x: 0, depth: 'DEEP' }, { pix: mid, k: .48, x: 0, depth: 'FAR' }, { pix: near, k: .74, x: 0, depth: 'MID' }], grass: { height: 9, tones: [V2, V3, V4], flowers: [[B5, B3]] }, dust: [V3, W2] };
}

// ---- Kamenný kruh: osm kamenů na vršku, čtyři ještě nesou překlady ----
export const STONES = [[470, 30, 62], [546, 34, 0], [592, 17, 0], [646, 17, 0], [716, 24, 84], [884, 26, 78], [954, 17, 0], [1008, 17, 0], [1055, 32, 0], [1150, 34, 34]];
/** Rýhy v kamenech: tečky, které může rozsvítit systém magie. */
export const RUNES = [[592, 178], [646, 174], [716, 150], [884, 154], [954, 174], [1008, 178]];
function menhir(p, x, w, y0, g, seed) {
  for (let y = y0; y < g + 4; y++) { const k = (y - y0) / (g - y0), hw = w / 2 * (.8 + k * .28) - (y - y0 < 3 ? 3 - (y - y0) : 0) + Math.sin(y * .17 + seed) * 1.3; for (let i = -hw | 0; i <= hw; i++) { const u = i / hw, crack = Math.abs(Math.sin(y * .06 + i * .11 + seed)) < .05; p.px(x + i, y, u < -.72 ? B4 : crack ? P4 : u > .45 + Math.sin(y * .3) * .08 ? B1 : (i * 5 + y * 3 + seed) % 23 === 0 ? B1 : u < -.2 ? B3 : B2); } }
  p.rect(x - w * .35, y0, w * .66, 1, B4); for (let k = 0; k < 4; k++) moss(p, x - w / 2 + (k * 13 + seed) % (w - 6), g - 8 - k * 7, 12, seed + k);
}
export function circle(place, ground) {
  const w = place.width, main = new Pix(w, 270), g = x => Math.round(ground(x)), far = hillLayer(900, 11, 178, 66, [A2, A1, A1]), pines = hillLayer(1000, 6, 202, 34, [V5, V4, V3], { trees: [.7, 42, [V3, V4]], pines: true }), near = hillLayer(1300, 19, 226, 18, [V4, V3, V2], { trees: [.35, 30, [V2, V3]], pines: true });
  soil(main, ground, w, 270, 15, { rim: V5, turf: V4, under: V2, body: P3, deep: P2, stone: [B1, B3] }, x => x > 200 && x < 470 ? .8 : 0);
  const top = id => place.ledges.find(l => l.id === id);
  for (const [x, sw, h] of STONES) { const l = place.ledges.find(q => x > q.x0 - 2 && x < q.x1 + 2); if (l && l.id.startsWith('kamen')) menhir(main, x, l.x1 - l.x0 - 1, l.y, g(x), x); else menhir(main, x, sw, l ? l.y + 9 : g(x) - h, g(x), x); }
  for (const id of ['preklad-0', 'preklad-1']) { const l = top(id); for (let X = l.x0; X < l.x1; X++) for (let j = 0; j < 12 + Math.sin(X * .3) * 1.2; j++) main.px(X, l.y + j, j < 1 ? B5 : j < 3 ? B4 : j > 9 ? P4 : (X * 3 + j * 5) % 19 === 0 ? B1 : B2 + (X < l.x0 + 9 ? 1 : 0)); moss(main, l.x0 + 8, l.y, 34, 3); }
  boulder(main, 800, g(800) + 3, 58, 16, 4); main.rect(776, g(800) - 12, 46, 2, B4);   // oltář
  for (const [x, q, s] of [[70, 15, 1], [400, 9, 2], [1200, 11, 3], [1390, 16, 4]]) bush(main, x, g(x) + 2, q, s); for (const [x, h, s] of [[34, 120, 3], [120, 92, 5], [1412, 116, 7]]) pine(main, x, g(x) + 3, h, s); for (const [x, bw, h] of [[330, 24, 13], [1090, 15, 8], [690, 13, 7]]) boulder(main, x, g(x) + 2, bw, h, x);
  // díra do doupěte přikrytá kamenem
  const hx = 1300, hy = g(hx); for (let i = -24; i <= 24; i++) for (let j = -3; j < 5; j++) if ((i / 24) ** 2 + ((j - 1) / 4) ** 2 < 1) main.px(hx + i, hy + j, P1); boulder(main, hx + 13, hy + 2, 40, 21, 6); for (const [x, bw] of [[hx - 28, 12], [hx - 38, 8]]) boulder(main, x, hy + 2, bw, 6, x); main.line(hx - 17, hy + 1, hx - 24, hy - 9, W3, 2); main.line(hx - 9, hy + 1, hx - 16, hy - 9, W3, 2); main.line(hx - 22, hy - 5, hx - 13, hy - 5, W5);
  return { main, layers: [{ pix: far, k: .1, x: 0, depth: 'DEEP' }, { pix: pines, k: .3, x: 0, depth: 'FAR' }, { pix: near, k: .62, x: 0, depth: 'MID' }], grass: { height: 11, tones: [V3, V4, V5], flowers: [[A2, B4], [B5, B4]], skip: x => Math.abs(x - 1296) < 30 } };
}
