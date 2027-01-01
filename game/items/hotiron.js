// Žhavý kus pod kladivem: z hroudy vzniká zleva doprava to, co se opravdu kuje. Stejný tvar je ve výhni i nad sudem.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';

const { P1 } = C, HI = 1, MID = 2, LOW = 3, DARK = 4;
/** w, h = rozměr; hrot leží vlevo, konec do kleští vpravo. stand = nad vodou se drží nastojato, jinak hrotem dolů. */
const SHAPES = {
  mec: { w: 46, h: 9, draw: p => { p.poly([[0, 4], [8, 1], [34, 1], [34, 7], [8, 7]], MID); p.rect(34, 3, 12, 3, MID); p.line(10, 4, 29, 4, DARK); } },
  katana: { w: 48, h: 12, draw: p => { for (let x = 0; x < 37; x++) { const y = Math.round(((37 - x) / 37) ** 2 * -6 + 6), cut = Math.max(0, 4 - x); for (let j = 0; j < 4 - cut * .7; j++) p.px(x, y + j, MID); if (x > 5) p.px(x, y + 2, HI); } p.rect(37, 7, 11, 2, MID); } },
  obourucak: { w: 52, h: 13, draw: p => { p.poly([[0, 6], [10, 1], [38, 1], [38, 11], [10, 11]], MID); p.poly([[33, 0], [37, 0], [37, 12], [33, 12]], MID); p.rect(38, 4, 14, 5, MID); p.rect(12, 6, 20, 1, DARK); } },
  dyky: { w: 34, h: 15, draw: p => { for (const y of [0, 8]) { p.poly([[0, y + 3], [7, y], [22, y], [22, y + 6], [7, y + 6]], MID); p.rect(22, y + 2, 12, 3, MID); p.line(8, y + 3, 19, y + 3, DARK); } } },
  kopi: { w: 36, h: 13, draw: p => { p.poly([[0, 6], [14, 0], [23, 4], [23, 8], [14, 12]], MID); p.rect(23, 4, 13, 5, MID); p.line(3, 6, 21, 6, HI); p.rect(32, 4, 1, 5, DARK); } },
  sekera: { w: 28, h: 20, draw: p => { p.poly([[3, 0], [9, 5], [17, 7], [27, 6], [27, 14], [17, 13], [9, 15], [3, 19], [0, 14], [0, 5]], MID); p.line(4, 3, 3, 16, DARK); p.rect(20, 8, 4, 4, DARK); } },
  kladivo: { w: 28, h: 16, draw: p => { p.poly([[0, 2], [3, 0], [24, 0], [27, 2], [27, 13], [24, 15], [3, 15], [0, 13]], MID); p.rect(5, 1, 1, 14, DARK); p.rect(22, 1, 1, 14, DARK); p.rect(11, 5, 6, 6, DARK); } },
  helma: { w: 24, h: 20, stand: true, draw: p => { p.disc(11.5, 9, 9.5, MID); p.rect(1, 9, 22, 11, MID); p.rect(4, 10, 16, 2, DARK); p.rect(6, 14, 4, 6, DARK); p.rect(14, 14, 4, 6, DARK); p.rect(11, 9, 2, 10, HI); } },
  zbroj: { w: 30, h: 22, stand: true, draw: p => { p.poly([[2, 2], [8, 0], [11, 4], [18, 4], [21, 0], [27, 2], [29, 9], [26, 14], [25, 21], [4, 21], [3, 14], [0, 9]], MID); p.rect(14, 5, 1, 16, HI); p.rect(15, 5, 1, 16, DARK); p.rect(5, 15, 20, 1, DARK); p.rect(5, 18, 20, 1, DARK); } },
  // zakázky pro Hromka
  hrebiky: { w: 45, h: 5, draw: p => { for (let i = 0; i < 5; i++) { p.rect(i * 9 + 2, 2, 5, 1, MID); p.rect(i * 9 + 4, 1, 3, 3, MID); p.rect(i * 9 + 7, 0, 1, 5, MID); p.px(i * 9 + 1, 2, MID); } } },
  hreb: { w: 70, h: 15, draw: p => { p.poly([[0, 7], [22, 5], [58, 3], [58, 11], [22, 9]], MID); p.poly([[58, 1], [62, 0], [66, 1], [69, 4], [69, 10], [66, 13], [62, 14], [58, 13]], MID); p.rect(61, 2, 1, 11, DARK); p.line(8, 7, 54, 7, HI); for (const x of [30, 40, 50]) p.px(x, 9, DARK); } },
  podkova: { w: 24, h: 18, draw: p => { for (let a = -45; a <= 225; a += 2) { const t = a * Math.PI / 180; p.rect(10.5 + Math.cos(t) * 9, 9 - Math.sin(t) * 8, 4, 4, MID); } for (const a of [-10, 35, 145, 190]) { const t = a * Math.PI / 180; p.px(12 + Math.cos(t) * 9, 11 - Math.sin(t) * 8, DARK); } } },
  nuz: { w: 38, h: 7, draw: p => { p.poly([[0, 6], [8, 1], [25, 1], [25, 6]], MID); p.rect(25, 2, 13, 3, MID); } },
};
SHAPES.kudla = SHAPES.nuz;
Object.assign(SHAPES, {
  kosa: { w: 46, h: 17, draw: p => { for (let x = 0; x < 38; x++) { const u = 1 - x / 38, y = 1 + (1 - u) ** 1 * 1 + 12 * u ** 1.9, h = Math.max(1, 6 * Math.min(1, (1 - u) * 1.7)); for (let j = 0; j < h; j++) p.px(x, y + j, MID); if (h > 4) p.px(x, y + 2, DARK); } p.rect(37, 1, 9, 9, MID); p.rect(41, 4, 3, 3, DARK); } },
  mec_plamenec: { w: 46, h: 11, draw: p => { for (let x = 0; x < 34; x++) { const c = 5 + Math.round(Math.sin(x * .62) * 1.6), h = Math.min(3, x * .45); for (let y = -h; y <= h; y++) p.px(x, c + y, MID); if (x > 6) p.px(x, c, DARK); } p.rect(34, 4, 12, 3, MID); } },
  katana_zubata: { w: 48, h: 15, draw: p => { for (let x = 0; x < 37; x++) { const y = 3 + Math.round(((37 - x) / 37) ** 2 * -6 + 6), cut = Math.max(0, 4 - x); for (let j = x > 5 && x < 33 && x % 5 < 2 ? -2 : 0; j < 4 - cut * .7; j++) p.px(x, y + j, MID); if (x > 5) p.px(x, y + 2, HI); } p.rect(37, 10, 11, 2, MID); } },
  obourucak_popravci: { w: 52, h: 13, draw: p => { p.rect(0, 1, 38, 11, MID); for (const [x, y] of [[4, 4], [4, 8], [8, 6]]) p.rect(x, y, 2, 2, DARK); p.rect(38, 4, 14, 5, MID); p.rect(14, 6, 20, 1, DARK); } },
  dyky_srpove: { w: 34, h: 19, draw: p => { for (const o of [0, 9]) { for (let x = 0; x < 22; x++) { const u = 1 - x / 22, y = o + 5 * u * u, h = Math.min(5, 1 + x * .5); for (let j = 0; j < h; j++) p.px(x, y + j, MID); } p.rect(22, o + 1, 12, 3, MID); } } },
  kopi_trojzubec: { w: 38, h: 17, draw: p => { for (const [y, x0] of [[1, 5], [7, 0], [13, 5]]) { p.rect(x0 + 2, y, 20 - x0, 3, MID); p.rect(x0, y + 1, 3, 1, MID); p.rect(x0 + 4, y - 1 < 0 ? 0 : y - 1, 2, 5, MID); } p.rect(20, 1, 4, 15, MID); p.rect(24, 6, 14, 5, MID); p.rect(33, 6, 1, 5, DARK); } },
  sekera_dvoubrita: { w: 30, h: 22, draw: p => { p.poly([[0, 2], [6, 0], [12, 7], [18, 7], [24, 0], [29, 2], [29, 19], [24, 21], [18, 14], [12, 14], [6, 21], [0, 19]], MID); p.line(3, 3, 3, 18, DARK); p.line(26, 3, 26, 18, DARK); p.rect(13, 9, 4, 4, DARK); } },
  kladivo_zobak: { w: 32, h: 16, draw: p => { p.poly([[14, 0], [29, 0], [31, 2], [31, 13], [29, 15], [14, 15]], MID); p.poly([[14, 2], [14, 11], [6, 7], [0, 1], [7, 2]], MID); p.rect(27, 1, 1, 14, DARK); p.rect(17, 5, 5, 6, DARK); } },
  kosa_valecna: { w: 48, h: 12, draw: p => { for (let x = 0; x < 34; x++) { const u = 1 - x / 34, y = 3 - 3 * u * u, h = Math.max(1, 8 * Math.min(1, x / 16) ** .6); for (let j = 0; j < h; j++) p.px(x, y + j, MID); if (h > 5) p.px(x, y + 2, DARK); } p.rect(33, 4, 15, 5, MID); p.rect(42, 4, 1, 5, DARK); } },
  helma_rohy: { w: 34, h: 23, stand: true, draw: p => { p.disc(16.5, 12, 9.5, MID); p.rect(6, 12, 22, 11, MID); p.rect(9, 13, 16, 2, DARK); p.rect(11, 17, 4, 6, DARK); p.rect(19, 17, 4, 6, DARK); p.rect(16, 12, 2, 10, HI); for (const [a, b, c] of [[5, 2, 0], [28, 31, 33]]) { p.line(a, 10, b, 7, MID, 3); p.line(b, 7, c, 0, MID, 2); } } },
  zbroj_supiny: { w: 30, h: 22, stand: true, draw: p => { SHAPES.zbroj.draw(p); for (let y = 6; y < 21; y++) for (let x = 5; x < 25; x++) if (p.d[y * 30 + x]) p.d[y * 30 + x] = y % 3 === 0 && (x + (y / 3 & 1) * 2) % 4 < 3 ? DARK : MID; } },
});
const built = new Map();
/** Hotový tvar s hranami: nahoře světlo, dole stín. */
export function hotShape(id) {
  let s = built.get(id); if (s) return s; const def = SHAPES[id] ?? SHAPES.mec, p = new Pix(def.w, def.h); def.draw(p); const src = p.d.slice(), at = (x, y) => x < 0 || y < 0 || x >= p.w || y >= p.h ? 0 : src[y * p.w + x];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (at(x, y) === MID) { if (!at(x, y - 1)) p.d[y * p.w + x] = HI; else if (!at(x, y + 1)) p.d[y * p.w + x] = LOW; }
  s = { pix: p, w: def.w, h: def.h, stand: def.stand ?? false }; built.set(id, s); return s;
}
const role = (c, [hi, mid, low]) => c === HI ? hi : c === MID ? mid : c === LOW ? low : P1;

/** Rozdělaný kus. Hotové díly mají konečný tvar, zbytek je hrouda s boulemi, které se ještě musí srazit. y = spodek. */
export function drawHot(easel, piece, id, x, y, colors) {
  const { pix, w, h } = hotShape(id), n = piece.parts.length, step = w / n, raw = w < 32 ? 7 : 4, [hi, mid, low] = colors, put = (X, Y, c) => easel.put(Math.round(X), Math.round(Y), c, 3), done = i => i >= 0 && i < w && piece.parts[Math.min(n - 1, i / step | 0)].left === 0;
  for (let i = 0; i < w; i++) {
    const part = piece.parts[Math.min(n - 1, i / step | 0)], k = (i % step) / step, bend = Math.sin(k * Math.PI) * part.bend * .8;
    if (part.left === 0) { for (let j = 0; j < h; j++) { const c = pix.d[j * w + i]; if (!c) continue; const Y = y - h + j - bend; if (!pix.get(i, j - 1)) put(x + i, Y - 1, P1); put(x + i, Y, role(c, colors)); } continue; }
    let near = 9; for (let d = 1; d < 5; d++) if (done(i - d) || done(i + d)) { near = d; break; }
    const round = Math.min(1, .5 + Math.min(i, w - 1 - i) * .25), bump = part.left * (part.heavy ? 6 : 3.4) * Math.sin(k * Math.PI) ** .7, tall = Math.max(3, Math.round(raw * round + bump + (near < 5 ? (h - raw) * .5 * (1 - near / 5) : 0)));
    put(x + i, y - tall - bend - 1, P1); for (let j = 0; j < tall; j++) put(x + i, y - tall - bend + j, j === 0 ? hi : j < tall - 1 ? mid : low);
  }
}
/** Hotový kus v kleštích nad vodou. top = horní konec, pod hladinou (clip) není vidět. Vrací výšku. */
export const hangs = id => { const s = hotShape(id); return s.stand ? s.h : s.w; };
export function drawDip(easel, id, cx, top, clip, colors) {
  const { pix, w, h, stand } = hotShape(id), W = stand ? w : h, H = stand ? h : w, get = (x, y) => stand ? pix.get(x, y) : pix.get(w - 1 - y, x), X = Math.round(cx - W / 2);
  for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) { const Y = Math.round(top + y); if (Y > clip) continue; const c = get(x, y); if (c) easel.put(X + x, Y, role(c, colors), 3); else if (get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1)) easel.put(X + x, Y, P1, 3); }
}
