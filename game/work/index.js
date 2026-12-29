// Vstup do činností ve městě. openPlace vrátí běžící činnost, nebo false, když to místo ještě nic neumí.
import { Smithy } from './smithy.js';
import { Den } from './den.js';
import { Market } from './market.js';
import { Errand, carrying } from './errand.js';

const PLACES = { kovarna: Smithy, herna: Den, trziste: Market };
/** ctx = { game, ui, story, sound, music, stage, done } */
export function openPlace(id, ctx) {
  if (id === 'krcma') return carrying(ctx.game.run) && new Errand(ctx);     // jinak je krčma obyčejná krčma
  const Kind = PLACES[id]; return Kind ? new Kind(ctx) : false;
}
/** Umí to místo teď něco? Když ne, příběh nezhasíná a odpoví někdo z místních. */
export const isOpen = (id, ctx) => id === 'krcma' ? Boolean(carrying(ctx?.game.run)) : id in PLACES;
