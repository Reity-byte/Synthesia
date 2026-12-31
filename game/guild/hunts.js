// Lovecká mapa: kam se dají poslat lidé z cechu, co odtamtud přinesou a jaké nestvůry jsou dnes vypsané. Jen pravidla, nic nekreslí.
// Místa a suroviny se čtou z krajiny (game/wilds/places.js, design/sber.json), takže nové doly, lesy a rudy se tu objeví samy.
import data from '../../design/lovy.json' with { type: 'json' };
import sber from '../../design/sber.json' with { type: 'json' };
import items from '../../design/predmety.json' with { type: 'json' };
import monsters from '../../design/nestvury.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { HOMELAND, NODES } from '../wilds/places.js';
import { chance } from './chance.js';

const M = items.suroviny, D = data.deska, START = 'mestecko', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const TEXT = data;
export const isHunt = id => id.startsWith('lov:');
export const gradeOf = narok => data.tridy.findLast(([from]) => narok >= from)[1];
/** Co na místě je. Místo to smí říct samo polem `nalezy`, jinak se to složí z rozmístění sběru. */
export function lootAt(place) {
  const list = place.nalezy ?? [...(sber.rudy[place.id] ?? []).map(k => sber.zily[k].ruda), ...(sber.zeme[place.id] ?? []).map(k => sber.stromy[k].drevo), ...(sber.mista[place.id] ?? []).flatMap(([k]) => sber.zver[k].korist.map(([id]) => id))];
  return [...new Set(list)].filter(id => M[id]);
}
/** 1 až 5. */
export const dangerAt = place => place.nebezpeci ?? Math.max(1, ...(place.spots ?? []).filter(s => s.kind === 'nepratele').map(s => s.rank ?? 1));

let atlas = null;
/** Body na mapě: { id, jmeno, map, mista: [místo, ...od nejmělčího], cesta: kolik přechodů od města }. Patra jednoho dolu jsou jeden bod. */
export function sites() {
  if (atlas) return atlas;
  const far = { [START]: 0 }, queue = [START]; while (queue.length) { const at = queue.shift(); for (const e of NODES[at]?.exits ?? []) if (NODES[e.to] && !NODES[e.to].city && far[e.to] === undefined) { far[e.to] = far[at] + 1; queue.push(e.to); } }
  const all = new Map();
  for (const p of Object.values(NODES)) {
    if (p.city || p.pribeh || p.biome === 'bojiste' || p.id in HOMELAND) continue; const id = p.dul ?? p.id, s = all.get(id) ?? { id, jmeno: p.dul ? p.name.replace(/[,:]?\s*\(?\d+\.\s*patro\)?/, '') : p.name, map: p.map, biome: p.dul ? 'dul' : p.biome, mista: [], cesta: far[p.id] ?? 3 };
    s.map ??= p.map; s.mista.push(p); s.cesta = Math.min(s.cesta, far[p.id] ?? 3); all.set(id, s);
  }
  for (const s of all.values()) { s.mista.sort((a, b) => (a.patro ?? 0) - (b.patro ?? 0)); s.map ??= [300, 214]; }
  return atlas = [...all.values()].sort((a, b) => a.map[0] - b.map[0]);
}
export const siteOf = place => sites().find(s => s.mista.some(p => p.id === place)) ?? null;
const wayTo = (site, place) => site.cesta + Math.floor((place.patro ?? 1) / 3);
const lower = s => s[0].toLowerCase() + s.slice(1);

function forStuff(site, place, id) {
  const m = M[id], risk = dangerAt(place), narok = 1.4 + m.stupen + (Math.min(4, risk) - 1) * .5, worth = data.pomer.zaklad + narok * data.pomer.narok;
  return { id: `lov:${place.id}:${id}`, druh: 'surovina', misto: place.id, bod: site.id, surovina: id, obor: data.surovina.obor[m.druh] ?? data.surovina.ostatni, uroven: 0, nebezpeci: clamp(Math.min(risk, 1 + Math.floor(m.stupen / 2)), 1, 3), narok, plat: 0, max: data.nejvic.surovina,
    hodin: wayTo(site, place) + 1 + Math.round(m.stupen * .5), kolik: Math.min(data.pomer.strop, worth / Math.max(1, m.cena)), nazev: m.nazev, text: m.popis };
}
const beastOf = (row, site, place) => ({ ...row, id: `lov:${place.id}:${row.id}`, radek: row.id, druh: 'nestvura', kind: row.druh, misto: place.id, bod: site.id, obor: 'boj', uroven: Math.max(1, Math.floor(row.narok / 3.6)), max: data.nejvic.nestvura, hodin: wayTo(site, place) + 2 });
/** Kdo v dole bydlí, od slabšího k silnějšímu. Truhlík předstírá truhlu, toho nikdo nevypíše, a strážce patří hrdinovi. */
const residents = dul => { const list = Object.entries(monsters.vyskyt ?? {}).filter(([k, where]) => where.includes(dul) && ENEMIES[k] && !ENEMIES[k].warden && !data.patro.krome.includes(k)).map(([k]) => k).sort((a, b) => ENEMIES[a].hp - ENEMIES[b].hp); return list.length ? list : data.patro.druhy; };
/** Hlouběji než ke strážci lidé nesejdou, dokud ho hrdina neporazí. */
export const isShut = (job, felled = {}) => { const p = NODES[job.misto]; return p?.patro > 5 && !felled?.[`${p.dul}-5`]; };
function floorHunt(site, p) {
  const narok = 3.4 + p.patro * .85, { druhy: _, krome, nazev, ...rest } = data.patro, druhy = residents(p.dul);
  return beastOf({ ...rest, id: 'patro', nazev: nazev.replace('{n}', p.patro), druh: druhy[Math.min(druhy.length - 1, Math.floor((p.patro - 1) / 9 * druhy.length))], kusu: 2 + Math.floor(p.patro / 4), narok, nebezpeci: p.patro > 5 ? 3 : p.patro > 1 ? 2 : 1, plat: Math.round(8 + narok * 8 + p.patro * 3) }, site, p);
}
let beasts = null;
/** Všechny lovy na nestvůry, které svět zná. */
export const allBeasts = () => beasts ??= sites().flatMap(s => s.mista.flatMap(p => [...data.nestvury.filter(r => r.misto.includes(p.id) && ENEMIES[r.druh]).map(r => beastOf(r, s, p)), ...p.patro && p.patro % 5 ? [floorHunt(s, p)] : []]));
/** Suroviny jednoho bodu, každá z nejmělčího místa, kde je. */
export function stuffAt(site) { const seen = new Map(); for (const p of site.mista) for (const id of lootAt(p)) if (!seen.has(id)) seen.set(id, forStuff(site, p, id)); return [...seen.values()].sort((a, b) => a.narok - b.narok || M[a.surovina].cena - M[b.surovina].cena); }
const byId = new Map();
/** Lov podle id, nebo undefined, když takové místo ve hře už není. */
export function huntOf(id) { if (!byId.size) for (const j of [...sites().flatMap(stuffAt), ...allBeasts()]) byId.set(j.id, j); return byId.get(id); }

/** Které nestvůry jsou dnes vypsané. První je vždycky na síly začátečníka. */
export function beastsToday(day, uroven = 0, felled = {}) {
  const pool = allBeasts().filter(j => j.narok <= data.strop_urovne[uroven] && !isShut(j, felled)).sort((a, b) => chance(day, 'lov', a.id) - chance(day, 'lov', b.id)), easy = pool.find(j => j.nebezpeci === 1) ?? pool[0], out = easy ? [easy] : [];
  for (const j of pool) if (out.length < data.denne[uroven] && out.filter(q => q.radek === j.radek).length < (j.radek === 'patro' ? 1 + uroven : 1) && !out.includes(j)) out.push(j);
  return out;
}
/** Kořist z nestvůry: totéž, co z ní padá hrdinovi, jen pravděpodobnější kusy. */
export const trophies = job => (monsters.korist[job.kind] ?? []).filter(([id]) => M[id]).map(([id, p, n]) => [id, p, n * Math.max(1, Math.round(job.kusu * .6))]);
/** Co si o surovině slibovat: celé kusy, nebo 0 = jen se štěstím. */
export const hope = job => job.kolik >= 1 ? Math.round(job.kolik) : 0;
/** Co výprava opravdu přinese: [[surovina, kusů], …]. */
export function haul(job, day, result) {
  const roll = salt => chance(day, job.id, salt);
  if (job.druh === 'nestvura') return result === 'skvele' || result === 'dobre' ? trophies(job).filter(([id, p]) => roll(id) < (result === 'skvele' ? p + .3 : p)).map(([id, , n]) => [id, n]) : [];
  if (result === 'krev') return []; const lucky = result === 'skvele', cheap = () => { const site = siteOf(job.misto), low = stuffAt(site).find(q => M[q.surovina].druh === M[job.surovina].druh && q.surovina !== job.surovina && q.narok < job.narok && q.kolik >= 1); return low ? [[low.surovina, Math.max(1, Math.round(low.kolik * .6))]] : []; };
  if (result === 'zle') return job.kolik >= 3 ? [[job.surovina, Math.floor(job.kolik * .3)]] : [];
  if (job.kolik < 1 && !lucky && roll('nalez') > job.kolik) return cheap();
  return [[job.surovina, Math.max(1, Math.round(job.kolik * (lucky ? 1.4 : 1)))]];
}
export const describe = job => job.druh === 'nestvura' ? job.nazev : (hope(job) ? D.asi : D.mozna).replace('{n}', hope(job)).replace('{co}', lower(job.nazev));
export const nameOf = id => M[id] ? lower(M[id].nazev) : id;
