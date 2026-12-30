// Klikův krámek: propadlé zástavy visí na háčcích, u každé je zvonek a cena na papírku. Co hrdina vybere, to Klika položí na sukno.
import data from '../../design/klika.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { TONE, drawBig, itemPix, materialPix } from '../items/art.js';
import { rarityOf } from '../items/bag.js';
import { rarityColor, ringAround } from '../items/bench.js';
import { kindName, statLines, traitOf } from '../items/plan.js';
import { inForm } from '../../art/look.js';
import { BEAM, COUNTER, HANG, HOOKS, SPOT, buildShop, drawBell, drawBox, drawKlika, drawLens, drawPledge, drawPurse, smallPix } from './klikaart.js';
import { Place, inflect, purse } from './place.js';
import { buy, detail, recallBox, stockOf, takeBox } from './pledges.js';

const R = data.rec, PINS = [.5, 1, 1.5], LID = 1.9, DONE = 4.6;
let shop = null;

export class Pawnshop extends Place {
  constructor(ctx) {
    super(ctx); shop ??= buildShop();
    const first = !this.flags.klika; this.flags.klika = true; this.stock = stockOf(this.run); this.pick = Math.max(0, this.stock.findIndex(Boolean)); this.reach = 0; this.grow = 0; this.rung = HOOKS.map(() => 0); this.opening = null; this.note = null; this.save();
    this.later(.5, () => this.say('klika', first ? R.poprve : this.one(R.zpatky), 3.4));
  }
  /** Hlavní smyčka podle toho pustí na věci myš. */
  get panel() { return true; }
  get thing() { return this.stock[this.pick]; }
  detail(i = this.pick) { return this.stock[i] && detail(this.stock[i], this.today.day); }
  heads() { return { klika: [240, 66], hrdina: [240, 250] }; }

  press(name, down) {
    if (!down || this.opening) return;
    if (name === 'left' || name === 'right') this.choose((this.pick + (name === 'left' ? -1 : 1) + HOOKS.length) % HOOKS.length);
    if (name === 'interact' || name === 'jump') this.buy();
  }
  choose(i) {
    if (i === this.pick && this.told) return; this.pick = i; this.told = true; this.grow = 0; this.reach = 0; this.note = null; this.rung[i] = .35; this.sound('ui.move');
    this.say('klika', this.detail()?.pribeh ?? R.prazdno, 7);
  }
  point(x, y, click) {
    if (this.opening) return false; const i = HOOKS.findIndex(h => Math.abs(h - x) < 27 && y > BEAM && y < HANG + 36), table = y > COUNTER + 6 && y < 250 && Math.abs(x - 240) < 190 && this.thing;
    if (click && !this.over) { if (i >= 0) this.choose(i); else if (table) this.buy(); } return i >= 0 || Boolean(table);
  }
  back() { if (!this.opening) { this.sound('ui.back'); this.leave(); } return true; }

  buy() {
    const { pick, thing } = this; if (!thing) { this.sound('ui.deny'); return this.say('klika', R.prazdno, 2.4); }
    const got = buy(this.run, pick, n => this.pay(n));
    if (got.chybi) { this.sound('ui.deny'); return this.say('klika', R.nema.replace('{c}', inflect(got.chybi)), 3.4); }
    this.rung[pick] = 1; this.sound('world.chime'); this.told = false;
    if (got.obsah) {                                       // vyplatí se hned, ukáže se, až cvakne třetí kolík
      let coins = 0; takeBox(this.run, got.obsah, n => { coins = n; this.today.coins += n; }); this.opening = { obsah: got.obsah, coins, t: 0, pins: 0 }; this.say('klika', R.otvira, 1.7);
    } else {
      if (got.oblek) this.ctx.story.applyMods?.();
      this.note = got.kus ? got.oblek ? got.kus.typ in { zbroj: 1, helma: 1 } ? 'Máš to na sobě.' : 'Máš to v ruce.' : 'Je to tvoje. Najdeš to v batohu.' : got.mesec ? 'Schováno. Zloděj najde jen půlku.' : 'Máš to v batohu. Hodí se do kování.';
      this.say('klika', got.mesec ? R.mesec : got.oblek && got.kus.typ in { zbroj: 1, helma: 1 } ? R.oblek : this.one(R.koupil), 3);
    }
    this.save();
  }

  tick(dt) {
    this.grow = Math.min(1, this.grow + dt * 5); this.reach += ((this.thing && !this.opening ? 1 : 0) - this.reach) * Math.min(1, dt * 7); this.rung = this.rung.map(r => Math.max(0, r - dt * .9));
    const o = this.opening; if (!o) return; const was = o.t; o.t += dt;
    for (const p of PINS) if (was < p && o.t >= p) { o.pins++; this.sound('dice.knock', { pitch: 1.3 + o.pins * .2 }); }
    if (was < LID && o.t >= LID) { o.shown = true; this.sound(o.obsah.mince || o.obsah.surovina ? 'world.item.float' : 'ui.deny'); if (o.coins) { this.money = { amount: o.coins, t: 0 }; this.sound('world.coin.gain'); } this.say('klika', o.obsah.text, 5); }
    if (o.t >= DONE) this.opening = null;
  }

  // --- kresba ---
  icon({ druh, id }, d) { return d.kus ? itemPix(d.kus) : d.surovina ? materialPix(id) : smallPix(druh); }
  paint(easel) {
    const { t, opening: o } = this; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.depth.fill(1); easel.fb.d.fill(C.P1);
    shop.blit(easel.fb, 0, 0, false, 1, easel.depth);
    const v = drawKlika({ t, talk: this.said?.who === 'klika' && this.said.t < this.said.text.length / 18, blink: t % 4.1 < .12, side: this.pick < 3 ? -1 : 1, reach: this.reach, work: Boolean(o && !o.shown) });
    easel.figure(v, 240, COUNTER + 2); for (let y = COUNTER; y < COUNTER + 4; y++) for (let x = 150; x < 330; x++) { const c = shop.d[y * shop.w + x]; if (c && easel.depth[y * shop.w + x] === 4) easel.put(x, y, c, 1); }
    this.tags = HOOKS.map((x, i) => {
      drawBell(easel, x, t, this.rung[i]); const s = this.stock[i]; if (!s) return null;
      const on = i === this.pick, sway = Math.sin(t * 1.3 + i * 1.7) * 1.4 + Math.sin(t * 9) * this.rung[i] * 4, d = this.detail(i), tag = drawPledge(easel, this.icon(s, d), x, HANG, sway, i, d.cena > this.today.coins);
      if (on) ringAround((X, Y, c) => easel.put(X, Y, c, 3), Math.round(x + sway), HANG, 19, 17, C.B5, this.grow, i); return [...tag, d.cena];
    });
    if (o) drawBox(easel, clamp((o.t - LID) / .3), o.pins, o.t, o.obsah.mince ? [C.F3, C.F4, C.W5] : o.obsah.surovina ? TONE[o.obsah.surovina].slice(1) : null);
    else if (this.thing) {
      const { druh, id } = this.thing, d = this.detail();
      if (d.kus) drawBig((x, y, c) => easel.put(60 + x, SPOT[1] - 56 + y, c, 3), { typ: d.kus.typ, dily: Object.fromEntries(Object.entries(d.kus.dily).filter(([, id]) => id)) }, { t }); else if (druh === 'schranka') drawBox(easel, 0, 0, t, null); else if (druh === 'mesec') drawPurse(easel, t); else drawLens(easel, materialPix(id), d.n, t);
    }
    const flick = Math.sin(t * 7) * 2 + Math.sin(t * 13), night = this.today.minutes > 1080, mood = night ? 'soumrak' : 'odpoledne';
    easel.light({ from: mood, mood, lights: [{ x: 240, y: 96, r: 96 + flick }, { x: 240, y: 200, r: 170 + flick, plain: true }, { x: HOOKS[this.pick], y: HANG, r: 44, plain: true }], shade: [[0, 0, 26, COUNTER], [455, 0, 26, COUNTER]] });
  }
  overlay(ctx) {
    const text = (s, y, c) => drawText(ctx, s, 240, y, c, { align: 'center' }), { opening: o } = this, d = !o && this.detail();
    this.tags?.forEach(tag => { if (!tag) return; const [x, y, cena] = tag, s = String(cena), dear = cena > this.today.coins; drawText(ctx, s, x - (measure(s) >> 1), y + 3, dear ? PAL.wood[0] : PAL.ink, { shade: null }); });
    if (o?.shown) { const { mince, surovina } = o.obsah; if (surovina) { const m = detail({ druh: 'surovina', id: surovina }, 0); text(m.nazev, 240, PAL.text[3]); } else text(mince ? inflect(mince) : 'Prázdná.', 240, PAL.text[3]); return; }
    if (!d) { if (this.note && !o) text(this.note, SPOT[1], PAL.text[3]); return; }
    const r = d.kus && rarityOf(d.kus), known = this.thing.druh === 'schranka' ? recallBox(this.run) : null;
    text(d.kus ? `${d.nazev}, ${kindName(r, d.kus).toLowerCase()}` : d.nazev, 231, r ? rarityColor(r) : PAL.text[3]);
    const trait = d.kus && traitOf(d.kus); text(known ? inForm(data.schranka.vzpominka.replace('{c}', known.text)) : trait ? inForm(trait.text) : d.kus ? statLines(d.kus.staty).map(s => s.text).join('   ') : inForm(d.popis), 241, known ? PAL.magic[1] : PAL.hemp[3]);
  }
  draw(ctx) {
    this.overlay(ctx); this.speech(ctx);
    const hidden = this.opening && !this.opening.shown ? this.opening.coins : 0; purse(ctx, this.today.coins - hidden, this.money, this.t);
    if (this.ctx.ui.screen === 'hud' && !this.over && !this.opening) this.hints(ctx, [['A D', 'vybrat'], ...this.thing ? [['E', `koupit za ${inflect(this.detail().cena)}`]] : [], ['Esc', 'odejít']], 259, 466);
  }
}
