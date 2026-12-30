// Vlastní podniky a banka: čistá pravidla. Tržba se sčítá sama, majitel si pro ni chodí a rozhoduje.
import { DATA, earn, memoOf, noise, pick, seedOf } from './common.js';

const RULES = DATA.podniky, BANK = DATA.banka;
export const SITES = RULES.mista;
export const owned = run => memoOf(run).podniky ??= {};

export function buySite(run, id) {
  if (owned(run)[id] || run.today.coins < SITES[id].cena) return false;
  earn(run, -SITES[id].cena); owned(run)[id] = { druh: null, stupen: 0, povest: 0, vybrano: run.today.day, udalost: 0, spravce: null }; return true;
}
/** Kolik je do něj vloženo; z toho se počítá výkup. */
const invested = (id, b) => SITES[id].cena * (1 + b.stupen * RULES.rozsireni);
export function sellSite(run, id) { const b = owned(run)[id]; if (!b) return 0; delete owned(run)[id]; return earn(run, invested(id, b) * RULES.prodej); }
export function openWith(run, id, druh) { Object.assign(owned(run)[id], { druh, vybrano: run.today.day, otevreno: run.today.day }); }
export const growCost = id => Math.round(SITES[id].cena * RULES.rozsireni);
export const canGrow = (run, id) => owned(run)[id].stupen < RULES.stupen.length - 1 && run.today.coins >= growCost(id);
export function growSite(run, id) { if (!canGrow(run, id)) return false; earn(run, -growCost(id)); owned(run)[id].stupen++; return true; }
/** Správce od cechu: kasa pak bez majitele vydrží déle. who = cokoli, podle čeho ho cech pozná, nebo null. */
export function setManager(run, id, who) { if (owned(run)[id]) owned(run)[id].spravce = who; }

/** Tržba jednoho dne. */
export function dayTake(seed, id, b, day) {
  const kind = SITES[id].druhy[b.druh]; if (!kind) return 0;
  const luck = 1 + (noise(seed, day, 70 + Object.keys(SITES).indexOf(id)) - .5) * 2 * kind.kolisa;
  return kind.den * luck * RULES.stupen[b.stupen] * (1 + b.povest * RULES.povest);
}
/** Co leží v kase. Plná kasa už nepřibývá. */
export function till(run, id) {
  const b = owned(run)[id]; if (!b?.druh) return 0;
  const { day } = run.today, days = Math.min(day - b.vybrano, b.spravce ? RULES.spravce_dni : RULES.kasa_dni); let sum = 0;
  for (let d = day - days; d < day; d++) sum += dayTake(seedOf(run), id, b, d);
  return Math.round(sum);
}
export function collect(run, id) { const take = till(run, id); owned(run)[id].vybrano = run.today.day; return earn(run, take); }

/** Rozhodnutí dne: jedno za den, první až den po otevření. */
export function eventOf(run, id) {
  const b = owned(run)[id], { day } = run.today; if (!b?.druh || b.udalost === day || b.otevreno === day) return null;
  return pick(RULES.udalosti, noise(seedOf(run), day, 80 + Object.keys(SITES).indexOf(id)));
}
export function decide(run, id, choice) {
  const c = eventOf(run, id)?.volby[choice]; if (!c) return null; const b = owned(run)[id];
  b.udalost = run.today.day; b.povest = Math.max(-3, Math.min(3, b.povest + (c.povest ?? 0))); if (c.grose) earn(run, c.grose); return c;
}

// --- banka ---
export const vault = run => memoOf(run).banka ??= { ulozeno: 0, dluh: 0, splatno: 0 };
export function deposit(run, n) { vault(run).ulozeno -= earn(run, -n); }
export function withdraw(run, n) { const b = vault(run); n = Math.min(n, b.ulozeno); b.ulozeno -= n; earn(run, n); }
/** Kdo něco vlastní, dostane víc: ručí tím. */
export const loanFor = run => Object.keys(owned(run)).length ? BANK.pujcka_na_dum : BANK.pujcka;
export const owedFor = loan => Math.round(loan * (1 + BANK.urok));
export function borrow(run) { const b = vault(run), loan = loanFor(run); if (b.dluh) return; b.dluh = owedFor(loan); b.splatno = run.today.day + BANK.splatnost; earn(run, loan); }
export function bankDebt(run) { const b = vault(run); return b.dluh ? b.dluh + Math.max(0, run.today.day - b.splatno) * BANK.penale : 0; }
export function repay(run) { const due = bankDebt(run); if (!due || run.today.coins < due) return false; earn(run, -due); vault(run).dluh = 0; return true; }
/** Po čtyřech dnech prodlení si banka vezme nejlevnější podnik, a když není, tak úsporu. Vrátí id podniku, nebo null. */
export function foreclose(run) {
  const b = vault(run); if (!b.dluh || run.today.day <= b.splatno + BANK.zabavit) return null;
  const id = Object.keys(SITES).find(k => owned(run)[k]);
  if (id) { delete owned(run)[id]; b.dluh = 0; return id; }
  const took = Math.min(b.ulozeno, bankDebt(run)); if (took) { b.dluh = bankDebt(run) - took; b.splatno = run.today.day; b.ulozeno -= took; } return null;
}
