// Společné pro lov, kácení a těžbu na jednom místě: třísky, spadlé kusy, padající kamení, rány od světa a co hrdina právě sebral.
import { C } from '../../art/palette.js';
import { materialPix } from '../items/art.js';
import { addMaterial } from '../items/bag.js';
import { missing } from '../items/plan.js';
import data from '../../design/sber.json' with { type: 'json' };

export const WORDS = data.hlasky;
/** Stálé číslo místa: tentýž strom je každý den tentýž strom. */
export const stable = text => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h ^ h >>> 15) >>> 0; };
const G = 620, REACH = 15, PULL = 44, PIPS = [C.B2, C.W5, C.F4];

/** Surovina stojí spodkem na (x, y). */
export const stamp = (put, id, x, y, d = 1) => { const { d: px, w, h } = materialPix(id); for (let i = 0; i < px.length; i++) if (px[i]) put(x - (w >> 1) + i % w, y - h + 1 + (i / w | 0), px[i], d); };

export class Field {
  constructor(w) { Object.assign(this, { w, t: 0, parts: [], drops: [], rocks: [], got: [], job: null, loud: 0, timers: [], mine: `${w.run.deaths}`, lastX: 0 }); }
  get game() { return this.w.game; }
  get hero() { return this.w.game.player; }
  get memo() { return this.w.memo; }
  rnd(a, b) { return a + Math.random() * (b - a); }          // jen pro kresbu; o ničem nerozhoduje
  later(s, fn) { this.timers.push({ s, fn }); }
  sound(name, x) { this.w.sound(name, x); }
  solid(x, y) { return this.game.level.solidAt(x, y); }

  // --- třísky a prach ---
  bit(x, y, vx, vy, c, life = .7, g = 340, flat = true) { if (this.parts.length < 260) this.parts.push({ x, y, vx, vy, c, life, g, flat }); }
  burst(x, y, n, colors, pow = 90, dir = 0, g = 340) { for (let i = 0; i < n; i++) this.bit(x + this.rnd(-2, 2), y + this.rnd(-2, 2), dir * this.rnd(.2, 1) * pow + this.rnd(-.4, .4) * pow, -this.rnd(.1, 1) * pow, colors[i % colors.length], this.rnd(.35, .9), g); }

  // --- kusy na zemi ---
  drop(id, jakost, x, y, vx = this.rnd(-40, 40), vy = -this.rnd(90, 160)) { this.drops.push({ id, jakost, x, y, vx, vy, t: 0, rest: false }); }
  take(d) {
    addMaterial(this.w.run, d.id, 1, d.jakost); this.got.push({ id: d.id, jakost: d.jakost, t: -this.got.filter(g => g.t < .3).length * .16 });
    this.sound('world.pickup'); this.dirty = .5; const plan = this.w.run.keep.navrh, need = plan && missing(this.w.run)?.find(m => m.id === d.id);
    if (plan) { const was = this.need?.[d.id]; (this.need ??= {})[d.id] = need?.treba ?? 0; if (need) this.w.say('hrdina', WORDS.navrh.replace('{n}', need.treba - need.mam), 2); else if (was) this.w.say('hrdina', WORDS.navrh_dost, 2); }
  }
  /** Na odchodu se nic neztratí: co hrdina vydobyl a leží u něj, to si vzal. */
  gather() { for (const d of this.drops) addMaterial(this.w.run, d.id, 1, d.jakost); this.drops = []; }

  // --- rána od světa: strom, kamení. Nezabije, jen sundá ze země. ---
  hurt(damage, dir, by) {
    const { hero: p, game } = this; if (p.dead || p.invulnT > 0 || p.state === 'dodge') return false;
    damage = Math.min(damage, p.hp - 1); p.hp -= damage; p.flash = 1; p.takePush(dir || 1, [170, -150]); p.setState('hurt', .4); p.invulnT = 1.2;
    game.freeze(.09); game.camera.shake(.7, dir); game.bus.emit('hit', { who: by, target: 'hero', move: by, dir, x: p.x, y: p.y - 18, damage, strength: .8, critical: false, armored: false }); return true;
  }
  fallRock(x, y, wait = 0) { this.rocks.push({ x, y, vy: 0, wait, r: 3 + Math.random() * 3 | 0, spin: Math.random() * 6 }); }

  update(dt) {
    this.t += dt; this.loud = Math.max(0, this.loud - dt); const { hero: p } = this; this.lastX = p.x;
    for (const q of [...this.timers]) if ((q.s -= dt) <= 0) { this.timers.splice(this.timers.indexOf(q), 1); q.fn(); }
    for (const d of this.drops) {
      d.t += dt; const dx = p.x - d.x, dy = p.y - 6 - d.y, near = Math.hypot(dx, dy);
      if (d.t > .45 && near < PULL && !p.dead) { const k = 210 / (near || 1); d.vx += (dx * k - d.vx) * Math.min(1, dt * 9); d.vy += (dy * k - d.vy) * Math.min(1, dt * 9); d.rest = false; d.x += d.vx * dt; d.y += d.vy * dt; if (near < REACH) { d.gone = true; this.take(d); } continue; }
      if (d.rest) continue; d.vy += G * dt; const x = d.x + d.vx * dt; if (this.solid(x, d.y - 4)) d.vx *= -.4; else d.x = x; d.y += d.vy * dt;
      if (this.solid(d.x, d.y) && d.vy > 0) { while (this.solid(d.x, d.y - 1)) d.y--; d.vy *= -.32; d.vx *= .55; if (d.vy > -26) { d.vy = 0; d.rest = true; } }
    }
    this.drops = this.drops.filter(d => !d.gone);
    for (const r of this.rocks) {
      if ((r.wait -= dt) > 0) continue; r.vy = Math.min(420, r.vy + 700 * dt); r.y += r.vy * dt; r.spin += dt * 7;
      if (Math.abs(r.x - p.x) < r.r + 6 && r.y > p.y - 30 && r.y < p.y) { r.gone = true; this.hurt(13, Math.sign(p.x - r.x) || 1, 'kameni'); }
      if (r.y > p.y - 60 && this.solid(r.x, r.y)) r.gone = true;
      if (r.gone) { this.burst(r.x, r.y - 2, 9, [C.B1, C.V3, C.B3], 90); this.game.camera.shake(.18); }
    }
    this.rocks = this.rocks.filter(r => !r.gone);
    for (const g of this.got) g.t += dt; this.got = this.got.filter(g => g.t < 1.15);
    if (this.dirty && (this.dirty -= dt) <= 0) { this.dirty = 0; this.game.save(); }
  }
  tick() {
    const dt = 1 / 60;
    for (const q of this.parts) { q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; if (q.flat && q.vy > 0 && this.solid(q.x, q.y)) { q.vy = 0; q.vx *= .4; q.g = 0; q.y = Math.round(q.y) - 1; q.flat = false; } }
    this.parts = this.parts.filter(q => q.life > 0);
  }
  paint(put) {
    for (const d of this.drops) stamp(put, d.id, d.x, d.y + 1);
  }
  /** Před postavami: třísky, kamení a co letí do batohu. */
  paintFront(put) {
    for (const q of this.parts) put(q.x, q.y, q.c, 1);
    for (const r of this.rocks) if (r.wait <= 0) for (let j = -r.r - 1; j <= r.r + 1; j++) for (let i = -r.r - 1; i <= r.r + 1; i++) { const d = Math.hypot(i, j) + Math.sin(Math.atan2(j, i) * 3 + r.spin) * .8; if (d < r.r + 1) put(r.x + i, r.y + j, d > r.r ? C.P1 : i + j < -1 ? C.B3 : C.B1, 1); }
    const { hero: p } = this;
    for (const g of this.got) { if (g.t < 0) continue; const up = 50 + (1 - (1 - Math.min(1, g.t * 3)) ** 2) * 14, y = Math.round(p.y - up); if (g.t > .9 && (g.t * 30 | 0) % 2) continue; stamp(put, g.id, Math.round(p.x), y, 3); for (let k = 0; k < g.jakost; k++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(p.x - g.jakost * 2 + k * 4 + a, y + 3 + b, PIPS[g.jakost - 1], 3); }
  }
}
