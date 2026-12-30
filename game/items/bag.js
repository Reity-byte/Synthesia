// Batoh hrdiny: suroviny, vlastní kusy a co má na sobě. Čistá pravidla bez kreslení.
// Všechno leží v run.today.batoh, takže to smrt vrátí na ráno jako peníze. Popis v design/predmety-rozhrani.md.
import data from '../../design/predmety.json' with { type: 'json' };

export const MATERIALS = data.suroviny, TYPES = data.typy, RARITIES = data.rarity, AURAS = data.aury;
export const SLOTS = ['zbran', 'telo', 'hlava'];
export const rarityOf = item => RARITIES.find(r => r.id === item?.rarita) ?? RARITIES[0];

/** Batoh hry; starší uložení ho nemají, tak ho založí. */
export function bagOf(run) {
  const bag = run.today.batoh ??= {};
  bag.suroviny ??= {}; bag.kusy ??= []; bag.nosi ??= {}; bag.poradi ??= 0; return bag;
}

// --- suroviny ---
const known = id => { if (!MATERIALS[id]) throw new Error(`Neznámá surovina "${id}"`); return id; };
export const countOf = (run, id) => run.today.batoh?.suroviny?.[id] ?? 0;
/** Přidá surovinu a vrátí, kolik jí teď je. */
export function addMaterial(run, id, n = 1) { const s = bagOf(run).suroviny; return s[known(id)] = (s[id] ?? 0) + n; }
/** Odebere surovinu. Když jí není dost, nevezme nic a vrátí false. */
export function takeMaterial(run, id, n = 1) {
  if (countOf(run, known(id)) < n) return false;
  const s = bagOf(run).suroviny; if (!(s[id] -= n)) delete s[id]; return true;
}
/** [{ id, n, ...surovina }] v pořadí z dat; druhy = jen některé, např. ['zver'] */
export const materials = (run, druhy = null) => Object.keys(MATERIALS).filter(id => countOf(run, id) > 0 && (!druhy || druhy.includes(MATERIALS[id].druh))).map(id => ({ id, n: countOf(run, id), ...MATERIALS[id] }));

// --- hotové kusy ---
export function addItem(run, item) { const bag = bagOf(run); const own = { ...item, id: `k${++bag.poradi}` }; bag.kusy.push(own); return own; }
export const itemById = (run, id) => run.today.batoh?.kusy?.find(k => k.id === id) ?? null;
/** Co má hrdina na místě 'zbran' | 'telo' | 'hlava', nebo null. */
export const equipped = (run, slot = 'zbran') => itemById(run, run?.today.batoh?.nosi?.[slot]);
export function equip(run, id) { const item = itemById(run, id); if (item) bagOf(run).nosi[TYPES[item.typ].misto] = id; return item; }
export function unequip(run, slot) { delete bagOf(run).nosi[slot]; }
export function removeItem(run, id) { const bag = bagOf(run), item = itemById(run, id); if (!item) return null; bag.kusy = bag.kusy.filter(k => k !== item); for (const s of SLOTS) if (bag.nosi[s] === id) delete bag.nosi[s]; return item; }

/** Součet vlastností všeho, co má na sobě: { poskozeni, rychlost, otres, kryt, zdravi, vysati, proti_nestvuram } */
export function gearStats(run) {
  const sum = { poskozeni: 1, rychlost: 1, otres: 1, kryt: 0, zdravi: 0, vysati: 0, proti_nestvuram: 1 };
  for (const slot of SLOTS) { const s = run && equipped(run, slot)?.staty; for (const k in s ?? {}) if (k === 'proti_nestvuram') sum[k] *= s[k]; else sum[k] += s[k]; }
  return sum;
}
/** Aura zbraně v ruce: [tmavá, hlavní, světlá] jako jména barev palety, nebo null pod epickou. */
export const auraOf = item => item?.aura ? AURAS[item.aura] : null;
