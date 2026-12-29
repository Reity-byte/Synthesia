// Vlákno napjaté ve vzduchu: jedna vlnová rovnice pro látku, provázek i lano.
import { clamp, toward } from './palette.js';
export class Strand {
  constructor(n, { tension = 900, damp = 3, fixedEnd = true } = {}) { this.n = n; this.y = new Float32Array(n + 1); this.v = new Float32Array(n + 1); this.k = tension; this.d = damp; this.fixed = fixedEnd; }
  hit(at, f, w = 9) { for (let i = 1; i < this.n; i++) this.v[i] += f * Math.exp(-(((i - at) / w) ** 2)); }
  update(dt, force = null) { const s = Math.max(1, Math.min(8, Math.ceil(dt / .008))), h = Math.min(dt, .064) / s, { y, v, n } = this;
    for (let q = 0; q < s; q++) { for (let i = 1; i <= n; i++) { if (i === n && this.fixed) break; const r = i < n ? y[i + 1] : y[i];
        v[i] += ((y[i - 1] + r - 2 * y[i]) * this.k - v[i] * this.d - y[i] * 6 + (force ? force(i) : 0)) * h; }
      for (let i = 1; i <= n; i++) y[i] = clamp(y[i] + v[i] * h, -22, 22); if (this.fixed) y[n] = 0; } }
}
/** Hodnota s doznívající ztrátou: hned vidíš novou i to, o co jsi právě přišel. */
export class Gauge {
  constructor() { this.v = null; this.lag = 0; this.wait = 0; this.shown = 0; }
  update(dt, target) { let change = 0; if (this.v === null) { this.v = this.lag = this.shown = target; }
    if (target !== this.v) { change = target - this.v; if (change < 0) this.wait = .45; this.v = target; }
    this.shown = target < this.shown ? target : toward(this.shown, target, 5, dt); this.wait -= dt;
    if (this.wait <= 0) this.lag = toward(this.lag, this.v, 6, dt); if (this.lag < this.v) this.lag = this.v; return change; }
  reset() { this.v = null; }
}
