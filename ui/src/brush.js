// Tah štětcem místo rámečku: podklad pod řeč i značka vybrané položky.
import { hash } from './palette.js';
export function drawBrush(ctx, x, y, w, h, color, { grow = 1, seed = 1 } = {}) {
  ctx.fillStyle = color; const n = w * grow | 0, tail = Math.min(26, w * .3), rows = h | 0;
  for (let j = 0; j < rows; j++) { // každý "vlas" štětce začíná a končí jinde
    const mid = 1 - Math.abs(j - rows / 2 + .5) / (rows / 2), a = (1 - mid) * 7 + hash(seed, j) * 4, b = n - (1 - mid) * 9 - hash(seed + 5, j) * tail * (grow < 1 ? .4 : 1) * (mid < .75 ? 1 : .35);
    for (let i = a | 0, l; i < b; i += l) { l = Math.min(8 - i % 8, Math.ceil(b - i)); ctx.fillRect(x + i | 0, y + j + Math.round(Math.sin(((i >> 3) * 8 + seed * 9) / w * 4) * 1.3) | 0, l, 1); }
  }
}
