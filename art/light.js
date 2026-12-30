// Světlo bez průhlednosti: každý pixel přeskočí na jinou barvu palety podle úrovně světla.
// Úrovně: 0 stín, 1 okolní světlo, 2 teplé světlo, 3 žár u zdroje.
import { RGB, C } from './palette.js';
import { bayer } from './pix.js';

const N = RGB.length;
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
function lab([r, g, b]) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
  return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s];
}
const LAB = RGB.map(lab);
const reserved = new Set(['F1', 'F2', 'F3', 'F4', 'R1', 'R2', 'R3', 'X1', 'X2'].map(k => C[k])); // samy svítí / nikdy nehasnou

const HERO_ONLY = new Set(['R1', 'R2', 'R3', 'X1', 'X2'].map(k => C[k]));

export function lut(mul, add = [0, 0, 0]) {
  const t = new Uint8Array(N);
  for (let i = 1; i < N; i++) {
    if (reserved.has(i)) { t[i] = i; continue; }
    const p = lab(RGB[i].map((v, k) => Math.max(0, Math.min(255, v * mul[k] + add[k]))));
    let best = 1e9;
    for (let j = 1; j < N; j++) {
      if (reserved.has(j)) continue;
      const q = LAB[j], d = 1.6 * (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      if (d < best) { best = d; t[i] = j; }
    }
  }
  return t;
}

const day = (m, a = [0, 0, 0], shade = .66) => ({ levels: [lut(m.map(v => v * shade), a), lut(m, a), lut(m.map((v, k) => v * [1.2, 1.06, .84][k]), [16, 8, 0]), lut(m.map((v, k) => v * [1.42, 1.2, .82][k]), [34, 20, 0])], far: lut(m, a) });
export const MOODS = {
  dopoledne: day([.94, 1, 1.04]), poledne: day([1.08, 1.07, 1.03], [4, 4, 4], .7), odpoledne: day([1.1, .97, .8], [8, 2, 0]), soumrak: { ...day([.78, .62, .7], [4, 0, 6]), levels: [lut([.5, .42, .54]), lut([.74, .6, .7], [4, 0, 6]), lut([1.08, .92, .74], [12, 4, 0]), lut([1.36, 1.14, .82], [28, 16, 0])] },
  usvit: { levels: [lut([.62, .62, .74]), lut([1, 1, 1]), lut([1.2, 1.06, .84], [16, 8, 0]), lut([1.42, 1.2, .82], [34, 20, 0])], far: lut([1, 1, 1]) },
  noc:   { levels: [lut([.38, .42, .56]), lut([.52, .6, .78]), lut([1.02, .9, .74], [10, 3, 0]), lut([1.32, 1.12, .82], [26, 14, 0])], far: lut([.34, .42, .62], [0, 2, 8]) },
};
// Postavy v šeru: o stupeň světlejší než svět, aby nezmizely proti plotu (nepovinné, jen kde existuje)
MOODS.soumrak.actor = lut([.98, .86, .86], [6, 2, 4]); MOODS.noc.actor = lut([.74, .78, .92], [2, 4, 8]);

// ---- Hloubka: čím dál, tím blíž k barvě oblohy a tím menší kontrast ----
export const LAYER = { BACK: 7, MID: 6, FAR: 2, DEEP: 5, NEAR: 1, RAW: 3, ACTOR: 4, CROWD: 8, REAR: 9 };   // za plotem, blízké střechy, město, žebra; diváci mají vlastní, zadní řada je přes den v oparu
const AIR = { dopoledne: [150, 196, 204], poledne: [168, 206, 206], odpoledne: [222, 206, 178], soumrak: [196, 116, 92], usvit: [214, 170, 158], noc: [46, 76, 104] };
const THICK = { [LAYER.BACK]: .15, [LAYER.MID]: .26, [LAYER.FAR]: .5, [LAYER.DEEP]: .56 };
const DARK = new Set(['soumrak', 'noc', 'usvit']);        // kdy se ve městě svítí
function haze(mood, k) {
  const base = { dopoledne: [.94, 1, 1.04], poledne: [1.08, 1.07, 1.03], odpoledne: [1.1, .97, .8], soumrak: [.7, .54, .64], usvit: [1, 1, 1], noc: [.42, .5, .7] }[mood];
  const t = lut(base.map(v => v * (1 - k)), AIR[mood].map(v => v * k));
  if (!DARK.has(mood)) for (const f of ['F1', 'F2', 'F3', 'F4']) t[C[f]] = t[C.A1];     // přes den je v okně sklo, ne světlo
  return t;
}
// Žebra jsou nejdál a táhnou oko, proto mají tóny vybrané ručně: [světlo, tělo, stín, domky světlo, domky stín]
const BONE = { dopoledne: 'B4 B3 A3 B2 A2', poledne: 'B4 B3 A3 B2 A2', odpoledne: 'B4 D2 D1 S2 P5', soumrak: 'S3 S2 P5 P4 P3', usvit: 'D2 D1 P5 P5 P4', noc: 'A2 A1 V2 V2 V1' };
// Diváci za šera: tmavá hmota s malým kontrastem, aby před nimi vynikl soupeř. Pochodeň je jen přihřeje.
// [okolní světlo, teplé, žár], každé jako [násobek, přídavek]. Přes den se kreslí jako vše ostatní blízko.
const CROWD_DIM = {
  soumrak: [[[.34, .25, .32], [14, 6, 18]], [[.52, .37, .34], [16, 8, 12]], [[.74, .54, .42], [18, 8, 8]]],
  noc: [[[.2, .22, .32], [10, 8, 18]], [[.46, .34, .33], [14, 8, 12]], [[.68, .5, .4], [16, 8, 8]]],
};
const LAYERS = 10;
// Jedna plochá tabulka na náladu: [vrstva << 8 | úroveň << 6 | barva]
for (const [name, m] of Object.entries(MOODS)) {
  const deep = m[`haze${LAYER.DEEP}`] = haze(name, THICK[LAYER.DEEP]), tone = BONE[name].split(' ').map(k => C[k]);
  ['D2', 'D1', 'P5', 'P4', 'P3'].forEach((k, i) => { deep[C[k]] = tone[i]; });
  if (name === 'soumrak') { const b = m[`haze${LAYER.BACK}`] = haze(name, THICK[LAYER.BACK]); b[C.B1] = C.P3; b[C.B2] = C.B1; }   // železo by jinak splynulo s oblohou
  const tab = m.table = new Uint8Array(LAYERS << 8), crowd = CROWD_DIM[name]?.map(([mul, add]) => lut(mul, add));
  for (let d = 0; d < LAYERS; d++) for (let l = 0; l < 4; l++) for (let c = 0; c < 64; c++) {
    const from = (d === LAYER.CROWD || d === LAYER.REAR) && crowd ? crowd[Math.max(0, l - 1)] : THICK[d] && !(d === LAYER.BACK && l !== 1) ? (m[`haze${d}`] ??= haze(name, THICK[d]))
      : d === LAYER.ACTOR && l < 2 ? m.actor ?? m.levels[1] : m.levels[l];         // stín mraku ani plotu postavy neztmaví
    tab[d << 8 | l << 6 | c] = d === LAYER.REAR && !crowd ? tab[LAYER.BACK << 8 | l << 6 | c] : d === LAYER.RAW || c >= N ? c : from[c];
  }
}
// ---- Přechod mezi náladami ----
// Paleta nemá mezibarvy, proto každá barva dojde k cílové přes nejbližší odstíny palety a mezi sousedy se prolne rastrem.
// Každá dvojice má jinak dlouhou cestu, takže se nic nepřepne naráz.
const WAY = new Map();
const WOOD = new Set(['W1', 'W2', 'W3'].map(k => C[k]));
function way(a, b, sky) {
  const key = a << 9 | b << 1 | sky; let list = WAY.get(key); if (list) return list;
  list = [a]; const p = LAB[a], q = LAB[b];
  if (a !== b && a < N && b < N && a && b) for (let s = 1; s < 24; s++) {
    const m = p.map((v, i) => v + (q[i] - v) * s / 24); let best = 1e9, c = a;
    for (let j = 1; j < N; j++) { if ((reserved.has(j) || sky && WOOD.has(j)) && j !== a && j !== b) continue; const l = LAB[j], d = 1.6 * (m[0] - l[0]) ** 2 + (m[1] - l[1]) ** 2 + (m[2] - l[2]) ** 2; if (d < best) { best = d; c = j; } }
    if (!list.includes(c)) list.push(c);
  }
  if (list.at(-1) !== b) { if (list.includes(b)) list.splice(list.indexOf(b), 1); list.push(b); }
  WAY.set(key, list); return list;
}
/** Barva na cestě z a do b. k = 0..1, cell = políčko rastru 0..15 (bez něj bez rastru). sky: obloha nejde přes hnědou. */
export function mixColor(a, b, k, cell = 7.5, sky = false) {
  if (a === b || k <= 0) return a; if (k >= 1) return b;
  const list = way(a, b, sky), f = k * (list.length - 1), i = Math.min(list.length - 2, f | 0);
  return list[(f - i - .5) * 1.5 + .5 > (cell + .5) / 16 ? i + 1 : i];
}
/** Hodnota pro náladu, nebo mezi dvěma. sky = název nálady, nebo { from, to, k }. */
export const amount = (sky, of) => typeof sky === 'string' ? of[sky] ?? 0 : (of[sky.from] ?? 0) * (1 - sky.k) + (of[sky.to] ?? 0) * sky.k;
/** Barva z tabulky podle nálad, stejně. */
export const toneOf = (sky, of, i, cell) => typeof sky === 'string' ? of[sky][i] : mixColor(of[sky.from][i], of[sky.to][i], sky.k, cell);
const steps = Array.from({ length: 16 }, () => new Uint8Array(LAYERS << 8)); let stepKey = '';
/** Šestnáct tabulek, pro každé políčko rastru jedna. Přepočítají se, jen když se světlo pohne. */
function blended(from, mood, fade) {
  const k = Math.round(fade * 240) / 240, key = `${from}|${mood}|${k}`; if (key === stepKey) return steps; stepKey = key;
  const A = MOODS[from].table, B = MOODS[mood].table;
  for (let i = 0; i < A.length; i++) { const a = A[i], b = B[i]; if (a === b) for (let c = 0; c < 16; c++) steps[c][i] = a; else for (let c = 0; c < 16; c++) steps[c][i] = mixColor(a, b, k, c); }
  return steps;
}
/** Přebarví celý snímek podle vrstvy a světla. keep = značka, která projde beze změny (voda). */
export function shadeWorld(fin, src, depth, lvl, w, { from, mood, fade = 1, keep = 255 }) {
  const B = MOODS[mood].table, n = fin.length;
  if (fade >= 1 || !MOODS[from] || from === mood) for (let i = 0; i < n; i++) fin[i] = B[depth[i] << 8 | lvl[i] << 6 | src[i]];
  else { const T = blended(from, mood, fade); for (let i = 0, y = 0; i < n; y++) for (let x = 0; x < w; x++, i++) fin[i] = T[bayer[(y & 3) * 4 + (x & 3)]][depth[i] << 8 | lvl[i] << 6 | src[i]]; }
  if (keep < 64) for (let i = 0; i < n; i++) if (src[i] === keep) fin[i] = keep;
}
// ---- Světlá hrana postav ----
// Přebarvuje jen obrys (P1) na straně ke světlu. Odvrácená strana zůstane tmavá, takže tělo drží tvar.
const SKYRIM = { dopoledne: [-1, C.W3], poledne: [0, C.W3], odpoledne: [-1, C.W4], usvit: [-1, C.P5], soumrak: [1, C.S2], noc: [-1, C.A2] };
export function rimActors(fin, src, depth, w, h, { from = null, mood, fade = 1, lights = [] }) {
  const A = SKYRIM[from] ?? SKYRIM[mood], side = (fade < .5 ? A : SKYRIM[mood])[0], tone = mixColor(A[1], SKYRIM[mood][1], fade), P1 = C.P1, ACTOR = LAYER.ACTOR, near = lights.filter(l => !l.plain);
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
    if (depth[i] !== ACTOR || src[i] !== P1) continue;
    const up = depth[i - w] !== ACTOR, l = depth[i - 1] !== ACTOR, r = depth[i + 1] !== ACTOR;
    if (!up && !l && !r) continue;
    let best = 0;
    for (const q of near) {
      const dx = q.x - x, dy = q.y - y, k = 1 - Math.hypot(dx, dy) / (q.r * 1.5); if (k <= best) continue;
      if (dx > 6 && r || dx < -6 && l || dy < -6 && up) best = k;
    }
    if (best > .5) fin[i] = C.D2; else if (best > .22) fin[i] = C.W5; else if (best > 0) fin[i] = C.W4;
    else if (up || (side < 0 ? l : side > 0 && r) && (y & 3) < 3) fin[i] = tone;
  }
}
export const WATER = lut([.66, .82, .92], [0, 10, 18]);

// Úrovně světla pro obrazovku. lights: [{x,y,r}] v pixelech obrazovky, shade: [[x,y,w,h]]
export function lightLevels(out, w, h, lights, shade) {
  out.fill(1);
  for (const [sx, sy, sw, sh] of shade)
    for (let y = Math.max(0, sy); y < Math.min(h, sy + sh); y++) for (let x = Math.max(0, sx); x < Math.min(w, sx + sw); x++) out[y * w + x] = 0;
  for (const l of lights) {
    const r = l.r, T3 = [], T2 = [];
    for (let b = 0; b < 16; b++) { const o = (bayer[b] - 7.5) * .005; T3[b] = ((.4 - o) * r) ** 2; T2[b] = ((.86 - o) * r) ** 2; }
    for (let y = Math.max(0, l.y - r | 0); y < Math.min(h, l.y + r); y++) for (let x = Math.max(0, l.x - r | 0); x < Math.min(w, l.x + r); x++) {
      const dy = (y - l.y) * 1.15, k = (x - l.x) ** 2 + dy * dy, b = (y & 3) * 4 + (x & 3), v = k < T3[b] ? 3 : k < T2[b] ? 2 : 0, i = y * w + x;
      if (v > out[i]) out[i] = v;
    }
  }
}

// Pro jádro hry: nasvítí hotový obrázek z Canvas 2D (ImageData), nakreslený jen barvami palety.
const KEY = new Uint8Array(32768);
for (let i = 0; i < 32768; i++) { // cizí barvy (stíny a jiskry jádra) spadnou na nejbližší barvu palety
  const p = lab([(i >> 10) * 8 + 4, (i >> 5 & 31) * 8 + 4, (i & 31) * 8 + 4]); let best = 1e9;
  for (let j = 1; j < N; j++) { if (HERO_ONLY.has(j)) continue; const q = LAB[j], d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) { best = d; KEY[i] = j; } }
}
RGB.forEach(([r, g, b], i) => { if (i) KEY[(r >> 3) << 10 | (g >> 3) << 5 | b >> 3] = i; });
const U32 = new Uint32Array(RGB.map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0));
// skip: volitelná kopie pozadí (Uint32), které už je v konečných barvách a nemá se svítit znovu
export function lightImageData(img, levels, mood, skip) {
  const p = new Uint32Array(img.data.buffer), L = MOODS[mood].levels;
  for (let i = 0; i < p.length; i++) {
    if (skip && p[i] === skip[i]) continue;
    const v = p[i], k = KEY[(v & 0xf8) << 7 | (v >> 11 & 31) << 5 | v >> 19 & 31];
    if (v >>> 24 && k) p[i] = U32[L[levels[i]][k]];
  }
}
export { U32 };
