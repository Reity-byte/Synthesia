// Kniha vysvětlivek: otevřený svazek se záložkami. Vlevo hesla kapitoly, vpravo vysvětlení s obrázkem.
// data = game/book.js bookOf(run): { words, chapters: [{ id, name, entries: [{ id, name, group?, body: [{ label?, text }], pic?: { w, h, paint(put) } }] }] }.
// Vydává ui:bookClose. Kde se skončilo číst, tam se příště otevře.
import { W, H, PAL, clamp, ease, hash, toward, BAYER } from './palette.js';
import { drawText, measure } from './font.js';
import { noise } from './surface.js';
import { wrap } from './dialogue.js';
import { HEX, C } from '../../art/palette.js';
const { P1, P2, P3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, D1, D2, S1, S2, R1, R2, V2, V3, V4, F2, F3 } = C;
const MID = 226, L = 34, LIST = 70, ROW = 13, ROWS = 11, X = MID + 37, WIDE = 188, LINE = 12, BOTTOM = 226;
const RIBBON = [[A1, A2, A3], [W2, W3, W4], [P2, P3, D1], [V2, V3, V4], [S1, S2, F2], [A1, A2, A3], [V2, V3, V4], [W2, W3, W4], [P2, P3, D1], [S1, S2, F2]];
const tabX = i => 36 + i * 41 + (i > 4 ? 9 : 0);

export class Book {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.at = {}; this.chapter = null; this.pull = []; }
  enter(data) {
    this.words = data.words; this.chapters = data.chapters; this.t = 0; this.shut = 0; this.flip = 1; this.way = 1; this.cache = null;
    this.c = Math.max(0, this.chapters.findIndex(c => c.id === this.chapter)); this.pull = this.chapters.map((_, i) => +(i === this.c)); this.#turn(this.c);
  }
  get list() { return this.chapters[this.c].entries; }
  get entry() { return this.list[this.e]; }
  /** Řádky levé stránky: nadpisy skupin a hesla. */
  #turn(c) {
    this.c = c; this.chapter = this.chapters[c].id; this.rows = []; let group = '';
    this.list.forEach((e, i) => { if (e.group && e.group !== group) this.rows.push({ head: e.group }); group = e.group ?? ''; this.rows.push({ e: i, name: e.name }); });
    this.top = 0; this.pick(Math.max(0, this.list.findIndex(e => e.id === this.at[this.chapter])), true);
  }
  pick(i, quiet) {
    this.e = i; this.at[this.chapter] = this.entry.id; this.page = 0; this.ink = 0; const r = this.rows.findIndex(q => q.e === i), first = this.rows[r - 1]?.head ? r - 1 : r;
    this.top = clamp(this.top, r - ROWS + 1, first); this.top = clamp(this.top, 0, Math.max(0, this.rows.length - ROWS)); this.pages = this.#lay(); if (!quiet) this.emit('ui:move');
  }
  /** Rozlije text kolem obrázku na stránky. */
  #lay() {
    const { pic, body } = this.entry, title = wrap(this.entry.name, pic ? WIDE - pic.w - 10 : WIDE, 2), y0 = 48 + title.length * 18, clear = pic ? 44 + pic.h + 6 : 0, pages = [[]]; let y = y0; this.title = title;
    const put = (parts, h = LINE) => { if (y + h > BOTTOM) { pages.push([]); y = 48; } pages.at(-1).push({ y, parts }); y += h; };
    for (const b of body) {
      const words = b.text.split(' '), lead = b.label ? measure(b.label) + 7 : 0; let line = '', first = true;
      const room = () => (pages.length === 1 && y < clear ? WIDE - pic.w - 10 : WIDE) - (first ? lead : b.label ? 8 : 0), out = () => { put([...first && b.label ? [[b.label, 0, true]] : [], [line, first ? lead : b.label ? 8 : 0, false]]); first = false; };
      for (const w of words) { const t = line ? `${line} ${w}` : w; if (line && measure(t) > room()) { out(); line = w; } else line = t; }
      out(); y += b.label ? 2 : 5;
    }
    return pages;
  }
  leave() { if (!this.shut) { this.shut = .001; this.emit('ui:back'); } }
  action(a) {
    if (this.shut) return; if (a === 'back') return this.leave(); const side = { left: -1, right: 1 }[a], d = { up: -1, down: 1 }[a], n = this.chapters.length;
    if (side) return this.open((this.c + side + n) % n, side); if (d) return this.pick((this.e + d + this.list.length) % this.list.length);
    if (a === 'confirm' && this.t > .25 && this.pages.length > 1) { this.page = (this.page + 1) % this.pages.length; this.ink = 0; this.emit('ui:move'); }
  }
  open(c, way = Math.sign(c - this.c)) { if (c === this.c) return; this.way = way; this.flip = this.opts.calm ? 1 : 0; this.#turn(c); this.emit('ui:page'); }
  /** Kolečko posouvá hesla. */
  wheel(d) { if (!this.shut) this.action(d > 0 ? 'down' : 'up'); }
  #spot(x, y) {
    if (y < 34) { const i = this.chapters.findIndex((_, i) => x >= tabX(i) - 3 && x < tabX(i) + 33); return i < 0 ? null : { tab: i }; }
    if (x < MID - 6 && x > 20 && y >= LIST - 3) { const q = this.rows[this.top + Math.floor((y - LIST + 3) / ROW)]; return y < LIST + ROWS * ROW && q && !q.head ? { e: q.e } : null; }
    return x > MID + 20 && this.pages.length > 1 && y > 218 ? { more: true } : null;
  }
  hover(x, y) { this.over = this.#spot(x, y); return Boolean(this.over); }
  press(x, y) { const q = this.#spot(x, y); if (!q || this.shut) return 'none'; if (q.tab !== undefined) this.open(q.tab); else if (q.e !== undefined) q.e !== this.e && this.pick(q.e); else return 'confirm'; return 'none'; }
  update(dt) {
    this.t += dt; this.ink += dt; this.flip = Math.min(1, this.flip + dt * 4.2); this.pull = this.pull.map((v, i) => toward(v, i === this.c ? 1 : this.over?.tab === i ? .5 : 0, 14, dt));
    if (this.shut && (this.shut += dt) > .22) { this.shut = 0; this.emit('ui:bookClose'); }
  }
  /** Desky, hrany listů, papír s vlákny a stín ve hřbetu. Počítá se jednou. */
  #spread() {
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d'), px = (x, y, c) => { g.fillStyle = HEX[c]; g.fillRect(x, y, 1, 1); };
    for (let y = 22; y < 252; y++) for (let x = 6; x < 474; x++) {
      const side = x < MID + 14 ? -1 : 1, mid = MID + 14, far = Math.abs(x - mid), u = far / 226, sag = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 4 - (u < .06 ? (.06 - u) * 90 : 0), top = 34 - sag, low = 240 - sag * .6, by = BAYER[(y & 3) * 4 + (x & 3)];
      const outer = 226 - noise(y / 9, side + 4, 5) * 1.6;
      if (y < top || y > low || far > outer) { if (y > 27 && y < 248 && far < 232) px(x, y, far > 230 || y < 29 || y > 245 ? P1 : hash(x >> 1, y) > .8 ? W2 : far > 228 ? W1 : W2); continue; }      // kožené desky
      if (y > low - 5 || far > outer - 5) { px(x, y, (y > low - 5 ? y + (sag | 0) : far | 0) % 2 ? B3 : W5); continue; }                                      // ostatní listy
      const n = noise(x / 40, y / 30, 21) + (noise(x / 8, y / 3, 22) - .5) * .3, shade = u < .13 ? (.13 - u) / .13 : 0;
      px(x, y, far < 1 ? W1 : shade > by * 1.15 ? shade > .72 ? W5 : B3 : n > .74 && by < (n - .74) * 4 ? B5 : n < .2 && by < (.2 - n) * 3 ? D2 : B4);
    }
    return cv;
  }
  draw(ctx) {
    const k = this.shut ? 1 - ease(this.shut / .22) : this.opts.calm ? 1 : ease(this.t / .28), px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = HEX[c]; ctx.fillRect(Math.round(x), Math.round(y), w, h); }, say = (s, x, y, c, o) => drawText(ctx, s, x, y, HEX[c], { shade: null, ...o });
    this.sheet ??= this.#spread(); ctx.fillStyle = PAL.ink; for (let y = 0; y < H; y++) for (let x = (y & 1); x < W; x += 2) ctx.fillRect(x, y, 1, 1);                 // svět za knihou ztmavne rastrem
    ctx.save(); ctx.translate(0, Math.round((1 - k) * H)); this.chapters.forEach((_, i) => i !== this.c && this.#ribbon(px, i)); ctx.drawImage(this.sheet, 0, 0); this.#ribbon(px, this.c);
    if (this.flip < 1) this.#leaf(px); else { this.#left(px, say); this.#right(px, say); }
    say(this.words.napoveda, W / 2, 256, B3, { align: 'center', shade: PAL.ink }); ctx.restore();
  }
  /** Stužka vykukuje nad listy; vybraná se vytáhne výš a nese znak kapitoly. */
  #ribbon(px, i) {
    const x = tabX(i), [d, m, l] = RIBBON[i % RIBBON.length], y = 14 - this.pull[i] * 7, on = i === this.c, sway = this.opts.calm ? 0 : Math.sin(this.t * 1.6 + i) * .6;
    for (let j = 0; j < 30; j++) { const top = y + j; if (top > 33) break; const s = j < 8 ? sway * (1 - j / 8) : 0; for (let a = 0; a < 30; a++) { if (j < 3 && Math.abs(a - 14.5) < 5 - j * 1.7) continue; px(x + a + s, top, a < 1 || a > 28 ? d : a < 4 ? l : (a + j) % 7 === 0 ? d : m); } }
    const g = GLYPH[this.chapters[i].id] ?? GLYPH.jak; g.forEach((r, j) => { for (let a = 0; a < r.length; a++) if (r[a] === '#') px(x + 10 + a, y + 5 + j, on ? B5 : B4); });
  }
  /** List se obrací přes hřbet. */
  #leaf(px) { const q = this.way > 0 ? 1 - this.flip * 2 : this.flip * 2 - 1, w = Math.abs(q) * 214, s = Math.sign(q) || 1; for (let i = 0; i < w; i++) { const u = i / 214, lift = Math.sin(i / Math.max(1, w) * Math.PI) * (1 - Math.abs(q)) * 14; for (let y = 34; y < 238; y += 1) if (y === 34 || i > w - 3 || i % 3 === 0) px(MID + 14 + s * i, y - lift, y === 34 || i > w - 2 ? W3 : u < .1 ? B3 : B5, 1, 1); } }
  #left(px, say) {
    const { rows, top } = this; say(this.chapters[this.c].name, L, 44, P2, { k: 2 }); for (let i = 0, n = measure(this.chapters[this.c].name, 2) + 14; i < n; i++) px(L - 2 + i, 61 + Math.sin(i * .13) * .9, i > n - 9 && i % 2 ? B2 : R2);
    rows.slice(top, top + ROWS).forEach((q, i) => {
      const y = LIST + i * ROW; if (q.head) { say(q.head, L, y + 1, B1); for (let a = L + measure(q.head) + 6; a < MID - 16; a += 3) px(a, y + 6, B2); return; }
      const on = q.e === this.e, hot = this.over?.e === q.e; if (on) for (let j = 0; j < 12; j++) for (let a = 0, w = measure(q.name) + 16 - hash(j, 7) * 6; a < w; a++) if (BAYER[((y + j) & 3) * 4 + (a & 3)] < (j < 1 || j > 10 ? .35 : .8)) px(L + 1 + a + hash(j, 3) * 3, y - 2 + j, D2);
      if (on) { px(L - 1, y + 2, R2, 3, 3); px(L, y + 1, R2, 1, 5); } say(q.name, L + 8, y, on ? P1 : hot ? R1 : W1); });
    for (const [on, y, d] of [[top > 0, LIST - 6, -1], [top + ROWS < rows.length, LIST + ROWS * ROW + 1, 1]]) if (on) for (let i = 0; i < 4; i++) px(MID - 24 - (3 - i), y + d * i + (this.opts.calm ? 0 : Math.round(Math.sin(this.t * 4))), W2, (3 - i) * 2 + 1);
  }
  #right(px, say) {
    const { pic } = this.entry, page = this.pages[this.page];
    if (!this.page) { this.title.forEach((l, i) => say(l, X, 44 + i * 18, P2, { k: 2 })); if (pic) { const x0 = X + WIDE - pic.w, y0 = 44, r = pic.w * .5; for (let i = -r | 0; i <= r; i++) for (let j = 0; j < 3; j++) if (BAYER[((y0 + pic.h + j) & 3) * 4 + ((x0 + i) & 3)] > (Math.abs(i) / r) ** 2) px(x0 + pic.w / 2 + i, y0 + pic.h - 2 + j, D2); pic.paint((x, y, c) => px(x0 + x, y0 + y, c)); } }
    page.forEach((l, i) => { if (!this.opts.calm && this.ink < i * .018) return; for (const [s, dx, label] of l.parts) say(s, X + dx, l.y, label ? W2 : P2); });
    if (this.pages.length > 1) say(`${this.words.dal}  ${this.page + 1}/${this.pages.length}`, X + WIDE, 228, this.over?.more ? R2 : B1, { align: 'right' });
  }
}
/** Znaky kapitol, 9 × 9. */
const GLYPH = {
  jak: ['..#####..', '.##...##.', '......##.', '....###..', '....##...', '.........', '....##...', '....##...'],
  cisla: ['.......#.', '.......#.', '....#..#.', '....#..#.', '.#..#..#.', '.#..#..#.', '.#..#..#.', '#########'],
  zbrane: ['.......##', '......##.', '.....##..', '....##...', '#..##....', '.###.....', '.##......', '#..#.....'],
  suroviny: ['...###...', '..#...##.', '.#..#...#', '#..#....#', '#.......#', '.#....##.', '..####...'],
  nepratele: ['.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '.#.#.#.#.'],
  kouzla: ['....#....', '....#....', '...###...', '#########', '..#####..', '..##.##..', '.##...##.'],
  lov: ['##.....##', '#.##.##.#', '..#...#..', '...###...', '..#.#.#..', '...###...', '....#....'],
  mista: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.##...##.', '.##.#.##.', '.##.#.##.'],
  lide: ['...###...', '..#####..', '..#####..', '...###...', '.#######.', '#########', '#########'],
  cech: ['##.......', '.##......', '..##.....', '...##....', '....##...', '.....###.', '.....####', '......###'],
};
