// Dolní Brod: městečko za Ohradou. Rozložení, stavby a věci na ulici. Svět 2400 px, zem y = 224.
// Statické vrstvy se staví jednou (build*), co se hýbe, kreslí game/scenes/town.js podle bodů v TOWN.
import { C } from '../palette.js';
import { Pix, rng } from '../pix.js';
import { PAD, PRESETS, STONE, buildHouse, drawWindow, ivy, randomHouse, timber, wallStone } from '../houses.js';
import { WATER_PX, barrel, crate, moss, stones } from './paint.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, A1, A2, A3, A4, D1 } = C;
const G = 224, W = 2400;

export const TOWN = {
  w: W, ground: G, gate: 62, inn: 392, well: 560, board: 694, stall: 934, tavern: 1860, river: [1336, 1560], bridge: [1326, 1570],
  wheel: { x: 1352, y: 208, r: 36 }, hearth: { x: 1216, y: 200 }, anvil: { x: 1273, y: 206 }, boat: { x: 1600, w: 156, door: 1676 }, portcullis: [2278, 2330],
  lanterns: [[322, 158], [742, 160], [1030, 160], [1588, 156], [1782, 158], [2024, 160], [2222, 156]],
  awnings: [{ id: 'plachta-zelenina', x: 768, w: 78, y: 166, c: [C.V4, C.V2] }, { id: 'plachta-ryby', x: 896, w: 74, y: 166, c: [C.A2, C.A1] }, { id: 'plachta-kupec', x: 2040, w: 46, y: 162, c: [C.P5, C.P3] }],
  laundry: { from: 2163, to: 2212, y: 146 }, vane: { x: 1052, y: 82 }, bells: { x: 2098, y: 150 }, signs: [{ x: 356, y: 146, kind: 'luzko' }, { x: 1072, y: 146, kind: 'kovadlina' }, { x: 1838, y: 146, kind: 'dzban' }],
  surface: x => x < 488 || x > 1570 && x < 1784 ? 'dirt' : x >= 1326 && x <= 1570 ? 'wood' : 'stone',
};
/** Hloučky, které stojí a povídají si: [x, druh, semínko, kam kouká, v kterou dobu]. Kdo co říká, je v design/mestecko.json. */
export const CHATS = [[728, 'kosik', 3, 1, 'den'], [750, 'hul', 6, -1, 'den'], [962, 'ucen', 8, 1, 'den'], [988, 'kosik', 12, -1, 'den'], [1876, 'nosic', 4, 1, 'vecer'], [1904, 'hul', 2, -1, 'vecer'], [2196, 'kapuce', 5, 1, 'vecer']];
/** Stálí obyvatelé. place = dveře, za kterými je práce. hours = kdy tu jsou, v minutách dne. */
export const FOLK = [
  { id: 'matlova', x: 428, facing: -1 }, { id: 'repka', x: 866, facing: -1, hours: [420, 1080] }, { id: 'tuhyk', x: 1128, y: 116, facing: 1, hours: [430, 1170] },
  { id: 'mechova', x: 1250, facing: 1, hours: [0, 1200], anim: 'work', place: { id: 'kovarna', text: 'Do kovárny' } }, { id: 'sudy', x: 1704, facing: -1, place: { id: 'herna', text: 'Do herny' } },
  { id: 'ondrej', x: 1944, facing: -1, hours: [600, 1439] }, { id: 'klika', x: 2130, facing: -1, hours: [420, 1140] }, { id: 'kubat', x: 2256, facing: -1 },
];
/** Horní cesta: hranice dřeva, prkna na střechách, větev lípy, lešení. Plachty vymrští. */
export const CATWALKS = [[186, 268, 118], [318, 494, 76], [744, 1012, 76], [1064, 1180, 116], [1790, 2010, 76]];
const beams = [[290, 324, 190], [270, 294, 144], [540, 584, 162], [588, 648, 122], [698, 744, 118], [728, 744, 182], [1206, 1316, 152], [1572, 1592, 192], [1622, 1738, 151], [1766, 1794, 112], [2014, 2040, 116]];
export const TOWN_LEDGES = [
  ...CATWALKS.map(([x0, x1, y], i) => ({ id: `lavka-${i}`, x0, x1, y, surface: 'wood' })), ...beams.map(([x0, x1, y], i) => ({ id: `tram-${i}`, x0, x1, y, surface: i === 3 ? 'straw' : 'wood' })),
  ...TOWN.awnings.map(a => ({ id: a.id, x0: a.x, x1: a.x + a.w, y: a.y, surface: 'straw', bounce: 285 })),
];

export const TOWN_HOUSES = [
  [165, { ...PRESETS['Chatrč'], lean: 0, ivy: 14, seed: 65 }],
  [330, { bays: 4, style: 'hrazdeny', wall: 'slama', stone: 'svestka', stoneBase: 1, ground: ['okno', 'dvere', 'okno', 'prazdno'], floors: [['okno', 'okno', 'prazdno', 'okno']], roofH: 42, roofKind: 'palena', chimney: 118, lean: 0, seed: 27, shutter: 1, jut: 4, pipe: 1 }],
  [756, { ...PRESETS['Hrázděný dům'], lean: 0, seed: 23, wall: 'medenka', roofKind: 'bridlice', ground: ['prazdno', 'prazdno', 'dvere', 'prazdno', 'prazdno', 'okno'], dormers: [120], chimney: 196, pipe: 0 }],
  [1040, { ...PRESETS['Kovárna'], lean: 0, sign: null, ground: ['okno', 'dvere', 'prazdno', 'okno'], chimney: 126 }],
  [1800, { ...PRESETS['Krčma'], lean: 0, sign: null, ground: ['okno', 'dvere', 'okno', 'prazdno', 'okno'], dormers: [60, 150], chimney: 24, ivy: 146 }],
  [2040, { ...PRESETS['Kupec'], lean: 0, sign: null, ground: ['kram', 'dvere', 'prazdno'], wall: 'modra' }],
];

/** Lávka na střeše: prkna na železných hácích. */
function catwalk(p, x0, x1, y) {
  for (let x = x0 + 8; x < x1; x += 34) { p.line(x, y + 4, x - 3, y + 12, B1, 2); p.line(x, y + 4, x - 3, y + 12, P1); }
  p.rect(x0, y, x1 - x0, 1, W5); p.rect(x0, y + 1, x1 - x0, 3, W3); p.rect(x0, y + 4, x1 - x0, 1, P1);
  for (let x = x0 + 21; x < x1; x += 38) { p.rect(x, y, 1, 4, W1); p.px(x - 2, y + 1, B2); p.px(x + 2, y + 1, B2); }
}
export function buildTownBack() { // druhá řada domů, prosvítá mezi prvními
  const p = new Pix(2200, 270);
  for (const [x, seed] of [[-30, 12], [96, 31], [396, 9], [566, 44], [930, 18], [1330, 52], [1480, 26], [1640, 7], [1990, 35]]) {
    const s = { ...randomHouse(seed), sign: null }, b = buildHouse(s), y = G - 10 - b.h; b.pix.blit(p, x - PAD, y);
    for (const w of b.windows) drawWindow(p, w.x + x - PAD, w.y + y, { ...w, lit: (w.who + seed) % 3 > 0, flowers: 0 });
  }
  return p;
}
export function buildTown() {
  const p = new Pix(W, 270), r = rng(404); p.windows = [];
  // plot Ohrady s brankou
  for (let x = 0; x < 146;) { const w = 7 + (r() * 4 | 0), h = 44 + (r() * 12 | 0), t = r(); if (x < 36 || x > 86) for (let j = 0; j < h; j++) { const cut = j > h - 5 ? j - h + 5 : 0; for (let i = cut; i < w - cut * .5; i++) p.px(x + i, G - 1 - j, i > w - 3 ? P2 : i === 0 ? W4 : t > .6 ? W3 : W2); p.px(x + w, G - 1 - j, P1); } x += w + 1; }
  for (const y of [G - 34, G - 12]) for (const [a, b] of [[0, 36], [88, 146]]) { p.line(a, y, b, y, W1, 4); p.line(a, y - 2, b, y - 2, W3); }
  for (const x of [34, 90]) { p.rect(x - 6, 134, 12, G - 134, W2); p.rect(x - 6, 134, 3, G - 134, W4); p.rect(x + 4, 134, 2, G - 134, W1); }
  p.poly([[20, 128], [104, 123], [106, 134], [22, 139]], W3); p.line(20, 128, 104, 123, W5); p.line(22, 139, 106, 134, P1);
  for (let j = 0; j < 14; j++) { const q = j < 2 ? 1 : j < 9 ? 4 + (j >> 3) : 5 + (j - 9 >> 1); for (let i = -q; i <= q; i++) p.px(62 + i, 138 + j, i === q || j === 13 ? P1 : i === 2 && j > 5 ? P1 : i < 0 ? W5 : W4); } // plechový zvonek místo nápisu
  // nízká zeď za náměstím
  wallStone(p, 496, 760, G - 34, G, STONE.medena, 61, .5); p.rect(494, G - 37, 268, 4, V4); p.rect(494, G - 37, 268, 1, V6); p.rect(494, G - 33, 268, 1, V1); moss(p, 520, G - 36, 60, 5); moss(p, 660, G - 36, 40, 8);
  tree(p, 628);
  for (const [x, s] of TOWN_HOUSES) { const b = buildHouse(s), y = G - b.h; b.pix.blit(p, x - PAD, y); for (const w of b.windows) p.windows.push({ ...w, x: w.x + x - PAD, y: w.y + y }); }
  // lešení u hrázděného domu
  for (const x of [702, 738]) { p.rect(x, 104, 4, G - 104, W3); p.rect(x, 104, 1, G - 104, W5); p.rect(x + 3, 104, 1, G - 104, W1); } p.line(704, 170, 740, 122, W2, 2);
  for (const [a, b, y] of [[698, 744, 118], [728, 744, 182]]) { p.rect(a, y, b - a, 1, W5); p.rect(a, y + 1, b - a, 3, W4); p.rect(a, y + 4, b - a, 1, P1); } p.rect(706, 108, 9, 10, W3); p.rect(706, 108, 9, 2, B4); p.rect(705, 111, 11, 1, B1);
  // hranice dřeva
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j & 1 ? 1 : 0); i++) { const x = 295 + i * 8.6 + (j & 1) * 4.3, y = G - 5 - j * 8; p.disc(x, y, 4.6, W2); p.disc(x, y, 3.4, W5); p.disc(x, y, 2, W4); p.px(x, y, W2); } p.rect(289, 189, 36, 2, W4); p.rect(289, 189, 36, 1, W5); p.rect(289, 191, 36, 1, P1);
  forge(p); boat(p, r); gate(p);
  for (const c of CATWALKS) catwalk(p, ...c);
  for (const [a, b, y] of [[1766, 1794, 112], [2014, 2040, 116]]) { p.rect(a, y, b - a, 1, W5); p.rect(a, y + 1, b - a, 3, W3); p.rect(a, y + 4, b - a, 1, P1); p.line(a < 1900 ? b : a + 26, y + 20, a < 1900 ? a + 4 : b - 2, y + 5, W2, 2); for (let x = a; x < b; x += 6) p.rect(x, y - 9, 1, 9, W3); p.rect(a, y - 10, b - a, 1, W4); }
  // drobnosti podél zdí
  barrel(p, 500, G - 24); crate(p, 1004, G - 16); crate(p, 1012, G - 32); barrel(p, 1180, G - 24); crate(p, 1572, G - 16); crate(p, 1574, G - 32); barrel(p, 1766, G - 24); barrel(p, 2004, G - 24); barrel(p, 2184, G - 24);
  p.rect(1866, G - 13, 52, 4, W4); p.rect(1866, G - 13, 52, 1, W5); p.rect(1866, G - 9, 52, 1, P1); for (const x of [1870, 1910]) p.rect(x, G - 9, 4, 9, W2); // lavice před krčmou
  for (const [x, y] of TOWN.lanterns) { p.rect(x - 2, y - 4, 4, G - y + 4, W2); p.rect(x - 2, y - 4, 1, G - y + 4, W4); p.rect(x - 2, y - 4, 14, 2, W3); p.line(x + 1, y + 6, x + 7, y - 2, W2); p.rect(x - 4, G - 5, 8, 5, P3); p.rect(x - 4, G - 5, 8, 1, P5); }
  const L = TOWN.laundry; for (const x of [L.from, L.to]) { p.rect(x - 1, L.y - 6, 3, G - L.y + 6, W3); p.rect(x - 1, L.y - 6, 1, G - L.y + 6, W5); }
  p.rect(TOWN.vane.x - 1, 86, 2, 26, B1); p.rect(TOWN.vane.x - 1, 86, 1, 26, B3);
  // vývěska: papíry přes sebe, každý jinak starý
  { const x = TOWN.board; for (const o of [-19, 16]) { p.rect(x + o, 172, 4, G - 172, W2); p.rect(x + o, 172, 1, G - 172, W4); } p.rect(x - 22, 176, 45, 28, W2); p.rect(x - 22, 176, 45, 1, W4); for (const y of [185, 194]) p.rect(x - 22, y, 45, 1, W1); p.poly([[x - 27, 177], [x, 166], [x + 28, 177], [x + 28, 180], [x, 170], [x - 27, 180]], V3); p.line(x - 27, 177, x, 166, V5);
    for (const [i, j, w, h, c] of [[-19, 3, 13, 17, B3], [-8, 6, 11, 14, B4], [2, 2, 14, 19, B5], [13, 8, 8, 13, W5]]) { p.rect(x + i, 176 + j, w, h, c); p.rect(x + i, 176 + j + h, w, 1, P1); for (let k = 4; k < h - 3; k += 3) p.rect(x + i + 2, 176 + j + k, w - 4 - (k * 7 % 4), 1, c === B3 ? B1 : B2); p.px(x + i + (w >> 1), 176 + j + 1, S1); } }
  return p;
}
function tree(p, x) { // stará lípa; na silné větvi se dá stát
  for (let y = 96; y < G; y++) { const k = (y - 96) / 128, w = 5 + k * k * 9 + (y > G - 9 ? (y - G + 9) * .9 : 0), o = Math.sin(y * .04) * 3; for (let i = -w; i <= w; i++) p.px(x + i + o, y, i < -w * .5 ? W3 : i > w * .4 ? P2 : (i * 3 + y >> 2) % 5 === 0 ? P2 : W2); }
  p.limb(x, 134, 590, 125, 3.4, 2, W2); p.limb(x, 132, 648, 125, 3, 2, W2); p.line(590, 122, 648, 122, W4); p.line(590, 123, 648, 123, W3); p.disc(x + 2, 164, 4, P2); p.disc(x + 2, 164, 2.6, P1);
  const r = rng(88), leaf = []; for (let k = 0; k < 46; k++) { const a = r() * 6.28, d = Math.sqrt(r()); leaf.push([x + Math.cos(a) * d * 56, 78 + Math.sin(a) * d * 32, 7 + r() * 7]); } leaf.sort((a, b) => b[1] - a[1]);
  for (const [cx, cy, q] of leaf) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const e = (i * i + j * j * 1.4) / (q * q) + Math.sin(i * 1.9 + cx) * .12 + Math.sin(j * 2.3 + i) * .12; if (e < 1) p.px(cx + i, cy + j, j > q * .35 ? V1 : i + j < -q * .55 ? ((i + j) & 1 ? V5 : V4) : (i * 2 + j * 3) % 7 === 0 ? V2 : V3); }
}
function forge(p) { // otevřený přístřešek: výheň, měchy, nářadí, sud
  const a = 1200, b = 1322; for (let y = 156; y < G; y++) for (let x = a; x < b; x++) p.px(x, y, (x - a) % 13 === 0 ? P1 : y < 164 ? P1 : (x * 7 + (y >> 4) * 3) % 13 === 0 ? P2 : W1);
  wallStone(p, 1202, 1240, 180, G, STONE.svestka, 71); p.rect(1200, 178, 42, 4, P5); p.rect(1200, 181, 42, 1, P1); p.poly([[1204, 178], [1238, 178], [1230, 154], [1212, 154]], P3); p.line(1204, 178, 1212, 154, P5);
  for (let k = 0; k <= 30; k++) { const t = Math.PI * (1 + k / 30); p.line(1217, 206, 1217 + Math.cos(t) * 12, 206 + Math.sin(t) * 14, P1, 2); }
  p.rect(1246, 171, 62, 2, W3); p.rect(1246, 171, 62, 1, W4); for (let i = 0; i < 7; i++) { const x = 1250 + i * 8, l = 9 + i * 5 % 11; p.rect(x, 173, 1, l, i & 1 ? B2 : W4); if (i % 3 === 0) p.rect(x - 2, 173 + l, 5, 3, B1); else if (i % 3 === 1) p.disc(x, 175 + l, 2.4, B1); else p.rect(x - 1, 173 + l, 3, 5, B2); } // kleště, kladiva, podkovy
  p.rect(1262, 212, 22, 12, W2); p.rect(1262, 212, 22, 1, W4); p.rect(1262, 217, 22, 2, B1); p.poly([[1258, 204], [1288, 204], [1284, 208], [1278, 208], [1277, 212], [1268, 212], [1267, 208], [1262, 207]], B1); p.rect(1258, 204, 30, 1, B4); p.rect(1264, 205, 20, 1, B2); // kovadlina
  barrel(p, 1296, G - 24); p.line(1300, 188, 1306, 204, B2, 2); p.line(1308, 190, 1304, 204, W4);
  for (const x of [1200, 1316]) timber(p, x, 156, x, G, 7); timber(p, 1196, 158, 1322, 158, 6);
  for (let i = 0; i < 128; i++) { const x = 1196 + i, y = 150 + i * .02; for (let j = 0; j < 9; j++) p.px(x, y + j, j === 0 ? B3 : i % 15 === 0 ? P1 : j === 8 ? P1 : j < 3 ? P4 : P3); } // šindel
}
function boat(p, r) { // herna: převrácený přívoz. Kýl nahoře, dveře v boku, sedm děr místo oken
  const { x, w, door: d } = TOWN.boat, top = u => 224 - 72 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), .5), mid = x + w / 2;
  for (let i = -w / 2 - 14; i < w / 2 + 14; i++) { const u = i / (w / 2 + 14), t = top(u); for (let y = Math.round(t); y < G; y++) { const k = (y - t) / Math.max(1, G - t), row = Math.floor(k * 7), f = k * 7 - row; p.px(mid + i, y, f < .16 ? W4 : f > .86 ? P1 : (Math.round(mid + i) * 3 + row * 17) % 41 === 0 ? P1 : row < 2 ? W3 : row > 4 ? ((i * 5 + y * 3) % 11 < 4 ? V2 : W1) : W2); } }
  p.rect(mid - 58, 150, 116, 5, W3); p.rect(mid - 58, 150, 116, 1, W5); p.rect(mid - 58, 155, 116, 1, P1); // kýl
  for (const i of [-62, -34, 40, 66]) for (let y = Math.round(top(i / (w / 2 + 14))); y < G; y++) { p.px(mid + i, y, W4); p.px(mid + i + 1, y, W2); p.px(mid + i + 2, y, P1); }
  for (let i = 0; i < 7; i++) { const hx = mid - 54 + i * 8 + (i > 3 ? 46 : 0), hy = 188 + Math.abs(i - 3) * 1.4; p.disc(hx, hy, 3, P1); p.disc(hx, hy, 2, F2); } // sedm světel
  p.poly([[d - 15, G], [d - 14, 184], [d - 7, 177], [d + 7, 177], [d + 14, 184], [d + 15, G]], W3); p.poly([[d - 12, G], [d - 11, 186], [d - 6, 180], [d + 6, 180], [d + 11, 186], [d + 12, G]], P1); p.rect(d - 10, 188, 9, 36, P2); for (const y of [192, 206]) p.rect(d - 10, y, 9, 2, B1); p.rect(d + 1, 184, 9, 40, P3); p.rect(d + 1, 184, 2, 40, S1); p.rect(d + 5, 184, 1, 40, P4); // pootevřené dveře a závěs
  p.rect(d - 17, G - 4, 34, 4, W4); p.rect(d - 17, G - 4, 34, 1, W5);
  p.rect(d + 22, 180, 11, 11, B4); p.rect(d + 22, 190, 11, 1, B1); p.rect(d + 32, 180, 1, 11, B1); for (const [i, j] of [[2, 2], [7, 2], [2, 5], [7, 5], [2, 8], [7, 8], [4, 5]]) p.rect(d + 22 + i, 180 + j, 2, 1, P1); // cinknutá kostka: šest a jedna
  for (let i = 0; i < 24; i++) { const X = x - 10 + r() * (w + 20); p.line(X, G, X + (r() - .5) * 5, G - 4 - r() * 8, r() > .5 ? V3 : V2); }
}
function gate(p) { // městská brána, dál zatím nejde
  const [a, b] = TOWN.portcullis; wallStone(p, 2226, W, 40, G, STONE.kost, 91, .5); for (let x = 2220; x < W; x += 24) { p.rect(x, 26, 14, 18, B1); p.rect(x, 26, 14, 2, B3); p.rect(x, 26, 2, 18, B2); p.rect(x + 13, 27, 1, 17, P3); } p.rect(2218, 42, 182, 5, B2); p.rect(2218, 42, 182, 1, B4); p.rect(2218, 47, 182, 2, P2);
  for (let y = 48; y < G; y += 11) for (const [x, k] of [[2224, 0], [a - 14, 1], [b + 4, 1]]) { if (k && y < 134) continue; const w = y / 11 & 1 ? 12 : 9; p.rect(x, y, w, 10, B2); p.rect(x, y, w, 1, B3); p.rect(x, y + 10, w, 1, P3); }
  const m = (a + b) / 2, h = (b - a) / 2; for (let y = 134; y < G; y++) for (let x = a; x < b; x++) if (y > 160 || (x - m) ** 2 + (y - 160) ** 2 < h * h) p.px(x, y, y > G - 10 ? P2 : P1);
  for (let k = 0; k <= 26; k++) { const t = Math.PI * (1 + k / 26); p.disc(m + Math.cos(t) * (h + 4), 160 + Math.sin(t) * (h + 4), 3.6, k % 4 ? B2 : P4); }
  for (let x = a + 5; x < b; x += 9) for (let y = 138; y < G - 3; y++) if (y > 160 || (x - m) ** 2 + (y - 160) ** 2 < h * h) { p.px(x, y, B2); p.px(x + 1, y, B1); } for (let y = 150; y < G - 6; y += 13) for (let x = a + 2; x < b - 2; x++) if (y > 160 || (x - m) ** 2 + (y - 160) ** 2 < h * h) p.px(x, y, B1);
  for (const [x, c, d] of [[2244, A2, A1], [2352, A2, A1]]) { p.rect(x - 2, 76, 20, 2, W4); for (let j = 0; j < 46; j++) for (let i = 0; i < 16; i++) if (j < 40 || Math.abs(i - 8) > j - 40) p.px(x + i, 78 + j, i > 12 ? d : i % 8 === 0 ? d : c); for (let k = 0; k < 7; k++) { const q = Math.PI * 2 * k / 7; p.rect(x + 7 + Math.cos(q) * 5, 96 + Math.sin(q) * 5, 2, 2, B5); } } // sedm brodů na praporu
  for (const x of [2262, 2368]) { p.rect(x, 140, 4, 14, P1); p.rect(x - 1, 154, 6, 2, B3); } ivy(p, 2392, G, 120, 12, 6);
  const d = 2376; p.disc(d, 189, 14, P4); p.disc(d, 190, 12.5, B2); p.rect(d - 14, 189, 28, G - 189, P4); p.rect(d - 13, 189, 26, G - 189, B2); for (let y = 194; y < G; y += 9) { p.rect(d - 13, y, 26, 1, P3); } p.rect(d - 12, 188, 2, G - 188, B3);   // branka pro pěší: tudy se chodí za zeď
  for (let y = 180; y < G; y++) for (let i = -9; i <= 9; i++) if (y > 189 || i * i + (y - 189) ** 2 < 84) p.px(d + i, y, i === -9 || i === 9 ? P1 : (i + 9) % 6 === 0 ? W1 : (i + 9) % 6 === 1 ? W4 : W3); for (const y of [194, 212]) { p.rect(d - 8, y, 17, 2, B1); p.px(d - 6, y, B4); } p.disc(d + 5, 205, 1.6, B4); p.rect(d - 14, G - 2, 28, 2, B3); p.rect(d + 11, 168, 3, 9, P1); p.rect(d + 10, 166, 5, 2, B3);
}
/** Studna: zídka, rumpál, stříška. Kbelík kreslí hra. */
export function drawWell(put, x, t, pull = 0) {
  const box = (a, b, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + a + i, b + j, c); };
  for (const a of [-17, 13]) { box(a, 164, 4, 44, W3); box(a, 164, 1, 44, W5); box(a + 3, 164, 1, 44, P1); }
  box(-18, 178, 36, 4, W2); box(-18, 178, 36, 1, W4); for (let i = 0; i < 6; i++) box(-8 + i * 3, 177, 2, 6, i & 1 ? W5 : B3);
  const a = pull * 14 + Math.sin(t * .7) * .1; for (let i = 0; i < 7; i++) put(x + 19 + Math.sin(a) * i, 180 + Math.cos(a) * i, B2);
  const by = 190 + Math.sin(Math.min(1, pull) * Math.PI) * 18; for (let y = 182; y < by; y++) put(x + 1, y, B3); if (by < 204) { box(-3, Math.round(by), 9, 8, W3); box(-3, Math.round(by), 9, 1, W5); box(-3, Math.round(by) + 4, 9, 1, B1); }
  for (let j = 0; j < 20; j++) { const w = 21 + (j < 4 ? 2 : 0); for (let i = -w; i < w; i++) { const row = j - 4 >> 2, k = (i + 40 + (row & 1) * 5) % 11; put(x + i, 204 + j, j < 4 ? (j === 0 ? V6 : j === 3 ? V1 : V4) : k === 0 || (j - 4) % 4 === 3 ? V1 : i < -13 ? V4 : i > 12 ? V2 : V3); } }
  for (let j = 0; j < 14; j++) { const w = 9 + j * 1.15; for (let i = Math.round(-w); i <= w; i++) put(x + i, 152 + j, j === 0 ? S4 : j === 13 ? P1 : (i + 40 + (j >> 2) * 3) % 8 === 0 || j % 4 === 3 ? P2 : i < 0 ? S2 : S1); }
}
export function drawWheel(put, a) { // vodní kolo: osm lopatek, mokré dřevo
  const { x, y, r } = TOWN.wheel;
  for (let k = 0; k < 200; k++) { const q = k / 200 * Math.PI * 2; for (const [o, c] of [[0, W4], [1, W3], [2, W2], [3, P1], [9, W3], [10, W2]]) put(x + Math.cos(q) * (r - o), y + Math.sin(q) * (r - o), c); }
  for (let k = 0; k < 12; k++) { const q = a + k / 12 * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); for (let i = k % 2 ? r - 10 : 4; i < r + 4; i++) { put(x + c * i, y + s * i, k % 2 ? W2 : W3); put(x + c * i - s, y + s * i + c, P1); } for (let i = -5; i <= 5; i++) put(x + c * (r + 2) - s * i, y + s * (r + 2) + c * i, s > 0 ? V4 : W5); }
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 18) put(x + i, y + j, i + j < -2 ? B3 : B1);
}
export const TOWN_PUDDLES = [[300, 240, 70, 8], [700, 246, 80, 8], [1010, 236, 60, 7], [1790, 238, 84, 9], [2150, 246, 90, 8]];
export function buildTownGround() {
  const p = new Pix(W, 270), r = rng(78), [ra, rb] = TOWN.river, [ba, bb] = TOWN.bridge;
  for (let x = 0; x < W; x++) for (let y = G; y < 270; y++) { const n = Math.sin(x * .031 + y * .2) + Math.sin(x * .083 - y * .33) * .6 + Math.sin(x * .011) * .8, d = y - G; p.px(x, y, d < 2 ? W4 : d < 5 ? W3 : n > 1.35 ? W3 : n < -1.3 || d > 38 + n * 3 ? P2 : W2); }
  for (let i = 0; i < 900; i++) { const x = r() * W, y = G + 5 + r() * 40, k = r(); if (k > .9) { p.rect(x, y, 5, 3, W1); p.rect(x, y, 4, 1, B1); } else p.rect(x, y, 2 + r() * 5, 1, k > .5 ? W3 : W1); }
  const paved = (x, y) => { const e = Math.sin(y * .7) * 5 + Math.sin(y * .23) * 7; return x > 492 + e && x < 1340 || x > 1786 + e; };
  for (let row = 0, y = G; y < 270; row++) { const h = 4 + row, wd = 10 + row * 3; for (let x = -(r() * wd); x < W; x += wd + (r() * 5 | 0)) { const k = r(), c = k > .8 ? B2 : k > .3 ? B1 : P4, w = wd - 1 + (r() * 3 | 0); if (paved(x, y) && paved(x + w, y)) { for (let j = 0; j <= h; j++) for (let i = -1; i <= w; i++) p.px(x + i, y + j, P2); p.rect(x + 1, y, w - 2, h, c); p.rect(x, y + 1, w, h - 2, c); if (r() > .45) p.line(x + 2, y, x + w * .6, y, k > .8 ? B4 : k > .3 ? B2 : P5); } } y += h + 1; }
  for (let x = 484; x < W; x++) if (paved(x, G) && x % 23 > 2) p.px(x, G, B3);
  // řeka a most
  for (let x = ra; x < rb; x++) for (let y = G; y < 270; y++) { const e = Math.min(x - ra, rb - x) - Math.sin(y * .4) * 3 - (270 - y) * .16; p.px(x, y, e > 0 ? WATER_PX : e > -3 ? V1 : V2); }
  for (let x = ba; x < bb; x++) { const k = (x - ba) / (bb - ba), arch = 13 - Math.sin(k * Math.PI) * 5; for (let j = 0; j < arch; j++) { const plank = (x - ba) % 9; p.px(x, G + j, j < 5 ? plank === 0 ? P1 : j === 0 ? W5 : j === 4 ? W2 : (x - ba) / 9 % 3 < 1 ? W3 : W4 : j === 5 ? P1 : j > arch - 2 ? P1 : j === 6 ? W3 : W2); } }
  for (const x of [1392, 1448, 1504]) { p.rect(x - 4, G + 9, 9, 22, W2); p.rect(x - 4, G + 9, 2, 22, W4); p.rect(x + 4, G + 9, 1, 22, P1); p.rect(x - 4, G + 24, 9, 7, V2); }
  for (const [cx, cy, w, h] of TOWN_PUDDLES) for (let j = -h; j <= h; j++) for (let i = -w / 2; i <= w / 2; i++) { const e = (i / (w / 2)) ** 2 + (j / h) ** 2 + .16 * Math.sin(i * .23 + cx) + .1 * Math.sin(j * 1.3 + i * .1); if (e < .95) p.px(cx + i, cy + j, WATER_PX); else if (e < 1.14 && j < 0) p.px(cx + i, cy + j, P2); }
  return p;
}
/** Zábradlí mostu a pult stánku. Zábradlí je za lidmi. */
export function buildTownNear() {
  const p = new Pix(W, 270), [a, b] = TOWN.bridge;
  for (let x = a + 4; x < b; x += 26) { p.rect(x, G - 24, 4, 24, W3); p.rect(x, G - 24, 1, 24, W5); p.rect(x + 3, G - 24, 1, 24, P1); p.rect(x - 1, G - 26, 6, 2, W5); }
  for (let x = a; x < b; x++) { const s = Math.round(Math.sin((x - a) % 26 / 26 * Math.PI) * 2); p.px(x, G - 21 + s, W5); p.px(x, G - 20 + s, W3); p.px(x, G - 10 + s, W4); p.px(x, G - 9 + s, W2); }
  for (const [n, q] of TOWN.awnings.entries()) { if (n > 1) continue; const x = q.x + 4, w = q.w - 8, y = 200; // pult se zbožím
    p.rect(x, y, w, 4, W4); p.rect(x, y, w, 1, W5); p.rect(x, y + 4, w, 1, P1); p.rect(x + 3, y + 5, w - 6, 19, W2); for (let i = 3; i < w - 6; i += 9) p.rect(x + i, y + 5, 1, 19, W1);
    for (let i = 0; i < (w - 6) / 13 | 0; i++) { const bx = x + 3 + i * 13; if (n === 0) { p.poly([[bx, y - 6], [bx + 12, y - 6], [bx + 10, y], [bx + 2, y]], W3); p.line(bx, y - 6, bx + 12, y - 6, W5); for (let k = 0; k < 5; k++) { const c = [P5, V4, W5, S2, B4][i % 5]; p.disc(bx + 2 + k * 2.3, y - 8 - (k & 1) * 2, 2, c); p.px(bx + 1 + k * 2.3, y - 9 - (k & 1) * 2, [D1, V6, S4, S3, B5][i % 5]); } } else { p.limb(bx + 1, y - 3, bx + 9, y - 4, 1.4, 2.4, i & 1 ? A2 : B2); p.line(bx + 2, y - 5, bx + 9, y - 6, A4); p.poly([[bx - 1, y - 6], [bx + 2, y - 3], [bx - 1, y - 1]], A1); p.px(bx + 10, y - 5, P1); } } }
  return p;
}
