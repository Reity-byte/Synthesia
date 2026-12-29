// Malý kreslicí buffer v indexech palety (0 = průhledná). Veškerá grafika vzniká tady, bez vyhlazování.
export const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function rng(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  clear() { this.d.fill(0); }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  // Přepíše jen už nakreslené pixely (stín, mech, špína)
  over(x, y, c) { if (this.get(x | 0, y | 0)) this.px(x, y, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) | 0, o = (t - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n - o), y = Math.round(y0 + (y1 - y0) * i / n - o);
      if (t <= 1) this.px(x, y, c); else this.rect(x, y, t, t, c);
    }
  }
  // Zužující se končetina
  limb(x0, y0, x1, y1, r0, r1, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1;
    for (let i = 0; i <= n; i++) { const k = i / n; this.disc(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k, c); }
  }
  disc(x, y, r, c) {
    for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++)
      if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 <= r * r + .1) this.px(i, j, c);
  }
  poly(pts, c) {
    let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
    for (let y = Math.floor(a); y <= b; y++) {
      const xs = [], v = y + .5;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        if ((p[1] <= v) !== (q[1] <= v)) xs.push(p[0] + (v - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.px(x, y, c);
    }
  }
  // Předloha z textu: znak -> index podle mapy, '.' nic
  stamp(rows, x, y, map, flip) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) this.px(x + (flip ? r.length - 1 - i : i), y + j, c); } });
  }
  outline(c) {
    const s = this.d.slice(), w = this.w;
    for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!s[i] && (s[i - 1] || s[i + 1] || s[i - w] || s[i + w])) this.d[i] = c;
    }
  }
  // Vloží sebe do cíle. depth = vrstva pro světlo (viz light.js)
  blit(t, dx, dy, flip, depth, dbuf) {
    dx |= 0; dy |= 0;
    const x0 = Math.max(0, -dx), x1 = Math.min(this.w, t.w - dx), y0 = Math.max(0, -dy), y1 = Math.min(this.h, t.h - dy);
    for (let y = y0; y < y1; y++) {
      let o = (y + dy) * t.w + dx + x0; const row = y * this.w;
      for (let x = x0; x < x1; x++, o++) {
        const c = this.d[row + (flip ? this.w - 1 - x : x)];
        if (c) { t.d[o] = c; if (dbuf) dbuf[o] = depth; }
      }
    }
  }
}
