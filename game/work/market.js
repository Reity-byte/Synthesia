// Stánek na trhu: ráno koupit, odpoledne prodat. Ceny jsou křídou na břidlici a hýbou jimi zprávy, i ty lživé.
import { C } from '../../art/palette.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { LAYER } from '../../art/light.js';
import { VW } from '../easel.js';
import { BINS, COUNTER, buildStall, buildStreetFar, drawGoods, drawPytlik } from './marketart.js';
import { Place, TEXTS } from './place.js';
import { Ledger, buyAt, partOf } from './trade.js';

const RULES = TEXTS.trh, IDS = Object.keys(RULES.zbozi), { slova } = RULES, { A4, A3, D2, D1, F2, F3, P2, P3, B4 } = C;
const SKY = { dopoledne: [A3, A4], poledne: [A3, A4], odpoledne: [A4, D2], soumrak: [D1, D2], noc: [P2, P3] };
let stall = null, far = null;

export class Market extends Place {
  constructor(ctx) {
    super(ctx); stall ??= buildStall(); far ??= buildStreetFar();
    this.pick = 0; this.gesture = 0; this.hop = 0; this.fly = [];
    const robbed = this.flags.pytlik_okraden === this.today.day - 1, stock = robbed ? 2 : RULES.zasoba;
    if (this.today.trh?.den !== this.today.day) this.today.trh = { den: this.today.day, zasoba: Object.fromEntries(IDS.map(id => [id, stock])) };
    this.today.zbozi ??= {}; this.ledger = new Ledger(this.run); this.part = this.now; this.ledger.see(this.part); this.save();
    this.later(.5, () => { if (!this.flags.pytlik) { this.flags.pytlik = true; this.talk('pytlik.poprve'); } else if (robbed && !this.today.trh.zprava) this.talk('pytlik.okraden'); else if (!this.today.trh.zprava) this.gossip(); });
  }
  get now() { return partOf(this.today.minutes, RULES.casti); }
  get id() { return IDS[this.pick]; }
  get load() { return IDS.reduce((n, id) => n + (this.today.zbozi[id] ?? 0), 0); }
  get room() { return RULES.kapacita + ((this.today.stats?.sila ?? 1) - 1); }
  price(id, part = this.part) { return this.ledger.price(id, part, RULES); }
  vars() { return { ...super.vars(), cast: this.part }; }
  heads() { return { pytlik: [240, 62], hrdina: [240, 236] }; }
  gossip() { this.today.trh.zprava = true; this.say('pytlik', this.ledger.news(RULES).text, 4.5); }

  press(name, down) {
    if (!down) return;
    if (name === 'left' || name === 'right') { const n = clamp(this.pick + (name === 'left' ? -1 : 1), 0, 3); if (n !== this.pick) { this.pick = n; this.sound('ui.move'); } }
    if (name === 'jump' || name === 'light') this.buy();
    if (name === 'down' || name === 'guard') this.sell();
    if (name === 'interact') this.talk('pytlik.rec');
  }
  buy() {
    const { id, today } = this, price = buyAt(this.price(id));
    if (!today.trh.zasoba[id]) return this.no(slova.dosel); if (this.load >= this.room) return this.no(slova.plno); if (today.coins < price) return this.no(slova.nema);
    this.pay(-price); today.trh.zasoba[id]--; today.zbozi[id] = (today.zbozi[id] ?? 0) + 1; this.move(1); if (this.R() > .6) this.say('pytlik', this.one(slova.koupil), 1.5); this.save();
  }
  sell() {
    const { id, today } = this; if (!today.zbozi[id]) return this.no(slova.nic);
    today.zbozi[id]--; today.trh.zasoba[id]++; this.pay(this.price(id)); this.move(-1); if (this.R() > .6) this.say('pytlik', this.one(slova.prodal), 1.5); this.save();
  }
  no(text) { this.sound('ui.deny'); this.say('pytlik', text, 1.6); }
  move(way) { this.gesture = 1; this.hop = 1; this.sound('world.pickup'); this.fly.push({ id: this.id, way, t: 0 }); }
  go(id) {
    if (id === '@odejit') return this.leave();
    if (id === '@pytlik_smir') this.pay(-10);
    if (id === '@zprava' || !this.today.trh.zprava) this.gossip();
    if (id === '@cekat' && this.part < 2) { this.today.minutes = RULES.casti[this.part + 1]; this.sound('ui.page'); }
  }
  tick(dt) {
    this.gesture = Math.max(0, this.gesture - dt * 1.8); this.hop = Math.max(0, this.hop - dt * 5);
    for (const f of this.fly) f.t += dt * 3.2; this.fly = this.fly.filter(f => f.t < 1);
    if (this.now !== this.part) { this.part = this.now; this.ledger.see(this.part); this.wrote = 0; this.sound('ui.text'); this.save(); }
    if (this.wrote !== undefined && (this.wrote += dt * 1.6) > 1) this.wrote = undefined;
  }

  paint(easel) {
    const { fb, depth } = easel, { t, mood } = this, side = this.pick < 2 ? -1 : 1, [hi, lo] = SKY[mood];
    easel.cam = 0; easel.drop = 0; easel.ground = 270;
    for (let y = 0; y < 190; y++) { const c = y + Math.sin(y) * 2 < 90 ? hi : lo; for (let x = 0; x < VW; x++) { fb.d[y * VW + x] = (y > 70 && y < 110 && Math.sin(x * .05 + y * .4) > (y - 70) / 20 - 1) ? hi : c; depth[y * VW + x] = 3; } }
    far.blit(fb, -40, 0, false, LAYER.MID, depth);
    for (const [x, s] of [[34, 1], [70, -1], [404, 1], [436, -1]]) { const X = x + ((t * 9 * s + x * 7) % 90 + 90) % 90 - 45, b = Math.sin(t * 6 + x) > 0 ? 1 : 0; if (X > 20 && X < 96 || X > 384 && X < 458) { for (let j = 0; j < 40; j++) easel.box(X - 6 - j * .08, 164 + b + j, 12 + j * .16, 1, x % 4 ? C.V2 : C.P4, LAYER.MID); easel.disc(X, 158 + b, 6, C.P3, LAYER.MID); } }
    stall.blit(fb, 0, 0, false, 1, depth);
    const v = drawPytlik({ t, talk: this.said?.who === 'pytlik' || this.ctx.ui.screen === 'talk', blink: t % 3.6 < .12, gesture: clamp(this.gesture * 1.6), side, sad: this.fly.some(f => f.way < 0) });
    easel.figure(v, 240, COUNTER - 1); for (let y = COUNTER; y < COUNTER + 3; y++) for (let x = 160; x < 320; x++) { fb.d[y * VW + x] = stall.d[y * VW + x]; }
    for (const id of IDS) drawGoods(easel, id, BINS[id], this.today.trh.zasoba[id]);
    // co nese hrdina: řádek na pultu, dole u něj
    let k = 0; for (const id of IDS) for (let i = 0; i < (this.today.zbozi[id] ?? 0); i++) this.token(easel, id, 138 + (k % 14) * 15, 240 - (k++ / 14 | 0) * 12);
    for (const f of this.fly) { const e = f.way > 0 ? f.t : 1 - f.t, x0 = BINS[f.id]; this.token(easel, f.id, x0 + (230 - x0) * e, COUNTER - 30 + 64 * e - Math.sin(e * Math.PI) * 34); }
    const night = mood === 'noc' || mood === 'soumrak', lights = night ? [{ x: 120, y: 120, r: 110 }, { x: 360, y: 120, r: 110 }] : [{ x: BINS[this.id], y: COUNTER - 20, r: 60, plain: true }];
    if (night) for (const x of [112, 368]) { easel.box(x - 4, 116, 9, 11, C.P1); easel.box(x - 3, 117, 7, 9, F3); easel.box(x - 1, 119, 3, 5, C.F4); easel.seg(x, 40, x, 115, C.B1); }
    easel.light({ from: mood, mood, lights, shade: [] });
  }
  token(easel, id, x, y) {
    if (id === 'sul') { easel.disc(x | 0, y | 0, 5, C.P1, 3); easel.disc(x | 0, y | 0, 4, C.B3, 3); easel.box(x - 2, y - 6, 4, 2, B4, 3); }
    if (id === 'platno') { easel.box(x - 6, y - 4, 13, 9, C.P1, 3); easel.box(x - 5, y - 3, 11, 7, C.V4, 3); easel.box(x - 5, y - 3, 11, 2, C.V5, 3); }
    if (id === 'zelezo') { easel.box(x - 6, y - 2, 13, 6, C.P1, 3); easel.box(x - 5, y - 1, 11, 4, C.B1, 3); easel.box(x - 5, y - 1, 11, 1, C.B3, 3); }
    if (id === 'koreni') { easel.disc(x | 0, y | 0, 5, C.P1, 3); easel.disc(x | 0, y | 0, 4, C.F1, 3); easel.disc(x - 1 | 0, y - 1 | 0, 2, F2, 3); }
  }
  overlay(ctx) {
    const seen = this.ledger.recall(this.part);
    IDS.forEach((id, i) => {
      const x = BINS[id], on = i === this.pick, now = this.price(id), chalk = on ? PAL.text[3] : PAL.text[2];
      drawText(ctx, RULES.zbozi[id].nazev, x, 69, chalk, { align: 'center', shade: null });
      let ox = x - 22; for (let p = 0; p < this.part; p++) { const s = String(this.price(id, p)), w = measure(s); drawText(ctx, s, ox, 82, PAL.text[0], { shade: null }); ctx.fillStyle = PAL.text[1]; for (let k = -1; k <= w; k++) ctx.fillRect(ox + k, 86 - Math.round(k * .2), 1, 1); ox += w + 5; }   // staré ceny škrtnuté
      drawText(ctx, String(now), x + 23 - measure(String(now)) * 2, 88, chalk, { k: 2, shade: null, alpha: this.wrote ?? 1 });
      if (on) { ctx.fillStyle = PAL.cloth[4]; const w = measure(RULES.zbozi[id].nazev); for (let k = 0; k < w; k++) ctx.fillRect(x - w / 2 + k | 0, 79 + Math.round(Math.sin(k * .4 + this.t * 3) * .7), 1, 1); }
      if (seen !== null && this.ctx.ui.screen === 'hud') { drawText(ctx, String(this.price(id, seen)), x - 22, 95, PAL.magic[1], { shade: null }); }
    });
    if (seen !== null && this.ctx.ui.screen === 'hud' && !this.said) drawText(ctx, seen === 1 ? 'Odpoledne už znáš.' : 'Večer už znáš.', 240, 30, PAL.magic[1], { align: 'center' });
    if (this.ctx.ui.screen === 'hud' && !this.over) this.hints(ctx, [['A D', 'zboží'], ['W', `koupit za ${buyAt(this.price(this.id))}`], ['S', `prodat za ${this.price(this.id)}`], ['E', 'Pytlík']], 256, 462);
  }
}
