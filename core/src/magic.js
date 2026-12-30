import { MANA, SPELLS } from '../data/spells.js';
import { approach, clamp } from './physics.js';
import { Body } from './bodies.js';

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

/** Mixed into Player. */
export const casting = {
  get magic() { return this.game.heroMods.magic ?? null; },
  gainMana(amount) {
    if (!this.magic) return;
    const before = Math.floor(this.mana);
    this.mana = Math.min(this.magic.max, this.mana + amount);
    if (Math.floor(this.mana) > before) this.emit('mana', { mana: Math.floor(this.mana) });
  },
  tryMagic(input) {
    if (!this.magic || !input.buffered('magic', 0.2)) return false;
    input.consume('magic');
    if (this.mana < SPELLS[this.magic.spell].tap.cost) { this.emit('magic.empty'); return false; }
    if (input.axis) this.facing = input.axis;
    this.chargeLevel = 0; this.castForm = null;
    this.setState('cast');
    this.emit('cast.start');
    return true;
  },
  _cast(dt, input) {
    const spell = SPELLS[this.magic?.spell];
    if (!spell || !this.castForm && this.tryDodge(input)) { if (!spell) this.setState('free'); this.chargeLevel = 0; return this.fall(dt, input); }
    if (this.castForm) {                         // already let go: a short follow-through
      if (this.stateT >= this.stateLen) this.setState('free');
    } else {
      const able = this.mana >= spell.full.cost, before = this.chargeLevel;
      this.chargeLevel = able ? clamp((this.stateT - 0.16) / (spell.charge - 0.16), 0, 1) : 0;
      if (before < 1 && this.chargeLevel === 1) this.emit('cast.full');
      if (input.axis) this.facing = input.axis;
      if (this.stateT >= 0.14 && (!input.held('magic') || this.stateT > spell.charge + 1.2)) this.release(this.chargeLevel === 1 ? 'full' : 'tap', spell);
    }
    if (this.onGround) this.vx = approach(this.vx, 0, 900 * dt);
    this.fall(dt, input);
  },
  release(form, spell) {
    const { cost, word } = spell[form], { spell: id, blood = 0 } = this.magic;
    this.mana -= cost; this.chargeLevel = 0;
    if (blood) this.hp = Math.max(1, this.hp - blood * cost);
    this.setState('cast', form === 'full' ? 0.34 : 0.2);
    this.castForm = form;
    if (form === 'full') { this.vx = -this.facing * 90; this.game.camera.shake(0.4, -this.facing); }
    this.game.bodies.push(new Bolt(this.game, this, id, form));
    this.emit('cast', { spell: id, form, word });
  },
};
export const installCasting = Player => Object.defineProperties(Player.prototype, Object.getOwnPropertyDescriptors(casting));
export { MANA };
