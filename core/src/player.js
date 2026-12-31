import { SCHOOLS } from '../data/schools.js';
import { WEAPONS } from '../data/weapons.js';
import { Actor, GRAVITY } from './actor.js';
import { MANA, installCasting } from './magic.js';
import { SecondCut } from './bodies.js';
import { approach, clamp } from './physics.js';
import { TECHNIQUES } from './techniques.js';

/** Movement and combat feel of the hero. Everything worth tuning is here. */
export const FEEL = {
  run: 138, accel: 1500, brake: 1900, turn: 2600, airAccel: 1050, airBrake: 500,
  jump: 290, coyote: 0.10, jumpBuffer: 0.13, cutGravity: 2.3, fallGravity: 1.35, apexGravity: 0.55, apexSpeed: 42,
  maxFall: 370, fastFall: 460,
  dodgeSpeed: 300, dodgeTime: 0.25, dodgeInvuln: [0.02, 0.21], dodgeCooldown: 0.22,
  attackBuffer: 0.22, finishBuffer: 0.45, comboMemory: 0.28, airHits: 3,
  chargeTime: 0.65, chargeMin: 0.10, tap: 0.24,     // tap: a heavy let go sooner than this may finish a series
  parryWindow: 0.15, parryCooldown: 0.35, guardMax: 100, guardRegen: 32, guardRegenDelay: 0.9,
  hurtInvuln: 0.6,
};

/** Bare hands, in the same shape as an entry of WEAPONS. */
const FISTS = { first: 'light1', dash: 'dashLight', air: 'airLight', heavy: 'heavy', slam: 'slam', charge: FEEL.chargeTime, run: 1, dodge: FEEL.dodgeCooldown, trait: {} };
/** The same arms in the hands of somebody who has mastered them. */
const MASTERED = new Map();
const mastered = (style, arms) => { if (!MASTERED.has(style)) MASTERED.set(style, { ...arms, trait: { ...arms.trait, ...SCHOOLS[style].mistr } }); return MASTERED.get(style); };

export class Player extends Actor {
  constructor(game, x, y, hp) {
    super(game, { id: 'hero', kind: 'hero', team: 'hero', x, y, w: 12, h: 26, hp: game.heroMods.maxHp, poise: 1 });
    this.hp = hp ?? this.maxHp;
    this.guard = this.maxGuard = FEEL.guardMax;
    this.guardIdle = 0; this.sinceGuard = 9; this.parryT = 0;
    this.coyote = 0; this.jumping = false; this.airDodge = true; this.airHits = 0; this.dodgeCd = 0;
    this.comboNext = null; this.comboT = 0;
    this.chargeLevel = 0; this.perfect = false;
    this.mana = this.magic?.max ?? 0;
    this.spell = 'jiskra'; this.ward = null;   // the spell being said, the silence that swallows one blow
    this.riposteT = 0; this.readyT = 0;        // after a parry, after a perfect dodge
    this.focus = null;                         // where the camera looks while the hero is away for a flash
    this.flashes = 0;
    this.ran = this.sprinting = false; this.airJumps = 0; this.dodges = 0;    // gifts: a run that follows a held dodge, further jumps, dodges in a row
    this.chain = 0; this.finisher = 0;         // light blows of this series that landed; let go sooner than this and the charge is a finisher
  }

  /** How the hero fights now: a weapon from data/weapons.js, or fists. */
  get arms() { const { style } = this, arms = WEAPONS[style] ?? FISTS; return this.learned('mistr') ? mastered(style, arms) : arms; }
  get armed() { return this.style !== 'pesti'; }
  /** Kind of the weapon in hand, or 'pesti'. */
  get style() { const druh = this.game.heroWeapon?.druh; return WEAPONS[druh] ? druh : 'pesti'; }
  /** A multiplier from heroMods (game/bonuses.js lists them), 1 when nobody gave any. */
  bonus(key) { return this.game.heroMods[key] ?? 1; }
  get dodgeWait() { return this.arms.dodge * this.bonus('dashCooldown'); }
  get chargeTime() { return this.arms.charge / this.bonus('chargeSpeed'); }
  /** What a teacher has taught the hero for this style (data/schools.js), or null. */
  learned(lesson) { const { style } = this; return this.game.heroMods.skills?.[style]?.includes(lesson) ? SCHOOLS[style]?.[lesson] ?? null : null; }

  startAttack(name, power = 0) {
    const weapon = this.armed ? this.game.heroWeapon : null;
    super.startAttack(name, power);
    this.attack.weapon = weapon; this.rate = (weapon?.rychlost ?? 1) * this.bonus('attackSpeed');
    this.technique?.begin?.(this, this.attack);
  }
  get technique() { return TECHNIQUES[this.attack?.move.tech]; }

  setState(state, length) { if (this.focus) this.focus = null; super.setState(state, length); }

  /** Nearest foe in front, at about the same height. */
  foeAhead(reach, drop = 34) {
    let best = null, bestD = reach;
    for (const e of this.game.enemies) {
      const d = (e.x - this.x) * this.facing;
      if (!e.dead && d > -4 && d - e.w / 2 <= bestD && Math.abs(e.y - this.y) < drop) { best = e; bestD = d; }
    }
    return best;
  }
  /** Vanishes here and is there at once. */
  jumpTo({ x, y }, back = false) {
    const from = this.x;
    this.x = this.px = x; this.y = this.py = y; this.vx = 0;
    this.flashed = { n: ++this.flashes, from, to: x, back };
    this.emit('flash', { from, to: x, back, move: this.attack?.name });
  }
  view(alpha) {
    const a = this.attack;
    return { ...super.view(alpha), weapon: this.armed ? this.game.heroWeapon : null, power: a?.power ?? 0, hit: a?.hits ?? 1, leapt: Boolean(a?.leapt),
      blink: this.flashed ?? null, ready: this.arms.trait.pohotovost && this.readyT > 0 || this.arms.trait.odveta && this.riposteT > 0,
      mana: this.magic ? this.mana : 0, maxMana: this.magic?.max ?? 0, castForm: this.state === 'cast' ? this.castForm : null, spell: this.spell, sprint: this.sprinting };
  }

  /** Forgets one of its own skills for a while. A different one each time. */
  seal(seconds) {
    const all = ['dodge', 'heavy', 'guard', ...(this.magic ? ['magic'] : [])], skill = all[(this.seals = (this.seals ?? -1) + 1) % all.length];
    this.sealed = { skill, t: seconds, of: seconds }; this.chargeLevel = 0; this.emit('seal', { skill, seconds });
  }
  /** The input as the hero remembers it: presses for the forgotten skill go nowhere. */
  remembered(input) {
    const lost = this.sealed?.skill; if (!lost) return input;
    const deny = (name, args) => { if (args[0] !== lost) return input[name](...args); if (name === 'consume' && input.consume(...args)) this.emit('seal.deny', { skill: lost }); return false; };
    return { get axis() { return input.axis; }, held: (...a) => deny('held', a), buffered: (...a) => deny('buffered', a), consume: (...a) => deny('consume', a), waited: a => input.waited(a) };
  }

  update(dt, input) {
    if (this.sealed && (this.sealed.t -= dt) <= 0) { const { skill } = this.sealed; this.sealed = null; this.emit('seal.end', { skill }); }
    input = this.remembered(input);
    this.maxHp = this.game.heroMods.maxHp;
    this.tickTimers(dt);
    this.coyote = this.onGround ? FEEL.coyote : Math.max(0, this.coyote - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.parryT = Math.max(0, this.parryT - dt);
    this.riposteT = Math.max(0, this.riposteT - dt);
    this.readyT = Math.max(0, this.readyT - dt);
    this.sinceGuard += dt;
    this.guardIdle += dt;
    if (this.guardIdle > FEEL.guardRegenDelay) this.guard = Math.min(this.maxGuard, this.guard + FEEL.guardRegen * dt);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) { this.comboNext = null; if (this.state !== 'attack') this.chain = 0; }
    this.gainMana(MANA.perSecond * dt);
    this.game.heroMods.tick?.(dt);
    if (this.onGround) { this.airDodge = true; this.airHits = 0; this.airJumps = this.game.heroMods.airJumps ?? 0; }
    if (!input.held('dodge')) this.ran = false;      // the press that dodged goes on as a run until it is let go
    this.sprinting = Boolean(this.ran && this.game.heroMods.sprint && input.axis && this.state === 'free');
    if (this.dodges && this.state !== 'dodge' && (this.dodgeT -= dt) <= 0) this.dodges = 0;
    this[`_${this.state}`](dt, input);
    this.setAnim(this.pickAnim(input), dt);
  }

  // --- states -----------------------------------------------------------

  _free(dt, input) {
    this.steer(dt, input.axis);
    if (this.tryDodge(input) || this.tryJump(input) || this.tryAttack(input) || this.tryMagic(input) || this.tryGuard(input)) return this.fall(dt, input);
    this.fall(dt, input);
  }

  _attack(dt, input) {
    const a = this.attack, m = a.move;
    if (a.landed && !a.counted) { a.counted = true; this.chain = m.heavy || !this.onGround ? 0 : this.chain + 1; }
    const cancellable = a.phase === 'recovery' && a.t >= m.cancel;
    // A dodge gets you out of anything except the blow itself; a jump only out of a blow that landed.
    if (a.phase !== 'active' && !m.dive && this.tryDodge(input)) return this.fall(dt, input);
    if (a.phase === 'recovery' && (a.landed || cancellable) && this.tryJump(input)) return this.fall(dt, input);
    if (cancellable && (this.tryAttack(input, m.next) || this.tryMagic(input) || this.tryGuard(input))) return this.fall(dt, input);

    const technique = this.technique, phase = a.phase, blow = a.hits;
    let moved = false;
    if (technique?.move) moved = technique.move(this, a, dt, input);
    if (moved) { /* the technique moves the hero itself */ }
    else if (m.dive) {
      if (a.phase === 'startup') { this.vx = approach(this.vx, 0, 900 * dt); this.vy = a.t < m.startup ? 0 : m.dive; }
      else this.friction(1400, dt);
    } else if (this.onGround) this.friction(a.phase === 'startup' ? 900 : 700, dt);
    else this.steer(dt, input.axis, false);

    const wasStartup = phase === 'startup';
    if (!this.updateAttack(dt)) {
      this.comboNext = m.next ?? null; this.comboT = FEEL.comboMemory;
      this.setState('free');
    } else if (m.dive && wasStartup && a.phase === 'active') this.emit('slam', { surface: this.surface, strength: 0.9, move: a.name });
    if (this.attack === a && (a.phase !== phase || a.hits !== blow)) { technique?.enter?.(this, a, a.phase); if (a.phase === 'active') this.cutAgain(a); }
    if (moved || this.focus) return;
    if (m.dive && a.phase === 'startup' && a.t >= m.startup) this.physics(dt, 0, m.dive);
    else if (m.dive && a.phase === 'startup') this.physics(dt, 0);
    else this.fall(dt, input);
  }

  _charge(dt, input) {
    if (this.tryDodge(input)) return this.fall(dt, input);
    const before = this.chargeLevel;
    this.chargeLevel = clamp(this.stateT / this.chargeTime, 0, 1);
    if (before < 1 && this.chargeLevel === 1) this.emit('charge.full');
    if (input.axis) this.facing = input.axis;
    this.friction(1100, dt);
    const letGo = !input.held('heavy') && this.stateT >= FEEL.chargeMin;
    if (letGo || this.stateT >= this.chargeTime + 0.8) {
      const end = this.stateT <= this.finisher && this.learned('konec');
      this.chain = 0;
      // A quick tap counts as no charge at all.
      if (end) this.startAttack(end); else this.startAttack(this.arms.heavy, clamp((this.chargeLevel - 0.25) / 0.75, 0, 1));
      this.chargeLevel = 0;
    }
    this.fall(dt, input);
  }

  _dodge(dt, input) {
    const k = this.stateT / FEEL.dodgeTime;
    this.vx = this.facing * FEEL.dodgeSpeed * this.bonus('dashLength') * (1 - 0.55 * k * k);
    if (this.tryMagic(input, 'krok')) return this.fall(dt, input);
    if (this.stateT > 0.09) {
      if (this.onGround && input.consume('light', FEEL.attackBuffer)) {
        const { odveta, odvetaUskok } = this.arms.trait, answer = odvetaUskok && this.riposteT > 0;
        if (answer) this.riposteT = 0;
        this.endDodge(); this.startAttack(answer ? odveta : this.arms.dash);
        return this.fall(dt, input);
      }
      const out = this.onGround && !(this.arms.trait.pohotovost && this.readyT > 0) && this.learned('uskok');
      if (out && input.consume('heavy', FEEL.attackBuffer)) { this.endDodge(); this.chain = 0; this.startAttack(out); return this.fall(dt, input); }
      if (this.tryJump(input)) { this.dodgeCd = this.dodgeWait; return this.fall(dt, input); }
    }
    if (k >= 1) { this.endDodge(); this.ran = input.held('dodge'); }
    if (this.airborneDodge) { this.vy = 0; this.physics(dt, 0); } else this.fall(dt, input);
  }

  _guard(dt, input) {
    this.friction(1500, dt);
    if (this.tryDodge(input) || this.tryJump(input) || this.tryAttack(input) || this.tryMagic(input, 'ticho')) return this.fall(dt, input);
    if (input.axis && Math.abs(this.vx) < 20) this.facing = input.axis;
    if (!input.held('guard') && this.stateT > 0.12) this.setState('free');
    this.fall(dt, input);
  }

  _hurt(dt, input) {
    this.friction(this.onGround ? 700 : 150, dt);
    if (this.stateT >= this.stateLen) this.setState('free');
    this.fall(dt, input);
  }
  _guardBreak(dt, input) { this._hurt(dt, input); }
  _dead(dt) { this.friction(this.onGround ? 500 : 60, dt); this.physics(dt); }

  // --- actions ----------------------------------------------------------

  steer(dt, axis, turn = true) {
    const target = axis * FEEL.run * this.arms.run * this.bonus('run') * (this.game.heroMods.pace ?? 1) * (this.sprinting ? this.bonus('sprint') : 1);
    let rate;
    if (!this.onGround) rate = axis ? FEEL.airAccel : FEEL.airBrake;
    else if (!axis) rate = FEEL.brake;
    else rate = this.vx * axis < 0 ? FEEL.turn : FEEL.accel;
    this.vx = approach(this.vx, target, rate * dt);
    if (axis && turn) this.facing = axis;
  }

  fall(dt, input) {
    let g = GRAVITY, max = FEEL.maxFall;
    if (this.vy >= 0) this.jumping = false;
    if (Math.abs(this.vy) < FEEL.apexSpeed && input.held('jump')) g *= FEEL.apexGravity;
    else if (this.jumping && !input.held('jump')) g *= FEEL.cutGravity;
    else if (this.vy > 0) g *= FEEL.fallGravity;
    if (input.held('down') && !this.onGround && this.vy > 0) { g *= 1.6; max = FEEL.fastFall; }
    const { glide } = this.game.heroMods;
    if (glide && this.vy > 0 && input.held('jump') && !input.held('down')) max = glide;
    this.physics(dt, g, max);
  }

  tryJump(input) {
    const again = this.coyote <= 0;
    if (again && !(this.airJumps > 0) || !input.buffered('jump', FEEL.jumpBuffer)) return false;
    input.consume('jump');
    if (again) this.airJumps--;
    this.setState('free');
    this.coyote = 0;
    if (input.held('down') && this.onGround && this.onOneway) { this.dropT = 0.16; this.vy = 60; this.onGround = false; return true; }
    this.vy = -FEEL.jump;
    this.onGround = false; this.jumping = true; this.squash = 1.22;
    this.emit('jump', { surface: this.surface, strength: 0.5 });
    return true;
  }

  tryDodge(input) {
    if (this.dodgeCd > 0 || (!this.onGround && !this.airDodge) || !input.consume('dodge', 0.18)) return false;
    if (input.axis) this.facing = input.axis;
    this.airborneDodge = !this.onGround;
    if (this.airborneDodge) this.airDodge = false;
    this.perfect = false; this.chargeLevel = 0;
    this.setState('dodge', FEEL.dodgeTime);
    this.emit('dodge', { air: this.airborneDodge });
    return true;
  }
  endDodge() {
    this.dodges++; this.dodgeT = 0.45;
    if (this.dodges < (this.game.heroMods.dodges ?? 1)) { this.dodgeCd = 0; this.airDodge = true; } else { this.dodgeCd = this.dodgeWait; this.dodges = 0; }
    this.setState('free');
  }
  get dodging() {
    return this.state === 'dodge' && this.stateT >= FEEL.dodgeInvuln[0] && this.stateT <= Math.min(FEEL.dodgeTime, FEEL.dodgeInvuln[1] * this.game.heroMods.dodgeInvuln);
  }

  tryAttack(input, next = this.comboNext) {
    // Slow weapons take their time to recover, so a finisher waits for them longer.
    const waited = input.waited('heavy');
    if (input.consume('heavy', this.chain >= 2 && this.learned('konec') ? FEEL.finishBuffer : FEEL.attackBuffer)) {
      if (input.axis) this.facing = input.axis;
      this.comboNext = null;
      if (!this.onGround) { this.jumping = false; this.vy = 0; this.startAttack(this.arms.slam); }
      else if (this.arms.trait.pohotovost && this.readyT > 0) { this.readyT = 0; this.emit('charge.full'); this.startAttack(this.arms.heavy, 1); }
      else { this.finisher = this.chain >= 2 && !(waited > FEEL.tap && input.held('heavy')) ? Math.max(FEEL.chargeMin + 0.03, FEEL.tap - waited) : 0; this.setState('charge'); this.chargeLevel = 0; this.emit('charge.start'); }
      return true;
    }
    if (!this.onGround && this.airHits >= FEEL.airHits) return false;
    if (!input.consume('light', FEEL.attackBuffer)) return false;
    if (!this.onGround) this.airHits++;
    if (input.axis) this.facing = input.axis;
    const { first, air, dash, trait } = this.arms, rush = this.sprinting && Math.abs(this.vx) > FEEL.run * this.arms.run * this.bonus('run') * 1.2;
    if (this.onGround && trait.odveta && this.riposteT > 0) { this.riposteT = 0; next = trait.odveta; }
    this.startAttack(!this.onGround ? air : rush ? dash : next ?? first);
    this.attack.rush = rush;
    this.comboNext = null;
    return true;
  }

  /** Double cut: a moment after the blow a second one follows the same way. Of several blows only the last is doubled. */
  cutAgain(a) {
    const heavy = a.move.heavy || a.move.dive || a.name === 'heavy', share = this.game.heroMods[heavy ? 'doubleHeavy' : 'doubleCut'] ?? 0;
    if (share > 0 && a.move.box.w && a.hits >= (a.count ?? a.move.hits ?? 1)) this.game.bodies.push(new SecondCut(this, a, share));
  }

  tryGuard(input) {
    if (!this.onGround || !input.held('guard')) return false;
    // Tapping the button repeatedly must not give a permanent parry.
    this.parryT = this.sinceGuard >= FEEL.parryCooldown ? FEEL.parryWindow : 0;
    this.sinceGuard = 0;
    this.setState('guard');
    return true;
  }

  onBounce() {
    this.jumping = false; this.airDodge = true; this.airHits = 0;
    if (this.attack?.move.dive) this.setState('free');
  }

  onLand() { this.jumping = false; }

  pickAnim(input) {
    if (this.attack) return this.attack.name;
    if (this.state === 'dodge') return this.airborneDodge ? 'airDodge' : 'dodge';
    if (this.state === 'guard') return this.parryT > 0 ? 'parry' : 'guard';
    if (this.state !== 'free') return this.state;
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (input.axis && this.vx * input.axis < -10) return 'skid';
    if (Math.abs(this.vx) > 12) return 'run';
    return this.squash < 0.93 ? 'land' : 'idle';
  }

}
installCasting(Player);
