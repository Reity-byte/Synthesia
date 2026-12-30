import { STONE_DELAY, Crescent, Stone } from './bodies.js';
import { approach, clamp, lerp, moveBody } from './physics.js';

/*
 * What the heavy attack of each weapon does beyond a box in front of the hero. Hooks, all optional:
 *   begin(p, a)          the attack starts
 *   enter(p, a, phase)   a phase just began (with several blows, 'active' comes for each)
 *   move(p, a, dt, input)  moves the hero in this step; return false to leave it to the ordinary friction and gravity
 */
export const TECHNIQUES = {
  /** Meč: řez letí dál sám. */
  srp: {
    enter(p, a, phase) { if (phase === 'active') p.game.bodies.push(new Crescent(p, a)); },
  },

  /** Katana: bleskem k soupeři, sek a hned zpátky. Plně nabitá projde skrz a zasáhne všechno po cestě. */
  blesk: {
    enter(p, a, phase) {
      if (phase === 'active') {
        const reach = lerp(...a.move.range, a.power), foe = p.foeAhead(reach), through = a.power >= 0.98;
        const wanted = !foe ? reach * 0.7 : Math.abs(foe.x - p.x) + (through ? 1 : -1) * ((foe.w + p.w) / 2 + (through ? 12 : 3));
        a.home = { x: p.x, y: p.y };
        p.focus = { x: p.x, y: p.y, vx: 0, facing: p.facing, onGround: true };
        const from = p.x;
        p.jumpTo(new Probe(p).walk(p.x + p.facing * Math.max(0, wanted)));
        if (through) a.span = [Math.min(from, p.x), Math.max(from, p.x)];
        p.invulnT = Math.max(p.invulnT, 0.4);
      } else if (phase === 'recovery') {
        p.jumpTo(a.home, true);
        p.focus = null;
      }
    },
    move(p, a) { if (a.phase !== 'active') return false; p.vx = p.vy = 0; return true; },
  },

  /** Dýky: zmizí, vynoří se soupeři v zádech a bodá. Tam už zůstane. */
  stin: {
    begin(p, a) { a.count = a.move.hits + Math.round(a.power * a.move.more); },
    enter(p, a, phase) {
      if (phase !== 'active' || a.hits > 1) return;
      const reach = lerp(...a.move.range, a.power), foe = p.foeAhead(reach);
      const goal = foe ? foe.x + p.facing * ((foe.w + p.w) / 2 + 3) : p.x + p.facing * reach * 0.6;
      const spot = new Probe(p).walk(goal);
      if (foe && Math.abs(spot.x - goal) > 2) p.jumpTo(new Probe(p).walk(foe.x - p.facing * ((foe.w + p.w) / 2 + 3)));   // zády ke zdi se za něj nevejde
      else { p.jumpTo(spot); if (foe) p.facing *= -1; }
      p.invulnT = Math.max(p.invulnT, 0.3);
    },
  },

  /** Dýky, naučené zakončení: po ráně odskočí z dosahu. */
  odskok: {
    enter(p, a, phase) { if (phase === 'recovery') { p.vx = -p.facing * a.move.hop; p.emit('dodge', { air: false, hop: true }); } },
  },

  /** Obouručák: skok a dopad celé čepele. Nápřah trvá, dokud je hrdina ve vzduchu. */
  gilotina: {
    move(p, a, dt) {
      const { at, up, gravity, far, stop } = a.move.leap;
      if (a.phase !== 'startup') return false;
      if (!a.leapt && a.t >= at) {
        const time = 2 * up / gravity, foe = p.foeAhead(far + 40);
        a.leapt = true;
        p.vx = p.facing * (foe ? clamp((Math.abs(foe.x - p.x) - stop) / time, 0, far / time) : far * 0.55 / time);
        p.vy = -up; p.onGround = false; p.squash = 1.2;
        p.emit('jump', { surface: p.surface, strength: 0.9 });
      }
      if (!a.leapt) p.friction(1200, dt);
      p.physics(dt, gravity, 520);
      return true;
    },
    enter(p, a, phase) { if (phase === 'active') { p.vx *= 0.2; p.emit('slam', { surface: p.surface, strength: 1, move: a.name }); p.game.camera.shake(0.3 + a.power * 0.4, p.facing); } },
  },

  /** Kopí: výskok o kopí, z vrcholu střemhlav na soupeře. */
  hvezdopad: {
    move(p, a, dt) {
      const { at, up, gravity } = a.move.leap;
      if (a.phase === 'recovery') return false;
      if (a.phase === 'active') { p.physics(dt, 0, 900); if (p.onGround) a.t = a.move.active; return true; }
      if (!a.leapt && a.t >= at) {
        const foe = p.foeAhead(190), away = foe ? Math.abs(foe.x - p.x) : 90;
        a.leapt = true; p.vx = p.facing * clamp((away - 55) * gravity / up, 0, 250); p.vy = -up; p.onGround = false; p.squash = 1.25;
        p.emit('jump', { surface: p.surface, strength: 1 });
      }
      if (!a.leapt) p.friction(1200, dt);
      p.physics(dt, gravity);
      return true;
    },
    enter(p, a, phase) {
      if (phase === 'active') {
        const { dive, far } = a.move.leap, foe = p.foeAhead(far * 0.6, 200), time = Math.max(0.1, new Probe(p).drop() / dive);
        p.vy = dive; p.vx = p.facing * (foe ? clamp((Math.abs(foe.x - p.x) - 10) / time, 0, far * 1.6) : 260);
        p.onGround = false;
      } else if (phase === 'recovery') { p.vx = 0; p.emit('slam', { surface: p.surface, strength: 0.9, move: a.name }); }
    },
  },

  /** Sekera: točí se dokola a jde, kam hráč drží. */
  kolotoc: {
    begin(p, a) { a.count = a.move.hits + Math.round(a.power * a.move.more); },
    move(p, a, dt, input) {
      if (a.phase === 'recovery' || a.phase === 'startup' && a.hits === 1) return false;
      p.vx = approach(p.vx, input.axis * a.move.walk, 900 * dt);
      p.fall(dt, input);
      return true;
    },
  },

  /** Kosa: ostří dosáhne daleko, zahákne každého před hrdinou a přitáhne ho. Druhá rána jde naplno do všech. */
  zen: {
    enter(p, a, phase) {
      if (phase === 'active' && a.hits === 1) {
        const far = p.x + p.facing * lerp(...a.move.range, a.power);
        a.span = [Math.min(p.x, far), Math.max(p.x, far)];
      } else if (phase === 'startup' && a.hits === 2) {
        a.span = null;
        a.pulled = p.game.enemies.filter(e => a.hooked?.has(e.id) && !e.dead && e.state !== 'attack');      // kdo zrovna útočí, ten se zapře
        if (a.pulled.length) p.emit('reap', { strength: Math.min(1, 0.4 + a.pulled.length * 0.2), targets: a.pulled.map(e => e.id) });
      }
    },
    move(p, a, dt) {
      if (a.phase === 'active' && a.hits === 1) a.hooked = new Set(a.hit);
      if (a.phase === 'active' && a.hits === 2 && a.pulled) { for (const e of a.pulled) if (e.state === 'free') e.vx = 0; a.pulled = null; }
      if (a.phase === 'startup' && a.hits === 2) {
        const left = Math.max(dt, a.move.again - a.t);
        a.pulled?.forEach((e, i) => { if (!e.dead && e.state !== 'attack') { const goal = p.x + p.facing * (a.move.pull + i * 5); e.vx = (goal - e.x) / left; e.facing = -p.facing; } });
      }
      return false;
    },
  },

  /** Kladivo: ze země vyráží jeden kámen za druhým. */
  skala: {
    enter(p, a, phase) {
      if (phase !== 'active') return;
      const { first, step, count, delay } = a.move.rocks, n = Math.round(lerp(...count, a.power)), shared = new Set();
      p.emit('slam', { surface: p.surface, strength: 1, move: a.name });
      p.game.camera.shake(0.3 + a.power * 0.3, p.facing);
      const probe = new Probe(p);
      for (let i = 0; i < n; i++) {
        const x = p.x + p.facing * (first + i * step);
        if (Math.abs(probe.walk(x).x - x) > 1) break;
        p.game.bodies.push(new Stone(p, a, probe, STONE_DELAY + i * delay, i, shared));
      }
    },
  },
};

/** A light double of the hero that walks ahead with the ordinary physics: slopes, walls, ledges and all. */
export class Probe {
  constructor(p) { Object.assign(this, { game: p.game, x: p.x, y: p.y, w: p.w, h: p.h, dropT: 0, onGround: true }); }
  /** Walks towards x. Stops at walls, at the ropes of a running fight and before a drop; stays on the last firm spot. */
  walk(goal) {
    const zone = this.game.closedZone, half = this.w / 2, { level } = this.game;
    goal = clamp(goal, half, level.width - half);
    if (zone) goal = clamp(goal, zone.left + half, zone.right - half);
    const dir = Math.sign(goal - this.x);
    let firm = { x: this.x, y: this.y }, loose = 0;
    while (dir && (goal - this.x) * dir > 0.01 && loose < 4) {
      this.vx = dir * Math.min(4, Math.abs(goal - this.x)) * 60; this.vy = 240;
      moveBody(level, this, 1 / 60);
      if (this.hitWall) break;
      if (this.onGround) { loose = 0; firm = { x: this.x, y: this.y }; } else loose++;
    }
    return Object.assign(this, firm);
  }
  /** Pixels from the feet down to the floor, at most 240. */
  drop() {
    const top = this.y;
    for (let i = 0; i < 60; i++) { this.vx = 0; this.vy = 240; moveBody(this.game.level, this, 1 / 60); if (this.onGround) break; }
    return this.y - top;
  }
}
