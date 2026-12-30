// Úrovně bez stropu a skryté vlohy. Čísla jsou z design/prvni-cast.json.
import { inForm } from '../art/look.js';
import { bodyOfRun } from './work/drill.js';
import { knownSpells, magicOf } from './magic.js';
import { NEUTRAL, magicWith, merge } from './bonuses.js';
import { treeBonus, treeState } from './tree.js';
import { skillsOf, tuned } from './teachers/skills.js';
import data from '../design/prvni-cast.json' with { type: 'json' };

export const GIFTS = data.vlohy_v_casti;
const MODS = { tvrda_kost: { guardCut: .8 }, rychla_krev: { dodgeInvuln: 1.3 }, tezka_ruka: { heavy: 1.25 }, cteni_tela: { earlyTelegraph: .1 } };
const K = data.xp.krivka;
/** Kolik zkušeností stojí další úroveň: pár prvních je levných, pak jsou do `zlom` rozestupy stejné a od něj pomalu rostou. */
export const xpFor = level => Math.round(Math.min(K.start * level ** K.mocnina, K.krok) + Math.max(0, level - K.zlom) * K.pak + Math.max(0, level - K.zlom) ** 2 * K.pak2);

/** Všechno, co hrdina umí, podle úrovně a losované vlohy. Vloha účinkuje od začátku, jen se o ní neví. */
export function heroMods(run) {
  const n = (run.today.level ?? 1) - 1, spent = stat => (run.today.stats?.[stat] ?? 1) - 1;
  const mods = { ...NEUTRAL(), maxHp: data.hrdina.hp + n * data.hrdina.hp_za_uroven + spent('telo') * 6, damage: 1 + n * data.hrdina.poskozeni_za_uroven + spent('sila') * .04,
    heavy: 1, guardCut: .7, dodgeInvuln: 1, earlyTelegraph: 0, ...MODS[run.keep.gift] };
  const body = bodyOfRun(run);                     // plně vytrénované tělo pomůže jako dva body Síly a dva body Těla
  mods.damage += Math.min(2, body.svaly) * .04; mods.maxHp += Math.round(Math.min(2, body.vyska) * 6);
  mods.dodgeInvuln += spent('hbitost') * .06;      // um a jazyk začnou účinkovat s řemesly a obchodem
  treeBonus(run, mods);
  // sem patří další zdroje bonusů: merge(mods, …)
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
export const giftOf = run => GIFTS.find(g => g.id === run.keep.gift) ?? null;
export function rollGift(run, random = Math.random) { run.keep.gift = GIFTS[Math.floor(random() * GIFTS.length)].id; }

/** Údaje pro stránku „Kdo jsem“ v pauze. */
export function whoState(run) {
  const t = run.today, gift = giftOf(run), stage = run.knowledge.includes('vloha_jmeno') ? 2 : run.knowledge.includes('vloha_naznak') ? 1 : 0;
  const stats = { sila: 1, telo: 1, hbitost: 1, um: 1, jazyk: 1, ...t.stats };
  return { name: nickname(run), level: t.level ?? 1, xp: t.xp ?? 0, xpNext: xpFor(t.level ?? 1), age: t.age, coins: t.coins, wish: run.keep.wish ?? null,
    points: t.points ?? 0, stats, tree: treeState(run), spells: knownSpells(run), blessing: null,
    gifts: [stage && gift ? { stage, name: gift.nazev, effect: `${gift.efekt[0].toUpperCase()}${gift.efekt.slice(1)}.`, hint: gift.napoveda } : { stage: 0 }, { stage: 0 }] };
}
/** Přezdívka: platí první splněný řádek z návrhu. Dokud Zvon stojí, je to Mokrej. */
export function nickname(run) {
  const f = run.today.flags, by = text => inForm(text, run.keep.look?.form);
  if (f.dohoda_splnena) return by('{Ležák|Ležačka}');
  if (f.zvon_osud === 'vyhnan') return by('{Pan|Paní} Louže');
  if (f.zvonem) return by('{Zvoník|Zvonařka}');
  if (f.zvon_porazen && !f.zvon_trefil) return by('{Suchej|Suchá}');
  return by('{Mokrej|Mokrá}');
}
