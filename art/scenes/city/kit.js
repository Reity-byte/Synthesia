// Stavební díly velkého města: hradba, oblouk, sloup, kupole, schody, pult, socha. Doplňuje stavebnici domů v art/houses.js.
// Světlo jde zleva shora, pod každou římsou je stín, dole vlhký sokl. Všechno jen v barvách palety.
import { C } from '../../palette.js';
import { Pix, rng } from '../../pix.js';
import { PAD, STONE, WALLS, ROOFS, buildHouse, drawWindow, ivy, randomHouse, timber, wallPlaster, wallStone } from '../../houses.js';
import { buildRibs, buildSkyline, mistBand, moss } from '../paint.js';
export { ivy, timber, wallPlaster, wallStone, moss, STONE, WALLS, ROOFS };
export const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, A4, D1, D2 } = C;
export const G = 224;
/** Kámen do čtvrtí: [spára, stín, základ, světlo, hrana]. */
export const ROCK = { zed: [P3, B1, B2, B3, B4], svetla: [B1, B2, B3, B4, B5], tmava: [P1, P2, P3, P4, P5], mech: [V1, V2, V3, V4, V5], pisek: [W2, W4, W5, D2, S4], voda: [P2, V1, A1, A2, A3] };
const four = r => r.slice(0, 4);

/** Dům ze stavebnice na místo x; okna si zapíše do p.windows. */
export function house(p, x, spec) { const b = buildHouse({ lean: 0, sign: null, ...spec }), y = G - b.h; b.pix.blit(p, x - PAD, y); for (const w of b.windows) p.windows.push({ ...w, x: w.x + x - PAD, y: w.y + y }); return b; }

/** Kvádrová zeď s čistými vrstvami: vznešenější než wallStone. */
export function ashlar(p, x0, y0, x1, y1, m, seed = 1, h = 12, w = 26) {
  const r = rng(seed); for (let y = y0, k = 0; y < y1; y += h, k++) for (let x = x0 - (k & 1 ? w / 2 : 0); x < x1; x += w) { const t = r(), c = t > .86 ? m[3] : t < .12 ? m[1] : m[2]; for (let j = 0; j < h && y + j < y1; j++) for (let i = 0; i < w; i++) { const X = x + i; if (X < x0 || X >= x1) continue; p.px(X, y + j, j === h - 1 || i === w - 1 ? m[1] : j === 0 && c !== m[1] && (i + k * 5) % 9 < 6 ? m[3] : c); } if (t > .95) p.line(x + 5, y + 2, x + 9, y + h - 2, m[0]); }
}
/** Římsa přes celou šířku se stínem pod sebou. */
export function cornice(p, x0, x1, y, m, h = 5) { p.rect(x0, y, x1 - x0, h, m[3]); p.rect(x0, y, x1 - x0, 1, m[4] ?? m[3]); p.rect(x0, y + h - 1, x1 - x0, 1, m[1]); for (let x = x0 + 4; x < x1 - 4; x += 9) p.rect(x, y + h, 4, 3, m[2]); p.rect(x0 + 2, y + h, x1 - x0 - 4, 1, m[0]); for (let x = x0 + 2; x < x1 - 2; x++) for (let j = 1; j < 5; j++) if (p.get(x, y + h + j) && (j < 3 || (x + j) & 1)) p.px(x, y + h + j, m[1]); }
/** Hradba s cimbuřím. */
export function rampart(p, x0, x1, top, m, seed) { wallStone(p, x0, x1, top + 22, G, four(m), seed, .5); cornice(p, x0 - 2, x1 + 2, top + 18, m); for (let x = x0; x < x1; x += 24) { p.rect(x, top, 14, 18, m[2]); p.rect(x, top, 14, 2, m[4]); p.rect(x, top, 2, 18, m[3]); p.rect(x + 12, top + 2, 2, 16, m[1]); p.rect(x + 14, top + 12, 10, 6, m[2]); p.rect(x + 14, top + 12, 10, 1, m[3]); } }
/** Klenutý průchod: x = střed, w = světlost, h = výška. fill(x, y) barví vnitřek. */
export function arch(p, x, w, h, m, fill = () => P1, yb = G) {
  const r = w / 2, top = yb - h + r; for (let y = yb - h - 1; y < yb; y++) for (let i = -r; i <= r; i++) if (y > top || i * i + (y - top) ** 2 < r * r) p.px(x + i, y, fill(x + i, y));
  const n = Math.max(9, Math.round(w / 6)) | 1; for (let k = 0; k <= n * 6; k++) { const a = Math.PI * (1 + k / (n * 6)), c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 7; j++) p.px(x + c * (r + 1 + j), top + s * (r + 1 + j), k % 6 === 0 ? m[0] : j === 6 ? m[1] : c < -.2 || s < -.8 ? m[3] : m[2]); }
  p.poly([[x - 5, top - r - 11], [x + 5, top - r - 11], [x + 3, top - r + 2], [x - 3, top - r + 2]], m[3]); p.line(x - 5, top - r - 11, x + 5, top - r - 11, m[4]); p.line(x + 4, top - r - 10, x + 3, top - r + 1, m[1]);
  for (let y = top; y < yb; y += 9) for (const s of [-1, 1]) { const q = (y / 9 | 0) & 1 ? 9 : 7, X = s < 0 ? x - r - q : x + r + 1; p.rect(X, y, q, 8, s < 0 ? m[3] : m[2]); p.rect(X, y, q, 1, m[4]); p.rect(X, y + 8, q, 1, m[0]); }
}
/** Sloup s patkou a hlavicí; žlábky dělají objem. */
export function column(p, x, top, bottom, w, m) {
  const h = w / 2; for (let y = top; y < bottom; y++) { const k = (y - top) / (bottom - top), q = h * (.86 + k * .14); for (let i = -q; i < q; i++) { const u = (i + q) / (2 * q); p.px(x + i, y, u < .12 ? m[2] : u < .34 ? m[4] : u < .52 ? m[3] : u < .78 ? m[2] : m[1]); } for (const o of [-.36, .02, .4]) p.px(x + o * q, y, u2(o) ? m[1] : m[2]); }
  for (const [y, q, t] of [[top - 7, h + 5, 4], [top - 3, h + 2, 3], [bottom - 4, h + 3, 4], [bottom - 8, h + 1, 3]]) { p.rect(x - q, y, q * 2, t, m[3]); p.rect(x - q, y, q * 2, 1, m[4]); p.rect(x - q, y + t - 1, q * 2, 1, m[1]); p.rect(x + q - 2, y + 1, 2, t - 1, m[1]); }
}
const u2 = o => o > 0;
/** Kupole s lucernou. */
export function dome(p, x, yb, r, h, m) { for (let j = 0; j <= h; j++) { const q = r * Math.sqrt(1 - (j / h) ** 2); for (let i = -q; i <= q; i++) { const u = i / (q || 1), rib = Math.abs((u * 3.5 + 9) % 1 - .5) < .07; p.px(x + i, yb - j, rib ? m[1] : u < -.55 ? m[2] : u < -.1 ? m[4] ?? m[3] : u < .4 ? m[3] : u < .75 ? m[2] : m[1]); } } p.rect(x - 5, yb - h - 12, 11, 13, m[2]); p.rect(x - 5, yb - h - 12, 3, 13, m[3]); p.rect(x - 2, yb - h - 9, 5, 9, F3); p.poly([[x - 7, yb - h - 12], [x, yb - h - 20], [x + 8, yb - h - 12]], m[3]); p.line(x, yb - h - 27, x, yb - h - 20, W5); p.disc(x, yb - h - 27, 1.6, W5); }
/** Trojúhelníkový štít nad sloupy. */
export function pediment(p, x0, x1, yb, h, m) { const c = (x0 + x1) / 2; p.poly([[x0, yb], [c, yb - h], [x1, yb]], m[1]); p.poly([[x0 + 14, yb - 3], [c, yb - h + 8], [x1 - 14, yb - 3]], m[2]); for (let j = 0; j < 5; j++) { p.line(x0 - 4, yb - j, c, yb - h - j - 1, j > 3 ? m[4] : m[3]); p.line(c, yb - h - j - 1, x1 + 4, yb - j, j > 3 ? m[3] : j ? m[2] : m[1]); } }
/** Schody pod mosty: kamenná budka, za obloukem stupně klesají do tmy, odspodu svítí lampion. */
export function stairsDown(p, x, m) {
  ashlar(p, x - 40, 144, x + 40, G, m, x, 10, 20); cornice(p, x - 44, x + 44, 139, m, 5); p.poly([[x - 44, 139], [x, 122], [x + 44, 139]], m[2]); p.line(x - 44, 138, x, 121, m[4], 2); p.line(x, 121, x + 44, 138, m[1], 2);
  arch(p, x, 48, 66, m, (i, y) => { const step = Math.floor((y - 176) / 8), back = y < 178; if (back) return P1; const lo = 6 - step, inset = lo * 2.2; if (Math.abs(i - x) > 24 - inset) return P2; return (y - 176) % 8 < 1.5 ? [B1, B1, B2, B2, B3, B4, B4][step] ?? B4 : [P1, P1, P2, P2, P3, P3, B1][step] ?? B1; });
  for (const s of [-1, 1]) p.line(x + s * 21, G - 26, x + s * 9, 184, W4); p.disc(x, 176, 4, F3); p.disc(x, 176, 2, F4); p.rect(x - 3, 170, 7, 2, W2); p.line(x, 158, x, 170, B1);
  p.disc(x, 131, 4, A1); for (let i = -3; i <= 3; i++) p.px(x + i, 131 + Math.round(Math.sin(i * 1.4)), A3);
}
/** Lucerna na sloupu; světlo kreslí hra. */
export function lampPost(p, x, y, iron = false) { const a = iron ? [P2, B1, B2] : [W1, W2, W4]; p.rect(x - 2, y - 4, 4, G - y + 4, a[1]); p.rect(x - 2, y - 4, 1, G - y + 4, a[2]); p.rect(x - 2, y - 4, 14, 2, a[1]); p.rect(x - 2, y - 4, 14, 1, a[2]); p.line(x + 1, y + 6, x + 7, y - 2, a[1]); p.rect(x - 4, G - 6, 8, 6, P3); p.rect(x - 4, G - 6, 8, 1, P5); if (iron) { p.disc(x + 4, y - 7, 2, a[1]); p.rect(x - 3, y + 22, 6, 2, a[2]); } }
/** Pult krámu, patří do přední vrstvy. goods(p, x, y, i) kreslí jednu hromádku. */
export function counter(p, x, w, y, goods) { p.rect(x, y, w, 4, W4); p.rect(x, y, w, 1, W5); p.rect(x, y + 4, w, 1, P1); p.rect(x + 3, y + 5, w - 6, G - y - 5, W2); for (let i = 3; i < w - 6; i += 9) { p.rect(x + i, y + 5, 1, G - y - 5, W1); p.rect(x + i + 1, y + 5, 1, G - y - 5, W3); } if (goods) for (let i = 0; i < (w - 6) / 13 | 0; i++) goods(p, x + 3 + i * 13, y, i); }
/** Těžká vrata s kováním. */
export function gateDoor(p, x, w, h, m = [W1, W2, W3, W4]) { const l = x - w / 2; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = i % 8; p.px(l + i, G - h + j, i === w / 2 | 0 ? P1 : k === 7 ? m[0] : k === 0 ? m[3] : (i * 7 + (j >> 3) * 5) % 13 === 0 ? m[1] : m[2]); } for (const y of [G - h + 12, G - 16]) { p.rect(l, y, w, 4, B1); p.rect(l, y, w, 1, B2); for (let i = 4; i < w; i += 8) p.px(l + i, y + 1, B4); } for (const s of [-5, 4]) { for (let a = 0; a < 12; a++) p.px(x + s + Math.cos(a * .53) * 3, G - h * .45 + Math.sin(a * .53) * 3, B3); } }
/** Bedna, pytel, svitky: hromady po krajích. */
export function sack(p, x, y, c = W4, d = W2) { p.poly([[x + 2, y - 12], [x + 10, y - 12], [x + 14, y - 5], [x + 13, y], [x, y], [x - 1, y - 5]], c); p.rect(x + 4, y - 15, 5, 4, c); p.rect(x + 3, y - 12, 7, 1, d); p.line(x + 11, y - 9, x + 12, y - 1, d); p.line(x + 1, y - 8, x + 1, y - 2, W5); p.rect(x, y, 14, 1, P1); }
/** Keř zastřižený do koule nebo homole. */
export function bush(p, x, y, r, seed, tall = 1) { const q = rng(seed); for (let j = -r * tall; j <= r * tall; j++) for (let i = -r; i <= r; i++) { const e = (i / r) ** 2 + (j / (r * tall)) ** 2 + (q() - .5) * .18; if (e < 1) p.px(x + i, y + j, i + j < -r * .7 ? V5 : i + j < 0 ? V4 : i + j < r * .7 ? V3 : V2); } }

/** Zem: dlažba. tone = [spára, stín, základ, světlo, lesk], puddles = [[x, y, šířka, výška]], river = [od, do]. */
export const WATER_PX = 60;
export function pavement(w, seed, [j0, d, b, l, hi], { puddles = [], river, big = 10, moat } = {}) {
  const p = new Pix(w, 270), r = rng(seed); p.rect(0, G, w, 46, j0);
  for (let row = 0, y = G; y < 270; row++) { const h = 4 + row, wd = big + row * 3; for (let x = -(r() * wd); x < w; x += wd + (r() * 5 | 0)) { const k = r(), c = k > .82 ? l : k > .25 ? b : d, q = wd - 1 + (r() * 3 | 0); p.rect(x + 1, y, q - 2, h, c); p.rect(x, y + 1, q, h - 2, c); if (r() > .45) p.line(x + 2, y, x + q * .6, y, k > .82 ? hi : k > .25 ? l : b); if (r() > .93) p.line(x + 3, y + h - 1, x + 6, y + 1, j0); } y += h + 1; }
  for (let x = 0; x < w; x++) if (x % 23 > 2) p.px(x, G, hi);
  if (river) for (let x = river[0]; x < river[1]; x++) for (let y = G + 12; y < 270; y++) { const e = Math.min(x - river[0], river[1] - x) - Math.sin(y * .4) * 3; p.px(x, y, y === G + 12 ? hi : y < G + 15 ? d : e > 0 ? WATER_PX : j0); }
  if (moat) for (let x = 0; x < w; x++) for (let y = moat; y < 270; y++) p.px(x, y, y === moat ? hi : y < moat + 4 ? (x % 17 === 0 ? j0 : d) : WATER_PX);
  for (const [cx, cy, pw, h] of puddles) for (let j = -h; j <= h; j++) for (let i = -pw / 2; i <= pw / 2; i++) { const e = (i / (pw / 2)) ** 2 + (j / h) ** 2 + .16 * Math.sin(i * .23 + cx) + .1 * Math.sin(j * 1.3 + i * .1); if (e < .95) p.px(cx + i, cy + j, WATER_PX); else if (e < 1.14 && j < 0) p.px(cx + i, cy + j, j0); }
  return p;
}
/** Druhá řada domů za ulicí. */
export function backRow(w, list, more = {}) { const p = new Pix(w, 270); for (const [x, seed, o] of list) { const s = { ...randomHouse(seed), sign: null, ...more, ...o }, b = buildHouse(s), y = G - 10 - b.h; b.pix.blit(p, x - PAD, y); for (const q of b.windows) drawWindow(p, q.x + x - PAD, q.y + y, { ...q, lit: (q.who + seed) % 3 > 0, flowers: 0 }); } return p; }
/** Dálka: žebra, město a blízké střechy. Každá čtvrť si řekne o jinou siluetu. */
export function vista({ seed = 17, far = {}, mid = {}, ribs = 60, w = 1200 } = {}) {
  const city = buildSkyline(w, seed, { base: 168, amp: 34, size: .7, tower: .22, ...far }), roofs = buildSkyline(w + 300, seed + 12, { base: 184, amp: 34, wall: [P4, P5, P3], roof: [P2, P3, P4], ...mid });
  const c = city.chimneys.map(([x, y]) => [x, y, .3]).concat(roofs.chimneys.map(([x, y]) => [x, y, .5]));
  return { chimneys: c, layers: [{ pix: buildRibs(), k: .14, x: ribs, depth: 'DEEP' }, { pix: mistBand(city, 160, 210, D1), k: .3, x: 0, depth: 'FAR' }, { pix: mistBand(roofs, 178, 226, P5), k: .5, x: 0, depth: 'MID' }] };
}
/** Prázdné hlavní plátno čtvrti. */
export const canvas = w => Object.assign(new Pix(w, 270), { windows: [] });
/** Lávky a trámy čtvrti nakreslené přesně tam, kde se po nich chodí. */
export function walks(p, ledges, stone = [P3, B1, B2, B3, B4]) {
  for (const { x0, x1, y, surface, bounce } of ledges) { if (bounce || surface === 'straw') continue; const w = x1 - x0;
    if (surface === 'stone') { p.rect(x0, y, w, 6, stone[3]); p.rect(x0, y, w, 1, stone[4]); p.rect(x0, y + 5, w, 1, stone[1]); p.rect(x0, y + 6, w, 1, stone[0]); for (let x = x0 + 11; x < x1; x += 17) p.rect(x, y + 1, 1, 4, stone[1]); continue; }
    for (let x = x0 + 8; x < x1; x += 34) { p.line(x, y + 4, x - 3, y + 12, B1, 2); p.line(x, y + 4, x - 3, y + 12, P1); }
    p.rect(x0, y, w, 1, W5); p.rect(x0, y + 1, w, 3, W3); p.rect(x0, y + 4, w, 1, P1); for (let x = x0 + 21; x < x1; x += 38) { p.rect(x, y, 1, 4, W1); p.px(x - 2, y + 1, B2); p.px(x + 2, y + 1, B2); } }
}
/** Podpěry pod lávku od země. */
export const props = (p, x0, x1, y) => { for (const x of [x0 + 2, x1 - 6]) { p.rect(x, y + 5, 4, G - y - 5, W3); p.rect(x, y + 5, 1, G - y - 5, W5); p.rect(x + 3, y + 5, 1, G - y - 5, W1); } p.line(x0 + 4, G - 6, x1 - 4, y + 8, W2, 2); };
