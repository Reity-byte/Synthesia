// Pravidla války o Pole beze jména: komu se daří, kolik se platí, co o ní hrdina ví a jak může skončit. Nic nekreslí.
// Stav je v run.today.flags.valka, smrt ho tedy vrátí na ráno. Co hrdina ví (důvody, kde se kope), drží run.keep.valka.
import data from '../../design/valka.json' with { type: 'json' };
export const N = data.cisla, SIDES = ['modra', 'seda'], REASONS = 3, WIN = 4;
export const other = side => side === 'modra' ? 'seda' : 'modra', suffix = side => side === 'modra' ? 'm' : 's';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Kam se pole pohne přes noc samo od sebe: podle čísla dne, takže se opakuje stejně. */
export const drift = day => [0, -1, 0, 1, 0, 1, -1][(day * 5 + 2) % 7];
/** Válka v uložené hře, srovnaná na dnešní den. fronta: kladná = daří se modrým, od -3 do 3. */
export function warOf(run) {
  const { flags, day } = run.today, v = flags.valka ??= { fronta: 0, duvera: { modra: 0, seda: 0 }, nosil: 0, kseft: 0, konec: '', den: false, videl: day };
  while (v.videl < day) { v.videl++; if (!v.konec) v.fronta = clamp(v.fronta + drift(v.videl), 1 - WIN, WIN - 1); }
  if (v.dnes?.den !== day) v.dnes = { den: day, raneni: [], vlna: 0 };
  if (knows(run).den) v.den = true;
  return v;
}
/** Co přežije i smrt. */
export const knows = run => run.keep.valka ??= { duvody: [] };
export const pay = (v, side) => Math.min(N.plat_max, N.plat + N.plat_duvera * v.duvera[side]);
/** Kdo prohrává, má hlad a platí líp. */
export const cratePrice = (v, side) => N.bedna + N.bedna_nouze * Math.max(0, side === 'modra' ? -v.fronta : v.fronta);
export function learnReason(run, id) { const k = knows(run); if (k.duvody.includes(id)) return 0; k.duvody.push(id); return k.duvody.length; }
/** Kdo leze v které vlně. Praporečník přijde každý třetí den, nebo když už jde do tuhého. */
export function waveOf(v, day, n) {
  const s = suffix(other(v.dnes.smlouva)), last = day % 3 === 0 || Math.abs(v.fronta) >= WIN - 1;
  return [[`zakopnik_${s}`], [`zved_${s}`, `zakopnik_${s}`], last ? [`prapor_${s}`] : [`zakopnik_${s}`, `zved_${s}`]][n] ?? null;
}
/** Vyhraná bitva. Vrací stranu, která tím vyhrála celou válku, nebo null. */
export function battleWon(v) {
  const side = v.dnes.smlouva; v.dnes.hotovo = true; v.duvera[side]++; v.fronta += side === 'modra' ? 1 : -1;
  return Math.abs(v.fronta) >= WIN ? side : null;
}
/** Co který konec stojí, nebo proč nejde: null = jde. */
export function canEnd(run, how, good = 0) {
  const v = warOf(run), wish = { slava: 'jilec', panstvi: 'klic', dilo: 'hrebik', bohatstvi: 'gros', podsveti: 'kostka', pravda: 'strep' }[how];
  if (v.konec) return 'konec'; if (how === 'modra' || how === 'seda') return v.fronta * (how === 'modra' ? 1 : -1) >= WIN ? null : 'fronta';
  if (v.listina !== 'mam' || !v.svolano) return 'listina'; if (wish && run.keep.wish !== wish) return 'prani';
  const cost = { panstvi: N.pole, bohatstvi: N.dluhy }[how] ?? 0; if (run.today.coins < cost) return 'grose';
  return how === 'dilo' && good < 3 || how === 'podsveti' && v.kseft < 2 ? 'zasluhy' : null;
}
export function endWar(run, how) {
  const v = warOf(run); run.today.coins += ({ mir: N.mir, slava: N.slava }[how] ?? 0) - ({ panstvi: N.pole, bohatstvi: N.dluhy }[how] ?? 0);
  Object.assign(v, { konec: how, konec_den: run.today.day, najem: run.today.day, svolano: false }); delete v.dnes.smlouva; delete v.bedna;
}
/** Kolik na hrdinu čeká na radnici: pole, dluhy, nebo mlčení. */
export const rent = run => { const v = warOf(run), rate = N.najem[v.konec] ?? 0; return rate * Math.min(N.najem_dni, run.today.day - (v.najem ?? run.today.day)); };
