// Kácení, čistá pravidla. Strom se kýve: když se kloní od hrdiny, zásek se otevře a sekera jde hluboko, když se vrací, sevře ji.
// Kam se udělá první hluboký zásek, tam strom spadne. Kdo seká jen z jedné strany, má ho za chvíli na hlavě.
export const NOTCH = .32, CREAK = 1.25;                    // podíl záseku, který rozhodne o směru; jak dlouho strom praská, než jde k zemi
const TAU = Math.PI * 2;

export class Fell {
  constructor(spec, side = -1) {
    this.spec = spec; this.side = side;                    // kde hrdina stojí: -1 vlevo, 1 vpravo
    this.cuts = { [-1]: 0, 1: 0 }; this.first = 0; this.last = null; this.stuck = 0; this.pulled = 0; this.phase = 0; this.sway = 0;
    this.grades = []; this.falling = 0; this.dir = 0; this.t = 0; this.wedged = 0;
  }
  get hard() { return this.spec.tvrdost; }
  get left() { return Math.max(0, this.hard - this.cuts[-1] - this.cuts[1]); }
  get done() { return this.falling > 0; }
  /** Jak moc je zásek před hrdinou otevřený: -1 sevřený, 1 dokořán. */
  get open() { return this.sway * -this.side; }
  /** Čistota práce 0..1 */
  get quality() { return this.grades.length ? Math.max(0, this.grades.reduce((a, b) => a + b, 0) / this.grades.length - this.wedged * .05) : 0; }
  get jakost() { return this.quality > .82 ? 3 : this.quality > .5 ? 2 : 1; }

  /** Vrací 'pada' v okamžiku, kdy strom dopadne, jinak null. wind = síla větru. */
  update(dt, wind = .2) {
    this.t += dt;
    if (this.done) { const was = this.falling; this.falling += dt; return was < CREAK && this.falling >= CREAK ? 'pada' : null; }
    this.phase += dt * (.46 + Math.min(1, Math.abs(wind)) * .22); this.sway = Math.sin(this.phase * TAU); return null;
  }
  /** how = 'shora' | 'zdola'. Vrací { result: 'cisty' | 'dobry' | 'melky' | 'uvizla', same } nebo null. */
  strike(how) {
    if (this.done || this.stuck) return null;
    const same = this.last === how, { open } = this; this.last = how;
    if (open < -.35) { this.stuck = 3; this.pulled = 0; this.wedged++; this.#cut(.25); return { result: 'uvizla', same }; }
    const result = open > .55 ? 'cisty' : open > 0 ? 'dobry' : 'melky', bite = (this.power ?? 1) * { cisty: 1.2, dobry: .85, melky: .4 }[result] * (same ? .6 : 1);
    this.grades.push(({ cisty: 1, dobry: .72, melky: .3 })[result] * (same ? .8 : 1)); this.#cut(bite); return { result, same };
  }
  #cut(bite) {
    this.cuts[this.side] += bite; if (!this.first && this.cuts[this.side] >= this.hard * NOTCH) this.first = this.side;
    if (this.left <= 0) { this.falling = 1e-6; this.dir = this.first || this.side; }
  }
  /** Páčení sevřené sekery: střídat vlevo a vpravo. Vrací true, když povolila. */
  tug(dir) { if (!this.stuck || dir === this.pulled) return false; this.pulled = dir; return --this.stuck === 0; }
  /** Přejít na druhou stranu kmene. */
  around() { if (this.done || this.stuck) return false; this.side *= -1; this.last = null; return true; }
  /** Teď je správná chvíle jít kolem? */
  get turn() { return this.first === this.side && this.cuts[-this.side] === 0; }
}
