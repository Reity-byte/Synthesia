// Společné pro výdělky ve velkém městě: uložený stav, opakovatelná náhoda a doplňování čísel do rozhovorů.
import data from '../../design/velke-vydelky.json' with { type: 'json' };
import { inflect } from '../work/place.js';

export const DATA = data;
/** Stav, který smrt vrátí na ráno. Stejná přihrádka jako w.memo systému „prace“. */
export const memoOf = run => ((run.today.flags.venek_memo ??= {}).prace ??= {});
/** Co hrdina ví, přežije smrt. Stejná přihrádka jako w.keep. */
export const keepOf = run => ((run.keep.venek_keep ??= {}).prace ??= {});
export const seedOf = (run, random = Math.random) => (keepOf(run).seed ??= Math.floor(random() * 2 ** 31));

/** Náhoda 0..1 podle semínka hry a čísel: tentýž den padne po smrti stejně. */
export function noise(seed, ...at) {
  let h = seed | 0;
  for (const v of at) { h = Math.imul(h ^ v, 0x5bd1e995); h ^= h >>> 13; h = Math.imul(h ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
export const pick = (list, k) => list[Math.floor(k * list.length)];
export const stat = (run, id) => run.today.stats?.[id] ?? 1;
/** Vyplatí nebo strhne celé groše, nikdy pod nulu. Vrátí, o kolik se měšec opravdu změnil. */
export function earn(run, amount) { const by = Math.max(-run.today.coins, Math.round(amount)); run.today.coins += by; return by; }

/** Stráž zapomíná: každé dva dny o stupeň. */
export function wanted(run) { const h = memoOf(run).hledany; return h ? Math.max(0, h.stupen - Math.floor((run.today.day - h.den) / data.zakazky.hledany_dni)) : 0; }
export function setWanted(run, level) { const m = memoOf(run); if (level > 0) m.hledany = { stupen: Math.min(5, level), den: run.today.day }; else delete m.hledany; }

/** Rozhovory s doplněnými čísly. Závorky pro oslovení {on|ona} zůstanou, ty doplní rozhraní. */
export function filled(values) {
  const put = s => s.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
  return Object.fromEntries(Object.entries(data.dialogy).map(([id, n]) => [id, { ...n, radky: n.radky.map(r => ({ ...r, kdo: put(r.kdo), text: put(r.text) })), ...(n.volby ? { volby: n.volby.map(c => ({ ...c, text: put(c.text) })) } : {}) }]));
}
export { inflect };
