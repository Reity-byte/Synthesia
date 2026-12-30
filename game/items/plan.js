// Návrh kusu a jeho výsledek: čistá pravidla bez kreslení. Návrh je myšlenka, proto leží v run.keep a smrt ho nevezme.
import data from '../../design/predmety.json' with { type: 'json' };
import { MATERIALS, RARITIES, TYPES, addItem, countOf, shapeOf, takeMaterial } from './bag.js';

export const SIGNS = data.znaky, MASTERWORKS = data.mistrovskych_kusu;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = v => Math.round(v * 1000) / 1000;
/** Přídavné jméno v rodě: 'Stříbrn' + f → 'Stříbrná', 'Noční' zůstane. */
export const inGender = (stem, rod) => stem.endsWith('í') ? stem : stem + { m: 'ý', f: 'á', n: 'é' }[rod];

/** Co se smí dát na díl; null = nic, jen u nepovinných. */
export function optionsFor(typ, part) {
  const { druh, volitelne } = TYPES[typ].dily[part], ids = Object.keys(MATERIALS).filter(id => druh.includes(MATERIALS[id].druh)).sort((a, b) => MATERIALS[a].stupen - MATERIALS[b].stupen);
  return volitelne ? [null, ...ids] : ids;
}
/** Návrh daného typu. Co z minulého návrhu sedí, zůstane. */
export function planFor(typ, before = null) {
  const main = before?.dily.cepel ?? before?.dily.plat, dily = {};
  for (const part of Object.keys(TYPES[typ].dily)) { const list = optionsFor(typ, part), old = before?.dily[part] ?? (part === 'cepel' || part === 'plat' ? main : part === 'podsivka' ? before?.dily.omotka : null); dily[part] = list.includes(old) ? old : list.find(id => id && MATERIALS[id].hromek && !TYPES[typ].dily[part].volitelne) ?? list[0]; }
  return { typ, tvar: before?.typ === typ ? before.tvar ?? null : null, dily };
}
/** Uložený návrh, pokud se dá použít, jinak meč z toho, co má Hromek. */
export function planOf(run) {
  const p = run.keep.navrh; if (!p || !Object.hasOwn(TYPES, p.typ)) return planFor('mec');
  const ok = Object.keys(TYPES[p.typ].dily).every(part => optionsFor(p.typ, part).includes(p.dily?.[part] ?? null)); return ok ? { typ: p.typ, tvar: Object.hasOwn(TYPES[p.typ].tvary, p.tvar ?? '') ? p.tvar : null, dily: { ...p.dily } } : planFor(p.typ);
}
/** Kolik čeho návrh spotřebuje: { id: n } */
export function needs({ typ, dily }) { const sum = {}; for (const [part, { kolik }] of Object.entries(TYPES[typ].dily)) if (dily[part]) sum[dily[part]] = (sum[dily[part]] ?? 0) + kolik; return sum; }
/** Co ještě chybí: [{ id, mam, treba }]. Bez návrhu prázdné. */
export function missing(run, plan = run.keep.navrh ? planOf(run) : null) {
  if (!plan) return []; return Object.entries(needs(plan)).map(([id, treba]) => ({ id, mam: countOf(run, id), treba })).filter(m => m.mam < m.treba);
}

/** Skóre materiálu, 0,85 (samé základní) až asi 5,2. pure = průměrná jakost 1..3. */
export const worth = ({ typ, dily }, pure = 2) => Object.entries(TYPES[typ].dily).reduce((n, [part, { vaha }]) => n + (dily[part] ? MATERIALS[dily[part]].stupen * vaha : 0), 0) + (pure - 2) * .2;
/** Co přidá nebo ubere ruka: šmejd -0,6, dobrá práce kolem 0 až 0,4, mistrovský kus 0,5 až 0,7. */
export const handBonus = q => q >= .9 ? .5 + (q - .9) * 2 : q >= .68 ? (q - .68) / .22 * .4 : -.6 * clamp((.68 - q) / .3, 0, 1);
export const rarityAt = score => RARITIES.findLast(r => score + 1e-9 >= r.od);
/** Co z návrhu nejspíš vyjde: [s dobrou rukou, s mistrovskou]. */
export const forecast = (plan, pure = 2) => [rarityAt(worth(plan, pure) + handBonus(.8)), rarityAt(worth(plan, pure) + handBonus(.97))];

const SOURCE = ['ozdoba', 'cepel', 'plat'];
const SPOKEN = { dyky: 'dýky', obourucak: 'obouručák' };
/** Rod kusu: tvar může mít vlastní jméno i rod (kopí, ale trojzubec). */
const gender = item => shapeOf(item).rod ?? (item.typ === 'dyky' ? 'pl' : TYPES[item.typ].rod);
const adjective = (stem, item) => gender(item) === 'pl' ? stem.endsWith('í') ? stem : `${stem}é` : inGender(stem, gender(item));
export const nameOf = item => `${adjective(MATERIALS[SOURCE.map(s => item.dily[s]).find(Boolean)].prid, item)} ${shapeOf(item).jmeno ?? SPOKEN[item.typ] ?? TYPES[item.typ].nazev.toLowerCase()}`;
/** 'Epická', 'Obyčejný' podle rodu věci. */
export const rarityName = (rarity, item) => adjective(rarity.nazev, item);
/** „Vzácný, prokletý“ v rodě kusu. */
export const kindName = (rarity, item) => rarityName(rarity, item) + (item.znak ? `, ${adjective(item.znak === 'cursed' ? 'proklet' : 'posvěcen', item)}` : '');

/** Vlastnost prokletého nebo svatého kusu. Závisí na návrhu a dni, takže se po návratu ze smrti opakuje. */
function signFor(plan, day) {
  const source = Object.values(plan.dily).map(id => MATERIALS[id]).find(m => m?.znak); if (!source) return { znak: null, vlastnost: null }; const { znak } = source;
  let h = day * 7; for (const c of plan.typ + (plan.tvar ?? '') + Object.values(plan.dily).join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const list = source.vlastnosti; return { znak, vlastnost: list[h % list.length] };      // každá surovina umí jen některé
}
/** Co se z prokletí nebo požehnání dá čekat, když se kus ukuje z téhle suroviny. */
export const traitsFrom = id => (MATERIALS[id]?.vlastnosti ?? []).map(v => SIGNS[MATERIALS[id].znak].moznosti.find(m => m.id === v));
export const traitOf = item => item?.znak ? SIGNS[item.znak].moznosti.find(m => m.id === item.vlastnost) ?? null : null;

/** Hotový kus z návrhu a kvality 0..1. Nic neukládá. */
export function finished(plan, quality, { pure = 2, day = 1 } = {}) {
  const { typ, dily } = plan, type = TYPES[typ], weapon = type.misto === 'zbran', rarita = rarityAt(worth(plan, pure) + handBonus(quality)), sign = signFor(plan, day), staty = {};
  const add = (k, v) => { if (v) staty[k] = (staty[k] ?? 0) + v; };
  if (weapon) add('poskozeni', rarita.sila - 1 + (quality - .7) * .2);
  else for (const [k, v] of Object.entries(type.staty)) add(k, v * rarita.sila * (.8 + quality * .25));
  for (const id of Object.values(dily)) for (const [k, v] of Object.entries(MATERIALS[id]?.staty ?? {})) if (weapon || k === 'zdravi') add(k, v); else if (k !== 'rychlost') add('zdravi', v * 50);   // co zbraň přidá na síle, zbroj přidá na výdrži
  for (const [k, v] of Object.entries(shapeOf(plan).staty ?? {})) add(k, v);
  const trait = traitOf(sign); if (trait) { for (const [k, v] of Object.entries(trait.staty)) add(k, v); add('vysati', trait.vysati); if (trait.proti_nestvuram) staty.proti_nestvuram = trait.proti_nestvuram; }
  for (const k in staty) staty[k] = k === 'zdravi' ? Math.round(staty[k]) : round(staty[k]);
  const aura = rarita.aura ? MATERIALS[SOURCE.map(s => dily[s]).find(id => id && MATERIALS[id].aura)]?.aura ?? 'duch' : null;
  return { typ, ...(plan.tvar && plan.tvar !== 'zaklad' ? { tvar: plan.tvar } : {}), jmeno: nameOf(plan), rarita: rarita.id, kvalita: round(quality), ...sign, dily: { ...dily }, aura, staty };
}
/** Vezme suroviny z batohu (nejlepší první) a vrátí jejich průměrnou jakost; null = něco chybí a nic se nevzalo. */
export function gather(run, plan) {
  if (missing(run, plan).length) return null;
  const took = Object.entries(needs(plan)).flatMap(([id, n]) => takeMaterial(run, id, n, { best: true })); return took.reduce((a, b) => a + b, 0) / took.length;
}
export const make = (run, plan, quality, pure) => addItem(run, finished(plan, quality, { pure, day: run.today.day }));
/** Kolik za kus dá Hromek. */
export const worthCoins = item => Math.max(1, Math.round(TYPES[item.typ].cena * RARITIES.find(r => r.id === item.rarita).cena * (.6 + item.kvalita * .5) * data.vykup));

const pct = v => `${v > 0 ? '+' : '–'}${Math.abs(Math.round(v * 100))} %`;
const SAY = { poskozeni: v => `síla ${pct(v)}`, rychlost: v => `rychlost ${pct(v)}`, otres: v => `otřes ${pct(v)}`, kryt: v => `kryt ${pct(v)}`, zdravi: v => `zdraví ${v > 0 ? '+' : '–'}${Math.abs(v)}`, vysati: v => `vrací ${Math.round(v * 100)} % ran`, proti_nestvuram: v => `na nestvůry ${pct(v - 1)}` };
/** Vlastnosti slovy: ['síla +38 %', ...], ty špatné na konci. */
export const statLines = staty => Object.entries(staty).filter(([k, v]) => SAY[k] && (k === 'zdravi' ? v : Math.abs(v) >= .005)).sort((a, b) => (b[1] > 0) - (a[1] > 0)).map(([k, v]) => ({ text: SAY[k](v), good: v > 0 }));
