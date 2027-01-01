// Úvodní volba: detail strouhy. Voda je opravdová vlnová simulace, věci v ní připlouvají proudem.
import { W, H, PAL, rgb, clamp, ease, toward, BAYER, hash } from './palette.js';
import { Stone, noise } from './surface.js';
import { Lettering } from './lettering.js';
import { drawText, textPixels, measure } from './font.js';
import { Pix, VISIONS } from './visions.js';
import { T } from './strings.cs.js';
import { inForm } from '../../art/look.js';
const CX = 240, CY = 122, HOLD = .9;
export class Wish {
  constructor(emit, opts) {
    this.emit = emit; this.opts = opts; this.ground = new Stone({ cw: 34, ch: 19, seed: 11, round: 5 }); this.ramp = PAL.water.map(rgb);
    const N = W * H; this.a = new Float32Array(N); this.b = new Float32Array(N); this.mask = new Float32Array(N); this.cells = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x, dx = (x - CX) / 150, dy = (y - CY) / 86;
      const m = 1 - Math.sqrt(dx * dx + dy * dy) + (noise(x / 42, y / 24, 5) - .5) * .34 + (noise(x / 13, y / 9, 6) - .5) * .09 - (this.ground.h[k] - .7) * .03 - Math.max(0, 36 - y) * .03 - Math.max(0, y - 202) * .03;
      this.mask[k] = m; if (m > 0) this.cells.push(k); }
    this.vis = T.wish.list.map(w => { const p = new Pix(); VISIONS[w.id](p); const n = measure(w.name, 3), x0 = Math.round(CX - n / 2);
      for (const [x, y] of textPixels(w.name, 3)) { p.set(x0 + x + 1, 166 + y + 1, 1); } for (const [x, y] of textPixels(w.name, 3)) p.set(x0 + x, 166 + y, 7); return p.d; });
    this.enter();
  }
  enter() { this.t = 0; this.sel = 0; this.prev = -1; this.r = 0; this.dir = 1; this.slide = 0; this.hold = 0; this.done = 0; this.acc = 0; this.a.fill(0); this.b.fill(0); this.ask = Lettering.text(inForm(T.wish.ask), CX, 14, 2, 'center'); this.drop(CX, 112, 3); }
  drop(x, y, f, rad = 3) { for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const k = (y + j | 0) * W + (x + i | 0); if (this.mask[k] > 0) this.a[k] -= f * Math.max(0, 1 - Math.hypot(i, j) / (rad + .5)); } }
  off() { return 330 * (1 - ease(this.slide)); }
  hover(x, y) { x |= 0; y |= 0; if (x < 2 || y < 2 || x > W - 3 || y > H - 3) return false; const inside = this.mask[y * W + x] > 0; if (inside && !this.opts.calm && Math.random() < .3) this.drop(x, y, .5, 2); return inside || (y > 90 && y < 150); }
  press(x) { if (x < 88) return 'left'; if (x > 392) return 'right'; return 'confirm'; }
  action(a) {
    if (this.done) return; const n = T.wish.list.length, d = { left: -1, right: 1, up: -1, down: 1 }[a];
    if (d) { this.prev = this.sel; this.sel = (this.sel + d + n) % n; this.r = 0; this.dir = d; this.slide = this.opts.calm ? 1 : 0; this.hold = 0; this.emit('ui:drop'); }
  }
  update(dt, state, input) {
    this.t += dt; this.r += dt * 260; const was = this.slide; this.slide = Math.min(1, was + dt / .85);
    if (was < 1 && !this.opts.calm) { this.drop(clamp(CX - this.dir * this.off() | 0, 8, W - 8), 126, .7, 5); if (this.slide >= 1) this.drop(CX, 118, 6, 5); }
    if (this.done) { this.done += dt; if (this.done > 1.5) { this.done = -1; this.emit('ui:wish', { id: T.wish.list[this.sel].id }); } if (this.done < 0) return; }
    else { this.hold = clamp(this.hold + (input.confirm && this.t > .6 ? dt / HOLD : -dt * 2.5)); if (this.hold >= 1) { this.done = .001; this.emit('ui:confirm'); this.drop(CX, 112, 30, 7); } }
    if (!this.opts.calm && Math.random() < dt * 9 * (1 - this.hold)) { const k = this.cells[Math.random() * this.cells.length | 0]; this.drop(k % W, k / W | 0, 2.2, 2); }
    this.acc = Math.min(this.acc + dt, .05); const damp = this.hold > 0 && !this.done ? .95 : .981;
    while (this.acc > 0) { this.acc -= 1 / 90; const { a, b } = this;
      for (const k of this.cells) b[k] = ((a[k - 1] + a[k + 1] + a[k - W] + a[k + W]) * .5 - b[k]) * damp;
      this.a = b; this.b = a; }
  }
  /** Kámen, voda a věc v ní. */
  surface(ctx, img) {
    const lift = this.hold, L = { x: CX, y: 116, r: 190, power: 1.25 + lift * .4 }, h = this.a;
    this.ground.render(img, [L], .2);
    const d = img.data, R = this.ramp, cur = this.vis[this.sel], old = this.prev < 0 ? null : this.vis[this.prev];
    const near = Math.round(this.off()), sway = this.opts.calm ? 0 : 1 - lift, bob = Math.round(Math.sin(this.t * 1.7) * 1.6 * sway), bobX = Math.round(Math.sin(this.t * 1.1) * 2 * sway);
    for (const k of this.cells) {
      const x = k % W, y = k / W | 0, sx = h[k - 1] - h[k + 1], sy = h[k - W] - h[k + W], ox = clamp(sx * 7, -14, 14) | 0, oy = clamp(sy * 7, -14, 14) | 0;
      const s = clamp(y + oy, 0, H - 1) * W + clamp(x + ox, 0, W - 1), by = BAYER[(y & 3) * 4 + (x & 3)], m = this.mask[k];
      const row = s - s % W, u = s % W + bobX, a1 = u + this.dir * near, a2 = u - this.dir * (330 - near);
      let v = a1 >= 0 && a1 < W ? cur[row + bob * W + a1] : 0; if (!v && old && a2 >= 0 && a2 < W) v = old[row + bob * W + a2];
      let t = 1.2 + (1 - y / H) * 1.2 + noiseSky[s] + clamp((sx + sy) * 1.5, -1.6, 4) - (m < .05 ? 1.1 : 0) - lift * 1.2;
      if (v) t = v + clamp((sx + sy) * 1.1, -2, 2) - .35 + lift * .7;
      if (m < .012) t = 4;
      const c = R[clamp(t + by, 0, 7) | 0], o = k * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
    }
    ctx.putImageData(img, 0, 0);
  }
  draw(ctx, img) {
    this.surface(ctx, img); const lift = this.hold;
    const wash = this.done > 0 ? clamp(this.done * 1.4) : this.done < 0 ? 1 : 0, list = T.wish.list, n = list.length;
    this.ask.draw(ctx, { write: (this.t - .3) / .9, fresh: 1, wash });
    if (!wash && this.t > .9) {
      const w = list[this.sel], a = clamp(this.r / 90 - 1);
      drawText(ctx, inForm(w.line), CX, 224, PAL.text[3], { align: 'center', alpha: a });
      drawText(ctx, '← ' + list[(this.sel + n - 1) % n].name, 14, 119, PAL.text[2], { alpha: 1 - lift }); drawText(ctx, list[(this.sel + 1) % n].name + ' →', W - 14, 119, PAL.text[2], { align: 'right', alpha: 1 - lift });
      drawText(ctx, T.hint.wish, CX, 250, PAL.text[1], { align: 'center' });
      if (lift > 0) for (let i = 0; i < 260 * lift; i++) { const q = -Math.PI / 2 + i / 260 * 6.283; let r = .7; while (r < 1.5) { const k = (CY + Math.sin(q) * 86 * r | 0) * W + (CX + Math.cos(q) * 150 * r | 0); if (this.mask[k] <= 0) break; r += .012; } // obkreslí skutečný okraj kaluže
        ctx.fillStyle = PAL.text[hash(i) > .3 ? 3 : 2]; ctx.fillRect(CX + Math.cos(q) * 150 * r | 0, CY + Math.sin(q) * 86 * r | 0, 2, 2); }
    }
    if (this.done) { const r = this.done < 0 ? 999 : Math.max(0, this.done - .35) * 330; ctx.fillStyle = PAL.ink; // tma se rozlije z kapky
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (Math.hypot(x - CX, (y - 112) * 1.5) < r - BAYER[(y / 2 & 3) * 4 + (x / 2 & 3)] * 50) ctx.fillRect(x, y, 2, 2); }
  }
}
const noiseSky = new Float32Array(W * H); for (let k = 0; k < W * H; k++) noiseSky[k] = (noise(k % W / 60, (k / W | 0) / 22, 9) - .5) * 1.7;
