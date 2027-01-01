// Stůl Domu Sedmi: nejstarší hráč, šest pánů ve tmě, figurky lidí, o které se hraje, a židle pod sedmým světlem.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { ik } from './rig.js';
import { drawWalker } from './scenes/townsfolk.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, R1, R2, R3, D1 } = C;
export const EDGE = x => 166 + Math.round(((x - 240) / 240) ** 2 * 20), CANDLE = [112, 190], LANTERNS = [[62, 40], [122, 27], [178, 20], [302, 20], [358, 27], [418, 40]], SEVENTH = [240, 15];
export const LORDS = [[28, 0], [78, 1], [124, 2], [356, 3], [402, 4], [452, 5]];

/** Podkroví z lodního trupu. Za starcem kulaté okno: pod mosty teče řeka a svítí druhý břeh. */
export function buildSeventh() {
  const p = new Pix(481, 271), r = rng(77);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 481; x++) { const u = (x - 240) / 240, d = y + u * u * 58, n = Math.floor(d / 15), f = d % 15, grain = Math.sin(x * .031 * (1 + n % 3) + n * 2) > .82 && f > 6 && f < 8; p.px(x, y, f < 1.2 ? P1 : f < 2.2 ? W1 : (x + n * 67) % 131 < 1 ? P1 : grain ? P1 : n % 3 === 1 ? W1 : P2); }
  for (const s of [-1, 1]) for (const k of [0, 1]) for (let y = 0; y < 196; y++) { const x = 240 + s * (88 + k * 82 + (y / 196) ** 1.8 * (18 + k * 26)); p.rect(x - 4, y, 9, 1, W2); p.px(x - 4, y, W3); p.px(x + 5, y, P1); if (y % 31 === 9) p.rect(x - 1, y, 2, 2, B1); }
  const X = 240, Y = 82, Q = 74; p.disc(X, Y, Q + 7, P1); p.disc(X, Y, Q + 5, W2); p.disc(X, Y, Q + 1, W3); p.disc(X, Y, Q - 1, P1);
  for (let y = -Q; y <= Q; y++) for (let x = -Q; x <= Q; x++) { if (x * x + y * y > (Q - 2) ** 2) continue; const arch = ((x + 20) % 62 + 62) % 62 - 31, bridge = y > -12 && y < 20, hole = bridge && y > -2 && (arch / 25) ** 2 + ((y - 20) / 21) ** 2 < 1; let c = y < -12 ? ((x * 7 + y * 13) % 97 === 0 ? B3 : y < -44 ? V1 : A1) : P2; if (bridge && !hole) c = y === -12 ? B2 : (y + 12) % 6 === 0 || (x + Math.floor((y + 12) / 6) * 5) % 11 === 0 ? P1 : P3; if (hole) c = A1; if (y >= 20) c = (Math.sin(y * 1.9 + x * .07) > .62) ? (Math.abs(x + 34 + Math.sin(y) * 3) < 9 ? B4 : A2) : y > 44 ? V1 : A1; p.px(X + x, Y + y, c); }
  p.disc(X - 34, Y - 40, 11, B4); p.disc(X - 36, Y - 42, 9, B5); for (const x of [-52, -18, 12, 43, 57]) { p.rect(X + x, Y - 22 - Math.abs(x % 7), 9, 11 + Math.abs(x % 7), P2); p.rect(X + x + 3, Y - 18, 2, 3, F3); }
  p.line(X, Y - Q, X, Y + Q, W2, 3); p.line(X - Q, Y + 2, X + Q, Y + 2, W2, 3); for (let a = 0; a < 7; a++) { const k = -Math.PI / 2 + (a - 3) * .5; p.disc(X + Math.cos(k) * (Q + 3), Y + Math.sin(k) * (Q + 3), 2.4, W5); p.px(X + Math.cos(k) * (Q + 3), Y + Math.sin(k) * (Q + 3), W1); }
  // stůl: sukno, lodní lišta a sedm vypálených míst
  for (let x = 0; x < 481; x++) { const e = EDGE(x); p.px(x, e - 1, P1); p.rect(x, e, 1, 2, W5); p.rect(x, e + 2, 1, 4, W3); p.px(x, e + 6, P1); for (let y = e + 7; y < 271; y++) p.px(x, y, V2); }
  for (let i = 0; i < 1100; i++) { const x = r() * 481, y = EDGE(x) + 8 + r() * 100; p.rect(x, y, 1 + r() * 4, 1, i % 4 ? V1 : V3); }
  for (const [x, y, a, b] of [[190, 233, 104, 25], [300, 189, 46, 12]]) for (let i = 0; i < 500; i++) { const t = i / 500 * Math.PI * 2, o = Math.sin(t * 5 + x) * .8; if (Math.sin(i * 1.3 + y) > -.7) p.px(x + Math.cos(t) * (a + o), y + Math.sin(t) * (b + o), i % 3 ? B2 : B1); }
  for (const [x, y] of [[52, 200], [428, 201]]) for (let i = 0; i < 90; i++) p.px(x + Math.cos(i / 14) * 15, y + Math.sin(i / 14) * 5, V1);
  return p;
}

// --- šest pánů: jen tvar, klobouk a oči. lean -1..1 = jak moc se naklánějí ke stolu
const lord = new Pix(70, 110);
export function drawLord(easel, [x, n], { t, lean = 0, eyes = 1 }) {
  const p = lord, b = Math.sin(t * .9 + n * 2) > .3 ? 1 : 0, hx = 35 + (n < 3 ? 1 : -1) * lean * 5, hy = 42 + b - lean * 2; p.clear();
  p.poly([[8 + n % 3 * 2, 110], [14, 74 + b], [27, 62 + b], [43, 62 + b], [56, 74 + b], [62 - n % 2 * 3, 110]], P2); p.line(14, 74 + b, 27, 62 + b, P4); p.line(43, 62 + b, 56, 74 + b, P3); p.limb(35, 64 + b, hx, hy + 8, 6, 6, P2); p.disc(hx, hy, 10, P3); p.disc(hx + (n < 3 ? -2 : 2), hy + 1, 9, P2);
  if (n === 0) { p.rect(hx - 16, hy - 8, 32, 3, P3); p.rect(hx - 9, hy - 24, 18, 17, P2); p.rect(hx - 9, hy - 11, 18, 2, W3); }
  if (n === 1) { p.poly([[hx - 15, hy + 14], [hx - 12, hy - 10], [hx, hy - 19], [hx + 12, hy - 10], [hx + 15, hy + 14], [hx + 8, hy + 10], [hx + 8, hy - 5], [hx - 8, hy - 5], [hx - 8, hy + 10]], P3); }
  if (n === 2) { for (let i = -3; i < 4; i++) p.limb(hx + i * 3, hy - 7, hx + i * 5, hy - 16 - (3 - Math.abs(i)) * 2, 2.4, 1, P3); p.disc(hx, hy + 15, 6, B1); }
  if (n === 3) { p.poly([[hx - 20, hy - 5], [hx, hy - 15], [hx + 20, hy - 5], [hx + 4, hy - 8]], P3); p.limb(hx - 10, hy - 11, hx - 20, hy - 24, 2, 1, B1); }
  if (n === 4) { p.disc(hx, hy - 11, 9, P3); p.disc(hx + 5, hy - 20, 6, P2); p.rect(hx - 4, hy + 11, 9, 3, W4); }
  if (n === 5) { p.poly([[hx - 12, hy - 3], [hx - 10, hy - 14], [hx + 12, hy - 17], [hx + 13, hy - 4]], P3); p.rect(hx - 13, hy - 5, 28, 2, W2); }
  if (eyes > .5 && (t * 1.1 + n * .7) % 4.3 > .16) for (const s of [-4, 3]) { p.rect(hx + s + (n < 3 ? 1 : -1), hy, 2, 2, W5); }
  p.limb(26, 104, 35 + (n < 3 ? 10 : -10), 103, 4, 3, P3); for (let i = 0; i < 3; i++) p.disc(35 + (n < 3 ? 12 : -12) + i * 2, 104, 1.6, S1);
  p.blit(easel.fb, Math.round(x) - 35, EDGE(x) - 106, false, 1, easel.depth);
}

// --- Řehoř: pleš, obočí jako křídla, vousy tečou po stole. Každá ruka něco říká
const buf = new Pix(220, 190), X = 110, Y = 186;
/** v = { t, eyes: 'ruce'|'kelimek'|'jinam', turn 0..1 (obrací se), gesto: vousy|prsty|ucho|null, hand: null|'podvod'|'klam'|'chycen', k 0..1, talk, mood -1..1 } */
export function drawRehor(v) {
  const p = buf, { t } = v, br = Math.sin(t * 1.1) > .25 ? 1 : 0, watch = v.eyes === 'ruce' ? 1 - (v.turn ?? 0) : 0, away = v.eyes === 'jinam'; p.clear();
  const drop = v.hand === 'podvod' ? Math.sin(Math.min(1, v.k * 4) * Math.PI / 2) * (1 + Math.sin(t * 24) * .12) : 0, sy = 98 + br, hx = Math.round(X + (away ? -8 : watch * -2)), hy = Math.round(66 + br + watch * 7 - (away ? 3 : 0));
  // opěradlo: sedm kuliček, jedna pro každého pána
  p.poly([[X - 42, Y], [X - 48, 42], [X - 34, 24], [X + 34, 24], [X + 48, 42], [X + 42, Y]], W1); p.poly([[X - 36, Y], [X - 41, 46], [X - 30, 31], [X + 30, 31], [X + 41, 46], [X + 36, Y]], P2); p.line(X - 48, 42, X - 34, 24, W4, 2); p.line(X - 34, 24, X + 34, 24, W3, 2); for (let i = 0; i < 7; i++) { const a = (i - 3) / 3; p.disc(X + a * 42, 22 + a * a * 15, 4, W3); p.disc(X + a * 42 - 1, 21 + a * a * 15, 2, W5); }
  // plášť: kdysi vznešený, teď hlavně těžký
  p.poly([[X - 62, Y], [X - 54, sy + 26], [X - 26, sy], [X + 26, sy], [X + 54, sy + 26 + drop * 7], [X + 62, Y]], P3); p.poly([[X + 14, sy + 4], [X + 26, sy], [X + 54, sy + 26 + drop * 7], [X + 62, Y], [X + 30, Y]], P2); p.line(X - 26, sy, X - 54, sy + 26, P5, 2); for (let i = 0; i < 5; i++) p.line(X - 44 + i * 9, sy + 24 + i % 2 * 6, X - 50 + i * 9, Y, P2); for (const s of [-1, 1]) p.poly([[X + s * 8, sy - 6], [X + s * 30, sy], [X + s * 36, sy + 15], [X + s * 20, sy + 18], [X + s * 6, sy + 8]], s < 0 ? B2 : B1); for (let i = 0; i < 20; i++) p.px(X - 34 + i * 3.6, sy + 4 + (i * 7) % 11, i % 2 ? B3 : P4);
  p.limb(X, sy + 2, hx, hy + 18, 7, 7, S1);
  // hlava
  for (const s of [-1, 1]) { p.limb(hx + s * 21, hy - 3, hx + s * 20, hy + 11, 5, 4, s < 0 ? S3 : S1); p.limb(hx + s * 21, hy, hx + s * 20, hy + 9, 2, 2, s < 0 ? S2 : P5); p.poly([[hx + s * 18, hy + 4], [hx + s * 27, hy + 1], [hx + s * 29, hy + 13], [hx + s * 24, hy + 9], [hx + s * 22, hy + 17], [hx + s * 17, hy + 12]], B3); }
  p.poly([[hx - 20, hy - 6], [hx - 17, hy - 22], [hx - 7, hy - 32], [hx + 7, hy - 32], [hx + 17, hy - 22], [hx + 20, hy - 6], [hx + 15, hy + 14], [hx + 7, hy + 23], [hx - 7, hy + 23], [hx - 15, hy + 14]], S2); p.poly([[hx - 17, hy - 20], [hx - 7, hy - 32], [hx + 5, hy - 31], [hx + 1, hy - 16], [hx - 9, hy - 8], [hx - 17, hy - 4]], S3); p.poly([[hx - 12, hy - 23], [hx - 5, hy - 29], [hx, hy - 28], [hx - 7, hy - 19]], S4); p.poly([[hx + 12, hy - 24], [hx + 17, hy - 22], [hx + 20, hy - 6], [hx + 15, hy + 14], [hx + 11, hy + 6]], S1);
  for (const [a, b] of [[8, -24], [12, -19], [5, -19], [-3, -21]]) p.rect(hx + a, hy + b, 2, 2, S1); for (const y of [-14, -11]) p.line(hx - 9, hy + y + 1, hx + 9, hy + y, S1);
  // oči: kam kouká, tam jdou i zorničky a obočí
  const dx = away ? -4 : v.eyes === 'kelimek' ? 3 : Math.round(watch * -1), dy = v.eyes === 'kelimek' ? 2 : Math.round(watch * 2), blink = t % 4.1 < .13 && watch < .5;
  for (const s of [-1, 1]) { const ex = hx + s * 9, ey = hy - 1; p.poly([[ex - 7, ey - 4], [ex + 7, ey - 4], [ex + 6, ey + 6], [ex - 6, ey + 6]], S1); if (blink) p.rect(ex - 5, ey + 1, 10, 1, P1); else { const o = watch > .5 ? 1 : 0; p.rect(ex - 5, ey - 2 - o, 10, 5 + o * 2, B5); p.rect(ex - 5, ey - 2 - o, 10, 1, P5); p.rect(ex - 2 + dx, ey - 2 + dy, 4, 4, A2); p.rect(ex - 1 + dx, ey - 1 + dy, 2, 2, P1); p.px(ex - 2 + dx, ey - 2 + dy, B5); } p.line(ex - 4, ey + 7, ex + 4, ey + 8, S1);
    const low = watch * 4 - (v.mood > 0 ? 3 : 0), bx = hx + s * 4, by = ey - 7 + low; p.limb(bx, by, hx + s * 17, by - 4 - watch * 2, 2.6, 2.4, B4); p.limb(hx + s * 17, by - 4 - watch * 2, hx + s * 26, by - 9 + Math.sin(t * 2 + s) * .8, 2.2, .7, B3); }
  p.poly([[hx - 3, hy - 2], [hx + 2, hy - 2], [hx + 6, hy + 11], [hx + 1, hy + 14], [hx - 6, hy + 11]], S3); p.poly([[hx + 1, hy], [hx + 2, hy - 2], [hx + 6, hy + 11], [hx + 1, hy + 14]], S1); p.px(hx - 3, hy + 9, S4);
  // vousy tečou přes hranu stolu
  const open = v.talk && Math.sin(t * 15) > 0 ? 3 : 0, tug = v.gesto === 'vousy' ? Math.sin(t * 3) * 3 : 0, wave = i => Math.sin(t * 1.2 + i) * .8;
  p.poly([[hx - 17, hy + 8], [hx - 9, hy + 13], [hx, hy + 14], [hx + 9, hy + 13], [hx + 17, hy + 8], [hx + 19, hy + 32], [X + 17, sy + 46], [X + 9 + tug, Y - 6], [X - 4 + tug, Y], [X - 13, Y - 10], [X - 19, sy + 44], [hx - 19, hy + 30]], B3); for (let i = -4; i <= 4; i++) { p.line(hx + i * 4, hy + 17, X + i * 3.6 + wave(i), sy + 40, i < 0 ? B4 : i % 2 ? B2 : B3, i < 0 ? 2 : 1); p.line(X + i * 3.6 + wave(i), sy + 40, X + i * 1.9 + tug, Y - 10, i % 2 ? B2 : B4); }
  p.rect(hx - 5, hy + 18, 11, 1 + open, P1); p.limb(hx - 1, hy + 15, hx - 14, hy + 19 - (v.mood > 0 ? 2 : 0), 2.6, 1, B4); p.limb(hx + 1, hy + 15, hx + 14, hy + 19 - (v.mood > 0 ? 2 : 0), 2.6, 1, B3); for (const y of [sy + 22, sy + 36]) { p.rect(X - 6 + tug * .5, y, 12, 3, W4); p.rect(X - 6 + tug * .5, y, 12, 1, W5); }
  // ruce
  const arm = (hand, s, { tap = 0, closed = false } = {}) => { const a = [X + s * 46, sy + 32], k = ik(...a, ...hand, 42, 42, s); p.limb(...a, ...k, 13, 12, s < 0 ? P3 : P2); p.limb(...k, ...hand, 12, 8, s < 0 ? P3 : P2); p.line(k[0], k[1] - 10, hand[0], hand[1] - 7, s < 0 ? P5 : P4, 2); p.disc(hand[0] - s * 1, hand[1], 7, B2); p.disc(hand[0] - s * 3, hand[1] + 1, 5.6, s < 0 ? S3 : S2); for (let i = 0; i < 4; i++) { const up = tap && Math.floor(t * 8) % 4 === i ? -5 : 0, fx = hand[0] - s * 3 - 6 + i * 4; if (!closed) { p.limb(fx, hand[1] + 2, fx - s, hand[1] + 9 + up, 2, 1.5, i % 2 ? S3 : S2); p.px(fx - s, hand[1] + 9 + up, B4); } } for (const i of [0, 2]) p.rect(hand[0] - s * 3 - 7 + i * 4, hand[1] + 4, 4, 2, W5); };
  const L = [X - 48, Y - 14], Rr = [X + 50, Y - 16];
  if (v.gesto === 'vousy') arm([X - 14 + tug, sy + 42 + Math.sin(t * 3) * 7], -1, { closed: true }); else if (v.gesto === 'ucho') arm([hx - 24, hy + 13 + Math.sin(t * 5) * 2], -1, { closed: true }); else arm(L, -1, { tap: v.gesto === 'prsty' ? 1 : 0 });
  if (v.hand === 'podvod') arm([X + 50 + drop * 8, Y - 16 + drop * 36], 1); else if (v.hand === 'klam') arm([X - 26 + Math.sin(t * 22) * 3, Y - 30], 1); else if (v.hand === 'chycen') { arm([X + 62, Y - 66 + Math.sin(t * 20)], 1); for (const [a, b] of [[58, -86], [69, -82]]) { p.rect(X + a, Y + b, 9, 9, B5); p.rect(X + a + 4, Y + b + 4, 2, 2, P1); } } else arm(Rr, 1);
  p.outline(P1); return { buf: p, ox: X, oy: Y };
}
/** Jeho kelímek dnem vzhůru. lift 0..1 = zvednutý. */
export function drawHisCup(easel, x, y, lift = 0) { const p = new Pix(44, 44); p.poly([[12, 8], [32, 8], [37, 38], [7, 38]], W2); p.poly([[12, 8], [18, 8], [15, 38], [7, 38]], W3); p.rect(12, 7, 20, 3, W4); p.rect(6, 34, 32, 4, W3); p.rect(6, 34, 32, 1, W5); for (let i = 0; i < 7; i++) p.px(10 + i * 4, 22 + i % 2, B3); p.outline(P1); p.blit(easel.fb, Math.round(x + lift * 26) - 22, Math.round(y - lift * 20) - 38, false, 3, easel.depth); }

// --- figurky 20 x 32: z lodního dubu, každá trochu podobná někomu, koho hrdina zná
const pawn = {
  cvrcek(p, t, a) { p.disc(12, 14, 4, S3); p.rect(5, 8, 15, 3, W5); p.disc(12, 7, 5, W4); p.disc(20, 15 - (a ? Math.abs(Math.sin(t * 6)) * 9 : 0), 2, F3); },
  nitka(p, t) { p.disc(12, 12, 4, S2); p.disc(12, 10, 5, B3); p.rect(8, 12, 8, 3, S2); p.disc(12, 4, 3, B3); p.line(4, 20, 21, 7, B5); p.px(21, 7, F4); },
  trasak(p) { p.disc(12, 12, 4, S3); for (const [x, y] of [[7, 5], [11, 2], [15, 3], [18, 7]]) p.line(12, 10, x, y, W3, 2); },
  kamila(p) { p.disc(12, 12, 6, P5); p.disc(12, 13, 3.4, S3); p.rect(7, 18, 10, 3, P5); p.line(8, 8, 15, 7, D1); },
  palec(p) { p.disc(12, 12, 4, S3); p.poly([[6, 10], [8, 4], [16, 4], [18, 10]], A2); for (const x of [4, 12, 19]) p.rect(x - 2, 21, 5, 5, W5); },
  mlcoch(p) { p.poly([[5, 20], [7, 7], [12, 1], [17, 7], [19, 20]], B1); p.disc(12, 12, 3.4, P1); p.rect(8, 15, 8, 2, B3); },
  hrdina(p, t) { p.disc(12, 12, 4, S3); p.poly([[6, 13], [6, 6], [11, 2], [17, 5], [18, 12], [13, 8]], P3); p.line(14, 4, 16, 10, B4); p.line(7, 23, 17, 21, R3, 2); p.line(17, 21, 21, 27 + Math.sin(t * 3), R2); },
};
const BODY = { cvrcek: [W2, W3], nitka: [P3, P4], trasak: [V2, V4], kamila: [P4, P5], palec: [A1, A2], mlcoch: [P2, B1], hrdina: [W3, W4] };
/** glow = jde vzít nebo zavolat, gone = laskavost už padla */
export function drawPawn(easel, id, x, y, { t = 0, lift = 0, active = false, spent = false } = {}) {
  const p = new Pix(26, 42), [a, b] = BODY[id], shake = id === 'trasak' ? Math.round(Math.sin(t * 23) * .7) : 0; p.poly([[7, 18], [17, 18], [20, 34], [4, 34]], a); p.poly([[7, 18], [11, 18], [9, 34], [4, 34]], b); p.rect(2, 33, 21, 5, W2); p.rect(2, 33, 21, 1, W5); pawn[id](p, t, active); p.outline(P1);
  if (spent) for (let i = 0; i < p.d.length; i++) { const c = p.d[i]; if (c && c !== P1) p.d[i] = [W5, W4, S3, B3, B4, B5, D1, F3, F4, P5, A2, V4].includes(c) ? B1 : P3; }
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 2; j++) easel.put(x + i, y + j, V1, 1);
  p.blit(easel.fb, Math.round(x + shake) - 13, Math.round(y - lift) - 38, false, active ? 3 : 1, easel.depth);
}
/** Svíčka: kolik jí zbývá, tolik má stařec trpělivosti. */
export function drawCandle(easel, [x, y], k, t) { const h = Math.round(5 + k * 22); easel.box(x - 9, y - 1, 19, 4, W3, 3); easel.box(x - 9, y - 1, 19, 1, W5, 3); easel.box(x - 4, y - h, 9, h, B3, 3); easel.box(x - 4, y - h, 3, h, B5, 3); easel.box(x - 6, y - 4, 3, 4, B4, 3); easel.put(x, y - h - 1, P1, 3); const s = Math.round(Math.sin(t * 11)); for (let j = 0; j < 9; j++) { const w = Math.round(Math.sin((j + 1) / 10 * Math.PI) * 3); for (let i = -w; i <= w; i++) easel.put(x + i + (j > 5 ? s : 0), y - h - 2 - j, j < 3 ? F2 : Math.abs(i) < w ? F4 : F3, 3); } return y - h - 6; }
export function drawLantern(easel, [x, y], lit, t, big = false) { const s = Math.round(Math.sin(t * .8 + x)), q = big ? 8 : 6; easel.seg(x, 0, x + s, y - q, W2, 3); easel.disc(x + s, y, q + 1, P1, 3); easel.disc(x + s, y, q, lit ? F2 : P2, 3); if (lit) { easel.disc(x + s, y, q - 3, F3, 3); easel.disc(x + s, y + 1, 2, F4, 3); } for (const j of [-3, 2]) easel.seg(x + s - q, y + j, x + s + q, y + j, lit ? F1 : P3, 3); easel.box(x + s - 3, y - q - 2, 7, 2, W4, 3); }

// --- ulice: židle pod sedmým světlem a Řehoř, když se dostal ven
export function drawChair(put, x, y, { t, state = '', jak = '' }) {
  const sit = 15; for (const [a, h] of [[-8, sit], [7, sit], [-5, sit - 3], [5, sit - 3]]) for (let j = 0; j < h; j++) { put(x + a, y - j, a < 0 ? W4 : W2); put(x + a + 1, y - j, W1); }
  for (let i = -9; i <= 9; i++) { put(x + i, y - sit - 2, W5); put(x + i, y - sit - 1, W3); put(x + i, y - sit, W2); put(x + i, y - sit + 1, P1); }
  for (const a of [-8, 7]) for (let j = sit + 3; j < 42; j++) { put(x + a, y - j, W4); put(x + a + 1, y - j, W2); } for (let i = -7; i < 8; i++) for (const j of [24, 31, 38]) { put(x + i, y - j, W5); put(x + i, y - j + 1, W3); put(x + i, y - j + 2, P1); }
  for (let i = 0; i < 7; i++) { const a = -9 + i * 3; put(x + a, y - 43, W5); put(x + a + 1, y - 43, W3); put(x + a, y - 44, W4); }
  if (jak === 'zidle') { for (let j = 0; j < 22; j++) for (let i = -8; i < 9; i++) if (Math.abs(i) < 8 - (j > 18 ? 3 : 0)) put(x + i, y - 41 + j, Math.sin(i * 1.1 + j * .2) > .4 ? W4 : Math.sin(i * 1.1) < -.6 ? W2 : W3); for (let i = -8; i < 9; i++) put(x + i, y - 30 + Math.round(Math.sin(i * .5)), R2); }
  if (jak === 'kniha') { const k = Math.floor(t * 1.5) % 5 === 0; for (let j = 0; j < 7; j++) for (let i = -6; i < 5; i++) if ((i / 6) ** 2 + ((j - 4) / 4) ** 2 < 1) put(x + i, y - sit - 9 + j, j < 3 ? P4 : P2); for (const a of [3, 6]) put(x + a, y - sit - 10, P2); for (let a = 3; a < 7; a++) for (let j = 0; j < 4; j++) put(x + a, y - sit - 9 + j, P3); put(x + 5, y - sit - 7, k ? P2 : W5); for (let i = 0; i < 6; i++) put(x - 7 - i * .4, y - sit - 3 + i, P2); }
  if (jak === 'dohrat') for (let i = -5; i < 6; i++) if (i % 3) { put(x + i, y - 30, P1); put(x + i, y - 23, P1); }
  if (state === 'otevreno') for (let i = 0; i < 6; i++) { const u = (t * .35 + i / 6) % 1; put(x + Math.sin(i * 2.4 + t) * 10, y - 18 - u * 44, i % 2 ? F3 : F4, 3); }
}
export function drawOldMan(t, talking) { const a = drawWalker({ kind: 'hul', seed: 6, t, anim: 'idle', stride: 0, talking }), p = a.buf; p.poly([[38, 30], [45, 30], [44, 46], [41, 56], [38, 46]], B3); p.line(39, 31, 40, 48, B5); p.line(43, 32, 42, 50, B2); p.rect(39, 40, 5, 1, W5); p.outline(P1); return a; }
