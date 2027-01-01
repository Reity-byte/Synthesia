// Pauza = hrdina zavře oči. Štěrbinou je vidět zastavený svět, za víčky je nastavení a "Kdo jsem".
import { W, H, PAL, clamp, toward, hash } from './palette.js';
import { Lettering } from './lettering.js';
import { drawText, measure } from './font.js';
import { drawBrush } from './brush.js';
import { Strand } from './strand.js';
import { Pix, VISIONS } from './visions.js';
import { wrap } from './dialogue.js';
import { SIZE } from './style.js';
import { Body, drawSmall } from './body.js';
import { drawKeys } from './board.js';
import { T } from './strings.cs.js';
const TOP = 112, GAP = 18;                                // první položka pauzy a rozestup
const OPEN = 15, EYE = 58, CORD = 74;
export const SETTINGS = { music: .8, sfx: .8, amb: .8, shake: 1, numbers: 0, calm: 0 };
const TIER = { 2: PAL.hemp[3], 3: PAL.cloth.at(-1), 4: PAL.magic[1] };     // znak na ranečku: jak je dar vzácný
const ROWS = Object.keys(SETTINGS), TOGGLE = new Set(['numbers', 'calm']), STATS = ['sila', 'telo', 'hbitost', 'um', 'jazyk'];
/** Uzel na niti: červený, nebo konopný. */
function drawKnot(ctx, x, y, red) { const C = red ? PAL.cloth : PAL.hemp; [2, 3, 4, 4, 3, 2].forEach((r, j) => { ctx.fillStyle = C[[4, 4, 3, 2, 2, 1][j]] ?? C.at(-1); ctx.fillRect(Math.round(x) - r + 1, Math.round(y) - 3 + j, r * 2 - 1, 1); }); }
export class Inner {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.lid = OPEN; this.strings = ROWS.map(() => new Strand(120, { tension: 2600, damp: 6 })); this.pend = Array.from({ length: 24 }, () => ({ a: 0, v: 0 })); this.icons = {}; this.body = new Body(emit, opts); this.enter(); }
  /** page: 'root' | 'settings' | 'who' | 'aims' | 'keys'; root = zda se z podstránky vrací do pauzy */
  enter({ page = 'root', sel } = {}) { this.home = page; this.lid = page === 'root' ? OPEN : 2; this.t = 0; this.closing = false; this.turn(page); if (sel) this.sel = Math.max(0, T.pause.items.findIndex(q => q[0] === sel)); }
  turn(page) { this.page = page; this.pt = 0; this.sel = 0; this.head = Lettering.text(T.pause[page], page === 'who' ? 24 : W / 2, 20, SIZE.heading, page === 'who' ? 'left' : 'center'); this.fresh = Array(24).fill(0); this.name = null; }
  count(s) { return this.page === 'root' ? T.pause.items.length : this.page === 'settings' ? ROWS.length : this.page !== 'who' ? 0 : 6 + (s.who?.gifts.length ?? 0) + 2; }
  /** Postava stojí úplně vlevo, ale v pořadí je poslední: doleva od Síly a doprava od zvonku. */
  isBody(s, i = this.sel) { return this.page === 'who' && i === this.count(s) - 1; }
  openBody(s) { this.emit('ui:open'); this.page = 'tree'; this.pt = 0; this.body.enter(s); }
  leave() { this.closing = true; }
  action(a, s) {
    if (this.closing) return; if (this.page === 'tree' && a !== 'back') return this.body.action(a, s);
    const n = this.count(s), who = this.page === 'who', d = who ? { left: -1, right: 1 }[a] : { up: -1, down: 1 }[a];
    if (d && n) { this.sel = (this.sel + d + n) % n; this.pend[this.sel].v += this.opts.calm ? 0 : d * 2.2; this.emit('ui:move'); }
    if (this.page === 'settings') { const dir = { left: -1, right: 1 }[a]; if (dir) this.set(this.sel, TOGGLE.has(ROWS[this.sel]) ? +(dir > 0) : this.opts.settings[ROWS[this.sel]] + dir * .1); if (a === 'confirm' && TOGGLE.has(ROWS[this.sel])) this.set(this.sel, 1 - this.opts.settings[ROWS[this.sel]]); }
    if (who && (a === 'up' || a === 'confirm') && this.sel < 5 && s.who?.points > 0) { this.pend[this.sel].v += 3; this.emit('ui:confirm'); this.emit('ui:spend', { stat: STATS[this.sel] }); }
    if (who && this.isBody(s) && (a === 'up' || a === 'confirm')) return this.openBody(s);
    if (this.page === 'root' && a === 'confirm') { const id = T.pause.items[this.sel][0]; if (id === 'bag' && s.bag === false) return this.emit('ui:deny'); this.emit('ui:confirm'); if (id === 'resume') this.leave(); else if (id === 'quit') this.emit('ui:quit'); else if (id === 'bag') this.emit('ui:bag'); else if (id === 'book') this.emit('ui:book'); else this.turn(id); }
    if (a === 'back') { this.emit('ui:back'); if (this.page === 'tree') { this.turn('who'); this.sel = this.count(s) - 1; } else if (this.page !== 'root' && this.home === 'root') this.turn('root'); else this.leave(); }
  }
  set(i, v) { const k = ROWS[i]; v = Math.round(clamp(v) * 10) / 10; if (v === this.opts.settings[k]) return; this.opts.settings[k] = v; if (k === 'calm') this.opts.calm = !!v; if (!this.opts.calm) this.strings[i].hit(v * 120, 130, 8); this.emit('ui:setting', { key: k, value: v }); }
  at(x, y, s) { if (this.page === 'root') { const i = Math.floor((y - TOP + 4) / GAP); return Math.abs(x - W / 2) < 110 && i >= 0 && i < this.count(s) ? i : -1; }
    if (this.page === 'settings') { const i = Math.floor((y - 58) / 28); return x > 90 && x < 410 && i >= 0 && i < ROWS.length ? i : -1; }
    if (this.page !== 'who' || y < 60 || y > 204) return -1; if (x < 92) return this.count(s) - 1; let best = -1, bd = 22; for (let i = 0; i < this.count(s) - 1; i++) { const q = Math.abs(this.px(i) - x); if (q < bd) { bd = q; best = i; } } return best; }
  hover(x, y, s) { if (this.closing) return false; if (this.page === 'tree') return this.body.hover(x, y, s); const i = this.at(x, y, s); if (i >= 0 && i !== this.sel) { this.sel = i; this.emit('ui:move'); } return i >= 0; }
  press(x) { if (this.page !== 'settings' || TOGGLE.has(ROWS[this.sel])) return 'confirm'; if (x > 225) this.set(this.sel, (x - 240) / 120); return 'none'; }
  /** Dary a zvonek se o místo napravo rozdělí, ať je jich kolik chce. */
  px(i) { return i < 5 ? 112 + i * 41 : i === 5 ? 316 : 346 + (i - 6) * Math.min(32, 108 / Math.max(1, this.gifts ?? 2)); }
  update(dt, s, input = {}) {
    if (this.page === 'tree') this.body.update(dt, s, input.confirm);
    this.t += dt; this.pt += dt; const goal = this.closing ? (this.home === 'root' ? OPEN : this.lid) : this.page === 'root' ? 1 : 0;
    this.lid = goal > this.lid ? Math.min(goal, this.lid + dt * (4 + this.lid * 9)) : toward(this.lid, goal, 9, dt);
    if (this.closing && this.lid >= goal) { this.closing = false; return this.emit('ui:resume'); }
    this.strings.forEach(q => q.update(dt)); this.fresh.forEach((f, i) => this.fresh[i] = toward(f, i === this.sel ? 1 : 0, 12, dt));
    for (const p of this.pend) { p.v += (-p.a * 26 - p.v * 2.2) * dt; p.a = clamp(p.a + p.v * dt, -.6, .6); }
  }
  draw(ctx, s) {
    const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    if (this.lid < .02) box(0, 0, W, H, PAL.ink); else for (let x = 0; x < W; x++) { const u = (x - W / 2) / 262, h = 42 * this.lid * (1 - u * u) , a = Math.round(EYE - h), b = Math.round(EYE + h * .8); if (h <= 0 && this.lid < 6) { box(x, 0, 1, H, PAL.ink); continue; }
      if (a > 0) { box(x, 0, 1, a, PAL.ink); box(x, a - 2, 1, 2, PAL.lid[1]); box(x, a - 5, 1, 3, PAL.lid[0]); } if (b < H) { box(x, b, 1, H - b, PAL.ink); box(x, b, 1, 1, PAL.lid[1]); box(x, b + 1, 1, 2, PAL.lid[0]); }
      if (x % 17 === 8 && a > 0 && this.lid < 6) for (let i = 0; i < 9; i++) box(x + u * i * .9, a + i, i < 5 ? 2 : 1, 1, PAL.ink); } // řasy
    if (this.page === 'tree' && !this.closing) return this.body.draw(ctx, s);
    if (this.closing) return; if (this.lid > 1.6 && this.home === 'root') return;
    this[this.page](ctx, s, box); if (this.page !== 'who' && this.page !== 'root') this.head.draw(ctx, { write: this.pt / .4 });
    drawText(ctx, T.pause.hint[this.isBody(s) ? 'whoBody' : this.page === 'who' && s.who?.points > 0 && this.sel < 5 ? 'whoSpend' : this.page], W / 2, this.page === 'root' ? 257 : 254, PAL.text[1], { align: 'center' });
  }
  root(ctx, s) {
    drawText(ctx, `${T.day(s.day ?? 1)}, ${T.pause.parts.find(([to]) => (s.minutes ?? 420) < to)[1]}`, W / 2, 97, PAL.hemp[3], { align: 'center' });
    T.pause.items.forEach(([id, label], i) => { const f = this.fresh[i], y = TOP + i * GAP, w = measure(label, SIZE.label), off = id === 'bag' && s.bag === false;
      if (f > .1) drawBrush(ctx, W / 2 - w / 2 - 20, y - 3, w + 42, 19, PAL.lid[1], { grow: f, seed: i + 2 });
      drawText(ctx, label, W / 2, y, off ? PAL.lid[1] : PAL.text[f > .5 ? 3 : 1], { align: 'center', k: SIZE.label, shade: null });
      const free = (s.who?.points ?? 0) + (s.who?.tree?.points ?? 0); if (id === 'who' && free) for (let k = 0; k < Math.min(5, free); k++) drawKnot(ctx, W / 2 + w / 2 + 12 + k * 9, y + 7, true); });
  }
  /** Úmysly: červená nit jde dolů a na ní je pro každý uzel. */
  aims(ctx, s, box) {
    const list = s.aims ?? [], x0 = 62, y0 = 60, sway = y => this.opts.calm ? 0 : Math.sin(this.t * 1.3 + y / 34) * 1.2; let y = y0;
    if (!list.length) return drawText(ctx, T.pause.noAims, W / 2, 120, PAL.text[2], { align: 'center' });
    const rows = list.map(a => { const lines = wrap(a.text, a.sub ? 330 : 346), row = { ...a, lines, y }; y += lines.length * 13 + (a.sub ? 5 : 9); return row; }), end = Math.min(y, y0 + (y - y0) * clamp(this.pt / .5));
    for (let j = 44; j < end; j++) { box(x0 + sway(j), j, 2, 1, PAL.cloth[j % 6 < 2 ? 1 : 2]); box(x0 + sway(j), j, 1, 1, PAL.cloth[3]); }
    for (const r of rows) { if (r.y > end) continue; const x = x0 + sway(r.y); if (r.sub) { for (let i = 0; i < 16; i++) box(x + 2 + i, r.y + 3 + Math.sin(i / 16 * Math.PI) * 2, 1, 1, PAL.hemp[i % 4 < 2 ? 1 : 2]); drawKnot(ctx, x + 19, r.y + 4, false); } else drawKnot(ctx, x + 1, r.y + 4, true);
      r.lines.forEach((l, i) => drawText(ctx, l, x0 + (r.sub ? 32 : 16), r.y + i * 13, PAL.text[r.sub ? 2 : 3], { shade: null })); }
  }
  keys(ctx) {
    T.controls.forEach(([keys, what], i) => { const x = 26 + Math.floor(i / 7) * 232, y = 52 + i % 7 * 28, w = drawKeys(ctx, keys, false, x, y, PAL.text[1]); drawText(ctx, what, x + Math.max(76, w + 4), y + 4, PAL.text[2], { shade: null }); });
  }
  settings(ctx, s, box) {
    ROWS.forEach((k, i) => { const y = 66 + i * 28, f = this.fresh[i], v = this.opts.settings[k], q = this.strings[i], S = PAL.hemp, at = v * 120, Y = j => y + 6 + q.y[clamp(j | 0, 0, 120)] * .5;
      drawText(ctx, T.settings[k], 214, y + 1, PAL.text[f > .5 ? 3 : 1], { align: 'right', shade: null });
      for (let j = 0; j <= 120; j++) { box(240 + j, Y(j), 1, j <= at ? 2 : 1, j <= at ? S[f > .5 ? 3 : 2] : S[0]); }
      for (const e of [237, 361]) box(e, y + 4, 3, 5, S[1]);
      for (let j = -4; j <= 4; j++) { const h = Math.round(Math.sqrt(16 - j * j)) + 1; box(240 + at + j, Y(at) - h + 1, 1, h * 2, S[j < -1 ? 3 : j < 2 ? 2 : 1]); } box(238 + at, Y(at) - 1, 5, 1, S[0]); box(239 + at, Y(at) + 2, 4, 1, S[0]); // uzel
      drawText(ctx, TOGGLE.has(k) ? T.settings[v ? 'on' : 'off'] : `${Math.round(v * 10)}`, 376, y + 1, PAL.text[f > .5 ? 3 : 1], { shade: null }); });
  }
  who(ctx, s, box) {
    const w = s.who; if (!w) return; this.gifts = w.gifts.length; if (this.name !== w.name) { this.name = w.name; this.head = Lettering.text(w.name, 24, 18, SIZE.heading); } this.head.draw(ctx, { write: this.pt / .4 });
    drawText(ctx, T.who.level(w.level), W - 24, 18, PAL.text[3], { align: 'right' }); drawText(ctx, T.who.life(w.age, w.coins), W - 24, 33, PAL.text[2], { align: 'right' });
    // červená nit: kolik je jí upředeno, tolik chybí do další úrovně
    const yAt = x => CORD - 8 + Math.sin((x - 20) / 440 * Math.PI) * 8 + (this.opts.calm ? 0 : Math.sin(this.t * 1.7 + x / 50) * .7), done = 20 + 440 * clamp(w.xp / w.xpNext) * clamp(this.pt / .6);
    for (let x = 20; x < 460; x++) { const y = yAt(x); if (x < done) { box(x, y, 1, 3, PAL.cloth[x % 6 < 2 ? 1 : 2]); box(x, y, 1, 1, PAL.cloth[4]); } else if (x % 7 < 5) box(x, y + 1, 1, 1, PAL.lid[1]); }
    const hang = (i, len, f) => { const p = this.pend[i], X = this.px(i), a = p.a + (this.opts.calm ? 0 : Math.sin(this.t * 1.1 + i * 1.7) * .02), y0 = yAt(X) + 2; for (let j = 0; j < len; j++) f(X + Math.sin(a) * j, y0 + j, j); return [X + Math.sin(a) * len, y0 + len]; };
    const S = PAL.hemp; STATS.forEach((k, i) => { const v = w.stats[k], f = this.fresh[i] > .5, knots = Math.min(v, 9); hang(i, 88, (x, y, j) => { box(x, y, 2, 1, S[(j % 4 < 2 ? 1 : 0) + (f ? 1 : 0)]); const n = (j - 10) / 8; if (j >= 10 && n < knots) { const m = (j - 10) % 8, r = [2, 3, 3, 3, 2][m]; if (r) box(x + 1 - r, y, r * 2, 1, S[m === 0 ? 3 : m > 3 ? 1 : f ? 3 : 2]); } });
      drawText(ctx, `${v}`, this.px(i) + 1, 172, PAL.text[f ? 3 : 2], { align: 'center', shade: null, k: 2 }); drawText(ctx, T.who.stats[k][0], this.px(i) + 1, 191, PAL.text[f ? 3 : 1], { align: 'center', shade: null }); });
    { const f = this.isBody(s), n = w.tree?.points ?? 0; drawSmall(ctx, 54, 184, this.t, f); drawText(ctx, T.body.title, 55, 191, PAL.text[f ? 3 : 1], { align: 'center', shade: null }); for (let k = 0; k < Math.min(4, n); k++) drawKnot(ctx, 80, 112 + k * 10, true); }
    // věc ze strouhy
    const id = w.wish; if (id) { const d = this.icons[id] ??= (() => { const p = new Pix(); VISIONS[id](p); const o = []; for (let y = 50; y < 176; y += 2) for (let x = 180; x < 300; x += 2) { const c = p.d[y * W + x]; if (c) o.push([(x - 240) / 2, (y - 66) / 2, c]); } return o; })(); const [x, y] = hang(5, 22, (x, y, j) => box(x, y, 1, 1, PAL.cloth[j % 3 ? 2 : 3])); for (const [a, b, c] of d) box(x + a, y + b, 1, 1, PAL.water[c]); }
    w.gifts.forEach((g, n) => { const i = 6 + n, f = this.fresh[i] > .5, [x, y] = hang(i, w.gifts.length > 3 && n % 2 ? 66 : 40, (x, y, j) => box(x, y, 1, 1, S[j % 4 < 2 ? 1 : 0])); this.bundle(box, x, y, g, f, n); });
    { const i = 6 + w.gifts.length, on = !!w.blessing, f = this.fresh[i] > .5, [x, y] = hang(i, w.gifts.length > 4 ? 66 : 40, (x, y, j) => box(x, y, 1, 1, S[j % 4 < 2 ? 1 : 0])); for (let j = 0; j < 16; j++) { const r = j < 3 ? 2 + j : j < 12 ? 5 + j * .22 : 8 + (j - 12); box(x - r, y + j, r * 2, 1, on ? PAL.magic[j < 12 ? 0 : 1] : PAL.lid[f ? 2 : 1]); if (!on && j > 1 && j < 14) box(x - r + 1, y + j, r * 2 - 2, 1, PAL.ink); } box(x - 2, y + 16, 4, 3, on ? PAL.magic[1] : PAL.lid[f ? 2 : 1]); } // zvonek požehnání
    const [a, b] = this.describe(w); if (a) drawText(ctx, a, W / 2, 211, PAL.hemp[3], { align: 'center', shade: null }); wrap(b, 400).forEach((l, i) => drawText(ctx, l, W / 2, 225 + i * 13, PAL.text[3], { align: 'center', shade: null }));
    if (w.points > 0) drawText(ctx, T.who.points(w.points), W - 24, 48, PAL.hemp[3], { align: 'right' });
  }
  bundle(box, x, y, g, f, n) { const C = PAL.sack; if (g.stage >= 2) { for (let j = 0; j < 20; j++) { const r = j < 14 ? 3 + j * .75 : 13 - (j - 14) * 2; box(x - r, y + j, r * 2, 1, C[f ? 2 : 1]); box(x - r, y + j, 1, 1, C[0]); } for (let j = -3; j <= 3; j++) box(x - 3 + Math.abs(j), y + 10 + j, 7 - Math.abs(j) * 2, 1, g.weak ? C[0] : TIER[g.tier] ?? PAL.text[3]); return; }
    for (let j = 0; j < 22; j++) { const r = j < 4 ? 4 - j * .6 : j < 6 ? 2 : Math.sqrt(Math.max(0, 81 - (j - 13) ** 2)); box(x - r, y + j, r * 2, 1, C[(f ? 1 : 0) + (j < 11 && j > 5 ? 1 : 0)]); if (hash(j, n) > .6) box(x - r + 3, y + j, 3, 1, C[0]); } box(x - 3, y + 4, 6, 2, PAL.hemp[2]); // zavázaný raneček
    if (g.stage === 1) for (let j = 0; j < 9; j++) box(x + Math.sin(j) * 1.2, y + 8 + j, j > 2 && j < 7 ? 2 : 1, 1, PAL.text[3]); }
  describe(w) { const i = this.sel, W_ = T.who; if (i === 6 + w.gifts.length + 1) return [w.tree?.points ? T.body.points(w.tree.points) : T.body.open[0], T.body.open[1]]; if (i < 5) { const known = STATS[i] === 'um' ? (w.spells ?? []).map(id => W_.spells[id]).filter(Boolean) : []; return [W_.stats[STATS[i]][0], known.length ? known.join('   ') : W_.stats[STATS[i]][1]]; } if (i === 5) { const q = T.wish.list.find(q => q.id === w.wish); return q ? [q.name, w.wishDone ?? q.line] : ['', W_.noWish]; }
    const g = w.gifts[i - 6]; if (!g) return w.blessing ? [w.blessing.name, w.blessing.effect] : ['', W_.noBlessing]; return g.stage >= 2 ? [(g.weak ? W_.weak : W_.gift) + g.name, g.effect] : g.stage === 1 ? [W_.sense, `„${g.hint}“`] : ['', g.next ? W_.next(g.next) : W_.unknown]; }
}
