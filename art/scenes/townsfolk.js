// Lidé z městečka, celé postavy. Kdo má jméno, má obrys a dá se s ním mluvit; kolemjdoucí obrys nemají.
// Buffer 72x76, chodidla na (36, 66), kouká doprava. Póza se mění 12x za sekundu, krok jede podle ujeté dráhy.
import { C } from '../palette.js';
import { Pix } from '../pix.js';
import { LAYER } from '../light.js';
import { foot, ik } from '../rig.js';
import { COATS, HAIRS, SKIN, arm, head } from './crowd.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F2, F3, F4, A1, A2, A3, D1 } = C;
const X = 36, Y = 66, FACE = SKIN[1];
const buf = new Pix(72, 76);

/** Nohy a trup. Vrací body, na které se věší hlava a ruce: { x, hip, sh (ramena), walk }. */
export function frame(p, v, { leg = 13, torso = 13, w = 6, coat, legs = [P2, P3], boots = [W2, W1], skirt = 0, lean = 0, gait = 5 }) {
  const walk = v.anim === 'walk', ph = v.stride / (gait * 3.6), sit = v.anim === 'sit';
  const bob = walk ? Math.abs(Math.cos(ph * Math.PI * 2)) * 1.3 : Math.sin(v.t * 2 + (v.seed ?? 0)) > .4 ? .6 : 0;
  const hip = Y - leg - (walk ? bob - .6 : 0) + (sit ? leg - 4 : 0), sh = hip - torso + (walk ? 0 : bob), x = X, top = x + lean + (walk ? 1 : 0);
  const f = walk ? foot(ph, gait, 3, .58) : [3, 0], b = walk ? foot(ph + .5, gait, 3, .58) : [-3, 0];
  const shoe = ([fx, fy], c) => { p.rect(Math.round(x + fx) - 2, Math.round(Y + fy) - 2, 6, 2, c[0]); p.rect(Math.round(x + fx) - 2, Math.round(Y + fy), 6, 1, c[1]); };
  if (sit) for (const [o, c] of [[-2, legs[0]], [1, legs[1]]]) { const s = Math.sin(v.t * 2.2 + o) * 1.6; p.limb(x + o, hip, x + 7 + o, hip, 2.2, 1.9, c); p.limb(x + 7 + o, hip, x + 7 + o + s, hip + 10, 1.8, 1.5, c); p.rect(x + 5 + o + s, hip + 10, 6, 3, boots[0]); }
  else if (skirt) {
    shoe(b, boots); shoe(f, boots);
    const sway = walk ? Math.sin(ph * Math.PI * 4) * 1.2 : Math.sin(v.t * 1.4) * .5, lo = Y - 3, k = Math.max(w + skirt, walk ? Math.abs(f[0] - b[0]) * .5 + 5 : 0);
    p.poly([[x - w + 1, hip - 2], [x + w - 1, hip - 2], [x + k + sway, lo], [x - k + sway, lo]], coat[1]);
    for (const q of [-.5, .1, .6]) p.line(x + q * w, hip + 2, x + q * k + sway, lo - 1, coat[0]); p.line(x - w + 1, hip, x - k + sway + 1, lo - 1, coat[2]); p.line(x - k + sway, lo, x + k + sway, lo, coat[0]);
  } else for (const [q, o, c] of [[b, -2, legs[0]], [f, 2, legs[1]]]) { const kn = ik(x + o, hip, x + q[0], Y + q[1] - 2, leg * .52, leg * .52, 1); p.limb(x + o, hip, kn[0], kn[1], 2.6, 2.1, c); p.limb(kn[0], kn[1], x + q[0], Y + q[1] - 3, 2, 1.7, c); shoe(q, boots); }
  p.poly([[top - w + 1, sh], [top + w - 1, sh], [top + w + .5, sh + 4], [x + w, hip + 3], [x - w, hip + 3], [top - w - .5, sh + 4]], coat[1]);
  for (let y = Math.round(sh) + 1; y < hip + 3; y++) { const k = (y - sh) / (hip - sh), m = top + (x - top) * k; p.over(m + w - 1, y, coat[0]); p.over(m + w - 2, y, coat[0]); if (y < sh + 9) p.over(m - w + 1, y, coat[2]); }
  return { x: top, hip, sh, walk, ph, swing: walk ? Math.sin(ph * Math.PI * 2) * 5 : 0 };
}
export const face = (v, more) => ({ blink: (v.t + (v.seed ?? 0) * 1.3) % 3.4 < .14, mouth: v.talking && Math.floor(v.t * 9) % 2 ? 'open' : '', ...more });

const NAMED = {
  // Kovářka: široká ramena, holé ruce, kožená zástěra, ohořelý cop. Kladivo nikdy neodkládá.
  mechova(p, v) {
    const hit = v.anim === 'work' ? (v.t * 1.05) % 1 : 0, up = hit < .55 ? Math.min(1, hit / .4) : Math.max(0, 1 - (hit - .55) / .07), b = frame(p, v, { leg: 14, torso: 14, w: 9, coat: [P3, P4, P5], legs: [P2, P2], skirt: 1, lean: v.anim === 'work' ? 2 : 0 }), { x, sh, hip } = b;
    arm(p, x - 8, sh + 3, x - 6 + (v.anim === 'work' ? 15 : 0), v.anim === 'work' ? sh + 11 : hip, FACE, FACE, -2);
    p.poly([[x - 5, sh + 4], [x + 6, sh + 4], [X + 8, Y - 6], [X - 7, Y - 6]], W3); p.line(x - 5, sh + 4, X - 7, Y - 7, W5); p.line(x + 6, sh + 4, X + 8, Y - 7, W2); p.line(x - 5, sh + 4, x - 3, sh, W2); p.line(x + 6, sh + 4, x + 4, sh, W2); p.rect(x - 7, hip - 1, 15, 2, W1); for (const [i, j] of [[-2, 12], [3, 17], [1, 9]]) p.rect(x + i, sh + j, 2, 1, W1);
    p.rect(x - 2, sh - 3, 5, 5, S2); p.disc(x - 1, sh - 7, 6.2, W4); head(p, x + 1, sh - 7, 5, FACE, 1, face(v, { brow: v.anim === 'work' }));
    p.poly([[x - 6, sh - 8], [x - 4, sh - 14], [x + 3, sh - 14], [x + 6, sh - 10], [x - 1, sh - 10]], W4); p.line(x - 3, sh - 13, x + 2, sh - 13, W5); p.rect(x - 6, sh - 11, 12, 2, V3); p.rect(x - 6, sh - 11, 12, 1, V5);
    for (let i = 0; i < 6; i++) p.disc(x - 7 - (i > 3 ? 1 : 0), sh - 4 + i * 3, 2 - i * .16, i & 1 ? W3 : i > 4 ? P2 : W4);
    const hx = x + 9 + up * -2, hy = v.anim === 'work' ? sh + 10 - up * 20 : hip - 2; arm(p, x + 7, sh + 3, hx, hy, FACE, FACE, 4);
    if (v.anim === 'work') { const a = -1.9 + (1 - up) * 1.9, ex = hx + Math.cos(a) * 13, ey = hy + Math.sin(a) * 13 + (1 - up) * 1; p.line(hx, hy, ex, ey, W4, 2); p.limb(ex - Math.sin(a) * -4, ey - 4 * Math.cos(a), ex - Math.sin(a) * 4, ey + 4 * Math.cos(a), 2.6, 2.6, B1); p.px(ex, ey - 2, B3); }
    else { p.line(hx, hy, hx + 2, Y - 5, W4, 2); p.rect(hx - 3, Y - 6, 11, 7, B1); p.rect(hx - 3, Y - 6, 11, 1, B3); p.rect(hx + 6, Y - 5, 2, 6, P3); }
  },
  // Sudý: dlouhý kabát se sedmi knoflíky, plochý klobouk. Mezi prsty mu chodí kostka.
  sudy(p, v) {
    const b = frame(p, v, { leg: 17, torso: 14, w: 5.5, coat: [P1, P2, P3], skirt: 2, boots: [P2, P1], lean: 1 }), { x, sh, hip } = b;
    p.line(x + 1, sh + 2, x + 1, Y - 5, P1); for (let i = 0; i < 7; i++) p.rect(x + 2, sh + 3 + i * 4, 2, 2, i === 6 ? P4 : W5);
    p.poly([[x - 6, sh + 2], [x, sh - 2], [x + 6, sh + 2], [x + 2, sh + 5]], P4); p.line(x - 6, sh + 2, x, sh - 2, P5); p.rect(x - 1, sh - 4, 3, 4, S2);
    head(p, x + 1, sh - 8, 4.4, FACE, 1, face(v)); p.rect(x - 1, sh - 5, 6, 1, P3); p.rect(x + 4, sh - 4, 2, 2, P3); p.rect(x - 7, sh - 12, 16, 2, P2); p.rect(x - 7, sh - 12, 9, 1, P4); p.rect(x - 4, sh - 15, 10, 3, P3); p.rect(x - 4, sh - 13, 10, 1, W4);
    arm(p, x - 5, sh + 4, x - 4, hip + 3, [P1, P2], FACE, -2); const k = v.t * 1.7 % 1, hop = Math.sin(k * Math.PI) * 11; arm(p, x + 5, sh + 4, x + 12, sh + 8, [P2, P3], FACE, 2); const dx = x + 10, dy = sh + 1 - hop; p.rect(dx, dy, 5, 5, B5); p.rect(dx + 4, dy + 1, 1, 4, B2); p.rect(dx, dy + 4, 5, 1, B2); p.px(dx + 1, dy + 1, P1); if (k > .5) p.px(dx + 3, dy + 3, P1);
  },
  // Matlová: kulatá, šátek, klíče od pokojů u pasu, koště
  matlova(p, v) {
    const s = v.talking ? 0 : Math.sin(v.t * 3.2), b = frame(p, v, { leg: 10, torso: 11, w: 8, coat: [V1, V2, V3], skirt: 3, lean: 1 }), { x, sh, hip } = b;
    p.poly([[x - 3, hip - 3], [x + 7, hip - 3], [X + 9, Y - 5], [X - 3, Y - 5]], B3); p.line(X + 9, Y - 5, x + 7, hip - 3, B2); p.line(x - 3, hip - 3, X - 3, Y - 6, B4); p.rect(x - 8, hip - 4, 17, 2, W3); for (let i = 0; i < 3; i++) p.rect(x - 7 + i * 2, hip - 2, 1, 4 + i % 2, W5);
    p.disc(x, sh - 6, 6.4, D1); head(p, x + 1.5, sh - 6, 4.6, FACE, 1, face(v)); p.poly([[x - 6, sh - 6], [x - 3, sh - 13], [x + 4, sh - 12], [x + 7, sh - 8], [x, sh - 9]], P5); p.line(x - 4, sh - 11, x + 3, sh - 12, D1); p.disc(x + 1, sh, 2, P5); p.px(x + 1, sh, P3);
    const bx = x + 9 + s * 2, by = Y - 14; p.line(bx - 3 + s * -2, sh - 5, bx + s * 3, Y - 6, W4, 2); p.poly([[bx + s * 3 - 2, Y - 9], [bx + s * 3 + 3, Y - 9], [bx + s * 5 + 6, Y], [bx + s * 5 - 5, Y]], W5); for (let i = -3; i < 6; i += 2) p.line(bx + s * 3 + i * .4, Y - 8, bx + s * 5 + i, Y - 1, W3);
    arm(p, x - 6, sh + 3, bx - 2, sh + 4, [V1, V2], FACE, 1); arm(p, x + 6, sh + 3, bx, by - 1, [V2, V3], FACE, 2);
  },
  // Kubát: strážný, přilba se širokým okrajem, halapartna o kus vyšší než on
  kubat(p, v) {
    const { x, sh, hip } = frame(p, v, { leg: 15, torso: 14, w: 8, coat: [P2, A1, A2], legs: [P2, P3], boots: [W2, P1] }), sx = x + 12;
    p.line(sx, 6, sx, Y, W3, 2); p.line(sx - 1, 12, sx - 1, Y, W4); p.poly([[sx - 1, 14], [sx + 1, 1], [sx + 3, 14]], B3); p.poly([[sx + 2, 13], [sx + 10, 11], [sx + 11, 20], [sx + 2, 20]], B2); p.line(sx + 10, 11, sx + 11, 20, B4); p.poly([[sx - 1, 14], [sx - 6, 16], [sx - 1, 19]], B1); p.rect(sx - 1, 21, 4, 2, W5);
    p.poly([[x - 4, sh + 3], [x + 5, sh + 3], [x + 6, hip + 6], [x - 5, hip + 6]], B3); p.rect(x + 1, sh + 3, 5, hip - sh + 4, A2); p.rect(x - 3, sh + 8, 3, 3, A1); p.rect(x + 2, sh + 13, 3, 3, B4); p.rect(x - 8, hip - 1, 17, 2, W2); p.rect(x - 1, hip - 1, 3, 2, W5);
    p.rect(x - 9, sh, 6, 5, B1); p.rect(x - 9, sh, 6, 1, B3); p.rect(x - 2, sh - 3, 5, 4, S2); head(p, x + 1, sh - 7, 4.8, FACE, 1, face(v)); p.rect(x - 1, sh - 4, 6, 1, W2); p.rect(x - 8, sh - 11, 18, 2, B1); p.rect(x - 8, sh - 11, 10, 1, B3); p.poly([[x - 5, sh - 11], [x - 2, sh - 16], [x + 4, sh - 16], [x + 7, sh - 11]], B1); p.line(x - 4, sh - 12, x - 2, sh - 15, B4);
    arm(p, x - 7, sh + 4, x - 5, hip + 1, [P2, A1], FACE, -2); arm(p, x + 7, sh + 4, sx, sh + 8, [A1, A2], FACE, 1);
  },
  // Ťuhýk: kluk na střeše, čepice z peří, komíhá nohama
  tuhyk(p, v) {
    const { x, sh } = frame(p, { ...v, anim: v.anim === 'idle' ? 'sit' : v.anim }, { leg: 9, torso: 9, w: 5, coat: [W1, W2, W4], legs: [A1, A2], boots: [S2, S1] });
    head(p, x + 1, sh - 5, 4.6, FACE, 1, face(v)); p.poly([[x - 5, sh - 6], [x - 4, sh - 11], [x + 4, sh - 11], [x + 6, sh - 7]], V3); p.line(x - 4, sh - 10, x + 3, sh - 11, V5); for (const [i, c] of [[0, B4], [2, A3], [4, P5]]) p.line(x - 3 + i, sh - 10, x - 7 + i, sh - 17 + i, c, i ? 1 : 2);
    arm(p, x - 4, sh + 3, x - 6, sh + 9, [W1, W2], FACE, -1); arm(p, x + 4, sh + 3, x + 9, sh + 5, [W2, W4], FACE, 1); p.rect(x + 9, sh + 2, 4, 4, S2); p.px(x + 10, sh + 2, V4);
  },
  // Řepka: trhovkyně, hlas větší než ona. V jedné ruce řepa.
  repka(p, v) {
    const w = Math.sin(v.t * 5) > 0 ? 2 : 0, call = v.t % 6 < 1.6 || v.talking, { x, sh, hip } = frame(p, v, { leg: 12, torso: 12, w: 7, coat: [W2, W4, W5], skirt: 3 });
    p.poly([[x - 4, sh], [x + 5, sh], [x + 1, sh + 6]], B4); p.poly([[x - 5, hip - 2], [x + 6, hip - 2], [X + 8, Y - 5], [X - 6, Y - 5]], V4); p.line(x - 5, hip - 2, X - 6, Y - 6, V5);
    p.disc(x - 1, sh - 7, 6, W2); p.limb(x - 6, sh - 5, x - 8, sh + 5, 2.4, 1.2, W2); head(p, x + 1, sh - 6, 4.7, FACE, 1, face(v, call ? { mouth: 'open' } : {})); p.poly([[x - 6, sh - 7], [x - 3, sh - 13], [x + 4, sh - 12], [x + 6, sh - 8], [x, sh - 10]], W2); p.rect(x - 5, sh - 11, 10, 2, V4);
    arm(p, x - 6, sh + 3, x - 9, hip - 2, [W3, W4], FACE, -3); const hy = call ? sh - 7 - w : sh + 7; arm(p, x + 6, sh + 3, x + 11, hy, [W3, W4], FACE, 2); p.disc(x + 12, hy - 4, 3.4, P5); p.disc(x + 11, hy - 5, 1.6, D1); p.line(x + 12, hy - 7, x + 10, hy - 11, V4); p.line(x + 12, hy - 7, x + 14, hy - 11, V5);
  },
  // Klika: zámečník a zastavárník, ověšený klíči, sklíčko v oku
  klika(p, v) {
    const { x, sh, hip } = frame(p, v, { leg: 14, torso: 14, w: 6, coat: [V1, V3, V4], legs: [P3, P4], lean: 2 }), g = Math.sin(v.t * 2.6);
    p.poly([[x - 4, sh + 1], [x + 5, sh + 1], [x + 3, hip], [x - 3, hip]], W4); p.line(x, sh + 1, x, hip, W2); for (let i = 0; i < 7; i++) { const kx = x - 6 + i * 2, o = Math.round(Math.sin(v.t * 2.6 + i) * .7); p.rect(kx + o, hip + 1, 1, 4 + i * 3 % 4, i & 1 ? W5 : B3); } p.rect(x - 7, hip, 14, 1, W1);
    p.rect(x, sh - 3, 3, 4, S2); head(p, x + 2, sh - 7, 4.4, FACE, 1, face(v)); p.poly([[x - 3, sh - 6], [x - 3, sh - 12], [x + 3, sh - 13], [x + 6, sh - 11], [x, sh - 9]], B2); p.disc(x + 6, sh - 7.5, 2, A3); p.px(x + 6, sh - 8, B5); p.rect(x + 3, sh - 3, 3, 4, B2);
    arm(p, x - 5, sh + 4, x - 7, hip - 1, [V1, V2], FACE, -3); arm(p, x + 5, sh + 4, x + 10, sh + 5 + g, [V2, V3], FACE, 2); const rx = x + 11, ry = sh + 8 + g; for (let a = 0; a < 12; a++) p.px(rx + Math.cos(a * .53) * 3, ry + Math.sin(a * .53) * 3, W5); for (const o of [-2, 1]) { p.line(rx + o, ry + 3, rx + o + g, ry + 9, B3); p.rect(rx + o + g, ry + 8, 2, 2, B3); }
  },
  // Slepý Ondřej: sedí na sudu, na klíně niněra, točí klikou. Oči má pod páskou.
  ondrej(p, v) {
    p.rect(X - 8, Y - 13, 14, 14, W3); for (const i of [-8, -3, 2]) p.rect(X + i, Y - 13, 1, 14, i < -5 ? W5 : W2); p.rect(X - 9, Y - 10, 16, 2, B1); p.rect(X - 9, Y - 3, 16, 2, B1);
    const nod = v.t * 1.1 % 1 < .3 ? 1 : 0, sh = Y - 27; p.limb(X, Y - 14, X + 8, Y - 13, 2.6, 2.2, P3); p.limb(X + 8, Y - 13, X + 8, Y - 3, 2, 1.7, P3); p.rect(X + 6, Y - 2, 7, 3, W2); p.limb(X - 1, Y - 14, X + 5, Y - 12, 2.4, 2.2, P2); p.limb(X + 5, Y - 12, X + 4, Y - 3, 1.9, 1.7, P2); p.rect(X + 2, Y - 2, 7, 3, W1);
    p.poly([[X - 6, sh], [X + 5, sh], [X + 7, Y - 12], [X - 8, Y - 12]], B1); p.line(X - 6, sh + 1, X - 7, Y - 13, B2); p.line(X + 5, sh + 1, X + 6, Y - 13, P3); head(p, X + 1, sh - 6 + nod, 4.8, FACE, 1, { blink: true, mouth: v.talking ? 'open' : '' }); p.rect(X - 4, sh - 8 + nod, 11, 3, P4); p.poly([[X - 5, sh - 8 + nod], [X - 3, sh - 13 + nod], [X + 4, sh - 13 + nod], [X + 6, sh - 9 + nod]], B4); p.poly([[X - 3, sh - 3 + nod], [X + 6, sh - 3 + nod], [X + 4, sh + 6], [X, sh + 4]], B4); p.line(X + 5, sh - 2 + nod, X + 4, sh + 5, B2);
    p.poly([[X - 4, sh + 9], [X + 9, sh + 6], [X + 13, sh + 10], [X + 10, sh + 14], [X - 3, sh + 15]], W4); p.line(X - 4, sh + 9, X + 9, sh + 6, S4); p.line(X - 3, sh + 15, X + 10, sh + 14, W2); p.rect(X + 2, sh + 9, 4, 3, W1); const a = v.t * 7, cx = X + 14, cy = sh + 10; p.line(cx, cy, cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, B2); arm(p, X + 5, sh + 3, cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, [P3, B1], FACE, 2); arm(p, X - 5, sh + 3, X + Math.round(Math.sin(v.t * 5)), sh + 9, [B1, B2], FACE, -2);
  },
  // Žejdlík: hostinský, dlouhý jak týden, utěrka přes rameno, pořád leští jeden džbánek
  zejdlik(p, v) {
    const { x, sh, hip } = frame(p, v, { leg: 17, torso: 16, w: 5.5, coat: [W1, W2, W4], legs: [P2, P3], lean: 1 }), g = Math.sin(v.t * 6) * 1.6;
    p.poly([[x - 4, sh + 5], [x + 5, sh + 5], [X + 6, Y - 6], [X - 5, Y - 6]], B3); p.line(X + 6, Y - 6, x + 5, sh + 5, B2); p.rect(x - 6, sh, 4, 11, B4); p.rect(x - 6, sh + 3, 4, 1, A2); p.rect(x - 6, sh + 8, 4, 1, A2); p.rect(x - 1, sh - 4, 3, 5, S2);
    head(p, x + 1, sh - 9, 4.6, FACE, 1, face(v)); p.rect(x - 1, sh - 7, 7, 2, W4); p.rect(x + 3, sh - 6, 4, 2, W3); p.px(x + 7, sh - 5, W4); p.rect(x - 5, sh - 12, 3, 5, W3); p.line(x - 2, sh - 14, x + 4, sh - 14, S4);
    p.rect(x + 9, sh + 7, 6, 8, B2); p.rect(x + 9, sh + 7, 2, 8, B4); p.rect(x + 15, sh + 9, 2, 4, B1); arm(p, x - 5, sh + 4, x + 8, sh + 12, [W1, W2], FACE, 2); arm(p, x + 5, sh + 4, x + 12 + g, sh + 9 + g * .5, [W2, W4], FACE, 3); p.rect(x + 11 + g, sh + 10, 4, 3, B4);
  },
  // Brblal: kulatý, zarostlý, ruce vyprávějí víc než pusa. Sedí.
  brblal(p, v) {
    const asleep = v.anim === 'sleep', { x, sh } = frame(p, { ...v, anim: 'sit' }, { leg: 9, torso: 12, w: 8, coat: [P3, P4, P5], legs: [W1, W2] }), T = v.t * 2.3, a = asleep ? 0 : Math.sin(T), b = asleep ? 0 : Math.sin(T * 1.7 + 1), d = asleep ? 4 : 0;
    p.poly([[x - 3, sh], [x + 5, sh], [x + 3, sh + 10]], W5); p.disc(x + d * .5, sh - 6 + d, 6, W3); head(p, x + 1 + d, sh - 7 + d, 4.8, FACE, 1, asleep ? { blink: true } : face(v, { mouth: Math.floor(v.t * 7) % 3 ? 'open' : '' })); p.poly([[x - 4 + d, sh - 5 + d], [x - 1 + d, sh - 3 + d], [x + 6 + d, sh - 3 + d], [x + 5 + d, sh + 3 + d], [x + d, sh + 4 + d]], W3); p.line(x + d, sh + d, x + 4 + d, sh + 1 + d, W4); if (!asleep && Math.floor(v.t * 7) % 3) p.rect(x + 3, sh - 3, 2, 2, P2); p.poly([[x - 6 + d, sh - 8 + d], [x - 2 + d, sh - 15 + d], [x + 7 + d, sh - 10 + d]], V3); p.line(x - 2 + d, sh - 15 + d, x + 6 + d, sh - 11 + d, V5);
    if (asleep) { arm(p, x + 5, sh + 4, x + 13, sh + 9, [P4, P5], FACE, 2); return; }
    arm(p, x - 6, sh + 4, x - 11 + a * 2, sh - 3 - b * 6, [P3, P4], FACE, -2); arm(p, x + 6, sh + 4, x + 13 + b * 2, sh - 2 + a * 7, [P4, P5], FACE, 2);
  },
  // Rohlena: lovkyně. Zelená kápě, luk na zádech, u pasu dva zajíci. Stojí bokem ke všem, i když s nimi mluví.
  rohlena(p, v) {
    const b = frame(p, v, { leg: 15, torso: 13, w: 6, coat: [V1, V2, V3], legs: [W1, W2], boots: [W2, P2], lean: 1 }), { x, sh, hip } = b, sway = Math.sin(v.t * 1.6) * .8;
    for (let i = -14; i <= 14; i++) p.px(x - 7 - (1 - (i / 14) ** 2) * 5, sh + 2 + i, i % 9 ? W4 : W2); p.line(x - 7, sh - 12, x - 7, sh + 16, B3);
    p.poly([[x - 7, sh + 1], [x, sh - 3], [x + 6, sh + 1], [x + 7, hip + 7], [x + 2, hip + 4], [x - 3, hip + 9], [x - 9, hip + 5]], V3); p.line(x - 7, sh + 2, x - 9, hip + 5, V4); p.line(x + 6, sh + 2, x + 7, hip + 6, V2); p.line(x + 1, sh, x + 2, hip + 3, V1); p.rect(x - 7, hip, 14, 2, W2); p.rect(x, hip, 2, 2, W5);
    for (const [o, l] of [[4, 11], [7, 9]]) { p.line(x + o, hip + 1, x + o + sway * .4, hip + 4, W5); p.limb(x + o + sway * .5, hip + 5, x + o + sway, hip + l, 1.7, 1.3, W4); p.px(x + o + sway, hip + l + 2, W2); p.px(x + o + sway - 1, hip + l + 3, W2); p.px(x + o + sway + 1, hip + l + 3, W2); }
    p.disc(x, sh - 7, 7, V2); head(p, x + 2, sh - 7, 4.5, FACE, 1, face(v)); p.poly([[x - 7, sh - 5], [x - 6, sh - 12], [x, sh - 16], [x + 6, sh - 12], [x + 5, sh - 10], [x, sh - 11], [x - 2, sh - 5]], V3); p.line(x - 6, sh - 11, x, sh - 15, V5); p.line(x + 2, sh - 11, x + 5, sh - 9, W2, 2); p.limb(x + 5, sh - 5, x + 5, sh + 4 + sway, 1.6, .9, W2); p.px(x + 5, sh + 3, W5);
    arm(p, x - 5, sh + 4, x - 3, hip + 1, [V1, V2], FACE, -3); const hy = v.talking ? sh + 6 + Math.sin(v.t * 6) * 2 : hip - 1; arm(p, x + 5, sh + 4, x + 9, hy, [V2, V3], FACE, 3); if (!v.talking) { p.line(x + 9, hy, x + 14, hy - 6, B3); p.px(x + 14, hy - 7, B5); p.rect(x + 8, hy - 1, 3, 2, W3); }
  },
  // Pařez: starý dřevorubec. Jedna noha dřevěná, vousy plné pilin, sekera přes rameno.
  parez(p, v) {
    const { x, sh, hip } = frame(p, v, { leg: 12, torso: 14, w: 9, coat: [W1, S1, S2], legs: [P2, P3], boots: [W2, W1] });
    p.rect(X + 1, Y - 11, 6, 12, 0); p.poly([[X + 1, Y - 11], [X + 7, Y - 11], [X + 5, Y + 1], [X + 2, Y + 1]], W4); p.line(X + 1, Y - 11, X + 2, Y, W5); p.rect(X + 1, Y - 9, 6, 2, B1);
    for (let y = Math.round(sh) + 2; y < hip + 3; y += 5) for (let i = -9; i <= 9; i++) if (p.get(Math.round(x + i), y) === S1) p.px(Math.round(x + i), y, P3); for (const i of [-5, 1, 6]) for (let y = Math.round(sh) + 1; y < hip + 3; y++) if (p.get(Math.round(x + i), y) === S1) p.px(Math.round(x + i), y, P3);
    p.rect(x - 9, hip - 1, 19, 3, W2); p.rect(x - 1, hip - 1, 3, 3, W5); p.line(x - 5, sh + 1, x - 4, hip, W3, 2); p.line(x + 5, sh + 1, x + 4, hip, W3, 2);
    p.line(x - 15, sh - 10, x + 9, sh + 6, W4, 2); p.line(x - 15, sh - 11, x + 8, sh + 4, W5); p.poly([[x - 17, sh - 13], [x - 11, sh - 11], [x - 13, sh - 3], [x - 21, sh - 5], [x - 21, sh - 9]], B1); p.line(x - 21, sh - 9, x - 21, sh - 5, B4); p.line(x - 16, sh - 13, x - 12, sh - 11, B3);
    head(p, x + 1, sh - 7, 5, FACE, 1, face(v, { brow: 1 })); const m = v.talking && Math.floor(v.t * 9) % 2 ? 1 : 0; p.poly([[x - 4, sh - 7], [x - 2, sh - 4], [x + 7, sh - 4], [x + 7, sh + 3 + m], [x + 3, sh + 9 + m], [x - 2, sh + 5 + m]], B2); p.line(x - 3, sh - 5, x - 1, sh + 5 + m, B3); p.line(x + 6, sh - 3, x + 3, sh + 8 + m, B1); if (m) p.rect(x + 2, sh - 3, 3, 1, P1); for (const [i, j] of [[0, 1], [4, 3], [2, 6], [5, -1]]) p.px(x + i, sh + j + m, W5);
    p.poly([[x - 6, sh - 9], [x - 4, sh - 15], [x + 4, sh - 16], [x + 7, sh - 10]], P3); p.line(x - 4, sh - 14, x + 3, sh - 15, P5); p.rect(x - 6, sh - 10, 13, 2, B2); p.disc(x - 2, sh - 16, 1.8, B3);
    arm(p, x - 8, sh + 4, x - 7, hip + 3, [W1, S1], FACE, -2); arm(p, x + 8, sh + 4, x + 8, sh + 5, [S1, S2], FACE, 3);
  },
};
/** Postavy s obrysem, které kreslí paintFolk místo paintFoe. */
export const FOLK_KINDS = new Set(Object.keys(NAMED));
/** Přidá pojmenované postavy odjinud: { druh(p, v) }. */
export function addFolk(map) { Object.assign(NAMED, map); for (const k of Object.keys(map)) FOLK_KINDS.add(k); }
export function drawFolk(kind, v) { buf.clear(); NAMED[kind](buf, { ...v, t: Math.floor(v.t * 12) / 12 }); buf.outline(P1); return { buf, ox: X, oy: Y }; }
/** view jako u paintFoe, navíc hero = x hrdiny (dívají se po něm) a talking. */
export function paintFolk(easel, v) {
  const near = Math.abs(v.hero - v.x) < 70 && !['walk', 'work'].includes(v.anim) && v.kind !== 'ondrej', facing = near ? Math.sign(v.hero - v.x) || v.facing : v.facing;
  easel.figure(drawFolk(v.kind, { ...v, anim: v.anim === 'point' ? 'idle' : v.anim }), v.x, v.y, facing);
}

// ---- Kolemjdoucí: silueta a věc v ruce, bez obrysu
const WALKER = {
  nosic(p, v, k) { const { x, sh } = frame(p, v, { leg: 13, torso: 13, w: 7, coat: k.coat, lean: 4 }); p.poly([[x - 13, sh - 5], [x - 3, sh - 11], [x + 4, sh - 4], [x - 3, sh + 6], [x - 12, sh + 5]], W4); p.line(x - 13, sh - 5, x - 3, sh - 11, W5); p.line(x - 12, sh + 4, x - 4, sh + 6, W2); p.rect(x - 9, sh - 3, 4, 3, W3); head(p, x + 3, sh - 4, 4.3, k.skin, 1, face(v)); p.rect(x - 1, sh - 9, 8, 2, k.hair); arm(p, x + 5, sh + 4, x + 3, sh - 3, k.coat, k.skin, 4); },
  kosik(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 12, torso: 12, w: 6, coat: k.coat, skirt: 3 }); p.disc(x, sh - 6, 5.6, k.hair); p.limb(x - 4, sh - 5, x - 6, sh + 4, 2, 1, k.hair); head(p, x + 1, sh - 6, 4.3, k.skin, 1, face(v)); p.poly([[x - 5, sh - 7], [x - 3, sh - 12], [x + 4, sh - 12], [x + 5, sh - 8], [x, sh - 9]], k.hair); const bx = x + 7 + swing * .3, by = hip - 1; p.poly([[bx - 5, by], [bx + 6, by], [bx + 4, by + 6], [bx - 3, by + 6]], W4); p.line(bx - 5, by, bx + 6, by, W5); p.disc(bx - 1, by - 1, 2, V4); p.disc(bx + 3, by - 1, 2, P5); arm(p, x + 5, sh + 3, bx, by - 2, k.coat, k.skin, 2); },
  hul(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 11, torso: 12, w: 6, coat: k.coat, lean: 4, gait: 3.4, legs: [P2, P2] }); head(p, x + 3, sh - 4, 4.4, k.skin, 1, face(v)); p.poly([[x, sh - 2], [x + 7, sh - 2], [x + 5, sh + 5]], B3); p.poly([[x - 3, sh - 6], [x, sh - 11], [x + 6, sh - 10], [x + 8, sh - 7]], P3); const sx = x + 10 + swing * .5; p.line(sx, hip - 6, sx + 1, Y, W4); arm(p, x + 4, sh + 3, sx, hip - 6, k.coat, k.skin, 1); },
  dite(p, v, k) { const { x, sh, swing } = frame(p, v, { leg: 8, torso: 8, w: 4.4, coat: k.coat, gait: 4.4, legs: [W2, W3], boots: [S2, S1] }), up = v.air ? -10 : 0; head(p, x + 1, sh - 5, 4.6, FACE, 1, face(v, v.air ? { mouth: 'open' } : {})); p.poly([[x - 5, sh - 5], [x - 4, sh - 10], [x + 4, sh - 10], [x + 5, sh - 6], [x, sh - 7]], k.hair); arm(p, x - 3, sh + 2, x - 4 - swing * .7, sh + 7 + up, k.coat, FACE, -1); arm(p, x + 3, sh + 2, x + 5 + swing * .7, sh + 7 + up, k.coat, FACE, 1); },
  kapuce(p, v, k) { const { x, sh, hip } = frame(p, v, { leg: 14, torso: 14, w: 6, coat: [P2, B1, B2], skirt: 2, gait: 4 }); p.disc(x, sh - 6, 6, B1); p.disc(x + 2, sh - 5, 4, P2); p.px(x + 3, sh - 6, B4); p.px(x + 6, sh - 6, B4); p.line(x - 5, sh - 9, x - 1, sh - 12, B2, 2); p.line(x - 1, sh + 4, x - 1, hip + 9, W5); p.poly([[x - 5, sh + 7], [x + 7, sh + 7], [x + 8, sh + 11], [x - 5, sh + 11]], B2); },
  ucen(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 13, torso: 12, w: 5.5, coat: k.coat, legs: [W2, W3] }); p.line(x - 14, sh - 1, x + 14, sh - 4, W4, 2); p.line(x - 14, sh - 2, x + 14, sh - 5, W5); for (const [i, o] of [[-14, 0], [12, -3]]) { p.line(x + i, sh + o, x + i - swing * .2, sh + o + 11, B1); p.poly([[x + i - 4, sh + o + 11], [x + i + 5, sh + o + 11], [x + i + 4, sh + o + 18], [x + i - 3, sh + o + 18]], W3); p.rect(x + i - 3, sh + o + 11, 7, 1, A3); } head(p, x + 1, sh - 7, 4.3, k.skin, 1, face(v)); p.poly([[x - 5, sh - 8], [x - 3, sh - 13], [x + 4, sh - 13], [x + 6, sh - 9]], k.hair); arm(p, x + 4, sh + 4, x + 6, sh - 1, k.coat, k.skin, 3); },
};
export const WALKERS = Object.keys(WALKER);
/** Přidá kolemjdoucí odjinud: { druh(p, v, { coat, hair, skin }) }. */
export function addWalkers(map) { Object.assign(WALKER, map); WALKERS.push(...Object.keys(map)); }
/** Kolemjdoucí. v = { kind, seed, anim, stride, t, air, lantern } */
export function drawWalker(v) {
  buf.clear(); const n = v.seed, k = { coat: COATS[n % COATS.length], hair: HAIRS[n * 5 % HAIRS.length], skin: SKIN[n % 5 === 3 ? 0 : 1] };
  WALKER[v.kind](buf, { ...v, t: Math.floor(v.t * 12) / 12 }, k);
  if (v.lantern) { buf.line(X + 10, Y - 20, X + 10, Y - 16, B1); buf.rect(X + 8, Y - 16, 5, 6, F3); buf.rect(X + 9, Y - 15, 2, 3, F4); buf.rect(X + 8, Y - 17, 5, 1, P1); buf.rect(X + 8, Y - 10, 5, 1, P1); }
  return { buf, ox: X, oy: Y };
}
export function paintWalker(easel, v) { const a = drawWalker(v), fx = Math.round(easel.wx(v.x)) - (v.facing > 0 ? X : 71 - X); easel.blit(a.buf, fx, Math.round(v.y) - Y + 1, { flip: v.facing < 0, depth: LAYER.NEAR }); }
