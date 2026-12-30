// Kování jednoho kusu: čistá pravidla bez kreslení. Mistr ťukne, kam to má přijít, a o dobu později má dopadnout kladivo.
export const PERFECT = .075, GOOD = .155, COLD = .3, BURN = 1.12;
const COOL = .045, WARM = .62, REST = .55;

export class Piece {
  /** spec z design/vydelky.json; um = vlastnost hrdiny, širší okno pro úder */
  constructor(spec, { um = 1 } = {}) {
    this.spec = spec; this.beat = spec.takt; this.ease = (um - 1) * .008;
    this.parts = [...spec.dily].map(kind => ({ heavy: kind === 'h', left: 1, bend: 0 }));
    this.heat = .15; this.at = 0; this.grades = []; this.faults = 0; this.burnt = 0;
    this.heating = false; this.clock = -REST; this.tapped = false; this.missed = 0; this.t = 0;
  }
  get part() { return this.parts[this.at] ?? null; }
  get done() { return this.at >= this.parts.length; }
  get cold() { return this.heat < COLD; }
  /** Čas do správného úderu v sekundách; null, dokud mistr neťukl. */
  get due() { return this.tapped ? this.beat - this.clock : null; }
  /** Jak vysoko má mistr kladívko, 0 až 1. */
  get lift() { return this.heating || this.done || this.cold || this.tapped ? 0 : Math.max(0, Math.min(1, 1 + this.clock / this.beat)); }
  /** 0 až 1: šmejd až mistrovský kus */
  get quality() {
    if (!this.grades.length) return 0;
    const mean = this.grades.reduce((a, b) => a + b, 0) / this.grades.length;
    return Math.max(0, Math.min(1, mean - this.faults * .055 - this.burnt * .35));
  }

  hold(on) { if (this.done || this.heating === on) return; this.heating = on; this.tapped = false; this.clock = -REST - this.beat; }

  /** Vrací, co se stalo: 'tap' | 'miss' | 'burn' | 'cold' | null */
  update(dt) {
    if (this.done) return null;
    this.t += dt;
    if (this.heating) {
      this.heat = Math.min(1.3, this.heat + WARM * dt);
      if (this.heat > BURN) { this.burnt += dt; return 'burn'; }
      return null;
    }
    const was = this.cold; this.heat = Math.max(0, this.heat - COOL * dt);
    if (this.cold) { this.tapped = false; this.clock = -REST; return was ? null : 'cold'; }
    this.clock += dt;
    if (!this.tapped && this.clock >= 0) { this.tapped = true; return 'tap'; }
    if (this.tapped && this.clock > this.beat + GOOD + this.ease) { this.tapped = false; this.clock -= this.beat * 2; this.missed++; return 'miss'; }
    return null;
  }

  /** Úder. Vrací { result: 'perfect' | 'good' | 'off' | 'cold' | 'soft' | 'hard', done } nebo null */
  strike(heavy = false) {
    if (this.done || this.heating) return null;
    const { part } = this, side = this.grades.length % 2 ? 1 : -1;
    if (this.cold) { this.faults++; return { result: 'cold' }; }
    const off = this.tapped ? Math.abs(this.clock - this.beat) : Infinity;
    if (off > GOOD + this.ease) { this.faults++; part.bend += side; if (this.tapped) { this.tapped = false; this.clock = -this.beat; } return { result: 'off' }; }
    this.tapped = false; this.clock -= this.beat * 2;          // takt běží dál od mistrova ťuknutí, ne od hráčovy ruky
    if (part.heavy && !heavy) { part.left = .5; part.heavy = false; this.faults += 2; return { result: 'soft' }; }
    if (!part.heavy && heavy) { part.bend += side * 2; part.left = 0; this.grades.push(.45); this.at++; return { result: 'hard', done: this.done }; }
    const perfect = off <= PERFECT + this.ease;
    part.left = 0; this.grades.push(perfect ? 1 : .78); this.at++;
    return { result: perfect ? 'perfect' : 'good', done: this.done };
  }
}

export const gradeOf = (quality, grades) => grades.find(g => quality >= g.od) ?? grades.at(-1);
export const payFor = (spec, grade) => Math.round(spec.cena * grade.cena);
