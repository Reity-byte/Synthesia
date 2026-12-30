// Písař Kaňka: skřípec, brk za uchem, prsty od inkoustu a kniha větší než jeho hrudník.
import { C } from './palette.js';
import { SKIN, arm, head } from './scenes/crowd.js';
import { addFolk, face, frame } from './scenes/townsfolk.js';
const { P1, P2, P3, P4, P5, W2, W3, W4, W5, B1, B2, B3, B4, B5, S2, A1, A2 } = C, FACE = SKIN[1];
addFolk({ kanka(p, v) {
  const busy = v.anim === 'pise', b = frame(p, v, { leg: 13, torso: 12, w: 6, coat: [A1, A1, A2], skirt: 1, boots: [P2, P1], lean: 2 }), { x, sh, hip } = b, q = busy ? Math.sin(v.t * 26) * 2 : Math.sin(v.t * 1.6) > .8 ? 1 : 0;
  p.poly([[x - 6, sh + 1], [x + 1, sh - 2], [x + 7, sh + 2], [x + 2, sh + 5]], B4); p.line(x - 6, sh + 1, x + 1, sh - 2, B5); for (const [i, j] of [[-3, 9], [1, 13], [-1, 17], [3, 6]]) { p.disc(x + i, sh + j, 1.3, P1); }   // kaňky
  arm(p, x - 5, sh + 4, x + 4, sh + 12, [P2, A1], FACE, -2);
  p.poly([[x + 1, sh + 9], [x + 13, sh + 6], [x + 14, sh + 9], [x + 2, sh + 12]], W2); p.poly([[x + 1, sh + 8], [x + 7, sh + 5], [x + 13, sh + 5], [x + 7, sh + 9]], B5); p.line(x + 3, sh + 8, x + 9, sh + 6, B2); p.line(x + 5, sh + 9, x + 11, sh + 6, B2);
  p.rect(x - 1, sh - 4, 3, 4, S2); head(p, x + 1.5, sh - 8, 4.8, FACE, 1, face(v)); p.poly([[x - 5, sh - 7], [x - 5, sh - 12], [x - 1, sh - 14], [x + 2, sh - 13], [x - 2, sh - 10], [x - 3, sh - 5]], B2); p.line(x - 4, sh - 12, x - 1, sh - 13, B4);
  p.disc(x + 3, sh - 8, 1.7, B5); p.px(x + 3, sh - 8, P1); p.disc(x + 6.6, sh - 8, 1.4, B5); p.px(x + 7, sh - 8, P1); p.line(x - 2, sh - 9, x + 1, sh - 8, W5);
  if (!busy) { for (let i = 0; i < 13; i++) { const r = i < 4 ? 0 : Math.sin((i - 3) / 10 * 3.1) * 2; p.line(x - 3 - i * .9, sh - 9 - i * .9 - r * .5, x - 3 - i * .9 + r * .4, sh - 9 - i * .9 + r, i % 3 ? B5 : B3); } arm(p, x + 5, sh + 4, x + 10, sh + 8 + q, [A1, A2], FACE, 2); }
  else { const hx = x + 9 + q * .6, hy = sh + 4 - Math.abs(q) * .5; arm(p, x + 5, sh + 4, hx, hy, [A1, A2], FACE, 3); for (let i = 0; i < 12; i++) { const r = i < 3 ? 0 : Math.sin((i - 2) / 10 * 3.1) * 2; p.line(hx + i * .7, hy - i - r * .3, hx + i * .7 + r, hy - i, i % 3 ? B5 : B3); } }
  p.px(x + 9, sh + 8, P1); p.px(x + 10, sh + 7, P1);
} });
