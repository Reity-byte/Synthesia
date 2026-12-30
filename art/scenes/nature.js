// Stavebnice přírody: kopce, půda, stromy, skály. Kreslí do Pix jen barvami palety, světlo přidá light.js.
// Pravidlo: detail ve shlucích, polovina plochy klidná. Obrys P1 patří jen věcem, se kterými se dá něco dělat.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, D1, D2, S2, A1, A2, A3 } = C;

export const wave = (x, seed) => Math.sin(x * .013 + seed) * .55 + Math.sin(x * .031 + seed * 2.3) * .3 + Math.sin(x * .071 + seed * 5.1) * .15;   // -1..1
/** Zubatý hřeben: součet lomených vln. */
export const jag = (x, seed) => { let s = 0; for (const [f, a] of [[.011, .5], [.027, .3], [.061, .2]]) { const v = (x * f + seed * 1.7) % 1; s += Math.abs(v * 2 - 1) * a; } return s * 2 - 1; };

/** Koruna z chomáčů: světlo zleva shora, dole stín. tones = [stín, spodek, tělo, světlo, hrana] */
export function crown(p, x, y, rx, ry, seed, [lo, low, body, hi, edge] = [V1, V2, V3, V4, V5]) {
  const r = rng(seed), n = Math.round(10 + rx * ry / 46), leaf = [];
  for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()); leaf.push([x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, 5 + r() * Math.min(9, 3 + ry * .25)]); }
  leaf.sort((a, b) => b[1] - a[1]);
  for (const [cx, cy, q] of leaf) for (let j = -q | 0; j <= q; j++) for (let i = -q | 0; i <= q; i++) {
    const e = (i * i + j * j * 1.4) / (q * q) + Math.sin(i * 1.9 + cx) * .13 + Math.sin(j * 2.3 + i) * .13; if (e >= 1) continue;
    const deep = (cy - y) / ry; p.px(cx + i, cy + j, j > q * .35 ? lo : i + j < -q * .6 ? (deep > .4 ? hi : (i + j) & 1 ? edge : hi) : (i * 2 + j * 3) % 7 === 0 || deep > .55 ? low : body);
  }
}
/** Kmen s kůrou; lean ho nakloní, roots rozšíří u země. */
export function trunk(p, x, top, g, w, { lean = 0, seed = 1, tones = [P2, W1, W2, W3] } = {}) {
  const [dark, low, body, hi] = tones;
  for (let y = top; y < g + 3; y++) { const k = (y - top) / Math.max(1, g - top), foot = Math.max(0, y - g + w * 1.6), hw = w * (.55 + k * .45) / 2 + foot * foot / (w * 5), o = lean * (1 - k) + Math.sin(y * .06 + seed) * w * .09;
    for (let i = Math.floor(-hw); i <= hw; i++) { const u = i / hw, bark = Math.sin(i * 1.7 + Math.sin(y * .11 + i * .5) * 2 + seed); p.px(x + i + o, y, u < -.55 ? hi : u > .5 ? dark : bark > .72 ? low : bark < -.86 ? hi : body); } }
}
export function leafy(p, x, g, h, seed, tones) { // listnatý strom do pozadí
  const r = rng(seed), w = 5 + h * .055; trunk(p, x, g - h * .72, g, w, { seed, lean: (r() - .5) * 8 });
  p.limb(x, g - h * .5, x - h * .2, g - h * .68, w * .3, 1, W2); p.limb(x, g - h * .56, x + h * .2, g - h * .72, w * .3, 1, W2);
  crown(p, x, g - h * .78, h * .36, h * .25, seed + 3, tones);
}
export function pine(p, x, g, h, seed, [lo, body, hi, edge] = [V1, V2, V3, V4]) { // smrk: patra větví se svěšenými konci
  const r = rng(seed), tiers = Math.round(h / 13); p.rect(x - 2, g - h * .3, 4, h * .3 + 2, W1); p.rect(x - 2, g - h * .3, 1, h * .3, W2);
  for (let k = 0; k < tiers; k++) { const y = g - h * .14 - k * (h * .84 / tiers), half = h * .24 * (1 - k / tiers * .86) + r() * 3, len = h * 1.5 / tiers;
    for (let j = 0; j < len; j++) { const w = half * (j / len) ** .8, sag = j / len; for (let i = -Math.ceil(w); i <= w; i++) { const u = Math.abs(i) / Math.max(1, w), dy = u * u * 4; if (sag > .82 && (i + k) % 3 === 0) continue; p.px(x + i, y - len + j + dy, sag > .7 ? lo : i < -w * .45 && (i + j) % 3 ? edge : i < 0 ? hi : (i * 3 + j) % 7 === 0 ? lo : body); } } }
}
export function bush(p, x, g, r0, seed, tones) { crown(p, x, g - r0 * .5, r0, r0 * .6, seed, tones); }
/** Balvan s ploškami: horní ve světle, pravá ve stínu. */
export function boulder(p, x, g, w, h, seed, [dark, low, body, hi] = [P3, B1, B2, B3]) {
  const r = rng(seed), k0 = r() * 9, cut = .28 + r() * .3;
  for (let i = -w / 2; i <= w / 2; i++) { const u = i / (w / 2), top = h * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), .6) * (.88 + .12 * Math.sin(i * .35 + k0));
    for (let j = 0; j < top; j++) { const v = j / h, face = u + v * .7 > cut + Math.sin(j * .4 + k0) * .06, up = top - j < 2 + (u < 0 ? 2 : 0), crack = Math.abs(Math.sin(i * .19 + j * .11 + k0)) < .045 && r() > .2; p.px(x + i, g - j, crack ? dark : up ? hi : face ? (v < .25 ? dark : low) : v < .18 ? low : body); } }
}
/** Vrstva kopců v dálce. tones = [hrana, tělo, spodek], fields = pruhy polí, trees = [hustota, výška, tóny]. */
export function hillLayer(w, seed, base, amp, [hi, body, low], { shape = wave, fields = 0, trees = null, pines = false } = {}) {
  const p = new Pix(w, 270), r = rng(seed), top = Float32Array.from({ length: w }, (_, x) => base - (shape(x, seed) * .5 + .5) * amp);
  for (let x = 0; x < w; x++) for (let y = top[x] | 0; y < 270; y++) { const d = y - top[x], strip = fields && Math.sin(x * .017 + d * .16 + seed) > .4 && d > 4 && d < 34; p.px(x, y, d < 2 ? hi : d > 26 + Math.sin(x * .05) * 6 ? low : strip ? (Math.floor(x * .3 + d) % 3 ? body : hi) : body); }
  if (trees) for (let x = 0; x < w; x += 3) { const [dense, h, t] = trees; if (r() > dense * (.4 + .6 * (Math.sin(x * .02 + seed * 3) > 0))) continue; const g = top[x] + r() * 18, k = h * (.6 + r() * .6); if (pines) { for (let j = 0; j < k; j++) for (let i = -(j * .28) | 0; i <= j * .28; i++) p.px(x + i, g - k + j, i < 0 ? t[1] : t[0]); } else { const q = k * .5; p.rect(x, g - q, 1 + (h > 12), q + 2, t[0]); for (let n = 0; n < 4; n++) { const a = x + (r() - .5) * k * .8, b = g - q - r() * k * .45, m = k * (.2 + r() * .14); for (let j = -m; j <= m * .6; j++) { const z = Math.sqrt(Math.max(0, m * m - j * j)) * (1.15 + .15 * Math.sin(j * 2 + n)); for (let i = -z; i <= z; i++) p.px(a + i, b + j, i + j < -m * .35 ? t[1] : t[0]); } } } }
  p.top = top; return p;
}
/** Půda pod nohama. ground(x) = výška, tones = { rim, turf, soil, deep, stone }, road(x) = 0..1 jak moc je tu cesta. */
export function soil(p, ground, w, h, seed, { rim, turf, under, body, deep, stone }, road = () => 0) {
  const r = rng(seed);
  for (let x = 0; x < w; x++) { const g = Math.round(ground(x)), way = road(x) > .5 + Math.sin(x * .7) * .12, edge = 5 + Math.round(Math.sin(x * .33) * 1.6 + Math.sin(x * .87 + seed) * 1.4);
    for (let y = g; y < h; y++) { const d = y - g, n = Math.sin(x * .031 + y * .2) + Math.sin(x * .083 - y * .33) * .6 + Math.sin(x * .011) * .8; p.px(x, y, way && d < 5 ? d < 1 ? W5 : d < 3 ? W4 : W3 : d < 1 ? rim : d < edge ? turf : d < edge + 2 ? under : n > 1.55 && d > 12 ? deep : n < -1.25 || d > 40 + n * 4 ? deep : body); } }
  for (let i = 0; i < w * .16; i++) { const x = r() * w, y = ground(x) + 11 + r() * 40, k = r(); if (k > .82) { const s = 3 + r() * 6; p.limb(x, y, x + s, y + 1, 2, 1.4, stone[0]); p.line(x - 1, y - 2, x + s - 1, y - 1, stone[1]); } else if (k > .4) p.rect(x, y, 2 + r() * 6, 1, k > .6 ? under : deep); else p.line(x, y - 5, x + (r() - .5) * 9, y + 2 + r() * 6, deep); }   // kameny, vrstvy, kořínky
}
/** Tráva, kterou ohýbá vítr a hrdina. Kreslí se každý snímek jen v záběru. put(x, y, barva) ve světě. */
export function grass(put, x0, x1, ground, wind, hero, { step = 3, height = 7, tones = [V3, V4, V5], seed = 0, skip = () => false, flowers = null, lift = 0 }) {
  for (let x = Math.floor(x0 / step) * step; x < x1; x += step) {
    const h0 = Math.abs(Math.imul(x + seed * 977, 2654435761) >> 8) % 1000 / 1000, X = x + h0 * step; if (skip(X)) continue;
    const tall = height * (.45 + .55 * h0) * (.65 + .45 * Math.sin(X * .021 + seed) + .1), d = X - hero.x, near = Math.abs(d) < 13 && hero.low, bend = wind(X) * 5 + (near ? Math.sign(d || 1) * (13 - Math.abs(d)) * .45 : 0), n = near ? tall * .7 : tall, g = ground(X) + lift;
    const c = tones[h0 > .72 ? 2 : h0 > .3 ? 1 : 0]; for (let j = 0; j < n; j++) { const k = j / tall; put(X + bend * k * k, g - j, j > n - 2.5 && h0 > .4 ? tones[2] : c); }
    if (flowers && h0 > .955) { const f = flowers[Math.floor(h0 * 7919) % flowers.length], y = g - n - 1; put(X + bend, y, f[0]); put(X + bend + 1, y, f[0]); put(X + bend, y - 1, f[1]); put(X + bend + 1, y + 1, V3); }
  }
}
export { Pix };
