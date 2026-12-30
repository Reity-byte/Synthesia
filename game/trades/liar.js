// Karty v Domě Sedmi: každý má jednu kartu od 1 do 9. Rozhoduje, co hráč vyčte z cizí tváře.
import { DATA, earn, keepOf, memoOf, noise, seedOf } from './common.js';

const RULES = DATA.karty;
export const PLAYERS = Object.keys(RULES.hraci);
export const handOf = card => card >= 7 ? 'silna' : card <= 3 ? 'slaba' : 'stredni';

/** Jedno rozdání: karty, gesto a co protihráč udělá první. */
export function deal(seed, day, i, who) {
  const r = k => noise(seed, day, 500 + i * 9 + k), rules = RULES.hraci[who], mine = 1 + Math.floor(r(1) * 9), his = 1 + Math.floor(r(2) * 9), hand = handOf(his);
  const gestures = [rules.silna, rules.stredni, rules.slaba], honest = r(3) < RULES.spolehlivost;
  return { mine, his, hand, gesto: honest ? rules[hand] : gestures[Math.floor(r(4) * 3)], sazi: hand === 'silna' || hand === 'slaba' && r(5) < rules.blaf, nervy: rules.nervy };
}
/** Čistý výsledek pro hrdinu. co: 'slozit' | 'dorovnat' | 'prihodit'. Složená karta se neukáže, u přihození smí složit i protihráč. */
export function resolve(d, co) {
  const { vklad, sazka } = RULES, bet = d.sazi ? sazka : 0;
  if (co === 'slozit') return { zisk: -vklad, videl: false };
  const folds = co === 'prihodit' && d.his < d.nervy, stake = vklad + (co === 'prihodit' ? bet + sazka : bet);
  if (folds) return { zisk: vklad + bet, videl: false, slozil: true };
  return { zisk: d.mine > d.his ? stake : d.mine < d.his ? -stake : 0, videl: true };
}
/** Nejvíc, co jedno rozdání může stát. */
export const RISK = RULES.vklad + RULES.sazka * 2;

export class Table {
  constructor(run) {
    this.run = run; this.seed = seedOf(run); const { day } = run.today, m = memoOf(run); this.who = PLAYERS[day % PLAYERS.length];
    if (m.karty?.den !== day) m.karty = { den: day, rozdani: 0, banka: RULES.banka, zidle: false }; this.state = m.karty;
    const keep = keepOf(run); if (keep.karty?.den !== day) keep.karty = { den: day, videl: {} }; keep.gesta ??= {};
  }
  get closed() { return this.state.banka <= 0; }
  get poor() { return this.run.today.coins < RISK + (this.state.zidle ? 0 : RULES.zidle); }
  sit() { if (!this.state.zidle) { earn(this.run, -RULES.zidle); this.state.zidle = true; } }
  deal() { this.hand = deal(this.seed, this.run.today.day, this.state.rozdani, this.who); this.recall = this.remembered; return this.hand; }
  /** Kartu z minulého života si pamatuje. */
  get remembered() { const s = keepOf(this.run).karty.videl[this.state.rozdani]; return s && s.umrel < this.run.deaths ? s.karta : null; }
  /** Co už o něm hrdina ví: { gesto: jaká ruka }, jen když se to potvrdilo dvakrát a převažuje. */
  get read() {
    const seen = keepOf(this.run).gesta[this.who] ?? {}, out = {};
    for (const [g, c] of Object.entries(seen)) { const [best, second] = Object.entries(c).sort((a, b) => b[1] - a[1]); if (best[1] >= 2 && best[1] > (second?.[1] ?? 0)) out[g] = best[0]; } return out;
  }
  play(co) {
    const d = this.hand, res = resolve(d, co), index = this.state.rozdani++, keep = keepOf(this.run); res.zisk = earn(this.run, Math.min(res.zisk, this.state.banka)); this.state.banka -= res.zisk;
    if (res.videl) { const g = (keep.gesta[this.who] ??= {})[d.gesto] ??= {}; g[d.hand] = (g[d.hand] ?? 0) + 1; keep.karty.videl[index] ??= { karta: d.his, umrel: this.run.deaths }; }
    return res;
  }
}
