// Opisovna: čistá pravidla. Kdo přijde, má papír, náklad a jméno. Hrdina hledá, co nesedí.
import { DATA, earn, memoOf, noise, pick, seedOf, stat, wanted } from './common.js';

const RULES = DATA.opisovna, GOODS = Object.keys(RULES.naklady);
export const SEALS = ['zvon', 'nemy', 'koza'];                 // pravá, zvon bez srdce, úplně jiná

/** Co se u okna kontroluje, přibývá s odpracovanými směnami. */
export const levelOf = run => Math.min(3, memoOf(run).opisovna?.smen ?? 0);
/** Koho dnes stráž nechce vidět. Platí od čtvrté směny. */
export const bannedOn = (seed, day) => pick(RULES.jmena, noise(seed, day, 180));
export function visitor(seed, day, i, level) {
  const r = k => noise(seed, day, 200 + i * 12 + k), ban = level > 2 ? bannedOn(seed, day) : null, free = RULES.jmena.filter(n => n !== ban), name = pick(free, r(1)), cargo = pick(GOODS, r(2)), other = (list, not, k) => pick(list.filter(x => x !== not), r(k));
  const p = { jmeno: name, rika: name, naklad: cargo, papir: cargo, pecet: 'zvon', do: day + Math.floor(r(3) * 5), chyba: null, uplatek: 0, tvar: Math.floor(r(4) * 1000), hlaska: pick(RULES.hlasky, r(5)) };
  if (r(6) >= RULES.spatnych) return p;
  p.chyba = pick(['pecet', 'naklad', 'den', 'jmeno', 'zakazany'].slice(0, level + 2), r(7));
  if (p.chyba === 'pecet') p.pecet = r(8) < .6 ? 'nemy' : 'koza';
  if (p.chyba === 'naklad') p.naklad = other(GOODS, cargo, 8);
  if (p.chyba === 'den') { p.do = day - 1 - Math.floor(r(8) * 3); if (r(11) < .5) { p.prosba = true; p.hlaska = pick(RULES.prosby, r(12)); return p; } }
  if (p.chyba === 'jmeno') p.rika = other(free, name, 8);
  if (p.chyba === 'zakazany') p.jmeno = p.rika = ban;
  if (r(9) < RULES.uplatek) p.uplatek = Math.round(RULES.uplatky[0] + r(10) * (RULES.uplatky[1] - RULES.uplatky[0]));
  return p;
}

/** Proč dnes ke stolu nesmí: text, nebo null. Sem patří i vyúčtování s kontrolou. */
export function refusal(run) {
  const m = memoOf(run).opisovna ??= { smen: 0, den: 0, uplatku: 0, zakaz: 0 }, { day, minutes } = run.today;
  if (m.zakaz > day) return RULES.zakaz;
  if (wanted(run) >= 2) return RULES.hledany;
  if (m.uplatku && m.den < day) {
    const found = noise(seedOf(run), day, 190) < 1 - (1 - RULES.kontrola) ** m.uplatku; m.uplatku = found ? 0 : Math.max(0, m.uplatku - 1);
    if (found) { m.zakaz = day + RULES.zakaz_dni; const paid = -earn(run, -RULES.pokuta); return { kontrola: paid }; }
  }
  if (m.den === day) return RULES.hotovo;
  return minutes < RULES.otevreno[0] || minutes >= RULES.otevreno[1] ? RULES.zavreno : null;
}

/** Kdo prošel na prosbu, ten druhý den něco nechá u okna. Vrátí, kolik, nebo 0. */
export function thanks(run) { const m = memoOf(run); if (!m.vdek || m.vdek.den > run.today.day) return 0; delete m.vdek; return earn(run, RULES.vdek); }

export class Shift {
  constructor(run) {
    this.run = run; this.level = levelOf(run); this.seed = seedOf(run); this.i = 0; this.wrong = 0; this.right = 0; this.pay = 0; this.bribes = 0;
    this.people = Array.from({ length: RULES.lidi }, (_, i) => visitor(this.seed, run.today.day, i, this.level));
  }
  get now() { return this.people[this.i] ?? null; }
  get done() { return !this.now || this.wrong >= RULES.chyb; }
  /** Fronta zrychluje. Um přidá čas na čtení. */
  get patience() { return Math.max(RULES.nejmin, RULES.cas - this.i * .7) + (stat(this.run, 'um') - 1) * .8; }
  /** how: 'pustit' | 'odmitnout' | 'uplatek' | 'pozde'. Vrátí { ok, bribe, proc }. */
  judge(how) {
    const p = this.now, bribe = how === 'uplatek' && p.uplatek > 0; if (how === 'uplatek' && !bribe) return null;
    const ok = bribe || (how === 'pustit' ? !p.chyba : how === 'odmitnout' ? Boolean(p.chyba) : false); this.i++;
    if (p.prosba && how === 'pustit') memoOf(this.run).vdek = { den: this.run.today.day + 1 };
    if (bribe) { this.bribes++; earn(this.run, p.uplatek); } else if (ok) { this.right++; this.pay += RULES.plat; } else { this.wrong++; this.pay = Math.max(0, this.pay - RULES.srazka); }
    return { ok, bribe: bribe ? p.uplatek : 0, proc: ok ? null : how === 'pozde' ? 'pozde' : how === 'pustit' ? 'pustil' : 'odmitl', p };
  }
  /** Výplata na konci. Nedokončená směna platí taky, ale už se nedá začít znovu. */
  finish() {
    const m = memoOf(this.run).opisovna; m.den = this.run.today.day; m.uplatku += this.bribes; const fired = this.wrong >= RULES.chyb;
    if (!fired && this.i >= RULES.lidi) m.smen++;
    return { plat: earn(this.run, this.pay), konec: fired ? 'vyhozen' : this.wrong ? 'ujde' : 'dobre', xp: Math.round(RULES.xp * this.right / RULES.lidi) };
  }
}
