// Obraz po finále: stejná kaluž jako na začátku. Připluje v ní věc ze strouhy, voda se vzedme a věc je celá.
import { Wish } from '../../ui/src/wish.js';
import { Lettering } from '../../ui/src/lettering.js';
import { drawText } from '../../ui/src/font.js';
import { wrap } from '../../ui/src/dialogue.js';
import { H, PAL, W, clamp } from '../../ui/src/palette.js';
import { Pix, VISIONS } from '../../ui/src/visions.js';
import { WHOLE } from './visions.js';

const CX = W / 2, MEND = 3, FIRST = 4.2, LINE = 3.4, DRY = 1.3, NEXT = new Set(['interact', 'jump', 'light']);

export class Epilogue {
  /** wish = id přání, lines = věty pod kaluží. Až hráč odejde, zavolá this.done (nastaví ho story.openActivity). */
  constructor({ wish, title, lines, sound = () => {}, calm = false }) {
    const look = draw => { const p = new Pix(); draw(p); return p.d; };
    Object.assign(this, { sound, t: 0, leaving: 0, whole: false, gone: false, img: null, lines: lines.map(l => wrap(l, 420)), broken: look(VISIONS[wish]), mended: look(WHOLE[wish]), heading: Lettering.text(title, CX, 14, 3, 'center') });
    this.water = new Wish(() => {}, { calm }); this.water.vis = [this.broken];
  }
  get ended() { return this.t > FIRST + this.lines.length * LINE; }
  action(action, down) { if (down && NEXT.has(action)) this.next(); }
  point(x, y, pressed) { if (pressed) this.next(); return true; }
  back() { this.next(); return true; }
  /** První stisk dožene text, druhý odejde. */
  next() { if (this.leaving || this.t < 1) return; if (!this.ended) { this.mend(); this.t = FIRST + this.lines.length * LINE + .01; return; } this.leaving = .001; this.sound('ui.confirm'); }
  mend() { if (this.whole) return; this.whole = true; this.water.vis = [this.mended]; this.water.drop(CX, 112, 34, 9); this.sound('hero.blessing'); }
  update(dt) {
    this.t += dt; this.water.update(dt, null, { confirm: false }); if (this.t > MEND) this.mend();
    if (this.leaving && (this.leaving += dt) > DRY && !this.gone) { this.gone = true; this.done?.(); }
  }
  draw(ctx) {
    this.img ??= ctx.createImageData(W, H); this.water.surface(ctx, this.img);
    const wash = clamp(this.leaving / DRY);
    if (this.whole) this.heading.draw(ctx, { write: clamp((this.t - MEND - .2) / .9), fresh: 1, wash });
    if (wash) { ctx.globalAlpha = wash; ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; return; }
    if (this.ended) { this.say(ctx, this.lines.at(-1), 1); drawText(ctx, 'E: jít dál', CX, 256, PAL.text[1], { align: 'center' }); return; }
    const i = Math.floor((this.t - FIRST) / LINE); if (i < 0) return; const age = this.t - FIRST - i * LINE; this.say(ctx, this.lines[i], clamp(age / .35) * clamp((LINE - age) / .3));
  }
  say(ctx, rows, alpha) { rows.forEach((r, j) => drawText(ctx, r, CX, 222 + j * 13 - (rows.length - 1) * 4, PAL.text[3], { align: 'center', alpha })); }
}
