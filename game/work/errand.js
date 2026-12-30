// Pochůzka pro Dům Sedmi: balíček se předává v krčmě muži v koutě (game/tavern.js).
import { TEXTS } from './place.js';

export const carrying = run => run?.today.flags.balicek === 'nese';
/** Vyúčtuje, jak předání dopadlo. place = místo, kde se mluví. */
export function handOver(place, id) {
  const { flags } = place;
  if (id === '@predano') { place.pay(TEXTS.pochuzka.odmena); if (flags.laskavost_domu) flags.laskavost_domu--; flags.pochuzka = 'hotovo'; }
  if (id === '@okradeno') { place.pay(TEXTS.pochuzka.uvnitr); flags.pochuzka = 'okradl'; }
  if (flags.balicek === 'hromek') flags.pochuzka = 'hromek';
  if (flags.balicek !== 'nese') flags.balicek_den = place.today.day;
  place.save();
}
