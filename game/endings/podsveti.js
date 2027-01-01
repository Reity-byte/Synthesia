// Podsvětí: sedm cest, jak si Podbrodí hrdinu zapamatuje, a na konci poslední partie s Domem Sedmi, kde se hraje o lidi.
// Texty, kroky a konce: design/konec-podsveti.json. Pravidla: partie.js, stůl: podsveti-stul.js, kresba: art/sedmy-stul.js.
import data from '../../design/konec-podsveti.json' with { type: 'json' };
import { drawChair, drawOldMan } from '../../art/sedmy-stul.js';
import { keepOf, memoOf, wanted } from '../trades/common.js';
import { palecOf } from '../trades/shells.js';
import { inflect } from '../work/place.js';
import { finish } from './finish.js';
import { isDone, isOpen, stateOf } from './rules.js';
import { SeventhTable } from './podsveti-stul.js';

const { text, cisla } = data, CHAIR = data.finale.x, OLD = CHAIR + 30;
let clock = 0;
/** Kdo se k hrdinovi hlásí rovnou, protože s ním už něco má: krok cesty -> figurka na stole. */
export const FRIENDS = { licha: 'cvrcek', karty: 'kamila', skorapky: 'palec', nitka: 'nitka', jama: 'trasak', lide: 'mlcoch' };
export const friendsOf = run => Object.entries(FRIENDS).filter(([krok]) => krok in stateOf(run).kroky).map(([, id]) => id);
const jobs = (run, how) => (memoOf(run).zakazky?.hotovo ?? []).filter(h => how.includes(h.jak)).length;
/** Kolik protihráčů u karet hrdina umí přečíst: u každého aspoň dva potvrzené posunky. */
const readable = run => Object.values(keepOf(run).gesta ?? {}).filter(g => Object.values(g).filter(c => Math.max(...Object.values(c)) >= 2).length >= 2).length;

function street(w) {
  for (const id of ['sedma-zidle', 'rehor']) w.remove(id); w.add({ id: 'sedma-zidle', kind: 'zidle', type: 'spot', x: CHAIR, text: text.zidle });
  if (isOpen(w.run) || isDone(w.run)) w.mark({ id: 'zidle', place: 'podbrodi', x: CHAIR, label: text.zidle, icon: 'hvezda', known: isOpen(w.run) });
  if (isDone(w.run)) w.add({ id: 'rehor', kind: 'rehor', x: OLD, facing: -1, text: text.rehor });
}
function sit(w) {
  const { run, story } = w, s = stateOf(run); if (!isOpen(run) || w.id !== 'podbrodi') return story.free(); let table;
  const known = (run.keep.finale ??= {}).posunky ??= {};
  table = new SeventhTable({ game: w.game, ui: story.ui, story, sound: story.sound, music: story.music, stage: story.hooks.stage?.(), done: () => table.done() }, { ready: friendsOf(run), again: Boolean(s.pokusu), known,
    lost: () => { s.pokusu = (s.pokusu ?? 0) + 1; story.later(1, () => { if (w.id === 'podbrodi' && !story.activity && isOpen(run)) w.talk('konec.podsveti.ko'); }); },
    won: jak => { if (jak !== 'dohrat') delete run.today.flags.dluh_domu; delete run.today.flags.dum_nepritel; finish(w, jak, () => street(w)); } });
  w.open(table);
}

export const podsveti = {
  id: 'podsveti', wish: 'kostka', data,
  enter(w) { if (w.id === 'podbrodi') street(w); },
  tick() { clock += 1 / 60; },
  use(w, p) { w.talk(p.id === 'rehor' ? 'konec.podsveti.po' : 'konec.podsveti.zidle'); },
  talkOf: (w, id) => id === 'rehor' ? 'konec.podsveti.po' : null,
  facts(w) {
    const { run } = w, f = run.today.flags;
    return { hledany: wanted(run), ks_balicek: f.pochuzka === 'hotovo', ks_vsimli: Boolean(f.dum_si_vsiml), ks_pristizen: (f.pristizen ?? 0) > 0, ks_ctenych: readable(run), ks_vybral: (memoOf(run).karty?.banka ?? 1) <= 0, ks_skorapky: palecOf(run).celkem, ks_strach: jobs(run, ['splnit']), ks_laska: jobs(run, ['varovat', 'nahrat', 'udat']) };
  },
  vars: w => ({ ks_pokus: (stateOf(w.run).pokusu ?? 0) > 0, zena: w.run.keep.look?.form === 'ona' }),
  go(w, id) { if (id !== '@finale_podsveti_hra') return false; sit(w); return true; },
  /** Sedmá židle vynáší: podíl ze stolu čeká každé ráno. */
  rano(run, story) { if (stateOf(run).jak !== 'zidle') return; run.today.coins += cisla.podil; story.later(3, () => story.bark('hrdina', text.podil.replace('{n}', inflect(cisla.podil)), 2.8)); },
  figure(easel, v, w) { if (v.kind !== 'rehor') return false; easel.figure(drawOldMan(clock, w.story.ui.screen === 'talk' && w.story.hooks.stage?.().speaker === 'rehor'), v.x, v.y, Math.sign(w.game.player.x - v.x) || v.facing); return true; },
  paint(easel, w, layer) { if (w.id !== 'podbrodi' || layer !== 'back' || !w.visible(CHAIR, 40)) return; const s = stateOf(w.run); drawChair((x, y, c, d = 1) => easel.put(easel.wx(x), y, c, d), CHAIR, 224, { t: clock, state: s.stav, jak: s.jak }); },
  lights: w => w.id === 'podbrodi' ? [{ x: CHAIR, y: 190, r: isOpen(w.run) ? 52 : 34 }] : [],
};
