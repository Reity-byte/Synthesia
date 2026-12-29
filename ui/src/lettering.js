// Velké nápisy: malované plochým perem. Píšou se tah po tahu a mizí rastrem, jinak jsou čisté a plné.
import { W, H, PAL, clamp, dither } from './palette.js';
import { textPixels, penStrokes, measure } from './font.js';
export class Lettering {
  constructor(pixels, x, y) { this.p = pixels; this.x = x; this.y = y; }
  static text(s, x, y, k = 2, align = 'left') {
    const w = measure(s, k), left = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const c = new Lettering(textPixels(s, k), left, y); c.w = w; return c;
  }
  static strokes(strokes, x, y, size = 3) { return new Lettering(penStrokes(strokes, size), x, y); }
  /** write 0..1 kolik je napsáno, fresh 0..1 vybraná položka, wash 0..1 mizení */
  draw(ctx, { write = 1, fresh = 1, wash = 0 } = {}) {
    if (write <= 0 || wash >= 1) return;
    const n = Math.floor(this.p.length * clamp(write)), show = 1 - wash, C = PAL.text;
    for (const [color, o] of [[PAL.ink, 1], [C[fresh > .66 ? 3 : fresh > .33 ? 2 : 1], 0]]) { ctx.fillStyle = color;
      for (let i = 0; i < n; i++) { const x = this.x + this.p[i][0] + o, y = this.y + this.p[i][1] + o; if (x >= 0 && y >= 0 && x < W && y < H && dither(x, y, show)) ctx.fillRect(x, y, 1, 1); } }
  }
}
export const circle = r => [Array.from({ length: 41 }, (_, i) => [Math.cos(i / 40 * 6.2832) * r * .9, Math.sin(i / 40 * 6.2832) * r])];
