import { MOVES } from '../data/moves.js';
import { WEAPONS } from '../data/weapons.js';
import { FEEL } from './player.js';
import { familiar } from './study.js';
import { MANA } from './magic.js';
import { clamp, lerp, overlap } from './physics.js';

export function resolveCombat(game) {
  for (const attacker of [...game.actors, ...game.bodies]) {
    const box = attacker.hitbox;
    if (!box) continue;
    for (const target of game.actors) {
      if (target.team === attacker.team || target.dead || attacker.attack?.hit.has(target.id)) continue;
      if (overlap(box, target.hurtbox)) strike(game, attacker, target);
      if (!attacker.attack) break;             // parried
    }
  }
}

function strike(game, attacker, target) {
  const a = attacker.attack, m = a.move;
  const dir = m.dive ? Math.sign(target.x - attacker.x) || attacker.facing : attacker.facing;
  const at = { dir, who: attacker.id, target: target.id, move: a.name, x: (attacker.x + target.x) / 2 + dir * 4, y: target.y - target.h * 0.62 };

  if (target === game.player) {
    if (target.dodging) {
      // Not marked as hit: leaving the dodge inside the blow still hurts, except in one too long and wide to cross (`through`).
      if (m.through) a.hit.add(target.id);
      attacker.onResult?.('dodged');
      if (!target.perfect) { target.perfect = true; target.readyT = 1.4; if (target.arms.trait.odvetaUskok) target.riposteT = 1.4; target.gainMana(target.magic?.echo ? 1 : MANA.dodge); game.bus.emit('perfectDodge', at); game.slow(0.4, 0.22); }
      return;
    }
    if (target.invulnT > 0) return;
    a.hit.add(target.id);
    if (target.ward) return swallowed(game, attacker, target, dir, at);
    if (target.state === 'guard' && target.facing === -dir && !m.unblockable) return guard(game, attacker, target, m, dir, at);
    a.landed = true;
    attacker.onResult?.('hit');
    return hurtPlayer(game, attacker, target, m, dir, at);
  }
  a.hit.add(target.id);
  a.landed = true;
  hurtEnemy(game, attacker, target, a, dir, at);
}

/** The silence around the hero takes the blow, whatever it was, and is gone. */
function swallowed(game, attacker, player, dir, at) {
  player.ward = null; player.invulnT = 0.35; player.vx = dir * 60;
  attacker.takePush(-dir, [90, 0]);
  attacker.onResult?.('blocked');
  game.freeze(0.08); game.slow(0.5, 0.18); game.camera.shake(0.2, dir);
  game.bus.emit('ward.break', at);
}

function guard(game, attacker, player, m, dir, at) {
  player.guardIdle = 0;
  if (player.parryT > 0) {
    player.guard = Math.min(player.maxGuard, player.guard + 25);
    player.riposteT = 1.4;
    if (player.arms.trait.pohotovost === 'vzdy') player.readyT = 1.4;
    player.sinceGuard = FEEL.parryCooldown;    // a good parry is ready again at once
    player.gainMana(MANA.parry);
    game.bus.emit('parry', at);
    game.freeze(0.11); game.slow(0.35, 0.3); game.camera.shake(0.35, dir);
    attacker.takePush(player.facing, [110, 0]);
    const used = attacker.def?.learns ? familiar(attacker, 'odraz') : 0;       // who knows the parry is back on their feet sooner
    attacker.staggerNow('parry', used ? attacker.def.stagger * (1 - 0.6 * used) : undefined);
    attacker.onResult?.('parried');
    return;
  }
  player.guard -= (m.guardDamage ?? 20) * (game.heroMods.guardWear ?? 1) * (attacker.def?.learns ? 1 + 0.8 * familiar(attacker, 'kryt') : 1);
  player.hp = Math.max(1, player.hp - m.damage * (1 - game.heroMods.guardCut));
  attacker.onResult?.('blocked');
  player.vx = dir * 120;
  game.freeze(m.hitstop * 0.7);
  if (player.guard <= 0) {
    player.guard = 0;
    player.setState('guardBreak', 0.75);
    game.camera.shake(0.5, dir);
    game.bus.emit('guardBreak', at);
  } else { game.camera.shake(0.18, dir); game.bus.emit('block', at); }
}

/** A big weapon already on its way: the blow hurts, but does not stop it. */
const steady = (p, m) => { if (m.damage <= (p.game.heroMods.rooted ?? 0)) return true; const a = p.attack, armor = a?.move.armor; return Boolean(armor) && a.phase !== 'recovery' && (armor === true || a.phase === 'active' || p.windup >= armor); };

function hurtPlayer(game, attacker, player, m, dir, at) {
  const { taken, planted } = game.heroMods, less = taken?.(attacker, m) ?? 1;       // what the armour is made of
  if (less !== 1) m = { ...m, damage: Math.max(1, Math.round(m.damage * less)) };
  if (planted && m.knock) m = { ...m, knock: [m.knock[0] * planted, m.knock[1] * planted] };
  const through = Math.round(m.damage * (player.arms.trait.tvrdy ?? 1));
  if (steady(player, m) && player.hp > through) {
    player.hp -= through; player.flash = 1; player.invulnT = 0.45;
    game.freeze(m.hitstop * 0.8); game.camera.shake(0.25, dir);
    game.bus.emit('hit', { ...at, damage: through, strength: clamp(m.damage / 22, 0, 1), critical: false, armored: true });
    return;
  }
  player.hp = Math.max(0, player.hp - m.damage);
  player.flash = 1; player.chargeLevel = 0; player.comboNext = null; player.chain = 0;
  player.facing = -dir;
  player.takePush(dir, m.knock);
  player.invulnT = m.stun + FEEL.hurtInvuln;
  player.setState('hurt', m.stun);
  if (m.seal && player.hp > 0) player.seal(m.seal);
  game.breakCombo();
  game.freeze(m.hitstop); game.camera.shake(clamp(m.damage / 26, 0.15, 0.9), dir);
  game.bus.emit('hit', { ...at, damage: m.damage, strength: clamp(m.damage / 22, 0, 1), critical: false, armored: false });
  if (player.hp > 0) return;
  const left = game.heroMods.lastStand?.() ?? 0;     // a gift that does not let the hero go yet
  if (!left) return game.playerDefeated(attacker);
  player.hp = left; player.invulnT = 1.6;
  game.slow(0.25, 0.6); game.camera.shake(0.7, dir);
  game.bus.emit('last.stand', at);
}

/** Trait of the weapon that struck: what the hero has made of it, or the plain one when it is no longer in hand. */
const traitWith = (game, weapon) => !weapon ? null : weapon.druh === game.player.style ? game.player.arms.trait : WEAPONS[weapon.druh]?.trait ?? null;

/** Damage multiplier from the way the weapon is used. */
function traitOf(game, attacker, enemy, a, dir) {
  const trait = traitWith(game, a.weapon);
  if (!trait) return 1;
  if (trait.zezadu && enemy.facing === dir) return trait.zezadu;
  if (trait.spicka && attacker === game.player && Math.abs(enemy.x - attacker.x) - enemy.w / 2 >= trait.spicka.from - 8) return trait.spicka.by;
  if (trait.sklizen && enemy.hp <= enemy.maxHp * trait.sklizen.under) return trait.sklizen.by;
  if (trait.rozjezd) return 1 + Math.min(trait.rozjezd.max, game.combo * trait.rozjezd.step);
  return 1;
}

/** The shield takes the blow. It wears down, and a charged heavy breaks through at once. */
function intoShield(game, attacker, enemy, m, a, scale, dir, at) {
  const crush = traitWith(game, a.weapon)?.drtic ?? 0;
  enemy.guard -= m.poise * scale * (crush || 1) * (game.heroMods.breaks ?? 1);
  enemy.sinceHurt = 0;
  if (enemy.guard <= 0 || a.power >= 0.4 || crush && m.heavy) {
    enemy.guard = enemy.wall.max;
    game.freeze(0.12); game.camera.shake(0.5, dir);
    game.bus.emit('guardBreak', at);
    enemy.takePush(dir, [120, 0]);
    return enemy.staggerNow('shield', enemy.wall.stun);
  }
  game.freeze(m.hitstop * 0.7); game.camera.shake(0.12, dir);
  if (attacker === game.player && attacker.onGround) attacker.vx = -dir * 70;
  game.bus.emit('block', at);
  if (enemy.def.cover?.mirror && !a.power && attacker.kind === 'jiskra') {      // a polished breastplate sends a small spell back
    const move = MOVES.odlesk; game.throwAt({ x: enemy.x - dir * 14, y: attacker.y, speed: move.throw.speed, kind: move.throw.kind, owner: enemy, move });
  }
  enemy.stopped();
}

function hurtEnemy(game, attacker, enemy, a, dir, at) {
  const m = a.move.last && a.hits === (a.count ?? a.move.hits) ? { ...a.move, ...a.move.last } : a.move, mods = game.heroMods;
  const weapon = a.weapon, trait = traitOf(game, attacker, enemy, a, dir);
  const scale = lerp(1, m.chargeScale ?? 1, a.power);
  const critical = enemy.state === 'stagger';
  const crush = traitWith(game, weapon)?.drtic ? 1.4 : 1;
  const read = critical || !enemy.def.learns ? 0 : familiar(enemy, game.study?.kindOf(a.name) ?? 'kouzla');      // a blow they know slides off
  const raw = (1 - 0.5 * read) * m.damage * scale * mods.damage * (a.name === 'heavy' || m.heavy ? mods.heavy : 1) * (critical ? 1.5 : 1) * (weapon?.poskozeni ?? 1) * trait * (mods.against?.(enemy, m, a) ?? 1) * enemy.recall(a.name, m);
  const e = enemy.attack;
  // armor: true = the whole blow, a number = from that share of the wind-up on.
  const armored = Boolean(e?.move.armor) && e.phase !== 'recovery'
    && (e.move.armor === true || e.phase === 'active' || enemy.windup >= e.move.armor);
  if (enemy.shielded && enemy.facing === -dir) return intoShield(game, attacker, enemy, m, a, scale * (weapon?.vydrz ?? 1), dir, at);
  const plated = enemy.plate > 0, damage = Math.round(raw * enemy.wear(m.poise * scale * (weapon?.vydrz ?? 1) * crush * (mods.breaks ?? 1))), bared = plated && !enemy.plate;
  const strength = clamp(damage / 28, 0.15, 1);
  if (enemy.refuses) {                         // the blow lands, but there is nothing to hurt right now
    enemy.refuse(damage); game.freeze(m.hitstop * 0.6); game.camera.shake(0.12, dir);
    return game.bus.emit('refuse', { ...at, kind: enemy.kind, why: enemy.refuses, damage });
  }

  // Knocked out of a leap of her own, not out of a launch she is already falling from.
  const shotDown = enemy.def.airFall && !enemy.onGround && ['free', 'attack'].includes(enemy.state);
  enemy.pressure++;
  if (attacker === game.player) attacker.gainMana(a.name === 'heavy' || a.name === 'slam' ? MANA.heavy : MANA.light);
  if (!critical) enemy.poise -= m.poise * scale * (weapon?.vydrz ?? 1) * (m.heavy ? mods.stagger ?? 1 : 1);
  if (m.hover && !attacker.onGround) attacker.vy = m.hover;
  game.addCombo();
  game.freeze(m.hitstop * lerp(1, 1.5, a.power)); game.camera.shake(strength * 0.55, dir);
  game.bus.emit('hit', { ...at, damage, strength, critical, armored: armored || plated && !critical, read, weapon: weapon ?? null, special: trait > 1.2 });

  const push = [m.knock[0], m.knock[1]];
  enemy.hurtBy(damage, a.name);
  if (enemy.state === 'pile' || enemy.state === 'vraceni') return;          // fell apart, but not for good
  if (enemy.dead) enemy.takePush(dir, [Math.max(200, push[0] * 1.3), -190]);
  else if (shotDown) { enemy.takePush(dir, [60, 40]); enemy.staggerNow('air', enemy.def.airFall); }
  else if (critical) enemy.takePush(dir, push, enemy.def.passive ? 0.15 : 0.6);
  else if (enemy.poise <= 0) {
    enemy.takePush(dir, push, enemy.def.passive ? 0.15 : 0.8);
    enemy.staggerNow('poise');
  } else if (bared) enemy.staggerNow('plate', enemy.def.stagger);     // the last piece is gone
  else if (!armored && !enemy.def.steadfast) {
    enemy.facing = -dir;
    enemy.takePush(dir, push, enemy.def.passive ? 0.1 : scale);
    enemy.setState('hurt', m.stun);
  }
}
