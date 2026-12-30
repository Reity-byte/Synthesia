// Podzemní doly: skála po dlaždicích, tři doly a každý má dvě tváře. Do 5. patra ještě lidé, od 6. už jen hora sama.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { facet, plank } from './rocks.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, A4, S1, S2, S3, D1, F1, F2, F3, F4 } = C;

/** wall = dálka, skin = skála u chodby, core = skála uvnitř [spára, stín, tělo, světlo, hrana], rim = hrana pod nohama, roof = hrana stropu */
const LOOK = {
  hlubina: [{ wall: [P2, P3, P3, P4, P4], skin: [P3, P4, B1, B1, B2], core: [P1, P2, P2, P3, P3], rim: B1, top: B2, roof: [B4, B2, B1], drip: [P4, B1, B2] },
    { wall: [P1, W1, P3, W2, S1], skin: [P1, W1, P4, W2, S2], core: [P1, P1, P2, P2, W1], rim: W2, top: S1, roof: [S2, W2, W1], drip: [P2, W1, W2], hot: true }],
  koreni: [{ wall: [P2, V1, V1, V2, V2], skin: [P2, W1, W2, V2, V3], core: [P1, P2, W1, P2, P3], rim: V3, top: V4, roof: [V4, V2, W1], drip: [W1, W2, W3], roots: true },
    { wall: [P1, P2, W1, W1, W2], skin: [P2, W1, W2, W2, W3], core: [P1, P2, P2, W1, W1], rim: W3, top: W4, roof: [W4, W2, W1], drip: [W3, W4, F3], roots: true, amber: true }],
  sluj: [{ wall: [P3, A1, A1, A1, A2], skin: [P3, A1, A2, A2, A3], core: [P1, P2, P3, A1, A1], rim: A3, top: A4, roof: [A4, A2, A1], drip: [A2, A3, A4], ice: true },
    { wall: [P1, P3, A1, P4, P5], skin: [P2, P3, P4, A1, D1], core: [P1, P1, P2, P2, P3], rim: P4, top: P5, roof: [P5, P4, P3], drip: [P3, P5, D1], ice: true, dark: true }],
};
export const lookOf = place => LOOK[place.dul][place.patro > 5 ? 1 : 0];

export function depths(place) {
  const w = place.width, h = place.height, look = lookOf(place), cw = w >> 4, main = new Pix(w, h), wall = new Pix(1100, h), r = rng(place.patro * 31 + place.dul.length * 7), solid = new Uint8Array(cw * (h >> 4)), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h || solid[(y >> 4) * cw + (x >> 4)];
  for (const [a, b, c, d] of place.rock) for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) solid[y * cw + x] = 1;
  const seed = 3 + place.patro % 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < wall.w; x++) wall.px(x, y, facet(x * .8, y * .8, seed + 5, look.wall)); back(wall, look, r, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) {
    let d = 14; for (let q = 1; q < 14; q++) if (!at(x - q, y) || !at(x + q, y) || !at(x, y - q) || !at(x, y + q)) { d = q; break; }
    const up = !at(x, y - d) && d < 5, rough = d + Math.sin(x * .3 + y * .2) * 1.4; main.px(x, y, up ? d === 1 ? look.top : d < 3 ? look.rim : look.skin[1] : d === 1 ? look.rim : rough < 12.4 ? facet(x, y, seed, look.skin) : facet(x, y, seed, look.core));
  }
  const levels = place.height / 272, floors = Array.from({ length: levels }, (_, k) => 224 + k * 272), top = (x, y) => { let t = y - 20; while (t > 0 && !at(x, t)) t--; return t + 1; }, spots = place.spots.map(s => [s.x, s.y]), clear = (x, y, m = 44) => !spots.some(([a, b]) => Math.abs(b - y) < 40 && Math.abs(a - x) < m) && !place.exits.some(e => e.y === y && Math.abs(e.x - x) < 46) && !(place.kos && place.kos.y === y && Math.abs(place.kos.x - x) < 40), flat = (x, y, m) => [-m, 0, m].every(o => at(x + o, y + 2) && !at(x + o, y - 3));
  // strop: krápníky, kořeny, rampouchy
  for (const y0 of floors) for (let x = 40; x < w - 40; x += 6 + r() * 12) { const t = top(x, y0); if (t < 20 || y0 - t < 60) continue; const l = look.roots ? 6 + r() ** 2 * 60 : look.ice ? 5 + r() ** 2 * 34 : 3 + r() * 13;
    if (look.roots) { let X = x; for (let j = 0; j < l; j++) { X += Math.sin(j * .16 + x) * .5; main.rect(X, t + j, j < l * .5 ? 2 : 1, 1, look.drip[j < l * .3 ? 0 : (j & 3) ? 1 : 2]); } } else for (let j = 0; j < l; j++) { const q = (1 - j / l) * (look.ice ? 2.8 : 2.4); main.rect(x - q, t + j, q * 2 + 1, 1, j < 2 ? look.drip[0] : look.drip[1]); if (q > .8) main.px(x - q, t + j, look.drip[2]); } }
  // podlaha
  const props = []; for (const y of floors) for (let x = 60; x < w - 60; x += 26 + r() * 34) if (flat(x, y, 14) && clear(x, y)) props.push([x, y]);
  if (!look.hot && place.dul === 'hlubina') {
    for (const y of floors) for (let x = 40; x < w - 40; x += 11) if (at(x, y + 2) && !at(x, y - 2) && r() > .2) { main.rect(x, y, 7, 2, W2); main.rect(x, y, 7, 1, W3); if (r() > .15) main.rect(x, y - 1, 11, 1, B2); }
    props.forEach(([x, y], i) => { const t = top(x, y); if (i % 3 === 0 && y - t < 190) beam(main, x, t, y, 34, top); else if (i % 7 === 4) cart(main, x, y); });
  } else props.forEach(([x, y], i) => {
    if (look.roots) { if (i % 3 === 0) toadstools(main, x, y, r, look.amber); else if (i % 3 === 1) root(main, x, y, top(x, y), r, look.drip); else if (look.amber) amber(main, x, y, r); }
    else if (look.ice) shards(main, x, y, r, look.dark ? [P2, P4, P5, D1] : [A1, A2, A3, B5], i % 4 === 0 ? 30 : 15);
    else if (i % 2) shards(main, x, y, r, [P1, W1, W2, S1], 17);
  });
  for (const l of place.ledges) { if (look.ice || look.hot) { for (let x = l.x0; x < l.x1; x++) { const d = 7 + Math.sin(x * .5) * 2; for (let j = 0; j < d; j++) main.px(x, l.y + j, j < 1 ? look.roof[0] : j < 3 ? look.skin[4] : look.skin[j > d - 2 ? 0 : 2]); } } else { plank(main, l, 4); main.line(l.x0 + 3, l.y + 4, l.x0 + 3, l.y + 13, W1, 2); main.line(l.x1 - 4, l.y + 4, l.x1 - 4, l.y + 13, W1, 2); } }
  // žár: praskliny a kaluže v podlaze, svítí je game/scenes/biomes.js
  const glow = []; if (look.hot) for (const y of floors) for (let x = 90; x < w - 90; x += 120 + r() * 90) if (flat(x, y, 22)) { const q = 13 + r() * 12; glow.push({ x, y: y + 5, w: q }); }
  if (look.amber) props.forEach(([x, y], i) => { if (i % 3 === 2) glow.push({ x, y: y - 12, w: 0 }); });
  if (place.hall) throne(main, place, look);
  for (const e of place.exits) e.id === 'dolu' ? shaft(main, e, look) : ladder(main, e, top(e.x, e.y), look);
  const lamps = []; for (const y of floors) for (let x = 130 + r() * 60; x < w - 60; x += 215 + r() * 60) if (!at(x, y - 60)) { const t = top(x, y), Y = Math.max(t + 12, y - 118); lamps.push([Math.round(x), Math.round(Y)]); lamp(main, x, Y, t, look); }
  return { main, void: P1, lamps, glow, look, layers: [{ pix: wall, k: .5, ky: .7, x: 0, depth: 'NEAR' }], dust: [look.skin[3], look.skin[1]] };
}
function back(p, look, r, h) {
  for (let x = 50; x < p.w; x += 130 + r() * 70) {
    if (look.roots) { for (let k = 0; k < 3; k++) { let X = x + k * 9; for (let y = 0; y < h; y++) { X += Math.sin(y * .021 + x + k) * .7; p.rect(X, y, 5 - k, 1, look.drip[0]); p.px(X, y, look.wall[4]); } } }
    else if (look.ice) for (let k = 0; k < 4; k++) { const X = x + k * 16, y0 = r() * h, l = 60 + r() * 90; p.poly([[X, y0], [X + 9, y0 + 14], [X + 5, y0 + l], [X - 6, y0 + 20]], look.wall[4]); p.line(X, y0, X + 5, y0 + l, look.skin[3]); }
    else if (look.hot) { let X = x; for (let y = 0; y < h; y++) { X += Math.sin(y * .05 + x) * .9; p.px(X, y, y % 7 < 5 ? F1 : S1); } }
    else { p.rect(x, 0, 8, h, W1); p.rect(x, 0, 2, h, W2); p.rect(x - 30, 130 + (x * 7) % 60, 70, 5, W1); }
  }
}
const beam = (p, x, t, g, half, top) => { t = Math.max(top(x - half, g), top(x + half, g), t); for (const s of [-1, 1]) { p.rect(x + s * half - 3, t, 7, g - t, W2); p.rect(x + s * half - 3, t, 2, g - t, W4); p.rect(x + s * half + 3, t, 1, g - t, P1); p.line(x + s * (half - 3), t + 18, x + s * (half - 15), t + 5, W3, 3); } p.rect(x - half - 9, t, half * 2 + 18, 7, W3); p.rect(x - half - 9, t, half * 2 + 18, 1, W5); p.rect(x - half - 9, t + 6, half * 2 + 18, 1, P1); };
const cart = (p, v, g) => { p.poly([[v - 15, g - 19], [v + 16, g - 19], [v + 12, g - 5], [v - 11, g - 5]], W2); p.line(v - 16, g - 19, v + 16, g - 19, B3, 2); p.line(v - 5, g - 17, v - 3, g - 6, W4); for (const o of [-8, 8]) { p.disc(v + o, g - 3, 3.4, P1); p.disc(v + o, g - 3, 1.6, B2); } };
const shards = (p, x, g, r, [d, m, h, e], size) => { for (let k = -2; k <= 2; k++) { const l = size * (1 - Math.abs(k) * .25) * (.7 + r() * .5), a = k * .33 + (r() - .5) * .2, q = 3.4 - Math.abs(k) * .5, x0 = x + k * 5, dx = Math.sin(a) * l, dy = -Math.cos(a) * l; p.poly([[x0 - q, g + 2], [x0 - q + dx * .75, g + dy * .75], [x0 + dx, g + dy], [x0 + q + dx * .75, g + dy * .75], [x0 + q, g + 2]], m); p.line(x0 + q - 1, g, x0 + q - 1 + dx * .75, g + dy * .75, d, 2); p.line(x0 - q + 1, g, x0 - q + 1 + dx * .75, g + dy * .75, h); p.px(x0 + dx, g + dy, e); } };
const toadstools = (p, x, g, r, old) => { for (let k = 0; k < 4; k++) { const X = x - 13 + k * 9, h = 5 + r() * 17, c = 3 + h * .28; p.rect(X - 1, g - h, 3, h + 1, B3); p.rect(X - 1, g - h, 1, h + 1, B4); for (let j = 0; j < c; j++) { const q = Math.sqrt(1 - (1 - j / c) ** 2) * c * 1.35; p.rect(X - q, g - h - c + j, q * 2 + 1, 1, j < c * .3 ? old ? W5 : D1 : old ? W4 : S2); } p.rect(X - c, g - h, c * 2 + 1, 1, old ? W2 : S1); p.px(X - 1, g - h - c * .6, B5); p.px(X + 2, g - h - c * .4, B4); } };
const root = (p, x, g, t, r, [d, m, h]) => { const lean = (r() - .5) * 46, w0 = 5 + r() * 4; for (let y = t - 4; y < g + 2; y++) { const k = (y - t) / (g - t), q = w0 * (.55 + Math.abs(k - .5) * 1.1), X = x + lean * (1 - k) + Math.sin(y * .05 + x) * 6; for (let i = -q; i <= q; i++) p.px(X + i, y, i < -q * .5 ? h : i > q * .4 ? d : (y + i * 2 | 0) % 11 === 0 ? d : m); } };
const amber = (p, x, g, r) => { const h = 13 + r() * 9; for (let j = 0; j < h; j++) { const q = Math.sin(Math.min(1, .25 + j / h * .8) * 1.9) * 8; for (let i = -q; i <= q; i++) p.px(x + i, g - h + j, i < -q * .5 && j < h * .6 ? F4 : i > q * .5 ? W4 : F3); } p.rect(x - 1, g - h * .55, 3, 2, P1); p.px(x - 2, g - h * .55 - 1, P1); p.px(x + 2, g - h * .55 - 1, P1); };
function lamp(p, x, y, t, look) {
  if (look.ice || look.roots) { p.line(x, t, x, y - 4, look.drip[0]); p.disc(x, y, 5, look.ice ? look.dark ? P5 : A2 : look.amber ? W4 : S2); p.disc(x - 1, y - 1, 3, look.ice ? look.dark ? D1 : A4 : look.amber ? F3 : D1); p.px(x - 1, y - 2, B5); return; }   // svítící houba, kapka, led
  p.line(x, t, x, y - 7, P4); p.rect(x - 3, y - 7, 7, 2, B2); p.rect(x - 3, y - 5, 1, 8, B1); p.rect(x + 3, y - 5, 1, 8, B1); p.rect(x - 3, y + 3, 7, 2, B2); p.rect(x - 2, y - 5, 5, 8, F3);
}
/** Žebřík vzhůru: mizí ve světlém otvoru ve stropě. */
function ladder(p, { x, y }, t, look) { for (let i = -15; i <= 15; i++) for (let j = 0; j < 12 - i * i * .05; j++) p.px(x + i, t - 1 + j, j < 3 ? look.roof[0] : P1); for (const s of [-1, 1]) { p.rect(x + s * 9 - 1, t, 3, y - t + 1, W2); p.rect(x + s * 9 - 1, t, 1, y - t + 1, W4); } for (let j = t + 5; j < y - 2; j += 10) { p.rect(x - 8, j, 17, 2, W3); p.rect(x - 8, j, 17, 1, W5); } }
/** Díra dolů: roubený okraj, z něj kouká žebřík. */
function shaft(p, { x, y }, look) {
  for (let i = -23; i <= 23; i++) for (let j = 0; j < 15; j++) { const q = 23 - Math.max(0, j - 9) * 1.6; if (Math.abs(i) < q) p.px(x + i, y + j, j < 2 ? look.core[1] : P1); }
  for (const s of [-1, 1]) { p.rect(x + s * 25 - 3, y - 7, 7, 13, W2); p.rect(x + s * 25 - 3, y - 7, 7, 2, W5); p.rect(x + s * 25 - 3, y - 5, 2, 11, W4); p.rect(x + s * 7 - 1, y - 21, 3, 34, W3); p.rect(x + s * 7 - 1, y - 21, 1, 34, W5); } for (let j = -17; j < 12; j += 8) p.rect(x - 6, y + j, 13, 2, W4); p.rect(x - 22, y - 3, 45, 2, W1);
}
/** Síň strážce: co si sem nosil. */
function throne(p, { spots, width }, look) {
  const y = 224, r = rng(9), x0 = spots.find(s => s.kind === 'strazce')?.x ?? 560; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = x0 + s * (150 + k * 78); p.rect(x - 9, 44, 19, y - 43, look.skin[1]); p.rect(x - 9, 44, 4, y - 43, look.skin[3]); p.rect(x + 7, 44, 3, y - 43, look.skin[0]); for (let j = 60; j < y; j += 27) p.rect(x - 9, j, 19, 2, look.skin[0]); p.rect(x - 14, y - 9, 29, 10, look.skin[2]); p.rect(x - 14, y - 9, 29, 2, look.top); p.rect(x - 14, 38, 29, 9, look.skin[2]); }
  for (let i = 0; i < 26; i++) { const x = x0 - 260 + r() * 520; if (x > width - 60) continue; p.line(x, y - 1, x + 5 + r() * 7, y - 2 - r() * 4, i % 3 ? B3 : B2, 2); if (i % 6 === 0) { p.disc(x, y - 4, 4, B4); p.px(x - 2, y - 4, P1); p.px(x + 1, y - 4, P1); } }
}
/** Koš na laně. y = dno koše. */
export function drawBasket(put, x, y, top, t, sway = 0, open = true) {
  for (let j = top; j < y - 24; j++) { const X = x + sway * (j - top) / 60; put(X, j, (j + (t * 20 | 0)) % 6 < 3 ? W5 : W3, 1); }
  const X = x + sway; for (const s of [-1, 1]) for (let k = 0; k <= 14; k++) put(X + s * 13 * k / 14, y - 24 + k * .8, W4, 1);
  for (let j = 0; j < 14; j++) { const q = 14 - j * .22; for (let i = -Math.round(q); i <= q; i++) put(X + i, y - 13 + j, Math.abs(i) > q - 1 ? P1 : j < 2 ? W5 : (i + (j >> 1) * 3 & 3) < 2 ? j & 1 ? W2 : W3 : W4, 1); } for (let i = -13; i < 14; i++) put(X + i, y + 1, P1, 1);
  if (!open) for (let k = -9; k < 10; k++) { put(X + k, y - 7 + k * .5, B2, 1); put(X + k, y - 7 - k * .5, B2, 1); }
}
