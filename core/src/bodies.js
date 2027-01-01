import { MOVES } from '../data/moves.js';
import { lerp, moveBody } from './physics.js';

/*
 * Things that are not characters: thrown vegetables, the ground wave, the hanging bell.
 * A body that can hurt looks like an attacker to combat.js (team, facing, attack, hitbox).
 */
let nextId = 1;

export class Body {
  constructor(game, kind, x, y, w, h) {
    Object.assign(this, { game, kind, x, y, px: x, py: y, w, h, vx: 0, vy: 0, t: 0, state: 'flying', gone: false, attack: null });
    this.id = `${kind}-${nextId++}`;
  }
  get facing() { return Math.sign(this.vx) || 1; }
  get hitbox() {
    return this.attack && { left: this.x - this.w / 2, right: this.x + this.w / 2, top: this.y - this.h, bottom: this.y };
  }
  arm(team, name, move, def) {
    this.team = team; this.def = def;
    this.attack = { name, move, phase: 'active', t: 0, power: 0, hit: new Set(), landed: false };
  }
  begin() { this.px = this.x; this.py = this.y; }
  takePush() {}
  staggerNow() {}
  view(alpha) {
    return { id: this.id, kind: this.kind, state: this.state, t: this.t, w: this.w, h: this.h, vx: this.vx, vy: this.vy,
      facing: this.facing, x: lerp(this.px, this.x, alpha), y: lerp(this.py, this.y, alpha) };
  }
}

/** Thrown at the hero. Reports once how it ended: 'throw.result' { result, kind }. */
export class Thrown extends Body {
  static gravity = 320;
  /** owner + move = an enemy's own attack (moves.js `throw`): a parry sends it back at the owner. */
  constructor(game, { x, y, speed = 230, damage = 0, kind = 'repa', owner = null, move = null }) {
    super(game, kind, x, y, 10, 10);
    this.g = move?.throw?.gravity ?? Thrown.gravity;
    this.aim(game.player, speed);
    this.owner = owner; this.speed = speed;
    this.arm('foe', kind, move ?? { damage, guardDamage: 12, knock: [70, -30], stun: 0.2, hitstop: 0.05 }, owner?.def ?? { defeat: 'knockout' });
    this.reported = false;
  }
  aim(target, speed) {
    const dx = target.x - this.x, dy = target.y - 9 - this.y;
    const time = Math.max(0.15, Math.abs(dx) / speed);
    this.vx = dx / time || speed;
    this.vy = dy / time - 0.5 * this.g * time;
    this.side = Math.sign(this.vx);
  }
  report(result) {
    if (this.reported) return;
    this.reported = true; this.attack = null;
    this.game.bus.emit('throw.result', { who: this.id, kind: this.kind, result, x: this.x, y: this.y });
  }
  onResult(result) {                           // called by combat.js on contact
    if (result === 'dodged') { this.dodged = true; return; }
    const own = this.attack?.move.throw;
    this.report(result);
    if (result === 'parried' && own && !this.owner.dead) {
      this.state = 'returned'; this.t = 0; this.aim(this.owner, this.speed * 1.5);
      this.arm('hero', this.kind, { damage: own.damage, poise: own.poise, knock: [90, -40], stun: 0.3, hitstop: 0.08 }, {});
      return;
    }
    this.state = 'spent';
    const back = result === 'parried' ? 1.4 : 0.3;
    this.vx *= -back; this.vy = -90;
  }
  update(dt) {
    this.t += dt;
    this.vy += (this.state === 'spent' ? Thrown.gravity : this.g) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const passed = (this.x - this.game.player.x) * this.side > 26;
    if (this.state === 'returned' && this.attack?.landed) { this.state = 'spent'; this.attack = null; this.vx *= -0.3; this.vy = -90; }
    if (passed && this.state === 'flying') this.report(this.dodged ? 'dodged' : 'missed');
    const { level } = this.game;
    if ((this.vy > 0 || this.g < Thrown.gravity) && level.solidAt(this.x, this.y) || this.t > 5) {
      this.report(this.dodged ? 'dodged' : 'missed');
      this.gone = true;
      this.game.bus.emit('throw.land', { who: this.id, kind: this.kind, x: this.x, y: this.y });
    }
  }
}

/** Runs along the floor from the enemy that made it. */
export class Wave extends Body {
  constructor(game, owner, dir) {
    const move = MOVES[owner.attack.name];
    super(game, 'vlna', owner.x + dir * 14, owner.y, 14, 15);
    this.vx = dir * move.wave;
    this.state = 'running';
    this.arm(owner.team, owner.attack.name, { ...move, armor: undefined }, owner.def);
    this.owner = owner.id; this.name = owner.attack.name;
    this.zone = owner.zone;
  }
  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    if (this.game.level.ground) { const y = this.game.level.ground(this.x); if (Math.abs(y - this.y) < 6) this.y = y; }
    const edge = this.x + this.facing * 7;
    const outside = this.zone && (edge < this.zone.left || edge > this.zone.right);
    if (outside || this.t > 4 || this.game.level.solidAt(edge, this.y - 8) || !this.game.level.solidAt(this.x, this.y + 4)) this.gone = true;
  }
}

/** What some leave behind when they fall: swells for a moment, then bursts. Hurts the hero and other enemies alike. */
export class Aftermath extends Body {
  constructor(game, enemy) {
    const { bursts } = enemy.def;
    super(game, bursts.kind ?? 'vybuch', enemy.x, enemy.y, bursts.w, bursts.h);
    Object.assign(this, { state: 'warn', bursts, name: bursts.move });
    this.id = `${enemy.id}.vybuch`; this.from = enemy.def;
    game.bus.emit('burst.warn', { who: this.id, kind: enemy.kind, x: this.x, y: this.y });
  }
  get facing() { return 1; }
  view(alpha) { return { ...super.view(alpha), progress: Math.min(1, this.state === 'warn' ? this.t / this.bursts.delay : this.t / 0.45) }; }
  update(dt) {
    this.t += dt;
    if (this.state === 'warn' && this.t >= this.bursts.delay) {
      this.state = 'burst'; this.t = 0; this.arm('vybuch', this.name, MOVES[this.name], this.from);
      this.game.camera.shake(0.5); this.game.bus.emit('burst', { who: this.id, x: this.x, y: this.y });
    } else if (this.state === 'burst') {
      if (this.t > 0.12) this.attack = null;
      if (this.t > 0.45) this.gone = true;
    }
  }
}

/** Letící řez hrdinova meče. Projde každým soupeřem jednou, zastaví ho až zeď. */
export class Crescent extends Body {
  constructor(hero, attack) {
    const { shot, box, damage, ...rest } = attack.move, scale = lerp(1, attack.move.chargeScale, attack.power);
    super(hero.game, 'srp', hero.x + hero.facing * 22, hero.y, 16, 34);
    this.vx = hero.facing * shot.speed; this.state = 'running'; this.life = lerp(...shot.life, attack.power);
    this.arm('hero', attack.name, { ...rest, damage: Math.round(shot.damage * scale), poise: shot.poise * scale, knock: [110, -40], hitstop: 0.05, chargeScale: 1, tech: null }, {});
    this.attack.weapon = attack.weapon; this.attack.hit = new Set(attack.hit);
    this.power = attack.power; this.weapon = attack.weapon;
  }
  view(alpha) { return { ...super.view(alpha), power: this.power, weapon: this.weapon, left: this.life - this.t }; }
  update(dt) {
    this.t += dt;
    const { y, vx } = this;                    // klouže po zemi, přes díru letí rovně
    this.vy = Math.abs(vx);
    moveBody(this.game.level, this, dt);
    if (!this.onGround) this.y = y;
    if (this.t > this.life || this.hitWall) this.gone = true;
  }
}

/** The second cut of a double cut: the same blow once more, weaker, a moment later. It strikes as the hero, so whatever the weapon does counts too. */
export class SecondCut extends Body {
  static delay = 0.09;
  static active = 0.07;
  constructor(hero, attack, share) {
    const { move } = attack, { box } = move, last = move.last ?? {};
    super(hero.game, 'druhySek', hero.x, hero.y, box.w, box.h);
    Object.assign(this, { id: hero.id, hero, from: attack, share, look: hero.facing, state: 'waiting', shown: hero.view(1), weapon: attack.weapon });
    this.move = { ...move, ...last, damage: (last.damage ?? move.damage) * share, poise: (last.poise ?? move.poise) * share, last: null, tech: null,
      knock: move.knock.map(k => k * 0.5), hitstop: move.hitstop * 0.5 };
  }
  get facing() { return this.look; }
  get hitbox() {
    if (!this.attack) return null;
    const { x, y, w, h } = this.move.box, left = this.look > 0 ? this.x + x : this.x - x - w;
    return { left, right: left + w, top: this.y + y, bottom: this.y + y + h };
  }
  view(alpha) { return { ...super.view(alpha), shown: this.shown, weapon: this.weapon, age: this.t - SecondCut.delay }; }
  update(dt) {
    this.t += dt;
    if (this.hero.attack === this.from) { this.x = this.hero.x; this.y = this.hero.y; }      // stays with the hero until they leave the blow
    if (this.hero.dead || this.hero.state === 'hurt') { this.gone = true; return; }
    if (this.state === 'waiting' && this.t >= SecondCut.delay) {
      this.state = 'cutting'; this.arm('hero', this.from.name, this.move, {});
      Object.assign(this.attack, { weapon: this.weapon, power: this.from.power });
      this.emitSwing();
    } else if (this.t > SecondCut.delay + SecondCut.active) this.attack = null;
    if (this.t > SecondCut.delay + 0.2) this.gone = true;
  }
  emitSwing() { this.game.bus.emit('second.cut', { who: this.id, move: this.from.name, x: this.x, y: this.y, weapon: this.weapon?.druh ?? null }); }
}

export const STONE_DELAY = 0.05;
/** Kámen, který vyrazí ze země po úderu kladivem. Společné `hit`: jeden soupeř dostane nejvýš dvěma. */
export class Stone extends Body {
  constructor(hero, attack, { x, y }, delay, index, struck) {
    const { rocks, box, ...rest } = attack.move, scale = lerp(1, attack.move.chargeScale, attack.power);
    super(hero.game, 'kamen', x, y, 24, 30 + index * 3);
    Object.assign(this, { delay, index, struck, dir: hero.facing, state: 'waiting', weapon: attack.weapon });
    this.blow = { ...rest, damage: Math.round(rocks.damage * scale), poise: rocks.poise * scale, knock: [40, -210], hitstop: 0.05, chargeScale: 1, tech: null };
    this.name = attack.name;
  }
  get facing() { return this.dir ?? 1; }
  view(alpha) { return { ...super.view(alpha), index: this.index, weapon: this.weapon }; }
  update(dt) {
    this.t += dt;
    if (this.state === 'waiting' && this.t >= this.delay) {
      this.state = 'rising'; this.t = 0;
      this.arm('hero', this.name, this.blow, {}); this.attack.weapon = this.weapon;
      for (const e of this.game.enemies) if ([...this.struck].filter(id => id === e.id || id === `${e.id}+`).length > 1) this.attack.hit.add(e.id);
      this.game.bus.emit('stone', { who: this.id, index: this.index, strength: 0.6, x: this.x, y: this.y });
    } else if (this.state === 'rising' && this.t > 0.12) {
      for (const id of this.attack.hit) this.struck.add(this.struck.has(id) ? `${id}+` : id);
      this.attack = null; this.state = 'standing';
    } else if (this.state === 'standing' && this.t > 0.6) this.gone = true;
  }
}

/** Hangs until a move with `ringsBell` is used under it, then falls once and stays on the ground. */
export class Bell extends Body {
  static reach = 36;
  static damage = 40;
  static stagger = 2.5;
  constructor(game, entity) {
    super(game, 'bell', entity.px, entity.py, 30, 28);
    this.id = entity.id; this.state = 'hanging';
  }
  drop(by) {
    if (this.state !== 'hanging' || Math.abs(by.x - this.x) > Bell.reach || by.y < this.y) return;
    this.state = 'falling'; this.t = 0;
    this.game.bus.emit('bell.fall', { who: this.id, target: by.id, x: this.x, y: this.y });
  }
  update(dt) {
    this.t += dt;
    if (this.state !== 'falling') return;
    this.vy = Math.min(this.vy + 1100 * dt, 520);
    this.y += this.vy * dt;
    for (const e of this.game.enemies) {
      if (e.dead || this.struck || Math.abs(e.x - this.x) > Bell.reach || this.y < e.y - e.h || this.y > e.y + 4) continue;
      this.struck = e.id;
      this.game.freeze(0.16); this.game.camera.shake(0.9);
      e.hurtBy(Bell.damage, 'bell');
      if (!e.dead) e.staggerNow('bell', Bell.stagger);
    }
    if (!this.game.level.solidAt(this.x, this.y)) return;
    this.y = Math.floor(this.y / 16) * 16;
    this.vy = 0; this.state = 'fallen'; this.t = 0;
    this.game.camera.shake(0.4);
    this.game.bus.emit('bell.land', { who: this.id, hit: this.struck ?? null, strength: 1, x: this.x, y: this.y });
  }
}

