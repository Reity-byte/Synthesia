// Výcvik se Starostou: pět kroků, nedá se při něm umřít a kdykoli se z něj dá odejít.
import data from '../design/prvni-cast.json' with { type: 'json' };
import { YARD, BENCH } from './scenes/yard.js';

const KEYS = [['left', 'right', 'jump'], ['light'], ['dodge'], ['guard'], ['heavy']];
const PATIENCE = 11;                       // po kolika sekundách bez úspěchu Důra popožene

export class Tutorial {
  constructor({ game, bark, done }) {
    Object.assign(this, { game, bark, done, step: 0, count: 0, t: 0, wait: 0, finished: false, planks: 0 });
    const on = (name, fn) => game.bus.on(name, e => { if (!this.finished) fn(e); });
    this.off = [
      on('hit', e => this.#hit(e)),
      on('throw.result', e => this.#result(e)),
    ];
  }
  stop() { this.finished = true; for (const off of this.off) off(); }

  /** Tvar pro prkno s nápovědou v ui/src/board.js */
  get state() {
    if (this.finished) return null;
    return { step: Math.min(this.step, 5), steps: 5, keys: KEYS[Math.min(this.step, 4)], hold: this.step === 4, task: data.tutorial[Math.min(this.step, 4)].ukol };
  }

  update(dt) {
    if (this.finished) return;
    this.t += dt; this.wait -= dt;
    const p = this.game.player;
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.#next(); return; }
    if (this.step === 0) {
      if (p.x > BENCH.x + BENCH.w) this.over = true;
      const post = YARD.posts[0], x = post.tile * 16 + 8;
      if (this.over && p.onGround && p.y < YARD.ground - 20 && Math.abs(p.x - x) < 16) return this.#ok();
    }
    if ((this.step === 2 || this.step === 3) && this.wait <= 0 && !this.flying) this.#throw();
    if (this.t > PATIENCE) { this.t = 0; this.bark('dura', data.tutorial[this.step].pobidka); }
  }

  #throw() {
    const p = this.game.player, from = p.x > YARD.dura.x ? YARD.dura.x + 18 : YARD.dura.x - 18;
    this.flying = true; this.throwing = .4;
    this.game.throwAt({ x: from, y: YARD.ground - 26, speed: 190, damage: 0, kind: 'repa' });
  }
  #result({ result }) {
    this.flying = false; this.wait = 1.1;
    const good = this.step === 2 ? result === 'dodged' : result === 'blocked' || result === 'parried';
    if (this.step !== 2 && this.step !== 3 || this.rest > 0) return;
    if (good) { this.count++; this.t = 0; if (this.count >= 2) this.#ok(); } else { this.t = 0; this.bark('dura', data.tutorial[this.step].pobidka); }
  }
  #hit(e) {
    if (e.target !== 'starosta' || this.rest > 0) return;
    if (this.step === 1 && e.move === 'light3') this.#ok();
    if (this.step === 4 && e.move === 'heavy') {
      if ((this.game.player.attack?.power ?? 0) < .4) { this.t = 0; return this.bark('dura', data.tutorial[4].pobidka); }
      this.planks = 0; this.game.bus.emit('planks.broken', { x: e.x, y: e.y });
      this.#ok();
    }
  }
  #ok() { this.bark('dura', data.tutorial[this.step].pochvala); this.rest = 1.5; }
  #next() {
    this.step++; this.count = 0; this.t = 0; this.wait = 1.4; this.rest = 0; this.flying = false;
    if (this.step === 4) this.planks = 1;
    if (this.step >= 5) { this.stop(); this.done(); }
  }
}
