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
  const hx0 = x + 3, hy0 = sh - 5; p.rect(x, sh - 2, 3, 3, S2); head(p, hx0, hy0, 4.8, FACE, 1, face(v));                    // shrbený: hlava předsunutá nad límec
  p.poly([[hx0 - 6, hy0 + 3], [hx0 - 7, hy0 - 1], [hx0 - 5, hy0 - 5], [hx0 - 2, hy0 - 4], [hx0 - 2, hy0 + 1], [hx0 - 4, hy0 + 4]], B3); p.line(hx0 - 6, hy0 - 2, hx0 - 4, hy0 - 5, B5); p.px(hx0 - 8, hy0 + 1, B3); p.px(hx0 - 7, hy0 - 4, B3); p.line(hx0 - 1, hy0 - 6, hx0 + 1, hy0 - 6, B4);   // vlasy jen kolem uší
  for (const gx of [hx0 + 1, hx0 + 5]) { for (const [i, j] of [[0, -2], [1, -2], [-1, -1], [2, -1], [-1, 0], [2, 0], [0, 1], [1, 1]]) p.px(gx + i, hy0 + j, W5); p.px(gx + 1, hy0 - 1, P1); p.px(gx, hy0 - 1, B5); p.px(gx, hy0, B5); p.px(gx + 1, hy0, B5); } p.line(hx0 - 3, hy0 - 1, hx0, hy0 - 1, W4);
  if (!busy) { for (let i = 0; i < 9; i++) { const r = i < 2 ? 0 : Math.sin((i - 1) / 8 * 3.1) * 1.6; p.line(x - 1 - i * .9, sh - 7 - i * .7 - r * .5, x - 1 - i * .9 + r * .4, sh - 7 - i * .7 + r, i % 3 ? B5 : B3); } arm(p, x + 5, sh + 4, x + 10, sh + 8 + q, [A1, A2], FACE, 2); }
  else { const hx = x + 9 + q * .6, hy = sh + 4 - Math.abs(q) * .5; arm(p, x + 5, sh + 4, hx, hy, [A1, A2], FACE, 3); for (let i = 0; i < 12; i++) { const r = i < 3 ? 0 : Math.sin((i - 2) / 10 * 3.1) * 2; p.line(hx + i * .7, hy - i - r * .3, hx + i * .7 + r, hy - i, i % 3 ? B5 : B3); } }
  p.px(x + 9, sh + 8, P1); p.px(x + 10, sh + 7, P1);
} });
