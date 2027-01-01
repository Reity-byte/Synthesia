// Radní Převážilová, dlužní úpisy na hrdinově niti a mosazná závaží, která po jednom přibývají na soše vah. Jen barvy palety.
import { C } from './palette.js';
import { arm, head } from './scenes/crowd.js';
import { addFolk, drawFolk, drawWalker, face, frame } from './scenes/townsfolk.js';
import { drawText } from '../ui/src/font.js';
import { PAL } from '../ui/src/palette.js';
const { P1, P2, P3, P4, P5, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, F2, F3, F4, R2, R3, A1, A2 } = C, FACE = [S1, S2, S3];

// Vysoká, rovná jako ručička vah. Na klobouku má dvě misky a ty se houpou podle toho, jak moc lže.
addFolk({ prevazilova(p, v) {
  const { x, sh, hip } = frame(p, v, { leg: 15, torso: 13, w: 6, coat: [P2, A1, A2], skirt: 6, gait: 3.6 }), tip = Math.round(Math.sin(v.t * (v.talking ? 6 : 1.3)) * (v.talking ? 2 : 1));
  for (let y = Math.round(sh) + 3; y < hip + 12; y += 1) { p.over(x, y, A1); if (y % 5 === 0) p.px(x + 1, y, W5); } p.poly([[x - 7, sh + 2], [x - 2, sh - 1], [x - 4, hip + 10], [x - 9, hip + 11]], P4); p.line(x - 7, sh + 2, x - 9, hip + 10, P5);
  for (let i = -7; i <= 7; i += 2) { p.px(x + i, sh - 1 + (i & 2 ? 0 : 1), B5); p.rect(x + i, sh, 2, 2, B4); }
  for (let a = -5; a <= 5; a++) p.px(x + a, sh + 7 - (a * a >> 3), F3); p.disc(x, sh + 9, 1.6, W5); p.px(x, sh + 8, F4);
  p.disc(x - 2, sh - 8, 5, B2); head(p, x + 1, sh - 7, 4.3, FACE, 1, face(v, { brow: 1 })); p.poly([[x - 5, sh - 8], [x - 3, sh - 12], [x + 4, sh - 12], [x + 6, sh - 9], [x + 1, sh - 10]], B3);
  p.rect(x - 6, sh - 13, 13, 2, P3); p.rect(x - 1, sh - 18, 2, 5, W4); p.line(x - 9, sh - 18 - tip, x + 9, sh - 18 + tip, W5);
  for (const s of [-1, 1]) { const y = sh - 18 + s * tip; p.px(x + s * 9, y + 1, B3); p.px(x + s * 9, y + 2, B3); p.rect(x + s * 9 - 3, y + 3, 7, 1, W5); p.rect(x + s * 9 - 2, y + 4, 5, 1, W3); }
  arm(p, x + 5, sh + 4, x + 7, v.talking ? sh + 4 + tip : hip - 2, [A1, A2], FACE, 2); if (!v.talking) { p.rect(x + 5, hip - 6, 7, 9, B5); p.rect(x + 6, hip - 4, 5, 1, B2); p.rect(x + 6, hip - 2, 4, 1, B2); p.rect(x + 9, hip + 1, 2, 2, P5); }
} });
export function drawRadni(easel, v, talking, hero) {
  const look = Math.sign(hero - v.x) || v.facing; if (v.kind === 'prevazilova') return easel.figure(drawFolk('prevazilova', { ...v, talking }), v.x, v.y, look);
  const a = drawWalker({ kind: 'kosik', seed: 9, t: v.t, anim: 'idle', stride: 0, talking }); a.buf.outline(P1); easel.figure(a, v.x, v.y, look);
}

/** Pod miskou sochy vah ve Váhách visí na hrdinově niti jedno závaží za každého radního, který mu dluží. */
export function drawDebts(put, n, t) {
  const X = 714; if (!n) return; for (let k = 0; k < n; k++) { const sway = Math.sin(t * 1.2 - k * .4) * k * .22, x = Math.round(X + sway), y = 150 + k * 8; for (let j = -4; j < 0; j++) put(x, y + j, R3); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) put(x + i, y + j, Math.abs(i) === 3 || j === 4 ? P1 : j === 0 ? F4 : i < 0 ? F3 : W4); }
}

/** Kolik toho ještě vydrží: úpisy přivázané na niti v rohu. Při strhávání prameny u lan. */
export function drawNotes(ctx, crash) {
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, t = crash.t;
  for (let x = 479; x > 464 - crash.upisy * 13; x--) box(x, 10 + Math.round(Math.sin(x * .09) * 1.5), 1, 1, PAL.cloth[3]);
  for (let k = 0; k < crash.upisy; k++) { const x = 467 - k * 13, y = 10 + Math.round(Math.sin(x * .09) * 1.5), s = Math.round(Math.sin(t * 2 + k) * .8); box(x - 1, y - 1, 3, 3, PAL.cloth[4]); box(x - 4 + s, y + 2, 9, 12, PAL.ink); box(x - 3 + s, y + 2, 7, 11, PAL.text[3]); for (const j of [4, 6, 8]) box(x - 2 + s, y + j, j === 8 ? 3 : 5, 1, PAL.text[1]); box(x + 1 + s, y + 10, 2, 2, PAL.cloth[1]); }
  if (crash.jak === 'srazit') return;
  for (let k = 0; k < crash.broken; k++) drawText(ctx, '×', 462 - k * 9, 28, PAL.lamp.fire[1]);
}
