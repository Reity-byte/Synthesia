// Rozhovory cechu: z textů v design/cech.json a z toho, jak na tom kdo je, postaví uzly pro obrazovku rozhovoru.
import data from '../../design/cech.json' with { type: 'json' };
import LOV from '../../design/lovy.json' with { type: 'json' };
import CIZI from '../../design/cechy.json' with { type: 'json' };
import { inForm } from '../../art/look.js';
import { nameOf, siteOf } from './hunts.js';
import { inflect } from '../work/place.js';
import { PEOPLE, RANKS, jobOf, canAfford, excuse, guildOf, hireCost, isHurt, loyal, member, room, wageOf, wages, wishOf } from './rules.js';

const R = data.rozhovor, H = data.hlasky;
export const first = id => PEOPLE[id].jmeno.replace(/^Sestra /, '').split(' ')[0];
/** Tvary podle rodu člověka cechu: zraněn{a}, odeš{la}. */
export const suited = (text, id) => { const f = PEOPLE[id]?.rod === 'f'; return text.replace(/\{a\}/g, f ? 'a' : '').replace(/\{la\}/g, f ? 'la' : 'el'); };
export const put = (text, v) => text.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const deep = (nodes, fn) => Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, { ...n, radky: n.radky.map(r => ({ ...r, kdo: fn(r.kdo), text: fn(r.text) })), ...(n.volby ? { volby: n.volby.map(c => ({ ...c, text: fn(c.text) })) } : {}) }]));
const line = (kdo, text) => ({ kdo, text }), end = '@cech_nic';

/** Vydra a zakládání. */
export function vydraNodes(run) {
  const g = guildOf(run), next = g && RANKS[g.uroven + 1], v = !g ? {} : {
    nazev: g.jmeno, mzdy: inflect(g.mzdy), dluh: inflect(g.dluh), uroven: RANKS[g.uroven].nazev,
    stav: put(H.stav, { n: g.lide.length, max: RANKS[g.uroven].lidi, denne: inflect(wages(g)) }) + (g.mzdy ? put(H.stav_dluzis, { mzdy: inflect(g.mzdy) }) : ''),
    dal: next ? put(H.dal, { povest: g.povest, chce: next.povest, verni: loyal(g), trebaverni: next.verni }) : '' };
  const nodes = deep(data.dialogy, s => put(s, v)); delete nodes['cech.lavice.nic'];     // ta patří lidem na lavici
  if (g?.venku.some(t => t.navrat.den === run.today.day)) nodes['cech.vydra.rec'].volby.splice(-1, 0, { text: data.volby_vydry.cekat, do: '@cech_cekat' });
  return nodes;
}
export const vydraVars = run => { const g = guildOf(run), c = run.today.coins; return { grose: c, cech_mzdy: g?.mzdy ?? 0, cech_ma_mzdy: c >= (g?.mzdy ?? 0), cech_dluh: g?.dluh ?? 0, cech_ma_dluh: c >= (g?.dluh ?? 0), cech_uroven: g?.uroven ?? 0 }; };

/** Člověk na lavici před cechem. */
export function benchNodes(run, id) {
  const p = PEOPLE[id], g = guildOf(run), say = s => suited(s, id);
  if (!g) return deep({ start: data.dialogy['cech.lavice.nic'] }, s => put(s, { kdo: id, uvod: p.uvod }));
  const cost = hireCost(p), hire = put(R.najmout, { cena: inflect(cost), mzda: inflect(p.mzda + g.uroven * 2) });
  const volby = [{ text: hire, do: `@cech_najmi_${id}`, ok: room(g) > 0 && run.today.coins >= cost }, { text: R.volby.umi, do: 'umi', ok: true }, { text: room(g) < 1 ? R.plno : R.nemam, do: end, ok: room(g) < 1 || run.today.coins < cost }, { text: R.rozmyslim, do: end, ok: room(g) > 0 && run.today.coins >= cost }].filter(c => c.ok).map(({ ok, ...c }) => c);
  return { start: { radky: [line(id, say(p.uvod))], volby }, umi: { radky: [line(id, say(p.umi_rec)), line('mysl', `${first(id)}: ${skills(p.umi)}.`)], volby: volby.filter(c => c.do !== 'umi') }, prijat: { radky: [line(id, say(R.prijat))], do: end } };
}
export const skills = umi => Object.entries(data.obory).map(([k, name]) => `${name} ${Math.floor(umi[k])}`).join(', ');

/** Člen cechu doma. */
export function memberNodes(run, id) {
  const g = guildOf(run), m = member(g, id), p = PEOPLE[id], say = s => suited(s, id), why = excuse(run, id), wish = wishOf(run, id), { day } = run.today;
  const hello = isHurt(m, day) ? put(R.zraneni, { den: m.zranen }) : why === 'nezaplaceno' ? R.nezaplaceno : m.nalada < 30 ? p.zle : p.doma, thing = ['penize', 'surovina', 'kus'].includes(p.prani.druh);
  const volby = [
    !m.splneno && { text: R.volby.chce, do: 'chce' }, g.spolu === id ? { text: R.volby.zpatky, do: '@cech_doma' } : !why && p.zbran && { text: R.volby.ven, do: 'ven' }, { text: R.volby.pryc, do: 'pryc' }, { text: R.volby.nic, do: end }].filter(Boolean);
  return {
    start: { radky: [line(id, say(m.splneno && m.nalada > 90 && !why ? R.verny : hello))], volby },
    chce: { radky: [line(id, say(p.prani_rec)), ...wish.kolik ? [line('mysl', put(R.kolik, { kolik: wish.kolik }))] : []], ...wish.splni ? { volby: [{ text: thing ? R.volby.dam : R.volby.mas, do: `@cech_splni_${id}` }, { text: R.rozmyslim, do: end }] } : { do: end } },
    splneno: { radky: [line(id, say(p.splneno))], do: end }, ven: { radky: [line(id, say(p.venku))], do: `@cech_ven_${id}` },
    pryc: { radky: [line(id, say(R.pryc))], volby: [{ text: R.pryc_volby[0], do: 'zustan' }, { text: R.pryc_volby[1], do: `@cech_pryc_${id}` }] }, zustan: { radky: [line(id, R.zustan)], do: end },
  };
}
/** Událost dne: volby, na které hrdina nemá, se neukážou. */
export function eventNodes(run, e) {
  const u = data.udalosti[e.id], g = guildOf(run), who = e.a ?? e.p, f = PEOPLE[who]?.rod === 'f', v = { a: e.a, b: e.b, a_jmeno: e.a && first(e.a), b_jmeno: e.b && first(e.b), p_jmeno: e.p && first(e.p), p_a: f ? 'a' : '', a_mel: f ? 'měla' : 'měl', a_sam: f ? 'sama' : 'sám', nazev: g.jmeno };
  return deep({ start: { radky: u.radky, volby: u.volby.map((c, n) => ({ text: c.text, do: `@cech_volba_${n}`, c })).filter(q => canAfford(run, q.c)).map(({ c, ...q }) => q) } }, s => s && put(s, v));
}
/** Co se napíše o návratu: [věty]. */
export function reportText(run, z) {
  const T = data.zpravy, L = LOV.zpravy, one = (s, id) => suited(put(s, { kdo: first(id) }), id);
  if (z.druh === 'odchod') return [one(T.odchod, z.lide[0])];
  if (z.druh === 'predbehli') return [put(CIZI.zpravy.predbehli, { nazev: guildOf(run).jmeno, koho: CIZI.koho[z.kdo], grose: inflect(z.grose) })];
  const job = jobOf(z.job), got = (z.korist ?? []).map(([id, n]) => `${n}× ${nameOf(id)}`).join(', '), stuff = job.druh === 'surovina', home = z.grose ? `Domů: ${inflect(z.grose)}.` : '';
  const head = stuff ? inForm(put(L[z.vysledek], { misto: siteOf(job.misto).jmeno, korist: got ? `Domů: ${got}.` : L.nic })) : put(T[z.vysledek], { zakazka: job.nazev, grose: home, korist: got ? ` ${home ? 'A' : 'Domů:'} ${got}.` : '' });
  return [head.trim(), z.zabrano && put(z.prvni ? L.zabrano : L.prohrano, { kdo: CIZI.cechy[z.zabrano].jmeno }), z.zranen && one(T.zranen, z.zranen), z.padl && one(T.padl, z.padl), z.vada && z.grose && T.zmizelo].filter(Boolean);
}
