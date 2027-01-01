// Co má hrdina v hlavě: řádky na stránku „Co dál“ v pauze. Texty a podmínky jsou v design/co-dal.json, tady jen čísla k nim.
import data from '../design/co-dal.json' with { type: 'json' };
import vydelky from '../design/vydelky.json' with { type: 'json' };
import { inForm } from '../art/look.js';
import { check } from '../ui/src/dialogue.js';
import { treePoints } from './tree.js';
import { CITY } from './city/places.js';
import { debtOf } from './work/dice.js';
import { inflect } from './work/place.js';

const QUARTERS = Object.keys(CITY).filter(id => id !== 'kolbiste'), MOST = 7;
const count = (n, one, few, many) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;

/** Co se o hrdinovi dá říct v podmínkách a textech: vars = story.vars() a k nim počty. Čte to i mapa úkolů. */
export function factsOf(run, vars) {
  const { today, keep } = run, f = today.flags, points = today.points ?? 0, done = vars.kusu ?? 0, debt = debtOf(today, vydelky.herna);
  return { mapa_n: 0, ...vars, stav: f.stage ?? 'ulicka', body: points, uzly_tela: treePoints(run), volne_body: count(points, 'volný bod', 'volné body', 'volných bodů'), balicek: f.balicek ?? '', dluh: debt, dluh_text: inflect(debt),
    kusu: done, kusu_text: `${done} ze 3`, vpusten: Boolean(f.vpusten), hromek: Boolean(f.hromek), kladivo: Boolean(f.hromkovo_kladivo), mistr_n: today.prace?.mistr?.length ?? 0, kouzlo: Boolean(keep.magie),
    ctvrti_n: (keep.mapa?.seen ?? []).filter(id => QUARTERS.includes(id)).length };
}
/** Vrací [{ text, sub }], nejdůležitější první. */
export function aimsOf(run, vars) {
  const all = factsOf(run, vars), { keep } = run;
  return data.radky.filter(r => check(r.kdyz, all)).slice(0, MOST).map(r => ({ sub: Boolean(r.pod), text: inForm(r.text.replace(/\{(\w+)\}/g, (_, k) => all[k] ?? ''), keep.look?.form) }));
}
