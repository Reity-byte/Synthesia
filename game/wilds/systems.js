// Co všechno venku žije. Každé vlákno přidá svůj import a jeden řádek, tvar systému popisuje design/venek-rozhrani.md.
import { monsters } from './nestvury.js';
import { prace } from '../trades/system.js';
import { sber } from './sber.js';

export const SYSTEMS = [
  sber,
  monsters,
  prace,
];
