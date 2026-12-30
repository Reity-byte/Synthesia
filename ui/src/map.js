// Mapa: Kubátův papír, větší než obrazovka. Hrdina na něj kreslí, co viděl, i s krajinou kolem. Cestu k cíli prošije červená nit.
// Magická mapa (data.ukoly není null) navíc ukazuje úkoly, výpravy lidí z cechu a seznam na klávese Q.
// data = game/wilds Wilds.sheet(). Vydává ui:goal { goal | null }, ui:mapClose a u ohnutého rohu ui:mapFlip { rub }.
import { W, H, PAL, clamp, ease, toward, hash, rgb, BAYER } from './palette.js';
import { drawText, measure, textPixels } from './font.js';
import { noise } from './surface.js';
import { HEX, C } from '../../art/palette.js';
import { ICON, INK, PI, PIN, PIN_INK, RIVERS, SCRUB, SKULL, artOf } from './mapart.js';
const { P2, P3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A2, A3, A4, D2, R1, R2, R3, X1, X2 } = C;

/** Papír, spodní klopa s popisem a volné místo pro posun. */
export const SHEET = { w: 800, h: 540 };
const FLAP = 50, K = 1.45, REACH = 118, SLIP = 214, ROW = 21, ROWS = 8, RGB = HEX.map(h => h && rgb(h));
const EDGE = 26;                                         // jak blízko kraje obrazovky začne myš posouvat papír

/** Kreslí do bufferu bodů, který se pak položí jako jeden obrázek. */
class Layer {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.dirty = true; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, [r, g, b] = RGB[c]; this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = 255; this.dirty = true; }
  canvas() { if (!this.cv) { this.cv = Object.assign(document.createElement('canvas'), { width: this.w, height: this.h }); this.g = this.cv.getContext('2d'); } if (this.dirty) { this.g.putImageData(new ImageData(this.d, this.w, this.h), 0, 0); this.dirty = false; } return this.cv; }
}
const stroke = (px, line, x, y, left, n = 0) => { for (let i = 1; i < line.length && left > 0; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay) || 1, m = Math.min(d, left); for (let q = 0; q <= m; q += .5) { const X = x + ax + (bx - ax) * q / d, Y = y + ay + (by - ay) * q / d; px(X, Y, P2); if (hash(n * 7 + i, q * .3 | 0) > .72) px(X + 1, Y, P3); } left -= d; } };
const length = line => { let all = 0; for (let i = 1; i < line.length; i++) all += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); return all; };
const blot = (px, [c, wx, wy, rx, ry], x, y, wet, n) => { for (let j = -ry - 2 | 0; j <= ry + 2; j++) for (let i = -rx - 3 | 0; i <= rx + 3; i++) { const e = (i / rx) ** 2 + (j / ry) ** 2 + (noise((x + i) / 7, (y + j) / 5, n + 20) - .5) * .8; if (e < wet && !(e > .7 && BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] > .55)) px(x + wx + i, y + wy + j, c); } };

export class MapSheet {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.drawn = new Map(); this.cam = null; this.base = {}; this.list = null; }
  enter(data) {
    const same = this.data && this.data.rub === data.rub; this.data = data; this.t = 0; this.shut = 0; this.sew = 0; this.drift = null; this.mouse = null; this.list = null; this.open = 0;
    const at = this.at = Object.fromEntries(data.places.map(p => [p.id, p.map]));
    for (const p of data.places) for (const f of p.patra ?? []) at[f.id] = this.#floor(p, f.patro);
    this.items = data.places.map(p => ({ type: 'place', p, x: p.map[0], y: p.map[1] - 4, r: 28 }));
    for (const p of data.places) {
      const row = (list, y, per, make) => list.forEach((m, i) => { const r = i / per | 0, n = Math.min(per, list.length - r * per); this.items.push({ ...make(m), p, x: clamp(p.map[0] + (i % per - (n - 1) / 2) * 13, 14, SHEET.w - 14), y: y + r * 12, r: 7 }); });
      row(data.marks.filter(m => m.place === p.id).sort((a, b) => a.x - b.x), p.map[1] + 41, 7, m => ({ type: 'mark', m }));
      const own = q => q.place === p.id || p.patra?.some(f => f.id === q.place);
      row((data.ukoly ?? []).filter(q => q.druh !== 'vyprava' && own(q)), p.map[1] - 44, 6, u => ({ type: 'ukol', u }));
      for (const f of p.patra ?? []) { const [x, y] = at[f.id]; this.items.push({ type: 'patro', p: f, x, y, r: 6 }); }
    }
    if (data.flip) this.items.push({ type: 'flip', p: { id: '@rub', seen: true, name: data.flip, text: '' }, x: SHEET.w - 28, y: SHEET.h - FLAP + 10, r: 18 });
    this.lift = this.items.map(() => 0); const g = data.goal, on = g ? this.items.findIndex(q => this.#is(q, g)) : -1, here = this.items.findIndex(q => q.p.id === data.here.place);
    this.sel = on > -1 ? on : Math.max(0, here); if (!same || !this.cam) this.cam = null;
    for (const p of data.places) if (p.seen && !this.drawn.has(p.id)) this.drawn.set(p.id, data.known?.includes(p.id) || this.opts.calm ? 1 : -.35 * (1 + [...this.drawn.values()].filter(v => v < 0).length));
    // nově nakreslené místo má být vidět hned po rozložení
    const fresh = this.items.findIndex(q => q.type === 'place' && (this.drawn.get(q.p.id) ?? 1) < 1); this.look = fresh > -1 ? fresh : this.sel; this.cam ??= this.#toward(this.items[this.look]);
  }
  /** Patra visí vedle dolu jako žebřík dolů, níž = hlouběji. */
  #floor(p, n) { const [x, y] = p.map, top = Math.min(y - 34, SHEET.h - FLAP - 12 - 10 * 10); return [x + 54 + (n & 1 ? 0 : 6), top + n * 10]; }
  #is(q, g) { return q.type === 'mark' ? g.id === q.m.id : q.type === 'ukol' ? g.id === q.u.key : !g.id && g.place === q.p.id; }
  get #goal() { return this.data.goal; }
  #toward(q, room = this.list === null ? 0 : SLIP) { return [clamp(q.x - (W - room) / 2, 0, SHEET.w - W + room), clamp(q.y - (H - FLAP) / 2, 0, SHEET.h - H)]; }
  leave() { if (!this.shut) { this.shut = .001; this.emit('ui:back'); } }

  // --- ovládání ---
  action(a) {
    if (this.shut) return;
    if (a === 'list') { if (!this.data.ukoly) return; this.emit('ui:move'); this.list = this.list === null ? 0 : null; this.drift = null; if (this.list !== null) this.#read(0); return; }
    if (this.list !== null) return this.#listed(a);
    if (a === 'back') return this.leave();
    if (a === 'confirm') { if (this.t < .25) return; return this.#choose(this.items[this.sel]); }
    const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[a]; if (!d) return; const o = this.items[this.sel]; let best = -1, score = 1e9;
    this.items.forEach((q, i) => { const x = q.x - o.x, y = q.y - o.y, along = x * d[0] + y * d[1], side = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (i === this.sel || along < 3) return; const s = along + side * 2.1 + (side > along * 1.6 ? 60 : 0); if (s < score) { score = s; best = i; } }); if (best > -1) { this.pick(best); this.look = best; this.drift = null; }
  }
  #choose(q) {
    const g = this.#goal; if (q.type === 'flip') { this.emit('ui:confirm'); return this.emit('ui:mapFlip', { rub: !this.data.rub }); }
    if (g && this.#is(q, g)) this.data.goal = null;
    else this.data.goal = q.type === 'mark' ? { place: q.p.id, x: q.m.x, y: q.m.y, id: q.m.id, label: q.m.label } : q.type === 'ukol' ? this.#aim(q.u) : { place: q.p.id, id: null, label: q.p.name };
    this.sew = 0; this.emit('ui:confirm'); this.emit('ui:goal', { goal: this.data.goal });
  }
  #aim(u) { return { place: u.place, x: u.x, y: u.y, id: u.key, label: u.nazev }; }
  #listed(a) {
    const { ukoly } = this.data, n = ukoly.length; if (a === 'back' || a === 'right') { this.list = null; this.look = this.sel; return this.emit('ui:move'); }
    if (!n) return; if (a === 'up' || a === 'down') return this.#read((this.list + (a === 'up' ? n - 1 : 1)) % n, true);
    if (a !== 'confirm') return; const u = ukoly[this.list], g = this.#goal; this.data.goal = g?.id === u.key ? null : this.#aim(u); this.sew = 0; this.emit('ui:confirm'); this.emit('ui:goal', { goal: this.data.goal });
  }
  /** Vybraný řádek seznamu ukáže své místo na papíře, když na téhle straně leží. */
  #read(i, sound) { if (sound && i !== this.list) this.emit('ui:move'); this.list = i; const u = this.data.ukoly[i], q = u && this.items.findIndex(k => k.type === 'ukol' ? k.u === u : k.type !== 'mark' && k.p.id === u.place); if (q > -1) this.look = this.sel = q; }
  pick(i) { if (i !== this.sel) { this.sel = i; this.emit('ui:move'); } }
  get #first() { return clamp((this.list ?? 0) - ROWS + 2, 0, Math.max(0, (this.data.ukoly?.length ?? 0) - ROWS)); }
  hover(x, y) {
    this.mouse = [x, y]; this.tab = Boolean(this.data.ukoly) && y < 20 && x > W - 92 && this.list === null; if (this.tab) return true;
    if (this.list !== null) { if (x < W - SLIP) return this.tab = true; const i = Math.floor((y - 34) / ROW) + this.#first; if (y < 34 || i >= this.data.ukoly.length || i >= this.#first + ROWS) return false; this.#read(i, true); return true; }
    if (y > H - FLAP && x < W - 60 || !this.cam) return false; const X = x + this.cam[0], Y = y + this.cam[1]; let best = -1, bd = 1e9; this.items.forEach((q, i) => { const d = Math.hypot(q.x - X, q.y - Y) + (q.type === 'place' ? 8 : 0); if (d < q.r + 3 && d < bd) { bd = d; best = i; } }); if (best > -1) this.pick(best); return best > -1;
  }
  press() { return this.tab ? 'list' : 'confirm'; }
  update(dt) {
    this.t += dt; this.sew += dt; this.lift = this.lift.map((f, i) => toward(f, i === this.sel ? 1 : 0, 14, dt)); this.open = toward(this.open, this.list === null ? 0 : 1, 12, dt);
    if (this.shut) { this.shut += dt; if (this.shut > .22) { this.shut = 0; this.emit('ui:mapClose'); } return; }
    // myš u kraje papír posune, klávesy ho posunou za výběrem
    if (this.mouse && this.list === null) { const [x, y] = this.mouse, vx = x < EDGE ? x / EDGE - 1 : x > W - EDGE ? 1 - (W - x) / EDGE : 0, vy = y < EDGE ? y / EDGE - 1 : y > H - 12 ? 1 : 0; if (vx || vy) this.drift = [clamp(this.cam[0] + vx * 260 * dt, 0, SHEET.w - W), clamp(this.cam[1] + vy * 260 * dt, 0, SHEET.h - H)]; }
    const to = this.drift ?? this.#toward(this.items[this.look] ?? this.items[0]), v = this.opts.calm ? 60 : 7; this.cam = this.cam.map((c, i) => toward(c, to[i], this.drift ? 40 : v, dt));
    if (this.t > .3) for (const [id, v] of this.drawn) if (v < 1) { if (v <= 0 && v + dt > 0) this.emit('ui:drop'); this.drawn.set(id, Math.min(1, v + dt * .62)); }
  }

  // --- papír: spočítá se jednou pro každou stranu a hotová kresba se do něj zapeče ---
  #paper(rub) {
    const l = new Layer(SHEET.w, SHEET.h), { w, h } = SHEET, folds = [w / 4, w / 2, w * 3 / 4];
    for (let y = 0; y < h; y++) { const a = 7 + noise(3, y / 9, 5) * 5 + hash(y, 3) * 2, b = w - 7 - noise(8, y / 11, 6) * 5 - hash(y, 4) * 2; for (let q = 0; q < w; q++) {
      const x = rub ? w - 1 - q : q, t = 5 + noise(x / 14, 2, 7) * 4 + hash(x, 5) * 1.5; if (x < a || x > b || y < t) { l.px(q, y, C.P1); continue; }
      const edge = Math.min(x - a, b - x, y - t), fold = folds.some(f => Math.abs(x - f - noise(1, y / 40, f) * 3) < 1) || Math.abs(y - h / 2 - noise(x / 50, 1, 3) * 3) < 1, crease = folds.some(f => x - f > 1 && x - f < 9) || y - h / 2 > 1 && y - h / 2 < 7, n = noise(x / 46, y / 34, 11) + (noise(x / 9, y / 3, 12) - .5) * .25, tea = Math.abs(Math.hypot((x - 720) / 1.05, y - 210) - 27 - noise(x / 8, y / 8, 2) * 2), by = BAYER[(y & 3) * 4 + (x & 3)];
      l.px(q, y, edge < 1.5 ? W4 : fold ? B3 : tea < 1.3 && noise(x / 10, y / 10, 9) > .35 ? W5 : edge < 7 && by > edge / 7 ? D2 : n > .72 && by < (n - .72) * 4 ? B5 : crease && by < .3 ? B3 : n < .3 && by < (.3 - n) * 3 ? D2 : B4); } }
    this.#rose((x, y, c) => l.px(x, y, c), rub); return { l, land: new Set(), done: new Set(), ways: new Set(), river: new Set() };
  }
  /** Krajina kolem míst: každá drobnost patří nejbližšímu místu a ukáže se, až tam hrdina byl. */
  #scrub() {
    const { land, rub } = this.data, key = land.map(p => p.id).join(); if (this.scrubKey === key) return this.scrub; this.scrubKey = key; this.scrub = []; const river = RIVERS[rub ? 'rub' : 'lic'];
    const ways = this.data.links, off = (x, y, [ax, ay], [bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, q = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l); return Math.hypot(x - ax - (bx - ax) * q, y - ay - (by - ay) * q); };
    for (let j = 0; j * 15 < SHEET.h; j++) for (let i = 0; i * 17 < SHEET.w; i++) {
      const x = i * 17 + (j & 1) * 8 + hash(i, j) * 9, y = j * 15 + hash(j + 90, i) * 8; if (x < 22 || y < 24 || x > SHEET.w - 22 || y > SHEET.h - 16) continue;
      let best = null, bd = 1e9; for (const p of land) { const d = Math.hypot(p.map[0] - x, (p.map[1] - y) * 1.15) * (.86 + noise(x / 40, y / 40, 6) * .3); if (d < bd) { bd = d; best = p; } }
      if (bd > REACH * (.72 + hash(i + 7, j) * .3)) continue;                       // kraj viděné krajiny řídne
      if (land.some(p => Math.abs(p.map[0] - x) < 49 && y > p.map[1] - 52 && y < p.map[1] + 60 || p.dul && x > p.map[0] && x < p.map[0] + 78 && y > p.map[1] - 44 && y < p.map[1] + 78)) continue;
      if (ways.some(([a, b]) => off(x, y, a, b) < 14) || river.some((p, n) => n && off(x, y, river[n - 1], p) < 12)) continue;
      const n = hash(i * 3, j * 5 + 1); if (n < .12) continue; this.scrub.push({ id: best.id, x: Math.round(x), y: Math.round(y), d: bd, ...(SCRUB[best.biome] ?? SCRUB.louka)(hash(i + 31, j + 17)) });
    }
    this.scrub.sort((a, b) => a.y - b.y); return this.scrub;
  }
  #bake() {
    const { data } = this, side = data.rub ? 'rub' : 'lic', b = this.base[side] ??= this.#paper(data.rub), px = (x, y, c) => b.l.px(x, y, c), v = id => this.drawn.get(id) ?? 0;
    this.#river(b, px, RIVERS[side]);
    this.#scrub().forEach((s, n) => { const key = `${s.x},${s.y}`; if (b.land.has(key) || v(s.id) < .25 + clamp(s.d / REACH) * .7) return; b.land.add(key); s.wash?.forEach((w, i) => blot(px, w, s.x, s.y, 1, n + i)); s.ink.forEach((line, i) => stroke(px, line, s.x, s.y, 1e9, i)); });
    for (const p of data.paths) { const A = data.places.find(q => q.id === p.a), B = data.places.find(q => q.id === p.b), both = A.seen && B.seen, key = `${p.a}-${p.b}-${both}`; if (b.ways.has(key) || !both && !A.seen && !B.seen || both && Math.min(v(p.a), v(p.b)) < 1) continue; b.ways.add(key);
      const f = this.#way(p), n = this.#long(p); for (let i = 36; i < n - 34; i += 5) { const q = i / n; if (!both && (A.seen ? q > .62 : q < .38)) continue; const [x, y] = f(q); px(x, y, W2); px(x + 1, y, W2); if (both) { px(x, y + 1, W4); px(x + 1, y + 1, W3); } } }
    for (const p of data.places) { if (!p.seen || v(p.id) < 1 || b.done.has(p.id)) continue; b.done.add(p.id); this.#draw(px, p, 1); this.#label(px, p); }
    return b.l.canvas();
  }
  #river(b, px, line) {
    let s = 0; for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [cx, cy] = line[i], n = Math.hypot(cx - ax, cy - ay); for (let q = 0; q < n; q++, s++) {
      if (b.river.has(s)) continue; const k = q / n, wob = Math.sin(s * .07) * 3 + noise(s / 17, 4, 3) * 5, nx = -(cy - ay) / n, ny = (cx - ax) / n, x = ax + (cx - ax) * k + nx * wob, y = ay + (cy - ay) * k + ny * wob;
      if (!this.data.land.some(p => (this.drawn.get(p.id) ?? 0) > .8 && Math.hypot(p.map[0] - x, p.map[1] - y) < REACH * .95)) continue; b.river.add(s); const w = 3.4 + Math.sin(s * .031) * 1.1;
      for (let j = -w; j <= w; j += .5) px(x + nx * j, y + ny * j, Math.abs(j) > w - .8 ? P3 : Math.abs(j) > w - 1.7 ? A2 : (s + Math.round(j) * 5) % 17 < 5 ? A4 : A3); } }
  }
  #way({ a, b }) { const [ax, ay] = this.at[a], [bx, by] = this.at[b], n = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / n, ny = (bx - ax) / n, bend = (hash(ax, by) - .5) * 30; return q => [ax + (bx - ax) * q + nx * Math.sin(q * PI) * bend, ay + 6 + (by - ay) * q + ny * Math.sin(q * PI) * bend]; }
  #long({ a, b }) { return Math.hypot(this.at[b][0] - this.at[a][0], this.at[b][1] - this.at[a][1]); }
  /** Růžice, jak ji hrdina odkoukal z lodi. */
  #rose(px, rub) {
    const x = rub ? 58 : 744, y = rub ? 62 : 444; for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 - PI / 2, r = k % 2 ? 9 : k ? 17 : 24; for (let i = 3; i < r; i++) { px(x + Math.cos(a) * i, y + Math.sin(a) * i, W1); if (!(k % 2) && i < r * .6) px(x + Math.cos(a) * i + Math.sin(a), y + Math.sin(a) * i - Math.cos(a), W3); } } for (let i = 0; i < 52; i++) { const a = i / 52 * PI * 2; if (i % 5) px(x + Math.cos(a) * 12, y + Math.sin(a) * 12, W3); }
  }
  #draw(px, p, v) {
    const [x, y] = p.map, { ink, wash } = this.#art(p), wet = clamp((v - .55) / .45); wash.forEach((w, n) => blot(px, w, x, y, wet, n)); const done = clamp(v / .8) * ink.length; ink.forEach((line, n) => stroke(px, line, x, y, clamp(done - n) * length(line), n));
  }
  #art(p) { return (this.cache ??= {})[p.id] ??= { wash: artOf(p).wash.map(([c, ...n]) => [c, ...n.map(v => Math.round(v * K))]), ink: artOf(p).ink.map(l => l.map(([a, b]) => [a * K, b * K])) }; }

  // --- snímek ---
  draw(ctx) {
    const k = this.shut ? 1 - ease(this.shut / .22) : this.opts.calm ? 1 : ease(this.t / .28), { data } = this, [cx, cy] = this.cam.map(Math.round);
    const px = (x, y, c) => { x = Math.round(x) - cx; y = Math.round(y) - cy; if (x < 0 || y < 0 || x >= W || y >= H) return; ctx.fillStyle = HEX[c]; ctx.fillRect(x, y, 1, 1); };
    ctx.save(); ctx.translate(0, Math.round((1 - k) * H)); ctx.fillStyle = PAL.ink; if (k < 1) ctx.fillRect(0, -3, W, 3); ctx.fillRect(0, 0, W, H); ctx.drawImage(this.#bake(), -cx, -cy);
    for (const p of data.places) { const v = this.drawn.get(p.id) ?? 0; if (!p.seen) this.#unknown(px, ...p.map); else if (v > 0 && v < 1) this.#draw(px, p, v); if (p.patra?.length) this.#ladder(px, p); }
    if (data.ukoly && !this.opts.calm) this.#magic(px); this.#route(px);
    this.items.forEach((q, i) => { const f = this.lift[i]; if (q.type === 'mark') this.#icon(px, q, f); if (q.type === 'flip') this.#corner(px); if (q.type === 'ukol') this.#pin(px, q, f, i); });
    this.#teams(px); this.#here(px);
    this.items.forEach((q, i) => { const f = this.lift[i]; if (f < .05 || q.type === 'flip') return; const big = q.type === 'place', w = (big ? 40 : 7) * f, y = q.y + (big ? 39 : 7); for (let s = 0; s < 2; s++) for (let j = -w; j <= w; j++) px(q.x + j, y + s * 2 + Math.sin(j * .16 + i + s * 2) * .9 + j * .03, s && Math.abs(j) > w * .7 ? B4 : W2); });
    this.#caption(ctx); if (data.ukoly) this.#slip(ctx); ctx.restore();
  }
  /** Jméno pod kresbou, perem a s okrajem papíru kolem, aby se nepralo s krajinou. */
  #label(px, p) { const w = measure(p.name), x0 = Math.round(p.map[0] - w / 2), y0 = p.map[1] + 23, pts = textPixels(p.name); for (const [x, y] of pts) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) px(x0 + x + i, y0 + y + j, B4); for (const [x, y] of pts) px(x0 + x, y0 + y, W1); }
  #unknown(px, x, y) { for (let i = 0; i < 54; i++) { const a = i / 54 * PI * 2; if (i % 4 < 2) px(x + Math.cos(a) * 20, y - 3 + Math.sin(a) * 13, B2); } this.#glyph(px, ICON.otaznik, x - 4, y - 8, { i: B1 }); }
  #ladder(px, p) {
    const at = p.patra.map(f => [f, ...this.at[f.id]]), [, x0, y0] = at[0]; for (let i = 0; i < 16; i++) if (i % 3) px(p.map[0] + 27 + (x0 - 6 - p.map[0] - 27) * i / 16, p.map[1] + 6 + (y0 - p.map[1] - 6) * i / 16, W2);
    at.forEach(([f, x, y], n) => { if (n) { const [, a, b] = at[n - 1]; for (let j = 1; j < y - b; j++) px(a + (x - a) * j / (y - b) + ((n & 1) ? 6 : -6), b + j, W3); } const c = f.seen ? P2 : B2; for (let i = -7; i <= 7; i++) if (f.seen || i % 3) { px(x + i, y + Math.sin(i + n) * .5, c); if (f.seen && Math.abs(i) < 6) px(x + i, y - 1, f.strazce ? R2 : (i + n) % 4 ? W4 : W5); } });
  }
  /** Magický inkoust: po cestách běhá světlo. */
  #magic(px) { this.data.paths.forEach((p, i) => { if (!this.base[this.data.rub ? 'rub' : 'lic'].ways.has(`${p.a}-${p.b}-true`)) return; const f = this.#way(p), q = (this.t * .22 + i * .37) % 1.5; for (let j = 0; j < 5; j++) { const k = q - j * .02; if (k > .1 && k < .9) { const [x, y] = f(k); px(x, y - (j < 2 ? 1 : 0), j < 2 ? X2 : X1); } } }); }
  #glyph(px, rows, x, y, map = INK) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (map[r[i]]) px(x + i, y + j, map[r[i]]); }); }
  #icon(px, q, f) { const y = q.y - 5 - Math.round(f * 2), own = this.data.icons?.get(q.m.icon) ?? this.data.icons?.get(q.m.id); if (!q.m.known) return this.#glyph(px, ICON.otaznik, q.x - 5, y); if (own) own((i, j, c) => px(q.x + i, y + 5 + j, c)); else this.#glyph(px, ICON[q.m.icon] ?? ICON.hvezda, q.x - 5, y); }
  #pin(px, q, f, i) { const y = q.y - 5 - f * 2 - (this.opts.calm ? 0 : Math.max(0, Math.sin(this.t * 2.4 + i)) * 1.6); this.#glyph(px, PIN[q.u.druh] ?? PIN.ukol, q.x - 4, y, PIN_INK); }
  /** Lidé z cechu na cestě: tam, chvíli na místě, zpátky. */
  #teams(px) {
    for (const u of this.data.ukoly ?? []) { if (u.druh !== 'vyprava') continue; const pts = this.#line(u.place); if (pts.length < 2) continue; const k = clamp((this.data.ted - u.od) / Math.max(1, u.do - u.od)), q = k < .4 ? k / .4 : k < .6 ? 1 : (1 - k) / .4, [x, y] = pts[Math.min(pts.length - 1, Math.round(q * (pts.length - 1)))];
      for (let n = 0; n < Math.min(3, u.lide?.length || 1); n++) { const X = x - n * 5, Y = y - 5 - (this.opts.calm ? 0 : Math.abs(Math.sin(this.t * 5 + n)) * (k < .4 || k > .6 ? 1.5 : 0)); for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) <= (j < 2 ? 1 : 2)) px(X + i, Y + j, Math.abs(i) === (j < 2 ? 1 : 2) || j === 5 ? P2 : j < 2 ? D2 : i < 0 ? X2 : X1); } }
  }
  /** Body cesty z místa `from` do `to` po nakreslených pěšinách. Patra dolů jdou po žebříku. */
  #line(to, from = this.data.rub ? 'hradby' : 'mestecko') {
    const parent = id => this.data.places.find(p => p.id === id || p.patra?.some(f => f.id === id)), a = parent(from), b = parent(to), pts = []; if (!a || !b) return pts;
    const links = this.data.paths, prev = new Map([[a.id, null]]), queue = [a.id]; while (queue.length && !prev.has(b.id)) { const id = queue.shift(); for (const l of links) { const n = l.a === id ? l.b : l.b === id ? l.a : null; if (n && !prev.has(n)) { prev.set(n, [id, l]); queue.push(n); } } } if (!prev.has(b.id)) return pts;
    const hops = []; for (let id = b.id; prev.get(id); id = prev.get(id)[0]) hops.unshift([prev.get(id)[1], id]); for (const [l, id] of hops) { const f = this.#way(l), n = Math.max(2, this.#long(l) / 6 | 0); for (let j = 1; j < n; j++) pts.push(f(l.b === id ? j / n : 1 - j / n)); }
    if (from !== a.id) pts.unshift(this.at[from]); pts.push([b.map[0], b.map[1] + 8]); if (to !== b.id) for (const f of b.patra) { pts.push(this.at[f.id]); if (f.id === to) break; } return pts;
  }
  /** Nit prošije papír od hrdiny k cíli. */
  #route(px) {
    const { goal, here } = this.data; if (!goal) return; const end = this.items.find(q => this.#is(q, goal)) ?? this.items.find(q => q.p.id === goal.place); if (!end) return; const pts = [this.#spot(), ...this.#line(goal.place, here.place).slice(0, -1), [end.x, end.y + (end.type === 'place' ? 6 : 0)]];
    let run = this.opts.calm ? 1e9 : this.sew * 420, s = 0; for (let i = 1; i < pts.length && run > 0; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.hypot(c - a, d - b) || 1; for (let q = 0; q < n && run > 0; q++, s++, run--) { const x = a + (c - a) * q / n, y = b + (d - b) * q / n; if (s % 8 < 6) { px(x, y + 1, W4); px(x, y, R2); if (s % 8 === 2) px(x, y - 1, R3); } } }
    if (run > 0) { const x = end.x, y = end.y - (end.type === 'place' ? 36 : end.type === 'ukol' ? 15 : 10); for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; px(x + e * (4 - Math.cos(a) * 4), y - Math.sin(a) * 2.4, i % 5 ? R2 : R3); } px(x, y, R1); for (const [i, j] of [[-1, 1], [1, 1], [-2, 3], [2, 3]]) px(x + i, y + j, R2); px(x, y + 1, R1); }
  }
  #spot() { const { place, k } = this.data.here, [x, y] = this.at[place], floor = !this.data.places.some(p => p.id === place); return floor ? [x - 3 + k * 6, y] : [x + (k - .5) * 60, y + 13]; }
  #here(px) { const [x, y] = this.#spot(), b = this.opts.calm ? 0 : Math.abs(Math.sin(this.t * 3)) * 2; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = i * i + j * j; if (d < 12) px(x + i, y - 5 - b + j, d > 7 ? P2 : i + j < -1 ? R3 : R2); } for (let j = 0; j < 4 + b; j++) px(x, y - 1 - b + j, P2); px(x - 1, y + 3, W3); px(x + 1, y + 3, W3); }
  /** Ohnutý roh: tudy se papír otočí na druhou stranu. */
  #corner(px) { const n = 32, x0 = SHEET.w - 11, y0 = SHEET.h - FLAP + 24; for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) px(x0 - i, y0 - j, i + j < 3 ? P2 : P3); for (let j = 0; j <= n; j++) for (let i = n - j; i <= n && i + j <= n * 1.62; i++) { const e = i + j - n; px(x0 - i, y0 - j, e < 1 ? W2 : i === n || j === n ? W3 : e < 4 ? B5 : (i * 3 + j) % 11 ? D2 : W5); } }

  // --- klopa s popisem a lístek s úkoly ---
  #torn(key, w, h, side) {
    return ((this.torn ??= {})[key] ??= (() => { const l = new Layer(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = side === 'top' ? y - 4 - noise(x / 15, 2, 31) * 5 - hash(x, 9) * 1.4 : x - 4 - noise(y / 13, 5, 32) * 5 - hash(y, 8) * 1.4, by = BAYER[(y & 3) * 4 + (x & 3)], n = noise(x / 40, y / 22, 33); if (e < -2) continue; l.px(x, y, e < 0 ? W2 : e < 1.6 ? B5 : e < 5 && by > e / 5 ? D2 : n > .7 && by < (n - .7) * 2.4 ? B4 : B5); } return l; })()).canvas();
  }
  #caption(ctx) {
    ctx.drawImage(this.#torn('klopa', W, FLAP, 'top'), 0, H - FLAP); const q = this.items[this.sel], { text, here } = this.data, g = this.#goal, on = g && this.#is(q, g), ink = (s, x, y, c, o = {}) => drawText(ctx, s, x, y, HEX[c], { shade: null, ...o });
    const known = q.type === 'mark' ? q.m.known : q.p.seen, name = q.type === 'mark' ? known ? q.m.label : '?' : q.type === 'ukol' ? q.u.nazev : known ? q.p.name : '? ? ?', at = here.place === q.p.id ? `${text.kde} ` : '';
    const line = q.type === 'mark' ? known ? q.p.name : `${q.p.name}. ${text.neznam}` : q.type === 'ukol' ? q.u.text : known ? at + (q.p.text ?? '') : text.prazdno, w = measure(name, 2), y = H - FLAP + 11; ink(name, 20, y, P2, { k: 2 }); if (on) for (let i = 0; i < w; i++) if (i % 8 < 6) { ctx.fillStyle = HEX[R2]; ctx.fillRect(20 + i, y + 16, 1, 1); }
    let x = 32 + w; const p = q.type === 'place' || q.type === 'patro' ? known && q.p : null;
    if (p?.nebezpeci) for (let i = 0; i < p.nebezpeci; i++, x += 7) this.#glyph((a, b, c) => { ctx.fillStyle = HEX[c]; ctx.fillRect(a, b, 1, 1); }, SKULL, x, y + 5, { i: p.nebezpeci > 3 ? R2 : W2, w: B5 }); if (p?.nebezpeci) x += 6;
    const room = W - 20 - x - SLIP * (this.list === null ? 0 : 1), full = p?.nalezy?.length ? `${line}  ${text.najdes} ${p.nalezy.join(', ')}.` : line, words = full.split(' '), rows = ['']; for (const s of words) { const next = rows.at(-1) ? `${rows.at(-1)} ${s}` : s; if (measure(next) > room && rows.length < 2) rows.push(s); else rows[rows.length - 1] = next; }
    while (rows.length > 1 && measure(rows[1]) > room) rows[1] = rows[1].replace(/,?\s*\S+$/, ''); if (rows.length > 1) rows.forEach((r, i) => ink(r, x, y - 2 + i * 11, W2)); else ink(rows[0], x, y + 4, W2);
    ink(this.list !== null ? text.seznam : `${q.type === 'flip' ? text.otoc : on ? text.zrus : text.napoveda}${this.data.ukoly ? `   ${text.klavesa}` : ''}`, 20, H - 14, B1);
  }
  #slip(ctx) {
    const { ukoly, text, goal, places } = this.data, tag = `${text.ukoly} ${ukoly.length}`, f = ease(this.open), x = Math.round(W - SLIP * f);
    if (f < .98) { ctx.save(); ctx.globalAlpha = 1; const w = measure(tag) + 26, X = W - w - 8 + Math.round(f * (w + 12)), px = (a, b, c) => { ctx.fillStyle = HEX[c]; ctx.fillRect(a, b, 1, 1); }; for (let i = -6; i < w; i++) for (let j = 0; j < 15; j++) { const e = hash(j, 4) * 4; if (i > e - 6 && i < w - 4 + hash(j, 7) * 3) px(X + i, 5 + j, j === 14 || j === 0 && i % 3 ? W4 : this.tab ? B5 : D2); } this.#glyph(px, PIN.ukol, X, 7, PIN_INK); drawText(ctx, tag, X + 14, 9, HEX[P2], { shade: null }); ctx.restore(); }
    if (f < .02) return; ctx.save(); ctx.translate(x, 0); ctx.drawImage(this.#torn('listek', SLIP, H, 'side'), 0, 0); const px = (a, b, c) => { ctx.fillStyle = HEX[c]; ctx.fillRect(Math.round(a), Math.round(b), 1, 1); };
    drawText(ctx, text.ukoly, 20, 10, HEX[P2], { k: 2, shade: null }); for (let i = 0; i < 150; i++) px(20 + i, 28 + Math.sin(i * .11) * .8, i % 13 ? W3 : B4); if (!ukoly.length) drawText(ctx, text.bez_ukolu, 20, 40, HEX[W2], { shade: null });
    const first = this.#first, fit = (s, w) => { if (measure(s) <= w) return s; while (measure(`${s}…`) > w) s = s.slice(0, -1); return `${s.trimEnd()}…`; };
    ukoly.slice(first, first + ROWS).forEach((u, i) => { const y = 36 + i * ROW, sel = this.list === i + first; if (u.druh === 'vyprava') { for (let n = 0; n < 2; n++) for (let j = 0; j < 7; j++) for (let k = -2; k <= 2; k++) if (Math.abs(k) <= (j < 2 ? 1 : 2)) px(16 + n * 6 + k, y + 3 + j + n, Math.abs(k) === (j < 2 ? 1 : 2) || j === 6 ? P2 : j < 2 ? D2 : X1); } else this.#glyph(px, PIN[u.druh] ?? PIN.ukol, 14, y + 2, PIN_INK);
      const name = fit(u.nazev, SLIP - 42), w = measure(name), where = this.data.jmena[u.place] ?? places.find(p => p.id === u.place)?.name ?? ''; drawText(ctx, name, 30, y, HEX[sel ? P2 : W1], { shade: null }); drawText(ctx, fit(u.konec ? `${where}, ${u.konec}` : where, SLIP - 42), 30, y + 10, HEX[sel ? W2 : B1], { shade: null });
      if (goal?.id === u.key) { for (let k = 0; k < w; k++) if (k % 8 < 6) px(30 + k, y + 9, R2); } else if (sel) for (let k = 0; k < w; k++) px(30 + k, y + 9 + Math.sin(k * .3) * .6, W3); });
    for (const [on, y, d] of [[first > 0, 32, -1], [first + ROWS < ukoly.length, 36 + ROWS * ROW, 1]]) if (on) for (let i = 0; i < 4; i++) for (let k = -i; k <= i; k++) px(SLIP - 18 + k, y - d * i, W2);
    ctx.restore(); if (f > .6) { const u = ukoly[this.list ?? 0]; if (u) this.#under(ctx, u, f); }
  }
  /** Celá věta k vybranému úkolu stojí pod seznamem na lístku. */
  #under(ctx, u, f) { const rows = ['']; for (const s of (u.text ?? '').split(' ')) { const next = rows.at(-1) ? `${rows.at(-1)} ${s}` : s; if (measure(next) > SLIP - 34) rows.push(s); else rows[rows.length - 1] = next; } const x = Math.round(W - SLIP * f); for (let i = 0; i < 150; i++) { ctx.fillStyle = HEX[i % 13 ? W3 : B4]; ctx.fillRect(x + 20 + i, 212 + Math.round(Math.sin(i * .13) * .8), 1, 1); } rows.slice(0, 4).forEach((r, i) => drawText(ctx, r, x + 20, 217 + i * 11, HEX[W1], { shade: null })); }
}
