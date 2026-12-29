// Výcvik: nápověda vyrytá do prkna, které visí na dvou provázcích. Zářezy = splněné kroky.
import { W, PAL, clamp, hash, toward } from './palette.js';
import { drawText, measure, textPixels } from './font.js';
import { balance } from './dialogue.js';
import { T } from './strings.cs.js';
const X = 236, BW = 226, BH = 62;
function carve(ctx, s, x, y, k = 1) { const p = textPixels(s, k); for (const [c, o] of [[PAL.wood[4], 1], [PAL.ink, 0]]) { ctx.fillStyle = c; for (const [a, b] of p) ctx.fillRect(x + a | 0, y + b + o | 0, 1, 1); } return measure(s, k); }
function key(ctx, s, x, y) { // důlek vyřezaný nožem kolem písmene
  const w = Math.max(15, measure(s) + 10), h = 15; for (let j = 0; j < h; j++) { const e = j < 2 || j > h - 3 ? 3 - Math.min(j, h - 1 - j) : 0; ctx.fillStyle = j < 2 ? PAL.wood[0] : j > h - 2 ? PAL.wood[3] : PAL.wood[1]; ctx.fillRect(x + e, y + j, w - e * 2, 1); }
  drawText(ctx, s, x + w / 2, y + 4, PAL.wood[4], { align: 'center', shade: null }); return w; }
export class Board {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.reset(); }
  reset() { this.y = -90; this.v = 0; this.a = 0; this.av = 0; this.step = -1; this.hold = 0; this.gone = false; }
  /** state.tutorial = { step: 0.., steps, keys: ['light'], hold: bool, task: 'text' } nebo null */
  update(dt, tut, held) {
    if (!tut) { if (this.y > -89) { this.y = toward(this.y, -90, 6, dt); } else this.reset(); return; }
    this.tut = tut; if (tut.step !== this.step) { this.step = tut.step; this.av += this.opts.calm ? 0 : 1.6; this.shown = 0; } this.shown += dt;
    this.v += ((0 - this.y) * 90 - this.v * 11) * dt; this.y += this.v * dt; this.av += (-this.a * 60 - this.av * 2.6) * dt; this.a += this.av * dt;
    this.hold = this.gone ? 0 : clamp(this.hold + (held ? dt / .9 : -dt * 3)); if (this.hold >= 1) { this.gone = true; this.emit('ui:confirm'); this.emit('ui:skipTutorial'); }
  }
  draw(ctx) {
    if (!this.tut || this.y < -88) return; const t = this.tut, w = PAL.wood, sh = Math.round(clamp(this.a, -.4, .4) * 14), top = Math.round(this.y) + 16, box = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, a, b); };
    for (const x of [X + 22, X + BW - 26]) for (let y = 0; y < top + 3; y++) box(x + sh * y / 40, y, 2, 1, y % 4 < 2 ? PAL.hemp[2] : PAL.hemp[1]);
    for (let y = 0; y < BH; y++) { const a = Math.sin(y * .5) * 2 + hash(y >> 2, 2) * 7, b = Math.sin(y * .4 + 2) * 2 + hash(y >> 2, 9) * 9, edge = y < 1 || y > BH - 2, s = sh * (.5 + y / BH * .6);
      box(X + a + s - 1, top + y, BW - a - b + 2, 1, PAL.ink); if (!edge) { box(X + a + s, top + y, BW - a - b, 1, y < 3 ? w[4] : y > BH - 5 ? w[2] : w[3]); if (y === 5 || y === 26 || y === BH - 7) for (let i = 0; i < 6; i++) { const q = hash(i, y) * (BW - 60); box(X + 12 + q + s, top + y, 18 + hash(y, i) * 24, 1, w[i % 2 ? 2 : 4]); } } }
    const s = sh * .8 | 0; let x = X + 14 + s; for (const k of t.keys) x += key(ctx, T.keys[k] || k, x, top + 7) + 5; if (t.hold) x += carve(ctx, T.tutorial.hold, x + 2, top + 11) + 6;
    for (let i = 0; i < t.steps; i++) { const nx = X + BW - 22 - (t.steps - 1 - i) * 8 + s, on = i < t.step; for (let j = 0; j < 11; j++) { box(nx - j * .25, top + 9 + j, on ? 2 : 1, 1, on ? PAL.ink : w[2]); if (on) box(nx + 2 - j * .25, top + 9 + j, 1, 1, w[4]); } }
    balance(t.task, BW - 34).forEach((l, i) => carve(ctx, l, X + 15 + s, top + 29 + i * 13));
    // přeskočení: provázek pod prknem dohořívá
    const y = top + BH + 8, lab = T.tutorial.skip; drawText(ctx, lab, W - 18, y, PAL.text[3], { align: 'right' });
    if (this.hold > 0) for (let i = 0; i < measure(lab); i++) { const on = i / measure(lab) < this.hold; box(W - 18 - measure(lab) + i, y + 11, 1, 3, PAL.ink); if (on) box(W - 18 - measure(lab) + i, y + 12, 1, 1, PAL.hemp[3]); }
  }
}
