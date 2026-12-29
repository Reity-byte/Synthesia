// Sedma: dvě kostky, tři pole. Čistá pravidla. Den se po smrti opakuje, proto padnou stejně i kostky.
export const FIELDS = ['pod', 'sedm', 'nad'];
const PAYS = { pod: 1, sedm: 4, nad: 1 };

const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
export function rollFor(seed, day, index) {
  const h = mix(mix(mix(seed | 0) + day * 7919 | 0) + index * 104729 | 0);
  return [1 + h % 6, 1 + (h >>> 8) % 6];
}
export const fieldOf = ([a, b]) => a + b < 7 ? 'pod' : a + b > 7 ? 'nad' : 'sedm';
/** Čistá výhra: kolik přijde k vsazeným penězům, nebo kolik se prohraje. */
export const settle = (field, stake, dice) => fieldOf(dice) === field ? stake * PAYS[field] : -stake;

/** Šťouchnutí do stolu převrátí jednu kostku o jedno oko. Pomůže, jen když je výhra tak blízko. */
export function nudge(dice, field) {
  if (fieldOf(dice) === field) return dice;
  for (const i of [0, 1]) for (const d of [-1, 1]) {
    const next = [...dice]; next[i] += d;
    if (next[i] >= 1 && next[i] <= 6 && fieldOf(next) === field) return next;
  }
  return dice;
}

/** Největší sázka, na kterou má hráč i dům. */
export const maxStake = (field, coins, bank, limit) => Math.max(0, Math.min(coins, limit, Math.floor(bank / PAYS[field])));

/** Dluh u Domu Sedmi dnes; roste každý den po splatnosti. */
export function debtOf(today, rules) {
  const d = today.flags.dluh_domu;
  return d ? d.castka + Math.max(0, today.day - d.splatno) * rules.prirazka_za_den : 0;
}
export const overdue = today => Boolean(today.flags.dluh_domu && today.day > today.flags.dluh_domu.splatno);

/** Paměť na hody: přežije smrt, protože si je hrdina pamatuje. */
export class Memory {
  constructor(run, random = Math.random) {
    this.run = run; this.store = run.keep.kostky ??= { seed: Math.floor(random() * 2 ** 31), den: 0, umrel: run.deaths, hody: [] };
    const { store } = this, { day } = run.today;
    if (store.den !== day) Object.assign(store, { den: day, umrel: run.deaths, hody: [] });
  }
  roll(index) { return rollFor(this.store.seed, this.run.today.day, index); }
  /** Co padlo v minulém životě, nebo null. */
  recall(index) { return this.store.hody[index]?.umrel < this.run.deaths ? this.store.hody[index].kostky : null; }
  see(index, kostky) { this.store.hody[index] = { kostky, umrel: Math.min(this.store.hody[index]?.umrel ?? Infinity, this.run.deaths) }; }
}
