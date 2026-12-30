// Co všechno venku žije. Každé vlákno přidá svůj import a jeden řádek, tvar systému popisuje design/venek-rozhrani.md.
import { monsters } from './nestvury.js';
import { sber } from './sber.js';
import { arena } from '../arena/index.js';
import { mesto } from '../city/index.js';

export const SYSTEMS = [
  sber,
  monsters,
  // systémy velkého města (mesto: true) sem, před mesto: to je poslední a zavírá dveře, které nikdo neobsadil
  arena,
  mesto,
];
