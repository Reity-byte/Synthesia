// Kniha vysvětlivek: co všechno ve hře je a k čemu to je. Suroviny, výrobu, soupeře, lov, místa i cech čte přímo z jejich dat,
// takže nová věc se v ní objeví sama. Slova navíc jsou v design/kniha.json, kreslí ji ui/src/book.js.
import text from '../design/kniha.json' with { type: 'json' };
import predmety from '../design/predmety.json' with { type: 'json' };
import nestvury from '../design/nestvury.json' with { type: 'json' };
import kult from '../design/kult.json' with { type: 'json' };
import sber from '../design/sber.json' with { type: 'json' };
import ucitele from '../design/ucitele.json' with { type: 'json' };
import cech from '../design/cech.json' with { type: 'json' };
import arena from '../design/arena.json' with { type: 'json' };
import vyzvy from '../design/vyzvy.json' with { type: 'json' };
import navic from '../design/mesto-navic.json' with { type: 'json' };
import dary from '../design/dary.json' with { type: 'json' };
import hra from '../design/prvni-cast.json' with { type: 'json' };
import { ENEMIES } from '../core/data/enemies.js';
import { SPELLS } from '../core/data/spells.js';
import { TEACHER_ENEMIES } from '../core/data/teachers.js';
import { FOES, drawFoe } from '../art/foes.js';
import { inForm } from '../art/look.js';
import { itemPix, materialPix } from './items/art.js';
import { MATERIALS, RARITIES, TYPES, countOf, priceOf } from './items/bag.js';
import { statLines, traitsFrom } from './items/plan.js';
import { NODES } from './wilds/places.js';
import { MINES } from './wilds/depths.js';
import { inflect } from './work/place.js';

const S = text.slova, up = s => s && s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1), join = list => [...new Set(list.filter(Boolean))].join(', ');
const row = (label, value) => value ? { label, text: String(value) } : null, stats = staty => statLines(staty ?? {}).map(s => s.text).join(', ');
const XP = { ...hra.xp, ...vyzvy.xp, ...nestvury.xp, ...navic.jama?.xp, ...arena.xp, kanec: sber.zver.kanec?.xp }, times = n => Math.round(n * (hra.xp.nasobek ?? 1));
const entry = (id, name, body, more) => ({ id, name: inForm(name), body: body.flat().filter(Boolean).map(b => typeof b === 'string' ? { text: inForm(b) } : { ...b, text: inForm(b.text) }), ...more });
const plain = list => list.map(a => entry(a.id, a.nazev, a.text));
const placed = (table, id) => Object.entries(table).filter(([, list]) => list.some(q => (Array.isArray(q) ? q[0] : q) === id)).map(([place]) => NODES[place]?.name);
/** Ve kterých patrech dolů žíla bývá. Poklady leží jen za strážcem. */
const below = id => [...Object.entries(sber.hlubiny).flatMap(([dul, list]) => list.filter(q => q[0] === id).map(([, a, b]) => `${MINES[dul].name} ${a}. až ${b}. patro`)), ...Object.entries(sber.poklady).flatMap(([n, by]) => Object.entries(by).filter(([, list]) => list.includes(id)).map(([dul]) => `${MINES[dul].name} za strážcem v ${n}. patře`))];
const POVAHA = { zar: ' Je horká: když mineš, popálí.', blesk: ' Když mineš, kopne.', krehka: ' Je křehká: silná rána ji rozdrtí.', tah: ' Přitahuje krumpáč jinam, než míříš.' };
const regrow = z => z.obnovi ?? sber.obnovi;
const pixel = (pix, k) => ({ w: pix.w * k, h: pix.h * k, paint(put) { for (let y = 0; y < pix.h * k; y++) for (let x = 0; x < pix.w * k; x++) { const c = pix.d[(y / k | 0) * pix.w + (x / k | 0)]; if (c) put(x, y, c); } } });

/** Podobizna soupeře: ořízne prázdno kolem postavy. Koho neumí nakreslit, ten prostě obrázek nemá. */
const faces = new Map();
function portrait(kind) {
  if (faces.has(kind)) return faces.get(kind); let pic = null;
  if (FOES.includes(kind)) try {
    const e = ENEMIES[kind] ?? {}, { buf } = drawFoe(kind, { kind, anim: 'idle', t: .4, phase: null, progress: 0, look: 1, facing: 1, stride: 0, w: e.w, h: e.h, vx: 0, hp: 1, onGround: true }), d = buf.d.slice(); let x0 = buf.w, x1 = 0, y0 = buf.h, y1 = 0;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) if (d[y * buf.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 >= x0) pic = { w: x1 - x0 + 1, h: y1 - y0 + 1, paint(put) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[y * buf.w + x]) put(x - x0, y - y0, d[y * buf.w + x]); } };
  } catch { /* bez obrázku */ }
  faces.set(kind, pic); return pic;
}

const BUILD = {
  jak: () => plain(text.jak),
  cisla() {
    const more = { rarita: () => RARITIES.map(r => ({ label: `${r.nazev}${r.nazev.endsWith('í') ? '' : 'ý'}`, text: `${r.sila > 1 ? `síla +${Math.round(r.sila * 100 - 100)} %` : 'bez přídavku'}${r.aura ? ', aura' : ''}` })),
      proklete: () => signs('cursed'), svate: () => signs('holy'), vlohy: () => Object.values(dary.stupne).map((s, i) => row(up(s.nazev), join(dary.dary.filter(d => d.stupen === i + 1).map(d => low(d.nazev))))) };
    const signs = id => predmety.znaky[id].moznosti.map(m => row(m.nazev, inForm(m.text)));
    return text.cisla.map(a => entry(a.id, a.nazev, [a.text, more[a.id]?.() ?? []]));
  },
  zbrane() {
    const teacher = id => ucitele.styly[id]?.[1], look = { cepel: 'ruda_zelezo', rukojet: 'drevo_dub', omotka: 'kuze_srnec', plat: 'ruda_zelezo', podsivka: 'kuze_srnec' };
    const [name, ...hands] = text.zbrane.pesti;
    return [entry('pesti', name, [hands, row(S.ucitel, teacher('pesti'))]), ...Object.entries(TYPES).map(([id, t]) => {
      const forms = Object.entries(t.tvary).filter(([k]) => k !== 'zaklad').map(([, f]) => f.nazev.toLowerCase());
      return entry(id, t.nazev, [t.popis, text.zbrane[id] ?? [], row(S.casti, Object.values(t.dily).map(d => `${d.nazev.toLowerCase()}${d.volitelne ? '' : ` ${d.kolik}x`}`).join(', ')), row(S.tvary, forms.join(', ')), row(S.da, stats(t.staty)), row(S.ucitel, teacher(id))],
        { group: t.misto === 'zbran' ? '' : 'Na sebe', pic: pixel(itemPix({ typ: id, dily: Object.fromEntries(Object.keys(t.dily).filter(k => look[k]).map(k => [k, look[k]])) }), 2) }); })];
  },
  suroviny(run) {
    const alloys = Object.fromEntries((predmety.hut?.slitiny ?? []).map(a => [a.id, a]));
    return Object.keys(predmety.druhy).flatMap(druh => Object.entries(MATERIALS).filter(([, m]) => m.druh === druh).sort(([, a], [, b]) => a.stupen - b.stupen).map(([id, m]) => {
      const uses = join(Object.values(TYPES).flatMap(t => Object.values(t.dily)).filter(d => d.druh.includes(m.druh)).map(d => d.nazev.toLowerCase())), from = alloys[id], have = run ? countOf(run, id) : 0;
      return entry(id, m.nazev, [m.popis, row(S.kde, m.kde && up(m.kde)), from && row(S.slitina, Object.entries(from.z).map(([k, n]) => `${n}x ${low(MATERIALS[k].nazev)}`).join(', ')), row(S.da, stats(m.staty)), row(S.aura, m.aura && AURA[m.aura]), ...(m.efekt ? [row(`${m.efekt.nazev}, zbraň`, m.efekt.zbran), row(`${m.efekt.nazev}, zbroj`, m.efekt.zbroj)] : []),
        m.znak && row(m.znak === 'cursed' ? 'Prokleje' : 'Posvětí', join(traitsFrom(id).map(t => t.nazev.toLowerCase())) || 'náhodně'), uses ? row(S.kovani, uses) : S.jenprodej, row(S.cena, inflect(priceOf(id))), row(S.neseno, have && `${have} ks`)], { group: predmety.druhy[druh], pic: pixel(materialPix(id), 2) }); }));
  },
  nepratele() {
    const order = Object.keys(text.nepratele), rank = id => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
    return Object.entries(ENEMIES).filter(([id, e]) => !e.passive && !(id in TEACHER_ENEMIES) && id !== 'brawler').sort(([a], [b]) => rank(a) - rank(b)).map(([id, e]) => {
      const [name, where, ...tips] = text.nepratele[id] ?? [e.name, null], loot = (nestvury.korist[id] ?? kult.korist[id] ?? []).map(([m, p, n]) => `${low(MATERIALS[m]?.nazev ?? m)}${n > 1 ? ` ${n}x` : ''}${p < 1 ? ` (${Math.round(p * 100)} %)` : ''}`);
      return entry(id, name, [row(S.kde, where), tips, row(S.zivot, e.hp), row(S.zkusenosti, XP[id] && times(XP[id])), row(S.padne, join([...loot, e.coins ? inflect(e.coins) : null]))], { pic: portrait(id) }); });
  },
  dary: () => [...plain(text.dary), ...Object.entries(dary.stupne).flatMap(([n, s]) => dary.dary.filter(d => d.stupen === +n).map(d => entry(d.id, d.nazev, [`${up(d.efekt)}.`, row('Vyrůstá v', dary.rody[d.rod].krok), d.chce && 'Ozve se jen tomu, kdo umí kouzlo.'], { group: up(s.nazev) })))],
  kouzla: () => [entry('uzly', text.kouzla.uzly[0], text.kouzla.uzly.slice(1)), ...Object.entries(SPELLS).map(([id, s]) => { const [keys, ...say] = text.kouzla[id] ?? []; return entry(id, s.name, [row('Klávesy', keys), say, row('Stojí', s.tap && s.full ? `${s.tap.cost} ${s.tap.cost > 1 ? 'uzly' : 'uzel'}, celé slovo ${s.full.cost}` : null)]); })],
  lov() {
    const thing = id => ({ pic: MATERIALS[id] ? pixel(materialPix(id), 2) : null }), clock = m => `${Math.floor(m / 60)}`;
    return [...Object.entries(sber.zver).map(([id, z]) => entry(id, z.nazev, [row(S.behaji, join(placed(sber.mista, id)) || (id === 'bilyjelen' ? NODES.les.name : '')), row('Kdy', z.hodiny[1] - z.hodiny[0] >= 1440 ? 've dne i v noci' : `od ${clock(z.hodiny[0])} do ${clock(z.hodiny[1])} hodin`), row(S.sklizen, z.korist.map(([m, n]) => `${low(MATERIALS[m].nazev)} ${n}x`).join(', ')), row(S.nastroj, `${z.minut} minut`), row(S.zkusenosti, times(z.xp))], { group: 'Zvěř', ...thing(z.korist.at(-1)[0]) })),
      ...Object.entries(sber.stromy).map(([id, s]) => entry(id, s.nazev, [row(S.roste, join(placed(sber.zeme, id))), row(S.sklizen, `${low(MATERIALS[s.drevo].nazev)} ${s.kusu}x`), row(S.nastroj, `${s.minut} minut`), row(S.zkusenosti, times(s.xp)), `Nový doroste za ${sber.doroste} dny. Sekni, když se strom kloní od tebe.`], { group: 'Stromy', ...thing(s.drevo) })),
      ...Object.entries(sber.zily).map(([id, z]) => entry(id, z.nazev, [row(S.roste, join([...placed(sber.rudy, id), ...below(id)])), row(S.sklizen, `${low(MATERIALS[z.ruda].nazev)}, nejvýš ${z.kousku}x`), row(S.zkusenosti, `${times(z.xp)} za kus`), `Obnoví se za ${regrow(z)} ${regrow(z) > 4 ? 'dní' : 'dny'}. Kopej tam, kde se skála leskne, a poslouchej strop.${POVAHA[z.povaha] ?? ''}`], { group: 'Žíly', ...thing(z.ruda) }))];
  },
  mista: run => Object.entries(NODES).filter(([, p]) => !(p.patro > 1) && !p.hidden).map(([id, p]) => entry(id, p.dul ? MINES[p.dul].name : p.name, [text.mista[id], row(S.vede, join(p.exits.map(e => NODES[e.to]?.name)))], { group: p.hand ? 'Východ' : p.city ? 'Velké město' : p.dul ? 'Doly' : 'Krajina', mark: run?.keep.mapa?.seen?.includes(id) })),
  lide: () => [...plain(text.lide), ...Object.entries(ucitele.ucitele).map(([id, u]) => entry(id, ucitele.jmena[id], [row(S.kde, NODES[u.misto]?.name), row(S.ucitel, u.styly.length ? join(u.styly.map(s => TYPES[s]?.nazev.toLowerCase() ?? 'holé ruce')) : 'kouzla'), row('Lekce', u.styly.length ? `konec řady ${ucitele.ceny.konec}, úskok ${ucitele.ceny.uskok}, mistrovská ${ucitele.ceny.mistr} grošů` : `kouzla ${ucitele.ceny.koreny} až ${ucitele.ceny.krok} grošů`)], { group: 'Učitelé', pic: portrait(id) }))].map(e => ({ group: '', ...e })),
  cech: () => [...plain(text.cech).map(e => ({ group: '', ...e })), ...cech.urovne.map(u => entry(u.nazev, u.nazev, [row('Místa', `${u.lidi} lidí`), row(S.potreba, join([u.povest && `pověst ${u.povest}`, u.verni && `${u.verni} věrní`]) || 'jen založit')], { group: 'Úrovně' })),
    ...Object.entries(cech.vybaveni).map(([id, v]) => entry(id, v.nazev, [v.popis, row(S.cena, inflect(v.cena))], { group: 'Vybavení' })),
    ...cech.lide.map(p => entry(p.id, p.jmeno, [p.uvod, row('Umí', Object.entries(p.umi).map(([k, n]) => `${cech.obory[k]} ${n}`).join(', ')), row('Mzda', `${inflect(p.mzda)} denně`)], { group: 'Lidé k najmutí' })),
    ...[...cech.zakazky, ...cech.cedule].map(j => entry(`z-${j.id}`, j.nazev, [j.text, row('Chce', cech.obory[j.obor]), row('Nebezpečí', ['žádné', 'malé', 'velké', 'smrtelné'][j.nebezpeci] ?? j.nebezpeci), row('Trvá', `${j.hodin} hodin`), row(S.odmena, inflect(j.plat))], { group: 'Zakázky' }))],
};
const AURA = { duch: 'bledá', mraz: 'ledová', stin: 'stínová', zar: 'žhavá', usvit: 'úsvitu', jed: 'jedovatá', svata: 'svatá', kleta: 'krvavá' };

/** Celá kniha pro tenhle okamžik: [{ id, name, entries: [{ id, name, group, body: [{ label?, text }], pic? }] }]. */
export const bookOf = run => ({ words: S, chapters: text.kapitoly.map(([id, name]) => ({ id, name, entries: BUILD[id](run) })).filter(c => c.entries.length) });
