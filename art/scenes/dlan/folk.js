// Lidé z Dlaně a od zákopů. Každý má jinou siluetu a věc, bez které ho nikdo neviděl.
import { C } from '../../palette.js';
import { Pix } from '../../pix.js';
import { LAYER } from '../../light.js';
import { SKIN, arm, head } from '../crowd.js';
import { addFolk, face, frame } from '../townsfolk.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S2, S3, B1, B2, B3, B4, B5, F3, F4, A1, A2, A3, D1, D2 } = C, F = SKIN[1], Y = 66;
/** Plášť přes záda: vlaje za chůzí. */
const cape = (p, x, sh, hip, sw, [d, m, l], len = 12) => { p.poly([[x - 5, sh], [x + 1, sh - 1], [x - 1, hip + 2], [x - 5 - sw * .3, hip + len], [x - 13 - sw * .5, hip + len - 1], [x - 8, sh + 6]], m); p.line(x - 6, sh + 2, x - 12 - sw * .5, hip + len - 2, l); p.line(x - 3, sh + 4, x - 5 - sw * .3, hip + len - 1, d); };
addFolk({
  // Hrázná: modrý plášť, prošedivělý cop, rukavice za pasem a hrnek čaje.
  hrazna(p, v) {
    const b = frame(p, v, { leg: 16, torso: 13, w: 6.5, coat: [A1, A2, A3], legs: [P2, B1], boots: [W2, W1] }), { x, sh, hip, swing } = b; cape(p, x, sh, hip, swing, [P2, A1, A2], 13);
    p.rect(x - 6, hip - 3, 13, 2, W2); p.rect(x + 1, hip - 3, 3, 2, W5); p.line(x - 4, sh + 1, x + 4, hip - 4, W4, 2); p.poly([[x + 2, hip - 1], [x + 6, hip - 1], [x + 5, hip + 5], [x + 3, hip + 5]], W3); p.disc(x - 5, sh + 2, 3, B2); p.disc(x - 5, sh + 1, 2, B4);
    p.rect(x, sh - 3, 3, 4, S2); p.disc(x - 1, sh - 7, 5.6, B2); head(p, x + 1, sh - 7, 4.5, F, 1, face(v, { brow: 1 })); p.poly([[x - 6, sh - 8], [x - 3, sh - 13], [x + 4, sh - 13], [x + 5, sh - 9], [x - 1, sh - 9]], B2); p.line(x - 3, sh - 12, x + 3, sh - 12, B4); for (let i = 0; i < 5; i++) p.disc(x - 6 - i * .4, sh - 4 + i * 3, 1.8, i & 1 ? B1 : B3);
    const up = !v.talking && v.t % 6 > 4.6 ? 5 : 0; arm(p, x + 5, sh + 4, x + 10, sh + 8 - up, [A1, A2], F, 2); p.rect(x + 9, sh + 4 - up, 5, 5, B5); p.rect(x + 13, sh + 4 - up, 1, 5, B3); if (!up) p.px(x + 11 + Math.round(Math.sin(v.t * 2)), sh + 1, B4);
  },
  // Kyselo: hubený, šedý kabát až na zem, knír dolů a deska s papíry.
  kyselo(p, v) {
    const b = frame(p, v, { leg: 18, torso: 14, w: 5.5, coat: [P2, B1, B2], skirt: 1, boots: [P2, P1] }), { x, sh, hip, swing } = b; p.line(x + 1, sh + 2, x + 1, Y - 5, P2); for (let i = 0; i < 5; i++) p.px(x + 3, sh + 3 + i * 4, W5); p.rect(x - 6, hip - 2, 13, 2, P2); for (const s of [-1, 1]) { p.rect(x + s * 6 - 1, sh, 4, 2, W5); p.rect(x + s * 6 - 1, sh + 2, 4, 2, W4); }
    arm(p, x - 5, sh + 4, x + 5, sh + 13, [P2, B1], F, -2); p.poly([[x + 3, sh + 6], [x + 12, sh + 4], [x + 13, sh + 14], [x + 4, sh + 16]], W3); p.poly([[x + 4, sh + 7], [x + 11, sh + 5], [x + 12, sh + 12], [x + 5, sh + 14]], B5); for (const o of [2, 4]) p.line(x + 6, sh + 6 + o, x + 10, sh + 5 + o, B2);
    p.rect(x, sh - 4, 3, 5, S2); head(p, x + 1, sh - 9, 4.4, F, 1, face(v)); p.poly([[x - 5, sh - 9], [x - 4, sh - 14], [x + 4, sh - 14], [x + 6, sh - 11]], B1); p.line(x - 3, sh - 14, x + 3, sh - 14, B3); p.line(x + 2, sh - 7, x + 1, sh - 3, P3); p.line(x + 5, sh - 7, x + 6, sh - 3, P3); p.px(x + 3, sh - 7, P3);
    const q = v.anim === 'idle' ? Math.sin(v.t * 9) * 1.3 : 0; arm(p, x + 5, sh + 4, x + 9 + q, sh + 9, [B1, B2], F, 3); p.line(x + 9 + q, sh + 8, x + 13 + q, sh + 1, B5);
  },
  // Jalovec: holohlavý, zástěra, rukávy vyhrnuté, přes rameno obvazy.
  jalovec(p, v) {
    const b = frame(p, v, { leg: 13, torso: 14, w: 7.5, coat: [V1, V2, V3], legs: [W1, W2] }), { x, sh, hip, swing } = b; p.poly([[x - 5, sh + 4], [x + 6, sh + 4], [x + 8, Y - 9], [x - 7, Y - 9]], B4); p.line(x + 7, sh + 6, x + 8, Y - 10, B2); for (const [i, j, r] of [[0, 9, 2], [4, 15, 1.6], [-3, 18, 1.4]]) p.disc(x + i, sh + j, r, W3); p.line(x - 6, sh + 1, x + 6, hip - 3, B5, 2); p.line(x - 6, sh + 3, x + 6, hip - 1, B2);
    p.rect(x, sh - 3, 4, 4, S2); head(p, x + 1, sh - 6, 5, F, 1, face(v)); p.line(x - 2, sh - 10, x + 1, sh - 11, F[2]); for (let i = -4; i < 5; i++) p.rect(x + 1 + i, sh - 3 + (Math.abs(i) < 3 ? 1 : 0), 1, 4 - Math.abs(i) * .5, B2); p.rect(x + 1, sh - 2, 3, 1, v.talking && Math.floor(v.t * 9) & 1 ? P1 : B1); p.line(x - 4, sh - 8, x - 4, sh - 5, B2);
    arm(p, x - 7, sh + 4, x - 7 - swing * .5, hip + 1, F, F, -1); const w = v.t * 3; arm(p, x + 7, sh + 4, x + 10, sh + 11, F, F, 2); p.disc(x + 11, sh + 10, 2.6, B5); p.disc(x + 11, sh + 10, 1, B2); p.line(x + 11, sh + 12, x + 11 + Math.sin(w), sh + 18, B4);
  },
  // Bělka: malá, prsteny na všech prstech, pod paží kniha nájmů a na hlavě drdol s brkem.
  belka(p, v) {
    const b = frame(p, v, { leg: 13, torso: 12, w: 6.5, coat: [W2, S2, S3], skirt: 4, lean: 1 }), { x, sh, hip } = b; p.poly([[x - 6, sh + 1], [x + 1, sh - 2], [x + 7, sh + 2], [x + 6, sh + 7], [x - 5, sh + 7]], D2); p.line(x - 6, sh + 1, x + 1, sh - 2, B5); p.rect(x - 6, hip - 3, 13, 2, W5); for (const o of [0, 4]) p.rect(x - 4 + o, hip - 1, 1, 5 + o % 3, W5);
    p.poly([[x - 9, sh + 5], [x - 2, sh + 4], [x - 1, sh + 15], [x - 8, sh + 16]], V2); p.line(x - 9, sh + 5, x - 2, sh + 4, V4); p.line(x - 8, sh + 16, x - 1, sh + 15, B5); arm(p, x - 5, sh + 4, x - 3, sh + 13, [W2, S2], F, -4);
    p.disc(x - 1, sh - 7, 5.8, W3); p.disc(x - 3, sh - 14, 3.4, W3); p.disc(x - 4, sh - 15, 1.6, W5); p.line(x - 7, sh - 17, x + 2, sh - 12, B5); head(p, x + 1.5, sh - 6, 4.4, F, 1, face(v)); p.poly([[x - 5, sh - 7], [x - 3, sh - 12], [x + 4, sh - 12], [x + 6, sh - 8], [x, sh - 9]], W3); p.line(x - 3, sh - 11, x + 3, sh - 11, W4);
    const q = v.talking ? Math.sin(v.t * 7) * 3 : 0; arm(p, x + 5, sh + 4, x + 11, sh + 8 - q, [S2, S3], F, 2); p.px(x + 11, sh + 7 - q, F3); p.px(x + 12, sh + 9 - q, F4); p.px(x + 10, sh + 9 - q, A3);
  },
  // Čára: vysoká hostinská, šátek přes čelo, svazek klíčů a svíčka.
  cara(p, v) {
    const b = frame(p, v, { leg: 15, torso: 13, w: 6, coat: [V1, V2, V4], skirt: 3 }), { x, sh, hip } = b; p.poly([[x - 1, hip - 2], [x + 6, hip - 2], [x + 7, Y - 5], [x - 3, Y - 5]], D2); p.line(x + 6, hip, x + 7, Y - 6, B2); p.rect(x - 5, hip - 3, 12, 2, W2); p.disc(x - 5, hip + 3, 2.4, W5); p.disc(x - 5, hip + 3, 1.2, V1); for (const o of [-7, -5, -3]) p.line(x + o, hip + 5, x + o, hip + 9, W4);
    p.disc(x - 1, sh - 8, 5.8, W1); p.limb(x - 5, sh - 7, x - 7, sh + 7, 2.4, 1.4, W1); p.line(x - 6, sh - 5, x - 7, sh + 4, W3); p.rect(x, sh - 4, 3, 5, S2); head(p, x + 1, sh - 8, 4.4, F, 1, face(v)); p.poly([[x - 6, sh - 9], [x - 3, sh - 14], [x + 4, sh - 14], [x + 6, sh - 10], [x, sh - 10]], S3); p.line(x - 5, sh - 11, x + 5, sh - 11, B5); p.line(x - 6, sh - 9, x - 10, sh - 6, S3, 2);
    arm(p, x - 5, sh + 4, x - 5, hip, [V1, V2], F, -3); arm(p, x + 5, sh + 4, x + 11, sh + 6, [V2, V4], F, 2); p.rect(x + 8, sh + 4, 7, 1, W5); p.rect(x + 10, sh - 1, 3, 5, B5); p.disc(x + 11, sh - 3, 1.5, F3); p.px(x + 11, sh - 5 - (Math.floor(v.t * 8) & 1), F4);
  },
  // Dvoják: půl kabátu modrá, půl šedá, úsměv na obě strany a krosna.
  dvojak(p, v) {
    const b = frame(p, v, { leg: 11, torso: 13, w: 7.5, coat: [B1, B2, B3], legs: [A1, B1], lean: 1 }), { x, sh, hip } = b; p.rect(x - 16, sh - 9, 9, 24, W2); p.rect(x - 16, sh - 9, 2, 24, W4); for (const [j, c] of [[-7, A2], [-1, S3], [5, B4], [10, V3]]) p.rect(x - 14, sh + j, 7, 4, c); p.rect(x - 18, sh - 11, 11, 2, W4); p.line(x - 13, sh - 16, x - 13, sh - 11, B3); p.disc(x - 13, sh - 17, 2, W5);
    for (let y = Math.round(sh) + 1; y < hip + 3; y++) for (let i = -9; i < 1; i++) if (p.get(x + i, y) === B2 || p.get(x + i, y) === B3) p.px(x + i, y, i < -5 ? A3 : A2); p.line(x + 1, sh + 1, x, hip + 2, P2); for (let i = 0; i < 3; i++) p.px(x + 3, sh + 4 + i * 4, W5); p.rect(x - 8, hip - 2, 17, 2, W2); p.disc(x + 5, hip + 2, 3, W4); p.rect(x + 4, hip - 1, 3, 1, W2);
    p.rect(x, sh - 2, 4, 3, S2); head(p, x + 1.5, sh - 6, 5, F, 1, { ...face(v), mouth: v.talking && Math.floor(v.t * 9) & 1 ? 'open' : 'grin' }); p.line(x + 1, sh - 4, x + 6, sh - 4, W2); p.rect(x - 7, sh - 11, 18, 2, W3); p.rect(x - 7, sh - 11, 18, 1, W5); p.poly([[x - 4, sh - 11], [x - 2, sh - 16], [x + 5, sh - 16], [x + 7, sh - 11]], W3); p.rect(x - 4, sh - 13, 11, 1, A3); p.line(x + 6, sh - 14, x + 11, sh - 20, B5);
    const q = Math.sin(v.t * 2.4) * 1.5; arm(p, x - 7, sh + 4, x - 9, sh + 11 + q, [A1, A2], F, -2); arm(p, x + 7, sh + 4, x + 12, sh + 7 - q, [B1, B2], F, 2); p.disc(x + 13, sh + 4 - q, 1.8, F3); p.px(x + 12, sh + 3 - q, F4);
  },
  // Vrba: dlouhý jako svíčka, vousy zastrčené za opaskem, pod paží kronika na řetízku.
  vrba(p, v) {
    const b = frame(p, v, { leg: 17, torso: 15, w: 5.5, coat: [P3, P4, P5], skirt: 2, lean: 2 }), { x, sh, hip } = b; p.rect(x - 5, hip - 2, 12, 2, W4); arm(p, x - 5, sh + 4, x - 3, sh + 14, [P3, P4], F, -4); p.poly([[x - 11, sh + 7], [x - 2, sh + 5], [x - 1, sh + 18], [x - 10, sh + 20]], W2); p.line(x - 11, sh + 7, x - 2, sh + 5, W4); p.line(x - 1, sh + 6, x - 1, sh + 18, B5); p.rect(x - 8, sh + 11, 4, 3, W5); for (let i = 0; i < 5; i++) p.px(x - 2 + i, sh + 18 - (i & 1), B3);
    p.rect(x + 1, sh - 3, 3, 4, S2); head(p, x + 2, sh - 8, 4.6, F, 1, face(v)); for (let j = 0; j < 20; j++) { const k = 3.4 - j * .13; p.rect(x + 3 - k + (j > 9 ? Math.sin(v.t * 1.4 + j * .3) * .5 : 0), sh - 5 + j, k * 2, 1, j % 4 === 3 ? B3 : B4); } p.rect(x + 3, sh - 4, 2, 1, P1); p.poly([[x - 5, sh - 8], [x - 5, sh - 13], [x + 5, sh - 14], [x + 7, sh - 10]], P3); p.rect(x - 6, sh - 10, 13, 2, P5); p.line(x - 5, sh - 8, x - 6, sh - 1, B3, 2);
    arm(p, x + 5, sh + 4, x + 10, sh + 11, [P4, P5], F, 2); p.line(x + 10, sh + 11, x + 11, Y, W4); p.line(x + 9, sh + 11, x + 10, Y, W2);
  },
  // Matěj: stařeček s velkýma ušima, na zádech zvon větší než on.
  matej(p, v) {
    const b = frame(p, v, { leg: 9, torso: 11, w: 7, coat: [W1, W2, W3], legs: [B1, B2], lean: 4, gait: 3.4 }), { x, sh } = b, X = x - 11, T = sh - 8; for (let j = 0; j < 21; j++) { const k = j < 3 ? 3 + j : j < 15 ? 6 + (j - 3) * .16 : 8 + (j - 15) * .8; for (let i = -k; i <= k; i++) p.px(X + i, T + j, i < -k * .5 ? W5 : i > k * .5 ? W2 : W4); } p.rect(X - 7, T + 13, 14, 1, W2); p.rect(X - 6, T + 5, 12, 1, W2); p.rect(X - 11, T + 20, 23, 2, W3); p.disc(X, T - 2, 2.4, W3); p.line(X + 3, T + 13, X + 6, T + 20, P1); p.line(X, T + 4, x + 4, sh + 5, W1, 2);
    p.poly([[x - 5, sh + 1], [x + 2, sh - 1], [x + 7, sh + 3], [x + 3, sh + 5]], V3); head(p, x + 3, sh - 5, 4.8, F, 1, face(v)); p.disc(x - 1, sh - 5, 2.6, F[2]); p.disc(x - 1, sh - 5, 1.2, S2); p.poly([[x - 2, sh - 8], [x, sh - 11], [x + 6, sh - 11], [x + 8, sh - 8]], V2); p.line(x, sh - 11, x + 5, sh - 11, V4); p.rect(x + 3, sh - 2, 5, 3, B4); p.rect(x + 4, sh - 2, 2, 1, P1);
    const q = v.anim === 'idle' && !v.talking ? Math.abs(Math.sin(v.t * 3)) * 3 : 0; arm(p, x + 6, sh + 4, x + 11, sh + 9 - q, [W2, W3], F, 2); p.line(x + 11, sh + 2 - q, x + 11, sh + 11 - q, B2); p.disc(x + 11, sh + 12 - q, 2.4, B2); p.px(x + 10, sh + 11 - q, B4);
  },
});
const body = side => side === 'modra' ? [A1, A2, A3] : [P3, B1, B2], down = new Pix(50, 24), back = new Pix(44, 26);
function lying(p, x, y, t, side) { // ležící voják: hlava vlevo, jedna noha pokrčená
  const [d, m, l] = body(side), b = Math.sin(t * 2.2) > .2 ? 1 : 0; p.limb(x + 23, y - 3, x + 38, y - 2, 2.8, 2, d); p.limb(x + 22, y - 5, x + 30, y - 11, 2.8, 2.2, m); p.limb(x + 30, y - 11, x + 35, y - 3, 2.2, 1.8, m); p.rect(x + 36, y - 4, 5, 4, W2); p.rect(x + 33, y - 3, 5, 3, W2);
  p.poly([[x + 9, y], [x + 8, y - 6 - b], [x + 14, y - 8 - b], [x + 24, y - 7], [x + 25, y]], m); p.line(x + 10, y - 7 - b, x + 22, y - 7, l); p.line(x + 10, y - 1, x + 24, y - 1, d); p.rect(x + 14, y - 8 - b, 3, 8, B5); p.px(x + 15, y - 5, S3); p.limb(x + 11, y - 5, x + 18, y - 3, 1.8, 1.5, d); p.disc(x + 19, y - 4 - b, 1.7, F[2]);
  p.disc(x + 4, y - 5, 4.3, F[1]); p.disc(x + 3.6, y - 5.6, 3.4, F[2]); p.rect(x, y - 8, 9, 2, B5); p.px(x + 4, y - 10, W3); p.line(x + 1, y - 9, x + 6, y - 10, W3); p.px(x + 5, y - 5, P1);
}
/** Raněný na zemi. */
export function paintWounded(easel, v, side) { down.clear(); lying(down, 4, 20, Math.floor(v.t * 8) / 8, side); down.outline(P1); easel.figure({ buf: down, ox: 25, oy: 20 }, v.x, v.y, 1); }
/** Raněný přes hrdinova ramena. */
export function paintCarried(easel, h, side) {
  const [d, m, l] = body(side), p = back, sw = Math.sin((h.stride ?? h.x) * .22) * 1.5; p.clear(); p.poly([[8, 8], [14, 4], [27, 4], [34, 8], [31, 13], [11, 13]], m); p.line(14, 4, 27, 4, l); p.line(11, 12, 31, 12, d); p.limb(32, 9, 35 + sw * .4, 20, 2.6, 2, d); p.limb(30, 9, 32 + sw * .6, 21, 2.6, 2, m); p.rect(31 + sw * .6, 21, 5, 3, W2); p.limb(12, 10, 10 - sw * .5, 20, 1.9, 1.5, d); p.disc(10 - sw * .5, 21, 1.6, F[2]); p.disc(7, 9, 4, F[1]); p.disc(6.5, 8.5, 3.2, F[2]); p.rect(3, 6, 8, 2, B5); p.line(4, 5, 9, 4, W3); p.outline(P1);
  easel.figure({ buf: p, ox: 21, oy: 13 }, h.x, h.y - 24, h.facing ?? 1);
}
/** Dvojákova bedna na zádech: polovina modrá, polovina šedá. */
export function paintCrate(easel, h) {
  const f = h.facing ?? 1, x = easel.wx(h.x) - f * 12, y = h.y - 29; easel.box(x - 7, y, 14, 14, P1); easel.box(x - 6, y + 1, 12, 12, W3); easel.box(x - 6, y + 1, 12, 1, W5); easel.box(x - 6, y + 6, 12, 1, W1); easel.box(x - 6, y + 10, 12, 2, A2); easel.box(x, y + 10, 6, 2, B3); easel.box(x - 4, y - 2, 3, 3, W5); easel.box(x + 1, y - 1, 3, 2, W4);
}
/** Zvon ulitý z mečů a lopat; visí na trámech nad rynkem v Dlani. */
export function paintBell(easel, x0) {
  const x = Math.round(easel.wx(x0)), t = performanceTick(), a = Math.sin(t * 1.1) * 1.6, y = 128; if (x < -50 || x > 530) return; const box = (i, j, w, h, c) => easel.box(x + i, j, w, h, c, LAYER.NEAR);
  for (const s of [-24, 21]) { box(s, 108, 4, 116, W2); box(s, 108, 1, 116, W4); box(s + 3, 108, 1, 116, P1); } box(-30, 106, 60, 5, W3); box(-30, 106, 60, 1, W5); box(-30, 111, 60, 1, P1); box(-2, 112, 4, y - 112, B1);
  for (let j = 0; j < 30; j++) { const k = j < 5 ? 5 + j : j < 22 ? 10 + (j - 5) * .14 : 12.4 + (j - 22) * .75, o = a * j / 30; for (let i = -Math.round(k); i <= k; i++) easel.put(x + i + o, y + j, i < -k * .55 ? B3 : i > k * .5 ? P3 : (i * 5 + j * 3) % 23 === 0 ? A2 : i > 0 ? B1 : B2); } box(-17 + a, y + 29, 35, 2, B1); easel.disc(x + a * 1.7, y + 32, 3, B2);
}
let tick = 0; const performanceTick = () => tick += 1 / 60;
