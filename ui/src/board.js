// Výcvik: nápověda vyrytá do prkna, které visí na dvou provázcích. Zářezy = splněné kroky.
import { W, PAL, clamp, hash, toward } from './palette.js';
import { drawText, measure, textPixels } from './font.js';
import { balance } from './dialogue.js';
import { T } from './strings.cs.js';
const X = 236, BW = 226, BH = 62;
function carve(ctx, s, x, y, k = 1, plain = null) { if (plain) return drawText(ctx, s, x, y, plain, { k, shade: null }), measure(s, k); const p = textPixels(s, k); for (const [c, o] of [[PAL.wood[4], 1], [PAL.ink, 0]]) { ctx.fillStyle = c; for (const [a, b] of p) ctx.fillRect(x + a | 0, y + b + o | 0, 1, 1); } return measure(s, k); }
function key(ctx, s, x, y) { // důlek vyřezaný nožem kolem písmene
  const w = Math.max(15, measure(s) + 10), h = 15; for (let j = 0; j < h; j++) { const e = j < 2 || j > h - 3 ? 3 - Math.min(j, h - 1 - j) : 0; ctx.fillStyle = j < 2 ? PAL.wood[0] : j > h - 2 ? PAL.wood[3] : PAL.wood[1]; ctx.fillRect(x + e, y + j, w - e * 2, 1); }
  drawText(ctx, s, x + w / 2, y + 4, PAL.wood[4], { align: 'center', shade: null }); return w; }
/** Vyrytá myš, svítí tlačítko, které se má stisknout: 'left' | 'right' | 'wheel'. */
function mouse(ctx, button, x, y) {
  const w = PAL.wood, H = 17, put = (i, j, n, c) => { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, n, 1); };
  for (let j = 0; j < H; j++) { const e = [4, 2, 1, 1][j] ?? [4, 2, 1, 1][H - 1 - j] ?? 0, n = 13 - e * 2; put(e, j, n, w[0]); if (j === 0 || j === H - 1) continue; put(e + 1, j, n - 2, w[1]);
    if (j < 7) { if (button === 'left') put(e + 1, j, 5 - e, w[4]); if (button === 'right') put(7, j, 5 - e, w[4]); put(6, j, 1, w[0]); } if (j === 7) put(1, j, 11, w[0]); }
  if (button === 'wheel') for (let j = 1; j < 7; j++) put(j === 1 || j === 6 ? 6 : 5, j, j === 1 || j === 6 ? 1 : 3, w[4]);
  put(3, H, 7, w[4]); return 13; }
/** Klávesy kroku v řadě; vrací šířku. Kde jde použít i myš, je první. */
export function drawKeys(ctx, keys, hold, x, y, plain) { const x0 = x;
  for (const k of keys) { if (T.mouse[k]) { x += mouse(ctx, T.mouse[k], x, y - 1) + 3; x += carve(ctx, '/', x, y + 4, 1, plain) + 4; } x += key(ctx, T.keys[k] || k, x, y) + 5; }
  if (hold) x += carve(ctx, T.tutorial.hold, x + 2, y + 4) + 6; return x - x0; }
export const KEY_ROOM = BW - 14 - 22 - 4 * 8 - 6; // od kraje prkna po zářezy, při pěti krocích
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
    const s = sh * .8 | 0; drawKeys(ctx, t.keys, t.hold, X + 14 + s, top + 7);
    for (let i = 0; i < t.steps; i++) { const nx = X + BW - 22 - (t.steps - 1 - i) * 8 + s, on = i < t.step; for (let j = 0; j < 11; j++) { box(nx - j * .25, top + 9 + j, on ? 2 : 1, 1, on ? PAL.ink : w[2]); if (on) box(nx + 2 - j * .25, top + 9 + j, 1, 1, w[4]); } }
    balance(t.task, BW - 34).forEach((l, i) => carve(ctx, l, X + 15 + s, top + 29 + i * 13));
    // přeskočení: provázek pod prknem dohořívá
    const y = top + BH + 8, lab = T.tutorial.skip; drawText(ctx, lab, W - 18, y, PAL.text[3], { align: 'right' });
    if (this.hold > 0) for (let i = 0; i < measure(lab); i++) { const on = i / measure(lab) < this.hold; box(W - 18 - measure(lab) + i, y + 11, 1, 3, PAL.ink); if (on) box(W - 18 - measure(lab) + i, y + 12, 1, 1, PAL.hemp[3]); }
  }
}
