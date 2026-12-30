// Co v kovárně přibylo kvůli vlastním kusům: trám s pěti hřeby a ponk pod oknem.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { MASTERWORKS } from './plan.js';

const { P1, P2, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, V3, V4 } = C, X0 = 214, GAP = 16, TOP = 128;
const things = {};
/** Malý mistrovský kus na hřebu, 11 x 14. */
function thing(id) {
  if (things[id]) return things[id]; const p = things[id] = new Pix(13, 16);
  if (id === 'podkova') { p.stamp(['..lmmm..', '.lm..mm.', '.lm...m.', '.lm...m.', '.lm...m.', '.lm..mm.', '..m..m..'], 2, 2, { l: B5, m: B3 }); }
  else if (id === 'hrebiky') for (const x of [3, 6, 9]) { p.rect(x - 1, 3, 3, 1, B5); p.line(x, 4, x, 10 + x % 2, B3); }
  else { p.rect(5, 2, 3, 4, W3); p.rect(5, 2, 1, 4, W5); p.poly([[5, 6], [8, 6], [8, 11], [5, 14]], B3); p.line(5, 6, 5, 13, B5); }
  p.outline(P1); return p;
}
/** Pět hřebů na trámu. Kolik jich visí, tolik zbývá do kladiva; nic víc se nepíše. */
export function drawPegs(easel, made, done) {
  for (let i = -7; i < MASTERWORKS * GAP + 3; i++) { const x = X0 + i, o = Math.round(Math.sin(i * .09)); easel.put(x, TOP + o - 1, P1); easel.put(x, TOP + o, W4); for (let j = 1; j < 4; j++) easel.put(x, TOP + o + j, (i * 3 + j * 7) % 19 < 2 ? W2 : W3); easel.put(x, TOP + o + 4, P1); }
  for (let i = 0; i < MASTERWORKS; i++) { const x = X0 + 4 + i * GAP, y = TOP + 2; if (made[i]) thing(made[i]).blit(easel.fb, x - 6, y, false, 1, easel.depth); easel.box(x - 1, y - 1, 3, 2, done ? B3 : B2); easel.put(x - 1, y - 1, B4); }
}
let ponk = null;
export function drawPonk(easel, x, g) {
  if (!ponk) { const p = ponk = new Pix(90, 40); p.rect(4, 12, 80, 5, W4); p.rect(4, 12, 80, 1, W5); p.rect(4, 16, 80, 2, W2); for (const X of [9, 72]) { p.rect(X, 18, 7, 21, W3); p.rect(X, 18, 2, 21, W4); p.rect(X + 5, 18, 2, 21, W1); } p.line(16, 34, 72, 34, W2, 3); p.line(16, 33, 72, 33, W3); p.rect(20, 25, 48, 2, P2);
    p.rect(52, 9, 22, 3, B2); p.line(52, 9, 73, 9, B4); p.poly([[46, 8], [52, 8], [52, 12], [46, 12]], W2); p.rect(16, 10, 16, 2, B4); p.line(18, 10, 29, 11, P2); p.rect(35, 7, 5, 5, V3); p.rect(35, 7, 1, 5, V4); p.outline(P1); }
  ponk.blit(easel.fb, x - 44, g - 39, false, 1, easel.depth);
}
