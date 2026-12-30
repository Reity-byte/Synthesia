// Vstup do činností ve městě. openPlace vrátí běžící činnost, nebo false, když to místo ještě nic neumí.
import { Smithy } from './smithy.js';
import { Den } from './den.js';
import { Market } from './market.js';
import { Tavern } from '../tavern.js';
import { carrying, openErrand } from './errand.js';

const PLACES = { kovarna: Smithy, herna: Den, trziste: Market, krcma: Tavern };
/** ctx = { game, ui, story, sound, music, stage, done } */
export function openPlace(id, ctx) {
  if (id === 'krcma' && carrying(ctx.game.run)) return openErrand(ctx);
  const Kind = PLACES[id]; return Kind ? new Kind(ctx) : false;
}
/** Umí to místo teď něco? Když ne, příběh nezhasíná a odpoví někdo z místních. */
export const isOpen = (id, ctx) => id === 'krcma' ? Boolean(ctx && (carrying(ctx.game.run) || Tavern.open(ctx.game.run))) : id in PLACES;
