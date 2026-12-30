// Batoh hrdiny: suroviny, vlastní kusy a co má na sobě. Čistá pravidla bez kreslení.
// Všechno leží v run.today.batoh, takže to smrt vrátí na ráno jako peníze. Popis v design/predmety-rozhrani.md.
import data from '../../design/predmety.json' with { type: 'json' };

export const MATERIALS = data.suroviny, TYPES = data.typy, RARITIES = data.rarity;
/** Tvar kusu z dat; základní nemá v kuse nic zapsané. */
export const shapeOf = ({ typ, tvar }) => TYPES[typ].tvary[tvar] ?? TYPES[typ].tvary.zaklad;
/** Klíč do tabulek kresby: 'mec', 'mec_plamenec'. */
export const shapeKey = ({ typ, tvar }) => tvar && TYPES[typ]?.tvary[tvar] && tvar !== 'zaklad' ? `${typ}_${tvar}` : typ;
export const SLOTS = ['zbran', 'telo', 'hlava'];
export const rarityOf = item => RARITIES.find(r => r.id === item?.rarita) ?? RARITIES[0];

/** Batoh hry; starší uložení ho nemají, tak ho založí. */
export function bagOf(run) {
  const bag = run.today.batoh ??= {};
  bag.suroviny ??= {}; bag.kusy ??= []; bag.nosi ??= {}; bag.poradi ??= 0; return bag;
}

// --- suroviny: každá má tři hromádky podle jakosti 1 až 3 ---
const known = id => { if (!Object.hasOwn(MATERIALS, id)) throw new Error(`Neznámá surovina "${id}"`); return id; };
/** [chatrných, dobrých, čistých] */
export const stackOf = (run, id) => [...run.today.batoh?.suroviny?.[id] ?? [0, 0, 0]];
export const countOf = (run, id) => stackOf(run, id).reduce((a, b) => a + b, 0);
/** Přidá surovinu a vrátí, kolik jí teď je. */
export function addMaterial(run, id, n = 1, jakost = 2) { const pile = stackOf(run, known(id)); pile[Math.max(1, Math.min(3, jakost)) - 1] += n; bagOf(run).suroviny[id] = pile; (run.keep.videl ??= {})[id] = true; return countOf(run, id); }
/** Držel ji už někdy v ruce? Tohle si pamatuje i po smrti. */
export const hasSeen = (run, id) => Boolean(run.keep.videl?.[id] || MATERIALS[id].hromek);
/**
 * Odebere surovinu a vrátí jakosti odebraných kusů, např. [3, 2]. Když jí není dost, nevezme nic a vrátí null.
 * jakost = jen z té hromádky; jinak bere od nejhorší, s best od nejlepší.
 */
export function takeMaterial(run, id, n = 1, { jakost = null, best = false } = {}) {
  const pile = stackOf(run, known(id)), order = jakost ? [jakost] : best ? [3, 2, 1] : [1, 2, 3], took = [];
  for (const j of order) while (pile[j - 1] > 0 && took.length < n) { pile[j - 1]--; took.push(j); }
  if (took.length < n) return null;
  const { suroviny } = bagOf(run); if (pile.some(Boolean)) suroviny[id] = pile; else delete suroviny[id]; return took;
}
/** Základní výkupní cena jednoho kusu v groších. */
export const priceOf = (id, jakost = 2) => Math.max(1, Math.round(MATERIALS[id].cena * data.jakost.cena[jakost - 1]));
/** [{ id, n, stack, ...surovina }] v pořadí z dat; druhy = jen některé, např. ['zver'] */
export const materials = (run, druhy = null) => Object.keys(MATERIALS).filter(id => countOf(run, id) > 0 && (!druhy || druhy.includes(MATERIALS[id].druh))).map(id => ({ id, n: countOf(run, id), stack: stackOf(run, id), ...MATERIALS[id] }));

// --- hotové kusy ---
export function addItem(run, item) { const bag = bagOf(run), own = { ...item, id: `k${++bag.poradi}` }; bag.kusy.push(own); return own; }
export const itemsOf = run => run.today.batoh?.kusy ?? [];
export const itemById = (run, id) => itemsOf(run).find(k => k.id === id) ?? null;
/** Co má hrdina na místě 'zbran' | 'telo' | 'hlava', nebo null. */
export const equipped = (run, slot = 'zbran') => run ? itemById(run, run.today.batoh?.nosi?.[slot]) : null;
export function equip(run, id) { const item = itemById(run, id); if (item) bagOf(run).nosi[TYPES[item.typ].misto] = id; return item; }
export function unequip(run, slot) { delete bagOf(run).nosi[slot]; }
export function removeItem(run, id) {
  const bag = bagOf(run), item = itemById(run, id); if (!item) return null;
  bag.kusy = bag.kusy.filter(k => k !== item); for (const s of SLOTS) if (bag.nosi[s] === id) delete bag.nosi[s];
  return item;
}

/** Součet vlastností toho, co má na sobě. slots = jen některá místa. */
export function gearStats(run, slots = SLOTS) {
  const sum = { poskozeni: 1, rychlost: 1, otres: 1, kryt: 0, zdravi: 0, vysati: 0, proti_nestvuram: 1 };
  for (const slot of slots) { const s = equipped(run, slot)?.staty; for (const k in s ?? {}) if (k === 'proti_nestvuram') sum[k] *= s[k]; else sum[k] += s[k]; }
  return sum;
}
/** Zbraň v ruce ve tvaru pro souboj a kresbu (game.heroWeapon), nebo null = pěsti. */
export function heroWeapon(run) {
  const item = equipped(run); if (!item) return null;
  const s = gearStats(run, ['zbran']); return { druh: item.typ, rarita: item.rarita, poskozeni: s.poskozeni, rychlost: s.rychlost, vydrz: s.otres, aura: item.aura, vzhled: lookOf(item) };
}
/** Vzhled zbraně z jejích dílů: { kov, rukojet, latka, ozdoba, omotka, tvar } */
export function lookOf({ dily, tvar = null }) {
  const v = id => id ? MATERIALS[id].v ?? null : null;
  return { kov: v(dily.cepel), rukojet: v(dily.rukojet), latka: v(dily.latka), ozdoba: v(dily.ozdoba), omotka: dily.omotka ?? null, tvar };
}
