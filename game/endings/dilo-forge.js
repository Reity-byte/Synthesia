// Kování hřebu: tři látky, tři takty. Hvězda spěchá, srdce tluče po svém a kost nespěchá nikdy. Jen pravidla, nic nekreslí.
import { Piece } from '../work/forge.js';

export const STAGES = [
  { id: 'hvezda', latka: 'ruda_hvezdna', takt: [.46], dily: 'llhll' },
  { id: 'srdce', latka: 'ruda_srdce', takt: [.44, .7], dily: 'lhlhl' },
  { id: 'kost', latka: 'kost_zeber', takt: [.78], dily: 'hhhh' },
];
/** Kus, který střídá délku doby: takt [krátká, dlouhá] zní jako tep. */
export class Beating extends Piece {
  constructor(stage, more) { super({ takt: stage.takt[0], dily: stage.dily }, more); this.takty = stage.takt; }
  get beat() { return this.takty ? this.takty[this.at % this.takty.length] : this.first; }
  set beat(v) { this.first = v; }
}
export class Masterwork {
  constructor({ um = 1 } = {}) { this.um = um; this.at = 0; this.marks = []; this.wait = 0; this.piece = new Beating(STAGES[0], { um }); }
  get stage() { return STAGES[this.at]; }
  get done() { return this.at >= STAGES.length; }
  /** Celý hřeb od hrotu po hlavu: co je hotové, co je pod kladivem a co je zatím hrouda. */
  get parts() { return STAGES.flatMap((s, i) => i < this.at ? [...s.dily].map(() => ({ heavy: false, left: 0, bend: 0 })) : i === this.at ? this.piece.parts : [...s.dily].map(() => ({ heavy: false, left: .12, bend: 0 }))); }
  /** Kolikátý díl je pod kladivem, od hrotu. */
  get index() { return STAGES.slice(0, this.at).reduce((n, s) => n + s.dily.length, 0) + (this.done ? -1 : Math.min(this.piece.at, this.piece.parts.length - 1)); }
  get quality() { return this.marks.length ? this.marks.reduce((a, b) => a + b, 0) / this.marks.length : 0; }
  hold(on) { if (!this.done && !this.wait) this.piece.hold(on); }
  strike(heavy) { return this.done || this.wait ? null : this.piece.strike(heavy); }
  /** Vrací totéž co Piece.update, navíc 'hotovo' (látka je zakovaná) a 'dalsi' (čeká další). */
  update(dt) {
    if (this.done) return null;
    if (this.wait) { if ((this.wait -= dt) > 0) return null; this.wait = 0; this.at++; if (!this.done) this.piece = new Beating(this.stage, { um: this.um }); return 'dalsi'; }
    if (this.piece.done) { this.marks.push(this.piece.quality); this.wait = 1.8; return 'hotovo'; }
    return this.piece.update(dt);
  }
}
export const gradeAt = q => q >= .85 ? 2 : q >= .55 ? 1 : 0;
/** Za jak dlouho dílo na kovadlině zase nabere žár. Lepší ruka, kratší čekání. */
export const recharge = q => 12 - 3 * Math.max(0, Math.min(1, (q - .4) / .55));
