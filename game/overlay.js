// Co se píše přes svět a není to rozhraní: zatmění, nová úroveň, konec části.
import { W, H, PAL, clamp } from '../ui/src/palette.js';
import { drawText, measure } from '../ui/src/font.js';
import { drawBrush } from '../ui/src/brush.js';
import { Lettering } from '../ui/src/lettering.js';
import { wrap } from '../ui/src/dialogue.js';

const FATES = {
  spojenec: 'Zvon ti dluží ráno. A ráno se otvírá.',
  vyhnan: 'Ohrada je tvoje. I s dluhem a dírou ve střeše.',
  okraden: 'Šedesát grošů pod korytem. Důra se na tebe nepodívala.',
};
const FADE = .45;

export class Overlay {
  constructor() { this.clear(); }
  clear() { this.veil = 0; this.job = null; this.level = null; this.queue = []; this.ending = null; }
  get busy() { return Boolean(this.job || this.ending); }
  get ready() { return this.ending?.t > 2.5; }

  /** Zatmí, udělá fn ve tmě a zase rozsvítí. */
  fade(fn) { this.job = { t: 0, fn }; }
  /** Probuzený dar. Když ještě visí nová úroveň, počká na ni. */
  gift(title, lines, sound = () => {}) { const next = { t: 0, hold: 1.8, sound, title: Lettering.text(title, W / 2, 62, measure(title, 3) > 420 ? 2 : 3, 'center'), hint: lines.flatMap(l => wrap(l, 320)) }; this.level ? this.queue.push(next) : this.level = next; }
  levelUp(level, gift, sound = () => {}, points = 0, knots = 0) {
    const hint = !gift ? '' : level === 2 ? gift.napoveda : level === 3 ? `Dar: ${gift.nazev}` : '';
    this.level = { t: 0, sound, title: Lettering.text(`Úroveň ${level}`, W / 2, 62, 3, 'center'), hint: [...hint ? wrap(hint, 300) : [], ...knots ? ['Volný uzel na těle. Esc, Kdo jsem a Postava.'] : [], ...points ? [points > 1 ? `Volné body: ${points}. Esc a Kdo jsem.` : 'Volný bod. Esc a Kdo jsem.'] : []] };
  }
  end({ name, fate, coins, level }) {
    this.ending = { t: 0, title: Lettering.text('Konec první části', W / 2, 74, 3, 'center'), lines: [`Říkají ti ${name}.`, FATES[fate] ?? '', `Úroveň ${level}. Grošů v kapse: ${coins}.`] };
  }
  /** free = hraje se a nikdo nemluví; nápis počká, až bude vidět */
  update(dt, free = true) {
    if (this.job) {
      const j = this.job; j.t += dt;
      if (j.fn && j.t >= FADE) { const { fn } = j; j.fn = null; fn(); }
      this.veil = j.fn ? clamp(j.t / FADE) : 1 - clamp((j.t - FADE - .1) / FADE);
      if (!j.fn && this.veil <= 0 && this.job === j) this.job = null;
    }
    if (free && this.level?.sound) { this.level.sound(); this.level.sound = null; }
    if (this.level && (free || this.level.t > 0) && (this.level.t = Math.max(this.level.t + dt, free ? 0 : 4.2 + (this.level.hold ?? 0))) > 5 + (this.level.hold ?? 0)) this.level = this.queue.shift() ?? null;
    if (this.ending) this.ending.t += dt;
  }
  draw(ctx) {
    if (this.level) {
      const { t, title, hint } = this.level, wash = clamp((t - 4.2 - (this.level.hold ?? 0)) / .7);
      title.draw(ctx, { write: t / .6, fresh: 1, wash });
      if (t > .9 && !wash) hint.forEach((line, i) => { const w = measure(line); drawBrush(ctx, W / 2 - w / 2 - 14 | 0, 95 + i * 14, w + 44, 16, PAL.ink, { grow: clamp((t - .9) / .2), seed: 5 + i }); drawText(ctx, line, W / 2, 99 + i * 14, PAL.text[3], { align: 'center' }); });
    }
    if (!this.ending) return;
    const { t, title, lines } = this.ending;
    ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, W, H);
    title.draw(ctx, { write: (t - .4) / .9, fresh: 1 });
    lines.forEach((line, i) => { if (t > 1.5 + i * .5) drawText(ctx, line, W / 2, 128 + i * 18, PAL.text[i ? 2 : 3], { align: 'center' }); });
    if (this.ready) drawText(ctx, 'Enter: vyspat se a jít dál', W / 2, 230, PAL.text[1], { align: 'center' });
  }
}
