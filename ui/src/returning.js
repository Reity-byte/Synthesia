// Návrat po smrti: déšť se zastaví a padá vzhůru, jeden kroužek na zápěstí praskne.
import { W, H, PAL, clamp, ease, BAYER } from './palette.js';
import { Rain } from './rain.js';
import { Lettering } from './lettering.js';
import { drawRing } from './ring.js';
import { drawText } from './font.js';
import { T } from './strings.cs.js';
import { inForm } from '../../art/look.js';
export class Returning {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.rain = new Rain(150); }
  /** returnsLeft = kolik návratů zbývá PO této smrti (Infinity na lehkou), over = konec hry, first = první smrt */
  enter({ returnsLeft = 2, over = false, first = false } = {}) { Object.assign(this, { left: over ? 0 : returnsLeft, over, t: 0, sent: false, easy: !Number.isFinite(returnsLeft) });
    this.lines = (over ? T.death.over : first ? T.death.first : T.death.again).map(s => inForm(s)); this.a = Lettering.text(this.lines[0], W / 2, 160, 3, 'center'); }
  action(a) { if (a === 'confirm' && this.t > 1.4) this.t = Math.max(this.t, 4.2); }
  update(dt) { this.t += dt; if (!this.opts.calm) this.rain.update(dt, this.over ? 1 : this.t < .5 ? 1 : this.t < 1.1 ? 0 : -1.5);
    if (this.t > 5 && !this.sent) { this.sent = true; this.emit(this.over ? 'ui:gameOver' : 'ui:returned'); } }
  draw(ctx) {
    const cover = clamp(this.t / .7) * (this.over ? 1 : 1 - clamp((this.t - 4.3) / .7)); ctx.fillStyle = PAL.ink;
    if (cover >= 1) ctx.fillRect(0, 0, W, H); else for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (BAYER[(y / 2 & 3) * 4 + (x / 2 & 3)] < cover) ctx.fillRect(x, y, 2, 2);
    if (this.t > 4.4 && !this.over) return; if (!this.opts.calm) this.rain.draw(ctx, .8 * cover);
    const wash = this.over ? clamp((this.t - 2.8) / 1.8) : clamp((this.t - 4) / .4);
    const shake = this.opts.calm ? 0 : clamp(1 - Math.abs(this.t - 1.6) * 5) * 2, fade = 1 - wash;
    const n = this.easy ? 1 : 3; for (let i = 0; i < n; i++) { const now = !this.easy && !this.over && i === this.left, gone = !this.easy && i >= this.left && !now;
      drawRing(ctx, W / 2 + (i - (n - 1) / 2) * 66 + (now ? Math.round(Math.sin(this.t * 70) * shake) : 0), 98, 26, gone ? 1 : now ? ease((this.t - 1.6) / .7) : 0, { show: clamp((this.t - .5) * 2) * fade, heat: this.easy ? clamp(1 - Math.abs(this.t - 1.9)) : now ? clamp(1.25 - Math.abs(this.t - 1.9) * .8) : 0 }); }
    this.a.draw(ctx, { write: (this.t - 2) / .5, fresh: 1, wash });
    if (this.t > 2.9 && !wash) drawText(ctx, this.lines[1] || (this.over || this.easy ? '' : T.death.left(this.left)), W / 2, 198, PAL.text[2], { align: 'center' });
    if (this.lines[1] && !this.easy && this.t > 3.4 && !wash) drawText(ctx, T.death.left(this.left), W / 2, 214, PAL.text[1], { align: 'center' });
  }
}
