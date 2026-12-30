// Cechovní dům starých převozníků: loď u stropu, vesla na zdi, stůl s papíry. Stavba vrací Pix, hýbe se jen oheň a lidé (game/guild/hall.js).
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { barrel, crate, stones } from './scenes/paint.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, D2 } = C;
export const HALL = { w: 720, h: 271, ground: 216, door: 36, window: 104, table: 270, hearth: 402, keeper: 505, map: 208, homes: [316, 340, 364, 436, 466, 560, 620, 158], sick: [648, 676, 704], oars: [298, 322, 346, 456, 582, 606, 630, 654, 678, 702, 530],
  gear: { prapor: 142, zvonek: 560, kotel: 402, panak: 588, postele: 672 }, lamps: [[208, 82], [462, 82], [628, 82]] };
const G = HALL.ground, WD = HALL.w + 1;

export function buildHall() {
  const p = new Pix(WD, 271), r = rng(41);
  // stěna z lodních prken: široká, ohnutá, dehtem spojená
  for (let y = 24, k = 0; y < G; k++) { const h = 13 + k % 3; p.rect(0, y, WD, h, k % 3 ? V2 : V1); p.rect(0, y, WD, 1, k % 3 ? V3 : V2); p.rect(0, y + h - 1, WD, 1, P2); for (let x = (k * 97) % 130; x < WD; x += 110 + (k * 31) % 50) { p.rect(x, y, 1, h, P2); p.px(x - 3, y + 4, B1); p.px(x + 3, y + 4, B1); } for (let i = 0; i < 26; i++) p.rect(r() * WD, y + 2 + r() * (h - 4), 3 + r() * 10, 1, r() > .55 ? V3 : V1); y += h; }
  p.rect(0, 0, WD, 30, P1); for (let x = 0; x < WD; x += 46) { p.rect(x, 0, 9, 30, P2); p.rect(x, 0, 1, 30, P3); }
  for (let x = 0; x < WD; x++) { const s = Math.round(Math.sin(x * .012) * 2); p.rect(x, 28 + s, 1, 8, W1); p.px(x, 28 + s, W3); p.px(x, 36 + s, P1); }
  for (const x of [72, 256, 366, 548]) { for (let y = 36; y < G; y++) { const o = Math.round(Math.sin(y * .04 + x)); p.rect(x + o, y, 9, 1, W2); p.px(x + o, y, W4); p.px(x + o + 1, y, W3); p.px(x + o + 8, y, P2); } p.line(x + 8, 58, x + 28, 37, W1, 4); p.line(x, 58, x - 20, 37, W1, 4); for (const y of [120, 124, 128]) p.rect(x - 1, y, 11, 2, W5); p.rect(x - 1, 130, 11, 1, W2); }
  // podlaha
  p.rect(0, G, WD, 55, W1); for (let y = G + 1, k = 0; y < 270; y += 8 + k, k++) { p.rect(0, y, WD, 7 + k, W2); p.rect(0, y, WD, 1, W3); for (let x = (k * 53) % 70; x < WD; x += 76 + (k * 17) % 20) p.rect(x, y, 1, 7 + k, W1); }
  for (let i = 0; i < 120; i++) p.rect(r() * WD, G + 3 + r() * 46, 2 + r() * 5, 1, i % 3 ? W1 : W3); p.rect(0, G - 5, WD, 5, W1); p.rect(0, G - 5, WD, 1, W3);
  // dveře a okno na řeku
  const d = HALL.door; p.rect(d - 23, 128, 46, G - 128, P1); p.rect(d - 20, 131, 40, G - 131, W3); for (let x = d - 20; x < d + 20; x += 8) { p.rect(x, 131, 1, G - 131, W1); p.rect(x + 1, 131, 1, G - 131, W4); } p.rect(d - 20, 146, 40, 3, B1); p.rect(d - 20, 194, 40, 3, B1); p.disc(d + 14, 176, 2, B3); p.rect(d - 20, G - 2, 40, 2, D2);
  const w = HALL.window; p.disc(w, 116, 19, W1); p.disc(w, 116, 17, W4); p.disc(w, 116, 14.4, P1); p.disc(w, 116, 13.4, A3); for (let y = 118; y < 130; y++) for (let x = w - 13; x < w + 14; x++) if ((x - w) ** 2 + (y - 116) ** 2 < 180) p.px(x, y, (x + y * 3) % 7 ? A2 : A3); p.rect(w - 13, 115, 27, 2, W2); p.rect(w - 1, 103, 2, 27, W2);   // kulaté okno z lodi
  // loď u stropu, zavěšená na lanech
  for (const x of [284, 438]) { p.line(x, 36, x, 52, W5); p.line(x + 1, 36, x + 1, 52, W3); }
  const boat = (o, c) => p.poly([[226 + o, 46 + o], [246, 54 + o], [476, 54 + o], [502 - o, 43 + o], [482 - o, 70 - o], [452, 80 - o], [274, 80 - o], [244 + o, 70 - o]], c);
  boat(-1, P1); boat(0, W2); for (let j = 0; j < 4; j++) { const y = 57 + j * 6; p.line(240 + j * 7, y, 490 - j * 8, y, j & 1 ? W3 : W4); p.line(240 + j * 7, y + 1, 490 - j * 8, y + 1, W1); } p.line(246, 53, 476, 53, W5); p.line(227, 45, 246, 53, W5); p.line(476, 53, 501, 43, W5); p.line(272, 80, 454, 80, W1, 2); for (let x = 262; x < 470; x += 26) p.line(x, 55, x + 3, 78, W1); p.rect(462, 60, 14, 5, B3); p.rect(463, 62, 12, 1, B1);
  // krb
  const h = HALL.hearth; p.poly([[h - 18, 82], [h + 18, 82], [h + 30, 146], [h - 30, 146]], V1); stones(p, h - 20, h + 20, 84, 144, 23, [P2, V1, V2], .4); stones(p, h - 32, h + 32, 146, G, 9, [P2, V2, V3], .5); p.rect(h - 36, 142, 72, 5, W4); p.rect(h - 36, 142, 72, 1, W5); p.rect(h - 36, 147, 72, 1, P1);
  p.poly([[h - 22, G], [h - 22, 170], [h - 14, 160], [h + 14, 160], [h + 22, 170], [h + 22, G]], P1); p.rect(h - 24, G - 4, 48, 4, B1); for (const [x, c, k] of [[h - 28, B3, 6], [h - 18, A2, 8], [h + 16, W5, 7]]) { p.rect(x, 142 - k, 5, k, c); p.rect(x + 4, 142 - k, 1, k, P3); }
  // kout Vydry: police s knihami přívozu, svitky a sudy
  for (const y of [106, 128]) { p.rect(486, y, 56, 3, W3); p.rect(486, y, 56, 1, W5); p.rect(486, y + 3, 56, 1, P1); for (let i = 0; i < 9; i++) { const k = 9 + i * 5 % 6; p.rect(488 + i * 6, y - k, 5, k, [W2, A1, V3, P4, W4][(i + y) % 5]); p.rect(488 + i * 6, y - k, 1, k, [W4, A2, V4, P5, W5][(i + y) % 5]); } }
  drawHide(p, HALL.map, 62, r);
  barrel(p, 92, G - 24); crate(p, 112, G - 17, 16);
  return p;
}

/** Lovecká mapa na zdi: vydělaná kůže napnutá na rámu, vypálené cesty a zapíchnuté nože tam, kam se zrovna chodí. */
function drawHide(p, x, y, r) {
  const w = 34, h = 62; for (const [a, b, c, d] of [[x - w - 5, y - 6, 3, h + 40], [x + w + 3, y - 6, 3, h + 40]]) { p.rect(a, b, c, d, W3); p.rect(a, b, 1, d, W5); p.rect(a + c, b, 1, d, P1); } p.rect(x - w - 8, y - 6, w * 2 + 17, 4, W3); p.rect(x - w - 8, y - 6, w * 2 + 17, 1, W5); p.rect(x - w - 8, y + h + 18, w * 2 + 17, 4, W2);
  p.poly([[x - w + 2, y], [x - 12, y + 4], [x, y + 1], [x + 14, y + 4], [x + w - 1, y], [x + w - 6, y + 22], [x + w, y + 46], [x + w - 4, y + h + 12], [x + 10, y + h + 6], [x - 8, y + h + 11], [x - w, y + h + 10], [x - w + 5, y + 40], [x - w, y + 18]], W5); for (let i = 0; i < 90; i++) p.over(x - w + r() * w * 2, y + 2 + r() * (h + 4), i % 4 ? W4 : B5);
  for (const [i, j] of [[-w + 2, 2], [w - 1, 2], [-w, h + 10], [w - 4, h + 12], [-w, 20], [w - 5, 24]]) { const e = i < 0 ? x - w - 4 : x + w + 4; p.line(x + i, y + j, e, y + j - 2, W2); }
  p.line(x - 24, y + 36, x - 8, y + 30, W1); p.line(x - 8, y + 30, x + 12, y + 20, W1); p.line(x - 8, y + 30, x + 4, y + 52, W1); p.line(x + 12, y + 20, x + 26, y + 34, W1); p.rect(x - 28, y + 30, 7, 8, W1); p.rect(x - 26, y + 27, 3, 3, W1);
  for (const [i, j] of [[8, 18], [12, 14], [16, 18]]) p.poly([[x + i - 4, y + j + 4], [x + i, y + j - 5], [x + i + 4, y + j + 4]], V2); p.poly([[x - 4, y + 58], [x + 4, y + 44], [x + 12, y + 58]], B1); p.disc(x + 26, y + 36, 4, P2); p.px(x + 25, y + 36, F3); p.px(x + 28, y + 36, F3);
  for (const [i, j, c] of [[10, 12, B4], [3, 46, B4]]) { p.line(x + i, y + j, x + i + 5, y + j - 9, c); p.line(x + i + 5, y + j - 9, x + i + 7, y + j - 13, W1, 2); }
}

/** Stůl a pultík stojí před lidmi za nimi. */
export function buildHallFront() {
  const p = new Pix(WD, 271), t = HALL.table; p.poly([[t - 46, G - 23], [t + 46, G - 23], [t + 50, G - 17], [t - 50, G - 17]], W4); p.line(t - 46, G - 23, t + 46, G - 23, W5); p.rect(t - 50, G - 17, 101, 3, W3); p.rect(t - 50, G - 14, 101, 1, P1);
  for (const x of [t - 42, t + 36]) { p.rect(x, G - 13, 6, 14, W2); p.rect(x, G - 13, 1, 14, W4); p.rect(x + 6, G - 13, 1, 14, P1); } p.line(t - 38, G - 4, t + 38, G - 9, W1, 2);
  for (const [x, k] of [[t - 34, 0], [t - 14, 1], [t + 8, 0]]) { p.poly([[x, G - 21], [x + 13, G - 22], [x + 15, G - 18], [x + 1, G - 18]], k ? B3 : B4); p.line(x + 2, G - 20, x + 11, G - 21, B2); } p.rect(t + 29, G - 28, 5, 6, B1); p.rect(t + 29, G - 28, 2, 6, B3); p.line(t + 31, G - 29, t + 36, G - 36, B5);
  return p;
}
/** Veslo na zdi: každý člen má svoje s barevným pruhem. broken = už se nevrátí, old = zbylo po převoznících. */
export function drawOar(easel, x, { broken = false, old = false, i = 0 } = {}) {
  const X = easel.wx(x), y = 90, c = broken ? [P1, P2, P3] : old ? [P2, W1, W2] : [W1, W4, W5], put = (a, b, w, h, q) => easel.box(X + a, b, w, h, q, 1); if (X < -10 || X > 490) return;
  put(-3, y - 1, 7, 26, P1); put(-2, y, 5, 24, c[1]); put(-2, y, 1, 24, c[2]); put(2, y, 1, 24, c[0]); if (!broken && !old) { put(-2, y + 5 + i % 3 * 3, 5, 3, [A2, B5, V4, F2, P5][i % 5]); }
  const end = broken ? y + 46 : y + 66; put(-1, y + 24, 3, end - y - 24, c[0]); put(-1, y + 24, 1, end - y - 24, c[2]); if (broken) { easel.seg(X - 1, end, X + 2, end + 3, c[1], 1); easel.seg(X - 3, y + 34, X + 4, y + 30, B2, 1); } else put(-2, end, 5, 2, c[1]);
  put(-5, y + 28, 3, 2, B1); put(3, y + 28, 3, 2, B1);
}

const pad = new Pix(96, 96), ox = 48, oy = 90;
const GEAR = {
  prapor(p, t) { p.rect(ox - 17, 8, 36, 3, W3); p.rect(ox - 17, 8, 36, 1, W5); for (let j = 0; j < 44; j++) { const s = Math.round(Math.sin(j * .13 - t * 1.4) * j * .04), cut = j > 34 ? (j - 34) : 0; for (let i = 0; i < 28; i++) if (Math.abs(i - 13.5) > cut) p.px(ox - 13 + i + s, 11 + j, i < 3 || i > 24 ? W5 : (i + s) % 9 < 2 ? A1 : A2); } p.line(ox - 1, 18, ox - 1, 40, B5, 2); p.rect(ox - 4, 18, 7, 9, B4); p.line(ox - 8, 33, ox + 6, 33, B4); },
  zvonek(p, t) { p.rect(ox - 1, 10, 12, 3, B1); p.rect(ox + 9, 10, 2, 10, B1); const s = Math.round(Math.sin(t * 1.6)); p.line(ox, 13, ox + s, 17, W5); p.poly([[ox - 3 + s, 17], [ox + 3 + s, 17], [ox + 5 + s, 26], [ox - 5 + s, 26]], W5); p.line(ox - 3 + s, 18, ox - 4 + s, 25, F4); p.rect(ox - 6 + s, 26, 13, 2, W4); p.disc(ox + s, 29, 1.6, W2); p.line(ox + s, 31, ox + s * 2, 52, W4); p.disc(ox + s * 2, 53, 2, F1); },
  kotel(p) { p.line(ox, 32, ox, 52, B1, 2); p.poly([[ox - 13, 52], [ox + 13, 52], [ox + 14, 62], [ox + 8, 71], [ox - 8, 71], [ox - 14, 62]], P2); p.line(ox - 11, 56, ox - 9, 66, P4); p.rect(ox - 15, 51, 31, 3, B1); p.rect(ox - 15, 51, 31, 1, B3); },
  panak(p) { p.rect(ox - 2, 48, 5, 42, W2); p.rect(ox - 2, 48, 1, 42, W4); p.rect(ox - 12, 87, 25, 3, W1); p.poly([[ox - 8, 52], [ox + 8, 52], [ox + 6, 76], [ox - 6, 76]], W5); for (let y = 55; y < 76; y += 5) p.line(ox - 7, y, ox + 7, y + 1, W3); p.disc(ox, 45, 6, W5); p.rect(ox - 6, 48, 12, 2, W3); p.px(ox - 2, 44, P1); p.px(ox + 3, 44, P1); p.rect(ox - 20, 56, 41, 3, W3); p.rect(ox - 20, 56, 41, 1, W4); p.disc(ox + 1, 63, 4, F1); p.disc(ox + 1, 63, 2, B5); },
  postele(p) { p.rect(ox - 44, 78, 88, 5, W3); p.rect(ox - 44, 78, 88, 1, W5); for (const x of [ox - 44, ox - 2, ox + 40]) { p.rect(x, 62, 4, 28, W2); p.rect(x, 62, 1, 28, W4); } p.poly([[ox - 39, 73], [ox + 38, 73], [ox + 40, 78], [ox - 40, 78]], B4); p.rect(ox - 38, 70, 12, 4, B5); p.rect(ox + 4, 70, 12, 4, B5); p.rect(ox - 22, 71, 20, 7, A1); p.rect(ox + 19, 71, 21, 7, V3); p.rect(ox - 22, 71, 20, 1, A2); p.rect(ox + 19, 71, 21, 1, V4); },
};
/** Vybavení. Co cech ještě nemá, je na zdi jen naznačené křídou. */
export function drawGear(easel, id, t, own, near) {
  const X = Math.round(easel.wx(HALL.gear[id])) - ox, high = id === 'prapor' || id === 'zvonek', Y = (high ? 78 : G - 89); if (X < -96 || X > 481) return; pad.clear(); GEAR[id](pad, own ? t : 0); if (own) { pad.outline(P1); return easel.blit(pad, X, Y, { depth: 1 }); }
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (pad.get(x, y) && (!pad.get(x - 1, y) || !pad.get(x + 1, y) || !pad.get(x, y - 1) || !pad.get(x, y + 1)) && (near || (x * 3 + y * 5) % 7)) easel.put(X + x, Y + y, near ? B5 : B3, 3);
}

// --- stůl shora ---
export const DESK = { top: 14, papers: 26, figures: 236, seal: 442 };
export function buildDesk() {
  const p = new Pix(481, 271), r = rng(7); for (let y = 0, k = 0; y < 271; k++) { const h = 30 + k * 5 % 9; p.rect(0, y, 481, h, k % 2 ? W2 : W1); p.rect(0, y, 481, 1, W3); p.rect(0, y + h - 1, 481, 1, P1); for (let i = 0; i < 60; i++) { const x = r() * 481, q = y + 3 + r() * (h - 6); p.rect(x, q, 6 + r() * 30, 1, r() > .6 ? W3 : k % 2 ? W1 : P2); } y += h; }
  for (const [x, y, s] of [[88, 132, 9], [404, 150, 11]]) for (let a = 0; a < 6.3; a += .05) p.px(x + Math.cos(a) * s, y + Math.sin(a) * s * .9, r() > .3 ? W1 : P2);   // kola od hrnků
  p.line(300, 119, 322, 124, P1); p.line(301, 120, 321, 125, W3); p.rect(0, 244, 481, 27, P1); p.rect(0, 243, 481, 2, W4); p.rect(0, 245, 481, 7, W2); p.rect(0, 251, 481, 1, W1);
  return p;
}
const paper = new Pix(100, 100), ICON = {
  krysa(p, x, y) { p.disc(x, y + 1, 6, B1); p.disc(x + 7, y - 1, 3.6, B2); p.disc(x + 5, y - 5, 2, B2); p.line(x - 6, y + 3, x - 14, y - 2, B2); p.px(x + 9, y - 2, P1); p.rect(x + 1, y - 9, 9, 2, P1); p.rect(x + 3, y - 13, 5, 4, P1); },
  kocka(p, x, y) { p.disc(x, y + 1, 7, P2); p.poly([[x - 6, y - 2], [x - 6, y - 10], [x - 1, y - 5]], P2); p.poly([[x + 6, y - 2], [x + 6, y - 10], [x + 1, y - 5]], P2); p.px(x - 3, y, F3); p.px(x + 3, y, F3); p.poly([[x - 5, y - 9], [x - 4, y - 14], [x - 1, y - 11], [x + 1, y - 15], [x + 3, y - 11], [x + 6, y - 14], [x + 6, y - 9]], W5); },
  mince(p, x, y) { p.rect(x - 9, y - 2, 6, 9, W2); p.rect(x - 9, y + 4, 12, 4, W2); p.rect(x - 9, y - 3, 6, 2, W4); p.disc(x + 7, y - 4, 4, W4); p.disc(x + 7, y - 4, 2.4, F3); },
  lucerna(p, x, y) { p.rect(x - 4, y - 5, 9, 12, B1); p.rect(x - 2, y - 3, 5, 8, F3); p.px(x, y + 1, F4); p.line(x - 3, y - 6, x, y - 11, B1); p.line(x + 3, y - 6, x, y - 11, B1); p.rect(x - 5, y + 6, 11, 2, P2); },
  dopis(p, x, y) { p.rect(x - 11, y - 6, 22, 14, B5); p.line(x - 11, y - 6, x, y + 2, B2); p.line(x + 10, y - 6, x, y + 2, B2); p.disc(x, y + 2, 3, F1); },
  plot(p, x, y) { for (const i of [-10, -4, 2, 8]) { p.rect(x + i, y - 5, 4, 13, W3); p.px(x + i + 1, y - 6, W3); } p.rect(x - 12, y - 1, 26, 2, W2); p.disc(x + 4, y - 11, 3, V4); p.rect(x + 4, y - 15, 1, 2, W1); },
  vlk(p, x, y) { p.poly([[x - 9, y - 9], [x - 4, y - 5], [x + 4, y - 5], [x + 9, y - 9], [x + 8, y + 1], [x, y + 9], [x - 8, y + 1]], B1); p.poly([[x - 3, y], [x + 3, y], [x, y + 8]], B3); p.px(x - 4, y - 1, F3); p.px(x + 4, y - 1, F3); p.rect(x - 1, y + 6, 3, 2, P1); },
  stopa(p, x, y) { for (const [i, j] of [[-7, 4], [3, -4]]) { p.disc(x + i, y + j, 3, W2); p.disc(x + i + 1, y + j + 5, 2, W2); } },
  sud(p, x, y) { p.rect(x - 7, y - 8, 14, 17, W3); p.rect(x - 8, y - 4, 16, 9, W3); p.rect(x - 7, y - 5, 14, 2, B1); p.rect(x - 7, y + 4, 14, 2, B1); p.line(x - 4, y - 7, x - 4, y + 7, W4); },
  vuz(p, x, y) { p.poly([[x - 12, y + 2], [x - 10, y - 9], [x + 8, y - 9], [x + 11, y + 2]], V4); p.line(x - 4, y - 9, x - 5, y + 2, B2); p.line(x + 3, y - 9, x + 4, y + 2, B2); p.rect(x - 13, y + 2, 26, 3, W3); for (const i of [-7, 7]) { p.disc(x + i, y + 6, 4, W1); p.disc(x + i, y + 6, 2, W4); } },
  vahy(p, x, y) { p.line(x, y - 10, x, y + 8, W2, 2); p.line(x - 10, y - 6, x + 10, y - 9, W2); p.rect(x - 5, y + 7, 11, 2, W2); for (const [i, j] of [[-10, -1], [9, -4]]) { p.line(x + i, y + j - 5, x + i - 3, y + j + 1, B1); p.line(x + i, y + j - 5, x + i + 3, y + j + 1, B1); p.rect(x + i - 4, y + j + 1, 9, 2, W4); } },
  krumpac(p, x, y) { p.line(x - 7, y + 8, x + 4, y - 5, W3, 2); p.line(x - 5, y - 8, x + 3, y - 7, B1, 2); p.line(x + 3, y - 7, x + 9, y + 2, B1, 2); p.disc(x + 8, y + 7, 2.4, F2); },
  maska(p, x, y) { p.poly([[x - 10, y - 6], [x + 10, y - 6], [x + 8, y + 3], [x + 2, y + 2], [x, y], [x - 2, y + 2], [x - 8, y + 3]], P2); p.rect(x - 6, y - 3, 4, 2, B5); p.rect(x + 3, y - 3, 4, 2, B5); p.line(x - 10, y - 5, x - 15, y - 1, P2); p.line(x + 10, y - 5, x + 15, y - 1, P2); },
  zub(p, x, y) { p.disc(x, y - 1, 8, V3); p.poly([[x - 7, y - 3], [x - 15, y - 7], [x - 7, y + 2]], V3); p.poly([[x + 7, y - 3], [x + 15, y - 7], [x + 7, y + 2]], V3); p.rect(x - 4, y - 3, 2, 2, F3); p.rect(x + 3, y - 3, 2, 2, F3); p.rect(x - 4, y + 3, 9, 1, P1); p.rect(x - 3, y + 2, 2, 3, B5); p.rect(x + 3, y + 2, 2, 3, B5); },
  provaz(p, x, y) { for (let a = 0; a < 6.3; a += .08) { p.px(x + Math.cos(a) * 7, y + Math.sin(a) * 6, W4); p.px(x + Math.cos(a) * 6, y + Math.sin(a) * 5, W3); } p.line(x + 5, y + 3, x + 12, y + 9, W4, 2); p.line(x - 2, y - 7, x + 3, y - 4, W2, 2); },
  strom(p, x, y) { p.line(x, y + 9, x, y - 6, W1, 3); p.line(x, y - 1, x - 8, y - 9, W1, 2); p.line(x, y - 3, x + 8, y - 10, W1, 2); p.line(x - 5, y - 6, x - 10, y - 5, W1); p.rect(x - 2, y - 2, 1, 2, F3); p.rect(x + 2, y - 2, 1, 2, F3); p.rect(x - 1, y + 2, 3, 2, P1); },
  vez(p, x, y) { p.rect(x - 6, y - 7, 13, 16, B1); p.rect(x - 8, y - 11, 4, 5, B1); p.rect(x - 1, y - 11, 4, 5, B1); p.rect(x + 5, y - 11, 4, 5, B1); p.rect(x - 1, y + 3, 4, 6, P1); p.rect(x - 1, y - 4, 3, 4, F2); p.line(x - 6, y - 6, x - 6, y + 8, B2); },
};
ICON.drap = (p, x, y) => { for (const i of [-8, 0, 8]) { p.poly([[x + i + 2, y - 10], [x + i + 5, y - 9], [x + i - 3, y + 10]], P3); p.line(x + i + 3, y - 9, x + i - 3, y + 9, F1); } };
ICON.medved = (p, x, y) => { p.disc(x, y, 8, W2); p.disc(x - 7, y - 7, 3, W2); p.disc(x + 7, y - 7, 3, W2); p.disc(x, y + 3, 4, W4); p.rect(x - 1, y + 1, 3, 2, P1); p.px(x - 4, y - 2, P1); p.px(x + 4, y - 2, P1); };
ICON.sliz = (p, x, y) => { p.poly([[x - 11, y + 8], [x - 9, y - 1], [x - 3, y - 7], [x + 4, y - 7], [x + 10, y], [x + 11, y + 8]], A2); p.line(x - 6, y - 3, x - 1, y - 6, B5); p.rect(x - 5, y, 2, 3, P1); p.rect(x + 3, y, 2, 3, P1); p.rect(x - 11, y + 7, 23, 2, A1); };
ICON.mura = (p, x, y) => { for (const s of [-1, 1]) { p.poly([[x + s * 2, y - 2], [x + s * 13, y - 9], [x + s * 12, y + 1], [x + s * 3, y + 4]], P4); p.poly([[x + s * 2, y + 2], [x + s * 9, y + 4], [x + s * 5, y + 9]], P3); p.disc(x + s * 8, y - 4, 1.6, W5); p.line(x + s, y - 6, x + s * 5, y - 12, P2); } p.rect(x - 1, y - 6, 3, 14, P2); };
ICON.lebka = (p, x, y) => { p.disc(x, y - 3, 8, B4); p.rect(x - 5, y + 2, 11, 6, B4); p.rect(x - 5, y - 4, 4, 4, P1); p.rect(x + 2, y - 4, 4, 4, P1); p.rect(x, y + 1, 1, 2, P1); for (const i of [-3, 0, 3]) p.rect(x + i, y + 5, 1, 3, P2); p.line(x - 6, y - 7, x - 1, y - 10, B5); };
ICON.koruna = (p, x, y) => { p.disc(x, y + 4, 7, V3); p.rect(x - 4, y + 3, 2, 2, F3); p.rect(x + 3, y + 3, 2, 2, F3); p.rect(x - 9, y - 4, 19, 4, B2); p.rect(x - 9, y - 4, 19, 1, B4); p.poly([[x - 9, y - 4], [x - 9, y - 11], [x - 5, y - 6], [x, y - 13], [x + 5, y - 6], [x + 10, y - 11], [x + 10, y - 4]], W5); p.disc(x, y - 7, 1.5, F3); };
/** Obrázek zakázky do cizího Pixu. */
export const icon = (p, id, x, y) => (ICON[id] ?? ICON.dopis)(p, x, y);
export const ICONS = Object.keys(ICON);
/** Papír se zakázkou. Každý je jinak utržený a leží trochu našikmo. sel = zvednutý, stav: null | 'venku'. */
export function drawJob(easel, x, y, { icon, seed = 0, grim = false, out = false, w = 86, h = 88 }) {
  const p = paper; p.clear(); const c = out ? [B1, B2, B2] : grim ? [B2, B3, B4] : [B3, B4, B5], tear = i => Math.round(Math.sin(i * 1.3 + seed * 5) + Math.sin(i * .47 + seed)), lean = (seed % 3 - 1) * .045;
  for (let j = 0; j < h; j++) { const s = Math.round((j - h / 2) * lean) + 5, a = j % 5 ? 0 : seed % 2; for (let i = a; i < w; i++) if (j > tear(i) && j < h - 2 + tear(i + 40)) p.px(i + s, j + 3, i < 2 || j < tear(i) + 2 ? c[2] : i > w - 3 ? c[0] : c[1]); }
  p.line(5, h * .36, w + 3, h * .36 + 1, c[0]); (ICON[icon] ?? ICON.dopis)(p, 48, 21); p.outline(P1);
  for (let j = 0; j < 100; j++) for (let i = 0; i < 100; i++) if (p.d[j * 100 + i]) easel.put(x + i - 48 + 3, y + j + 3, P1, 1); easel.blit(p, x - 48, y, { depth: 1 });
  const nail = seed % 4; if (nail === 0) { easel.disc(x, y + 5, 2, B1, 1); easel.put(x - 1, y + 4, B4, 1); } else if (nail === 1) { easel.box(x - 34, y + 1, 9, 6, V1, 1); easel.box(x - 34, y + 1, 9, 2, V3, 1); } else if (nail === 2) { easel.seg(x + 24, y + 9, x + 38, y - 2, B3, 1); easel.seg(x + 25, y + 10, x + 39, y - 1, B1, 1); easel.disc(x + 24, y + 10, 1, W3, 1); } else { easel.disc(x + 30, y + 5, 3, W4, 1); easel.disc(x + 30, y + 5, 1, W2, 1); }
}
const WOODEN = [0, P1, P2, W1, W2, W3, W2, W2, W3, W3, W4, W5, W1, W2, W3, W4, W5, W2, W3, W4, W5, W2, W3, W4, W5, W5, W2, W4, W4, W5, W1, W2, W3, W2, W3, W4, W5, W4, W5, W2, W4];
/** Vyřezaná figurka: podstavec a člověk na něm. Bez barvy = dnes nemůže. */
export function drawFigurine(easel, x, y, art, { plain = false, notches = 0, lift = 0, on = false }) {
  const paint = (X, Y) => { for (let j = 0; j < 6; j++) { const r = Math.round(13 - Math.abs(j - 2.5) * .8); easel.box(X - r, Y + j, r * 2 + 1, 1, j === 5 ? P1 : j ? j > 3 ? W1 : W3 : W5, 1); } for (let i = 0; i < notches; i++) easel.box(X - notches * 2 + i * 4 + 1, Y + 2, 2, 2, on ? F3 : B5, 1); };
  for (let i = -12; i < 13; i++) easel.put(x + i, y + 7, P1, 1); paint(x, y - lift); const { buf, ox, oy } = art, X = x - ox, Y = y - lift - oy + 2;
  for (let j = 0; j < buf.h; j++) for (let i = 0; i < buf.w; i++) { const c = buf.d[j * buf.w + i]; if (c) easel.put(X + i, Y + j, plain ? WOODEN[c] ?? W3 : c, plain ? 1 : 4); }
}
/** Razítko cechu, kterým se výprava posílá. k = 0 stojí, 1 dopadlo. */
export function drawSeal(easel, x, y, k, ready) {
  y += Math.round(k * 10); easel.box(x - 11, y - 4, 23, 7, P1, 1); easel.box(x - 10, y - 3, 21, 5, B1, 1); easel.box(x - 10, y - 3, 21, 1, B3, 1); easel.box(x - 4, y - 18, 9, 15, P1, 1); easel.box(x - 3, y - 18, 7, 15, W3, 1); easel.box(x - 3, y - 18, 2, 15, W5, 1); easel.disc(x, y - 21, 6, P1, 1); easel.disc(x, y - 21, 5, ready ? F1 : W2, 1); easel.disc(x - 1, y - 23, 2, ready ? F2 : W4, 1);
}
