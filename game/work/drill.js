// Pravidla výcviku bez kreslení: zvedání klády (síla) a visení na hrazdě (výška). Čísla a texty jsou v design/vycvik.json.
import data from '../../design/vycvik.json' with { type: 'json' };
import { asLook } from '../../art/look.js';

export const RULES = data;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Co které cvičení mění a které volbě z editoru to odpovídá. */
export const PART = { klada: ['svaly', 'build'], hrazda: ['vyska', 'height'] };
export const gradeOf = quality => RULES.prirustek.find(g => quality >= g.od);

/** Natrénované tělo dnešního rána: { vyska, svaly }. Leží v today, takže smrt vrátí i ten den dřiny. */
export const bodyOfRun = run => ({ vyska: run?.today.vycvik?.vyska ?? 0, svaly: run?.today.vycvik?.svaly ?? 0 });
export const doneToday = (run, id) => run.today.vycvik?.dnes?.[id] !== undefined;
/** Kolik ještě zbývá do stropu. Strop je společný: kdo začal malý, může vyrůst víc. */
export const roomFor = (run, id) => { const [part, pick] = PART[id]; return Math.max(0, RULES.strop - asLook(run.keep.look)[pick] - bodyOfRun(run)[part]); };
/** Zapíše dnešní cvičení. Tělo se změní až ráno. Vrátí, o kolik poroste. */
export function train(run, id, quality) {
  const t = run.today.vycvik ??= { vyska: 0, svaly: 0 }, gain = Math.min(roomFor(run, id), gradeOf(quality).kolik);
  (t.dnes ??= {})[id] = gain; return gain;
}
/** Ráno: co se natrénovalo, to narostlo. Vrátí přírůstky, nebo null. */
export function grow(run) {
  const t = run.today.vycvik; if (!t?.dnes) return null;
  const { klada = 0, hrazda = 0 } = t.dnes; delete t.dnes;
  t.svaly = +(t.svaly + klada).toFixed(2); t.vyska = +(t.vyska + hrazda).toFixed(2);
  return klada || hrazda ? { svaly: klada, vyska: hrazda } : null;
}

/** Kláda: drží se tlačítko a kláda stoupá; pustit se má, když se dotkne provazu (h = 1). */
export class Lift {
  constructor(rules = RULES.klada) { this.rules = rules; this.h = 0; this.state = 'dole'; this.rep = 0; this.scores = []; this.t = 0; }
  get started() { return this.scores.length > 0; }
  get total() { return this.rules.tempo.length; }
  get done() { return this.rep >= this.total; }
  get quality() { return this.scores.reduce((a, b) => a + b, 0) / this.total; }
  hold(down) {
    if (this.done) return null;
    if (down) { if (this.state === 'dole') this.state = 'nahoru'; return null; }
    return this.state === 'nahoru' ? this.#judge() : null;
  }
  #judge() {
    const d = Math.abs(this.h - 1), [result, score] = this.h > 1.2 ? ['prevazil', 0] : d <= .06 ? ['skvele', 1] : d <= .15 ? ['dobre', .7] : this.h >= .55 ? ['nizko', .25] : ['pustil', 0];
    this.scores.push(score); this.state = result === 'prevazil' || result === 'pustil' ? 'padá' : 'dolu'; this.t = 0; return result;
  }
  /** Vrátí výsledek, když kláda přepadne sama, a 'dole', když dosedne na zem. */
  update(dt) {
    this.t += dt;
    if (this.state === 'nahoru') {
      this.h += this.rules.tempo[this.rep] * (.55 + .75 * Math.min(1, this.h)) * dt;       // ze země to jde ztuha
      if (this.h > 1.25) return this.#judge();
    } else if (this.state !== 'dole') {
      this.h = Math.max(0, this.h - dt * (this.state === 'dolu' ? 2.2 : 3.6));
      if (!this.h && this.t > .35) { this.state = 'dole'; this.rep++; return 'dole'; }
    }
    return null;
  }
}

/** Hrazda: kyvadlo. Strká se do něj zleva, hráč zabírá proti pohybu. a = úhel, kladný doprava. */
const W2 = 9, PULL = 3, DRAG = .04, BEST = .88;
export const WARN = .5;                                      // jak dlouho předem je strk vidět
export class Hang {
  constructor(rules = RULES.hrazda) { this.rules = rules; this.t = 0; this.a = 0; this.v = 0; this.next = 0; this.sum = 0; this.fell = false; }
  get started() { return this.t > 3; }
  get done() { return this.fell || this.t >= this.rules.sekund; }
  get quality() { return Math.min(1, this.sum / this.rules.sekund / BEST); }
  get swing() { return Math.hypot(this.a, this.v / Math.sqrt(W2)); }
  /** 0..1 během nápřahu před strkem, jinak null. */
  get windup() { const p = this.rules.strky[this.next]; return p && p[0] - this.t < WARN ? clamp(1 - (p[0] - this.t) / WARN) : null; }
  update(dt, dir = 0) {
    if (this.done) return null;
    this.t += dt; this.v += (-W2 * Math.sin(this.a) - DRAG * this.v + dir * PULL) * dt; this.a += this.v * dt;
    this.sum += clamp(1 - (this.swing - .22) / .36) * dt;
    if (this.swing > .98) { this.fell = true; return 'pad'; }
    const p = this.rules.strky[this.next]; if (p && this.t >= p[0]) { this.next++; this.v += p[1]; return 'strk'; }
    return null;
  }
}
