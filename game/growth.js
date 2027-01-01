// Úrovně bez stropu a skryté vlohy. Čísla jsou z design/prvni-cast.json.
import { inForm } from '../art/look.js';
import { bodyOfRun } from './work/drill.js';
import { knownSpells, magicOf } from './magic.js';
import { NEUTRAL, magicWith, merge } from './bonuses.js';
import { treeBonus, treeState } from './tree.js';
import KULT from '../design/kult.json' with { type: 'json' };
import { skillsOf, tuned } from './teachers/skills.js';
import { legacyOf, nameAfter } from './endings/rules.js';
import { MAX, bonusesOf, giftsOf, growthOf, nextWaking } from './gifts/index.js';
import dary from '../design/dary.json' with { type: 'json' };
import data from '../design/prvni-cast.json' with { type: 'json' };

const K = data.xp.krivka;
/** Kolik zkušeností stojí další úroveň: pár prvních je levných, pak jsou do `zlom` rozestupy stejné a od něj pomalu rostou. */
export const xpFor = level => Math.round(Math.min(K.start * level ** K.mocnina, K.krok) + Math.max(0, level - K.zlom) * K.pak + Math.max(0, level - K.zlom) ** 2 * K.pak2);

/** Všechno, co hrdina umí, podle úrovně a darů. Dar účinkuje od začátku, jen se o ní neví. */
export function heroMods(run) {
  const n = (run.today.level ?? 1) - 1, spent = stat => (run.today.stats?.[stat] ?? 1) - 1;
  const mods = { ...NEUTRAL(), maxHp: data.hrdina.hp + n * data.hrdina.hp_za_uroven + spent('telo') * 6, damage: 1 + n * data.hrdina.poskozeni_za_uroven + spent('sila') * .04,
    heavy: 1, guardCut: .7, dodgeInvuln: 1, earlyTelegraph: 0 };
  const body = bodyOfRun(run);                     // plně vytrénované tělo pomůže jako dva body Síly a dva body Těla
  mods.damage += Math.min(2, body.svaly) * .04; mods.maxHp += Math.round(Math.min(2, body.vyska) * 6);
  mods.dodgeInvuln += spent('hbitost') * .06;      // um a jazyk začnou účinkovat s řemesly a obchodem
  const gift = KULT.dar[run.keep.kult?.osud];      // co si hrdina odnesl od němého zvonu, zůstává i po smrti
  if (gift) { mods.maxHp += gift.maxHp ?? 0; mods.damage += gift.damage ?? 0; }
  treeBonus(run, mods);
  // sem patří další zdroje bonusů: merge(mods, …)
  for (const bonus of bonusesOf(run, mods)) merge(mods, bonus);
  merge(mods, legacyOf(run)?.bonus);
  mods.magic = magicWith(tuned(run, magicOf(run)), mods); mods.skills = skillsOf(run);
  return mods;
}
/** Přičte XP, vrátí počet nových úrovní. */
export function gainXp(run, amount) {
  const t = run.today; t.level ??= 1; t.xp = (t.xp ?? 0) + amount;
  let up = 0;
  while (t.xp >= xpFor(t.level)) { t.xp -= xpFor(t.level); t.level++; up++; }
  if (up) {
    t.points = (t.points ?? 0) + up;
    if (t.level >= 2) know(run, 'vloha_naznak');
    if (t.level >= 3) know(run, 'vloha_jmeno');
  }
  return up;
}
const know = (run, id) => { if (!run.knowledge.includes(id)) run.knowledge.push(id); };
const upper = s => `${s[0].toUpperCase()}${s.slice(1)}`;
/** Dary pro „Kdo jsem“: co hrdina zná, a poslední zavázaný raneček, dokud se další ještě vejde. */
function bundles(run) {
  const stage = run.knowledge.includes('vloha_jmeno') ? 2 : run.knowledge.includes('vloha_naznak') ? 1 : 0, grown = growthOf(run), list = giftsOf(run);
  const known = list.map((g, i) => ({ stage: i ? 2 : stage, name: g.nazev, tier: g.stupen, effect: `${upper(g.efekt)}.${!i && grown ? ` Vyrostl ${grown.krok}x: ${grown.text}.` : ''}`, hint: g.napoveda }));
  return known.length && known[0].stage === 2 && list.length < MAX ? [...known, { stage: 0, next: nextWaking(run) }] : known.length ? known : [{ stage: 0 }];
}

/** Údaje pro stránku „Kdo jsem“ v pauze. */
export function whoState(run) {
  const t = run.today;
  const stats = { sila: 1, telo: 1, hbitost: 1, um: 1, jazyk: 1, ...t.stats };
  return { name: nickname(run), level: t.level ?? 1, xp: t.xp ?? 0, xpNext: xpFor(t.level ?? 1), age: t.age, coins: t.coins, wish: run.keep.wish ?? null, wishDone: legacyOf(run)?.prani ?? null,
    points: t.points ?? 0, stats, tree: treeState(run), spells: knownSpells(run), blessing: run.keep.dary?.vyslysen ? { name: dary.vyslysen.nazev, effect: `${upper(dary.vyslysen.efekt)}.` } : null,
    gifts: bundles(run) };
}
/** Přezdívka: platí první splněný řádek z návrhu. Dokud Zvon stojí, je to Mokrej. */
export function nickname(run) {
  const f = run.today.flags, by = text => inForm(text, run.keep.look?.form), after = nameAfter(run); if (after) return by(after);
  if (f.dohoda_splnena) return by('{Ležák|Ležačka}');
  if (f.zvon_osud === 'vyhnan') return by('{Pan|Paní} Louže');
  if (f.zvonem) return by('{Zvoník|Zvonařka}');
  if (f.zvon_porazen && !f.zvon_trefil) return by('{Suchej|Suchá}');
  return by('{Mokrej|Mokrá}');
}
