// Konce podle přání: jeden systém, který pustí ke slovu jen to finále, které patří k přání ze strouhy.
// Každý konec je modul vedle (slava.js) se stejnými háčky jako systém venku. Jak přidat další: design/konce-rozhrani.md.
import { dataOf, isDone, isOpen, questsFor, ripe, varsOf, advance, openUp, doneCount } from './rules.js';
import { factsOf } from '../aims.js';
import { podsveti } from './podsveti.js';
import { slava } from './slava.js';
import { pravda } from './pravda.js';
import { bohatstvi } from './bohatstvi.js';
import { panstvi } from './panstvi.js';
import { dilo } from './dilo.js';

export const ENDINGS = [
  slava,
  podsveti,
  pravda,
  bohatstvi,
  panstvi,
  dilo,
];
const mine = w => ENDINGS.find(e => e.wish === w.run?.keep.wish) ?? null;
const all = key => Object.assign({}, ...ENDINGS.map(e => e.data[key] ?? e[key] ?? {}));
const pass = (hook, at = 0) => (...a) => mine(a[at])?.[hook]?.(...a);

export const konce = {
  id: 'konec', vsude: true, dialogy: all('dialogy'), jmena: all('jmena'), hlasy: all('hlasy'), vyska: all('vyska'),
  ...Object.fromEntries(['enter', 'update', 'tick', 'leave', 'input', 'pose', 'use', 'talkOf', 'won', 'lost', 'busy', 'overlay'].map(h => [h, pass(h)])),
  paint: pass('paint', 1), figure: pass('figure', 2), held: pass('held', 2),
  lights: w => mine(w)?.lights?.(w) ?? [], voices: w => mine(w)?.voices?.(w) ?? {},
  vars: w => w.run ? { ...varsOf(w.run), ...mine(w)?.vars?.(w) } : {}, numbers: w => w.run && mine(w)?.numbers?.(w) || {},
  ukoly: w => w.run ? [...questsFor(w.run), ...mine(w)?.ukoly?.(w) ?? []] : [],
  rano: (run, story) => mine({ run })?.rano?.(run, story),
  go(w, id) { if (!id?.startsWith('@finale_')) return false; if (!mine(w)?.go?.(w, id)) w.story.free(); return true; },
};

const WAIT = 1.2, AFTER = 6;
/** Hlídá cestu k finále všude, i v Dolním Brodě a v Ohradě, a v klidné chvíli řekne, že se něco pohnulo. */
export class Watch {
  constructor(story) { this.story = story; this.reset(); }
  reset() { this.wait = WAIT; this.told = false; }
  /** Co si hrdina řekne po návratu ze smrti, když to jeho konec mění. */
  returnLine() { const { run } = this.story; return mine({ run })?.navrat?.(run) ?? null; }
  /** true = začal rozhovor, zbytek snímku počká */
  update(dt) {
    const { story } = this, { game, run } = story, d = dataOf(run);
    if (!d || story.flags.stage !== 'mesto' || isDone(run)) return false;
    if (game.nearestFoe() || story.activity || !game.player.onGround || game.player.dead || story.barkState || story.flags.vyzva_boj || story.hooks.titled?.()) { this.wait = Math.max(this.wait, WAIT); return false; }
    if ((this.wait -= dt) > 0) return false; this.wait = WAIT;
    if (isOpen(run)) return false;
    const w = story.wilds.worlds.get(konce), got = advance(run, { ...factsOf(run, story.vars()), ...mine(w).facts?.(w) });
    if (got) { this.wait = AFTER; story.hooks.gift?.(got.krok.nazev, [got.cin.rec, d.cil.cesta.replace('{n}', doneCount(run)).replace('{z}', d.treba ?? d.kroky.length)]); game.save(); return false; }
    if (!ripe(run)) return false;
    openUp(run); game.save(); if (story.wilds.hasPaper) story.wilds.setGoal({ ...d.finale, label: d.nazev }); story.talk(`konec.${d.id}.otevreno`); return true;
  }
}
