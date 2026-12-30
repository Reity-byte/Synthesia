// Pochůzka pro Dům Sedmi: balíček pro muže v koutě. Přes den a večer sedí v krčmě, ráno před ní čeká u dveří.
import { Tavern } from '../tavern.js';
import { Place, TEXTS } from './place.js';

export const carrying = run => run?.today.flags.balicek === 'nese';
/** Co z rozhovoru plyne. Vrací true, když je hotovo. */
function deliver(place, id) {
  const { flags, today } = place;
  if (id === '@predano') { place.pay(TEXTS.pochuzka.odmena); if (flags.laskavost_domu) flags.laskavost_domu--; flags.pochuzka = 'hotovo'; }
  if (id === '@okradeno') { place.pay(TEXTS.pochuzka.uvnitr); flags.pochuzka = 'okradl'; }
  if (flags.balicek === 'hromek') flags.pochuzka = 'hromek';
  if (flags.balicek === 'nese') return false;
  flags.balicek_den = today.day; place.save(); return true;
}

/** Předání přede dveřmi. Nemá vlastní scénu, kreslí se dál město, jen v něm přibude postava. */
class AtDoor extends Place {
  constructor(ctx) {
    super(ctx); this.paint = undefined; const { game } = ctx, { x, y } = game.player, side = x > game.level.width - 80 ? -1 : 1;
    this.man = { type: 'npc', kind: 'kout', id: 'kout', px: x + side * 40, py: y, facing: -side, anim: 'idle' };
    game.props = [...game.props, this.man]; game.player.facing = side; this.later(.35, () => this.talk('kout.prichod'));
  }
  heads() { const at = this.ctx.stage?.anchors?.({}) ?? {}, hero = at.hrdina ?? [220, 170]; return { hrdina: hero, mysl: hero, kout: at.kout ?? [Math.min(440, hero[0] + 40), hero[1]] }; }
  go(id) { deliver(this, id); this.later(.4, () => this.leave()); }
  close() { super.close(); const { game } = this.ctx; game.props = game.props.filter(p => p !== this.man); }
  tick() {}
}
/** Předání uvnitř: krčma jako vždycky, jen v ní muž v koutě na něco čeká. */
class AtTable extends Tavern {
  constructor(ctx) {
    super(ctx); this.people = this.people.filter(g => g.id !== 'kapuce');
    this.people.push({ id: 'kout', cast: 'walker', kind: 'kapuce', seed: 1, x: 78, face: 1, talk: 'kout.prichod', name: TEXTS.jmena.kout });
  }
  talk(id) { if (id.startsWith('kout.')) return Place.prototype.talk.call(this, id); return super.talk(id); }
  go(id) { if (['@predano', '@okradeno', '@zpet'].includes(id)) { if (deliver(this, id) && id !== '@zpet') this.person('kout').talk = null; return; } return super.go(id); }
}
export const openErrand = ctx => Tavern.open(ctx.game.run) ? new AtTable(ctx) : new AtDoor(ctx);
