// Kresba herny pod převrácenou lodí: pohled přes stůl na Lichou. Jen barvy palety.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { ik } from '../../art/rig.js';
import { CLOTH, SKIN, current } from '../../art/look.js';
import { VW, VH } from '../easel.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, R2, R3, A1, A2 } = C;
export const FIELD_AT = { pod: [88, 200], sedm: [206, 216], nad: [324, 200] };
export const DICE_AT = [[213, 178], [256, 182]];
export const LAMP = [240, 26];
export const EDGE = x => 150 + Math.round(((x - 240) / 240) ** 2 * 16);           // zadní hrana kulatého stolu

export function buildDen() {
  const p = new Pix(VW, VH), r = rng(77);
  // trup lodi vzhůru dnem: prkna se sbíhají ke kýlu nad hlavou
  for (let y = 0; y < 190; y++) for (let x = 0; x < VW; x++) { const u = (x - 240) / 250, d = y + 26 + u * u * 74, n = Math.floor(d / 17), f = d % 17, w = Math.sin(x * .05 + n * 2.3) * 1.3; p.px(x, y, f < 1.4 + w * .3 ? P1 : f < 3 ? W2 : (x * 3 + n * 41) % 97 < 2 && f > 6 && f < 11 ? P1 : Math.sin(x * .021 * (1 + n % 3) + n) > .75 && f > 8 && f < 10 ? W1 : n % 3 ? P2 : W1); }
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) for (let y = 0; y < 180; y++) { const x = 240 + s * (28 + k * 78 + (y / 180) ** 1.7 * (26 + k * 34)); p.rect(x - 5, y, 10, 1, W2); p.px(x - 5, y, W3); p.px(x + 5, y, P1); if (y % 34 === k * 9) p.rect(x - 1, y, 3, 2, B1); }   // žebra
  p.rect(0, 0, VW, 7, W2); p.rect(0, 6, VW, 2, P1); p.rect(0, 1, VW, 1, W3);     // kýl
  // zadní roh: sudy, sítě, vesla
  for (const [x, y, s] of [[36, 118, 1], [66, 126, .8], [424, 120, 1]]) for (let j = 0; j < 46 * s; j++) { const b = Math.sin(j / (46 * s) * Math.PI) * 4, w = 13 * s + b; p.rect(x - w, y + j, w * 2, 1, j % 19 < 3 ? B1 : W2); p.rect(x - w, y + j, 3, 1, j % 19 < 3 ? B2 : W3); p.rect(x + w - 5, y + j, 5, 1, W1); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 40; j++) { const x = 398 + i * 9 + Math.sin(j * .16 + i) * 3; p.px(x, 60 + j + i, B1); p.px(462 - i * 8 - j * .2, 60 + j + i, B1); }
  p.line(92, 40, 128, 146, W3, 3); p.poly([[122, 132], [130, 130], [138, 158], [128, 160]], W3); p.line(91, 40, 127, 146, W4);
  // stůl
  for (let x = 0; x < VW; x++) { const e = EDGE(x); p.px(x, e - 1, P1); p.rect(x, e, 1, 3, W5); for (let y = e + 3; y < VH; y++) p.px(x, y, V2); p.rect(x, e + 3, 1, 1, P1); }
  for (let i = 0; i < 900; i++) { const x = r() * VW, y = EDGE(x) + 6 + r() * 110; p.rect(x, y, 1 + r() * 4, 1, i % 3 ? V1 : V3); }                // odřené sukno
  for (const [x, y, w] of [[36, 240, 17], [446, 196, 13], [330, 166, 9]]) for (let a = 0; a < 60; a++) p.px(x + Math.cos(a / 9.5) * w, y + Math.sin(a / 9.5) * w * .42, a % 7 < 5 ? V1 : V2);   // kruhy od korbelů
  // křídové kruhy: kam se sází
  for (const [id, [x, y]] of Object.entries(FIELD_AT)) { const R = id === 'sedm' ? 34 : 46; for (let a = 0; a < 400; a++) { const t = a / 400 * Math.PI * 2, o = Math.sin(t * 3 + x) * 1.4; if (Math.sin(a * 1.7 + x) > -.75) p.px(x + Math.cos(t) * (R + o), y + Math.sin(t) * (R * .42 + o), a % 3 ? B3 : B2); } }
  return p;
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
/** Kostka z kosti, 19 px; spin 0..1 ji za letu natáčí. */
export function drawDie(easel, x, y, n, spin = 0) {
  const p = new Pix(34, 34), a = spin * 1.3, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [17 + u * c - v * s, 15 + u * s + v * c];
  p.poly([at(-8, -8), at(8, -8), at(8, 8), at(-8, 8)].map(([u, v]) => [u, v + 3]), B2); p.poly([at(-8, -8), at(8, -8), at(8, 8), at(-8, 8)], B4); p.line(...at(-7, -7), ...at(6, -7), B5);
  for (const [u, v] of PIPS[n]) { const [X, Y] = at(u * 4.6, v * 4.6); p.rect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3, P1); }
  p.outline(P1); p.blit(easel.fb, Math.round(x) - 17, Math.round(y) - 17, false, 3, easel.depth);
}
/** Sloupky grošů; každý je opravdová mince, takže výši sázky jde spočítat okem. */
export function drawCoins(easel, x, y, n, { tall = 5, drop = 0 } = {}) {
  const piles = Math.ceil(n / tall);
  for (let k = 0; k < piles; k++) { const X = Math.round(x + (k - (piles - 1) / 2) * 13), Y = Math.round(y + (k % 2) * 4), m = Math.min(tall, n - k * tall);
    easel.box(X - 6, Y + 2, 14, 2, V1, 1);
    for (let i = 0; i < m; i++) { const w = i % 2, yy = Y - i * 3 - (i === m - 1 && k === piles - 1 ? drop : 0); easel.box(X - 6 + w, yy - 1, 12, 4, P1, 1); easel.box(X - 5 + w, yy, 10, 2, W4, 1); easel.box(X - 5 + w, yy, 6, 1, W5, 1); easel.put(X + 3 + w, yy + 1, W3, 1); if (i === m - 1) { easel.box(X - 5 + w, yy - 2, 10, 1, P1, 1); easel.box(X - 5 + w, yy - 1, 10, 2, W5, 1); easel.box(X - 2 + w, yy - 1, 3, 1, W3, 1); } } }
}

// ---- Lichá: vysoká, šál z rybářské sítě, vlasy sepnuté dvěma kostkami, jedno bledé oko
const lb = new Pix(190, 150), LX = 95, LY = 146;
/** look: -1 vlevo, 0 na stůl, 1 vpravo | grab 0..1 chytá za zápěstí | grin = vyhrála */
export function drawLicha({ t = 0, look = 0, talk = false, blink = false, grab = 0, grin = false, stern = false }) {
  const p = lb; p.clear(); const br = Math.sin(t * 1.3) > .2 ? 1 : 0, x = LX + look * 3, sy = 72 + br, hx = Math.round(x + look * 7), hy = 36 + br + (look ? -2 : 3);
  const arm = (hand, side) => { const s = [x + side * 25, sy + 10], k = ik(...s, ...hand, 34, 34, side); p.limb(...s, ...k, 9, 7, P3); p.limb(...k, ...hand, 7, 4.5, P3); p.limb(k[0], k[1] - 3, hand[0], hand[1] - 3, 2, 1.5, P4); for (const f of [-3, -1, 1, 3]) p.limb(hand[0] + f * .6, hand[1], hand[0] + f * 1.9 - side * 2, hand[1] + 6, 1.5, 1.1, f % 2 ? S2 : S3); p.disc(...hand, 3.6, S3); p.rect(hand[0] - 5, hand[1] - 5, 10, 2, W4); };
  // tělo
  p.poly([[x - 32, sy + 14], [x - 22, sy], [x - 7, sy - 8], [x + 7, sy - 8], [x + 22, sy], [x + 32, sy + 14], [x + 29, LY], [x - 29, LY]], P3); p.poly([[x - 32, sy + 14], [x - 22, sy], [x - 14, sy + 2], [x - 19, LY], [x - 29, LY]], P2);
  p.poly([[x - 9, sy - 8], [x + 9, sy - 8], [x + 2, sy + 30]], S2); p.poly([[x - 9, sy - 8], [x - 3, sy - 8], [x + 1, sy + 26]], S1);
  for (let i = -30; i <= 30; i += 6) { p.line(x + i, sy + 6 + Math.abs(i) * .22, x + i * .82 + 5, sy + 30, B2); p.line(x + i, sy + 6 + Math.abs(i) * .22, x + i * .82 - 5, sy + 30, B1); }       // síť místo šálu
  for (let i = -26; i <= 26; i += 9) p.disc(x + i, sy + 31, 1.8, W4);
  p.limb(x + look * 2, sy - 6, hx, hy + 18, 6, 6, S1);
  // hlava: úzká, výrazné lícní kosti
  p.poly([[hx - 14, hy - 6], [hx - 10, hy - 17], [hx + 9, hy - 17], [hx + 14, hy - 6], [hx + 12, hy + 8], [hx + 5, hy + 20], [hx - 4, hy + 20], [hx - 12, hy + 8]], S3);
  p.poly([[hx - 14, hy - 6], [hx - 10, hy - 17], [hx - 6, hy - 14], [hx - 8, hy + 6], [hx - 3, hy + 20], [hx - 4, hy + 20], [hx - 12, hy + 8]], S2); p.line(hx + 7, hy + 7, hx + 11, hy + 3, S2, 2); p.line(hx - 9, hy + 8, hx - 5, hy + 12, S1);
  // vlasy
  p.poly([[hx - 17, hy + 2], [hx - 17, hy - 13], [hx - 9, hy - 24], [hx + 8, hy - 25], [hx + 17, hy - 13], [hx + 16, hy + 1], [hx + 12, hy - 9], [hx + 2, hy - 14], [hx - 9, hy - 12], [hx - 14, hy - 3]], B2); p.poly([[hx - 9, hy - 24], [hx + 8, hy - 25], [hx + 12, hy - 18], [hx, hy - 17], [hx - 11, hy - 17]], B3); for (const o of [-10, -3, 4, 10]) p.line(hx + o, hy - 22, hx + o * 1.3, hy - 14, B1);
  p.disc(hx + 1, hy - 29, 8, B2); p.disc(hx - 1, hy - 31, 5, B3); p.line(hx - 18, hy - 32, hx + 19, hy - 25, W3, 2); for (const s of [-1, 1]) { const q = [hx + s * 20, hy - 29 + s * 3]; p.rect(q[0] - 3, q[1] - 3, 7, 7, B5); p.px(q[0] - 1, q[1] - 1, P1); p.px(q[0] + 2, q[1] + 2, P1); }
  // oko a páska
  const e = hx + 6 + look * 2, ey = hy + 1; p.rect(e - 5, ey - 3, 10, 6, S1); if (blink) p.rect(e - 5, ey, 10, 1, P1); else { p.rect(e - 4, ey - 2, 8, 4, B5); const px = e - 1 + look * 3, py = ey - (look ? 2 : 0); p.rect(px, py, 3, 3, A2); p.px(px + 1, py + 1, P1); }
  p.line(e - 6, ey - (stern ? 4 : 6), e + 5, ey - (stern ? 7 : 6), B1, 2);
  p.disc(hx - 7 + look * 2, hy + 1, 4.6, P1); p.disc(hx - 7 + look * 2, hy, 3.6, P2); p.line(hx - 14, hy - 5, hx + 13, hy - 11, P1); p.px(hx - 8 + look * 2, hy - 2, P4);
  p.line(hx + 1 + look * 2, hy + 1, hx + 3 + look * 4, hy + 8, S2, 2); p.rect(hx + look * 3, hy + 8, 4, 1, S1);
  const m = talk && Math.sin(t * 15) > 0; p.rect(hx - 3 + look, hy + 13, 8, m ? 3 : 1, P1); if (grin) { p.px(hx + 5 + look, hy + 12, P1); p.px(hx + 6 + look, hy + 11, P1); p.rect(hx - 1 + look, hy + 13, 2, 1, W5); }
  arm([x - 40, LY - 8], -1); arm(grab ? [x + 40 + 22 * grab, LY - 10 + grab * 2] : [x + 38, LY - 7 - (Math.sin(t * 2.2) > .85 ? 2 : 0)], 1);
  p.outline(P1); return { buf: p, ox: LX, oy: LY };
}

/** Hrdinova ruka s koženým pohárkem. tilt 0 stojí, 1 vysypáno */
export function drawCup(easel, x, y, tilt = 0, dice = true) {
  const worn = current(), [S1, S2, S3] = SKIN[worn.skin], [B1, B2, B3] = CLOTH[worn.cloth], p = new Pix(110, 110), X = 46, Y = 40, a = -tilt * 1.9, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [X + u * c - v * s, Y + u * s + v * c], base = at(6, 12);
  p.limb(106, 108, base[0] + 8, base[1] + 10, 13, 9, B2); p.limb(100, 108, base[0] + 5, base[1] + 14, 7, 5, B1); p.limb(108, 100, base[0] + 14, base[1] + 6, 3, 2, B3);
  p.poly([at(-13, -16), at(13, -16), at(10, 16), at(-10, 16)], W3); p.poly([at(-13, -16), at(-7, -16), at(-6, 16), at(-10, 16)], W4); p.poly([at(7, -16), at(13, -16), at(10, 16), at(5, 16)], W2);
  for (const v of [-9, 9]) p.line(...at(-12, v), ...at(12, v), W1, 1); for (let i = -10; i < 11; i += 4) p.px(...at(i, -7), W5);
  for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; p.limb(...at(Math.cos(q) * 6, -16 + Math.sin(q) * 2), ...at(Math.cos(q) * 11, -16 + Math.sin(q) * 3.4), 1, 1, P1); } if (dice && tilt < .3) { p.rect(...at(-6, -20), 6, 5, B4); p.rect(...at(2, -19), 6, 4, B3); }
  for (const f of [-7, -1, 5, 11]) p.limb(...at(12, f - 1), ...at(-7 + Math.abs(f) * .3, f), 3.2, 2.6, f === 11 ? S2 : S3); for (const f of [-4, 2, 8]) p.line(...at(11, f), ...at(-6, f + 1), S1); p.limb(...at(13, 2), ...at(16, 12), 6, 6, S3);
  p.outline(P1); const w = [base[0] + 11, base[1] + 10]; p.limb(w[0] - 7, w[1] + 5, w[0] + 5, w[1] - 8, .9, .9, R3); p.line(w[0] - 7, w[1] + 5, w[0] - 11, w[1] + 15 + Math.sin(easel.t0 ?? 0) * 2, R3); p.line(w[0] - 6, w[1] + 6, w[0] + 6, w[1] - 7, R2);
  p.blit(easel.fb, Math.round(x) - X, Math.round(y) - Y, false, 1, easel.depth);
}
