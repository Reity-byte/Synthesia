import { MANA, SPELLS } from '../data/spells.js';
import { approach, clamp } from './physics.js';
import { Body } from './bodies.js';
import { Probe } from './techniques.js';

/** Marked ground: first a warning, then one strike straight up. Walk or dodge out of it. */
export class Sigil extends Body {
  static active = 0.18;
  constructor(game, owner, move, x, y, delay) {
    const { kind, w, h } = move.sigil;
    super(game, kind, x, y, w, h);
    this.state = 'warn'; this.delay = delay; this.owner = owner; this.move = move; this.name = owner.attack.name;
  }
  get progress() { return clamp(this.state === 'warn' ? this.t / this.delay : this.t / (Sigil.active + 0.3), 0, 1); }
  view(alpha) { return { ...super.view(alpha), progress: this.progress }; }
  update(dt) {
    this.t += dt;
    if (this.state === 'warn') {
      if (this.owner.dead) { this.gone = true; return; }   // the spell dies with whoever spoke it
      if (this.t < this.delay) return;
      this.state = 'burst'; this.t = 0;
      this.arm('foe', this.name, { ...this.move, armor: undefined }, this.owner.def);
      this.game.camera.shake(0.25);
      this.game.bus.emit('sigil.burst', { who: this.id, kind: this.kind, x: this.x, y: this.y });
    } else {
      if (this.t > Sigil.active) this.attack = null;
      if (this.t > Sigil.active + 0.3) this.gone = true;
    }
  }
}

/** Marks the ground under the hero, further marks go out to both sides. */
export function makeSigils(game, owner, move) {
  const { count, gap, delay, stagger = 0 } = move.sigil, p = game.player;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, x = p.x + side * Math.ceil(i / 2) * gap;
    const mark = new Sigil(game, owner, move, x, groundAt(game.level, x, p.y), delay + i * stagger);
    game.bodies.push(mark);
    game.bus.emit('sigil', { who: mark.id, kind: mark.kind, x, y: mark.y });
  }
}
function groundAt(level, x, y) {
  if (level.heights) return level.ground(x);
  for (let g = Math.floor((y - 2) / 16) * 16; g < level.height; g += 16) if (level.solidAt(x, g + 1)) return g;
  return y;
}

/** The hero's own spell in flight. */
export class Bolt extends Body {
  constructor(game, player, spell, form) {
    const def = SPELLS[spell][form];
    super(game, form === 'full' ? `${spell}Plna` : spell, player.x + player.facing * 12, player.y - 17 + def.h / 2, def.w, def.h);
    this.vx = player.facing * def.speed; this.pierce = def.pierce;
    const power = game.heroMods.magic?.power ?? 1;
    this.arm('hero', this.kind, { ...def.move, damage: def.move.damage * power }, {});
    this.attack.power = def.power;
  }
  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    if (this.attack?.landed && !this.pierce) return this.end('hit');
    if (this.game.level.solidAt(this.x + this.facing * this.w / 2, this.y - this.h / 2)) return this.end('wall');
    if (this.t > 1.3) this.gone = true;
  }
  end(how) { this.gone = true; this.game.bus.emit('bolt.end', { who: this.id, kind: this.kind, how, x: this.x, y: this.y - this.h / 2 }); }
}

/** The hero's roots: the same strike from the ground, aimed the other way. */
export class HeroRoots extends Body {
  constructor(game, x, y, def, form, delay, struck) {
    super(game, 'koreny', x, y, def.w, def.h);
    Object.assign(this, { state: 'warn', delay, struck, form });
  }
  get progress() { return clamp(this.state === 'warn' ? this.t / this.delay : this.t / (Sigil.active + 0.3), 0, 1); }
  view(alpha) { return { ...super.view(alpha), progress: this.progress, mine: true }; }
  update(dt) {
    this.t += dt;
    if (this.state === 'warn') {
      if (this.t < this.delay) return;
      this.state = 'burst'; this.t = 0;
      armSpell(this, 'koreny', this.form); this.attack.hit = this.struck;
      this.game.bus.emit('sigil.burst', { who: this.id, kind: this.kind, x: this.x, y: this.y });
    } else {
      if (this.t > Sigil.active) this.attack = null;
      if (this.t > Sigil.active + 0.3) this.gone = true;
    }
  }
}
function armSpell(body, id, form) {
  const def = SPELLS[id][form];
  body.arm('hero', id, { ...def.move, damage: def.move.damage * (body.game.heroMods.magic?.power ?? 1) }, {});
  body.attack.power = def.power;
}

/** Silence around the hero. A short one travels with them, a whole word strikes once. */
export class Silence extends Body {
  constructor(game, player, form) {
    const def = SPELLS.ticho[form];
    super(game, 'ticho', player.x, player.y + (form === 'full' ? 16 : 0), def.w ?? def.r * 2, def.h ?? def.r * 2);
    Object.assign(this, { player, form, def, life: def.life ?? 0.4, r: form === 'full' ? def.w / 2 : def.r });
    if (form === 'full') armSpell(this, 'ticho', form); else player.ward = this;
  }
  view(alpha) { return { ...super.view(alpha), form: this.form, r: this.r, left: 1 - this.t / this.life }; }
  update(dt) {
    this.t += dt;
    if (this.form === 'tap') {
      this.x = this.player.x; this.y = this.player.y;
      if (this.player.ward !== this || this.player.dead) this.gone = true;
    } else if (this.t > 0.12) this.attack = null;
    if (this.form === 'tap' || this.t < 0.2) this.swallow();
    if (this.t > this.life) { this.gone = true; if (this.player.ward === this) this.player.ward = null; }
  }
  swallow() {
    for (const b of this.game.bodies) {
      if (b.team !== 'foe' || !b.attack || !b.vx || b.gone || Math.hypot(b.x - this.x, (b.y - b.h / 2) - (this.player.y - 14)) > this.r + 6) continue;
      b.report?.('blocked'); b.gone = true;
      this.player.gainMana(SPELLS.ticho.tap.back);
      this.game.bus.emit('spell.eat', { who: this.id, kind: b.kind, x: b.x, y: b.y - b.h / 2 });
    }
  }
}

/** What stays where the hero was. */
export class Echo extends Body {
  constructor(game, x, y, facing) {
    const def = SPELLS.krok.tap;
    super(game, 'ozvena', x, y, def.w, def.h);
    this.look = facing; this.state = 'warn'; this.fuse = def.fuse;
  }
  get facing() { return this.look; }
  view(alpha) { return { ...super.view(alpha), progress: clamp(this.state === 'warn' ? this.t / this.fuse : this.t / 0.35, 0, 1) }; }
  update(dt) {
    this.t += dt;
    if (this.state === 'warn' && this.t >= this.fuse) {
      this.state = 'burst'; this.t = 0; armSpell(this, 'krok', 'tap');
      this.game.bus.emit('echo.burst', { who: this.id, x: this.x, y: this.y });
    } else if (this.state === 'burst') {
      if (this.t > 0.1) this.attack = null;
      if (this.t > 0.35) this.gone = true;
    }
  }
}

/** What each spell does once it is let go. */
const EFFECTS = {
  jiskra(p, form) {
    if (form === 'full') { p.vx = -p.facing * 90; p.game.camera.shake(0.4, -p.facing); }
    p.game.bodies.push(new Bolt(p.game, p, 'jiskra', form));
  },
  koreny(p, form) {
    const def = SPELLS.koreny, { count, first, gap, delay, stagger } = def[form], { game } = p, struck = new Set(), foe = p.foeAhead(def.reach, 60);
    const start = form === 'tap' && foe ? Math.abs(foe.x - p.x) : first;
    if (form === 'full') game.camera.shake(0.3, p.facing);
    for (let i = 0; i < count; i++) {
      const x = p.x + p.facing * (start + i * gap), probe = new Probe(p);
      if (Math.abs(probe.walk(x).x - x) > 2) { if (i || !foe) break; probe.x = x; probe.y = foe.floor ?? foe.y; }      // a wall or a drop ends the row
      game.bodies.push(new HeroRoots(game, probe.x, probe.y, def, form, delay + i * stagger, struck));
    }
  },
  ticho(p, form) {
    p.game.bodies.push(new Silence(p.game, p, form));
    if (form === 'full') { p.game.camera.shake(0.5); p.game.slow(0.45, 0.25); }
  },
  krok(p) {
    const def = SPELLS.krok, foe = p.foeAhead(def.reach, 48), from = { x: p.x, y: p.y }, dir = p.facing;
    p.game.bodies.push(new Echo(p.game, from.x, from.y, dir));
    if (p.onGround) {
      const goal = foe ? foe.x + dir * ((foe.w + p.w) / 2 + 6) : p.x + dir * def.free, spot = new Probe(p).walk(goal);
      p.jumpTo(spot);
      if (foe && (p.x - foe.x) * dir > 0) p.facing = -dir;
    } else { const air = airStep(p, dir * def.free); p.jumpTo({ x: air, y: p.y }); p.vy = Math.min(p.vy, 0); }
    p.invulnT = Math.max(p.invulnT, 0.28);
  },
};
/** The furthest point sideways through the air before a wall. */
function airStep(p, dx) {
  const { level, closedZone } = p.game, dir = Math.sign(dx);
  let x = p.x;
  for (let d = 4; d <= Math.abs(dx); d += 4) {
    const to = p.x + dir * d, edge = to + dir * p.w / 2;
    if (edge < 0 || edge > level.width || closedZone && (edge < closedZone.left || edge > closedZone.right) || [2, 14, p.h - 2].some(h => level.solidAt(edge, p.y - h))) break;
    x = to;
  }
  return x;
}

/** Mixed into Player. */
export const casting = {
  get magic() { return this.game.heroMods.magic ?? null; },
  knows(id) { return Boolean(this.magic) && (this.magic.known ? this.magic.known.includes(id) : this.magic.spell === id); },
  gainMana(amount) {
    if (!this.magic) return;
    const before = Math.floor(this.mana);
    this.mana = Math.min(this.magic.max, this.mana + amount * this.bonus('manaRegen'));
    if (Math.floor(this.mana) > before) this.emit('mana', { mana: Math.floor(this.mana) });
  },
  /** `how` = the spell the hero's pose asks for; without it the plain one, or the roots with `down`. */
  tryMagic(input, how) {
    if (!this.magic || how && !this.knows(how) || !input.buffered('magic', 0.2)) return false;
    const id = how ?? (input.held('down') && this.knows('koreny') ? 'koreny' : this.magic.spell);
    input.consume('magic');
    if (this.mana < SPELLS[id].tap.cost) { this.emit('magic.empty'); return false; }
    if (input.axis) this.facing = input.axis;
    this.chargeLevel = 0; this.castForm = null; this.spell = id;
    if (id === 'krok') { this.dodgeCd = this.dodgeWait; this.release('tap', SPELLS.krok); return true; }
    this.setState('cast');
    this.emit('cast.start', { spell: id });
    return true;
  },
  _cast(dt, input) {
    const spell = this.magic && SPELLS[this.spell];
    if (!spell || !this.castForm && this.tryDodge(input)) { if (!spell) this.setState('free'); this.chargeLevel = 0; return this.fall(dt, input); }
    if (this.castForm) {                         // already let go: a short follow-through
      if (this.stateT >= this.stateLen) this.setState('free');
    } else {
      const able = this.mana >= spell.full.cost, before = this.chargeLevel, quick = this.bonus('castSpeed'), whole = spell.charge / quick, tap = 0.14 / quick;
      this.chargeLevel = able ? clamp((this.stateT - tap) / (whole - tap), 0, 1) : 0;
      if (before < 1 && this.chargeLevel === 1) this.emit('cast.full', { spell: this.spell });
      if (input.axis) this.facing = input.axis;
      if (this.stateT >= tap && (!input.held('magic') || this.stateT > whole + 1.2)) this.release(this.chargeLevel === 1 ? 'full' : 'tap', spell);
    }
    if (this.onGround) this.vx = approach(this.vx, 0, 900 * dt);
    this.fall(dt, input);
  },
  release(form, spell) {
    const { cost, word } = spell[form], { blood = 0 } = this.magic, { spell: id } = this;
    this.mana -= cost; this.chargeLevel = 0;
    if (blood) this.hp = Math.max(1, this.hp - blood * cost);
    this.setState('cast', (form === 'full' ? 0.34 : 0.2) / this.bonus('castSpeed'));
    this.castForm = form;
    EFFECTS[id](this, form);
    this.emit('cast', { spell: id, form, word, cost });
  },
};
export const installCasting = Player => Object.defineProperties(Player.prototype, Object.getOwnPropertyDescriptors(casting));
export { MANA };
