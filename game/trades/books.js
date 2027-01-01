// Účetní: ráno obejde podniky, vybere kasy, vyplatí lidi a co zbylo, uloží. Čistá pravidla, nic nekreslí.
// Pořadí je pevné: nejdřív lidé v podnicích, pak cech, pak ona, a teprve potom majitel.
import { catchUp, guildOf, payWages, wages } from '../guild/rules.js';
import { DATA, earn, memoOf } from './common.js';
import { SITES, owned, takeOut, vault } from './land.js';

const RULES = DATA.ucetni;
export const bookkeeperOf = run => memoOf(run).ucetni ?? null;
/** Má co počítat? Bez podniku i bez cechu práci nevezme. */
export const canEmploy = run => !bookkeeperOf(run) && Boolean(Object.keys(owned(run)).length || guildOf(run));
export function employ(run) { if (!canEmploy(run)) return false; const { day } = run.today; memoOf(run).ucetni = { den: day, truhla: 0, banka: false, dluh: 0, bez: 0, stoji: false, kniha: [] }; return true; }
/** Odejde a vrátí truhlici. Co jí majitel dluží, si z ní nejdřív vezme. */
export function letGo(run) { const u = bookkeeperOf(run); if (!u) return 0; const back = Math.max(0, u.truhla - u.dluh); delete memoOf(run).ucetni; return earn(run, back); }
export const toBank = (run, yes) => { const u = bookkeeperOf(run); if (u) { u.banka = yes; if (yes) { settle(run, u); store(run, u); } } };
/** Co je potřeba na jeden den, aby měl každý zaplaceno. */
export const dailyNeed = run => { const g = guildOf(run); return (g ? wages(g) : 0) + RULES.mzda; };

/** Na co dosáhne: truhlice, a když nosí peníze do banky, tak i úspory. */
const reach = (run, u) => u.truhla + (u.banka ? vault(run).ulozeno : 0);
function spend(run, u, n) { const own = Math.min(n, u.truhla); u.truhla -= own; vault(run).ulozeno -= n - own; }
/** Přebytek nad dvoudenní zásobu na mzdy jde do banky. */
function store(run, u) { const n = Math.max(0, u.truhla - dailyNeed(run) * RULES.zasoba); u.truhla -= n; vault(run).ulozeno += n; return n; }

/** Kolik schází na mzdy cechu. Než poprvé obejde kasy, nic po ní nikdo nechce. */
export function missing(run) { const u = bookkeeperOf(run), g = guildOf(run); return u?.kniha.length && g?.mzdy ? Math.max(0, g.mzdy - reach(run, u)) : 0; }
/** Zaplatí, co se dluží. Mzdy cechu jen celé, tak to cech chce. Vrátí, co komu dala. */
function settle(run, u) {
  const g = guildOf(run), paid = { cech: 0, ona: 0 }; if (g) catchUp(run);
  if (g?.mzdy && reach(run, u) >= g.mzdy) { const n = g.mzdy; spend(run, u, n); run.today.coins += n; paid.cech = payWages(run); }
  if (!g?.mzdy) { paid.ona = Math.min(u.dluh, reach(run, u)); spend(run, u, paid.ona); u.dluh -= paid.ona; }
  return paid;
}
/** Ranní obchůzka. Volá se kdykoli, za jeden den se provede jednou. Vrátí poslední stranu knihy, nebo null. */
export function rounds(run) {
  const u = bookkeeperOf(run), { day } = run.today; if (!u || u.stoji || u.den >= day) return null; let page = null;
  while (u.den < day && !u.stoji) {
    u.den++; page = { den: u.den, kasy: [], cech: 0, ona: 0, banka: 0, chybi: 0, truhla: 0 }; let gross = 0;
    for (const id of Object.keys(SITES)) { if (!owned(run)[id]?.druh) continue; const { hrube, mzdy } = takeOut(run, id, u.den); page.kasy.push([id, hrube, mzdy]); gross += hrube; u.truhla += hrube - mzdy; }
    u.dluh += RULES.mzda + Math.floor(gross * RULES.podil); const paid = settle(run, u); page.cech = paid.cech; page.ona = paid.ona;
    u.bez = u.dluh ? u.bez + 1 : 0; if (u.bez >= RULES.trpelivost) u.stoji = true;
    if (u.banka) page.banka = store(run, u); page.truhla = u.truhla; u.kniha.push(page); page.chybi = missing(run);
  }
  u.kniha = u.kniha.slice(-RULES.stran); return page;
}
/** Hrdina dosype do truhlice. Co se dluží, zaplatí hned, a když stála, zase začne. */
export function putIn(run, n) {
  const u = bookkeeperOf(run); if (!u || n <= 0) return 0; const by = -earn(run, -n); u.truhla += by; const paid = settle(run, u);
  const page = u.kniha.at(-1); if (page) { page.cech += paid.cech; page.ona += paid.ona; page.chybi = missing(run); page.truhla = u.truhla; page.dal = (page.dal ?? 0) + by; }
  if (!u.dluh) { u.bez = 0; if (u.stoji) { u.stoji = false; u.den = run.today.day; } } return by;
}
/** Hrdina si vezme, co v truhlici zbylo. */
export function takeAll(run) { const u = bookkeeperOf(run); if (!u) return 0; const n = u.truhla, page = u.kniha.at(-1); u.truhla = 0; if (page) { page.truhla = 0; page.vzal = (page.vzal ?? 0) + n; } return earn(run, n); }
