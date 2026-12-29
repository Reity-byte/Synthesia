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
