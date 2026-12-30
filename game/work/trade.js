// Ceny na trhu: čistá pravidla. Ceny vznikají ze semínka hry a dne, takže se po smrti opakují a znalost odpoledne má cenu.

const noise = (seed, ...at) => { let h = seed | 0; for (const v of at) { h = Math.imul(h ^ v, 0x5bd1e995); h ^= h >>> 13; h = Math.imul(h ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };
export const partOf = (minutes, parts) => parts.reduce((n, from, i) => minutes >= from ? i : n, 0);

/** Zpráva dne: co se říká, a jestli to je pravda. Ceny se pohnou až odpoledne. */
export function newsOf(seed, day, rules) {
  const said = rules.zpravy[Math.floor(noise(seed, day, 1) * rules.zpravy.length)];
  return { ...said, pravda: noise(seed, day, 2) < rules.pravda, sila: .3 + noise(seed, day, 3) * .3 };
}
/** Cena zboží v dané části dne (0 ráno, 1 odpoledne, 2 večer), celé groše. */
export function priceOf(seed, day, part, id, rules) {
  const ids = Object.keys(rules.zbozi), i = ids.indexOf(id), { cena } = rules.zbozi[id], news = newsOf(seed, day, rules);
  const drift = 1 + (noise(seed, day, 10 + i) - .5) * .5, wobble = part ? (noise(seed, day, 20 + i * 3 + part) - .5) * .12 : 0;
  // lichá zpráva pohne cenou opačně: někdo ji pustil schválně
  const move = part && news.zbozi === id ? news.smer * (news.pravda ? 1 : -.6) * news.sila : 0;
  return Math.max(1, Math.round(cena * (drift + wobble + move)));
}
export const buyAt = price => price + Math.max(1, Math.round(price * .06));

/** Co si hrdina pamatuje o dnešních cenách z minulého života. */
export class Ledger {
  constructor(run, random = Math.random) {
    this.run = run; const s = this.store = run.keep.trh ??= { seed: Math.floor(random() * 2 ** 31), den: 0, videl: {} };
    if (s.den !== run.today.day) Object.assign(s, { den: run.today.day, videl: {} });
  }
  price(id, part, rules) { return priceOf(this.store.seed, this.run.today.day, part, id, rules); }
  news(rules) { return newsOf(this.store.seed, this.run.today.day, rules); }
  see(part) { this.store.videl[part] = Math.min(this.store.videl[part] ?? Infinity, this.run.deaths); }
  /** Nejbližší pozdější část dne, kterou už jednou zažil, nebo null. */
  recall(part) { for (let p = part + 1; p < 3; p++) if (this.store.videl[p] < this.run.deaths) return p; return null; }
}
