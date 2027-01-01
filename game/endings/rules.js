// Pravidla konců podle přání: co je k finále potřeba, v jakém je stavu a co po něm zůstane. Nic nekreslí a nezná ostatní systémy.
// Stav je v run.today.flags.finale, smrt ho tedy vrátí na ráno. Jak přidat konec: design/konce-rozhrani.md.
import slava from '../../design/konec-slava.json' with { type: 'json' };
import podsveti from '../../design/konec-podsveti.json' with { type: 'json' };
import bohatstvi from '../../design/konec-bohatstvi.json' with { type: 'json' };
import panstvi from '../../design/konec-panstvi.json' with { type: 'json' };
import dilo from '../../design/konec-dilo.json' with { type: 'json' };
import { check } from '../../ui/src/dialogue.js';
import pravda from '../../design/konec-pravda.json' with { type: 'json' };

/** Data všech postavených konců podle přání ze strouhy. */
export const DATA = {
  jilec: slava,
  kostka: podsveti,
  strep: pravda,
  gros: bohatstvi,
  klic: panstvi,
  hrebik: dilo,
};
export const dataOf = run => DATA[run?.keep.wish] ?? null;
/** { kroky: { id: den }, stav: '' | 'otevreno' | 'hotovo', jak, den, jmeno }. Kdo změní přání (ukázky), začíná znovu. */
export function stateOf(run) {
  const { flags } = run.today, wish = run.keep.wish; if (flags.finale?.prani !== wish) flags.finale = { prani: wish, kroky: {}, stav: '' };
  return flags.finale;
}
const needed = d => d.treba ?? d.kroky.length;
/** Kroky s tím, jestli jsou hotové. Jednou splněný krok už se neztratí. */
export const stepsOf = run => { const d = dataOf(run); if (!d) return []; const s = stateOf(run); return d.kroky.map(k => ({ ...k, hotovo: k.id in s.kroky })); };
export const doneCount = run => stepsOf(run).filter(k => k.hotovo).length;
/**
 * Zapíše, co se od minula splnilo. facts = proměnné jako v rozhovorech.
 * Vrací nejvýš jeden nový krok najednou, { krok, cin } (cin = který z činů za něj mohl), ať se hlášky neperou.
 */
export function advance(run, facts) {
  const d = dataOf(run); if (!d) return null; const s = stateOf(run); if (s.stav === 'hotovo') return null;
  for (const krok of d.kroky) { if (krok.id in s.kroky) continue; const cin = krok.ciny.find(c => check(c.kdyz, facts)); if (cin) { s.kroky[krok.id] = run.today.day; return { krok, cin }; } }
  return null;
}
/** Je splněno dost a finále ještě nikdo neohlásil? */
export const ripe = run => { const d = dataOf(run); return Boolean(d) && stateOf(run).stav === '' && doneCount(run) >= needed(d); };
export function openUp(run) { stateOf(run).stav = 'otevreno'; run.keep.finale = { ...run.keep.finale, vi: true }; }
export const isOpen = run => Boolean(dataOf(run)) && stateOf(run).stav === 'otevreno';
export const isDone = run => Boolean(dataOf(run)) && stateOf(run).stav === 'hotovo';
/** Uzavře finále. jak = klíč do data.konce. */
export function close(run, jak, more = {}) { if (!dataOf(run)?.konce[jak]) throw new Error(`neznámý konec „${jak}“`); Object.assign(stateOf(run), more, { stav: 'hotovo', jak, den: run.today.day }); }
/** Co po finále zbylo: { nazev, bonus, prezdivka, prani } z data.konce[jak], nebo null. */
export const legacyOf = run => run && isDone(run) ? dataOf(run).konce[stateOf(run).jak] : null;
/** Přezdívka po finále, nebo null. `{jmeno}` = ta, kterou měl hrdina ve chvíli, kdy se to stalo. */
export const nameAfter = run => legacyOf(run)?.prezdivka?.replace('{jmeno}', stateOf(run).jmeno ?? '') || null;

/** Proměnné do rozhovorů, na stránku Co dál a k řečem na ulici. */
export function varsOf(run) {
  const d = dataOf(run); if (!d) return { konec_stav: '', konec_n: 0 };
  const s = stateOf(run), left = stepsOf(run).filter(k => !k.hotovo), n = doneCount(run), open = s.stav === 'otevreno';
  return { konec_stav: s.stav, konec_jak: s.jak ?? '', konec_n: n, konec_z: needed(d), ...Object.fromEntries(stepsOf(run).map(k => [`konec_${k.id}`, k.hotovo])),
    konec_cil: s.stav === 'hotovo' ? '' : open ? d.cil.otevreno : d.cil.cesta.replace('{n}', n).replace('{z}', needed(d)), konec_rada: !s.stav && left[0]?.rada || '', konec_rada2: !s.stav && left[1]?.rada || '' };
}
/** Úkoly na magickou mapu: otevřené finále jako úkol, zbývající kroky jako nabídka. */
export function questsFor(run) {
  const d = dataOf(run); if (!d || isDone(run)) return [];
  if (isOpen(run)) return [{ id: 'finale', druh: 'ukol', nazev: d.nazev, text: d.cil.otevreno, ...d.finale }];
  return stepsOf(run).filter(k => !k.hotovo && k.place).slice(0, 3).map(k => ({ id: k.id, druh: 'nabidka', nazev: k.nazev, text: k.rada, place: k.place, x: k.x }));
}
