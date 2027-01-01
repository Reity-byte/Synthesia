// Co všechno venku žije. Každé vlákno přidá svůj import a jeden řádek, tvar systému popisuje design/venek-rozhrani.md.
import { monsters } from './nestvury.js';
import { kult } from './kult.js';
import { prace } from '../trades/system.js';
import { sber } from './sber.js';
import { doly } from './doly.js';
import { cech, cechy, companion, raid } from '../guild/index.js';
import { arena } from '../arena/index.js';
import { ucitele, uciteleVeMeste } from '../teachers/index.js';
import { hlidka, jama, pramen } from '../city/more.js';
import { hut } from '../items/smelter.js';
import { kresba, kresbaVeMeste } from './mapmaker.js';
import { valka, dlan } from '../war/index.js';
import { dum } from '../home/index.js';
import { mesto } from '../city/index.js';
import { konce } from '../endings/index.js';

export const SYSTEMS = [
  companion,                       // první: jen počítá společná vítězství a nechá je dál
  raid,                            // lov s lidmi z cechu: vyklidí si místo a stojí před nestvůrami
  konce,                           // finále podle přání: smí přebrat řeč i vítězství ostatním
  doly,                            // před sběrem: v koši vybírá S patro, sběr by si ho vzal na plížení
  sber,
  monsters,
  kult,
  ucitele,
  kresba,
  valka,
  // systémy velkého města (mesto: true) sem, před mesto: to je poslední a zavírá dveře, které nikdo neobsadil
  prace,
  cech,
  cechy,
  arena,
  uciteleVeMeste,
  jama,
  hlidka,
  pramen,
  hut,
  kresbaVeMeste,
  dlan,
  dum,
  mesto,
];
