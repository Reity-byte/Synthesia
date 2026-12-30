// Batoh: rozbalená kůže na zemi u ohně a na ní všechno, co hrdina nese. Vlastní kusy nahoře, suroviny pod nimi.
import data from '../../design/predmety.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { inForm } from '../../art/look.js';
import { Pix, bayer, rng } from '../../art/pix.js';
import { drawText } from '../../ui/src/font.js';
import { effectsIn } from './ores.js';
import { Lettering } from '../../ui/src/lettering.js';
import { PAL } from '../../ui/src/palette.js';
import { VH, VW } from '../easel.js';
import { inflect } from '../work/place.js';
import { BW, drawBig, itemPix, materialPix } from './art.js';
import { TYPES, equip, equipped, itemsOf, materials, priceOf, rarityOf, removeItem, unequip } from './bag.js';
import { auraColors, auraPower, blitTo, lines, plot, rarityColor, ringAround } from './bench.js';
import { kindName, needs, planOf, statLines, traitOf, worthCoins } from './plan.js';

const { P1, P2, W1, W2, W3, W4, W5, B4, B5 } = C, LEFT = (480 - BW) / 2, ITEMS_Y = 172, MAT_Y = 206, PER = 15;
let hide = null;
function buildHide() {
  const p = new Pix(VW, VH), r = rng(12); p.d.fill(P1); for (let i = 0; i < 380; i++) p.rect(r() * VW, r() * VH, 2 + r() * 9, 1, i % 3 ? P2 : W1);
  const edge = (x, y) => { const u = Math.abs(x - 240) / 232, v = Math.abs(y - 132) / 116, n = Math.sin(x * .031) * .03 + Math.sin(y * .05 + 1) * .035 + Math.sin(x * .09 + y * .07) * .012; return Math.max(u ** 5 + v ** 5, u * v * 1.12) + n; };
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const e = edge(x, y); if (e > 1) { if (e < 1.06) p.px(x, y, P1); continue; } const g = Math.sin(x * .02 + y * .011) + Math.sin(x * .043 - y * .03 + 2) * .7, q = (r() * 40 | 0) === 0; p.px(x, y, e > .965 ? W1 : e > .93 ? W3 : q ? W1 : g > 1.1 ? W3 : W2); }
  for (let x = 40; x < 442; x += 9) { p.rect(x, ITEMS_Y + 17 + Math.round(Math.sin(x * .02) * 1.5), 5, 1, W4); p.px(x + 5, ITEMS_Y + 18, P2); }      // prošitá kapsa mezi kusy a surovinami
  return p;
}

export class Satchel {
  /** ctx jako u ostatních míst; sell = Hromek vykupuje: function(item, coins) */
  constructor({ run, sound, save, onChange = () => {}, onClose, sell = null }) { Object.assign(this, { run, sound, save, onChange, onClose, sell, t: 0, row: 0, col: 0, top: 0, grow: 0, note: null }); this.#fit(); }
  /** Řady: [vlastní kusy, suroviny, suroviny]. Prázdné se přeskočí. */
  get rows() { const m = this.sell ? [] : materials(this.run), rows = [itemsOf(this.run)]; for (let i = 0; i < m.length; i += PER) rows.push(m.slice(i, i + PER)); return rows; }
  get chosen() { return this.rows[this.row]?.[this.col] ?? null; }
  #fit() { const { rows } = this; if (!rows[this.row]?.length) this.row = Math.max(0, rows.findIndex(r => r.length)); this.col = Math.max(0, Math.min(this.col, (rows[this.row]?.length ?? 1) - 1)); this.top = Math.max(0, Math.min(this.row ? Math.max(this.row - 2, Math.min(this.top, this.row - 1)) : this.top, rows.length - 3)); this.grow = 0; const it = this.row === 0 ? this.chosen : null; this.title = Lettering.text(it?.jmeno ?? '', 240, 14, 2, 'center'); }
  #x(row, i) { const n = this.rows[row].length, step = row ? 28 : 34; return n * step > 440 ? 240 + (i - (row === this.row ? this.col : 0)) * step : 240 + (i - (n - 1) / 2) * step; }
  /** Suroviny jsou vidět po dvou řadách, další se přisunou za výběrem. */
  #y(row) { return row ? MAT_Y + (row - 1 - this.top) * 24 : ITEMS_Y; }
  #seen(row) { return !row || row > this.top && row <= this.top + 2; }

  action(name) {
    const { rows } = this, n = rows[this.row]?.length ?? 0;
    if (name === 'left' || name === 'right') { if (!n) return; this.col = (this.col + (name === 'left' ? -1 : 1) + n) % n; this.sound('ui.move'); this.#fit(); }
    else if (name === 'jump' || name === 'down') { const d = name === 'down' ? 1 : -1; let r = this.row; do r = (r + d + rows.length) % rows.length; while (!rows[r].length && r !== this.row); const x = n ? this.#x(this.row, this.col) : 240; if (r !== this.row) { this.row = r; this.col = 0; this.col = rows[r].reduce((best, _, i) => Math.abs(this.#x(r, i) - x) < Math.abs(this.#x(r, best) - x) ? i : best, 0); this.sound('ui.move'); this.#fit(); } }
    else if (name === 'interact') this.use();
  }
  use() {
    const it = this.row === 0 ? this.chosen : null; if (!it) return;
    if (this.sell) { const coins = worthCoins(it); removeItem(this.run, it.id); this.sell(it, coins); }
    else { const slot = TYPES[it.typ].misto; if (equipped(this.run, slot)?.id === it.id) { unequip(this.run, slot); this.sound('ui.back'); } else { equip(this.run, it.id); this.sound('world.pickup'); } }
    this.onChange(); this.save(); this.#fit();
  }
  back() { this.onClose(); }
  point(x, y, click) {
    const { rows } = this; for (let r = 0; r < rows.length; r++) if (this.#seen(r) && Math.abs(y - this.#y(r)) < (r ? 12 : 16)) for (let i = 0; i < rows[r].length; i++) if (Math.abs(x - this.#x(r, i)) < 14) { if (click) { if (r === this.row && i === this.col) this.use(); else { this.row = r; this.col = i; this.sound('ui.move'); this.#fit(); } } return true; }
    return false;
  }
  update(dt) { this.t += dt; this.grow = Math.min(1, this.grow + dt * 5); }

  paint(easel) {
    hide ??= buildHide(); const { fin } = easel, put = plot(easel), flick = Math.sin(this.t * 6) * .015 + Math.sin(this.t * 13) * .01;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { let c = hide.d[y * VW + x]; const q = Math.hypot((x - 240) / 290, (y - 120) / 170) + flick + (bayer[(y & 3) * 4 + (x & 3)] / 16 - .5) * .22; if (q > .82) c = c === W4 ? W3 : c === W3 ? W2 : c === W2 ? W1 : P2; if (q > 1.05) c = c === W2 ? W1 : c === W3 ? W2 : P1; fin[y * VW + x] = c; }
    const it = this.row === 0 ? this.chosen : null;
    if (it) drawBig((x, y, c) => put(LEFT + x, 34 + y, c), it, { t: this.t, aura: auraColors(it), power: auraPower(rarityOf(it)) });
    this.rows.forEach((list, r) => list.forEach((q, i) => {
      const x = Math.round(this.#x(r, i)), y = this.#y(r); if (x < 20 || x > 460 || !this.#seen(r)) return; const on = r === this.row && i === this.col, pix = r ? materialPix(q.id) : itemPix(q);
      blitTo(put, pix, x - (pix.w >> 1), y - (pix.h >> 1) - (on ? 1 : 0));
      if (!r && equipped(this.run, TYPES[q.typ].misto)?.id === q.id) for (let k = -9; k <= 9; k++) { put(x + k, y + 14 + Math.round(Math.sin(k * .6)), k % 3 ? W5 : B4); }      // co má na sobě, je převázané provázkem
      if (on) ringAround(put, x, y, r ? 13 : 17, r ? 12 : 16, B5, this.grow, i);
    }));
  }
  draw(ctx) {
    const text = (s, x, y, c, o) => drawText(ctx, s, x, y, c, o), q = this.chosen, { rows } = this;
    for (const [on, y, d] of [[this.top > 0, MAT_Y - 5, -1], [this.top + 3 < rows.length, MAT_Y + 27, 1]]) if (on) for (let i = 0; i < 4; i++) { ctx.fillStyle = PAL.hemp[3]; ctx.fillRect(462 - (3 - i), y + d * i + Math.round(Math.sin(this.t * 4)) * d, (3 - i) * 2 + 1, 1); }      // šipka: v batohu je toho víc
    rows.forEach((list, r) => { if (r && this.#seen(r)) list.forEach((m, i) => { const x = this.#x(r, i); if (m.n > 1) text(String(m.n), x + 11, this.#y(r) + 4, PAL.text[3], { align: 'right' }); }); });
    if (!q) { text(this.sell ? 'Nic vlastního na prodej nemáš.' : 'Prázdný. Zatím.', 240, 100, PAL.text[3], { align: 'center', k: 2 }); text('Esc zpět', 240, 256, PAL.text[2], { align: 'center' }); return; }
    if (this.row === 0) {
      const r = rarityOf(q), trait = traitOf(q), worn = equipped(this.run, TYPES[q.typ].misto)?.id === q.id; this.title.draw(ctx, {}); text(kindName(r, q), 240, 34, rarityColor(r), { align: 'center' });
      const words = [statLines(q.staty).map(s => s.text).join('   '), ...trait ? [inForm(trait.text)] : [], ...effectsIn(q).map(e => inForm(e.text))].flatMap(l => lines(l, 420)); words.forEach((l, i) => text(l, 240, (words.length > 3 ? 151 : 146) - (words.length - 1 - i) * (words.length > 3 ? 10 : 11), i ? PAL.hemp[3] : PAL.text[3], { align: 'center' }));
      text(this.sell ? `← → vybrat   E prodat za ${inflect(worthCoins(q))}   Esc zpět` : `šipky vybrat   E ${worn ? 'odložit' : 'vzít si'}   Esc zavřít`, 240, 256, PAL.text[2], { align: 'center' });
    } else {
      const kinds = Object.values(TYPES).flatMap(t => Object.values(t.dily)).filter(d => d.druh.includes(q.druh)).map(d => d.nazev.toLowerCase()), uses = [...new Set(kinds)], want = this.run.keep.navrh ? needs(planOf(this.run))[q.id] : 0;
      text(q.nazev, 240, 46, PAL.text[3], { align: 'center', k: 2 }); text(inForm(q.popis), 240, 70, PAL.text[2], { align: 'center' });
      text(q.stack.map((n, i) => n ? `${n} ks, ${data.jakost.nazvy[i]} po ${inflect(priceOf(q.id, i + 1))}` : '').filter(Boolean).join('   '), 240, 90, PAL.hemp[3], { align: 'center' });
      text(uses.length ? `Do kování: ${uses.join(', ')}.` : 'Jen na prodej.', 240, 106, PAL.text[2], { align: 'center' }); const stats = statLines(q.staty ?? {}); if (stats.length) text(stats.map(s => s.text).join('   '), 240, 118, PAL.stone[7], { align: 'center' });
      if (q.efekt) { const same = q.efekt.zbran === q.efekt.zbroj; text(same ? inForm(q.efekt.zbran) : `Zbraň: ${inForm(q.efekt.zbran)}`, 240, 130, PAL.hemp[3], { align: 'center' }); if (!same) text(`Zbroj: ${inForm(q.efekt.zbroj)}`, 240, 141, PAL.hemp[3], { align: 'center' }); }
      if (want) text(q.n >= want ? 'Na tvůj návrh je toho dost.' : `Tvůj návrh chce ${want}. Ještě ${want - q.n}.`, 240, q.efekt ? 153 : 136, PAL.lamp.fire[2], { align: 'center' });
      text('šipky vybrat   Esc zavřít', 240, 256, PAL.text[2], { align: 'center' });
    }
  }
}
