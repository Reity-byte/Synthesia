// Skládání: poslední krok vlastního kusu. Hráč usadí rukojeť na trn, omotá ji řemenem a zavěsí ozdoby. Všechno rukama na ponku.
import { drawText } from '../../ui/src/font.js';
import { Lettering } from '../../ui/src/lettering.js';
import { PAL } from '../../ui/src/palette.js';
import { BW, drawBig } from './art.js';
import { lines, paintBoard, plot } from './bench.js';

const LEFT = (480 - BW) / 2, TOP = 60, FIT = 3.5, NEAR = 8, FULL = .94, OVER = 1.14;
const ORDER = ['podsivka', 'rukojet', 'omotka', 'ozdoba', 'latka'];
/** Odkud díl přichází a kudy se kývá: from = odstup, sway = [x, y] výchylka, pace = rychlost. */
const MOVES = { rukojet: { from: [-34, 0], sway: [0, 20], pace: 2.3 }, podsivka: { from: [-40, 0], sway: [0, 14], pace: 2 }, ozdoba: { from: [0, 0], sway: [46, 0], pace: 2.1 }, latka: { from: [0, 0], sway: [0, -26], pace: 2.5 } };
const TEXT = {
  rukojet: ['Rukojeť', 'Nasaď ji, až bude v ose s čepelí.'], podsivka: ['Podšívka', 'Zasuň ji, až bude přesně pod plátem.'], omotka: ['Omotávka', 'Drž a motej. Pusť, až bude řemen na konci.'],
  ozdoba: ['Ozdoba', 'Připevni ji, až bude na svém místě.'], latka: ['Látka', 'Uvaž ji, až bude na svém místě.'],
};
export const stepsOf = ({ dily }) => ORDER.filter(part => dily[part]);

export class Assemble {
  /** done(score) dostane 0 až 1 */
  constructor(place, plan, done) { Object.assign(this, { place, plan, done, t: 0, at: 0, clock: 0, wind: 0, held: false, grades: [], slips: 0, note: null, knock: 0, flash: 0, ended: false }); this.steps = stepsOf(plan); this.title = Lettering.text('Složit dohromady', 240, 14, 2, 'center'); }
  get step() { return this.steps[this.at] ?? null; }
  /** Kde je díl teď oproti místu, kam patří. */
  get offset() { const m = MOVES[this.step], s = Math.sin(this.clock * m.pace + .9); return [m.from[0] + m.sway[0] * s, m.from[1] + m.sway[1] * s]; }
  get miss() { const m = MOVES[this.step], [x, y] = this.offset; return Math.hypot(x - m.from[0], y - m.from[1]); }
  get score() { const mean = this.grades.reduce((a, b) => a + b, 0) / Math.max(1, this.grades.length); return Math.max(0, mean - this.slips * .12); }
  #tell(text) { this.note = { text, t: 0 }; }
  #seat(grade) {
    this.grades.push(grade); this.#tell(grade === 1 ? 'Sedí.' : 'Drží. Skoro přesně.'); this.place.sound(this.step === 'omotka' ? 'ui.confirm' : 'work.hammer', { pitch: 1.3 }); this.flash = 1; this.at++; this.clock = 0; this.held = false;
    if (!this.step) { this.ended = true; this.left = .9; }
  }
  #slip(text) { this.slips++; this.knock = 1; this.#tell(text); this.place.sound('work.hammer.dull'); }
  action(name) {
    if (!['interact', 'light', 'heavy', 'guard'].includes(name) || this.ended || this.t < .4) return;
    if (this.step === 'omotka') { if (this.clock > .25) this.held = true; return; }
    if (this.clock < .25) return; const { miss } = this; if (miss <= FIT) this.#seat(1); else if (miss <= NEAR) this.#seat(.8); else this.#slip('Vedle. Ještě jednou.');
  }
  release(name) { if (!this.held || !['interact', 'light', 'heavy', 'guard'].includes(name)) return; this.held = false; if (this.step === 'omotka' && this.wind >= FULL) this.#seat(this.wind <= 1.05 ? 1 : .8); }
  /** Esc tu nic nezahazuje: otevře obyčejnou pauzu. */
  back() { return false; }
  point() { return false; }
  update(dt) {
    this.t += dt; this.clock += dt; this.knock = Math.max(0, this.knock - dt * 4); this.flash = Math.max(0, this.flash - dt * 3); if (this.note) this.note.t += dt;
    if (this.ended) { if ((this.left -= dt) <= 0) { this.left = Infinity; this.done(this.score); } return; }
    if (this.step !== 'omotka') return; const was = Math.floor(this.wind * 6);
    if (this.held) this.wind += dt * .55; if (this.held && Math.floor(this.wind * 6) !== was) this.place.sound('step.wood', { gain: .35, pitch: 1.5 });
    if (this.wind > OVER) { this.wind = .6; this.held = false; this.#slip('Přetaženo, řemen povolil.'); }
  }

  paint(easel) {
    paintBoard(easel, this.t); const put = plot(easel), { step, steps } = this, place = {}, shake = Math.round(Math.sin(this.t * 60) * this.knock * 2);
    steps.forEach((part, i) => { place[part] = i < this.at ? { at: [0, 0] } : i > this.at ? null : part === 'omotka' ? { at: [0, 0], wind: Math.min(1, this.wind) } : { at: this.offset.map(Math.round) }; });
    drawBig((x, y, c) => put(LEFT + x + shake, TOP + y, c), this.plan, { t: step ? 0 : this.t, place });
  }
  draw(ctx) {
    const { step, note } = this, text = (s, y, c) => lines(s, 430).forEach((l, i) => drawText(ctx, l, 240, y + i * 12, c, { align: 'center' })); this.title.draw(ctx, { write: this.t / .4 });
    text(step ? `${this.at + 1} z ${this.steps.length}   ${TEXT[step][0]}` : 'Hotovo', 200, PAL.hemp[3]); if (step) text(TEXT[step][1], 215, PAL.text[3]);
    if (note && note.t < 1.6) text(note.text, 231, PAL.lamp.fire[2]); if (step) text(step === 'omotka' ? 'drž levé nebo E' : 'levé nebo E', 256, PAL.text[2]);
  }
}
