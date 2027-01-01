// Dům zámečníka: zvenku na konci vyhlídky, uvnitř jeden pokoj se zdí na klíče a dveřmi plnými klíčových dírek.
// Pokoj vrací Pix, hýbe se jen oheň, klíče a dveře (game/home/room.js). Zelená je tu magie: smí jen za dveře a na znamení.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { timber } from './houses.js';
import { SKIN, arm, head } from './scenes/crowd.js';
import { crate, stones } from './scenes/paint.js';
import { face, frame } from './scenes/townsfolk.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, B1, B2, B3, B4, B5, F2, F3, F4, A1, A2, A3, A4, D1, D2, X1, X2 } = C;
const W = 481, FACE = SKIN[1];
export const ROOM = { ground: 216, exit: 32, window: 78, hearth: 128, bench: 182, hooks: [222, 250, 278, 306], rail: 92, door: 358, bed: 432, lamp: [236, 52] };
const G = ROOM.ground;

/** Předpis pro stavebnici: úzký kamenný dům s klíčem na štítu. Dveře vyjdou na x0 + 60. */
export const HOUSE = { bays: 3, style: 'hrazdeny', wall: 'kost', stone: 'kost', stoneBase: 1, ground: ['okno', 'dvere', 'okno'], floors: [['okno', 'prazdno', 'okno']], roofH: 44, roofKind: 'medenka', chimney: 92, dormers: [40], seed: 37, glass: 1, shutter: 2, ivy: 108 };
/** Štít: železný klíč větší než dveřní klika, houpe se na dvou očkách. */
export function drawSign(p) { p.rect(0, 1, 26, 2, B1); p.rect(0, 1, 26, 1, B3); p.line(0, 9, 9, 2, B1); p.rect(12, 3, 1, 3, B2); for (let a = 0; a < 26; a++) for (const [r, c] of [[5, W2], [4, W5], [3, W4]]) p.px(13 + Math.cos(a * .242) * r, 10 + Math.sin(a * .242) * r, c); p.rect(12, 15, 3, 10, W4); p.rect(12, 15, 1, 10, W5); p.rect(15, 19, 4, 2, W4); p.rect(15, 23, 5, 2, W4); p.rect(15, 25, 5, 1, W1); }

export function buildRoom() {
  const p = new Pix(W, 271), r = rng(37);
  // omítka s vytlačeným vzorkem, od pasu dolů dřevěné obložení
  p.rect(0, 24, W, G - 24, P4); for (let i = 0; i < 150; i++) { const x = r() * W, y = 34 + r() * 118, n = 4 + r() * 16; p.rect(x, y, n, 1, r() > .5 ? P5 : P3); p.rect(x + 2, y + 1, n * .6, 1, r() > .6 ? P5 : P3); } for (let x = 6; x < W; x += 13) for (let y = 40 + (x % 26 ? 0 : 9); y < 152; y += 18) { p.px(x, y, P5); p.px(x - 1, y + 1, P5); p.px(x + 1, y + 1, P5); p.px(x, y + 2, P3); } p.rect(0, 158, W, G - 158, W2); for (let x = 0; x < W; x += 15) { p.rect(x, 160, 1, G - 160, W1); p.rect(x + 1, 160, 1, G - 160, W3); if (r() > .5) p.rect(x + 5 + r() * 6, 168 + r() * 34, 1, 6, W1); } p.rect(0, 155, W, 4, W3); p.rect(0, 155, W, 1, W5); p.rect(0, 159, W, 1, P1);
  p.rect(0, 0, W, 24, P1); for (let x = -8; x < W; x += 54) { p.rect(x, 0, 12, 30, W1); p.rect(x, 0, 1, 30, W3); p.rect(x, 29, 12, 1, P1); } timber(p, 0, 27, W, 27, 7);
  for (const x of [156, 330, 392]) timber(p, x, 30, x, 156, 6);
  p.rect(0, G, W, 55, W1); for (let y = G + 1, k = 0; y < 270; y += 8 + k, k++) { p.rect(0, y, W, 7 + k, W2); p.rect(0, y, W, 1, W3); for (let x = (k * 53) % 70; x < W; x += 76 + (k * 17) % 20) p.rect(x, y, 1, 7 + k, W1); } for (let i = 0; i < 80; i++) p.rect(r() * W, G + 3 + r() * 46, 2 + r() * 5, 1, i % 3 ? W1 : W3);
  p.rect(0, G - 5, W, 5, W1); p.rect(0, G - 5, W, 1, W4);
  // vchod
  const d = ROOM.exit; p.rect(d - 20, 126, 40, G - 126, P1); p.rect(d - 17, 129, 34, G - 129, W3); for (let x = d - 17; x < d + 17; x += 7) { p.rect(x, 129, 1, G - 129, W1); p.rect(x + 1, 129, 1, G - 129, W4); } for (const y of [142, 194]) { p.rect(d - 17, y, 27, 3, B1); p.rect(d - 17, y, 27, 1, B3); } p.rect(d + 9, 170, 5, 9, B1); p.disc(d + 11, 173, 1.6, W5); p.rect(d + 11, 176, 1, 2, P1); p.rect(d - 20, G - 2, 40, 2, B2);
  // okno na kraj: výhled za ním kreslí drawView, tady je díra
  const w = ROOM.window; p.rect(w - 19, 88, 39, 58, W1); p.rect(w - 18, 89, 37, 56, W4); for (let y = 92; y < 142; y++) for (let x = w - 15; x < w + 16; x++) p.px(x, y, 0); p.rect(w - 15, 115, 31, 2, W3); p.rect(w - 1, 92, 2, 50, W3); p.rect(w - 22, 144, 45, 4, W4); p.rect(w - 22, 144, 45, 1, W5); p.rect(w - 22, 148, 45, 1, P1);
  for (const s of [-1, 1]) for (let y = 84; y < 142; y++) { const q = 9 - Math.sin((y - 84) / 58 * Math.PI) * 4; for (let i = 0; i < q; i++) p.px(w + s * (20 - i), y, (i + (s < 0 ? 0 : 1)) % 4 === 0 ? A1 : i % 4 === 1 ? A3 : A2); } p.rect(w - 25, 82, 51, 2, B1); p.rect(w - 25, 82, 51, 1, B3);
  p.rect(w + 6, 136, 9, 8, S1); p.rect(w + 6, 136, 9, 1, S2); for (const [i, j] of [[8, 133], [11, 130], [13, 134], [10, 127]]) { p.disc(w + i, j, 2, V3); p.px(w + i - 1, j - 1, V4); }
  // krb z kamene, na římse zámky
  const h = ROOM.hearth; p.poly([[h - 13, 30], [h + 13, 30], [h + 19, 148], [h - 19, 148]], P3); stones(p, h - 15, h + 15, 32, 146, 13, [P2, B1, B2], .5); stones(p, h - 25, h + 25, 150, G, 29, [P2, B1, B2], .5); p.rect(h - 28, 146, 56, 5, W3); p.rect(h - 28, 146, 56, 1, W5); p.rect(h - 28, 151, 56, 1, P1);
  p.poly([[h - 16, G], [h - 16, 176], [h - 9, 167], [h + 9, 167], [h + 16, 176], [h + 16, G]], P1); p.rect(h - 13, G - 7, 26, 4, W1); p.rect(h - 10, G - 9, 20, 3, W2); for (const [x, c, e] of [[h - 21, W4, W5], [h - 9, B2, B4], [h + 4, W3, W4], [h + 14, B1, B3]]) lock(p, x, 146, c, e);
  // ponk: svěrák, pilníky na zdi, rozebraný zámek
  const b = ROOM.bench; for (let i = 0; i < 4; i++) { const x = b - 16 + i * 8; p.rect(x, 112, 2, 7, W4); p.rect(x, 119, 2, 9 + i * 3, i & 1 ? B3 : B2); } p.rect(b - 20, 109, 34, 2, W2); p.rect(b - 20, 109, 34, 1, W4); p.rect(b - 25, G - 32, 48, 5, W4); p.rect(b - 25, G - 32, 48, 1, W5); p.rect(b - 25, G - 27, 48, 1, P1); for (const x of [b - 22, b + 15]) { p.rect(x, G - 26, 5, 27, W3); p.rect(x, G - 26, 1, 27, W5); p.rect(x + 5, G - 26, 1, 27, P1); } p.rect(b - 17, G - 12, 32, 3, W3);
  p.rect(b - 20, G - 39, 8, 7, B1); p.rect(b - 20, G - 39, 8, 1, B3); p.rect(b - 24, G - 37, 4, 2, B2); lock(p, b - 4, G - 32, W4, W5); p.disc(b + 11, G - 35, 2.6, W5); p.disc(b + 11, G - 35, 1.2, W2); p.rect(b + 16, G - 34, 5, 2, B3); crate(p, b - 14, G - 11 - 0, 11);
  // prkno na klíče: nad každým háčkem vypálená značka
  const a0 = ROOM.hooks[0] - 14, a1 = ROOM.hooks.at(-1) + 14; p.rect(a0, ROOM.rail - 20, a1 - a0, 25, W2); p.rect(a0, ROOM.rail - 20, a1 - a0, 1, W5); p.rect(a0, ROOM.rail + 4, a1 - a0, 1, P1); p.rect(a0, ROOM.rail - 8, a1 - a0, 1, W1); p.rect(a0, ROOM.rail - 7, a1 - a0, 1, W3); for (const x of [a0 + 2, a1 - 4]) p.px(x, ROOM.rail - 17, B4);
  ROOM.hooks.forEach((x, i) => { MARKS[i]?.(p, x, ROOM.rail - 14); p.rect(x - 1, ROOM.rail, 2, 5, B1); p.px(x - 1, ROOM.rail, B4); p.px(x + 1, ROOM.rail + 5, B2); p.px(x, ROOM.rail + 6, B2); });
  // koberec, postel se sešívanou dekou, svíčka
  p.poly([[226, G + 9], [318, G + 9], [332, G + 25], [212, G + 25]], V2); p.poly([[232, G + 11], [312, G + 11], [322, G + 23], [222, G + 23]], V3); for (let x = 228; x < 322; x += 12) p.poly([[x, G + 17], [x + 4, G + 13], [x + 8, G + 17], [x + 4, G + 21]], W4);
  const q = ROOM.bed; for (const x of [q - 32, q + 36]) { const top = x > q ? G - 44 : G - 27; p.rect(x, top, 5, G - top, W2); p.rect(x, top, 1, G - top, W4); p.rect(x + 5, top, 1, G - top, P1); p.disc(x + 2, top - 2, 3, W4); } p.rect(q + 14, G - 38, 22, 20, W3); p.rect(q + 14, G - 38, 22, 1, W5); p.rect(q - 28, G - 11, 66, 6, W3); p.rect(q - 28, G - 11, 66, 1, W5);
  p.poly([[q - 28, G - 20], [q + 36, G - 21], [q + 36, G - 11], [q - 28, G - 11]], B4); p.poly([[q + 17, G - 27], [q + 34, G - 28], [q + 36, G - 21], [q + 16, G - 20]], B5); p.line(q + 18, G - 21, q + 34, G - 22, B3);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 44; x++) { const k = ((x / 9 | 0) * 3 + (y / 6 | 0) * 5) % 6; p.px(q - 29 + x, G - 23 + y + (x < 3 ? 1 : 0), x % 9 === 0 || y % 6 === 0 ? P2 : [A2, W4, V3, P5, B3, A1][k]); }
  p.rect(q + 20, 164, 14, 2, W4); p.rect(q + 25, 156, 4, 8, B5); p.rect(q + 28, 156, 1, 8, B3); p.disc(q + 26.5, 153, 1.8, F3); p.px(q + 26, 152, F4); p.px(q + 26, 150, F3);
  // lampa na trámu
  const [lx, ly] = ROOM.lamp; p.line(lx, 30, lx, ly, B1); p.rect(lx - 5, ly, 11, 2, B2); p.rect(lx - 4, ly + 2, 9, 8, F3); p.rect(lx - 1, ly + 4, 3, 5, F4); p.rect(lx - 5, ly + 10, 11, 2, B1);
  return p;
}
function lock(p, x, yb, c, e) { p.rect(x, yb - 7, 8, 7, c); p.rect(x, yb - 7, 8, 1, e); p.rect(x + 1, yb - 11, 1, 4, B3); p.rect(x + 6, yb - 11, 1, 4, B1); p.rect(x + 2, yb - 12, 4, 1, B3); p.rect(x + 3, yb - 5, 2, 2, P1); p.rect(x + 4, yb - 3, 1, 2, P1); }
/** Vypálené značky nad háčky: veslo, naběračka, kladivo, kolo. */
const MARKS = [
  (p, x, y) => { p.line(x + 4, y - 4, x - 1, y + 1, P1); p.poly([[x - 1, y], [x + 1, y + 2], [x - 3, y + 5], [x - 5, y + 3]], P1); },
  (p, x, y) => { p.line(x + 3, y - 4, x - 1, y + 2, P1); p.disc(x - 2, y + 2, 2.4, P1); },
  (p, x, y) => { p.rect(x - 4, y - 3, 8, 4, P1); p.rect(x - 1, y + 1, 2, 5, P1); },
  (p, x, y) => { for (let a = 0; a < 24; a++) p.px(x + Math.cos(a * .262) * 4, y + 1 + Math.sin(a * .262) * 4, P1); p.line(x - 3, y + 1, x + 3, y + 1, P1); p.line(x, y - 2, x, y + 4, P1); },
];

/** Hlavička každého klíče říká, od čeho je; zuby jsou pokaždé jiné. */
const BOW = {
  cech(q) { for (let j = 0; j < 9; j++) { const w = j < 2 ? 1 : j < 7 ? 2 : 1; for (let i = -w; i <= w; i++) q(i, j, i < 0 ? A3 : i ? A1 : A2); } },
  stanek(q) { for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) if (i * i / 16 + j * j / 10 < 1) q(i, j + 4, j < -1 ? S2 : j > 1 ? W1 : i ** 2 + j ** 2 < 3 ? P1 : W4); },
  dilna(q) { for (let j = 0; j < 5; j++) for (let i = -5; i <= 5; i++) q(i, j + 2, j === 0 ? B4 : j === 4 ? P3 : i < -2 ? B3 : B2); for (let j = 7; j < 10; j++) q(0, j, B2); },
  sklad(q) { for (let a = 0; a < 30; a++) { q(Math.cos(a * .21) * 4.4, 5 + Math.sin(a * .21) * 4.4, a > 14 ? W5 : W3); } for (let i = -3; i <= 3; i++) { q(i, 5, W4); q(0, 5 + i, W4); } },
};
const TEETH = { cech: [0, 4], stanek: [0, 2, 4], dilna: [1, 2, 4], sklad: [0, 1, 4] }, METAL = { cech: [A1, A2, A3], stanek: [W2, W4, W5], dilna: [B1, B2, B4], sklad: [W1, W3, W5] };
/** Klíč zavěšený za hlavičku v (x, y). swing = náklon, glint = čas záblesku, když tam na hrdinu něco čeká. */
export function drawKey(easel, x, y, id, { swing = 0, near = false, glint = null } = {}) {
  const c = Math.cos(swing), s = Math.sin(swing), dots = new Map(), q = (i, j, col) => dots.set(`${Math.round(i)},${Math.round(j)}`, [Math.round(i), Math.round(j), col]), [d, m, l] = METAL[id];
  for (let j = 9; j < 24; j++) { q(-1, j, l); q(0, j, m); q(1, j, d); } for (const t of TEETH[id]) for (let i = 2; i < 6 - t % 2; i++) q(i, 18 + t, i === 2 ? l : m); BOW[id](q);
  const at = ([i, j]) => [x + i * c - j * s, y + i * s + j * c], list = [...dots.values()]; for (const v of list) { const [X, Y] = at(v); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) easel.put(X + a, Y + b, near ? B5 : P1, 3); } for (const v of list) { const [X, Y] = at(v); easel.put(X, Y, v[2], 3); }
  if (glint === null) return; const k = glint % 2.4; if (k < .5) { const [X, Y] = at([-3, 4]), n = Math.round(Math.sin(k / .5 * Math.PI) * 4); for (let i = -n; i <= n; i++) { easel.put(X + i, Y, F4, 3); easel.put(X, Y + i, F4, 3); } }
}

/** Dveře plné klíčových dírek. open 0..1: křídlo se odklání a za ním je zeleně osvětlená hloubka. */
export function drawDoor(easel, open, t) {
  const x = ROOM.door, w = 17, top = 122, put = (i, j, c) => easel.put(x + i, j, c, 3), inside = (i, j) => j > top + w || i * i + (j - top - w) ** 2 < w * w;
  for (let j = top - 5; j < G; j++) for (let i = -w - 5; i <= w + 5; i++) { const R = w + 5, y0 = top + w; if (j < y0 ? i * i + (j - y0) ** 2 < R * R : true) if (!inside(i, j) || Math.abs(i) >= w) put(i, j, Math.abs(i) > w + 3 ? P2 : (j + (i > 0 ? 4 : 0)) % 11 === 0 ? P2 : i < 0 ? B3 : B2); }
  const edge = Math.round((w * 2 - 1) * (1 - open * .82));                                 // panty vpravo: volná hrana ujíždí k nim
  for (let j = top; j < G; j++) for (let i = -w + 1; i < w; i++) { if (!inside(i, j)) continue;
    const k = w - i; if (k > edge) { const r = Math.hypot(i, (j - 172) * .6), a = Math.atan2((j - 172) * .6, i), v = Math.sin(a * 3 + r * .55 - t * 5); put(i, j, r < 4 + Math.sin(t * 6) ? B5 : v > .55 ? X2 : v > -.25 ? X1 : r > 15 ? P1 : V1); continue; }
    const u = Math.round(k * (w * 2 - 1) / edge), X = u % 7; put(i, j, k === edge && open ? W5 : X === 0 ? W1 : X === 1 ? W4 : (u * 5 + (j >> 3) * 3) % 11 === 0 ? W2 : W3); if (j === 146 || j === 147 || j === 198 || j === 199) put(i, j, j & 1 ? P2 : B2); }
  if (open < .4) HOLES.forEach(([i, j, big], n) => { const X = Math.round(w - (w - i) * edge / (w * 2 - 1)); for (const [a, b] of big ? [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1], [0, 2], [0, 3]] : [[0, 0], [0, 1], [0, 2]]) put(X + a, j + b, (t * .9 + n * .37) % 6 < .35 ? X2 : P1); if (big) { put(X - 1, j - 2, W5); put(X, j - 2, W5); put(X + 1, j - 2, W5); } });
}
const HOLES = [[-9, 141, 0], [-2, 131, 1], [5, 138, 0], [9, 153, 1], [-10, 156, 1], [-1, 151, 0], [3, 162, 1], [-6, 168, 0], [10, 170, 0], [-11, 177, 1], [-1, 178, 1], [7, 182, 1], [-6, 188, 0], [2, 190, 0], [-10, 205, 0], [-1, 204, 1], [8, 206, 0]];

export function drawFire(easel, t) { const h = ROOM.hearth; for (let i = -10; i <= 10; i++) { const n = 10 + Math.sin(t * 9 + i * 1.7) * 3 + Math.sin(t * 15 + i) * 2 - Math.abs(i) * .9; for (let j = 0; j < n; j++) easel.put(h + i, G - 9 - j, j < n * .35 ? F4 : j < n * .7 ? F3 : F2, 3); } }
const SKY = { dopoledne: [A3, A4, V4, V3], poledne: [A3, A4, V4, V3], odpoledne: [A3, D2, V4, V2], soumrak: [P4, D1, P3, P2], noc: [P1, A1, P2, P1] };
/** Kraj za oknem: nebe, žebro obra, pahorky. V noci hvězdy. */
export function drawView(easel, t, mood) {
  const x0 = ROOM.window - 15, [hi, lo, far, near] = SKY[mood] ?? SKY.poledne, night = mood === 'noc';
  for (let y = 92; y < 142; y++) for (let x = x0; x < x0 + 31; x++) { const i = x - x0, a = 126 + Math.sin(i * .22) * 3, b = 133 + Math.sin(i * .15 + 2) * 3, rib = Math.abs(i - 21 + (y - 98) ** 2 * .008) < 1.6 && y > 97; easel.put(x, y, y > b ? near : y > a ? far : rib ? night ? B1 : B4 : y > 112 + (x & 1) ? lo : hi, 3); }
  if (night) for (const [i, j, n] of [[4, 97, 0], [11, 102, 1], [26, 96, 2], [8, 109, 3]]) if (Math.sin(t * 2 + n * 2) > -.6) easel.put(x0 + i, j, B5, 3);
}

/** Znamení na zdi vedle dveří: klíčová dírka, za kterou svítí domov. */
export function drawMark(easel, x, y, t) {
  const X = easel.wx(x), glow = Math.sin(t * 2.2) > 0; for (let j = -5; j <= 9; j++) for (let i = -5; i <= 5; i++) { const hole = i * i + (j + 1) ** 2 < 7 || j > 0 && j < 7 && Math.abs(i) <= 1 + (j > 4 ? 1 : 0), rim = i * i + (j + 1) ** 2 < 15 || j > 0 && j < 9 && Math.abs(i) <= 2 + (j > 4 ? 1 : 0); if (hole) easel.put(X + i, y + j, (i + j + (t * 5 | 0)) % 4 ? X1 : X2, 3); else if (rim) easel.put(X + i, y + j, glow ? P1 : P2, 3); }
  for (let n = 0; n < 3; n++) { const k = (t * .4 + n / 3) % 1; easel.put(X + Math.sin(k * 7 + n * 2) * 4, y - 6 - k * 13, k < .6 ? X2 : X1, 3); }
}

const body = new Pix(72, 76);
/** Slávka Zámečná: šedý drdol propíchnutý klíčem, brýle na šňůrce, svazek klíčů až po kolena. */
export function drawSlavka(v) {
  const p = body, t = Math.floor(v.t * 12) / 12; p.clear(); const { x, sh, hip } = frame(p, { ...v, t }, { leg: 12, torso: 12, w: 6.5, coat: [V1, A1, A2], skirt: 3, boots: [W2, P1], lean: 1 });
  p.poly([[x - 7, sh + 1], [x, sh - 2], [x + 7, sh + 1], [x + 3, sh + 8], [x - 5, sh + 7]], P5); p.line(x - 7, sh + 1, x, sh - 2, D1); p.disc(x - 3, sh - 11, 4.2, B3); p.disc(x - 4, sh - 12, 2, B4); head(p, x + 1, sh - 6, 4.5, FACE, 1, face({ ...v, t })); p.poly([[x - 5, sh - 6], [x - 4, sh - 11], [x + 3, sh - 12], [x + 6, sh - 9], [x, sh - 9]], B3); p.line(x - 9, sh - 15, x + 2, sh - 11, W5); p.disc(x - 9, sh - 15, 1.8, W4);
  p.disc(x + 5, sh - 6, 1.8, B4); p.px(x + 5, sh - 6, P1); const s = Math.round(Math.sin(t * 1.5)); p.rect(x - 7, hip - 1, 15, 2, W2); p.disc(x + 6, hip + 2, 2.4, W5); p.px(x + 6, hip + 2, P1); for (const [i, n, c] of [[-2, 9, W5], [1, 12, B4], [4, 8, W4]]) { p.line(x + 6 + i * .5, hip + 4, x + 6 + i + s, hip + 4 + n, c); p.rect(x + 6 + i + s, hip + 2 + n, 2, 1, c); }
  arm(p, x - 5, sh + 3, x - 2, hip - 2, [V1, A1], FACE, -3); arm(p, x + 6, sh + 3, x + 7, hip, [A1, A2], FACE, 3); p.outline(P1); return { buf: p, ox: 36, oy: 66 };
}
