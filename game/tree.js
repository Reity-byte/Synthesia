// Strom vylepšení na těle hrdiny. Každých pět úrovní jeden uzel. Uvázané uzly patří dni jako úroveň: smrt vrátí obojí na ráno.
import data from '../design/strom.json' with { type: 'json' };
import { merge } from './bonuses.js';

export const BRANCHES = data.vetve, EVERY = data.po_urovnich;
const NODES = new Map(BRANCHES.flatMap(v => v.uzly.map((u, i) => [u.id, { ...u, needs: v.uzly[i - 1]?.id ?? null }])));
/** Uvázané uzly. Co už ve stromu není, se nepočítá a bod se vrátí. */
export const grownOf = run => (run.today.strom ?? []).filter(id => NODES.has(id));
export const treePoints = run => Math.max(0, Math.floor((run.today.level ?? 1) / EVERY) - grownOf(run).length);
export function canGrow(run, id) {
  const node = NODES.get(id), have = grownOf(run);
  return Boolean(node) && treePoints(run) > 0 && !have.includes(id) && (!node.needs || have.includes(node.needs));
}
/** Uváže uzel, true = povedlo se. Po zavolání je potřeba story.applyMods(). */
export function grow(run, id) {
  if (!canGrow(run, id)) return false;
  run.today.strom = [...grownOf(run), id];
  return true;
}
export function treeBonus(run, mods) { for (const id of grownOf(run)) merge(mods, NODES.get(id).bonus); return mods; }
/** Pro obrazovku Tělo v ui/src/body.js. */
export function treeState(run) {
  const have = new Set(grownOf(run)), points = treePoints(run), level = run.today.level ?? 1;
  return { points, next: (Math.floor(level / EVERY) + 1) * EVERY,
    branches: BRANCHES.map(v => ({ id: v.id, name: v.nazev, mute: Boolean(v.magie) && !run.keep.magie,
      nodes: v.uzly.map((u, i) => ({ id: u.id, name: u.nazev, text: u.text, have: have.has(u.id), open: !have.has(u.id) && (!i || have.has(v.uzly[i - 1].id)) })) })) };
}
