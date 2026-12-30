// Kapsáři na Velkém trhu: čistá pravidla davu. Zloděj nejdřív jde jako každý, pak se někomu přilepí na záda a pak pospíchá.
import { rng } from '../../art/pix.js';
import { DATA, earn, memoOf, seedOf, setWanted, wanted } from './common.js';

const RULES = DATA.kapsari, KINDS = ['kosik', 'nosic', 'ucen', 'hul', 'kupec', 'nuse', 'pani', 'kosik', 'zoldak', 'dite'];
export const LANES = [226, 240, 256], LEFT = -30, RIGHT = 510;
export const watchOf = run => memoOf(run).hlidka ??= { den: 0, smen: 0 };
export function watchRefusal(run) {
  const { day, minutes } = run.today; if (wanted(run) >= 3) return RULES.hledany; if (watchOf(run).den === day) return RULES.hotovo;
  return minutes < RULES.otevreno[0] || minutes >= RULES.otevreno[1] ? RULES.zavreno : null;
}

export class Market {
  constructor(run) {
    this.run = run; this.level = Math.min(2, watchOf(run).smen); this.R = rng(seedOf(run) % 99991 + run.today.day * 131); this.people = []; this.made = 0; this.caught = 0; this.lost = 0; this.wrong = 0; this.pay = 0; this.wait = 2.5; this.events = [];
    for (let i = 0; i < RULES.lidi[this.level]; i++) this.people.push(this.#person(this.rnd(LEFT, RIGHT)));
  }
  rnd(a, b) { return a + this.R() * (b - a); }
  get thief() { return this.people.find(p => p.thief) ?? null; }
  get done() { return this.wrong >= RULES.chyb || this.made >= RULES.zlodeju && !this.thief; }
  #person(x, kind = KINDS[Math.floor(this.R() * KINDS.length)]) { const face = this.R() < .5 ? -1 : 1; return { kind, seed: Math.floor(this.R() * 40), lane: Math.floor(this.R() * 3), x: x ?? (face > 0 ? LEFT : RIGHT), face, v: this.rnd(15, 27), stride: this.rnd(0, 20), wait: 0, thief: null }; }

  step(dt) {
    for (const p of this.people) {
      if (p.thief && p.thief !== 'jde') continue;
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.x += p.face * p.v * dt; p.stride += p.v * dt; if (p.robbed) continue;
      if (this.R() < dt * .06) p.wait = this.rnd(1, 3); if (!p.thief && (p.x < LEFT || p.x > RIGHT)) Object.assign(p, this.#person()); else if (p.thief && (p.x < 30 || p.x > 450)) p.face = p.x < 30 ? 1 : -1;
    }
    this.people = this.people.filter(p => !p.robbed || p.x > LEFT && p.x < RIGHT); while (this.people.length < RULES.lidi[this.level]) this.people.push(this.#person());
    const t = this.thief; if (!t) { if (this.made < RULES.zlodeju && (this.wait -= dt) <= 0) this.#enlist(); return; }
    t.clock += dt;
    if (t.thief === 'jde' && t.clock > t.idle) { t.mark = this.people.filter(p => p !== t && p.lane === t.lane && p.x > 90 && p.x < 390 && p.kind !== 'dite').sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0]; if (t.mark) { t.thief = 'lepi'; t.clock = 0; t.wait = 0; t.mark.wait = 0; } else { t.lane = (t.lane + 1) % 3; t.clock = t.idle - .4; } }
    else if (t.thief === 'lepi') {
      const m = t.mark, to = m.x - m.face * 13, off = to - t.x, by = Math.sign(off) * Math.min(Math.abs(off), 52 * dt); t.x += by; t.stride += Math.abs(by) + dt * 4; t.face = Math.abs(off) > 3 ? Math.sign(off) : m.face; if (Math.abs(off) < 3) t.close = (t.close ?? 0) + dt; m.wait = 0;
      if (t.close > 1.5) { t.thief = 'bezi'; t.clock = 0; t.face = -m.face; m.robbed = true; this.events.push({ co: 'kradez', x: m.x, y: LANES[m.lane] }); }
      else if (m.x < 24 || m.x > 456) m.face *= -1;
    } else if (t.thief === 'bezi') {
      t.x += t.face * 40 * dt; t.stride += 40 * dt; if (t.x < 20 || t.x > 460) t.face *= -1; const left = RULES.na_utek[this.level] - t.clock;
      if (left <= 0) { this.#remove(t); this.lost++; this.wait = this.rnd(1.5, 4); this.events.push({ co: 'utekl', x: t.x, y: LANES[t.lane] }); }
    }
  }
  #enlist() {
    const child = this.made === 2 && memoOf(this.run).kluk === undefined, p = child ? this.#person(this.R() < .5 ? 60 : 420, 'dite') : this.people.filter(q => q.x > 40 && q.x < 440 && !q.robbed && q.kind !== 'dite')[0]; if (!p) return;
    if (child) this.people.push(p); Object.assign(p, { thief: 'jde', clock: 0, idle: this.rnd(1.5, 4), wait: 0, close: 0, child }); this.made++;
  }
  #remove(p) { this.people = this.people.filter(q => q !== p); }
  /** Kdo je v dalekohledu nejblíž středu. */
  at(x, y) { return this.people.filter(p => Math.abs(p.x - x) < 13 && y > LANES[p.lane] - 48 && y < LANES[p.lane] + 5).sort((a, b) => Math.hypot(a.x - x, LANES[a.lane] - 22 - y) - Math.hypot(b.x - x, LANES[b.lane] - 22 - y))[0] ?? null; }
  /** Ukázat na člověka. Vrátí 'chyten' | 'kluk' | 'brzo' | 'omyl' | null. */
  call(x, y) {
    const p = this.at(x, y); if (!p) return null;
    if (p.thief === 'bezi') { this.#remove(p); this.wait = this.rnd(1.5, 4); if (p.child) return 'kluk'; this.took(); return 'chyten'; }
    if (p.thief) { this.#remove(p); this.lost++; this.wait = this.rnd(1.5, 4); return 'brzo'; }
    this.wrong++; this.pay = Math.max(0, this.pay - RULES.srazka); return 'omyl';
  }
  took() { this.caught++; this.pay += RULES.plat; }
  finish() {
    const w = watchOf(this.run); w.den = this.run.today.day; const bad = this.wrong >= RULES.chyb; if (!bad && this.made >= RULES.zlodeju) w.smen++; if (!bad && this.caught >= RULES.odpustit && wanted(this.run)) setWanted(this.run, wanted(this.run) - 1);
    return { plat: earn(this.run, this.pay), konec: bad ? 'vyhozen' : this.lost ? 'ujde' : 'dobre', xp: Math.round(RULES.xp * this.caught / RULES.zlodeju) };
  }
}
