import { MOVES } from '../data/moves.js';
import { approach, clamp, lerp, moveBody, overlapsSolid } from './physics.js';

export const GRAVITY = 802;
const PHASES = ['startup', 'active', 'recovery'];

/** What the hero and the enemies share: a body, health, poise, and the attack timeline. */
export class Actor {
  constructor(game, { id, kind, team, x, y, w, h, hp, poise }) {
    Object.assign(this, { game, id, kind, team, x, y, w, h, hp, maxHp: hp, poise, maxPoise: poise });
    this.px = x; this.py = y;                  // previous step, for interpolation
    this.vx = 0; this.vy = 0; this.facing = 1;
    this.onGround = true; this.surface = 'dirt'; this.hitWall = 0; this.dropT = 0;
    this.state = 'free'; this.stateT = 0; this.stateLen = 0;
    this.attack = null;
    this.anim = 'idle'; this.animT = 0; this.stride = 0;
    this.flash = 0; this.squash = 1; this.invulnT = 0; this.rate = 1;
  }

  get dead() { return this.state === 'dead'; }
  get hurtbox() {
    return { left: this.x - this.w / 2, right: this.x + this.w / 2, top: this.y - this.h, bottom: this.y };
  }
  get hitbox() {
    const a = this.attack;
    if (!a || a.phase !== 'active') return null;
    const { x, y, w, h } = a.move.box;
    if (a.span) return { left: a.span[0] - 8, right: a.span[1] + 8, top: this.y + y, bottom: this.y + y + h };   // the whole way of a flash
    const left = this.facing > 0 ? this.x + x : this.x - x - w;
    return { left, right: left + w, top: this.y + y, bottom: this.y + y + h };
  }

  emit(name, extra) { this.game.bus.emit(name, { who: this.id, x: this.x, y: this.y, ...extra }); }

  setState(state, length = 0) {
    this.state = state; this.stateT = 0; this.stateLen = length;
    if (state !== 'attack') this.attack = null;
  }

  startAttack(name, power = 0) {
    this.setState('attack');
    this.attack = { name, move: MOVES[name], phase: 'startup', t: 0, power, hit: new Set(), landed: false, extra: 0, hits: 1 };
  }

  get phaseLength() {
    const a = this.attack;
    return a.move[a.phase] + (a.phase === 'startup' ? a.extra : 0);
  }

  /** Progress of the visible wind-up. A feint shows a full one, then starts another. */
  get windup() {
    const a = this.attack, all = this.phaseLength, feint = a.move.feint && a.move.feint + a.extra;
    if (!feint) return clamp(a.t / all, 0, 1);
    return a.t < feint ? a.t / feint : clamp((a.t - feint) / (all - feint), 0, 1);
  }

  /** Advances the attack timeline. Returns false once the attack is over. */
  updateAttack(dt) {
    const a = this.attack;
    a.t += dt * this.rate;
    const waitingForGround = (a.move.dive || a.leapt && a.move.tech === 'gilotina') && a.phase === 'startup' && !this.onGround;
    const length = this.phaseLength;
    if (a.t < length || waitingForGround) return true;
    a.t = Math.max(0, a.t - length);
    if (a.phase === 'active' && a.hits < (a.count ?? a.move.hits ?? 1)) {
      // Another blow of the same attack: a short new wind-up.
      a.hits++; a.hit.clear(); a.phase = 'startup'; a.t = 0; a.extra = a.move.again - a.move.startup;
      return true;
    }
    const next = PHASES[PHASES.indexOf(a.phase) + 1];
    if (!next) return false;
    a.phase = next;
    if (next === 'active') {
      if (a.move.lunge) this.vx = this.facing * this.lungeSpeed(a.move.lunge);
      this.emit('swing', { move: a.name, strength: clamp(a.move.damage / 22 + a.power * 0.4, 0, 1) });
    }
    return true;
  }

  /** Full lunge into space, none when already touching: attacks close gaps but never shove past the target. */
  lungeSpeed(speed) {
    let gap = Infinity;
    for (const other of this.game.actors) {
      if (other.team === this.team || other.dead) continue;
      const ahead = (other.x - this.x) * this.facing;
      if (ahead > -4 && Math.abs(other.y - this.y) < 36) gap = Math.min(gap, ahead - (this.w + other.w) / 2);
    }
    return speed * clamp((gap - 1) / 14, 0, 1);
  }

  takePush(dir, [kx, ky], scale = 1) {
    this.vx = dir * kx * scale;
    if (ky) { this.vy = ky * scale; this.onGround = false; }
  }

  physics(dt, gravity = GRAVITY, maxFall = 380) {
    const wasGrounded = this.onGround, fallSpeed = this.vy;
    if (!this.onGround || this.vy < 0) this.vy = Math.min(this.vy + gravity * dt, maxFall);
    else this.vy = 30;                         // keeps contact with the floor
    const x = this.x;
    moveBody(this.game.level, this, dt);
    if (this.bounced) {
      this.squash = 1.25;
      this.emit('bounce', { ledge: this.bounced.id, strength: clamp(fallSpeed / 380, 0, 1) });
      this.onBounce?.();
    }
    if (this.onGround) {
      const before = Math.floor(this.stride / 26);
      this.stride += Math.abs(this.x - x);
      const now = Math.floor(this.stride / 26);
      if (now !== before && !this.attack) this.emit('step', { surface: this.surface, foot: now % 2 });
      if (!wasGrounded && fallSpeed > 60) {
        const strength = clamp(fallSpeed / 380, 0, 1);
        this.squash = 1 - 0.28 * strength;
        this.emit('land', { surface: this.surface, strength });
        this.onLand?.(strength);
      }
    }
  }

  /** Shifts sideways unless a wall is in the way. */
  nudge(dx) { if (!overlapsSolid(this.game.level, this.x + dx, this.y, this.w, this.h)) this.x += dx; }

  friction(amount, dt) { this.vx = approach(this.vx, 0, amount * dt); }

  begin() { this.px = this.x; this.py = this.y; }

  tickTimers(dt) {
    this.stateT += dt;
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.flash = Math.max(0, this.flash - dt * 7);
    this.squash = lerp(this.squash, 1, 1 - Math.exp(-14 * dt));
  }

  setAnim(name, dt) {
    if (name === this.anim) this.animT += dt;
    else { this.anim = name; this.animT = 0; }
  }

  view(alpha) {
    const a = this.attack;
    return {
      id: this.id, kind: this.kind, team: this.team, anim: this.anim, t: this.animT,
      x: lerp(this.px, this.x, alpha), y: lerp(this.py, this.y, alpha),
      vx: this.vx, vy: this.vy, facing: this.facing, onGround: this.onGround,
      phase: a?.phase ?? null,
      progress: a ? clamp(a.t / this.phaseLength, 0, 1) : this.stateLen ? clamp(this.stateT / this.stateLen, 0, 1) : 0,
      stride: this.stride, flash: this.flash, squash: this.squash, charge: this.chargeLevel ?? 0,
      telegraph: a && this.team === 'foe' && a.phase === 'startup'
        ? { kind: a.move.telegraph ?? 'normal', progress: this.windup } : null,
      invulnerable: this.invulnT > 0, hp: this.hp, maxHp: this.maxHp,
    };
  }
}
