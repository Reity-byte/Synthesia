// Všechny aktuální úkoly na jednom místě pro magickou mapu. Základní jsou v design/ukoly.json, systémy přidávají své přes ukoly(w).
// Úkol = { id, druh: 'ukol' | 'nabidka' | 'vyprava', nazev, text, place, x?, y?, konec?, od?, do?, lide? }. Nic tu hru nemění.
import data from '../design/ukoly.json' with { type: 'json' };
import navic from '../design/mesto-navic.json' with { type: 'json' };
import { inForm } from '../art/look.js';
import { check } from '../ui/src/dialogue.js';
import { factsOf } from './aims.js';
import { NODES } from './wilds/places.js';
import { CITY } from './city/places.js';

const ORDER = ['ukol', 'vyprava', 'nabidka'], GUARD = CITY.hradby.spots.find(s => s.id === 'straznice').x;

/** Obchůzka má pokaždé jinou zastávku. */
function patrol(facts, story) {
  if (!facts.hlidka_jde && !facts.hlidka_zpet) return []; const step = story.flags.venek_dnes?.hlidka?.krok ?? 0, [place, x, label] = facts.hlidka_jde ? navic.hlidka.kolo[step] ?? ['hradby', GUARD, 'Zpátky k Brůně'] : ['hradby', GUARD, 'Zpátky k Brůně'];
  return [{ id: 'hlidka', druh: 'ukol', nazev: 'Noční obchůzka', text: `${label}.`, place, x, konec: 'dnes v noci' }];
}
/** Seřazené: co hrdina slíbil, kdo je na cestě, co se nabízí. key je jméno cíle na mapě. */
export function questsOf(story) {
  const { run, wilds } = story, facts = factsOf(run, story.vars()), form = run.keep.look?.form, fill = s => inForm(String(s ?? '').replace(/\{(\w+)\}/g, (_, k) => facts[k] ?? ''), form);
  const own = data.ukoly.filter(q => check(q.kdyz, facts)), rest = wilds.systems.flatMap(s => (s.ukoly?.(wilds.worlds.get(s)) ?? []).map(q => ({ ...q, id: `${s.id}.${q.id}` })));
  return [...own, ...patrol(facts, story), ...rest].filter(q => q.place in NODES).map(q => ({ ...q, key: `ukol.${q.id}`, nazev: fill(q.nazev), text: fill(q.text) })).sort((a, b) => ORDER.indexOf(a.druh) - ORDER.indexOf(b.druh));
}
