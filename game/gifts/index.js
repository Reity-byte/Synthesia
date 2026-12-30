// Dary hrdiny: kdo jaký má, kdy se probudí další a jak základní dar roste. Čísla a texty jsou v design/dary.json.
// Dary přežijí smrt (run.keep), jinak by se kvůli nim vyplatilo umírat.
import data from '../../design/dary.json' with { type: 'json' };

export const GIFTS = data.dary, MAX = data.nejvic, KINDS = data.rody;
export const giftById = id => GIFTS.find(g => g.id === id) ?? null;
const { probuzeni: WAKE, vyslysen: HEARD } = data;

/** { dalsi: další dary po základním, krok: kolikrát základní dar vyrostl, uroven: poslední probuzení, smula, vyslysen, prosby } */
export const stateOf = run => run.keep.dary ??= { dalsi: [], krok: 0, uroven: 0, smula: 0, vyslysen: false, prosby: 0 };
/** Dar, se kterým se hrdina narodil. */
export const giftOf = run => giftById(run.keep.gift);
/** Všechny dary, základní první. Čte se každý snímek, proto nic nezakládá. */
export const giftsOf = run => [run.keep.gift, ...run.keep.dary?.dalsi ?? []].map(giftById).filter(Boolean);
const fits = (run, g) => !giftsOf(run).includes(g) && (g.chce !== 'magie' || Boolean(run.keep.magie));

/** Vylosuje dar, který hrdina ještě nemá. key = který sloupec vah platí. */
function draw(run, random, key) {
  const pool = GIFTS.filter(g => fits(run, g)), weight = g => data.stupne[g.stupen][key] / pool.filter(q => q.stupen === g.stupen).length;
  let left = random() * pool.reduce((n, g) => n + weight(g), 0);
  return pool.find(g => (left -= weight(g)) < 0) ?? pool.at(-1);
}
export function rollGift(run, random = Math.random) {
  run.keep.gift = draw(run, random, 'prvni').id;
  stateOf(run).vyslysen = random() < HEARD.narozeni;
}
/** Přidá dar, pokud se ještě vejde. */
export function grant(run, id) {
  const s = stateOf(run), g = giftById(id);
  if (!g || giftsOf(run).includes(g) || giftsOf(run).length >= MAX) return null;
  s.dalsi.push(id); return g;
}
/** Úroveň dalšího probuzení. */
export const nextWaking = run => { const { uroven } = stateOf(run); return uroven ? uroven + WAKE.kazdych : WAKE.od; };
/** Šance, že další probuzení přinese dar, a ne jen růst. */
export function chanceOf(run) {
  const s = stateOf(run), n = giftsOf(run).length; if (n >= MAX) return 0;
  return s.vyslysen ? 1 : Math.min(1, (WAKE.sance[n - 1] ?? 1) + s.smula * WAKE.smula);
}
/**
 * Jedno probuzení, když už na něj hrdina má úroveň. Vrací null, nebo co se stalo:
 * { co: 'dar', dar } | { co: 'prosba' } | { co: 'roste', dar, krok }, k tomu slysen: true, když ho zvon právě vyslyšel.
 */
export function waken(run, random = Math.random) {
  if (!run.keep.gift || (run.today.level ?? 1) < nextWaking(run)) return null;
  const s = stateOf(run); s.uroven = nextWaking(run);
  const room = giftsOf(run).length < MAX, slysen = room && !s.vyslysen && random() < HEARD.probuzeni; if (slysen) s.vyslysen = true;
  if (room && s.vyslysen) { s.prosby++; return { co: 'prosba', slysen }; }
  if (room && random() < chanceOf(run)) { s.smula = 0; return { co: 'dar', dar: grant(run, draw(run, random, 'vaha').id) }; }
  if (room) s.smula++;
  s.krok++; return { co: 'roste', dar: giftOf(run), krok: s.krok };
}

/** Kolik přidal růst základního daru: v procentech, bez stropu. */
export function growthOf(run) {
  const g = giftOf(run), krok = run.keep.dary?.krok ?? 0, kind = g && KINDS[g.rod];
  return kind && krok ? { rod: g.rod, krok, kolik: krok * kind.kolik, text: `${kind.krok} +${Math.round(krok * kind.kolik * 100)} %` } : null;
}
/** Čísla pro game/bonuses.js, jeden předmět za každý dar a jeden za růst. mods = co už hrdina má, kvůli procentům ze zdraví. */
export function bonusesOf(run, mods) {
  const list = giftsOf(run).map(g => g.bonus).filter(Boolean), grown = growthOf(run); if (!grown) return list;
  const k = grown.kolik;
  return [...list, { telo: { maxHp: Math.round(mods.maxHp * k) }, ruka: { damage: k }, nohy: { run: 1 + k, dodgeInvuln: 1 + k }, mysl: { magicPower: 1 + k, manaRegen: 1 + k, earlyTelegraph: Math.min(.1, k / 10) }, osud: {} }[grown.rod]];
}
/** Co dary umějí: { boure: {...}, hrom: {...} }. Zkušenosti a groše sem růst osudu přičte taky. */
export function deedsOf(run) {
  const out = Object.assign({}, ...giftsOf(run).map(g => g.umi)), grown = growthOf(run);
  if (grown?.rod === 'osud') for (const k of ['zkusenosti', 'grose']) out[k] = (out[k] ?? 1) * (1 + grown.kolik);
  return out;
}
export const TIER = stupen => data.stupne[stupen].nazev;
