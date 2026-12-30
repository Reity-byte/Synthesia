// Opisovna ve Zvonici: okno s řimsou, za ním řada lidí, na stole papír s pečetí. Co nesedí, musí jít vidět.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S2, S3, B1, B2, B3, B4, B5, A1, A2, A3, A4, F1, F2, F3, F4, D1, D2 } = C;
export const PERSON = [142, 196], SHEET = [352, 128], CARGO = [234, 184], SILL = 178;

export function buildDesk() {
  const p = new Pix(481, 271), r = rng(63);
  // omítnutá stěna cely
  for (let y = 0; y < 271; y++) for (let x = 0; x < 481; x++) p.px(x, y, r() < .012 ? P5 : r() < .012 ? P3 : P4);
  // lomené okno na dvůr: obloha, zeď a zahrada
  const top = x => { const u = Math.abs(x - 148) / 122; return u >= 1 ? 999 : 12 + u ** 2.4 * 92; };
  for (let x = 16; x < 281; x++) { const e = top(x); if (e > 200) continue; for (let y = Math.max(0, e - 9) | 0; y < SILL; y++) p.px(x, y, y < e ? (y < e - 7 ? P1 : B3) : y < 92 ? (y + Math.sin(x * .05) * 5 < 60 ? A3 : A4) : y < 134 ? (Math.floor(y / 9) % 2 ? (x + 9) % 26 : x % 26) === 0 || y % 9 === 0 ? V2 : V3 : (x * 7 + y * 3) % 11 < 3 ? V3 : V4); }
  for (const [x, w, h] of [[52, 22, 44], [232, 30, 60]]) { for (let i = 0; i < 34; i++) p.disc(x + (r() - .5) * w * 1.6, 118 - r() * h, 5 + r() * 5, i % 3 ? V2 : V4); p.rect(x - 2, 112, 5, 40, W2); }
  for (const s of [-1, 1]) { const x = 148 + s * 121; p.rect(x - 7, 100, 14, 80, B3); p.rect(x - 7, 100, 3, 80, B4); p.rect(x + 4, 100, 3, 80, B1); for (let y = 112; y < 178; y += 17) p.rect(x - 7, y, 14, 1, B1); p.rect(x - 10, 98, 20, 4, B4); p.rect(x - 10, 101, 20, 1, P2); }
  // police s knihami a vzorem pravé pečeti
  for (const y of [38, 66]) { p.rect(296, y, 178, 4, W3); p.rect(296, y, 178, 1, W5); p.rect(296, y + 4, 178, 2, P1); let x = 300; while (x < 466) { const w = 5 + (r() * 6 | 0), h = 15 + (r() * 7 | 0), c = [[P2, P3], [V1, V2], [W2, W3], [A1, A2], [B1, B2]][r() * 5 | 0]; if (r() < .14) { x += 9; continue; } p.rect(x, y - h, w, h, c[0]); p.rect(x, y - h, 2, h, c[1]); p.rect(x, y - h + 3, w, 1, W5); x += w + 1; } }
  return p;
}
export function buildTop() {
  const p = new Pix(481, 271);
  for (let x = 0; x < 481; x++) { const e = SILL + Math.round(Math.sin(x * .012) * 1.5); p.px(x, e - 1, P1); p.rect(x, e, 1, 3, W5); p.rect(x, e + 3, 1, 5, W3); p.px(x, e + 8, P1); for (let y = e + 9; y < 271; y++) p.px(x, y, (y - e) % 31 === 0 ? P1 : Math.sin(y * .6 + Math.sin(x * .025) * 3) > .84 ? W1 : W2); }
  // kalamář, brk a svíčka
  p.poly([[450, 206], [466, 206], [470, 224], [446, 224]], A1); p.rect(452, 201, 12, 6, P2); p.rect(448, 210, 3, 11, A2); p.line(459, 202, 473, 168, B4, 3); p.line(460, 200, 474, 166, B2); p.rect(284, 196, 9, 26, B4); p.rect(284, 196, 3, 26, B5); p.rect(279, 221, 20, 4, W4); p.rect(290, 199, 2, 9, B3);
  p.outline(P1); return p;
}

/** Pečeť 27 px: zvon se srdcem je pravá, němý zvon ho nemá, a pak ještě koza. */
export function drawSeal(p, x, y, kind) {
  for (let a = 0; a < 40; a++) { const q = a / 40 * Math.PI * 2; p.disc(x + Math.cos(q) * 12, y + Math.sin(q) * 11.4, 2 + Math.sin(a * 2.1), S2); } p.disc(x, y, 12, S2); p.disc(x, y, 10.4, S3); for (let a = 2; a < 14; a++) p.px(x + Math.cos(a / 5 + 2.4) * 10.4, y + Math.sin(a / 5 + 2.4) * 10.4, D2);
  if (kind === 'koza') { p.poly([[x - 5, y - 1], [x + 3, y - 3], [x + 6, y + 1], [x + 3, y + 5], [x - 4, y + 4]], P3); p.line(x + 2, y - 3, x - 2, y - 8, P3, 2); p.line(x + 4, y - 3, x + 3, y - 8, P3, 2); p.line(x + 3, y + 5, x + 1, y + 9, P3, 2); p.px(x + 3, y - 1, B5); return; }
  p.poly([[x - 1, y - 7], [x + 2, y - 7], [x + 5, y], [x + 7, y + 3], [x - 6, y + 3], [x - 4, y]], P3); p.rect(x - 1, y - 9, 3, 2, P3); if (kind === 'zvon') { p.rect(x - 1, y + 3, 3, 3, P3); p.disc(x + .5, y + 7.5, 2.4, P3); }
}
/** Náklad na parapetu, asi 60 x 40, stojí spodkem na (cx, y). */
export function drawCargo(p, kind, x, y) {
  if (kind === 'ryby') { p.poly([[x - 26, y - 14], [x + 26, y - 14], [x + 21, y], [x - 21, y]], W3); for (let i = -24; i < 24; i += 6) p.line(x + i, y - 13, x + i * .82, y, W2); p.line(x - 26, y - 14, x + 26, y - 14, W5, 2); for (const [i, h] of [[-15, 4], [-4, 8], [8, 5], [16, 2]]) { p.poly([[x + i - 9, y - 17 - h], [x + i, y - 22 - h], [x + i + 8, y - 17 - h], [x + i, y - 13 - h]], A2); p.poly([[x + i + 7, y - 17 - h], [x + i + 13, y - 22 - h], [x + i + 13, y - 12 - h]], A1); p.line(x + i - 7, y - 18 - h, x + i + 3, y - 21 - h, A4); p.px(x + i - 5, y - 17 - h, P1); } }
  if (kind === 'platno') for (const [i, h, c, d] of [[-2, 0, A2, A3], [4, 11, W4, W5], [-3, 22, B3, B4]]) { p.rect(x - 22 + i, y - 11 - h, 40, 11, c); p.rect(x - 22 + i, y - 11 - h, 40, 3, d); p.disc(x + 18 + i, y - 5.5 - h, 5.4, c); p.disc(x + 18 + i, y - 5.5 - h, 3, d); p.disc(x + 18 + i, y - 5.5 - h, 1.2, P2); }
  if (kind === 'sudy') for (const [i, h] of [[-13, 0], [13, 0], [0, 23]]) { for (let j = 0; j < 23; j++) { const w = 10 + Math.sin(j / 22 * Math.PI) * 3; p.rect(x + i - w, y - h - 23 + j, w * 2, 1, j % 16 < 3 ? B1 : W3); p.rect(x + i - w + 1, y - h - 23 + j, 4, 1, j % 16 < 3 ? B3 : W4); } p.rect(x + i - 1, y - h - 11, 3, 3, P1); }
  if (kind === 'drevo') for (const [i, h] of [[-20, 0], [-7, 0], [6, 0], [19, 0], [-13, 11], [0, 11], [13, 11], [-6, 22], [7, 22]]) { p.disc(x + i, y - 6 - h, 6.3, W2); p.disc(x + i, y - 6 - h, 5, W5); p.disc(x + i, y - 6 - h, 3, W4); p.px(x + i, y - 6 - h, W2); }
  if (kind === 'slepice') { p.rect(x - 24, y - 30, 48, 30, P2); for (const [i, c, d] of [[-11, B3, B4], [10, W3, W4]]) { p.disc(x + i, y - 9, 8, c); p.disc(x + i - 2, y - 11, 4, d); p.disc(x + i + 6, y - 19, 4, d); p.rect(x + i + 9, y - 19, 4, 2, F2); p.rect(x + i + 4, y - 25, 4, 2, S3); p.px(x + i + 7, y - 20, P1); } for (let i = -24; i <= 24; i += 8) p.rect(x + i - 1, y - 30, 2, 30, W4); p.rect(x - 26, y - 32, 52, 4, W4); p.rect(x - 26, y - 4, 52, 4, W3); p.rect(x - 26, y - 32, 52, 1, W5); }
}
const sheet = new Pix(180, 170);
/** Propustka. stamp = 'pustit' | 'odmitnout' | null, slide 0..1 přijíždí po stole. */
export function drawSheet(easel, v, { slide = 1, stamp = null, hit = 0 }) {
  const p = sheet; p.clear(); const w = 66, wob = (y, s) => Math.sin(y * .17 + v.tvar + s) * 1.6 + Math.sin(y * .5 + s * 3) * .6;
  for (let y = 10; y < 146; y++) { const a = 88 - w + wob(y, 1), b = 88 + w + wob(y, 4); for (let x = a | 0; x < b; x++) p.px(x, y, x < a + 2 ? B5 : x > b - 3 ? B2 : (x * 5 + y * 11 + v.tvar) % 131 === 0 ? B3 : B4); }
  p.line(88 - w + 6, 54, 88 + w - 6, 53, B2); p.line(88 - w + 6, 100, 88 + w - 6, 101, B3); for (let i = -1; i < 2; i += 2) { p.line(88 + i * 30, 22, 88 + i * 52, 22, W3); p.disc(88 + i * 28, 22, 1.6, W3); }
  if (!v.pod) drawSeal(p, 88 + 40, 124, v.pecet);
  if (stamp) { const c = stamp === 'pustit' ? V3 : P3, s = hit < 1 ? 1.6 - hit * .6 : 1; for (let a = 0; a < 90; a++) { const q = a / 90 * Math.PI * 2; if (a % 11) p.disc(66 + Math.cos(q) * 24 * s, 84 + Math.sin(q) * 13 * s, 1.1, c); } if (stamp === 'pustit') { p.line(56, 84, 63, 90, c, 3); p.line(63, 90, 78, 77, c, 3); } else { p.line(56, 77, 77, 91, c, 3); p.line(77, 77, 56, 91, c, 3); } }
  p.outline(P1); p.blit(easel.fb, SHEET[0] - 88, Math.round(SHEET[1] - 78 + (1 - slide) * 170), false, 3, easel.depth);
}
