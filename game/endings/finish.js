// Uzavření finále. Zvlášť od index.js, aby si ho mohl vzít každý konec a soubory na sebe nečekaly v kruhu.
import { inForm } from '../../art/look.js';
import { nickname } from '../growth.js';
import { Epilogue } from './epilogue.js';
import { close, dataOf, isDone, legacyOf } from './rules.js';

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
