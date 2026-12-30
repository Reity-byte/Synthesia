// Pravidla kolbiště bez kreslení: kdo je na řadě, jak těžko se obleče a co stojí a nese zápas.
import data from '../../design/arena.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';

export const LADDER = data.zebricek;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/**
 * Čím líp je hrdina ozbrojený, tím těžší výstroj si soupeř vezme. Nikdy to nesní celou výhodu: lepší zbraň pořád pomáhá.
 * kolo = kolikrát už hrdina celý žebříček prošel.
 */
export function outfit({ mods, weapon }, kolo = 0) {
  const force = mods.damage * (weapon?.poskozeni ?? .68) / 1.56, body = mods.maxHp / 175 * (1 + (mods.guardCut - .74));
  return { tough: clamp(force ** .75, .6, 2.4) * (1 + .18 * kolo), might: clamp(body ** .6, .85, 1.7) * (1 + .1 * kolo) };
}
export function dress(enemy, hero, kolo = 0) {
  const { tough, might } = outfit(hero, kolo);
  enemy.hp = enemy.maxHp = Math.round(enemy.maxHp * tough); enemy.might = might; enemy.plateMax = Math.round(enemy.plateMax * tough); enemy.plate = enemy.plateMax;
  return enemy;
}
/** Kdo je na řadě a v kolikátém kole. */
export const turnOf = wins => ({ kind: LADDER[wins % LADDER.length], kolo: Math.floor(wins / LADDER.length) });
export const prizeOf = (kind, kolo = 0) => Math.round(ENEMIES[kind].coins * (1 + .35 * kolo));
