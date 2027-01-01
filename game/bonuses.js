// Jediné místo, kde se sčítá, čím je hrdina lepší: strom vylepšení (tree.js), dary a cokoli dalšího.
// Bonus je plochý objekt { klíč: číslo }. Jádro čte výsledek z game.heroMods, chybějící klíč nic nemění.
const TIMES = new Set([
  'run',            // rychlost běhu
  'dashLength',     // délka úskoku
  'dashCooldown',   // čekání na další úskok, míň je líp
  'attackSpeed',    // rychlost všech úderů
  'chargeSpeed',    // jak rychle se nabije těžký úder
  'heavy',          // síla těžkých úderů
  'castSpeed',      // jak rychle hrdina řekne kouzlo
  'manaRegen',      // jak rychle se vracejí uzly
  'magicPower',     // síla kouzel
  'dodgeInvuln',    // jak dlouho úskok chrání
]);
const PLUS = new Set([
  'damage',         // podíl k síle všech úderů, .1 = +10 %
  'maxHp',          // zdraví
  'mana',           // uzly na niti navíc
  'earlyTelegraph', // o kolik vteřin dřív je vidět soupeřův úmysl
  'guardCut',       // podíl rány, který zadrží kryt
  'doubleCut',      // druhý sek po lehkém úderu: jaký podíl síly prvního, nejvýš 1
  'doubleHeavy',    // totéž po těžkém úderu
]);
const MOST = { guardCut: .95, doubleCut: 1, doubleHeavy: 1 };
/** Přidá vlastní klíč, který jádro umí číst: how = 'krat' | 'plus'. */
export const allow = (key, how, most) => { (how === 'krat' ? TIMES : PLUS).add(key); if (most !== undefined) MOST[key] = most; };
export const known = key => TIMES.has(key) || PLUS.has(key);

/** Přičte bonus k vlastnostem hrdiny a vrátí je. */
export function merge(mods, bonus = {}) {
  for (const [key, value] of Object.entries(bonus)) {
    if (!known(key)) throw new Error(`bonuses.js nezná „${key}“`);
    mods[key] = TIMES.has(key) ? (mods[key] ?? 1) * value : (mods[key] ?? 0) + value;
    if (MOST[key] !== undefined) mods[key] = Math.min(MOST[key], mods[key]);
  }
  return mods;
}
/** Uzly a síla kouzel patří do heroMods.magic. Kdo magii neumí, tomu zůstává null. */
export const magicWith = (magic, mods) => magic && { ...magic, max: magic.max + (mods.mana ?? 0), power: magic.power * (mods.magicPower ?? 1) };
/** Klíče, které v tomhle výpočtu nikdo nedal, se musí v živém objektu vrátit na výchozí hodnotu. */
export const NEUTRAL = () => Object.fromEntries([...[...TIMES].map(k => [k, 1]), ...[...PLUS].map(k => [k, 0])]);
