// Cizí cechy: prapory se znaky, šaty těch, kdo za ně mluví a perou se, a členové na ulici.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { DYE, OVER_JIRA, OVER_VRANA } from './streetfoes.js';
import { HAIRS, arm, head } from './scenes/crowd.js';
import { addWalkers, face, frame } from './scenes/townsfolk.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F1, F2, F3, A1, A2, A3, S1, S2, S3, D1, D2 } = C;

/** [stín, látka, světlo, znak] */
export const COLORS = { my: [A1, A2, A3, B5], psi: [W1, W2, W3, B5], sova: [V1, V2, V3, B4], inkoust: [P2, P3, P4, B5], ruze: [P1, P2, B1, D1], rukavice: [B2, B4, B5, W5] };
const SIGN = {
  my(p, x, y, c) { p.line(x, y - 7, x, y + 8, c, 2); p.rect(x - 2, y - 8, 6, 8, c); p.rect(x + 1, y - 7, 1, 6, A2); },
  psi(p, x, y, c) { p.poly([[x - 7, y - 6], [x - 3, y - 4], [x + 3, y - 4], [x + 7, y - 6], [x + 6, y + 1], [x + 2, y + 6], [x - 2, y + 6], [x - 6, y + 1]], c); p.rect(x - 4, y - 1, 2, 2, P1); p.rect(x + 3, y - 1, 2, 2, P1); p.rect(x - 1, y + 4, 3, 2, P1); p.line(x + 5, y - 5, x + 2, y - 3, W3); },
  sova(p, x, y, c) { p.poly([[x - 7, y - 7], [x, y - 4], [x + 7, y - 7], [x + 7, y + 3], [x, y + 8], [x - 7, y + 3]], c); for (const s of [-3, 3]) { p.disc(x + s, y - 1, 2.6, F3); p.disc(x + s, y - 1, 1.2, P1); } p.poly([[x - 1, y + 1], [x + 1, y + 1], [x, y + 4]], W3); },
  inkoust(p, x, y, c) { p.line(x - 5, y + 7, x + 5, y - 7, c); p.poly([[x - 2, y + 2], [x + 1, y - 6], [x + 7, y - 8], [x + 6, y - 2], [x + 1, y + 3]], c); p.line(x - 1, y + 2, x + 5, y - 6, P4); p.disc(x - 5, y + 8, 1.7, P1); },
  ruze(p, x, y, c) { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; p.disc(x + Math.cos(a) * 4.2, y - 1 + Math.sin(a) * 4.2, 3, i & 1 ? P5 : c); } p.disc(x, y - 1, 2.4, D2); p.disc(x, y - 1, 1, P5); p.line(x, y + 5, x, y + 10, B3); p.line(x, y + 8, x + 4, y + 6, B3); },
  rukavice(p, x, y, c) { p.poly([[x - 6, y - 5], [x + 5, y - 9], [x + 5, y - 2], [x + 10, y - 4], [x + 10, y], [x + 5, y + 5], [x + 5, y + 11], [x - 6, y + 11]], P4); p.rect(x - 5, y - 1, 9, 6, B5); for (const [i, k] of [[-5, 4], [-2, 6], [1, 5]]) p.rect(x + i, y - k, 2, k, B5); p.line(x + 4, y + 2, x + 8, y - 2, B5, 2); p.rect(x - 5, y + 6, 9, 4, c); },
};
const flags = new Map();
/** Prapor s vlaštovčím ocasem, 25 x 46. Vlaje jen lem: t v sekundách. */
export function bannerPix(id, t = 0) {
  const step = Math.floor(t * 6) % 12, key = `${id}${step}`; let p = flags.get(key); if (p) return p; p = new Pix(33, 50); const [d, m, l, c] = COLORS[id], k = step / 12 * Math.PI * 2;
  for (let j = 0; j < 42; j++) { const o = Math.round(Math.sin(j * .16 - k) * j * .035), cut = j > 33 ? (j - 33) * 1.4 : 0; for (let i = 0; i < 25; i++) if (Math.abs(i - 12) >= cut - 1 || j < 34) p.px(4 + i + o, 5 + j, i < 2 || i > 22 ? c : (i + o + 20) % 8 < 1 ? d : i < 8 ? l : m); }
  p.rect(1, 2, 31, 3, W3); p.rect(1, 2, 31, 1, W5); SIGN[id](p, 16, 21, c); p.outline(P1); flags.set(key, p); return p;
}
const small = new Map();
/** Malý praporek na špendlíku k lovecké mapě. */
export function pinPix(id) { let p = small.get(id); if (p) return p; p = new Pix(14, 16); const [d, m, , c] = COLORS[id]; p.line(2, 1, 2, 14, W5); p.poly([[3, 1], [12, 2], [9, 5], [12, 8], [3, 9]], m); p.line(3, 9, 12, 8, d); p.rect(5, 4, 3, 3, c); p.outline(P1); small.set(id, p); return p; }

// ---- kdo za cech mluví a pere se. Tělo a údery půjčuje Jíra a Vrána.
Object.assign(OVER_JIRA, {
  cechy_rafa(p, sx, sy, x, y, hx, hy) { // vesta z kožešin, obojek místo šátku, rozcuchané uši z kapuce
    p.poly([[sx - 11, sy + 2], [sx - 3, sy], [x - 3, y + 6], [x - 11, y + 7]], W2); p.poly([[sx + 3, sy - 1], [sx + 11, sy + 2], [x + 11, y + 6], [x + 5, y + 6]], W3); for (let i = 0; i < 5; i++) { p.line(sx - 10 + i, sy + 4 + i * 3, sx - 12 + i, sy + 7 + i * 3, W4); p.line(sx + 9, sy + 4 + i * 3, sx + 12, sy + 6 + i * 3, W4); }
    p.line(sx - 5, sy + 1, sx + 7, sy + 1, P2, 2); p.disc(sx + 3, sy + 4, 1.8, W5); p.poly([[hx - 2, hy + 7], [hx - 3, hy], [hx - 3, hy - 6], [hx + 1, hy - 3], [hx + 5, hy - 3], [hx + 8, hy - 6], [hx + 8, hy + 1], [hx + 3, hy], [hx + 1, hy + 7]], W2); p.line(hx - 2, hy - 4, hx + 1, hy - 2, W4); p.line(hx + 7, hy - 5, hx + 6, hy - 2, W4);
  },
  cechy_radim(p, sx, sy, x, y, hx, hy) { // černý plát s růžovou růží, nárameník větší než hlava
    p.poly([[sx - 11, sy + 2], [sx, sy - 1], [sx + 11, sy + 2], [x + 11, y + 4], [x - 11, y + 4]], P2); p.poly([[sx - 9, sy + 3], [sx - 3, sy + 1], [x - 4, y + 2], [x - 9, y + 2]], B1); p.line(sx - 8, sy + 4, x - 8, y, B3); p.line(sx + 1, sy, x + 1, y + 3, P1); for (const o of [0, 5, 10]) p.line(x - 10, y + 4 - o, x + 10, y + 4 - o, P1);
    for (const [i, j] of [[0, -2], [2, 0], [1, 2], [-1, 2], [-2, 0]]) p.disc(sx + 5 + i, sy + 8 + j, 1.4, D1); p.px(sx + 5, sy + 8, D2); p.disc(sx - 10, sy + 2, 6, P2); p.disc(sx - 11, sy + 1, 4, B1); p.line(sx - 14, sy, sx - 9, sy - 3, B4); p.disc(sx + 11, sy + 3, 4.6, P2); p.line(sx + 9, sy + 1, sx + 13, sy + 1, B3);
    p.poly([[hx - 1, hy + 2], [hx, hy - 4], [hx + 5, hy - 5], [hx + 9, hy - 1], [hx + 6, hy - 1], [hx + 3, hy + 1]], W4); p.line(hx + 1, hy - 4, hx + 6, hy - 4, W5); p.rect(hx + 3, hy + 6, 5, 3, W4);
  },
});
Object.assign(OVER_VRANA, {
  cechy_vesna(p, X, Y, q, t) { // kápě se sovíma ušima, pera za krkem
    p.poly([[X, Y + 8], [X - 1, Y], [X, Y - 5], [X + 3, Y - 2], [X + 6, Y - 2], [X + 9, Y - 5], [X + 9, Y + 1], [X + 4, Y + 2], [X + 3, Y + 8]], B2); p.line(X, Y - 4, X + 2, Y - 1, B4); p.line(X + 1, Y + 1, X + 1, Y + 7, B3); const w = Math.sin(t * 4) * 1.2; for (let i = 0; i < 3; i++) p.line(X, Y + 6 + i, X - 6 - q.fly * .3, Y + 6 + i * 3 + w, i & 1 ? W5 : B4);
  },
  cechy_kalina(p, X, Y, q, t) { // drdol propíchnutý brkem, brýle, inkoustová šmouha
    p.poly([[X, Y + 5], [X, Y - 1], [X + 4, Y - 3], [X + 8, Y - 1], [X + 8, Y + 1], [X + 3, Y + 1], [X + 2, Y + 5]], W2); p.disc(X, Y - 3, 3, W2); p.disc(X - 1, Y - 4, 1.4, W3); p.line(X - 5, Y - 9, X + 3, Y, B5); p.line(X - 6, Y - 10, X - 3, Y - 6, B4, 2); p.disc(X + 6, Y + 4, 2, W5); p.px(X + 6, Y + 4, B5); p.px(X + 3, Y + 7, A1); const w = Math.sin(t * 3) * 1.5; p.line(X, Y + 9, X - 6 - q.fly * .4, Y + 14 + w, B4, 2);
  },
  cechy_livie(p, X, Y, q, t) { // platinový účes, vysoký bílý límec
    p.poly([[X - 1, Y + 7], [X - 1, Y], [X + 2, Y - 3], [X + 7, Y - 2], [X + 9, Y + 2], [X + 4, Y], [X + 2, Y + 7]], W5); p.line(X, Y, X + 5, Y - 2, B5); p.poly([[X - 2, Y + 6], [X + 1, Y + 8], [X + 1, Y + 12], [X - 4, Y + 11]], B5); p.line(X - 2, Y + 7, X - 3, Y + 11, B2); p.px(X + 4, Y + 6, W4); const w = Math.sin(t * 2.4) * 1.3; p.limb(X - 1, Y + 6, X - 5 - q.fly * .4, Y + 13 + w, 1.8, .8, W5);
  },
});
Object.assign(DYE, { cechy_vesna: new Map([[A1, V1], [A2, V3], [P3, V2], [P4, B1]]), cechy_kalina: new Map([[A1, P3], [A2, P5], [P3, P2], [P4, P4]]), cechy_livie: new Map([[A1, B3], [A2, B5], [P3, B2], [P4, B4], [P2, B1]]) });

// ---- členové na ulici, bez obrysu jako každý kolemjdoucí. Cech poznáte podle pláště a znaku na zádech.
const hair = (p, x, sh, c) => { p.poly([[x - 5, sh - 7], [x - 4, sh - 13], [x + 4, sh - 13], [x + 6, sh - 9]], c); };
const cape = (p, x, sh, hip, [d, m, l, c], swing) => { p.poly([[x - 7, sh], [x + 2, sh], [x - 4, hip + 8 + swing * .3], [x - 13, hip + 6]], m); p.line(x - 7, sh + 1, x - 13, hip + 6, l); p.line(x - 1, sh + 2, x - 5, hip + 7, d); p.rect(x - 9, sh + 6, 4, 4, c); };
addWalkers({
  cech_psi(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 13, torso: 13, w: 7, coat: [W1, W2, W3], legs: [P2, P3], lean: 3 }); for (let i = 0; i < 4; i++) p.disc(x - 7 + i * 4, sh + 1, 2.6, i & 1 ? W3 : W4); head(p, x + 2, sh - 5, 4.5, k.skin, 1, face(v)); p.poly([[x - 4, sh - 3], [x - 5, sh - 12], [x - 1, sh - 9], [x + 4, sh - 9], [x + 7, sh - 12], [x + 6, sh - 6], [x, sh - 6]], W2); p.rect(x - 8, sh + 6, 4, 4, B5); p.line(x + 9 + swing * .3, hip - 4, x + 4, Y0 - 6, W4, 2); arm(p, x + 5, sh + 4, x + 9 + swing * .3, hip - 3, [W1, W2], k.skin, 2); },
  cech_sova(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 14, torso: 13, w: 6, coat: [V1, V2, V3], legs: [W1, W2], lean: 1 }); cape(p, x, sh, hip, COLORS.sova, swing); p.line(x - 11, sh + 9, x - 4, sh - 11, W4); p.line(x - 11, sh + 9, x - 12, sh - 4, B3); p.line(x - 12, sh - 4, x - 4, sh - 11, B3); head(p, x + 1, sh - 7, 4.3, k.skin, 1, face(v)); p.poly([[x - 5, sh - 3], [x - 6, sh - 13], [x - 2, sh - 11], [x + 3, sh - 11], [x + 6, sh - 13], [x + 6, sh - 8], [x - 1, sh - 7]], B2); arm(p, x + 5, sh + 3, x + 6 + swing * .6, hip, [V1, V2], k.skin, -2); },
  cech_inkoust(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 14, torso: 13, w: 5.6, coat: [P2, P3, P4], skirt: 3, gait: 4 }); cape(p, x, sh, hip, COLORS.inkoust, swing); head(p, x + 1, sh - 7, 4.3, k.skin, 1, face(v)); hair(p, x, sh, k.hair); p.line(x + 1, sh - 10, x - 6, sh - 17, B5); p.rect(x + 3, sh + 6, 9, 8, W2); p.rect(x + 4, sh + 6, 8, 7, B4); p.rect(x + 5, sh + 8, 6, 1, P3); p.rect(x + 5, sh + 10, 5, 1, P3); arm(p, x + 4, sh + 3, x + 7, sh + 13, [P2, P4], k.skin, 2); },
  cech_ruze(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 14, torso: 14, w: 8, coat: [P1, P2, B1], legs: [P1, P2], boots: [B1, P2], gait: 4.4 }); p.line(x - 13, hip + 10, x + 8, sh - 12, B2, 2); p.line(x - 13, hip + 9, x + 7, sh - 12, B4); p.line(x + 5, sh - 13, x + 10, sh - 8, W5, 2); p.poly([[x - 6, sh + 1], [x + 6, sh + 1], [x + 7, hip], [x - 7, hip]], B1); p.line(x - 5, sh + 2, x - 6, hip - 1, B3); p.disc(x + 1, sh + 6, 2.6, D1); p.px(x + 1, sh + 6, D2); p.disc(x - 6, sh + 2, 3.6, P2); p.line(x - 9, sh + 1, x - 5, sh - 1, B3); head(p, x + 1, sh - 7, 4.5, k.skin, 1, face(v)); hair(p, x, sh, k.hair); arm(p, x + 6, sh + 3, x + 7 + swing * .6, hip, [P2, B1], B2, -2); },
  cech_rukavice(p, v, k) { const { x, sh, hip, swing } = frame(p, v, { leg: 15, torso: 13, w: 6, coat: [B2, B3, B5], legs: [B1, B2], boots: [P2, P1], gait: 4.6 }); cape(p, x, sh, hip, COLORS.rukavice, swing); p.line(x + 1, sh + 1, x + 1, hip, W5); p.rect(x - 6, hip - 1, 13, 2, W4); head(p, x + 1, sh - 7, 4.3, k.skin, 1, face(v)); hair(p, x, sh, HAIRS[v.seed * 3 % HAIRS.length]); p.line(x + 8, hip - 4, x - 9, hip + 7, B1); arm(p, x + 5, sh + 3, x + 7 + swing * .5, hip, [B3, B4], [B4, B5, B5], -2); },
});
const Y0 = 66;
export const MEMBER_KINDS = ['cech_psi', 'cech_sova', 'cech_inkoust', 'cech_ruze', 'cech_rukavice'];
