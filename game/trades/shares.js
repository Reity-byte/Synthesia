// Burza u Vah: čistá pravidla. Cena je závaží na laně, zprávy s ní pohnou až příští ráno.
import { DATA, earn, keepOf, memoOf, noise, pick, seedOf, stat } from './common.js';

const RULES = DATA.burza, FADE = .88, MEMORY = 40;
export const FIRMS = Object.keys(RULES.podily);
export const partOf = minutes => minutes < 720 ? 0 : minutes < 1020 ? 1 : 2;

/** Dvě zprávy dne, pokaždé o jiném podniku. */
export function newsOf(seed, day) {
  const first = pick(RULES.zpravy, noise(seed, day, 1)), rest = RULES.zpravy.filter(z => z.firma !== first.firma), second = pick(rest, noise(seed, day, 2));
  return [first, second].map((z, i) => ({ ...z, pravda: noise(seed, day, 3 + i) < RULES.pravda, sila: .08 + noise(seed, day, 5 + i) * .12 }));
}
/** Cena podílu. shocks = [{ firma, den, sila }]: co s ní udělal hrdina sám. */
export function priceOf(seed, id, day, part = 0, shocks = []) {
  const n = FIRMS.indexOf(id); let level = 0;
  for (let d = Math.max(1, day - MEMORY); d <= day; d++) {
    level = level * FADE + (noise(seed, d, 20 + n) - .5) * .09;
    for (const z of newsOf(seed, d - 1)) if (z.firma === id) level += z.smer * z.sila * (z.pravda ? 1 : -.7);     // lež se obrátí proti těm, co jí věřili
    for (const s of shocks) if (s.firma === id && s.den === d) level += s.sila;
  }
  if (part) level += (noise(seed, day, 40 + n * 3 + part) - .5) * .04;
  return Math.max(2, Math.round(RULES.podily[id].cena * Math.exp(level)));
}

export class Exchange {
  constructor(run) { this.run = run; this.seed = seedOf(run); this.state = memoOf(run).burza ??= { drzi: {}, otresy: [], overeno: null, pomluva: null }; }
  get day() { return this.run.today.day; }
  price(id, day = this.day, part = partOf(this.run.today.minutes)) { return priceOf(this.seed, id, day, part, this.state.otresy); }
  ask(id) { const p = this.price(id); return p + Math.max(1, Math.round(p * RULES.poplatek)); }
  bid(id) { const p = this.price(id); return p - Math.max(1, Math.round(p * RULES.poplatek)); }
  /** Kolik drží: plus = podíly, minus = sázka na pokles. */
  held(id) { return this.state.drzi[id]?.n ?? 0; }
  /** Co by za svou pozici dostal teď. */
  worth(id) { const d = this.state.drzi[id]; if (!d) return 0; return d.n > 0 ? d.n * this.bid(id) : -d.n * Math.max(0, 2 * Math.round(d.za / -d.n) - this.ask(id)); }
  paid(id) { return this.state.drzi[id]?.za ?? 0; }

  /** Krok nahoru: koupit podíl, nebo zrušit jednu sázku na pokles. */
  up(id) {
    const d = this.state.drzi[id] ?? { n: 0, za: 0 };
    if (d.n < 0) { const each = Math.round(d.za / -d.n), back = Math.max(0, 2 * each - this.ask(id)); return this.#set(id, d.n + 1, d.za - each, back, 'zrusil'); }
    if (d.n >= RULES.nejvic) return { chyba: 'plno' };
    const cost = this.ask(id); if (this.run.today.coins < cost) return { chyba: 'nema' };
    return this.#set(id, d.n + 1, d.za + cost, -cost, 'koupil');
  }
  /** Krok dolů: prodat podíl, nebo složit zálohu a vsadit na pokles. */
  down(id) {
    const d = this.state.drzi[id] ?? { n: 0, za: 0 };
    if (d.n > 0) { const each = d.za / d.n; return this.#set(id, d.n - 1, d.za - each, this.bid(id), 'prodal'); }
    if (-d.n >= RULES.nejvic) return { chyba: 'plno' };
    const deposit = this.bid(id); if (this.run.today.coins < deposit) return { chyba: 'nema' };
    return this.#set(id, d.n - 1, d.za + deposit, -deposit, 'pokles');
  }
  #set(id, n, za, coins, co) { if (n) this.state.drzi[id] = { n, za }; else delete this.state.drzi[id]; return { co, coins: earn(this.run, coins) }; }
  /** Sázka na pokles, které došla záloha, sama vypadne. Vrátí, co vypadlo. */
  settle() { const gone = FIRMS.filter(id => this.held(id) < 0 && this.worth(id) === 0); for (const id of gone) delete this.state.drzi[id]; return gone; }

  news() { return newsOf(this.seed, this.day); }
  /** Zaplacené ověření zprávy. Pamatuje si ho i po smrti. */
  known(i) { const k = keepOf(this.run).zpravy; return k?.den === this.day && k.videl.includes(i); }
  verify(i) { const keep = keepOf(this.run); earn(this.run, -RULES.overeni); if (keep.zpravy?.den !== this.day) keep.zpravy = { den: this.day, videl: [] }; keep.zpravy.videl.push(i); return this.news()[i].pravda; }

  get rumoured() { return this.state.pomluva?.den === this.day; }
  /** Pomluva: zítra pohne cenou, pokud ji nikdo neověří. */
  rumour(firma, smer) {
    earn(this.run, -RULES.pomluva);
    const chance = Math.max(.15, RULES.odhaleni - (stat(this.run, 'jazyk') - 1) * .04), odhalena = noise(this.seed, this.day, 9) < chance;
    this.state.pomluva = { den: this.day, odhalena };
    if (!odhalena) this.shock(firma, smer * RULES.pomluva_sila);
  }
  /** Vyúčtování včerejší pomluvy: pokuta a zákaz vstupu. Vrátí zaplacenou pokutu, nebo null. */
  caught() { const p = this.state.pomluva; if (!p?.odhalena || p.den >= this.day) return null; this.state.pomluva = null; this.state.zakaz = this.day + RULES.zakaz; return -earn(this.run, -RULES.pokuta); }
  get banned() { return (this.state.zakaz ?? 0) > this.day; }
  shock(firma, sila) { this.state.otresy = [...this.state.otresy.filter(s => s.den > this.day - MEMORY), { firma, den: this.day + 1, sila }]; }
}
