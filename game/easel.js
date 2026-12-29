// Plátno v indexech palety: kreslí se do něj celý svět, pak se jednou nasvítí a zvětší.
import { C } from '../art/palette.js';
import { Pix, bayer } from '../art/pix.js';
import { MOODS, U32, lightLevels } from '../art/light.js';

export const VW = 481, VH = 271;      // pixel navíc kryje zlomek posunu kamery

export const FAR = 2, NEAR = 1, RAW = 3, ACTOR = 4;   // vrstvy pro světlo: daleko, blízko, bez světla, postavy

export class Easel {
  constructor() {
    this.fb = new Pix(VW, VH);
    this.depth = new Uint8Array(VW * VH);
    this.lvl = new Uint8Array(VW * VH);
    this.fin = new Uint8Array(VW * VH);
    this.cam = 0;
    this.ground = 224; this.drop = 0;      // země na obrazovce a o kolik je kresba scény výš než svět jádra
  }
  clear(c = 0) { this.fb.d.fill(c); this.depth.fill(RAW); }

  /** Bod na obrazovce. Svět: w* metody odečtou kameru samy. */
  put(x, y, c, d = NEAR) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= VW || y >= VH) return;
    const i = y * VW + x; this.fb.d[i] = c; this.depth[i] = d;
  }
  box(x, y, w, h, c, d) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, d); }
  seg(x0, y0, x1, y1, c, d) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, d);
  }
  disc(x, y, r, c, d) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + .1) this.put(x + i, y + j, c, d); }
  rows(a, x, y, map, flip) {
    a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) this.put(x + (flip ? r.length - 1 - i : i), y + j, c); } });
  }
  wx(x) { return x - this.cam; }
  blit(pix, x, y, { flip = false, depth = NEAR } = {}) { pix.blit(this.fb, Math.round(x), Math.round(y), flip, depth, this.depth); }

  /** Postava { buf, ox, oy } chodidly na (x, y) světa grafiky. */
  figure({ buf, ox, oy }, x, y, facing = 1, white = false) {
    const X = Math.round(x - this.cam) - (facing > 0 ? ox : buf.w - 1 - ox), Y = Math.round(y) - oy + 1;
    if (!white) return this.blit(buf, X, Y, { flip: facing < 0, depth: ACTOR });
    for (let j = 0; j < buf.h; j++) for (let i = 0; i < buf.w; i++) {
      const c = buf.d[j * buf.w + (facing < 0 ? buf.w - 1 - i : i)];
      if (c) this.put(X + i, Y + j, c === C.P1 ? c : C.B5, ACTOR);
    }
  }
  /** Stín je tmavší barva země, ne průhledná skvrna. */
  shadow(x, y, w, c) { for (let j = 0; j < 3; j++) for (let i = -w; i <= w; i++) if ((i / w) ** 2 + ((j - 1) / 1.8) ** 2 < 1) this.put(this.wx(x) + i, y + j, c); }

  /** Nasvítí svět. Při změně nálady se obě prolnou rastrem. */
  light({ from, mood, fade = 1, lights, shade = [], keep = 0 }) {
    const { fb, depth, lvl, fin } = this;
    lightLevels(lvl, VW, VH, lights.filter(l => l.x > -l.r && l.x < VW + l.r), shade);
    const A = MOODS[from] ?? MOODS[mood], B = MOODS[mood];
    for (let i = 0; i < fin.length; i++) {
      const c = fb.d[i], d = depth[i];
      if (c === keep) { fin[i] = c; continue; }
      const M = fade < 1 && (bayer[(i / VW & 3) * 4 + (i % VW & 3)] + .5) / 16 > fade ? A : B;
      fin[i] = d === FAR ? M.far[c] : d === RAW ? c : d === ACTOR && lvl[i] < 2 && M.actor ? M.actor[c] : M.levels[lvl[i]][c];
    }
  }
}

/** Převede hotový snímek na plátno a zvětší ho celým násobkem, UI položí nahoru. */
export class Screen {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); this.scale = 1;
    const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
    this.low = make(VW, VH); this.ui = make(480, 270);
    this.img = this.low.createImageData(VW, VH); this.out = new Uint32Array(this.img.data.buffer);
  }
  resize(cssWidth, cssHeight, dpr = 1) {
    const fit = Math.min(cssWidth / 480, cssHeight / 270);
    this.scale = Math.max(1, Math.min(8, Math.ceil(fit * dpr - .01)));
    this.canvas.width = 480 * this.scale; this.canvas.height = 270 * this.scale;
    this.canvas.style.width = `${480 * fit}px`; this.canvas.style.height = `${270 * fit}px`;
  }
  /** fin = indexy palety, top = svislý posun kamery vůči kresbě, fx/fy = zlomek pixelu */
  world(fin, top, fx, fy, veil = 0) {
    const { out } = this;
    for (let y = 0; y < VH; y++) {
      const from = Math.max(0, Math.min(VH - 1, y + top)) * VW, to = y * VW;
      for (let x = 0; x < VW; x++) out[to + x] = veil > 0 && (bayer[(y >> 1 & 3) * 4 + (x >> 1 & 3)] + .5) / 16 < veil ? U32[1] : U32[fin[from + x]] || U32[1];
    }
    this.low.putImageData(this.img, 0, 0);
    this.#blow(this.low.canvas, -fx, -fy);
  }
  overlay(draw) { this.ui.clearRect(0, 0, 480, 270); draw(this.ui); this.#blow(this.ui.canvas, 0, 0); }
  #blow(source, x, y) {
    const { ctx, scale } = this;
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, Math.round(x * scale) / scale, Math.round(y * scale) / scale);
  }
}
