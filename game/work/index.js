// Vstup do činností ve městě. openPlace vrátí běžící činnost, nebo false, když to místo ještě nic neumí.
import { Smithy } from './smithy.js';
import { Den } from './den.js';

const PLACES = { kovarna: Smithy, herna: Den };
/** ctx = { game, ui, story, sound, music, stage, done } */
export function openPlace(id, ctx) { const Kind = PLACES[id]; return Kind ? new Kind(ctx) : false; }
/** Umí to místo něco? Když ne, příběh nezhasíná a odpoví někdo z místních. */
export const isOpen = id => id in PLACES;
