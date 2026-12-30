import { FEEL } from './player.js';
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
      if (!target.perfect) { target.perfect = true; target.gainMana(MANA.dodge); game.bus.emit('perfectDodge', at); game.slow(0.4, 0.22); }
      return;
    }
    if (target.invulnT > 0) return;
    a.hit.add(target.id);
    if (target.state === 'guard' && target.facing === -dir && !m.unblockable) return guard(game, attacker, target, m, dir, at);
    a.landed = true;
    attacker.onResult?.('hit');
    return hurtPlayer(game, attacker, target, m, dir, at);
  }
  a.hit.add(target.id);
  a.landed = true;
  hurtEnemy(game, attacker, target, a, dir, at);
}

function guard(game, attacker, player, m, dir, at) {
  player.guardIdle = 0;
  if (player.parryT > 0) {
    player.guard = Math.min(player.maxGuard, player.guard + 25);
    player.sinceGuard = FEEL.parryCooldown;    // a good parry is ready again at once
    player.gainMana(MANA.parry);
    game.bus.emit('parry', at);
    game.freeze(0.11); game.slow(0.35, 0.3); game.camera.shake(0.35, dir);
    attacker.takePush(player.facing, [110, 0]);
    attacker.staggerNow('parry');
    attacker.onResult?.('parried');
    return;
  }
  player.guard -= m.guardDamage ?? 20;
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

function hurtPlayer(game, attacker, player, m, dir, at) {
  player.hp = Math.max(0, player.hp - m.damage);
  player.flash = 1; player.chargeLevel = 0; player.comboNext = null;
  player.facing = -dir;
  player.takePush(dir, m.knock);
  player.invulnT = m.stun + FEEL.hurtInvuln;
  player.setState('hurt', m.stun);
  game.breakCombo();
  game.freeze(m.hitstop); game.camera.shake(clamp(m.damage / 26, 0.15, 0.9), dir);
  game.bus.emit('hit', { ...at, damage: m.damage, strength: clamp(m.damage / 22, 0, 1), critical: false, armored: false });
  if (player.hp <= 0) game.playerDefeated(attacker);
}

/** The shield takes the blow. It wears down, and a charged heavy breaks through at once. */
function intoShield(game, attacker, enemy, m, a, scale, dir, at) {
  enemy.guard -= m.poise * scale;
  enemy.sinceHurt = 0;
  if (enemy.guard <= 0 || a.power >= 0.4) {
    enemy.guard = enemy.def.shield.max;
    game.freeze(0.12); game.camera.shake(0.5, dir);
    game.bus.emit('guardBreak', at);
    enemy.takePush(dir, [120, 0]);
    return enemy.staggerNow('shield', enemy.def.shield.stun);
  }
  game.freeze(m.hitstop * 0.7); game.camera.shake(0.12, dir);
  if (attacker === game.player && attacker.onGround) attacker.vx = -dir * 70;
  game.bus.emit('block', at);
}

function hurtEnemy(game, attacker, enemy, a, dir, at) {
  const m = a.move, mods = game.heroMods;
  const scale = lerp(1, m.chargeScale ?? 1, a.power);
  const critical = enemy.state === 'stagger';
  const damage = Math.round(m.damage * scale * mods.damage * (a.name === 'heavy' ? mods.heavy : 1) * (critical ? 1.5 : 1));
  const e = enemy.attack;
  // armor: true = the whole blow, a number = from that share of the wind-up on.
  const armored = Boolean(e?.move.armor) && e.phase !== 'recovery'
    && (e.move.armor === true || e.phase === 'active' || enemy.windup >= e.move.armor);
  const strength = clamp(damage / 28, 0.15, 1);
  if (enemy.shielded && enemy.facing === -dir) return intoShield(game, attacker, enemy, m, a, scale, dir, at);

  // Knocked out of a leap of her own, not out of a launch she is already falling from.
  const shotDown = enemy.def.airFall && !enemy.onGround && ['free', 'attack'].includes(enemy.state);
  enemy.pressure++;
  if (attacker === game.player) attacker.gainMana(a.name === 'heavy' || a.name === 'slam' ? MANA.heavy : MANA.light);
  if (!critical) enemy.poise -= m.poise * scale;
  if (m.hover && !attacker.onGround) attacker.vy = m.hover;
  game.addCombo();
  game.freeze(m.hitstop * lerp(1, 1.5, a.power)); game.camera.shake(strength * 0.55, dir);
  game.bus.emit('hit', { ...at, damage, strength, critical, armored });

  const push = [m.knock[0], m.knock[1]];
  enemy.hurtBy(damage, a.name);
  if (enemy.dead) enemy.takePush(dir, [Math.max(200, push[0] * 1.3), -190]);
  else if (shotDown) { enemy.takePush(dir, [60, 40]); enemy.staggerNow('air', enemy.def.airFall); }
  else if (critical) enemy.takePush(dir, push, enemy.def.passive ? 0.15 : 0.6);
  else if (enemy.poise <= 0) {
    enemy.takePush(dir, push, enemy.def.passive ? 0.15 : 0.8);
    enemy.staggerNow('poise');
  } else if (!armored && !enemy.def.steadfast) {
    enemy.facing = -dir;
    enemy.takePush(dir, push, enemy.def.passive ? 0.1 : scale);
    enemy.setState('hurt', m.stun);
  }
}
