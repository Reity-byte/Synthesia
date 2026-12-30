// Vstup do činností ve městě. openPlace vrátí běžící činnost, nebo false, když to místo ještě nic neumí.
import { Smithy } from './smithy.js';
import { Den } from './den.js';
import { Market } from './market.js';
import { Pawnshop } from './klika.js';
import { Tavern } from '../tavern.js';
import { BarHang, LogLift } from './training.js';

const PLACES = { kovarna: Smithy, herna: Den, trziste: Market, krcma: Tavern, klika: Pawnshop, klada: LogLift, hrazda: BarHang };
/** ctx = { game, ui, story, sound, music, stage, done } */
export function openPlace(id, ctx) {
  const Kind = PLACES[id]; return Kind ? new Kind(ctx) : false;
}
/** Umí to místo teď něco? Když ne, příběh nezhasíná a odpoví někdo z místních. */
export const isOpen = (id, ctx) => id in PLACES && (PLACES[id].open?.(ctx?.game.run, ctx?.game) ?? true);
