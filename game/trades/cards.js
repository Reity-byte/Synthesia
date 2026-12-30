// Karty v Domě Sedmi. Vidíš svou kartu a cizí tvář. Kdo se dívá na ruce, ten ví.
import { PLAYER_LOOKS, drawBust } from '../../art/trades-faces.js';
import { LAMPS, buildCardRoom, drawCard } from '../../art/trades-cards.js';
import { C } from '../../art/palette.js';
import { drawCoins } from '../work/denart.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp, ease } from '../../ui/src/palette.js';
import { inflect } from '../work/place.js';
import { DATA } from './common.js';
import { Table } from './liar.js';
import { Room } from './room.js';

const RULES = DATA.karty;
let room = null;
export const cardsRefusal = run => run.today.minutes < RULES.otevreno ? RULES.zavreno : new Table(run).closed ? RULES.dohrano : new Table(run).poor ? RULES.chudy : null;

export class Cards extends Room {
  constructor(ctx) {
    super(ctx); room ??= buildCardRoom(); this.table = new Table(this.run); this.words = RULES.slova[this.table.who]; this.state = 'sit'; this.st = 0; this.hand = null; this.glad = 0;
    const fresh = !this.table.state.zidle; this.table.sit(); if (fresh) this.money = { amount: -RULES.zidle, t: 0 }; this.save();
    this.say(this.table.who, this.words.prisel, 2.4); this.later(1.6, () => this.next());
  }
  heads() { return { [this.table.who]: [348, 78], hrdina: [240, 250], mysl: [240, 250] }; }
  get panel() { return true; }
  next() {
    if (this.table.closed) { this.say(this.table.who, RULES.vybrano, 3); return this.later(2.8, () => this.leave()); }
    if (this.table.poor) { this.say(this.table.who, RULES.chudy, 3); return this.later(2.8, () => this.leave()); }
    this.hand = this.table.deal(); this.state = 'deal'; this.st = 0; this.res = null; this.co = null; this.glad = 0; this.sound('ui.page');
    this.later(.8, () => { this.state = 'read'; this.st = 0; this.say(this.table.who, this.any(this.hand.sazi ? this.words.sazi : this.words.ceka), 2); if (this.hand.sazi) this.sound('dice.coin'); });
  }
  press(name, down) {
    if (!down) return;
    if (this.state === 'result' && this.st > .5 && ['interact', 'light', 'jump'].includes(name)) return this.next();
    if (this.state !== 'read' || this.st < .15) return;
    if (name === 'left') this.play('slozit'); if (name === 'interact' || name === 'light') this.play('dorovnat'); if (name === 'right') this.play('prihodit');
  }
  point(x, y, click) { if (!click) return false; if (this.free) this.press('light', true); return true; }
  play(co) {
    const { who } = this.table; this.co = co; this.read = this.table.read[this.hand.gesto]; this.res = this.table.play(co); this.spend(RULES.minut); this.save(); this.state = 'result'; this.st = 0; this.sound(co === 'slozit' ? 'ui.back' : 'dice.coin');
    this.later(.55, () => { const g = this.res.zisk; this.glad = g > 0 ? -1 : g < 0 ? 1 : 0; if (g) { this.money = { amount: g, t: 0 }; this.sound(g > 0 ? 'world.coin.gain' : 'dice.lose'); } if (this.res.slozil) this.say(who, this.any(this.words.slozil), 2); else if (co !== 'slozit') this.say(who, this.any(g > 0 ? this.words.prohra : this.words.vyhra), 2); });
  }
  back() { this.sound('ui.back'); this.leave(); return true; }
  tick(dt) { this.st += dt; }

  paint(easel) {
    const { t, st, state, hand } = this, { who } = this.table; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(room.d); easel.depth.fill(1);
    const showing = state === 'read' || state === 'result' && st < .5, shaky = who === 'trasak' ? Math.round(Math.sin(t * 21) * .6) : 0;
    easel.figure(drawBust(PLAYER_LOOKS[who], { t, talk: this.speaks(who), blink: t % 3.7 < .12, gaze: showing ? 0 : Math.sin(t * .7), gesto: showing ? hand?.gesto : null, glad: this.glad }), 240 + shaky, 176, 1);
    for (const [x, y] of LAMPS) { const s = Math.round(Math.sin(t * .9 + x) * 2); easel.seg(x, 0, x + s, y - 8, C.W2, 3); easel.disc(x + s, y, 9, C.P1, 3); easel.disc(x + s, y, 8, C.F2, 3); easel.disc(x + s, y, 5, C.F3, 3); easel.disc(x + s, y + 1, 2, C.F4, 3); for (const j of [-5, 0, 5]) easel.seg(x + s - 7, y + j, x + s + 7, y + j, C.F1, 3); }
    if (hand) {
      const k = state === 'deal' ? ease(clamp(st / .7)) : 1, open = state === 'result' && this.res.videl && st > .35;
      drawCard(easel, 240 + (1 - k) * 160, 192 - (1 - k) * 30, open ? hand.his : null, { tilt: .06, seed: this.table.state.rozdani });
      drawCard(easel, 200 - (1 - k) * 160, 238 + (1 - k) * 30, hand.mine, { tilt: -.08, seed: this.table.state.rozdani + 3 });
      const { vklad, sazka } = RULES, his = vklad + (hand.sazi && state !== 'deal' ? sazka : 0), mine = vklad + (!this.co || this.co === 'slozit' ? 0 : (hand.sazi ? sazka : 0) + (this.co === 'prihodit' ? sazka : 0));
      if (!(state === 'result' && st > .9)) { drawCoins(easel, 318, 204, his + (this.co === 'prihodit' && !this.res.slozil ? sazka : 0)); drawCoins(easel, 292, 240, mine); }
    }
    easel.light({ from: 'soumrak', mood: 'soumrak', lights: [...LAMPS.map(([x, y]) => ({ x, y, r: 150 + Math.sin(t * 9 + x) * 2 })), { x: 240, y: 120, r: 120, plain: true }, { x: 240, y: 224, r: 120, plain: true }] });
  }
  overlay(ctx) {
    const { hand, state } = this; if (!hand || state === 'deal') return; const at = (s, y, c) => drawText(ctx, s, 118, y, c, { align: 'center' });
    if (state === 'read') { const g = RULES.gesta[hand.gesto], know = this.table.read[hand.gesto]; at(`${g[0].toUpperCase()}${g.slice(1)}.`, 206, PAL.text[2]); if (know) at(`To ${RULES.ruce[know]}.`, 217, PAL.thoughts); if (this.table.recall !== null) at(`Minule tu ležela ${this.table.recall}.`, 228, PAL.magic[1]); }
    else if (this.st > .55) { const g = this.res.zisk; at(this.res.slozil ? 'Složeno, bereš vklad.' : this.co === 'slozit' ? 'Složeno.' : g > 0 ? 'Tvoje je vyšší.' : g < 0 ? 'Tvoje je nižší.' : 'Stejné karty.', 206, PAL.text[3]); }
  }
  draw(ctx) {
    super.draw(ctx); if (!this.free || !this.hand) return;
    if (this.state === 'read') this.hints(ctx, [['A', 'složit'], ['E', this.hand.sazi ? `dorovnat ${RULES.sazka}` : 'ukázat'], ['D', `přihodit ${RULES.sazka + (this.hand.sazi ? RULES.sazka : 0)}`], ['Esc', 'vstát']], 258, 466);
    if (this.state === 'result' && this.st > .5) this.hints(ctx, [['E', 'další karta'], ['Esc', 'vstát']], 258, 466);
  }
}
