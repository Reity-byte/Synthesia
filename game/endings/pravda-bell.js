// Velký zvon ve věži. Kdo zvoní, ten ho spustí a rozhoupe; zvon pak bere každého, kdo stojí uprostřed.
import { Body } from '../../core/src/bodies.js';
import { MOVES } from '../../core/data/moves.js';
import { HANG, SHOW } from './pravda-show.js';

const LOWER = .9, RAISE = 1.1, TURN = 2.6, WIDE = 1.02, KEEP = .93, ease = k => k * k * (3 - 2 * k);

export class GreatBell extends Body {
  constructor(game, onPass = () => {}) { super(game, 'velkyzvon', HANG.x, HANG.y + HANG.rest, 48, 44); Object.assign(this, { state: 'hanging', onPass, a: 0, len: HANG.rest, side: 1, passes: 0 }); }
  /** side = na kterou stranu se nejdřív zvedne, turns = kolikrát projde středem. */
  swing(side, passes = 4) { if (this.state === 'swinging' || this.state === 'lowering') return false; Object.assign(this, { state: 'lowering', t: 0, side, passes, from: [this.a, this.len], swung: 0, wide: WIDE }); return true; }
  rest() { if (this.state !== 'hanging') Object.assign(this, { state: 'rising', t: 0, from: [this.a, this.len], attack: null }); }
  get dangerous() { return Boolean(this.attack); }
  update(dt) {
    this.t += dt;
    if (this.state === 'lowering') {
      const k = ease(Math.min(1, this.t / LOWER)); this.a = this.from[0] + (this.side * WIDE - this.from[0]) * k; this.len = this.from[1] + (HANG.low - this.from[1]) * k;
      if (this.t >= LOWER) { this.state = 'swinging'; this.t = 0; this.arm('zvon', 'zvonrana', MOVES.zvonrana, { defeat: 'knockout' }); }
    } else if (this.state === 'swinging') {
      const half = TURN / 2, n = Math.floor(this.t / half);
      if (n > this.swung) { this.swung = n; this.attack.hit.clear(); if (n >= this.passes) return this.rest(); }
      const u = this.t / half - n, dir = this.side * (n & 1 ? -1 : 1), before = this.a; this.a = dir * WIDE * KEEP ** (n + u) * Math.cos(u * Math.PI);
      if (Math.sign(before) !== Math.sign(this.a)) this.onPass(this);
    } else if (this.state === 'rising') { const k = ease(Math.min(1, this.t / RAISE)); this.a = this.from[0] * (1 - k); this.len = this.from[1] + (HANG.rest - this.from[1]) * k; if (k >= 1) this.state = 'hanging'; }
    const x = HANG.x + Math.sin(this.a) * this.len; this.vx = (x - this.x) / dt; this.x = x; this.y = HANG.y + Math.cos(this.a) * this.len; SHOW.a = this.a; SHOW.len = this.len;
  }
}
