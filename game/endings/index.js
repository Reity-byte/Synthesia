// Konce podle přání: jeden systém, který pustí ke slovu jen to finále, které patří k přání ze strouhy.
// Každý konec je modul vedle (slava.js) se stejnými háčky jako systém venku. Jak přidat další: design/konce-rozhrani.md.
import { Epilogue } from './epilogue.js';
import { close, dataOf, isDone, isOpen, legacyOf, questsFor, ripe, stateOf, varsOf, advance, openUp, doneCount } from './rules.js';
import { inForm } from '../../art/look.js';
import { nickname } from '../growth.js';
import { factsOf } from '../aims.js';
import { slava } from './slava.js';

export const ENDINGS = [slava];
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

/** Uzavře finále: odměna, řeči ve městě, obraz v kaluži a potom then(). Hra jde dál. */
export function finish(w, jak, then) {
  const { run, story } = w, d = dataOf(run); if (isDone(run)) return story.free();
  close(run, jak, { jmeno: nickname(run) }); const end = legacyOf(run);
  run.today.flags.reci_mesto = { id: `konec_${d.id}_${jak}`, den: w.day }; run.keep.finale = { ...run.keep.finale, [d.id]: jak };
  story.applyMods(); w.game.player.hp = w.game.player.maxHp; w.game.save();
  const fill = s => inForm(s, run.keep.look?.form).replace('{jmeno}', nickname(run)).replace('{dni}', run.today.day).replace('{navraty}', run.deaths);
  const a = new Epilogue({ wish: run.keep.wish, title: end.nazev, lines: end.epilog.map(fill), sound: story.sound, calm: story.hooks.stage?.()?.calm });
  a.close = () => { if (a.closed) return; a.closed = true; story.later(.1, () => { then?.(); story.reward(d.xp ?? 0, 1.4); story.calm(); }); };
  story.openActivity(a);
}

const WAIT = 1.2, AFTER = 6;
/** Hlídá cestu k finále všude, i v Dolním Brodě a v Ohradě, a v klidné chvíli řekne, že se něco pohnulo. */
export class Watch {
  constructor(story) { this.story = story; this.reset(); }
  reset() { this.wait = WAIT; this.told = false; }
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
export { isDone, isOpen, stateOf };
