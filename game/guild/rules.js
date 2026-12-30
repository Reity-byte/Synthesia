// Pravidla cechu: kdo čeká na lavici, co leží na stole, jak dopadne výprava, mzdy, nálada a jméno cechu. Nic nekreslí.
// Všechno leží v run.today.cech, takže to smrt vrátí na ráno. O výsledku rozhoduje den, zakázka a kdo šel:
// tentýž den dopadne pokaždé stejně a hrdina, který se vrátil ze smrti, to ví.
import data from '../../design/cech.json' with { type: 'json' };
import { LAST_MINUTE, FIRST_MINUTE } from '../../core/src/save.js';
import { chance } from './chance.js';
import { beastsToday, haul, huntOf, isHunt, isShut } from './hunts.js';
import { HELP, PRIZE, RIVALS, below, claimOf, nudge } from './rivals.js';
import { addMaterial, countOf, itemsOf, removeItem, takeMaterial } from '../items/bag.js';

export const PEOPLE = Object.fromEntries(data.lide.map(p => [p.id, p]));
export const JOBS = Object.fromEntries([...data.zakazky, ...data.cedule].map(j => [j.id, j]));
/** Práce podle id: papír ze stolu, nebo lov z mapy. */
export const jobOf = id => JOBS[id] ?? huntOf(id);
export const RANKS = data.urovne, GEAR = data.vybaveni;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export { chance };
const shuffled = (list, day, salt) => [...list].sort((a, b) => chance(day, salt, a.id) - chance(day, salt, b.id));

// --- stav ---
export const guildOf = run => run?.today.cech ?? null;
export function found(run, name, onDebt = false) {
  const { cena, dluh } = data.zalozeni, { today } = run; if (guildOf(run) || !onDebt && today.coins < cena) return null;
  if (!onDebt) today.coins -= cena;
  return today.cech = { jmeno: name, zalozen: today.day, den: today.day, povest: 0, uroven: 0, lide: [], padli: [], odesli: [], vybaveni: [], dluh: onDebt ? dluh : 0, mzdy: 0, venku: [], hotove: [], cedule: null, spolu: null, zpravy: [], lavice: null, stul: null, udalost: null };
}
export const member = (g, id) => g?.lide.find(m => m.id === id) ?? null;
export const isLoyal = m => m.splneno || m.nalada >= 92;
export const loyal = g => g.lide.filter(isLoyal).length;
export const room = g => RANKS[g.uroven].lidi - g.lide.length;
/** O kolik se člověk prací zlepšil. Kdo umí víc, řekne si o víc, a ve větším cechu chce víc každý. */
export const growth = m => Math.min(2, Math.floor((m.zkus ?? 0) / 4));
export const wageOf = (m, g) => PEOPLE[m.id].mzda + (m.pridano ?? 0) + (PEOPLE[m.id].vada === 'jedlik' ? 2 : 0) + growth(m) * 2 + g.uroven * 2;
export const wages = g => g.lide.reduce((n, m) => n + wageOf(m, g), 0);
export const hireCost = p => p.mzda * data.zalozeni.zapis_dni;
export const isHurt = (m, day) => (m.zranen ?? 0) > day;
export const isAway = (g, id) => g.venku.some(v => v.lide.includes(id));
/** Proč nemůže na výpravu: null = může. */
export function excuse(run, id, job = null) {
  const g = guildOf(run), m = member(g, id), { day } = run.today; if (!m || isAway(g, id)) return 'pryc';
  if (g.spolu === id) return 'venku'; if (m.pujcen) return g.lov?.lide.includes(id) ? 'lov' : 'venku'; if (isHurt(m, day)) return 'zraneni'; if (g.mzdy > wages(g) * 2.5) return 'nezaplaceno';
  return job?.spina && PEOPLE[id].vada === 'cest' ? 'cest' : null;
}
export const skill = (m, field) => { if (field === 'prace') return Math.max(skill(m, 'boj'), skill(m, 'stopa')); const p = PEOPLE[m.id], top = Math.max(...Object.values(p.umi)); return p.umi[field] + (p.umi[field] === top ? growth(m) : 0) + (m.splneno ? .5 : 0); };
export const fieldOf = id => Object.entries(PEOPLE[id].umi).sort((a, b) => b[1] - a[1])[0][0];

// --- lavice a stůl: platí celý den ---
/** Kdo dnes čeká na práci. Funguje i bez cechu, lidi jsou na lavici vidět od začátku. */
export function benchOf(run) {
  const g = guildOf(run), { day } = run.today; if (g?.lavice?.den === day) return g.lavice.lide.filter(id => !member(g, id));
  const gone = g ? new Set([...g.lide.map(m => m.id), ...g.padli, ...g.odesli.filter(o => o.den > day - 6).map(o => o.id)]) : new Set();
  const list = shuffled(data.lide.filter(p => p.od <= (g?.uroven ?? 0) && !gone.has(p.id)), day, 'lavice').slice(0, g?.vybaveni.includes('prapor') ? 4 : 3).map(p => p.id);
  if (g) g.lavice = { den: day, lide: list }; return list;
}
export function hire(run, id) {
  const g = guildOf(run), p = PEOPLE[id], { today } = run; if (!g || !p || room(g) < 1 || member(g, id) || today.coins < hireCost(p)) return null;
  today.coins -= hireCost(p); const m = { id, nalada: data.zalozeni.nalada, zkus: 0, uspechy: {}, spolu: 0, od: today.day }; g.lide.push(m); return m;
}
export function dismiss(run, id) { const g = guildOf(run); g.lide = g.lide.filter(m => m.id !== id); if (g.spolu === id) g.spolu = null; g.odesli.push({ id, den: run.today.day }); }

/** Papíry, které dnes leží na stole: [{ id, plat, ...šablona }]. */
export function tableOf(run) {
  const g = guildOf(run), { day } = run.today;
  if (g.stul?.den !== day) {
    const pool = data.zakazky.filter(j => j.uroven <= g.uroven), easy = shuffled(pool.filter(j => j.nebezpeci === 1), day, 'lehke')[0];        // jedna je vždycky na sílu začátečníka
    const rest = shuffled(pool.filter(j => j !== easy), day, 'stul').sort((a, b) => (b.uroven === g.uroven) - (a.uroven === g.uroven));
    g.stul = { den: day, ids: [easy, ...rest.slice(0, g.vybaveni.includes('zvonek') ? 3 : 2)].map(j => j.id) };
  }
  return [...g.stul.ids, ...g.cedule ? [g.cedule] : []].filter(id => !g.hotove.includes(id)).map(id => priced(run, id));
}
/** Cena se den ode dne trochu hýbe a každý bod Jazyka ji zvedne o 4 %. */
export function priced(run, id) { const j = JOBS[id]; return { ...j, plat: Math.round(j.plat * (.9 + chance(run.today.day, id, 'cena') * .2) * (1 + ((run.today.stats?.jazyk ?? 1) - 1) * .04)) }; }
/** Dvě zakázky na vývěsce žoldnéřů; vzít jde jedna denně. */
export function boardOf(run) { const g = guildOf(run); return shuffled(data.cedule.filter(j => j.uroven <= (g?.uroven ?? 0)), run.today.day, 'cedule').slice(0, 2).map(j => priced(run, j.id)); }
export function takeFromBoard(run, id) { const g = guildOf(run); if (!g || g.cedule || !boardOf(run).some(j => j.id === id)) return false; g.cedule = id; return true; }

// --- lovecká mapa ---
/** Lov tak, jak dnes je: kdo se o něj hlásí taky a kdo dnes pomáhá. null = dnes už ne. */
export function huntNow(run, id) {
  const g = guildOf(run), base = huntOf(id), { day } = run.today; if (!g || !base || g.hotove.includes(id) || isShut(base, run.keep.strazci)) return null; const list = base.druh === 'nestvura' ? beastsToday(day, g.uroven, run.keep.strazci) : null; if (list && !list.includes(base)) return null;
  const claim = list && claimOf(day, list), rival = claim?.lov === id ? claim.kdo : null, help = g.pomoc?.den === day ? g.pomoc.kdo : null, uprava = (rival ? .8 : 0) - (help ? HELP.sila : 0);
  return { ...base, narok: base.narok + uprava, uprava, zabrano: rival, pomoc: help, plat: Math.round(base.plat * (1 + ((run.today.stats?.jazyk ?? 1) - 1) * .04)) };
}
export const huntsOf = run => { const g = guildOf(run); return g ? beastsToday(run.today.day, g.uroven, run.keep.strazci).map(j => huntNow(run, j.id)).filter(Boolean) : []; };
/** Vyrazí s lidmi sám hrdina: sejdou se na místě, bojuje se doopravdy (game/guild/raid.js). */
export function lead(run, jobId, ids) {
  const g = guildOf(run), job = huntNow(run, jobId); if (!job || job.druh !== 'nestvura' || g.lov || !ids.length || ids.length > 3 || ids.some(id => excuse(run, id, job))) return null;
  for (const id of ids) member(g, id).pujcen = true; g.hotove.push(jobId); return g.lov = { job: jobId, misto: job.misto, plat: job.plat, lide: [...ids], den: run.today.day, zabrano: job.zabrano, sedi: [], padlo: [] };
}
/** Konec lovu, který hrdina vedl. won = všechno leží. */
export function endLead(run, won) {
  const g = guildOf(run), q = g?.lov; if (!q) return null; g.lov = null; const job = huntOf(q.job), day = run.today.day, report = { druh: 'celo', job: q.job, grose: 0, korist: [] };
  for (const id of q.lide) { const m = member(g, id); if (!m) continue; delete m.pujcen; mood(m, won ? 8 : -4); m.zkus += won ? 2 : .5; m.spolu++; if (won) m.uspechy.boj = (m.uspechy.boj ?? 0) + 1; if (q.sedi.includes(id)) m.zranen = day + 2; }
  if (!won) return report; report.grose = income(run, Math.round(q.plat * 1.25)); report.korist = haul(job, day, 'skvele'); for (const [id, n] of report.korist) addMaterial(run, id, n);
  g.povest += 3 + job.uroven; rivalLost(run, q.zabrano); return report;
}
function rivalLost(run, id) { if (id) { nudge(run, id, { posun: -3, vztah: -1 }); guildOf(run).povest += 2; } }

// --- výprava ---
const has = (team, key, value) => team.some(m => PEOPLE[m.id][key] === value);
/** Síla party na danou práci. První táhne, druhý pomáhá, třetí se počítá do počtu. */
export function strength(team, job) {
  const each = team.map(m => { const p = PEOPLE[m.id]; let v = skill(m, job.obor);
    if (p.prednost === 'veteran' && job.nebezpeci >= 2) v += 1; if (p.prednost === 'stin' && job.spina) v += 1.5; if (p.prednost === 'sama' && team.length === 1) v += 1.5;
    if (p.vada === 'samotarka' && team.length > 1) v -= 1; if (p.vada === 'bojacny' && job.nebezpeci >= 3) v -= 2; if (m.nalada < 30) v -= 1; return Math.max(0, v); }).sort((a, b) => b - a);
  return each.reduce((n, v, i) => n + v * ([1, .55, .35, .25, .2][i] ?? 0), 0) + (team.length > 1 && has(team, 'prednost', 'parta') ? 1 : 0);
}
export const odds = (team, job) => team.length ? clamp(.55 + (strength(team, job) - job.narok) * .2, .04, .97) : 0;
export const estimate = (team, job) => { const p = odds(team, job); return data.odhad.find(([from]) => p >= from)[1]; };
export const deadly = (team, job) => job.nebezpeci >= 2 && odds(team, job) < (job.nebezpeci === 3 ? .6 : .4);
export const hoursOf = (team, job) => Math.max(1, Math.round(job.hodin * (has(team, 'prednost', 'rychla') ? .7 : 1) * (has(team, 'vada', 'pije') ? 1.35 : 1)));
/** Kdy se vrátí. Kdo to nestihne do půlnoci, dojde ráno. */
export function returnOf(run, team, job) { const { day, minutes } = run.today, at = minutes + hoursOf(team, job) * 60; return at >= LAST_MINUTE ? { den: day + 1, minuty: FIRST_MINUTE } : { den: day, minuty: Math.round(at) }; }
export function send(run, jobId, ids) {
  const g = guildOf(run), job = (isHunt(jobId) ? huntNow(run, jobId) : tableOf(run).find(j => j.id === jobId)), team = ids.map(id => member(g, id)); if (!job || !team.length || team.length > (job.max ?? 3) || ids.some(id => excuse(run, id, job))) return null;
  const trip = { job: jobId, plat: job.plat, lide: [...ids], den: run.today.day, navrat: returnOf(run, team, job), minuty: Math.floor(run.today.minutes), ...(job.uprava ? { uprava: job.uprava } : {}), ...(job.zabrano ? { zabrano: job.zabrano } : {}) }; g.venku.push(trip); g.hotove.push(jobId); return trip;
}
/** Výsledek: skvele | dobre | zle | krev. */
export function outcome(day, job, team) {
  const p = odds(team, job), key = [day, job.id, ...team.map(m => m.id).sort()], r = chance(...key, 'vysledek');
  if (r < p) return r < p * .22 ? 'skvele' : 'dobre';
  if (deadly(team, job) && chance(...key, 'krev') < (job.nebezpeci === 3 ? .55 : .3)) return 'krev';
  return has(team, 'prednost', 'stesti') && chance(...key, 'stesti') < .4 ? 'dobre' : 'zle';
}
const mood = (m, by) => { m.nalada = clamp(m.nalada + by, 0, 100); };
export const cheer = (g, by, but = null) => { for (const m of g.lide) if (m.id !== but) mood(m, by); };
/** Peníze cechu: dokud dům dluží městu, půlka jde tam. Vrací, co zbylo hrdinovi. */
export function income(run, amount) { const g = guildOf(run), part = Math.min(g.dluh, Math.floor(amount / 2)); g.dluh -= part; run.today.coins += amount - part; return amount - part; }

function comeBack(run, trip) {
  const g = guildOf(run), base = jobOf(trip.job), team = trip.lide.map(id => member(g, id)).filter(Boolean); if (!team.length || !base) return null; const job = trip.uprava ? { ...base, narok: base.narok + trip.uprava } : base, hunt = isHunt(job.id);
  const today = trip.navrat.den, result = outcome(trip.den, job, team), key = [trip.den, job.id], good = result === 'skvele' || result === 'dobre';
  const report = { druh: 'vyprava', job: job.id, lide: team.map(m => m.id), vysledek: result, grose: 0, korist: null, zranen: null, padl: null, vada: null };
  let pay = trip.plat * ({ skvele: 1.3, dobre: 1, zle: .25, krev: 0 }[result]) * (has(team, 'prednost', 'jmeno') ? 1.2 : 1);
  for (const [flaw, change] of [['krade', .85], ['hraje', chance(...key, 'karty') < .55 ? .7 : 1.25]]) if (pay && has(team, 'vada', flaw)) { pay *= change; if (change < 1) report.vada = team.find(m => PEOPLE[m.id].vada === flaw).id; }
  report.grose = income(run, Math.round(pay));
  let fame = { skvele: 3, dobre: 2, zle: -1, krev: -2 }[result] + (good ? job.uroven : 0); if (hunt && job.druh === 'surovina') fame = result === 'skvele' ? 1 : 0; else if (job.spina && good) fame = -1; else if (good) { if (has(team, 'vada', 'minulost')) fame = Math.max(0, fame - 2); if (has(team, 'prednost', 'pise')) fame += 1; if (g.vybaveni.includes('prapor')) fame += 1; }
  g.povest = Math.max(0, g.povest + fame);
  if (good && job.korist) { const [id, n] = job.korist, kolik = n + (result === 'skvele' ? 1 : 0); addMaterial(run, id, kolik); report.korist = [[id, kolik]]; }
  if (hunt) { const got = haul(job, trip.den, result); for (const [id, n] of got) addMaterial(run, id, n); report.korist = got.length ? got : null; if (trip.zabrano) { report.zabrano = trip.zabrano; report.prvni = good; if (good) rivalLost(run, trip.zabrano); else nudge(run, trip.zabrano, { posun: 2 }); } }
  for (const m of team) { mood(m, { skvele: 8, dobre: 5, zle: -6, krev: -15 }[result]); const field = job.obor === 'prace' ? 'stopa' : job.obor; if (good) m.uspechy[field] = (m.uspechy[field] ?? 0) + 1; m.zkus += (good ? 1 : .5) * (PEOPLE[m.id].prednost === 'uci' ? 2 : 1); }
  const pick = salt => team[Math.floor(chance(...key, salt) * team.length)], hurt = (m, days) => { m.zranen = today + Math.max(1, days - (g.vybaveni.includes('postele') ? 1 : 0) - (has(g.lide, 'prednost', 'leci') ? 1 : 0)); report.zranen = m.id; };
  if (result === 'krev') {
    const m = pick('kdo'); if (chance(...key, 'smrt') < (job.nebezpeci === 3 ? .6 : .35) && !has(team, 'prednost', 'stena')) { report.padl = m.id; g.lide = g.lide.filter(q => q !== m); g.padli.push(m.id); cheer(g, -12); } else hurt(m, 4);
  } else {
    const risk = (good ? .06 : .45) * (job.nebezpeci - 1) + (has(team, 'vada', 'zbrkla') ? .15 : 0) + (!good && has(team, 'vada', 'vztek') ? .25 : 0);
    if (chance(...key, 'rana') < risk) { const wall = team.find(m => PEOPLE[m.id].prednost === 'stena'); hurt(wall ?? pick('kdo'), wall ? 2 : good ? 2 : 3); }
  }
  if (trip.den === run.today.day) (run.keep.cech ??= {}).pamet = [...(run.keep.cech?.pamet ?? []).filter(q => q.den === trip.den), { den: trip.den, job: job.id, lide: [...trip.lide].sort(), dobre: good, krev: Boolean(report.padl), smrt: run.deaths }];
  return report;
}
/** Co si hrdina o téhle zakázce pamatuje z dřívějšího pokusu o tentýž den: { dobre, lide, krev }, nebo null. */
export const recall = (run, jobId) => run.keep.cech?.pamet?.findLast(q => q.den === run.today.day && q.job === jobId && q.smrt < run.deaths) ?? null;

/** Dožene, co se stalo od minula: návraty výprav, noci, mzdy, odchody. Volá se kdykoli, dvakrát nic neudělá. */
export function catchUp(run) {
  const g = guildOf(run), { today } = run; if (!g) return [];
  const back = (day, minutes) => { for (const trip of [...g.venku]) if (trip.navrat.den < day || trip.navrat.den === day && trip.navrat.minuty <= minutes) { g.venku.splice(g.venku.indexOf(trip), 1); const report = comeBack(run, trip); if (report) g.zpravy.push(report); } };
  while (g.den < today.day) { back(g.den, 1440); g.den++; night(g); }
  back(today.day, today.minutes);
  const next = RANKS[g.uroven + 1]; if (next && g.povest >= next.povest && loyal(g) >= next.verni) { g.uroven++; g.stul = null; g.zpravy.push({ druh: 'povyseni' }); }
  overtake(run);
  return g.zpravy;
}
/** Koho jsme od minula předběhli. Každý cech se počítá jen jednou. */
function overtake(run) {
  const g = guildOf(run); g.predbehli ??= below(run); for (const id of below(run)) if (!g.predbehli.includes(id)) { g.predbehli.push(id); const grose = Math.round(PRIZE.grose * (1 + RIVALS[id].zaklad / 30)); run.today.coins += grose; cheer(g, PRIZE.nalada); nudge(run, id, { vztah: -1 }); g.zpravy.push({ druh: 'predbehli', kdo: id, grose }); }
}
function night(g) {
  const late = g.mzdy > wages(g) * 2.5; if (g.mzdy < wages(g) * 5) g.mzdy += wages(g);
  g.hotove = []; g.cedule = null; g.spolu = null; g.udalost = null; g.lov = null;
  for (const m of [...g.lide]) {
    delete m.pujcen; if (late) mood(m, isLoyal(m) ? -4 : -13); else if (g.vybaveni.includes('kotel')) mood(m, 2);
    if (g.vybaveni.includes('panak') && !isAway(g, m.id) && !isHurt(m, g.den)) m.zkus += .4;
    if (m.nalada <= 0 && !m.splneno && !isAway(g, m.id)) { g.lide = g.lide.filter(q => q !== m); g.odesli.push({ id: m.id, den: g.den }); g.zpravy.push({ druh: 'odchod', lide: [m.id] }); }
  }
}

// --- peníze a dům ---
export function payWages(run) { const g = guildOf(run); if (!g.mzdy || run.today.coins < g.mzdy) return 0; const paid = g.mzdy; run.today.coins -= paid; g.mzdy = 0; cheer(g, 3); return paid; }
export function payDebt(run) { const g = guildOf(run); if (!g.dluh || run.today.coins < g.dluh) return 0; const paid = g.dluh; run.today.coins -= paid; g.dluh = 0; return paid; }
export function buyGear(run, id) { const g = guildOf(run), { cena } = GEAR[id]; if (g.vybaveni.includes(id) || run.today.coins < cena) return false; run.today.coins -= cena; g.vybaveni.push(id); if (id === 'zvonek') g.stul = null; if (id === 'prapor') g.lavice = null; cheer(g, 3); return true; }

// --- co kdo chce ---
/** Nejhorší kus daného typu, který hrdina zrovna nenosí. Z ruky se nic nebere. */
const spare = (run, typ) => itemsOf(run).filter(k => k.typ === typ && !Object.values(run.today.batoh.nosi ?? {}).includes(k.id)).sort((a, b) => a.kvalita - b.kvalita)[0] ?? null;
/** { splni: jde to teď, text: co odpověď udělá } */
export function wishOf(run, id) {
  const g = guildOf(run), m = member(g, id), w = PEOPLE[id].prani; if (!m || m.splneno) return { splni: false, kolik: null };
  switch (w.druh) {
    case 'penize': return { splni: run.today.coins >= w.n, kolik: null };
    case 'surovina': return { splni: countOf(run, w.id) >= w.n, kolik: `${Math.min(w.n, countOf(run, w.id))} ze ${w.n}` };
    case 'kus': return { splni: Boolean(spare(run, w.typ)), kolik: null };
    case 'vybaveni': return { splni: g.vybaveni.includes(w.id), kolik: null };
    case 'prace': return { splni: (m.uspechy[w.obor] ?? 0) >= w.n, kolik: `${Math.min(w.n, m.uspechy[w.obor] ?? 0)} ze ${w.n}` };
    case 'spolu': return { splni: m.spolu >= w.n, kolik: `${Math.min(w.n, m.spolu)} ze ${w.n}` };
  }
}
/** Dá mu, co chce. */
export function fulfil(run, id) {
  const m = member(guildOf(run), id), w = PEOPLE[id].prani; if (!wishOf(run, id).splni) return false;
  if (w.druh === 'penize') run.today.coins -= w.n; if (w.druh === 'surovina') takeMaterial(run, w.id, w.n);
  if (w.druh === 'kus') { const own = spare(run, w.typ); m.zbran = own; removeItem(run, own.id); }
  m.splneno = true; m.nalada = 100; return true;
}

// --- událost dne: jedna, a jen když na ni jsou lidi ---
export function eventOf(run) {
  const g = guildOf(run), { day } = run.today; if (g.udalost) return null; g.udalost = day; if (day === g.zalozen) return null;
  const home = g.lide.filter(m => !isAway(g, m.id) && !isHurt(m, day)), fresh = g.padli.find(id => !(g.oplakani ?? []).includes(id));
  if (fresh) { (g.oplakani ??= []).push(fresh); return { id: 'pozustali', p: fresh }; }
  if (chance(day, 'udalost') > .6) return null;
  const fits = Object.entries(data.udalosti).filter(([id, u]) => !u.padly && id !== g.minula && home.length >= u.potreba && g.uroven >= (u.uroven ?? 0) && (!u.vada || home.some(m => PEOPLE[m.id].vada === u.vada))).map(([id]) => ({ id }));
  if (!fits.length) return null; const { id } = shuffled(fits, day, 'ktera')[0], u = data.udalosti[id]; g.minula = id;
  const who = shuffled(home.filter(m => (!u.vada || PEOPLE[m.id].vada === u.vada) && (id !== 'nabidka' || !m.splneno)), day, 'kdo'); if (who.length < u.potreba) return null;
  return { id, a: who[0]?.id, b: who[1]?.id };
}
/** Provede volbu události. Vrací { odesel } */
export function settleEvent(run, { id, a, b }, n) {
  const g = guildOf(run), c = data.udalosti[id].volby[n], A = member(g, a), B = member(g, b);
  if (c.grose) run.today.coins = Math.max(0, run.today.coins + c.grose); if (c.a && A) mood(A, c.a); if (c.b && B) mood(B, c.b); if (c.mzda && A) A.pridano = (A.pridano ?? 0) + c.mzda;
  if (c.ostatni) cheer(g, c.ostatni, a); if (c.povest) g.povest = Math.max(0, g.povest + c.povest);
  const leaves = c.odejde || c.volba && A.nalada < 58; if (leaves) dismiss(run, a); else if (c.volba) mood(A, 8); return { odesel: leaves ? a : null };
}
export const canAfford = (run, choice) => !choice.grose || choice.grose > 0 || run.today.coins >= -choice.grose;

// --- pro ostatní části (design/cech-rozhrani.md) ---
export const crew = run => { const g = guildOf(run); if (!g) return []; catchUp(run); return g.lide.filter(m => !excuse(run, m.id)).map(m => { const p = PEOPLE[m.id]; return { id: m.id, jmeno: p.jmeno, rod: p.rod === 'f' ? 'ona' : 'on', umi: { boj: skill(m, 'boj'), stopa: skill(m, 'stopa'), rec: skill(m, 'rec') }, hlavni: fieldOf(m.id), zbran: p.zbran }; }); };
export function assign(run, id) { const g = guildOf(run); if (!g || excuse(run, id)) return false; member(g, id).pujcen = true; return true; }
export function release(run, id, { nalada = 0, zraneni = 0, uspech = null } = {}) { const m = member(guildOf(run), id); if (!m) return; delete m.pujcen; mood(m, clamp(nalada, -20, 20)); if (zraneni) m.zranen = run.today.day + zraneni; if (uspech) { m.uspechy[uspech] = (m.uspechy[uspech] ?? 0) + 1; m.zkus++; } }
export function addFame(run, n) { const g = guildOf(run); if (g) g.povest = Math.max(0, g.povest + n); }
