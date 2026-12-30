// Kresba ke kácení, těžbě a lovu: stromy na pokácení, žíly, nářadí, luk, šípy a věci, které se sbírají ze země.
// Obrys P1 má kmen, žíla a věci k sebrání, protože se s nimi dá něco dělat. Koruna obrys nemá, jinak by křičela.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { POSES, foot } from './rig.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, A3, A4, F1, F2, F3, F4, D1, D2, X1, X2 } = C;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

// ---- stromy ----
export const CUT = 15;                                     // výška záseku nad zemí
const TREES = {
  briza: { w: 4, bark: [B2, B4, B5], leaf: [V3, V4, V5, V6], h: 118, crown: [[0, 92, 21], [-13, 78, 15], [13, 80, 16], [-6, 106, 14], [8, 104, 13], [-18, 62, 10], [17, 64, 11]], hang: 9 },
  jasan: { w: 5, bark: [V2, B1, B2], leaf: [V2, V3, V4, V5], h: 132, crown: [[0, 108, 23], [-17, 92, 17], [18, 94, 18], [-8, 122, 15], [11, 120, 14], [-23, 76, 11], [24, 78, 12]], hang: 3 },
  dub: { w: 8, bark: [W1, W2, W3], leaf: [V1, V2, V3, V4], h: 126, crown: [[0, 98, 26], [-25, 86, 20], [25, 87, 21], [-13, 112, 18], [14, 113, 17], [-35, 74, 12], [36, 76, 13], [4, 80, 18]], hang: 2, twist: 1 },
  borovice: { w: 5, bark: [W1, W3, S2], leaf: [V1, V2, V3, V4], h: 136, crown: [[0, 124, 13], [-17, 112, 13], [16, 108, 14], [-6, 132, 10], [9, 128, 10], [-25, 98, 8], [27, 95, 8]], hang: 2, needles: 1 },
  javor: { w: 6, bark: [P4, B1, B2], leaf: [W3, F1, F2, F3], h: 122, crown: [[0, 96, 24], [-21, 84, 18], [22, 86, 19], [-10, 110, 16], [12, 110, 15], [-31, 70, 11], [32, 73, 11]], hang: 4 },
  ohorely: { w: 7, bark: [P1, P2, B1], leaf: [P1, P2, P3, B1], h: 104, crown: [[0, 84, 14], [-26, 92, 12], [24, 78, 12], [-14, 66, 10], [13, 100, 10]], hang: 0, bare: 1, twist: 1 },
  zeleznik: { w: 10, bark: [P1, P3, B1], leaf: [P2, V1, V2, A1], h: 128, crown: [[0, 100, 25], [-28, 90, 20], [27, 92, 21], [-14, 114, 17], [15, 114, 17], [-40, 78, 13], [40, 80, 13], [0, 82, 20]], hang: 7, twist: 1 },
  tis: { w: 6, bark: [P2, S1, S2], leaf: [P2, V1, V2, V3], h: 96, crown: [[0, 40, 18], [-15, 44, 14], [15, 42, 15], [-9, 62, 15], [9, 60, 15], [0, 78, 13], [1, 90, 7], [-20, 34, 9], [21, 32, 10]], hang: 5, needles: 1 },
};
const TW = 128, TH = 156, TX = 64, TY = 150, cache = new Map();
/** Strom stojí zvlášť jako kmen a koruna, aby se kmen dal nakousnout. */
function grow(kind, seed) {
  const key = `${kind}${seed % 4}`; if (cache.has(key)) return cache.get(key);
  const o = TREES[kind], r = rng(seed % 4 * 97 + 13), trunk = new Pix(TW, TH), crown = new Pix(TW, TH), top = o.crown.reduce((n, c) => Math.max(n, c[1] - 4), 0), [dark, mid, hi] = o.bark, bend = (r() - .5) * 7;
  const at = y => TX + Math.sin(y / o.h * 2.4) * bend + (o.twist ? Math.sin(y * .09 + seed) * 1.6 : 0), wide = y => mix(o.w, o.w * .34, clamp((y - 10) / top)) + (y < 10 ? (10 - y) ** 2 * .055 : 0);
  for (let y = 0; y < top; y++) { const x = at(y), w = wide(y); for (let i = Math.ceil(-w); i <= w; i++) trunk.px(x + i, TY - y, i < -w * .35 ? hi : i > w * .4 ? dark : mid); }
  // větve do koruny
  for (const [cx, cy, cr] of o.crown.slice(1)) { const y0 = Math.max(26, cy - 26); trunk.limb(at(y0), TY - y0, TX + cx * .8, TY - cy + cr * .3, Math.max(1.4, o.w * .36), .8, dark); }
  // kůra
  if (kind === 'briza') for (let i = 0; i < 15; i++) { const y = 6 + r() * top, x = at(y) - 3 + r() * 5; trunk.over(x, TY - y, P2); trunk.over(x + 1, TY - y, P2); if (r() > .5) trunk.over(x + 2, TY - y, P2); trunk.over(x + 1, TY - y - 1, B2); }
  else for (let i = 0; i < 46; i++) { const y = 3 + r() * top * .8, x = at(y) + (r() - .5) * wide(y) * 1.7, n = 2 + r() * 5; for (let j = 0; j < n; j++) trunk.over(x + (j > 2 ? .6 : 0), TY - y - j, i % 4 ? dark : hi); }
  if (kind === 'dub') { const y = 40; trunk.disc(at(y), TY - y, 3, dark); trunk.disc(at(y), TY - y, 1.6, P1); }
  for (let i = -9; i < 9; i++) if (r() > .45) trunk.over(at(4) + i, TY - 1 - r() * 4, V3);
  trunk.outline(P1);
  // koruna: shluky listů, světlo zleva shora, každý shluk má vlastní stín pod sebou
  const [d, m, l, h] = o.leaf, blobs = o.bare ? [] : [...o.crown].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [cx, cy, cr] of blobs) for (let pass = 0; pass < 2; pass++) for (let j = -cr - 3; j <= cr + 3; j++) for (let i = -cr - 3; i <= cr + 3; i++) {
    const a = Math.atan2(j, i), rough = Math.sin(a * 7 + cx) * 1.6 + Math.sin(a * 13 + cy) * 1.1 + (o.needles ? Math.sin(i * 1.9) * 1.8 : 0), q = Math.hypot(i, j * (o.needles ? 1.25 : 1.1)) - rough;
    if (!pass) { if (q < cr + 1.5 && j > -cr * .2) crown.px(TX + cx + i, TY - cy + j + 2, d); continue; } if (q > cr) continue;
    const tuft = Math.sin((i + cx) * .9 + Math.sin(j * .7) * 1.4) + Math.sin((j + cy) * 1.1 + i * .3), lit = (-i * .55 - j) / cr + tuft * .2; crown.px(TX + cx + i, TY - cy + j, lit > .92 ? h : lit > .32 ? l : lit > -.42 ? m : d);
  }
  if (o.bare) { for (let j = 8; j < 74; j++) { const x = at(j) + Math.sin(j * .35) * 2 + 1; trunk.over(x, TY - j, F1); if (j % 5 < 2) trunk.over(x + 1, TY - j, F2); } for (const [cx, cy] of o.crown.slice(1)) for (let k = 0; k < 3; k++) trunk.limb(TX + cx * .8, TY - cy + 4, TX + cx * (1 + k * .16) + (k - 1) * 5, TY - cy - 7 - k * 3, 1.4, .6, dark); }      // blesk v něm ještě doutná
  if (o.hang) for (let i = 0; i < 60; i++) { const x = r() * TW, y = r() * TH | 0; if (crown.get(x | 0, y) && !crown.get(x | 0, y + 2)) for (let j = 0; j < 2 + r() * o.hang; j++) crown.px(x, y + j, j % 2 ? m : d); }
  for (const [cx, cy, cr] of o.crown.slice(1, 5)) { const x = TX + cx * .6 | 0, y = TY - cy + cr * .7 | 0; for (const [i, j] of [[0, 0], [1, 0], [2, 0], [1, 1], [-1, 1]]) if (crown.get(x + i, y + j) === d) crown.px(x + i, y + j, 0); }        // průhledy na oblohu
  const out = { trunk, crown, w: o.w, wood: { briza: [W5, S4], jasan: [W4, W5], dub: [W3, W4], tis: [S2, S3], borovice: [W4, W5], javor: [W5, S4], ohorely: [W1, F2], zeleznik: [P4, B2] }[kind], at, wide }; cache.set(key, out); return out;
}
/**
 * put(x, y, barva, vrstva) v souřadnicích světa. o: { sway -1..1 (jak se kloní), cuts [vlevo 0..1, vpravo 0..1], fall 0..1, dir, stump, shake, leaf }
 */
export function drawTree(put, kind, seed, x, y, { sway = 0, cuts = [0, 0], fall = 0, dir = 1, stump = false, shake = 0, floor = () => y } = {}) {
  const T = grow(kind, seed), { trunk, crown, wood } = T, cutY = TY - CUT, cx = T.at(CUT), half = T.wide(CUT) + 1;
  // zásek: klín z boku, uvnitř světlé dřevo
  const bitten = (i, j) => { for (const s of [0, 1]) { const deep = cuts[s] * half * 2.1; if (deep < .4) continue; const from = s ? cx + half - i : i - (cx - half), open = 5.5 * Math.min(1, .45 + cuts[s]), dy = Math.abs(j - cutY); if (from <= deep && dy <= open * (1 - from / (deep + 1.2)) + .4) return dy > open * (1 - from / (deep + 1.2)) - .9 || from > deep - 1 ? 2 : 1; } return 0; };
  for (let j = stump ? cutY : 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const c = trunk.d[j * TW + i]; if (!c || fall && j < cutY) continue; const k = stump || fall ? 0 : bitten(i, j); if (k === 1) continue;
    const lean = j < cutY ? sway * ((cutY - j) / 100) ** 1.7 * 3.4 : 0; put(x + i - TX + lean + (shake && j < cutY ? shake : 0), y + j - TY, k === 2 ? wood[(i + j) & 1] : c, 1);
  }
  if (stump || fall) { for (let i = Math.ceil(cx - half) + 1; i < cx + half - 1; i++) { put(x + i - TX, y - CUT, wood[1], 1); put(x + i - TX, y - CUT + 1, (i & 3) === 1 ? wood[0] : wood[1], 1); put(x + i - TX, y - CUT - ((i * 7) % 5 < 2 ? 1 : 0), wood[1], 1); } if (stump && !fall) return; }
  if (!fall) { for (let j = 0; j < TH; j++) { const a = sway * (Math.max(0, cutY - j) / 100) ** 1.7 * 3.4 + shake * 1.4; for (let i = 0; i < TW; i++) { const c = crown.d[j * TW + i]; if (c) put(x + i - TX + a + Math.sin(j * .3 + sway * 2) * .5, y + j - TY, c, 1); } } return; }
  // pád: celý vršek se otočí kolem pařezu, bez rozmazání
  const a = fall * Math.PI / 2 * dir, s = Math.sin(a), c0 = Math.cos(a), R = 150, py = y - CUT;
  for (let j = -R; j < 24; j++) for (let i = dir > 0 ? -44 : -R; i <= (dir > 0 ? R : 44); i++) {
    const u = Math.round(i * c0 + j * s + cx), v = Math.round(-i * s + j * c0 + cutY); if (u < 0 || v < 0 || u >= TW || v >= cutY + 1) continue; const c = crown.d[v * TW + u] || trunk.d[v * TW + u]; if (c && py + j < floor(x + cx - TX + i) + 4) put(x + cx - TX + i, py + j, c, 1);
  }
}
export const leafOf = kind => TREES[kind].leaf;

// ---- žíly ----
export const ORES = { med: [S2, S3, W5], zelezo: [S1, B2, B3], stribro: [B2, B4, B5], modra: [A1, A2, A3], nocni: [P1, P2, A2], hvezdna: [W4, F3, F4],
  cin: [B1, B3, B4], olovo: [P2, P4, B2], sirna: [W4, W5, F4], magnet: [P1, B1, B3], krevel: [P2, F1, S2], sopecna: [F1, F2, F4], draci: [W1, F1, F3], mechova: [V2, V4, V5], rtutova: [B1, B3, B5], manova: [A1, V4, A4], opal: [D1, A4, B5], slunecni: [F2, F3, B5],
  solna: [B2, D2, B5], ledova: [A2, A3, B5], blesk: [A1, A3, F4], mesicni: [P4, A3, B5], srdce: [S1, D1, B5], zebro: [B2, B4, B5], rubin: [S1, F1, S3], topaz: [W3, F3, B5], smaragd: [V1, V4, V6], safir: [P3, A1, A4], ametyst: [P3, P5, D2] };
const GEMS = new Set(['rubin', 'topaz', 'smaragd', 'safir', 'ametyst', 'ledova', 'solna', 'opal']);
/** Skála kolem rudy podle dolu: [tělo, plocha, plocha, světlá hrana, tmavá hrana]. */
const HOST = { hlubina: [P3, P4, B1, B2, P2], koreni: [V2, V3, W2, V5, P2], sluj: [A1, A1, A2, A4, P3] };
export const LEVELS = [13, 27, 41];                        // výšky, kam se kope: dole, uprostřed, nahoře
const veins = new Map();
function rock(kind, seed, host = 'hlubina') {
  const [hb, h1, h2, hl, hd] = HOST[host], key = `${kind}${seed % 3}${host}`; if (veins.has(key)) return veins.get(key);
  const p = new Pix(76, 72), r = rng(seed % 3 * 53 + 7), X = 38, Y = 68, [d, m, h] = ORES[kind];
  const edge = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); edge.push([X + Math.cos(a) * (29 + r() * 5), Y - Math.sin(a) ** .7 * (50 + r() * 10)]); } p.poly([...edge, [X + 32, Y], [X - 32, Y]], hb);
  // plochy skály: lomené, světlo zleva shora
  for (let n = 0; n < 9; n++) { const x = X - 24 + r() * 46, y = Y - 8 - r() * 44, a = 7 + r() * 9; const pts = [[x - a, y + 2], [x - a * .3, y - a * .8], [x + a * .8, y - a * .5], [x + a, y + a * .5], [x - a * .1, y + a]]; const f = new Pix(76, 72); f.poly(pts, n % 3 ? h1 : h2); for (let i = 0; i < f.d.length; i++) if (f.d[i] && p.d[i]) p.d[i] = f.d[i]; for (const [q, w, c] of [[0, 1, hl], [1, 2, hl], [2, 3, hd], [3, 4, hd]]) { const [x0, y0] = pts[q], [x1, y1] = pts[w]; for (let i = 0; i <= 14; i++) p.over(mix(x0, x1, i / 14) | 0, mix(y0, y1, i / 14) | 0, c); } }
  // pruhy rudy, v každé výšce jeden hustší shluk
  if (GEMS.has(kind)) LEVELS.forEach((l, n) => { for (let i = 0; i < 5; i++) { // drahokamy a led trčí ven v trsech, každý krystal má světlou a tmavou stranu
    const a = -1.57 + (i - 2) * .42 + (r() - .5) * .3, len = 8 + r() * 8 - Math.abs(i - 2) * 1.6, x0 = X - 10 + n * 5 + i * 4, y0 = Y - l + 5, dx = Math.cos(a), dy = Math.sin(a), q = 2.6; p.poly([[x0 - q, y0], [x0 - q + dx * len * .7, y0 + dy * len * .7], [x0 + dx * len, y0 + dy * len], [x0 + q + dx * len * .7, y0 + dy * len * .7], [x0 + q, y0]], m); p.line(x0 - q + 1, y0, x0 - q + 1 + dx * len * .7, y0 + dy * len * .7, h); p.line(x0 + q - 1, y0, x0 + q - 1 + dx * len * .7, y0 + dy * len * .7, d); p.px(x0 + dx * (len - 1), y0 + dy * (len - 1), h); } });
  else if (kind === 'zebro') { for (let k = 0; k < 3; k++) for (let i = 0; i < 44; i++) { const a = i / 44 * 2.5 + .3, x = X + Math.cos(a) * (25 - k * 2), y = Y - 10 - k * 14 - Math.sin(a) * 12; p.disc(x, y, 3, d); p.disc(x - .5, y - .8, 2, m); p.px(x - 1, y - 2, h); } }
  else if (kind === 'srdce') { for (let j = -20; j < 24; j++) for (let i = -20; i <= 20; i++) { const u = i / 18, v = -j / 18 + .25, q = (u * u + v * v - 1) ** 3 - u * u * v ** 3; if (q < 0) { const s = Math.sin(i * .5 + j * .3) + Math.sin(j * .6 - i * .2); p.px(X + i, Y - 27 + j, i + j < -14 ? h : q > -.06 ? d : s > 1.1 ? h : s < -1 ? d : m); } } for (const [a, b] of [[-14, -40], [13, -41], [-20, -14], [19, -12]]) p.limb(X + a * .7, Y - 27 + (b + 27) * .6, X + a * 1.3, Y + b, 3, 1, d); }
  else LEVELS.forEach((l, n) => { let x = X - 15 + n * 5, y = Y - l + 3; for (let i = 0; i < 24; i++) { const w = 1.4 + Math.sin(i / 24 * Math.PI) * 2.6; for (let j = -w; j <= w; j++) p.over(x | 0, (y + j) | 0, j < -w * .3 ? h : j < w * .4 ? m : d); x += 1.15; y += Math.sin(i * .8 + n * 2) * .8 - .12; } });
  for (let i = 0; i < 12; i++) { const x = X - 26 + r() * 52, y = Y - 5 - r() * 48; p.over(x | 0, y | 0, h); p.over((x | 0) + 1, y | 0, m); p.over(x | 0, (y | 0) + 1, d); }
  // hrana proti stěně a kameny u paty: žíla stojí na zemi i tam, kde je její skála stejně tmavá jako štola za ní
  const body = p.d.slice(), solid = (x, y) => x >= 0 && x < 76 && y >= 0 && body[y * 76 + x]; for (let y = 1; y < Y; y++) for (let x = 0; x < 76; x++) if (solid(x, y)) { if (!solid(x, y - 1) || !solid(x - 1, y)) p.px(x, y, hl); else if (!solid(x + 1, y)) p.px(x, y, h2); }
  for (const [o, a, b] of [[-31, 5, 5], [-23, 6, 4], [-11, 4, 3], [16, 5, 3], [25, 6, 6], [32, 4, 3]]) { const x = X + o + r() * 3 - 1.5; for (let j = -b; j <= 0; j++) { const q = a * Math.sqrt(1 - (j / (b + .6)) ** 2); for (let k = -q; k <= q; k++) p.px((x + k) | 0, (Y + j) | 0, j < -b + 1 || k < -q + 1 ? hl : k > q * .5 ? hd : h1); } }
  p.outline(P1); veins.set(key, p); return p;
}
/** o: { spot 0..2 kde se leskne, glow 0..1, aim 0..2 nebo null, cracks [n, n, n], empty, shake, t } */
export function drawVein(put, kind, seed, x, y, { spot = null, glow = 0, cracks = [0, 0, 0], empty = false, shake = 0, t = 0, host = 'hlubina', floor = () => y } = {}) {
  const p = rock(kind, seed, host), X = x - 38 + shake, Y = y - 68, ore = new Set(ORES[kind]);
  // ve svahu se skála ke kraji natáhne nebo zkrátí, aby každý sloupec končil v zemi
  for (let i = 0; i < 76; i++) {
    const tall = 69 + clamp(Math.round(floor(x - 38 + i) - y), -20, 20), at = j => Math.min(70, Math.round(j * 69 / tall)), cut = 50 + Math.sin(i * .5) * 3 + Math.sin(i * .17) * 4;
    for (let j = 0; j <= tall + 1; j++) { const q = at(j), c = p.d[q * 76 + i]; if (!c) continue; if (!empty) put(X + i, Y + j, c, 1); else if (q > cut) put(X + i, Y + j, c === P1 ? P1 : ore.has(c) ? P2 : q < cut + 1.5 ? P1 : c, 1); }
  }
  if (empty) return;
  cracks.forEach((n, l) => { for (let k = 0; k < Math.min(3, n); k++) { let a = X + 38 - 6 + k * 7, b = y - LEVELS[l]; for (let i = 0; i < 9 + n * 2; i++) { put(a, b, P1, 1); a += k % 2 ? 1 : -1; b += Math.round(Math.sin(i * 1.7 + k * 2)); } } });
  if (spot === null || glow <= 0) { const k = Math.floor(t * .7 + seed) % 5; if (k < 3 && (t * .7 + seed) % 1 < .22) star(put, X + 30 + k * 6, y - LEVELS[k], 2, ORES[kind][2]); return; }
  const cy = y - LEVELS[spot], cx = X + 38 + Math.round(mix(-9, 9, 1 - glow)), size = glow > .45 ? 5 : glow > .15 ? 3 : 1;        // lesk žílou běží a slábne
  for (let i = -13; i <= 13; i++) if ((i * 3 + (t * 20 | 0)) % 4 < 2 + glow * 2) put(X + 38 + i, cy + Math.round(Math.sin(i * .5) * 1.4), i * 1.4 < cx - X - 38 ? ORES[kind][2] : F4, 3);
  star(put, cx, cy, size, B5);
}
export function star(put, x, y, n, c) { put(x, y, B5, 3); for (let i = 1; i <= n; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) put(x + a, y + b, i > n * .6 ? c : B5, 3); if (n > 3) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(x + a, y + b, c, 3); }

// ---- křoví a vysoká tráva: v přikrčení v nich hrdinu nikdo nevidí ----
export function drawBush(put, seed, x, y, w, t, wind, parted = null) {
  const r = rng(seed * 31 + 5);
  for (let i = -w / 2; i < w / 2; i += 1.6) {
    const edge = Math.sin((i / w + .5) * Math.PI), h = (13 + r() * 15) * (.45 + edge * .55), push = parted === null ? 0 : Math.max(0, 1 - Math.abs(x + i - parted) / 13) * Math.sign(x + i - parted || 1) * 6, lean = (r() - .5) * 5 + wind * 6 + Math.sin(t * 3 + i * .3) * wind * 2.5 + push, c = r();
    for (let j = 0; j < h; j++) { const k = j / h; put(x + i + lean * k * k, y + 2 - j, k > .8 ? c > .55 ? W5 : V5 : k > .4 ? c > .4 ? V4 : V3 : c > .5 ? V3 : V2, 1); }
    if (c > .82) for (let j = 0; j < 4; j++) put(x + i + lean, y + 2 - h - j, j & 1 ? W5 : W4, 1);
  }
}

// ---- nářadí v ruce: (x, y) zápěstí, úhel v radiánech od svislice dopředu ----
function stick(e, x, y, a, dir, len, back = 5) { const dx = Math.sin(a) * dir, dy = -Math.cos(a), X = e.wx(x), x0 = X - dx * back, y0 = y - dy * back, x1 = X + dx * len, y1 = y + dy * len; for (const [o, p] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) e.seg(x0 + o, y0 + p, x1 + o, y1 + p, P1, 4); e.seg(x0, y0, x1, y1, W4, 4); e.seg(x0, y0 + .5, x + 0 === x ? X : X, y, W3, 4); return { x: x1, y: y1, dx, dy, nx: Math.cos(a) * dir, ny: Math.sin(a) }; }
function head(e, h, pts, colors) { const p = new Pix(28, 28), at = ([u, v]) => [14 + h.nx * u + h.dx * v, 14 + h.ny * u + h.dy * v]; for (const [list, c] of pts) p.poly(list.map(at), c); p.outline(P1); for (const [u, v, c] of colors) { const [a, b] = at([u, v]); p.px(a, b, c); } p.blit(e.fb, Math.round(h.x) - 14, Math.round(h.y) - 14, false, 4, e.depth); }
export function drawAxe(e, x, y, a, dir) { head(e, stick(e, x, y, a, dir, 15), [[[[-2.5, -2.5], [2, -2.5], [7.5, -5], [8.5, 0], [7.5, 5], [2, 2.5], [-2.5, 2.5]], B1], [[[5.6, -4.6], [7.8, -5], [8.8, 0], [7.8, 5], [5.6, 4.6]], B4]], [[-1, -1, B3], [1, -1, B3]]); }
export function drawPick(e, x, y, a, dir) { head(e, stick(e, x, y, a, dir, 15), [[[[-10, -4], [-4, .5], [0, 2.4], [5, .6], [11, -4], [5, -2.2], [0, -1.6], [-4, -2.4]], B1]], [[10, -3.4, B5], [8, -2.4, B4], [6, -1.4, B3], [3, -.4, B3], [-9, -3.4, B3]]); }
/** Luk: natažení 0..1, úhel míření (záporný = nahoru). (x, y) = ruka, která luk drží. */
export function drawBow(e, x, y, angle, dir, power, arrow = true) {
  const X = e.wx(x), c = Math.cos(angle), s = Math.sin(angle), at = (u, v) => [X + (c * u - s * v) * dir, y + s * u + c * v], bend = 3 + power * 4, n = 14, pts = [];
  for (let i = -n; i <= n; i++) { const k = i / n; pts.push(at(2 - k * k * bend, k * (15 - power * 1.6))); }
  for (const [a, b] of pts) for (const [o, p] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) e.put(a + o, b + p, P1, 4); pts.forEach(([a, b], i) => e.put(a, b, i > 10 && i < 18 ? W2 : i < 3 || i > 25 ? B4 : W4, 4));
  const pull = at(-bend - power * 9, 0), a0 = pts[0], a1 = pts.at(-1); e.seg(...a0, ...pull, B4, 4); e.seg(...pull, ...a1, B4, 4);
  if (arrow) { const tip = at(9 - power * 4, 0); e.seg(...pull, ...tip, W5, 4); e.put(...tip, B5, 4); const f = at(-bend - power * 9 + 2, -1); e.put(...f, B5, 4); }
  return { hand: [pull[0], pull[1]] };
}
export function drawArrow(put, x, y, angle, wobble = 0) {
  const c = Math.cos(angle + wobble), s = Math.sin(angle + wobble); for (let i = 0; i < 13; i++) put(x - c * i, y - s * i, i === 0 ? B5 : i > 9 ? B4 : W5, 1); for (const k of [9, 11]) { put(x - c * k + s * 1.4, y - s * k - c * 1.4, B5, 1); put(x - c * k - s * 1.4, y - s * k + c * 1.4, B3, 1); }
}
// ---- pózy hrdiny při práci: tvar jako POSES v rig.js ----
const from = o => ({ ...POSES.idle(0), hem: 0, out: 1, ...o });
const lerpPose = (a, b, k) => { const r = {}; for (const i in a) r[i] = Array.isArray(a[i]) ? a[i].map((v, j) => mix(v, b[i][j], k)) : mix(a[i], b[i], k); return r; };
/** Plížení: v kolenou, dlouhý měkký krok. */
export function sneakPose(stride, moving, t) { const p = stride / 30, s = Math.sin(t * 2); return from({ hy: -6 + (moving ? Math.abs(Math.cos(p * Math.PI * 2)) * .8 : s * .3), hx: -1, lean: 7, f: moving ? foot(p, 7, 3, .62) : [7, 0], b: moving ? foot(p + .5, 7, 3, .62) : [-5, 0], hf: [9, 3 + (moving ? Math.sin(p * 6.28) * 1.5 : 0)], hb: [5, 6], hd: [3, 2], wide: 2, out: 0 }); }
export function bowPose(angle, power, stride, moving) {
  const c = Math.cos(angle), s = Math.sin(angle), p = stride / 30, back = 11 - (5 + power * 13);
  return from({ hy: -10, lean: -1 - power, f: moving ? foot(p, 5, 2, .62) : [7, 0], b: moving ? foot(p + .5, 5, 2, .62) : [-6, 0], hf: [c * 12, s * 12 + 1], hb: [c * back, s * back + 1], hd: [s < -.4 ? 0 : 1, s < -.4 ? -1 : 0] });
}
/** Klíčové polohy: [ruka x, ruka y vůči rameni, úhel nástroje, předklon, výška boků] */
const KEYS = {
  sekera: { klid: [6, 5, .5, 2, -10], shora: [[-3, -10, -.9, -3, -10], [11, 3, 1.75, 6, -8]], zdola: [[-5, 9, 3.9, 1, -6], [11, 5, 1.35, 4, -9]] },
  krumpac: { klid: [6, 4, .4, 2, -10], 0: [[-2, -10, -.8, -2, -10], [10, 8, 1.9, 9, -6]], 1: [[-3, -9, -.9, -3, -10], [11, 1, 1.45, 5, -9]], 2: [[-3, -3, -1.1, -4, -9], [10, -9, .95, 2, -12]] },
};
/** Póza a úhel nástroje. t = 0..1 švihem (náraz v .3), null = stojí připravený. */
export function toolPose(tool, how, t, breath = 0) {
  const K = KEYS[tool], make = ([x, y, a, lean, hy]) => ({ q: from({ hy, lean, f: [8, 0], b: [-7, 0], hf: [x, y], hb: [x - 3, y + 3], hd: [1, 1], hem: -lean * .4 }), a });
  const rest = make(K.klid); rest.q.hy += Math.sin(breath * 2.4) * .4; if (t === null) return rest;
  const [up, down] = K[how].map(make), go = (a, b, k) => ({ q: lerpPose(a.q, b.q, k), a: mix(a.a, b.a, k) });
  return t < .18 ? go(rest, up, t / .18) : t < .3 ? go(up, down, ((t - .18) / .12) ** 2) : t < .55 ? down : go(down, rest, (t - .55) / .45);
}
export const tugPose = (dir, t) => from({ hy: -7, lean: -4 + dir * 3 + Math.sin(t * 30) * .4, hx: dir * 2, f: [9, 0], b: [-7, 0], hf: [11, 5], hb: [9, 7], hd: [0, 2] });
export const kneelPose = t => from({ hy: -5, lean: 7, f: [7, 0], b: [-6, 0], hf: [10 + Math.sin(t * 9) * 1.5, 9], hb: [8 - Math.sin(t * 9) * 1.5, 10], hd: [3, 4] });

// ---- výkup ----
/** Rám s nataženou kůží, stůl z prken, houpající se bažanti. x = levý okraj stolu. */
export function drawHuntCamp(put, x, y, t, wind, floor = () => y) {
  const line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) put(x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c, 1); };
  for (const [px, h] of [[100, 46], [140, 46]]) { const g = floor(x + px) + 1; line(x + px - 1, g, x + px - 1, y - h, P1, 5); line(x + px, g, x + px, y - h, W3, 3); line(x + px, g, x + px, y - h, W4); }
  line(x + 95, y - 42, x + 147, y - 43, P1, 1); line(x + 95, y - 41, x + 147, y - 42, W4); line(x + 95, y - 40, x + 147, y - 41, W3); line(x + 95, y - 39, x + 147, y - 40, P1);
  for (let j = 0; j < 30; j++) { const w = 13 - Math.sin(j / 30 * Math.PI) * 3 + (j < 4 || j > 26 ? 2 : 0), b = Math.sin(t * 1.6 + j * .12) * wind * 1.6; for (let i = -w; i <= w; i++) put(x + 121 + i + b, y - 37 + j, Math.abs(i) > w - 1.2 ? P1 : Math.abs(i) < 2 ? W3 : (i * 5 + j * 3) % 11 === 0 ? W5 : i < -w * .4 ? W5 : W4, 1); }
  for (const [i, j] of [[-15, -38], [15, -38], [-15, -8], [15, -8]]) line(x + 121 + i * .8, y + j + 2, x + 121 + i * 1.35, y + j, B3);
}
export function drawTable(put, x, y, w = 84, floor = () => y) {   // každá noha sahá až na svou zem
  for (const px of [6, w - 10]) for (let j = 0, n = Math.max(4, Math.round(floor(x + px + 2) - y) + 14); j < n; j++) for (let i = -1; i < 5; i++) put(x + px + i, y - 13 + j, i < 0 || i > 3 ? P1 : i < 2 ? W4 : W3, 1);
  for (let i = 0; i < w; i++) { for (let j = 0; j < 6; j++) put(x + i, y - 18 + j, j === 0 || j === 5 || i === 0 || i === w - 1 ? P1 : j === 1 ? W5 : (i % 29 === 0) ? W2 : (i * 3 + j * 7) % 17 < 2 ? W3 : W4, 1); }
}
/** Ulomený stonek na stopě zraněné zvěře. */
export function drawTrail(put, x, y, n) { put(x, y - 1, P2, 1); put(x + 1, y - 2, V5, 1); put(x + 2, y - 2, V5, 1); put(x + 3, y - 1, W5, 1); if (n % 2) { put(x - 3, y - 1, W5, 1); put(x - 4, y - 2, V5, 1); } }
