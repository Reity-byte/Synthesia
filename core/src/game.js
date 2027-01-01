import { Aftermath, Bell, Thrown, Wave } from './bodies.js';
import { Camera } from './camera.js';
import { resolveCombat } from './combat.js';
import { Enemy } from './enemy.js';
import { EventBus } from './events.js';
import { parseLevel } from './level.js';
import { Input } from './input.js';
import { approach } from './physics.js';
import { FEEL, Player } from './player.js';
import { SaveStore, createRun, die, memoryStorage, returnsLeft, startNextDay, tickDay } from './save.js';

export const STEP = 1 / 120;
const DYING = 1.5, RETURNING = 1.7, KNOCKED_OUT = 1.8;
/** maxHp in points; damage, heavy, dodgeInvuln multiply; guardCut = share of damage a block stops; earlyTelegraph in s. */
export const HERO_MODS = Object.freeze({ maxHp: 100, damage: 1, heavy: 1, guardCut: 0.7, dodgeInvuln: 1, earlyTelegraph: 0 });
const NO_INPUT = new Input();

/** The whole simulation. Knows nothing about canvas or DOM. */
export class Game {
  constructor({ level, storage = memoryStorage(), bus = new EventBus(), seed = 1 }) {
    this.level = parseLevel(level);
    this.bus = bus;
    this.store = new SaveStore(storage);
    this.settings = { shake: 1, hitstop: 1 };
    /** Read live: change any of it at any time (levels, gifts). Survives loadWorld and loadLevel. */
    this.heroMods = { ...HERO_MODS };
    /** null = fists, else { druh, poskozeni, rychlost, vydrz, rarita, aura, vzhled }, see data/weapons.js. Read live, survives levels. */
    this.heroWeapon = null;
    /** null, or what the arena knows about the hero (src/study.js). */
    this.study = null;
    this.camera = new Camera(this.settings);
    this.seed = seed;
    this.mode = 'menu'; this.modeT = 0;
    this.timeScale = 1; this.slowT = 0; this.hitstop = 0;
    this.combo = 0; this.comboT = 0;
    this.locks = new Set(); this.holdT = 0; this.useArmed = true;
    this.run = this.store.load();
    this.loadWorld();
  }

  random() {                                   // mulberry32: repeatable fights in tests
    let t = this.seed = (this.seed + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // --- run and saving ---------------------------------------------------

  newRun(difficulty) {
    this.run = createRun({ difficulty });
    this.store.save(this.run);
    this.loadWorld();
    this.setMode('play');
    this.bus.emit('run.started', { difficulty, x: this.player.x, y: this.player.y });
  }
  continueRun() {
    if (!this.run) return false;
    this.loadWorld();
    this.setMode('play');
    return true;
  }
  pause() { if (this.mode === 'play') this.setMode('paused'); }
  resume() { if (this.mode === 'paused') this.setMode('play'); }
  toMenu() { this.save(); this.setMode('menu'); }

  save() {
    if (!this.run || !['play', 'paused'].includes(this.mode)) return;
    this.run.today.hp = Math.ceil(this.player.hp);
    if (this.player.magic) this.run.today.mana = this.player.mana;
    this.store.save(this.run);
  }

  /**
   * Replaces the level and keeps the run. Called from inside a simulation step (zone.enter, enemy.died...),
   * it takes effect at the end of that step; otherwise at once. 'level.loaded' says when it is done.
   */
  loadLevel(def, options = {}) {
    const level = parseLevel(def);             // a broken level throws here, at the caller
    if (this.stepping) this.pendingLevel = { level, options };
    else this.enterLevel(level, options);
  }
  enterLevel(level, options) {
    this.gaze = null;                          // a fixed point the camera watches instead of the hero, set by the story
    this.level = level;
    this.loadWorld(options);
    this.bus.emit('level.loaded', { level: level.id, x: this.player.x, y: this.player.y });
  }

  /** Something thrown at the hero. 'throw.result' tells how it ended. */
  throwAt(options) {
    const body = new Thrown(this, options);
    this.bodies.push(body);
    this.bus.emit('throw', { who: body.id, kind: body.kind, x: body.x, y: body.y });
    return body;
  }
  makeWaves(owner) { for (const dir of [-1, 1]) this.bodies.push(new Wave(this, owner, dir)); }

  /** wake: true = start at the entity marked `wake: true` (after a knockout), or an entity id. */
  loadWorld({ wake = false } = {}) {
    const spawn = (wake && this.level.entities.find(e => wake === true ? e.wake : e.id === wake)) || this.level.entities.find(e => e.type === 'player');
    const today = this.run?.today;
    this.player = new Player(this, spawn.px, spawn.py, today?.hp);
    this.enemies = this.level.entities
      .filter(e => e.type === 'enemy' && !today?.defeated.includes(e.id)).map(e => new Enemy(this, e));
    this.props = this.level.entities.filter(e => !['enemy', 'player', 'bell'].includes(e.type)).map(e => ({ ...e }));
    this.bodies = this.level.entities.filter(e => e.type === 'bell').map(e => new Bell(this, e));
    this.actors = [this.player, ...this.enemies];
    this.inZones = new Set();
    this.locks.clear(); this.holdT = 0;
    this.breakCombo();
    this.hitstop = 0; this.slowT = 0; this.timeScale = 1;
    this.camera.reset(spawn.px, spawn.py);
    this.camera.update(STEP, this.player, this.level);
  }

  setMode(mode) {
    const previous = this.mode;
    this.mode = mode; this.modeT = 0;
    this.bus.emit('mode', { mode, previous, x: this.player.x, y: this.player.y });
  }

  sleep() {
    startNextDay(this.run);
    this.store.save(this.run);
    this.loadWorld();
    this.bus.emit('day.started', { day: this.run.today.day, x: this.player.x, y: this.player.y });
  }

  /** Takes control away for dialogue and scenes; nobody attacks meanwhile. Returns the function that gives it back. */
  lockControl() {
    const key = {};
    this.locks.add(key);
    return () => this.locks.delete(key);
  }
  get locked() { return this.locks.size > 0; }

  /** by = the enemy that landed the blow, or null for a fall. */
  playerDefeated(by = null) {
    if (by?.def?.defeat !== 'knockout') return this.playerDied();
    this.player.setState('dead');
    this.setMode('knockedOut');
    this.freeze(0.16); this.slow(0.3, 0.6);
    this.bus.emit('player.knockedOut', { by: by.owner?.id ?? by.id, x: this.player.x, y: this.player.y });
  }

  playerDied() {
    this.player.setState('dead');
    this.setMode('dying');
    this.freeze(0.2); this.slow(0.25, 0.7);
    // Written at once, before any animation, so closing the window cannot undo a death.
    this.outcome = die(this.run).outcome;
    if (this.outcome === 'wiped') this.store.wipe(); else this.store.save(this.run);
    this.bus.emit('player.died', { returnsLeft: returnsLeft(this.run), x: this.player.x, y: this.player.y });
  }

  enemyDied(enemy, by) {
    this.freeze(0.16); this.slow(0.3, 0.45); this.camera.shake(0.6);
    this.run?.today.defeated.push(enemy.id);
    const amount = Math.round((enemy.def.coins ?? 0) * (this.heroMods.coins ?? 1));
    if (this.run) this.run.today.coins += amount;
    const at = { who: enemy.id, x: enemy.x, y: enemy.y };
    this.bus.emit('enemy.died', { ...at, kind: enemy.kind, by });
    if (enemy.def.splits) this.split(enemy);
    if (enemy.def.bursts) this.bodies.push(new Aftermath(this, enemy));
    if (amount) this.bus.emit('coins', { ...at, amount });
    this.save();
  }

  /** What crawls out of a fallen enemy. */
  split(enemy) {
    const { kind, count } = enemy.def.splits;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1, e = new Enemy(this, { id: `${enemy.id}-${i}`, kind, px: enemy.x + side * 8, py: enemy.y });
      Object.assign(e, { zone: enemy.zone, floor: enemy.floor, awake: true, think: 1 + i * 0.4, fought: enemy.fought, pack: enemy.pack });
      e.takePush(side, [130, -170]);
      this.enemies.push(e);
    }
  }

  // --- feel -------------------------------------------------------------

  freeze(seconds) { this.hitstop = Math.max(this.hitstop, seconds * this.settings.hitstop); }
  slow(scale, seconds) { this.timeScale = Math.min(this.timeScale, scale); this.slowT = Math.max(this.slowT, seconds); }
  addCombo() { this.combo++; this.comboT = 1.6; }
  breakCombo() { this.combo = 0; this.comboT = 0; }

  /** Only one enemy strikes at a time; a group stays readable. */
  mayAttack(enemy) { return !this.enemies.some(e => e !== enemy && e.attack && !e.attack.move.errand && e.attack.phase !== 'recovery'); }

  // --- simulation -------------------------------------------------------

  /** Real-time part, once per rendered frame. Returns simulated seconds to run. */
  advanceClock(dt) {
    this.modeT += dt;
    this.camera.updateShake(dt);
    if (this.slowT > 0) this.slowT -= dt;
    else this.timeScale = approach(this.timeScale, 1, dt * 6);
    if (this.mode === 'dying' && this.modeT >= DYING) {
      if (this.outcome === 'wiped') {
        const { difficulty } = this.run;
        this.run = null;
        this.setMode('wiped');
        this.bus.emit('run.wiped', { difficulty, x: this.player.x, y: this.player.y });
      } else {
        this.setMode('returning');
        this.loadWorld();
        this.bus.emit('return.begin', this.returnInfo());
      }
    } else if (this.mode === 'knockedOut' && this.modeT >= KNOCKED_OUT) {
      this.run.today.hp = null; this.run.today.mana = undefined;
      this.loadWorld({ wake: true });
      this.setMode('play');
      this.save();
    } else if (this.mode === 'returning' && this.modeT >= RETURNING) {
      this.setMode('play');
      this.bus.emit('return.end', this.returnInfo());
    }
    return ['play', 'dying', 'knockedOut'].includes(this.mode) ? dt * this.timeScale : 0;
  }
  returnInfo() {
    return { day: this.run.today.day, returnsLeft: returnsLeft(this.run), x: this.player.x, y: this.player.y };
  }

  step(input, dt = STEP) {
    this.stepping = true;
    try { this.simulate(input, dt); } finally { this.stepping = false; }
    if (this.pendingLevel) {
      const { level, options } = this.pendingLevel;
      this.pendingLevel = null;
      this.enterLevel(level, options);
    }
  }

  simulate(input, dt) {
    for (const a of [...this.actors, ...this.bodies]) a.begin();
    this.camera.px = this.camera.x; this.camera.py = this.camera.y;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    input.tick(dt);
    if (this.mode === 'play' && this.updateUse(dt, input)) return;
    if (this.locked) this.player.invulnT = Math.max(this.player.invulnT, 0.1);
    this.moveProps(dt);
    this.player.update(dt, this.locked ? NO_INPUT : input);
    this.study?.update(dt);
    for (const e of this.enemies) e.update(dt);
    for (const b of this.bodies) b.update(dt);
    this.separate();
    this.keepInside();
    resolveCombat(this);
    this.enemies = this.enemies.filter(e => !(e.dead && e.stateT > 2.2));
    this.actors = [this.player, ...this.enemies];
    this.bodies = this.bodies.filter(b => !b.gone);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.breakCombo();
    if (this.mode === 'play') {
      this.run.today.minutes = tickDay(this.run.today.minutes, dt);
      if (!this.player.focus) this.updateZones();
      if (this.player.y > this.level.height + 60) { this.player.hp = 0; this.playerDefeated(); }
    }
    const foe = this.nearestFoe();
    this.camera.update(dt, this.gaze ?? this.player.focus ?? this.player, this.level, foe, foe?.zone?.lockCamera ? foe.zone : null);
  }

  nearestFoe() {
    let best = null, bestD = 300;
    for (const e of this.enemies) {
      const d = Math.abs(e.x - this.player.x);
      if (e.awake && !e.dead && d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  /** Zone with `closed: true` whose fight is on, else null. */
  get closedZone() {
    const z = this.enemies.find(e => e.awake && !e.dead && e.zone?.closed)?.zone;
    return z ?? null;
  }
  keepInside() {
    const z = this.closedZone, p = this.player;
    if (!z) return;
    const x = Math.max(z.left + p.w / 2, Math.min(z.right - p.w / 2, p.x));
    if (x !== p.x) { p.x = x; p.vx = 0; }
  }

  /** Bodies push each other apart gently. A dodge passes through, and a practice dummy never blocks the way. */
  separate() {
    const p = this.player;
    if (p.dead || p.state === 'dodge' || p.focus) return;
    for (const e of this.enemies) {
      if (e.dead || e.def.passive || Math.abs(e.y - p.y) > 22) continue;
      const dx = p.x - e.x, depth = (p.w + e.w) / 2 - Math.abs(dx);
      if (depth <= 0) continue;
      const side = Math.sign(dx) || -p.facing, push = Math.min(depth, 1.6);
      p.nudge(side * push * 0.6);
      e.nudge(-side * push * 0.4);
    }
  }

  updateZones() {
    const { x, y } = this.player;
    for (const z of this.level.zones) {
      const inside = x >= z.left && x < z.right && y >= z.top && y <= z.bottom;
      if (inside === this.inZones.has(z.id)) continue;
      if (inside) this.inZones.add(z.id); else this.inZones.delete(z.id);
      this.bus.emit(inside ? 'zone.enter' : 'zone.leave', { zone: z.id, x, y });
    }
  }

  /** Props with `drift: { speed, from, to }` (tiles) float along and start over, e.g. things in a gutter. */
  moveProps(dt) {
    for (const p of this.props) {
      if (!p.drift) continue;
      const from = p.drift.from * 16, to = p.drift.to * 16;
      const near = Math.abs(p.px - this.player.x) < 26 ? p.drift.nearSpeed ?? p.drift.speed : p.drift.speed;
      p.px += near * dt;
      if (near > 0 ? p.px > to : p.px < to) p.px = from;
    }
  }

  /** Tap or hold on the nearest usable prop. True when it was used in this step. */
  updateUse(dt, input) {
    const prop = this.usable();
    if (!input.held('interact')) this.useArmed = true;
    if (!prop) { this.holdT = 0; return false; }
    if (!prop.use.hold) { if (!input.consume('interact')) return false; }
    else {
      this.holdT = input.held('interact') && this.useArmed ? this.holdT + dt : 0;
      if (this.holdT < prop.use.hold) return false;
    }
    this.holdT = 0; this.useArmed = false;
    this.use(prop);
    return true;
  }

  usable() {
    if (this.locked || this.nearestFoe() || this.player.state !== 'free' || !this.player.onGround) return null;
    const far = p => Math.abs(p.px - this.player.x);       // of two things side by side the nearer one answers
    return this.props.reduce((best, p) => p.use && far(p) < 22 && Math.abs(p.py - this.player.y) < 24 && (!best || far(p) < far(best)) ? p : best, null);
  }
  use(prop) {
    if (prop.use.event === 'sleep') this.sleep();
    else this.bus.emit(prop.use.event, { prop: prop.id, x: prop.px, y: prop.py });
  }

  hud() {
    const p = this.player, t = this.run?.today, prop = this.mode === 'play' ? this.usable() : null;
    return {
      mode: this.mode, modeT: this.modeT, hp: p.hp, maxHp: p.maxHp, guard: p.guard, maxGuard: FEEL.guardMax,
      mana: p.magic ? p.mana : 0, maxMana: p.magic?.max ?? 0,
      combo: this.combo, coins: t?.coins ?? 0, day: t?.day ?? 1, minutes: Math.floor(t?.minutes ?? 420),
      difficulty: this.run?.difficulty ?? null, returnsLeft: this.run ? returnsLeft(this.run) : 0, hasSave: Boolean(this.run),
      prompt: prop ? { text: prop.use.text, x: prop.px, y: prop.py - 30,
        progress: prop.use.hold ? Math.min(1, this.holdT / prop.use.hold) : 0 } : null,
      foes: this.enemies.filter(e => (e.awake || e.sinceHurt < 2) && !e.dead && !e.def.lesson).map(e => ({
        id: e.id, name: e.def.name, hp: e.hp, maxHp: e.maxHp, poise: Math.max(0, e.poise), maxPoise: e.maxPoise,
        staggered: e.state === 'stagger', x: e.x, y: e.y })),
    };
  }
}
