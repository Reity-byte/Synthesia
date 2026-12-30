// Co se hrdina naučil od učitelů. Přežije smrt: ruce si pamatují, učitel ne. Pravidla úderů jsou v core/data/schools.js.
import { SCHOOLS } from '../../core/data/schools.js';

export const LESSONS = ['konec', 'uskok', 'mistr'], TONES = ['ladeni', 'dozvuk'];
/** Právě zkoušená lekce: hrdina ji smí použít, i když ji ještě nemá. */
export const TRIAL = { style: null, lesson: null };

export const learnedOf = (run, style) => run.keep.techniky?.[style] ?? [];
export const nextLesson = (run, style) => LESSONS.find(l => !learnedOf(run, style).includes(l)) ?? null;
export function learn(run, style, lesson) { const all = run.keep.techniky ??= {}, list = all[style] ??= []; if (list.includes(lesson)) return false; list.push(lesson); return true; }
/** heroMods.skills pro jádro. */
export function skillsOf(run) {
  const skills = {}; for (const style in SCHOOLS) { const list = learnedOf(run, style); if (list.length) skills[style] = [...list]; }
  if (TRIAL.style && SCHOOLS[TRIAL.style]) (skills[TRIAL.style] ??= []).push(TRIAL.lesson);
  return skills;
}
/** heroMods.magic s tím, co přidala Ladička. */
export function tuned(run, magic) {
  const tones = learnedOf(run, 'magie'); if (!magic || !tones.length) return magic;
  return { ...magic, max: magic.max + (tones.includes('ladeni') ? 1 : 0), echo: tones.includes('dozvuk') };
}
