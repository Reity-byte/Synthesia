// Klikovy propadlé zástavy: co dnes visí na háčcích, za kolik a co se s tím stane. Čistá pravidla bez kreslení.
// Nabídka závisí jen na dni a na tom, co si hrdina už koupil, takže po návratu ze smrti visí na háčcích totéž.
import data from '../../design/klika.json' with { type: 'json' };
import { MATERIALS, addItem, addMaterial, equip, equipped, TYPES, priceOf } from '../items/bag.js';
import { finished, worthCoins } from '../items/plan.js';

const hash = (day, salt) => { let h = Math.imul(day + 1, 374761393) ^ Math.imul(salt + 1, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const shopOf = today => (today.klika ??= { prodano: [] });

/** Kolik grošů je v měšci vidět zvenku. Dvojité dno schová půlku před každým, kdo hrdinu obírá. */
export const visibleCoins = today => today.flags.dvoji_dno ? Math.ceil(today.coins * data.mesec.vidi) : today.coins;
/** Pro rozhovory: má hrdina dost, aby mu Klika něco ukázal, a už mu to někdy ukázal? */
export const pledgeVars = ({ today }) => ({ klika_zna: Boolean(today.flags.klika), klika_ma: Boolean(today.flags.klika) || today.coins >= data.od });

/** Co je dnes ve schránce. Den se opakuje stejně, takže po smrti to hrdina ví. */
export function boxOf(day) {
  const list = data.schranka.obsah; let n = hash(day, 9) % list.reduce((sum, c) => sum + c.vaha, 0);
  return list.find(c => (n -= c.vaha) < 0);
}

/** Dnešní nabídka: šest háčků, prázdný je null. První otevření dne ji zapíše. */
export function stockOf(run) {
  const { today } = run, shop = shopOf(today), { day } = today; if (shop.den === day) return shop.veci;
  const pick = (list, salt, free = () => true) => { const pool = list.filter(p => p.den <= day && free(p)); return pool.length ? pool[hash(day, salt) % pool.length].id : null; }, fresh = p => !shop.prodano.includes(p.id);
  const trinket = pick(data.ozdoby, 3), gear = [['zbran', pick(data.zbrane, 1, fresh)], ['zbroj', pick(data.zbroje, 2, fresh)]];
  shop.den = day; shop.veci = [...gear, ['ozdoba', trinket], ['schranka', 'schranka'], ['surovina', pick(data.suroviny, 4)], ['mesec', today.flags.dvoji_dno ? null : 'mesec']].map(([druh, id]) => id && { druh, id });
  return shop.veci;
}

const LISTS = { zbran: data.zbrane, zbroj: data.zbroje, ozdoba: data.ozdoby, surovina: data.suroviny };
/** Všechno, co je o věci na háčku potřeba vědět: { nazev, cena, pribeh, popis, kus?, surovina?, n } */
export function detail({ druh, id }, day) {
  if (druh === 'mesec') return { ...data.mesec };
  if (druh === 'schranka') return { ...data.schranka, pribeh: data.schranka.pribehy[hash(day, 8) % data.schranka.pribehy.length] };
  const p = LISTS[druh].find(q => q.id === id);
  if (druh === 'zbran' || druh === 'zbroj') { const kus = finished({ typ: p.typ, dily: { ozdoba: null, latka: null, ...p.dily } }, p.kvalita, { day: 1 }); return { nazev: kus.jmeno, cena: worthCoins(kus) * data.nasobek, pribeh: p.pribeh, kus }; }
  const n = p.n ?? 1, m = MATERIALS[id]; return { nazev: n > 1 ? `${m.nazev}, ${n} ks` : m.nazev, cena: priceOf(id) * n * data.nasobek, pribeh: p.pribeh, popis: m.popis, surovina: id, n };
}

/** Koupí věc z háčku. Vrací { chybi } | { kus, oblek } | { obsah } | {}. Peníze strhne volající přes pay(). */
export function buy(run, slot, pay) {
  const { today } = run, thing = stockOf(run)[slot]; if (!thing) return null;
  const d = detail(thing, today.day); if (today.coins < d.cena) return { chybi: d.cena - today.coins };
  pay(-d.cena); shopOf(today).veci[slot] = null;
  if (d.kus) { shopOf(today).prodano.push(thing.id); const kus = addItem(run, d.kus), oblek = !equipped(run, TYPES[kus.typ].misto); if (oblek) equip(run, kus.id); return { kus, oblek }; }
  if (d.surovina) { addMaterial(run, d.surovina, d.n); return { surovina: d.surovina }; }
  if (thing.druh === 'mesec') { today.flags.dvoji_dno = true; return { mesec: true }; }
  return { obsah: boxOf(today.day) };
}
/** Vyplatí obsah otevřené schránky a zapamatuje si ho i pro návrat ze smrti. */
export function takeBox(run, obsah, pay) {
  if (obsah.mince) pay(obsah.mince); if (obsah.surovina) addMaterial(run, obsah.surovina, obsah.n ?? 1);
  run.keep.schranka = { den: run.today.day, smrt: run.deaths };
}
/** Otevřel ji hrdina už v některém dřívějším pokusu o tenhle den? Pak ví, co v ní je. */
export const recallBox = run => run.keep.schranka?.den === run.today.day && run.keep.schranka.smrt < run.deaths ? boxOf(run.today.day) : null;
