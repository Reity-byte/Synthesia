// Zakázky na lidi: čistá pravidla. Důvod v lemu může být lež, a každá cesta ven má svou cenu.
import { DATA, earn, memoOf, noise, seedOf, setWanted, stat, wanted } from './common.js';
import { Exchange } from './shares.js';

const RULES = DATA.zakazky;
export const TARGETS = Object.keys(RULES.cile);
const state = run => memoOf(run).zakazky ??= { hotovo: [], bezi: null, volno: 0, nahrana: null, puls: 0 };

export const active = run => state(run).bezi;
/** Kdo je na řadě, nebo null: cíle docházejí, protože to jsou skuteční lidé. */
export const offered = run => { const s = state(run); return s.bezi || s.volno > run.today.day ? null : TARGETS.find(id => !s.hotovo.some(h => h.id === id)) ?? null; };
export const accept = run => { const id = offered(run); if (id) state(run).bezi = id; return id; };
export function giveBack(run) { const s = state(run); s.bezi = null; s.volno = run.today.day + 1; }
/** Lekl se a zmizel: dnes už ho hrdina nenajde. */
export const spooked = run => { state(run).puls = run.today.day; };
export const isSpooked = run => state(run).puls === run.today.day;
/** Jak dopadl kdo: 'splnit' | 'varovat' | 'nahrat' | 'udat', nebo null. */
export const fateOf = (run, id) => state(run).hotovo.find(h => h.id === id)?.jak ?? null;

export function finish(run, how) {
  const s = state(run), id = s.bezi; if (!id) return null; const t = RULES.cile[id], { day } = run.today; let coins = 0;
  s.bezi = null; s.volno = day + RULES.pauza; s.hotovo.push({ id, jak: how, den: day });
  if (how === 'splnit') { coins = t.cena; setWanted(run, wanted(run) + 2); if (t.firma) new Exchange(run).shock(t.firma, -.28 * (t.smer ?? 1)); }
  if (how === 'varovat') { coins = t.dik; if (t.firma) new Exchange(run).shock(t.firma, .14 * (t.smer ?? 1)); }
  if (how === 'nahrat') { coins = t.cena + t.dik; const risk = Math.max(.1, RULES.nahrat - (stat(run, 'jazyk') - 1) * .04); if (noise(seedOf(run), day, 700) < risk) s.nahrana = { den: day + RULES.vratit_za, cena: t.cena }; }
  if (how === 'udat') { coins = t.strazi; s.volno = day + RULES.zakaz; run.today.flags.dum_nepritel = true; setWanted(run, wanted(run) - 1); }
  run.today.flags.reci_mesto = { id: `prace_${id}_${how}`, den: day };
  return { id, coins: earn(run, coins) };
}
/** Nahraná smrt se provalila: Nitka chce peníze zpátky. Vrátí, kolik si vzala, nebo null. */
export function exposed(run) { const s = state(run), n = s.nahrana; if (!n || run.today.day < n.den) return null; s.nahrana = null; s.volno = Math.max(s.volno, run.today.day + RULES.zakaz); return -earn(run, -n.cena); }
export function forget(run) { const cost = wanted(run) * RULES.zapomenout; if (!cost || run.today.coins < cost) return false; earn(run, -cost); setWanted(run, 0); return true; }
