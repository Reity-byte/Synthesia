// Klíče na zdi: co všechno může hrdina vlastnit, kde to stojí a co se tam zrovna děje. Nic tu hru nemění.
// Další věc přidá řádek sem, háček do design/dum.json a obrázek klíče do art/dum.js.
import data from '../../design/dum.json' with { type: 'json' };
import { CITY } from '../city/places.js';
import { excuse, guildOf } from '../guild/rules.js';
import { SITES, eventOf, owned, till } from '../trades/land.js';
import { inflect } from '../work/place.js';

const S = data.stav, put = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const doorOf = id => { for (const [place, { spots }] of Object.entries(CITY)) { const s = spots.find(q => q.id === id); if (s) return { place, x: s.x }; } };

/** Stav = { text, ceka }: ceka říká, že se tam něco bez hrdiny nepohne. */
function guildState(run) {
  const g = guildOf(run); if (g.mzdy > 0) return { text: S.mzdy, ceka: true }; if (!g.lide.length) return { text: S.bez_lidi, ceka: false };
  const volno = g.lide.filter(m => !excuse(run, m.id)).length; return { text: put(S.lide, { volno, venku: g.venku.reduce((n, t) => n + t.lide.length, 0) }), ceka: volno > 0 };
}
function siteState(run, id) {
  if (!owned(run)[id].druh) return { text: S.prazdno, ceka: true }; if (eventOf(run, id)) return { text: S.udalost, ceka: true };
  const kasa = till(run, id); return { text: put(S.kasa, { kasa: inflect(kasa) }), ceka: kasa > 0 };
}
export const KEYS = [
  { id: 'cech', ...doorOf('cech'), owned: run => Boolean(guildOf(run)), name: run => guildOf(run).jmeno, state: guildState },
  ...Object.keys(SITES).map(id => ({ id, ...doorOf(id), owned: run => Boolean(owned(run)[id]), name: () => data.hacky[id].nazev, state: run => siteState(run, id) })),
];
/** Klíče, které hrdina právě má. */
export const heldKeys = run => KEYS.filter(k => k.owned(run));
