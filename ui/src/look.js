// Vzhled hrdiny: skloní se nad kaluž a voda ukáže, kdo to je. Volby visí jako barvené střapce a uzly na šňůrkách.
import { W, H, PAL, rgb, clamp, toward, BAYER, hash } from './palette.js';
import { Stone, noise } from './surface.js';
import { Lettering } from './lettering.js';
import { drawText, measure } from './font.js';
import { drawBrush } from './brush.js';
import { Strand } from './strand.js';
import { T } from './strings.cs.js';
import { SIZE } from './style.js';
import { HEX, RGB } from '../../art/palette.js';
import { drawHero, POSES, blend, OX, OY } from '../../art/rig.js';
import { LOOK, HAIR_COLOR, SKIN, EYES, CLOTH, asLook, randomLook, DEFAULT } from '../../art/look.js';
const ROWS = Object.keys(T.look.rows), ACTIONS = ['done', 'random', 'reset'];
const CX = 134, CY = 136, RX = 116, RY = 100, K = 4, FEET = 212;     // kaluž a kde má odraz chodidla
const X0 = 322, X1 = 464, TOP = 44, GAP = 18;                        // šňůrky
const DYE = { // tři tóny střapce: stín, barva, světlo
  hairColor: id => HAIR_COLOR[id], skin: id => SKIN[id], cloth: id => CLOTH[id].slice(0, 3), eyes: id => id === 'tmave' ? [1, 2, 4] : Array(3).fill(EYES[id]),
};
const KNOT = (key, i) => Math.round(X0 + (i + .5) * (X1 - X0) / LOOK[key].length);  // uzly se rozdělí po celé šňůrce
const ACT = [{ y: 212, k: 2 }, { y: 234, k: 1 }, { y: 234, k: 1 }];
/** Zvětší kresbu 2× a vyhladí schody (Scale2x), barvy zůstávají z palety. */
export function twice(s, w, h) {
  const o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = s[i], a = y ? s[i - w] : 0, d = y < h - 1 ? s[i + w] : 0, c = x ? s[i - 1] : 0, b = x < w - 1 ? s[i + 1] : 0, q = (y * 4 * w) + x * 2;
    const on = a !== d && c !== b;
    o[q] = on && c === a ? a : p; o[q + 1] = on && a === b ? b : p; o[q + 2 * w] = on && d === c ? c : p; o[q + 2 * w + 1] = on && b === d ? d : p;
  }
  return o;
}
export class Look {
  constructor(emit, opts) {
    this.emit = emit; this.opts = opts; this.strings = ROWS.map(() => new Strand(X1 - X0, { tension: 2600, damp: 6 }));
    this.look = { ...DEFAULT }; this.sel = 0; this.fresh = Array(ROWS.length + ACTIONS.length).fill(0);
  }
  /** Povrch se počítá až při prvním otevření, start hry na něj nečeká. */
  #build() {
    this.ground = new Stone({ cw: 34, ch: 19, seed: 23, round: 5 }); this.ramp = PAL.water.map(rgb);
    const N = W * H; this.a = new Float32Array(N); this.b = new Float32Array(N); this.mask = new Float32Array(N); this.sky = new Float32Array(N); this.cells = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x;
      const m = 1 - Math.hypot((x - CX) / RX, (y - CY) / RY) + (noise(x / 42, y / 24, 8) - .5) * .3 + (noise(x / 13, y / 9, 6) - .5) * .08 - (this.ground.h[k] - .7) * .03 - Math.max(0, 40 - y) * .03 - Math.max(0, x - 246) * .03;
      this.mask[k] = m; this.sky[k] = (noise(x / 60, y / 22, 9) - .5) * 1.7; if (m > 0) this.cells.push(k); }
    this.lit = new ImageData(W, H); this.ground.render(this.lit, [{ x: CX, y: CY, r: 170, power: 1.05 }, { x: 420, y: 60, r: 120, power: .35 }], .16);
  }
  enter({ difficulty = this.difficulty, look } = {}) {
    if (!this.ground) this.#build();
    this.difficulty = difficulty; this.look = asLook(look ?? DEFAULT); this.t = 0; this.done = 0; this.sel = 0; this.acc = 0; this.pose = null; this.act = null; this.hem = 0;
    this.a.fill(0); this.b.fill(0); this.fresh.fill(0); this.ask = Lettering.text(T.look.ask, CX, 12, SIZE.label, 'center'); this.drop(CX, 120, 4);
  }
  drop(x, y, f, rad = 3) { if (this.opts.calm) return; for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const k = (y + j | 0) * W + (x + i | 0); if (this.mask[k] > 0) this.a[k] -= f * Math.max(0, 1 - Math.hypot(i, j) / (rad + .5)); } }
  pick(i) { if (i !== this.sel) { this.sel = i; this.emit('ui:move'); } }
  set(key, value, dir = 1) {
    if (this.look[key] === value) return; this.look = { ...this.look, [key]: value };
    if (!this.opts.calm) this.strings[ROWS.indexOf(key)].hit(KNOT(key, LOOK[key].indexOf(value)) - X0, dir * 70, 7);
    this.drop(CX + (hash(this.t * 60) - .5) * 40, key === 'cloth' || key === 'build' ? 165 : 105, 3); this.act = { t: 0, kind: key === 'height' || key === 'build' ? 'ready' : key === 'cloth' ? 'turn' : key === 'form' ? 'nod' : 'look' }; this.emit('ui:drop');
  }
  action(a) {
    if (this.done) return; const n = ROWS.length, i = this.sel, key = ROWS[i];
    if (a === 'back') { this.emit('ui:back'); return this.emit('ui:lookBack'); }
    if (a === 'up') return this.pick(i > n ? n : (i + n) % (n + 1));                          // pod hlavním tlačítkem jsou dvě malá vedle sebe
    if (a === 'down') return this.pick(i > n ? 0 : i === n ? n + 1 : i + 1);
    const d = { left: -1, right: 1 }[a];
    if (d && i > n) return this.pick(i === n + 1 ? n + 2 : n + 1);
    if (d && i < n) { const list = LOOK[key]; return this.set(key, list[(list.indexOf(this.look[key]) + d + list.length) % list.length], d); }
    if (a !== 'confirm' || this.t < .4) return;
    if (i < n) return this.pick(n);
    if (i === n) { this.done = .001; this.act = { t: 0, kind: 'nod' }; return this.emit('ui:confirm'); }
    this.look = i === n + 1 ? { ...randomLook(), form: this.look.form } : { ...DEFAULT }; this.act = { t: 0, kind: 'look' }; this.emit('ui:drop');
    for (let j = 0; j < 5; j++) this.drop(CX + (Math.random() - .5) * 90, 80 + Math.random() * 110, 9, 5); if (!this.opts.calm) this.strings.forEach(s => s.hit(20 + Math.random() * 100, 60, 7));
  }
  box(i) { const n = ROWS.length; if (i < n) return [X0 - 62, TOP + i * GAP - 8, X1 - X0 + 66, GAP]; const w = measure(T.look[ACTIONS[i - n]], ACT[i - n].k), x = this.ax(i - n); return [x - 6, ACT[i - n].y - 5, w + 12, i === n ? 24 : 16]; }
  ax(j) { return j === 2 ? X1 - measure(T.look.reset) : j === 1 ? X0 - 58 : (X0 - 58 + X1 - measure(T.look.done, 2)) / 2 | 0; }
  hover(x, y) {
    if (this.done) return false; 
    if (x > 2 && y > 2 && x < W - 3 && y < H - 3 && this.mask[(y | 0) * W + (x | 0)] > 0 && Math.random() < .3) this.drop(x, y, .5, 2);
    for (let i = 0; i < this.fresh.length; i++) { const [a, b, w, h] = this.box(i); if (x >= a && x < a + w && y >= b && y < b + h) { this.pick(i); return true; } }
    return false;
  }
  press(x) {
    const key = ROWS[this.sel]; if (!key) return 'confirm';
    const i = Math.floor((x - X0) / (X1 - X0) * LOOK[key].length); if (x > X0 && LOOK[key][i] !== undefined) this.set(key, LOOK[key][i]); return 'none';
  }
  update(dt) {
    this.t += dt; this.strings.forEach(s => s.update(dt)); this.fresh.forEach((f, i) => { this.fresh[i] = toward(f, i === this.sel ? 1 : 0, 12, dt); });
    if (this.done > 0) { this.done += dt; if (this.done > 1.3) { this.done = -1; return this.emit('ui:look', { difficulty: this.difficulty, look: this.look }); } }
    if (this.opts.calm) return;
    if (Math.random() < dt * 2) { const k = this.cells[Math.random() * this.cells.length | 0]; this.drop(k % W, k / W | 0, 1.1, 2); }
    this.acc = Math.min(this.acc + dt, .05);
    while (this.acc > 0) { this.acc -= 1 / 90; const { a, b } = this; for (const k of this.cells) b[k] = ((a[k - 1] + a[k + 1] + a[k - W] + a[k + W]) * .5 - b[k]) * .972; this.a = b; this.b = a; }
  }
  /** Odraz: hrdina ve zvětšení. Po změně se na sebe podívá, zkusí pěsti nebo zavlaje hadrem. */
  figure() {
    const t = Math.floor(this.t * 12) / 12; let q = POSES.idle(t);
    if (this.act) { const e = this.act.t += 1 / 60, k = clamp(e * 6) * clamp((1.5 - e) * 5); if (e > 1.6) this.act = null; else if (this.act.kind === 'ready') q = blend(q, POSES.ready(t), k); else if (this.act.kind === 'turn') q = { ...q, hem: q.hem - k * 4 * (.6 + .4 * Math.sin(e * 9)), wide: k * 2 }; else if (this.act.kind === 'nod') q = { ...q, hd: [1, 1 + k] }; }
    const { buf } = drawHero({ ...q, hair: this.act?.kind === 'turn' || this.act?.kind === 'look' ? Math.sin(this.act.t * 7) * -2.5 * clamp(1.6 - this.act.t) : 0 }, { look: this.look, blink: this.t % 3.4 < .12 });
    return twice(twice(buf.d, 64, 64), 128, 128);
  }
  draw(ctx, img) {
    img.data.set(this.lit.data); const d = img.data, R = this.ramp, h = this.a, art = this.figure(), S = 64 * K, left = CX - OX * K, top = FEET - OY * K;
    for (const k of this.cells) {
      const x = k % W, y = k / W | 0, sx = h[k - 1] - h[k + 1], sy = h[k - W] - h[k + W], m = this.mask[k];
      const u = x + (clamp(sx * 5, -10, 10) | 0) - left, v = y + (clamp(sy * 5, -10, 10) | 0) - top, p = u >= 0 && v >= 0 && u < S && v < S ? art[v * S + u] : 0;
      const glint = clamp((sx + sy) * 1.5, -1.6, 4), by = BAYER[(y & 3) * 4 + (x & 3)];
      let c; if (p && glint < 2.2 && m > .012) c = RGB[p]; else { let t = 1.6 + (1 - y / H) * 1.3 + this.sky[k] + glint - (m < .05 ? 1.1 : 0); if (m < .012) t = 4; c = R[clamp(t + by, 0, 7) | 0]; }
      const o = k * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
    }
    ctx.putImageData(img, 0, 0); this.ask.draw(ctx, { write: this.t / .8, fresh: 1 });
    ROWS.forEach((key, i) => this.row(ctx, key, i));
    ACTIONS.forEach((id, j) => { const i = ROWS.length + j, f = this.fresh[i], { y, k } = ACT[j], x = this.ax(j), w = measure(T.look[id], k);
      if (f > .1) drawBrush(ctx, x - 12, y - 4, w + 30, k === 2 ? 22 : 15, PAL.cloth[1], { grow: f, seed: j + 4 }); drawText(ctx, T.look[id], x, y, PAL.text[f > .5 || !j ? 3 : 2], { k }); });
    drawText(ctx, T.hint.look, W - 16, 256, PAL.text[2], { align: 'right' });
    if (this.done) { const r = this.done < 0 ? 999 : Math.max(0, this.done - .3) * 420; ctx.fillStyle = PAL.ink; // tma se rozlije z kapky
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (Math.hypot(x - CX, (y - CY) * 1.4) < r - BAYER[(y / 2 & 3) * 4 + (x / 2 & 3)] * 50) ctx.fillRect(x, y, 2, 2); }
  }
  row(ctx, key, i) {
    const y = TOP + i * GAP, f = this.fresh[i], q = this.strings[i], P = PAL.hemp, on = LOOK[key].indexOf(this.look[key]), hot = f > .5, n = X1 - X0;
    const box = (x, z, w, g, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(z), w, g); };
    const sag = j => y - 4 + Math.sin(j / n * Math.PI) * 3 + q.y[clamp(j | 0, 0, n)] * .4;
    drawText(ctx, T.look.rows[key], X0 - 58, y - 1, PAL.text[hot ? 3 : 2]);
    for (let j = 0; j <= n; j++) { box(X0 + j, sag(j) - 1, 1, 3, PAL.ink); } for (let j = 0; j <= n; j++) box(X0 + j, sag(j), 1, 1, P[hot ? 2 + (j % 5 < 2) : 1 + (j % 5 < 2)]);
    for (const e of [X0 - 1, X1]) { box(e - 1, y - 6, 4, 6, PAL.ink); box(e, y - 5, 2, 4, P[2]); }
    LOOK[key].forEach((id, j) => { const x = KNOT(key, j), z = sag(x - X0), is = j === on, dye = DYE[key]?.(id).map(c => HEX[c]) ?? [P[0], P[is ? 3 : 1], P[is ? 3 : 2]], L = is ? 10 : 6, w = is ? 3 : 2;
      box(x - w - 1, z - 2, w * 2 + 3, L + 3, PAL.ink);                                       // střapec: uzel a pod ním roztřepený konec
      box(x - 1, z - 1, 3, 3, P[is ? 3 : 1]);
      for (let c = -w; c <= w; c++) box(x + c, z + 2, 1, L - 2 - (c * c + j) % 3 % 2, dye[c < -w / 2 ? 2 : c > w / 2 ? 0 : 1]);
      if (is) box(x - w, z + 2, w * 2 + 1, 1, hot ? PAL.cloth[4] : PAL.cloth[2]); });          // vybraný je převázaný červenou nití
    const name = T.look.values[key][this.look[key]];
    if (hot && !this.done) { const w = measure(name); drawBrush(ctx, CX - w / 2 - 14, 226, w + 34, 15, PAL.ink, { grow: f, seed: i + 1 }); drawText(ctx, name, CX, 230, PAL.text[3], { align: 'center' }); }
  }
}
