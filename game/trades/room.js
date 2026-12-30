// Místo ve velkém městě: stejné jako kovárna nebo herna, jen s vlastními rozhovory a čísly v nich.
import { Place } from '../work/place.js';
import { DATA, filled, pick } from './common.js';

export class Room extends Place {
  /** Hodnoty do textů a podmínek; místo přidá svoje. */
  values() { return {}; }
  vars() { return { ...this.ctx.story.vars?.(), grose: this.today.coins, ...this.values() }; }
  talk(id) { this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: filled(this.values()), start: id, vars: this.vars(), at: this.heads() }); }
  any(list) { return pick(list, this.R()); }
  /** Je zrovna slyšet, že mluví? Pro pusu na obrázku. */
  speaks(who) { return this.said?.who === who ? this.said.t < this.said.text.length / 18 : this.ctx.ui.screen === 'talk' && this.ctx.stage?.speaker === who; }
  reward(xp) { if (xp > 0) this.ctx.story.reward?.(xp); }
}
export { DATA };
