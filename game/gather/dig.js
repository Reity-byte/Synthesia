// Těžba, čistá pravidla. Žílou běží lesk a na chvíli ukáže, kde skála povolí: dole, uprostřed, nahoře. Tam se má kopnout.
// Rány vedle a silné rány otřásají stropem. Když se z něj sype prach, je čas uskočit.
export const WARN = 1.05, HEIGHTS = 3;

export class Dig {
  constructor(spec, random = Math.random) {
    this.spec = spec; this.random = random; this.aim = 1; this.spot = Math.floor(random() * HEIGHTS); this.clock = 0; this.progress = 0; this.stress = 0;
    this.pieces = []; this.hits = 0; this.clean = 0; this.warning = 0; this.t = 0; this.streak = 0; this.cracks = [0, 0, 0]; this.crushed = false;
  }
  get done() { return this.pieces.length >= this.spec.kousku; }
  /** 1 = lesk právě přišel, 0 = zhasíná a za chvíli bude jinde */
  get glow() { return Math.max(0, 1 - this.clock / this.life); }
  get life() { return this.spec.beh * 1.5; }
  /** Jak blízko je zával, 0..1 */
  get danger() { return this.warning ? 1 : Math.min(1, this.stress / this.spec.strop); }
  look(way) { const n = Math.max(0, Math.min(HEIGHTS - 1, this.aim + way)); if (n === this.aim) return false; this.aim = n; return true; }
  #move() { this.spot = (this.spot + 1 + Math.floor(this.random() * (HEIGHTS - 1))) % HEIGHTS; this.clock = 0; }

  /** Vrací 'prach' (varování), 'zaval' (spadlo to), nebo null. */
  update(dt) {
    this.t += dt; if (this.done && !this.warning) return null;
    if (this.warning) { if ((this.warning -= dt) > 0) return null; this.warning = 0; this.stress = 0; return 'zaval'; }
    if ((this.clock += dt) >= this.life) this.#move();
    this.stress = Math.max(0, this.stress - dt * .12);
    return null;
  }
  /** Vrací { result: 'cisty' | 'tupy', piece: null | { jakost }, warn } nebo null. */
  strike(heavy = false) {
    if (this.done || this.warning) return null;
    const right = this.aim === this.spot, early = this.glow > .45; this.hits++;
    if (heavy && this.spec.povaha === 'krehka') this.crushed = true;           // křehká: silná rána ji rozdrtí
    if (right) { this.clean++; this.streak++; this.progress += heavy ? 1.9 : 1; this.stress += heavy ? 1.5 : .3; this.cracks[this.aim]++; this.#move(); }
    else { this.streak = 0; this.progress += heavy ? .5 : .2; this.stress += heavy ? 2.8 : 1.4; }
    let piece = null;
    if (this.progress >= this.spec.tvrdost) { this.progress = 0; this.cracks = [0, 0, 0]; const k = this.clean / this.hits; piece = { jakost: this.crushed ? 1 : k > .84 ? 3 : k > .5 ? 2 : 1 }; this.crushed = false; this.pieces.push(piece); this.clean = this.hits = 0; }
    if (this.spec.povaha === 'tah' && this.hits % 2 === 0) this.aim = Math.floor(this.random() * HEIGHTS);      // magnetovec si krumpáč přitáhne, kam chce
    const warn = this.stress >= this.spec.strop && !this.done; if (warn) this.warning = WARN;
    return { result: right ? 'cisty' : 'tupy', early, piece, warn };
  }
}
