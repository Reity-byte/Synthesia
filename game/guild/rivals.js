// Cizí cechy: jak rostou, kdo je nad kým, komu dnes hráč leze do zelí. Jen pravidla.
// Růst je daný dnem, ukládá se jen to, co způsobil hrdina: run.today.cechy = { id: { posun, vztah, boj: den } }.
import data from '../../design/cechy.json' with { type: 'json' };
import { chance } from './chance.js';

export const RIVALS = data.cechy, IDS = Object.keys(RIVALS), HELP = data.pomoc, DUEL = data.souboj, PRIZE = data.predbehnuti;
export const letter = fame => data.tridy.findLast(([from]) => fame >= from)[1];
export const bond = (run, id) => (run.today.cechy ??= {})[id] ??= { posun: 0, vztah: 0 };
const seen = (run, id) => run.today.cechy?.[id] ?? { posun: 0, vztah: 0 };
export const relation = (run, id) => seen(run, id).vztah;
export function fameOf(run, id) { const r = RIVALS[id], { day } = run.today; return Math.max(0, Math.round(r.zaklad + r.denne * day + (chance(Math.floor(day / 3), id, 'vlna') - .5) * 6 + seen(run, id).posun)); }
/** Žebříček od nejslavnějšího: [{ id, jmeno, povest, trida, my }]. Náš cech je v něm, jakmile existuje. */
export function ladder(run) {
  const g = run.today.cech, rows = IDS.map(id => ({ id, jmeno: RIVALS[id].jmeno, povest: fameOf(run, id), my: false })); if (g) rows.push({ id: 'my', jmeno: g.jmeno, povest: g.povest, my: true });
  return rows.sort((a, b) => b.povest - a.povest || b.my - a.my).map(r => ({ ...r, trida: letter(r.povest) }));
}
export const placeOf = run => ladder(run).findIndex(r => r.my) + 1;
/** Kdo je teď pod námi. */
export const below = run => { const rows = ladder(run), at = rows.findIndex(r => r.my); return at < 0 ? [] : rows.slice(at + 1).map(r => r.id); };
export function nudge(run, id, { posun = 0, vztah = 0 } = {}) { const b = bond(run, id); b.posun += posun; b.vztah = Math.max(-5, Math.min(5, b.vztah + vztah)); }
/** O který z dnešních lovů se hlásí i cizí cech: { lov, kdo }, nebo null. Ob den nikdo. */
export function claimOf(day, hunts) { if (hunts.length < 2 || chance(day, 'zabrano') < .4) return null; const j = hunts[1 + Math.floor(chance(day, 'ktery') * (hunts.length - 1))]; return { lov: j.id, kdo: IDS[Math.floor(chance(day, 'kdo') * IDS.length)] }; }
export const canDuel = (run, id) => seen(run, id).boj !== run.today.day;
export const canHelp = (run, id) => Boolean(run.today.cech) && relation(run, id) >= HELP.vztah && run.today.cech.pomoc?.den !== run.today.day;
/** Zaplatí si na dnešek cizí pomoc: všechny dnešní lovy jsou lehčí. */
export function hireHelp(run, id) { if (!canHelp(run, id) || run.today.coins < HELP.cena) return false; run.today.coins -= HELP.cena; run.today.cech.pomoc = { den: run.today.day, kdo: id }; return true; }
