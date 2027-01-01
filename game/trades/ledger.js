// Kniha účetní: jeden den na dvou listech. Vlevo co vybrala, vpravo komu zaplatila, dole co zbylo.
import { PAGE, buildLedger, drawBeads, drawFlame } from '../../art/trades-ledger.js';
import { drawText } from '../../ui/src/font.js';
import { PAL } from '../../ui/src/palette.js';
import { bookkeeperOf } from './books.js';
import { SITES } from './land.js';
import { DATA, Room } from './room.js';

const W = DATA.ucetni.slova, INK = PAL.ink, PALE = PAL.wood[1];
let desk = null;

/** Řádky jednoho dne: [co, kolik]. */
export function linesOf(page) {
  const hands = page.kasy.reduce((n, [, , pay]) => n + pay, 0);
  return { vlevo: [...page.kasy.map(([id, take]) => [SITES[id].nazev, take]), ...(page.dal ? [[W.dal, page.dal]] : [])],
    vpravo: [[W.lide, hands], [W.cech, page.cech], [W.ona, page.ona], [W.banka, page.banka], [W.vzal, page.vzal]].filter(([, n]) => n) };
}
export class Ledger extends Room {
  constructor(ctx) { super(ctx); this.where = 'opisovna'; desk ??= buildLedger(); this.pages = bookkeeperOf(this.run).kniha; this.i = this.pages.length - 1; this.later(.5, () => this.say('souckova', this.page.chybi ? W.zle[0] : this.any(W.dobre), 2.6)); }
  get panel() { return true; }
  get page() { return this.pages[this.i]; }
  heads() { return { souckova: [200, 50], hrdina: [240, 250], mysl: [240, 250] }; }
  turn(by) { const to = this.i + by; if (!this.pages[to]) return this.sound('ui.deny'); this.i = to; this.said = null; this.sound('ui.page'); }
  press(name, down) { if (down && (name === 'left' || name === 'right')) this.turn(name === 'left' ? -1 : 1); }
  point(x, y, click) { const on = y > 54 && y < 236 && (x < 240 ? this.i > 0 : this.i < this.pages.length - 1); if (click && on && this.free) this.turn(x < 240 ? -1 : 1); return on; }
  back() { this.sound('ui.back'); this.leave(); return true; }
  tick() {}
  paint(easel) { easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(desk.d); easel.depth.fill(1); drawBeads(easel, this.page.truhla); drawFlame(easel, this.t); easel.light({ from: 'odpoledne', mood: 'odpoledne', lights: [{ x: 24, y: 20, r: 62, plain: true }] }); }
  overlay(ctx) {
    const { page } = this, { vlevo, vpravo } = linesOf(page), put = (s, x, y, o = {}) => drawText(ctx, s, x, y, o.color ?? INK, { shade: null, align: o.align ?? 'left' });
    const list = ([a, b], title, rows, empty) => { put(title, a, PAGE.top - 18); if (!rows.length) put(empty, a, PAGE.top, { color: PALE }); rows.forEach(([s, n], i) => { const y = PAGE.top + i * PAGE.step; put(s, a, y); put(String(n), b, y, { align: 'right' }); }); };
    list(PAGE.left, W.kasy, vlevo, W.nic); list(PAGE.right, W.vyplaceno, vpravo, W.nikdo);
    put(`${W.den} ${page.den}`, PAGE.left[1], PAGE.top - 18, { align: 'right', color: PALE }); let y = 216;
    put(W.truhla, PAGE.right[0], y); put(String(page.truhla), PAGE.right[1], y, { align: 'right' });
    if (page.chybi) { y -= PAGE.step; put(`${W.cech}, ${W.chybi_radek}`, PAGE.right[0], y); put(String(page.chybi), PAGE.right[1], y, { align: 'right' }); }
  }
  draw(ctx) { super.draw(ctx); if (this.free) this.hints(ctx, [...(this.pages.length > 1 ? [['A D', 'jiný den']] : []), ['Esc', 'zavřít']], 256, 466); }
}
