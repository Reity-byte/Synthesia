// Kresba kovárny: místnost, mistr Hromek, kladivo, železo podle žáru a hotové věci. Jen barvy palety.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { ik } from '../../art/rig.js';
import { stones } from '../../art/scenes/paint.js';
import { VW, VH } from '../easel.js';
import { hotShape } from '../items/hotiron.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3 } = C;
export const G = 216;
export const AT = { door: 44, hooks: 104, fire: 160, hero: 212, anvil: 252, master: 292, water: 352, window: 404 };
export const TOP = G - 21;                                // plocha kovadliny

export function buildSmithy() {
  const p = new Pix(VW, VH), r = rng(41);
  p.rect(0, 0, VW, G, V1); stones(p, 0, VW, 34, G, 23, [V1, V2, V3], .66);
  for (let x = 0; x < VW; x++) { const soot = 58 + Math.sin(x * .03) * 9 + Math.sin(x * .11) * 4 + Math.max(0, 40 - Math.abs(x - AT.fire) * .7); for (let y = 30; y < soot; y++) p.px(x, y, y < soot - 7 || (x + y) % 2 ? P2 : V1); }   // saze
  // strop: trámy a prkna, žádná rovná čára
  for (let x = 0; x < VW; x++) { const s = Math.round(Math.sin(x * .02) * 2); p.rect(x, 0, 1, 26 + s, P2); for (let y = 5 + s; y < 26; y += 8) p.px(x, y, (x + y * 13) % 61 < 3 ? P2 : P1); p.px(x, 26 + s, P1); p.rect(x, 27 + s, 1, 7, W2); p.px(x, 27 + s, W3); p.px(x, 34 + s, P1); }
  for (const x of [12, 208, 372, 466]) { for (let y = 30; y < G; y++) { const o = Math.round(Math.sin(y * .04 + x) * 1.2); p.rect(x + o, y, 9, 1, W2); p.px(x + o, y, W4); p.px(x + o + 8, y, W1); if (y % 17 === x % 17) p.rect(x + o + 3, y, 3, 1, W1); } p.line(x + 8, 52, x + 26, 34, W2, 5); }
  // podlaha: udusaná hlína s okujemi
  p.rect(0, G, VW, VH - G, W1); for (let x = 0; x < VW; x++) { p.px(x, G, W3); p.px(x, G + 1, W2); }
  for (let i = 0; i < 220; i++) { const x = r() * VW, y = G + 4 + r() * 46; p.rect(x, y, 2 + r() * 6, 1, i % 5 ? W2 : P2); }
  for (let i = 0; i < 40; i++) p.px(AT.anvil - 60 + r() * 120, G + 3 + r() * 12, i % 3 ? B1 : P1);
  // dveře ven, jimi jde světlo ulice
  p.rect(18, 134, 44, G - 134, P1); p.rect(21, 137, 38, G - 137, W3); for (let x = 21; x < 59; x += 9) { p.rect(x, 137, 1, G - 137, W1); p.rect(x + 1, 137, 1, G - 137, W4); }
  p.rect(21, 150, 38, 4, W2); p.rect(21, 196, 38, 4, W2); p.rect(21, 150, 30, 2, B1); p.rect(21, 196, 30, 2, B1); p.disc(54, 178, 2, B2); p.rect(21, G - 2, 38, 2, C.D2);
  // věšák: podkovy, kleště, srp
  p.line(76, 118, 134, 120, W3, 4); p.line(76, 117, 134, 119, W4);
  for (const [x, k] of [[82, 0], [96, 1], [110, 2], [124, 0]]) { p.px(x, 121, B2); if (k === 0) horseshoe(p, x, 130, B1, B2); else if (k === 1) { p.line(x - 2, 122, x + 3, 146, B1, 2); p.line(x + 3, 122, x - 2, 146, B2, 1); p.disc(x, 132, 1.5, B2); } else for (let a = 0; a < 20; a++) p.px(x + Math.cos(a / 6) * 8 - 4, 134 - Math.sin(a / 6) * 9, a < 3 ? W4 : B2); }
  // výheň: zděný oblouk, komín, měch
  p.poly([[132, 30], [190, 30], [198, 128], [124, 128]], V1); stones(p, 132, 192, 34, 122, 9, [P2, V1, V2], .4);
  p.rect(120, 122, 82, 7, V3); p.rect(120, 122, 82, 1, V2); p.rect(120, 128, 82, 2, P1);
  for (const x of [122, 190]) for (let y = 130; y < G; y += 10) { p.rect(x, y, 11, 9, y % 20 ? V2 : V3); p.rect(x, y + 9, 11, 1, P1); p.px(x + 1, y + 1, V3); }
  p.rect(133, 130, 57, 52, P1); p.rect(133, 182, 57, 34, V1); stones(p, 133, 190, 182, G, 4, [P2, V1, V2], .3); p.rect(131, 180, 61, 4, V3); p.rect(131, 180, 61, 1, C.V4);
  for (let i = 0; i < 56; i++) p.rect(134 + i, 178 - (Math.sin(i / 56 * Math.PI) * 5 + r() * 2 | 0), 1, 8, i % 3 ? P2 : B1);
  p.poly([[96, 168], [122, 176], [122, 182], [96, 196], [84, 182]], W2); for (let i = 0; i < 4; i++) p.line(96 + i * 6, 170 + i * 2, 96 + i * 6, 193 - i * 3, i % 2 ? W1 : W4); p.rect(84, 196, 34, 3, W3); p.rect(88, 198, 3, 18, W2); p.rect(110, 198, 3, 18, W2);
  // okno do ulice; sklo dokresluje denní doba
  p.rect(AT.window - 20, 92, 42, 46, P1); p.rect(AT.window - 18, 94, 38, 42, A3); p.rect(AT.window, 94, 2, 42, W2); p.rect(AT.window - 18, 114, 38, 2, W2); p.rect(AT.window - 23, 138, 48, 4, W3); p.rect(AT.window - 23, 138, 48, 1, W5);
  // police a pytle vpravo
  p.line(384, 160, 462, 161, W3, 4); p.line(384, 159, 462, 160, W4); for (const [x, h, c] of [[390, 11, B1], [401, 15, W2], [414, 9, V3], [436, 13, B1], [448, 8, W4]]) { p.rect(x, 158 - h, 8, h, c); p.rect(x, 158 - h, 2, h, B2); p.rect(x + 6, 158 - h, 2, h, P2); }
  for (const [x, s] of [[396, 0], [422, 3], [446, 1]]) { p.poly([[x - 13, G], [x - 11, G - 17], [x - 3, G - 25 - s], [x + 6, G - 24 - s], [x + 13, G - 12], [x + 14, G]], s ? W3 : B1); p.poly([[x - 13, G], [x - 11, G - 17], [x - 3, G - 25 - s], [x - 4, G]], s ? W4 : B2); p.line(x - 3, G - 22 - s, x + 6, G - 21 - s, P2); }
  tub(p, AT.water, G);
  // loukotě a řetězy na zdi
  for (const [x, y, R] of [[300, 96, 25], [340, 78, 15]]) { for (let a = 0; a < 360; a += 2) { const t = a * Math.PI / 180; p.rect(x + Math.cos(t) * R, y + Math.sin(t) * R, 3, 3, a > 180 ? W4 : W2); } for (let a = 0; a < 6; a++) p.line(x + 1, y + 1, x + 1 + Math.cos(a * 1.05 + .3) * R, y + 1 + Math.sin(a * 1.05 + .3) * R, W3, 2); p.disc(x + 1, y + 1, 3.5, W2); p.disc(x + 1, y + 1, 1.5, B2); }
  for (const [x, n] of [[232, 13], [245, 8], [452, 11]]) for (let i = 0; i < n; i++) p.rect(x + (i % 2), 35 + i * 4, i % 2 ? 1 : 3, 4, i % 3 ? B1 : B2);
  return p;
}
/** Kalicí káď: široká, aby se do ní vešla i zbroj. */
export const TUB = 22;
function tub(p, x, y) {
  p.poly([[x - 21, y - TUB], [x + 21, y - TUB], [x + 18, y], [x - 18, y]], W3); for (let i = -18; i < 21; i += 6) { p.line(x + i, y - TUB, x + i * .87, y - 1, W1); p.line(x + i + 1, y - TUB, x + i * .87 + 1, y - 1, i < 0 ? W5 : W4); }
  for (const [o, w] of [[16, 20], [5, 19]]) { p.rect(x - w, y - o, w * 2 + 1, 3, B1); p.rect(x - w, y - o, w * 2 + 1, 1, B2); }
  p.rect(x - 21, y - TUB - 2, 43, 3, P1); p.rect(x - 19, y - TUB - 1, 39, 1, A2); p.rect(x - 12, y - TUB - 1, 9, 1, A3); p.rect(x - 21, y - TUB + 1, 43, 1, W5); p.line(x - 22, y - TUB, x - 19, y - 1, P1); p.line(x + 22, y - TUB, x + 19, y - 1, P1);
}
/** Kovadlina na špalku se kreslí zvlášť, mistr stojí za ní. Obrys má, protože se s ní pracuje. */
export function buildAnvil() {
  const a = new Pix(80, 44);
  a.rect(27, 26, 26, 14, W2); a.rect(27, 26, 3, 14, W4); a.rect(48, 26, 5, 14, W1); a.rect(27, 30, 26, 2, B1);
  a.poly([[14, 19], [18, 19], [60, 19], [60, 24], [47, 25], [45, 30], [52, 33], [28, 33], [34, 30], [32, 25], [22, 24]], B1); a.rect(18, 19, 42, 1, B3); a.rect(20, 20, 40, 1, B2); a.rect(34, 26, 3, 5, B2); a.outline(P1); return a;
}
function horseshoe(p, x, y, c, l) { for (let a = -40; a <= 220; a += 6) { const t = a * Math.PI / 180, X = x + Math.cos(t) * 5, Y = y - Math.sin(t) * 6; p.rect(X, Y, 2, 2, a > 100 ? l : c); } }

/** Barva železa podle žáru: jediný ukazatel teploty. */
export const glow = h => h > 1.12 ? [B5, B5, F4] : h > .85 ? [B5, F4, F3] : h > .6 ? [F4, F3, F2] : h > .42 ? [F3, F2, F1] : h > .3 ? [F2, F1, P3] : h > .14 ? [F1, P3, P2] : [B2, B1, P2];

/** Sem dopadá kladivo; železo se pod ním posouvá. */
export const STRIKE = AT.anvil - 6;
export const ironFor = (piece, id) => STRIKE - (Math.min(piece.at, piece.parts.length - 1) + .5) * hotShape(id).w / piece.parts.length;
/** Hotová věc, 40x22, když ji mistr obrací v ruce. */
export function drawThing(easel, id, x, y, grade) {
  const p = new Pix(44, 26), bad = grade === 'smejd' || grade === 'ujde' ? 1 : 0, c = grade === 'mistr' ? [B5, B3, B2] : [B4, B2, B1];
  if (id === 'hrebiky') for (let i = 0; i < 5; i++) { const X = 6 + i * 8, o = bad * ((i % 3) - 1) * 2; p.line(X, 6, X + o, 20, c[1], 2); p.px(X + o, 21, c[1]); p.rect(X - 2, 4, 6, 2, c[0]); p.px(X, 8, c[0]); }
  else if (id === 'podkova') { for (let a = -50; a <= 230; a += 3) { const t = a * Math.PI / 180, X = 22 + Math.cos(t) * (9 + bad * (a > 90 ? 2 : -1)), Y = 12 - Math.sin(t) * 9; p.rect(X - 1, Y - 1, 4, 4, a > 90 ? c[0] : c[1]); } for (const a of [0, 50, 130, 180]) { const t = a * Math.PI / 180; p.px(22 + Math.cos(t) * 9, 12 - Math.sin(t) * 9, P1); } }
  else { p.poly([[15, 9], [34, 9 + bad * 2], [41, 13 + bad * 3], [34, 16], [15, 16]], c[1]); p.line(15, 9, 34, 9 + bad * 2, c[0]); p.line(15, 15, 34, 15 + bad, c[2]); p.rect(4, 10, 11, 5, id === 'kudla' ? P2 : W3); p.rect(4, 10, 11, 1, id === 'kudla' ? P3 : W5); p.rect(14, 8, 2, 9, c[2]); }
  p.outline(P1); p.blit(easel.fb, Math.round(x) - 22, Math.round(y) - 13, false, 3, easel.depth);
}

/** Kladivo v ruce: angle v radiánech, 0 = vodorovně dopředu. */
export function drawHammer(easel, x, y, angle, face, big = 1) {
  const L = 9 + big * 3, ax = Math.cos(angle) * face, ay = -Math.sin(angle), hx = x + ax * L, hy = y + ay * L, nx = -ay, ny = ax, p = new Pix(48, 48), X = 24, Y = 24;
  p.line(X - ax * 3, Y - ay * 3, X + ax * L, Y + ay * L, W4, 2); p.limb(X + ax * L - nx * (3 + big), Y + ay * L - ny * (3 + big), X + ax * L + nx * (3 + big), Y + ay * L + ny * (3 + big), 1.6 + big * .5, 1.6 + big * .5, B2); p.px(X + ax * L - 1, Y + ay * L - 1, B4);
  p.outline(P1); p.blit(easel.fb, Math.round(x) - X, Math.round(y) - Y, false, 4, easel.depth); return [hx, hy];
}

// ---- Hromek: soudek na nohou, holá hlava, plnovous spálený z jedné strany, kožená zástěra
const kb = new Pix(84, 80), KX = 42, KY = 72;
const HEAD = ['...SSSSS...', '..SHHSSSS..', '..SHSSSSSs.', '.SSSkkSkks.', '.sSSeSSeSs.', '..SSSnnSSs.', '..bbbnnbbb.', '.bbBbbbbBbb', '.bBBbmmbBBb', '.bBBbbbbBBb', '..bBBBBBBb.', '..obBBBBb..', '...oobBb...', '....oob....'];
/** lift 0..1 zdvih kladívka, tap 0..1 dozvuk ťuknutí, heavy = ukazuje na těžké místo, aim [x, y] vůči chodidlům před ním, tongs = drží železo */
export function drawKovar({ t = 0, lift = 0, tap = 0, heavy = false, aim = [30, -24], tongs = null, talk = false, blink = false }) {
  const p = kb; p.clear(); const br = Math.sin(t * 1.7) > .3 ? 1 : 0, x = KX - tap * -1, hy = KY - 16, sy = hy - 19 + br;
  for (const [o, c] of [[-7, W1], [7, W2]]) { p.limb(x + o * .8, hy, x + o, KY - 3, 4, 3, c); p.rect(x + o - 4, KY - 3, 10, 3, P2); }
  const arm = (hand, off, up, skin, back) => { const s = [x + off, sy + 5], k = ik(...s, ...hand, 11, 11, up); p.limb(...s, ...k, 4.4, 3.6, back ? S1 : S2); p.limb(...k, ...hand, 3.4, 2.6, skin); p.disc(...hand, 3, skin); return hand; };
  const hold = tongs ? [KX + tongs[0], KY + tongs[1]] : [x + 11, hy + 1]; arm(hold, 7, -1, S2, true);
  if (tongs) { p.line(hold[0], hold[1], hold[0] + 11, hold[1] + 2, B1, 2); p.line(hold[0], hold[1] + 2, hold[0] + 11, hold[1] + 4, B2); }
  p.poly([[x - 14, sy + 5], [x - 9, sy], [x + 9, sy], [x + 14, sy + 5], [x + 13, hy + 2], [x - 13, hy + 2]], B2); p.poly([[x - 14, sy + 5], [x - 9, sy], [x - 6, sy + 1], [x - 9, hy + 2], [x - 13, hy + 2]], B1);
  p.poly([[x - 6, sy + 4], [x + 10, sy + 4], [x + 12, hy + 9], [x - 9, hy + 10]], W2); p.line(x - 5, sy + 5, x + 9, sy + 5, W4); p.line(x + 9, sy + 6, x + 11, hy + 8, W1, 2); p.rect(x - 11, hy - 3, 24, 2, W4); p.rect(x - 1, hy + 2, 6, 4, W3); p.px(x + 2, hy - 8, P2); p.px(x - 3, hy - 5, P2); p.rect(x + 5, hy - 10, 3, 3, W1);   // propálená zástěra
  p.stamp(HEAD, Math.round(x) - 3, Math.round(sy) - 11, { S: S3, H: S4, s: S2, k: W2, e: blink ? S2 : P1, n: S2, b: B1, B: B2, m: talk && Math.sin(t * 16) > 0 ? P1 : B1, o: P3 });
  p.outline(P1);
  const top = heavy ? [6, sy - KY - 17] : [15, sy - KY - 1], hand = [KX + top[0] * lift + (aim[0] - 12) * (1 - lift), KY + top[1] * lift + (aim[1] - 1 - tap * 2) * (1 - lift)];
  const s = [x + 5, sy + 6], k = ik(...s, ...hand, 11, 11, -1); p.limb(...s, ...k, 5.6, 4.6, P1); p.limb(...k, ...hand, 4.4, 3.8, P1); p.limb(...s, ...k, 4.6, 3.6, S3); p.limb(...k, ...hand, 3.4, 2.8, S3); p.disc(...hand, 3, S3); p.line(s[0] - 2, s[1] - 2, k[0], k[1] - 2, S4);
  return { buf: p, ox: KX, oy: KY, hand: [hand[0] - KX, hand[1] - KY], angle: lift * (heavy ? 1.9 : 1.1) };
}
