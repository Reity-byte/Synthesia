// Co hrdina umí z magie. Slovo si pamatuje i po smrti, osud bludičky ne: ten patří dni.
import { SPELLS } from '../core/data/spells.js';
import data from '../design/nestvury.json' with { type: 'json' };
import kult from '../design/kult.json' with { type: 'json' };

const M = data.magie;
export const fateOf = run => run.today.flags.venek_memo?.nestvury?.osud ?? null;      // 'pustil' | 'lucerna' | null
/** heroMods.magic pro jádro, nebo null. Um konečně k něčemu je: sílí jím kouzla. */
export function magicOf(run) {
  if (!run.keep.magie) return null;
  const more = M[fateOf(run)] ?? {}, um = (run.today.stats?.um ?? 1) - 1;
  const known = knownSpells(run), dar = kult.dar[run.keep.kult?.osud] ?? {};                  // každé druhé kouzlo navíc uváže na nit uzel
  return { spell: run.keep.magie, known, max: (more.uzly ?? M.uzly) + Math.ceil((known.length - 1) / 2) + (dar.uzel ?? 0), power: (more.sila ?? 1) * (1 + (dar.power ?? 0)) * (1 + um * M.um), blood: more.krev ?? 0 };
}
export const SPELL_IDS = Object.keys(SPELLS);
/** Kouzla, která hrdina umí, v pořadí, jak se je naučil. První je vždy jiskra. */
export const knownSpells = run => run.keep.magie ? [run.keep.magie, ...run.keep.kouzla ?? []] : [];
export const knowsSpell = (run, id) => knownSpells(run).includes(id);
/** Naučí kouzlo, true = je nové. Bez jiskry nejde naučit nic dalšího. Po zavolání je potřeba story.applyMods(). */
export function learnSpell(run, id = 'jiskra') {
  if (!SPELLS[id] || knowsSpell(run, id) || id !== 'jiskra' && !run.keep.magie) return false;
  if (id === 'jiskra') run.keep.magie = id; else (run.keep.kouzla ??= []).push(id);
  return true;
}
