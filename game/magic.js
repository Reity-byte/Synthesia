// Co hrdina umí z magie. Slovo si pamatuje i po smrti, osud bludičky ne: ten patří dni.
import data from '../design/nestvury.json' with { type: 'json' };

const M = data.magie;
export const fateOf = run => run.today.flags.venek_memo?.nestvury?.osud ?? null;      // 'pustil' | 'lucerna' | null
/** heroMods.magic pro jádro, nebo null. Um konečně k něčemu je: sílí jím kouzla. */
export function magicOf(run) {
  if (!run.keep.magie) return null;
  const more = M[fateOf(run)] ?? {}, um = (run.today.stats?.um ?? 1) - 1;
  return { spell: run.keep.magie, max: more.uzly ?? M.uzly, power: (more.sila ?? 1) * (1 + um * M.um), blood: more.krev ?? 0 };
}
export function learnSpell(run, id = 'jiskra') { const fresh = !run.keep.magie; run.keep.magie = id; return fresh; }
