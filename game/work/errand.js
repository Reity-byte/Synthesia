// Pochůzka pro Dům Sedmi: předání v krčmě. Nemá vlastní scénu, kreslí se dál město.
import { Place, TEXTS } from './place.js';

export const carrying = run => run?.today.flags.balicek === 'nese';
export class Errand extends Place {
  constructor(ctx) { super(ctx); this.paint = undefined; this.later(.1, () => this.talk('kout.prichod')); }
  heads() { const at = this.ctx.stage?.anchors?.({}) ?? {}, hero = at.hrdina ?? [220, 170]; return { hrdina: hero, mysl: hero, kout: [Math.min(440, hero[0] + 56), hero[1] + 4] }; }
  go(id) {
    const { flags } = this;
    if (id === '@predano') { this.pay(TEXTS.pochuzka.odmena); if (flags.laskavost_domu) flags.laskavost_domu--; flags.pochuzka = 'hotovo'; }
    if (id === '@okradeno') { this.pay(TEXTS.pochuzka.uvnitr); flags.pochuzka = 'okradl'; }
    if (flags.balicek === 'hromek') flags.pochuzka = 'hromek';
    if (flags.balicek !== 'nese') flags.balicek_den = this.today.day;
    this.later(.4, () => this.leave());
  }
  tick() {}
}
