// Kamenný povrch s výškou a normálami. Osvětluje se každý snímek, takže
// "kurzorem" v menu může být samotné světlo.
import { W, H, PAL, rgb, hash, clamp, BAYER } from './palette.js';
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a + s * 71, b - s * 37);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
export { noise };
export class Stone {
  constructor({ cw = 46, ch = 25, seed = 1, round = 6, grain = 1, ramp = PAL.stone } = {}) {
    const N = W * H, h = this.h = new Float32Array(N); this.nx = new Float32Array(N); this.ny = new Float32Array(N); this.tone = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + (noise(x / 17, y / 17, seed) - .5) * 9, wy = y + (noise(x / 15, y / 15, seed + 1) - .5) * 7;
      const cy = Math.floor(wy / ch); let a = 1e9, b = 1e9, id = 0;
      for (let j = cy - 1; j <= cy + 1; j++) { const off = (j & 1) * .5, cx = Math.floor(wx / cw - off);
        for (let i = cx - 1; i <= cx + 1; i++) {
          const px = (i + off + .5 + (hash(i, j + seed * 99) - .5) * .55) * cw, py = (j + .5 + (hash(i + 500, j + seed * 99) - .5) * .4) * ch;
          const d = Math.hypot((wx - px) / cw * ch * 1.15, wy - py); if (d < a) { b = a; a = d; id = i * 57 + j * 131; } else if (d < b) b = d;
        } }
      const k = y * W + x, e = clamp((b - a) / round);
      h[k] = Math.sqrt(e) * (1 + .25 * hash(id, seed)) + (noise(x / 5, y / 4, seed + 3) - .5) * .35 * grain + (noise(x / 2, y / 2, seed + 4) - .5) * .14 * grain;
      this.tone[k] = (.72 + .4 * hash(id, seed + 7)) * (.35 + .65 * e);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x;
      this.nx[k] = (h[k - (x > 0)] - h[k + (x < W - 1)]) * 1.1; this.ny[k] = (h[y > 0 ? k - W : k] - h[y < H - 1 ? k + W : k]) * 1.1; }
    this.ramp = ramp.map(rgb);
  }
  /** lights: [{x, y, r, power}] */
  render(img, lights, ambient = .1, time = 0) {
    const d = img.data, R = this.ramp, n = R.length - 1;
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) {
      let l = ambient * this.tone[k] * (1 - this.ny[k] * .5);
      for (const L of lights) { const dx = L.x - x, dy = L.y - y, q = (dx * dx + dy * dy * 1.7) / (L.r * L.r); if (q > 7) continue;
        const f = L.power / (1 + q * 2.6) - L.power / 19.2, len = Math.sqrt(dx * dx + dy * dy + 1500);
        const nl = (this.nx[k] * dx + this.ny[k] * dy + 38) / len, s = Math.max(0, nl - .92);
        l += f * (this.tone[k] * Math.max(0, nl) * .62 + s * s * 1.5); }
      const c = R[Math.min(n, Math.max(0, l * n + BAYER[(y & 3) * 4 + (x & 3)] | 0))], o = k * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
}
