// Vlastní podniky a banka: čistá pravidla. Tržba se sčítá sama, majitel si pro ni chodí a rozhoduje.
import { assign, crew, guildOf } from '../guild/rules.js';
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
/** Kdo na podnik dohlíží. Kdo z cechu odešel nebo padl, už ne. */
export function managerOf(run, id) { const who = owned(run)[id]?.spravce; return !who || typeof who === 'object' && !guildOf(run)?.lide.some(m => m.id === who.id) ? null : who; }
/** Kdo z cechu může dohlížet: volní lidé, kteří už nehlídají jinde, výřeční napřed. */
export const candidates = run => { const taken = Object.values(owned(run)).map(b => b.spravce?.id); return crew(run).filter(m => !taken.includes(m.id)).sort((a, b) => b.umi.rec - a.umi.rec).slice(0, 3); };
export function appoint(run, id, m) { if (!m || !owned(run)[id] || !assign(run, m.id)) return false; setManager(run, id, { id: m.id, jmeno: m.jmeno, rod: m.rod, rec: m.umi.rec }); return true; }
/** Výřečný správce prodá víc, zakřiknutý míň: 4 % za bod řeči kolem trojky. */
const skillOf = who => who?.rec === undefined ? 1 : 1 + (who.rec - 3) * RULES.spravce_rec;

/** Tržba jednoho dne. */
export function dayTake(seed, id, b, day) {
  const kind = SITES[id].druhy[b.druh]; if (!kind) return 0;
  const luck = 1 + (noise(seed, day, 70 + Object.keys(SITES).indexOf(id)) - .5) * 2 * kind.kolisa;
  return kind.den * luck * RULES.stupen[b.stupen] * (1 + b.povest * RULES.povest);
}
/** Pomocníci: každý přidá kus tržby a svou mzdu si bere z kasy. Kolik se jich vejde, záleží na velikosti. */
export const handsOf = (run, id) => owned(run)[id]?.lide ?? 0;
export const canTakeOn = (run, id) => Boolean(owned(run)[id]?.druh) && handsOf(run, id) <= owned(run)[id].stupen;
export function takeOn(run, id) { if (!canTakeOn(run, id)) return false; collect(run, id); owned(run)[id].lide = handsOf(run, id) + 1; return true; }
export function sendAway(run, id) { if (!handsOf(run, id)) return false; collect(run, id); owned(run)[id].lide--; return true; }
/** Co je v kase k danému ránu: hrubá tržba a z ní mzdy pomocníků. Plná kasa už nepřibývá a nikdo v ní nepracuje. */
function inside(run, id, day) {
  const b = owned(run)[id]; if (!b?.druh) return { hrube: 0, mzdy: 0 };
  const who = managerOf(run, id), hands = handsOf(run, id), days = Math.max(0, Math.min(day - b.vybrano, who ? RULES.spravce_dni : RULES.kasa_dni)); let sum = 0;
  for (let d = day - days; d < day; d++) sum += dayTake(seedOf(run), id, b, d);
  const hrube = Math.round(sum * skillOf(who) * (1 + hands * RULES.pomocnik)); return { hrube, mzdy: Math.min(hrube, days * hands * SITES[id].mzda) };
}
/** Co z kasy zbude majiteli. */
export function till(run, id) { const { hrube, mzdy } = inside(run, id, run.today.day); return hrube - mzdy; }
export function collect(run, id) { const take = till(run, id); owned(run)[id].vybrano = run.today.day; return earn(run, take); }
/** Kasu vybere účetní: peníze nejdou do měšce, dostane je volající. */
export function takeOut(run, id, day) { const got = inside(run, id, day), b = owned(run)[id]; b.vybrano = Math.max(b.vybrano, day); return got; }

/** Rozhodnutí dne: jedno za den, první až den po otevření. */
export function eventOf(run, id) {
  const b = owned(run)[id], { day } = run.today; if (!b?.druh || b.udalost === day || b.otevreno === day) return null;
  if (b.dalsi && b.dalsi.den <= day) return RULES.navazuje[b.dalsi.id];                      // co včera začalo, dnes pokračuje
  const list = RULES.udalosti.filter((e, i) => i !== b.minule && (!e.kde || e.kde === id) && (!e.druh || e.druh === b.druh));      // totéž dvakrát po sobě ne
  return pick(list, noise(seedOf(run), day, 80 + Object.keys(SITES).indexOf(id)));
}
export function decide(run, id, choice) {
  const e = eventOf(run, id), c = e?.volby[choice]; if (!c) return null; const b = owned(run)[id]; b.minule = RULES.udalosti.indexOf(e);
  b.udalost = run.today.day; if (c.dalsi) b.dalsi = { id: c.dalsi, den: run.today.day + 1 }; else if (b.dalsi?.den <= run.today.day) delete b.dalsi; b.povest = Math.max(-3, Math.min(3, b.povest + (c.povest ?? 0))); if (c.grose) earn(run, c.grose); return c;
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
