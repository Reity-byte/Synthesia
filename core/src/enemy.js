import { ENEMIES } from '../data/enemies.js';
import { MOVES } from '../data/moves.js';
import { Actor, GRAVITY } from './actor.js';
import { makeSigils } from './magic.js';
import { approach, lerp } from './physics.js';
import { SPELLS } from '../data/spells.js';
import { allows, answer, trust, weightOf } from './study.js';

/** The three ways a hero strikes: light blows, heavy ones, spells. */
export const styleOf = (name, move) => name in SPELLS ? 'kouzla' : move?.heavy || /heavy|slam|konec/i.test(name) ? 'tezke' : 'lehke';

/** Data-driven brawler: closes in, keeps its distance with footwork, telegraphs, strikes, backs off. */
export class Enemy extends Actor {
  constructor(game, entity) {
    const def = ENEMIES[entity.kind];
    if (!def) throw new Error(`Unknown enemy "${entity.kind}"`);
    super(game, { id: entity.id, kind: entity.kind, team: 'foe', x: entity.px, y: entity.py,
      w: def.w, h: def.h, hp: def.hp, poise: def.poise });
    this.def = def;
    this.zone = entity.zone ? game.level.zone(entity.zone) : null;
    this.home = this.x; this.floor = this.y;
    this.phase = 1; this.streak = 0; this.queued = null;
    this.warning = null;                       // { extra, attacks }: longer wind-ups for the first few attacks
    this.awake = false; this.facing = -1;
    this.think = 0; this.pressure = 0; this.sinceHurt = 9; this.hopCd = 0; this.strafe = 0;
    this.cooldowns = new Map();
    this.guard = def.shield?.max ?? def.cover?.max ?? 0; this.turnT = 0;
    this.plate = this.plateMax = def.plate?.max ?? 0;          // armour left
    if (def.sleeps) this.setState('sleep');
    this.burn = null; this.chill = null;       // { t, dps }, { t, rate }: set on fire, stiff with cold
    this.coverT = 0; this.blocked = 0;         // guard raised on purpose, blows it has stopped
  }

  /** Behind the shield: between its own blows, until it throws the shield away. */
  get shielded() { return this.state === 'free' && (Boolean(this.def.shield) && this.phase === 1 || this.coverT > 0); }
  /** What stops the blows now: the shield it carries, or the guard it has raised. */
  get wall() { return this.def.shield && this.phase === 1 ? this.def.shield : this.def.cover; }
  /** Pieces of armour still on, 3 to 0. */
  get pieces() { return this.def.plate ? Math.ceil(this.plate / this.plateMax * 3) : 0; }
  view(alpha) {
    const base = { ...super.view(alpha), form: this.phase, guarding: this.shielded, leader: this.leader ?? false, tint: this.tint ?? null };
    return this.def.plate ? { ...base, pieces: this.pieces, mirror: this.game.heroWeapon } : base;
  }

  update(dt) {
    this.tickTimers(dt);
    if (this.game.level.heights) this.floor = this.game.level.ground(this.x);
    this.sinceHurt += dt;
    this.hopCd = Math.max(0, this.hopCd - dt);
    for (const [k, v] of this.cooldowns) this.cooldowns.set(k, v - dt);
    this.coverT = this.state === 'free' ? Math.max(0, this.coverT - dt) : 0;
    if (this.wall && (this.shielded || this.def.cover)) this.guard = Math.min(this.wall.max, this.guard + this.wall.regen * dt);
    if (this.sinceHurt > 1.4) { this.pressure = 0; this.poise = Math.min(this.maxPoise, this.poise + this.def.poiseRegen * dt); }
    const { enrage } = this.def;
    this.rate = enrage && this.hp < this.maxHp * enrage.below ? enrage.rate : 1;
    this.suffer(dt); this.bend(dt);
    this[`_${this.state}`](dt);
    if (this.zone) {                           // also when beaten: nobody flies out through the ropes
      const half = this.w / 2, x = Math.max(this.zone.left + half, Math.min(this.zone.right - half, this.x));
      if (x !== this.x) { this.hitWall = Math.sign(this.x - x); this.x = x; this.vx = 0; }
    }
    this.setAnim(this.pickAnim(), dt);
  }

  get target() {
    const p = this.game.player;
    if (this.def.passive || p.dead || this.game.locked) return null;
    if (this.zone) {
      // Once awake it still answers someone poking at it from just outside the zone.
      const reach = this.awake ? 60 : 0;
      return p.x > this.zone.left - reach && p.x < this.zone.right + reach ? p : null;
    }
    return Math.abs(p.x - this.x) < (this.def.sight ?? 220) ? p : null;
  }

  _free(dt) {
    const p = this.target;
    if (!p) {
      this.awake = false;
      const back = this.def.passive ? 0 : this.home - this.x;
      this.go(dt, Math.abs(back) > 6 ? Math.sign(back) * this.def.walk : 0);
      if (Math.abs(back) > 6) this.facing = Math.sign(back);
      return this.physics(dt);
    }
    if (!this.awake) {
      this.awake = true; this.think = 0.7;
      this.emit('enemy.alert', { kind: this.kind });
    }
    if (this.errand && this.onGround && this.sinceHurt > 2.6) { this.runErrand(dt); return this.physics(dt); }
    const dx = p.x - this.x, dir = Math.sign(dx) || this.facing;
    const gap = Math.abs(dx) - (this.w + p.w) / 2, rise = this.y - p.y;
    this.turnT = dir === this.facing ? 0 : this.turnT + dt;
    if (this.turnT >= (this.def.turn ?? 0)) { this.facing = dir; this.turnT = 0; }
    this.think -= dt * this.rate;
    if (this.coverT > 0) { this.go(dt, 0); return this.physics(dt); }
    if (answer(this, gap, dt)) return this.physics(dt);
    if (this.facing !== dir && this.def.turn) { this.go(dt, 0); return this.physics(dt); }   // still turning round

    if (this.queued && this.onGround) { const name = this.queued; this.queued = null; this.strike(name); return this.physics(dt); }
    const { patience, counter } = this.def;      // one that never flinches gets out of a beating between its own blows
    if (this.def.steadfast && patience && this.pressure >= patience && this.onGround && this.game.mayAttack(this)) {
      this.pressure = 0;
      if (counter === 'escape') this.escape(); else this.strike(counter);
      return this.physics(dt);
    }
    if (this.def.hops) this.hopAround(p);
    if (this.def.perch && this.think <= 0 && this.onGround && p.onGround && rise > 26 && Math.abs(dx) < 34) {
      this.strike(this.def.perch);             // knocks a hero sitting on a post back down
      return this.physics(dt);
    }
    if ((this.def.jump || rise < 0 && this.onOneway) && this.onGround && this.hopCd <= 0 && p.onGround && Math.abs(rise) > 24 && Math.abs(dx) < 70) this.hop(rise, dx);
    else if (this.think <= 0 && (this.onGround || this.def.fly) && this.game.mayAttack(this) && this.chooseAttack(gap, rise)) {
      return this.physics(dt);
    }
    // Footwork: approach fast from afar, then drift around the preferred distance instead of standing still.
    let speed;
    if (!this.onGround && !this.def.fly) speed = this.vx / this.rate;
    else if (this.perched && this.def.hops) speed = 0;
    else if (this.think <= 0 || gap > this.def.spacing + 45) speed = dir * this.def.run * (1 + 0.3 * trust(this, 'odstup'));
    else if (gap < this.def.spacing - 14) speed = -dir * this.def.walk;
    else speed = dir * this.strafe * this.def.walk * 0.55;
    this.go(dt, speed * this.rate);
    this.physics(dt);
  }

  /** Has work to do somewhere, errand = { x, move }, and minds the hero only for a while after being hit. */
  runErrand(dt) {
    const d = this.errand.x - this.x;
    if (Math.abs(d) <= 6) { this.vx = 0; return this.strike(this.errand.move); }
    this.facing = Math.sign(d); this.go(dt, this.facing * this.def.run * 0.8 * this.rate);
  }

  /** Fire and cold that stay after the blow. Neither makes it flinch, neither wakes its patience. */
  suffer(dt) {
    const { burn, chill } = this;
    if (chill) { this.rate *= chill.rate; if (this.dead || (chill.t -= dt) <= 0) this.chill = null; else if ((chill.tick = (chill.tick ?? 0) - dt) <= 0) { chill.tick = 0.3; this.emit('ore', { kind: 'chlad' }); } }
    if (!burn) return;
    if (this.dead || this.state === 'pile' || this.def.passive) { this.burn = null; return; }
    burn.tick = (burn.tick ?? 0.5) - dt; burn.t -= dt;
    if (burn.tick <= 0) {
      burn.tick += 0.5; const since = this.sinceHurt; this.emit('ore', { kind: 'horeni' }); this.hurtBy(Math.max(1, Math.round(burn.dps / 2)), 'burn'); if (this.sinceHurt === 0) this.sinceHurt = since;
    }
    if (burn.t <= 0) this.burn = null;
  }

  // --- the cult: abilities that bend the rules of a fight ---
  /** Why a blow does nothing right now: 'kniha' (it is being written down), 'svice' (its candles burn), 'navrat' (its time runs back). */
  get refuses() {
    if (this.state === 'vraceni') return 'navrat';
    if (this.attack?.move.ledger && this.attack.phase === 'startup') return 'kniha';
    return this.candles?.some(c => !c.dead) ? 'svice' : null;
  }
  refuse(damage) { this.flash = 0.5; if (this.refuses === 'kniha') this.debt = (this.debt ?? 0) + damage; }
  /** How it fell last time does not work so well again. */
  recall(name, move) { return this.deathBy && this.deathBy === styleOf(name, move) ? 0.35 : 1; }
  bend(dt) {
    const { wards, returns } = this.def;
    if (wards && this.awake && !this.dead) {
      if (this.candles?.length && this.candles.every(c => c.dead)) { this.candles = null; this.darkT = wards.again + wards.stun; this.emit('candles.out'); this.staggerNow('candles', wards.stun); }
      else if (!this.candles && (this.darkT = (this.darkT ?? 0) - dt) <= 0) this.light(wards);
    }
    if (returns && this.state !== 'vraceni') { this.trace ??= []; if ((this.traceT = (this.traceT ?? 0) - dt) <= 0) { this.traceT = 0.05; this.trace.push([this.x, this.y]); if (this.trace.length > 70) this.trace.shift(); } }
  }
  light({ kind, count }) {
    const { game } = this, z = this.zone ?? { left: this.x - 240, right: this.x + 240 }; this.lit = (this.lit ?? 0) + 1;
    this.candles = Array.from({ length: count }, (_, i) => {
      const x = z.left + (z.right - z.left) * (i + 0.5) / count, c = new Enemy(game, { id: `${kind}.${this.id}-${this.lit}-${i}`, kind, px: x, py: game.level.heights ? game.level.ground(x) : this.floor });
      c.system = this.system; c.owner = this.id; return c;
    });
    game.enemies.push(...this.candles); game.actors = [game.player, ...game.enemies]; this.emit('candles.lit', { count });
  }
  _vraceni(dt) {
    this.vx = 0; this.vy = 0; const to = this.trace?.pop(); if (to) [this.x, this.y] = to;
    if (this.stateT < this.stateLen) return;
    this.hp = Math.round(this.maxHp * this.def.returns.hp[this.returned - 1]); this.poise = this.maxPoise; this.pressure = 0; this.trace = []; this.phase = this.returned + 1;
    this.setState('free'); this.think = 0.7; this.emit('enemy.return', { kind: this.kind, count: this.returned, by: this.deathBy });
  }

  hurtBy(damage, by) {
    if (this.refuses) return;
    this.flash = 1; this.sinceHurt = 0;
    if (this.def.passive) return;
    if (this.state === 'sleep') this.wakeUp();
    if (this.state === 'pile') { if (this.stateT > 0.35) { this.setState('dead'); this.game.enemyDied(this, by); } return; }      // scattered before it could get up
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp <= 0 && this.def.rises && !this.risen) { this.risen = true; this.setState('pile', this.def.rises.after); this.emit('enemy.pile', { kind: this.kind }); return; }
    if (this.hp <= 0 && this.def.returns && (this.returned ?? 0) < this.def.returns.hp.length) {
      this.returned = (this.returned ?? 0) + 1; this.deathBy = styleOf(by, MOVES[by]); this.setState('vraceni', this.def.returns.after); this.emit('enemy.rewind', { kind: this.kind, count: this.returned }); return;
    }
    if (this.hp <= 0) { this.setState('dead'); this.game.enemyDied(this, by); return; }
    const next = this.def.phases?.[this.phase - 1];
    if (!next || this.hp > this.maxHp * next.below) return;
    this.phase++;
    this.queued = next.opener ?? null;
    this.emit('enemy.phase', { phase: this.phase });
  }
  get pace() { return this.def.phases?.[this.phase - 2]?.pause ?? 1; }

  /** Ballistic jump that lands on x, y after the given time. */
  leap(x, y, time) {
    const rise = this.y - (y - 5);             // aims a little high, so it comes down onto the edge
    // A quick leap needs stronger gravity: the top is at 70 % of the way, so it is always falling when it lands.
    this.leapGravity = Math.max(GRAVITY, rise / (0.2 * time * time));
    this.vx = (x - this.x) / time;
    this.vy = -rise / time - 0.5 * this.leapGravity * time;
    if (rise < 0) this.dropT = time * 0.85;    // on the way down it must not land on the post it left
    this.onGround = false; this.squash = 1.2;
    this.facing = Math.sign(x - this.x) || this.facing;
    this.emit('jump', { surface: this.surface, strength: 0.6 });
  }
  physics(dt, gravity = this.leapGravity ?? GRAVITY) {
    const a = this.attack;
    if (this.def.fly && (this.state === 'free' || a?.phase === 'startup' || a && !a.move.swoop)) {       // hangs in the air above the hero
      const goal = (this.awake ? Math.min(this.game.player.y, this.floor) : this.floor) - this.def.fly + Math.sin((this.flyT = (this.flyT ?? this.home) + dt) * 3) * 5;
      this.vy = Math.max(-130, Math.min(130, (goal - this.y) * 5)); gravity = 0;
      if (this.onGround) this.vy = Math.min(this.vy, -40);
    }
    super.physics(dt, gravity);
    if (this.onGround || !['free', 'attack'].includes(this.state)) this.leapGravity = null;
  }
  get perched() { return this.onGround && this.y < this.floor - 20; }
  posts() {
    const z = this.zone;
    return this.game.level.posts.filter(l => l.y < this.floor && l.y > this.floor - 90 && (!z || l.x > z.left && l.x < z.right));
  }
  /** Out of a beating: up onto a post on the far side, or a long hop back. */
  escape() {
    const p = this.game.player;
    const far = this.posts().filter(l => Math.abs(l.x - p.x) > 90 && Math.abs(l.x - this.x) < 230);
    const l = far[Math.floor(this.game.random() * far.length)];
    this.setState('free'); this.think = 0.35; this.hopCd = 0.9;
    this.leap(l ? l.x : this.x - this.facing * 90, l ? l.y : this.floor, 0.46);
  }
  /** Moves around on the posts: away from a hero that is close, down again when it wants to strike. */
  hopAround(p) {
    if (this.hopCd > 0 || !this.onGround) return;
    const close = Math.abs(p.x - this.x) < 62;
    if (this.perched && this.think <= 0) {
      let x = p.x - Math.sign(p.x - this.x || 1) * 34;
      const z = this.zone;                     // no room on this side of the hero: come down on the other
      if (z && (x < z.left + 10 || x > z.right - 10)) x = 2 * p.x - x;
      this.leap(x, this.floor, 0.42);
      this.hopCd = 1.2;
      return;
    }
    if (!close && !this.perched && this.game.random() < 0.6) { this.hopCd = 0.7; return; }
    const options = this.posts().filter(l => { const d = Math.abs(l.x - this.x); return d > 12 && d < 190 && Math.abs(l.x - p.x) > 70; });
    this.hopCd = 1 + this.game.random();
    if (options.length) { const l = options[Math.floor(this.game.random() * options.length)]; this.leap(l.x, l.y, 0.46); }
  }

  hop(rise, dx) {
    this.hopCd = 1.3;
    if (rise > 0) { this.vy = -this.def.jump; this.vx = dx * 1.4; this.onGround = false; this.squash = 1.2; this.emit('jump', { surface: this.surface, strength: 0.8 }); }
    else if (this.onOneway) { this.dropT = 0.2; this.onGround = false; this.vy = 60; }
  }

  chooseAttack(gap, rise) {
    const options = this.def.attacks.filter(a =>
      (a.anyHeight || Math.abs(rise) <= 26) && !(this.hp > this.maxHp * (a.below ?? 1)) && !(a.phase > this.phase) && !(a.until < this.phase) &&
      gap >= a.range[0] && gap <= a.range[1] && !(this.cooldowns.get(a.move) > 0) && allows(this, a));
    let roll = this.game.random() * options.reduce((sum, a) => sum + weightOf(this, a), 0);
    const pick = options.find(a => (roll -= weightOf(this, a)) < 0);
    if (!pick) return false;
    this.cooldowns.set(pick.move, pick.cooldown);
    this.strike(pick.move);
    return true;
  }

  strike(name) {
    this.startAttack(name);
    const a = this.attack;
    a.extra = this.game.heroMods.earlyTelegraph;
    if (this.might) a.move = { ...a.move, damage: Math.round(a.move.damage * this.might) };
    const { hold } = this.def.answers ?? {};     // whoever waits for the blow with a parry or a dodge has to wait longer
    if (hold && this.game.random() < Math.max(trust(this, 'odraz'), trust(this, 'uskok') * 0.6)) { a.extra += hold * (0.6 + 0.4 * this.game.random()); a.held = true; }
    if (this.warning?.attacks > 0) { this.warning.attacks--; a.extra += this.warning.extra; }
    this.emit('telegraph', { move: name, kind: this.attack.move.telegraph ?? 'normal' });
  }

  /** How its own blow ended: 'hit', 'blocked', 'parried' or 'dodged'. */
  onResult(result) { if (this.attack) this.attack.result = result; }
  /** Its guard has stopped a blow. After two in a row it hits back. */
  stopped() {
    const riposte = this.def.cover?.riposte; if (!riposte || ++this.blocked < 2) return;
    this.blocked = 0;
    if (this.state === 'free' && this.game.random() < trust(this, 'mackani') && this.game.mayAttack(this)) { this.coverT = 0; this.strike(riposte); }
  }
  /** A blow lands on the armour. Returns the share of damage that gets through. */
  wear(amount) {
    if (!(this.plate > 0)) return 1;
    const before = this.pieces, { cut } = this.def.plate;
    this.plate = Math.max(0, this.plate - amount);
    if (this.pieces < before) this.emit('plate.break', { left: this.pieces, kind: this.kind });
    return 1 - cut;
  }

  /** Up onto the nearest post the dive can reach the hero from. Without one: straight up, hanging in the air until the dive. */
  leapToPost(time, untilDive) {
    if (this.perched) return;
    const near = !this.attack.move.vault && this.posts().filter(l => Math.abs(l.x - this.x) < 150 && Math.abs(l.x - this.game.player.x) < 200)
      .sort((l, m) => Math.abs(l.x - this.x) - Math.abs(m.x - this.x))[0];
    if (near) return this.leap(near.x, near.y, time);
    this.leap(this.x, this.y - 40, time);
    this.leapGravity = 2 * 48 / untilDive ** 2;                          // the top, 48 px up, comes exactly at the dive
    this.vx = 0; this.vy = -this.leapGravity * untilDive;
  }

  _attack(dt) {
    const a = this.attack, m = a.move, p = this.game.player;
    const feinted = m.feint && a.phase === 'startup' && a.t >= m.feint + a.extra;
    if (feinted && !a.feinted) { a.feinted = true; this.vx = -this.facing * 140; this.emit('feint', { move: a.name }); }
    if (feinted) this.friction(500, dt);
    else if (m.swoop) {
      if (this.def.fly && a.phase === 'startup') { this.vx = approach(this.vx, -this.facing * 30, 500 * dt); this.facing = Math.sign(p.x - this.x) || this.facing; }
      else if (a.phase === 'startup' && !a.leapt && a.t >= m.leapAt + a.extra) { a.leapt = true; this.leapToPost(m.leapTime / this.rate, (this.phaseLength - a.t) / this.rate); }
      if (a.phase === 'startup' && this.onGround) { this.vx = 0; this.facing = Math.sign(p.x - this.x) || this.facing; }
      else if (a.phase === 'active' && this.onGround) a.t = m.active;
      else if (a.phase === 'recovery') this.friction(620, dt);
    } else if (a.phase === 'startup') {
      if (m.blink && !a.blinked && a.t >= m.blink.at + a.extra) { a.blinked = true; this.vanish(m.blink); }
      // Tracks the hero early in the wind-up, then commits: that is what makes a dodge work.
      if (this.windup < 0.6 && a.hits === 1 && p.x !== this.x && !m.errand) this.facing = Math.sign(p.x - this.x);
      this.vx = approach(this.vx, m.errand ? 0 : -this.facing * 14, 700 * dt);
    } else if (m.run && a.phase === 'active') {
      this.vx = this.facing * m.run;
      if (a.landed && !m.keepGoing) a.t = m.active;
    } else this.friction(620, dt);

    const wasRecovery = a.phase === 'recovery', wasStartup = a.phase === 'startup';
    if (!this.updateAttack(dt)) this.rest();
    else if (!wasRecovery && a.phase === 'recovery' && a.result === 'dodged' && this.def.answers?.dodge && a.name !== this.def.answers.dodge && this.game.random() < trust(this, 'uskok')) this.strike(this.def.answers.dodge);
    else if (!wasRecovery && a.phase === 'recovery' && m.chain && p.hp > 0 && this.hp <= this.maxHp * (m.chainBelow ?? 1) && this.game.random() < m.chainChance) this.strike(m.chain);
    else if (wasStartup && a.phase === 'active') this.release(m, p);
    this.physics(dt, m.swoop && a.phase === 'active' ? 0 : undefined);
    const atEdge = this.zone && (this.x - this.w / 2 <= this.zone.left + 1 && this.vx < 0 || this.x + this.w / 2 >= this.zone.right - 1 && this.vx > 0);
    if (this.attack?.move.run && !this.attack.move.keepGoing && this.attack.phase === 'active' && (this.hitWall || atEdge)) this.staggerNow('wall', this.attack.move.wallStagger);
  }

  /** The moment a blow comes out. */
  release(m, p) {
    if (m.ledger) {                            // nobody lent it anything: it overbalances. Otherwise the marks carry the sum.
      const owed = this.debt ?? 0; this.debt = 0;
      if (!owed) { this.emit('ledger.empty'); return this.staggerNow('ledger', 1.9); }
      m = { ...m, damage: Math.round(Math.min(m.ledger.cap, m.ledger.base + owed * m.ledger.share)) }; this.emit('ledger.pay', { owed, damage: m.damage });
    }
    if (m.swoop) {
      const dx = p.x - this.x, dy = Math.min(p.y, this.floor) - this.y, time = Math.max(0.16, Math.hypot(dx, dy) / m.swoop);
      this.vx = Math.max(-m.swoop, Math.min(m.swoop, dx / time)); this.vy = Math.max(30, dy / time);   // comes down where the hero stands, also from far away
      this.dropT = 0.2; this.onGround = false;
    }
    if (m.throw) this.game.throwAt({ x: this.x + this.facing * 10, y: this.y - (m.throw.y ?? 30), speed: m.throw.speed, kind: m.throw.kind, owner: this, move: m });
    if (m.wave) this.game.makeWaves(this);
    if (m.sigil) makeSigils(this.game, this, m);
    if (m.ringsBell) for (const b of this.game.bodies) if (b.kind === 'bell') b.drop(this);
    const perched = p.onGround && p.onOneway && this.y - p.y > 26 && Math.abs(p.x - this.x) < 44;
    if (perched && this.attack.name === this.def.perch) {
      p.dropT = 0.2; p.vy = 60; p.onGround = false;
      this.emit('post.shake', { strength: 0.8 });
    }
  }

  /** Gone here, there at once: behind the hero, or in front when a wall is in the way. */
  vanish({ behind }) {
    const p = this.game.player, from = this.x, { level } = this.game, z = this.zone, half = this.w / 2 + 1;
    const fits = x => x > (z?.left ?? 0) + half && x < (z?.right ?? level.width) - half && [6, this.h - 2].every(h => !level.solidAt(x - half, p.y - h) && !level.solidAt(x + half, p.y - h)) && level.solidAt(x, p.y + 10);
    const side = Math.sign(p.x - this.x) || 1, x = [p.x + side * behind, p.x - side * behind].find(fits);
    if (x === undefined) return;
    this.x = this.px = x; this.y = this.py = level.heights ? level.ground(x) : p.y; this.vx = 0; this.facing = Math.sign(p.x - x) || this.facing;
    this.emit('blink', { from, to: x });
  }

  rest() {
    if (!this.def.think) { this.setState('free'); return; }   // a dummy plans nothing
    const [min, max] = this.def.think;
    this.think = lerp(min, max, this.game.random()) * this.pace;
    // Some answer with a second blow at once, but never a third.
    if (this.def.burst && this.streak === 0 && this.game.random() < this.def.burst) { this.streak = 1; this.think = 0.12; }
    else this.streak = 0;
    this.strafe = this.game.random() < 0.5 ? -1 : 1;
    this.setState('free');
  }

  _hurt(dt) {
    this.friction(this.onGround ? 520 : 60, dt);
    this.physics(dt);
    if (this.stateT < this.stateLen) return;
    const { patience, counter } = this.def;
    if (patience && this.pressure >= patience && this.target && this.game.mayAttack(this)) {
      this.pressure = 0;
      this.facing = Math.sign(this.game.player.x - this.x) || this.facing;
      if (counter === 'escape') this.escape(); else this.strike(counter);
    } else { this.setState('free'); this.think = Math.min(this.think, 0.25); }
  }

  _stagger(dt) {
    this.friction(this.onGround ? 420 : 60, dt);
    this.physics(dt);
    if (this.stateT >= this.stateLen) { this.poise = this.maxPoise; this.pressure = 0; this.rest(); }
  }

  /** Pretends to be a thing. The first blow is always announced like any other. */
  _sleep(dt) {
    this.friction(500, dt); this.physics(dt);
    const p = this.target, { wake, opener } = this.def.sleeps;
    if (!p || Math.abs(p.x - this.x) - (this.w + p.w) / 2 > wake || Math.abs(p.y - this.y) > 40) return;
    this.wakeUp(); this.facing = Math.sign(p.x - this.x) || this.facing; this.queued = opener;
  }
  wakeUp() { this.setState('free'); this.awake = true; this.think = 0.5; this.emit('enemy.alert', { kind: this.kind }); }

  /** A heap on the ground. Gets up again unless someone strikes it. */
  _pile(dt) {
    this.friction(500, dt); this.physics(dt);
    if (this.stateT < this.stateLen) return;
    this.hp = Math.round(this.maxHp * this.def.rises.hp); this.poise = this.maxPoise; this.pressure = 0;
    this.setState('free'); this.think = 0.6; this.emit('enemy.rise', { kind: this.kind });
  }

  _dead(dt) { this.friction(this.onGround ? 380 : 40, dt); this.physics(dt); }

  staggerNow(cause, length = this.def.stagger) {
    this.poise = 0;
    if (cause === 'wall') this.vx = -this.facing * 90;
    this.setState('stagger', length);
    this.emit('stagger', { cause });
  }

  go(dt, speed) { this.vx = approach(this.vx, speed, 700 * dt); }

  pickAnim() {
    if (this.attack) return this.attack.hits > 1 ? this.attack.name + this.attack.hits : this.attack.name;
    if (this.state !== 'free') return this.state;
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (this.coverT > 0) return 'kryt';
    if (Math.abs(this.vx) > 80) return 'run';
    return Math.abs(this.vx) > 8 ? 'walk' : 'idle';
  }
}
