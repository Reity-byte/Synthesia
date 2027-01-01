// Poslední partie: čistá pravidla bez kreslení. Blíž k sedmi bere, přes sedm se přetáhlo, při rovnosti bere starší.
// Podvádět se smí oběma stranám, chytit se ne. Čas běží: stařec se chvíli dívá hrdinovi na ruce, chvíli ne, a sám sahá pod stůl.
export const SEVEN = 7, NEED = 4;
export const sumOf = dice => dice.reduce((a, b) => a + b, 0);
/** Kdo bere: 'ja' | 'on'. Hrdina přes sedm prohrál vždycky, stařec jen tehdy, když hrdina sám nepřetáhl. */
export const better = (mine, his) => mine > SEVEN ? 'on' : his > SEVEN ? 'ja' : mine > his ? 'ja' : 'on';
/** Posunek prozradí, co stařec pod kelímkem má. */
export const tellOf = sum => sum > SEVEN || sum < 4 ? 'ucho' : sum < 6 ? 'prsty' : 'vousy';
const mix = (a, b, k) => a + (b - a) * k;
/** Jak stařec hraje v kole k = 0..6: s každým kolem se dívá déle, podvádí častěji a rychleji. */
export function temper(k, held = 0) {
  const u = Math.min(1, k / 6);
  return { kouka: mix(1.3, 1.9, u), jinam: mix(2.3, 1.5, u) * (1 - held * .05), otoci: mix(.5, .34, u), podvod: mix(.55, .95, u), saha: mix(1.9, 1.1, u), pod: mix(1.15, .8, u), klam: k < 2 ? 0 : mix(.25, .5, u), trpelivost: mix(13, 9.5, u) };
}
export const FLY = .75, GRACE = 2.4, TURN = .16, REACH = .4, DECOY = .9;

export class Match {
  /** people = koho se hraje (šest id), ready = kdo hrdinovi pomůže od začátku, r = náhoda 0..1, tell = (událost, údaje) */
  constructor({ people, ready = [], r = Math.random, tell = () => {} }) {
    Object.assign(this, { r, tell, k: 0, state: 'volba', kdo: null, result: null }); this.people = people.map(id => ({ id, drzi: null, umi: ready.includes(id), pouzil: false }));
  }
  of(who) { return this.people.filter(p => p.drzi === who); }
  get score() { return { ja: this.of('ja').length + (this.self === 'ja' ? 1 : 0), on: this.of('on').length + (this.self === 'on' ? 1 : 0) }; }
  get left() { return this.people.filter(p => !p.drzi); }
  /** Šest lidí je rozebraných tři na tři: sedmý je hrdina sám. */
  get last() { return !this.left.length; }
  get winner() { const { ja, on } = this.score; return ja >= NEED ? 'ja' : on >= NEED ? 'on' : null; }
  get sum() { return sumOf(this.mine ?? []); }
  get his() { return sumOf(this.dice ?? []); }
  get watching() { return this.look?.to === 'ruce' && this.look.turn <= 0; }
  get helpers() { return this.people.filter(p => p.drzi !== 'on' && (p.umi || p.drzi === 'ja') && !p.pouzil); }
  die() { return 1 + Math.floor(this.r() * 6); }
  roll() { const d = [this.die()]; while (sumOf(d) < 5) d.push(this.die()); return d; }
  /** Starý hráč ví, kdy přestat: čím dál partie je, tím spíš si přetaženou ruku rozmyslí. */
  deal() { let d = this.roll(); if (sumOf(d) > SEVEN && this.r() < Math.min(.8, this.k * .25)) d = this.roll(); return d; }

  /** Začne kolo o člověka. Bez id, když zbývá jen hrdina. */
  start(id) {
    if (this.state !== 'volba' || !this.last && !this.left.some(p => p.id === id)) return false;
    const a = this.temper = temper(this.k, this.of('on').length);
    Object.assign(this, { kdo: this.last ? 'hrdina' : id, state: 'hra', t: 0, mine: [], fly: 0, over: 0, cool: 0, wait: 0, dice: this.deal(), hand: null, accused: 0, seen: false, tied: false, result: null, look: { to: 'kelimek', turn: 0, left: 1.4 } });
    const bad = this.his > SEVEN || this.his < 6; this.plan = bad && this.r() < a.podvod ? a.saha + this.r() * 1.5 : null; this.decoy = this.r() < a.klam ? 1.6 + this.r() * 3 : null;
    this.tell('kolo', { kdo: this.kdo }); return true;
  }
  get tellNow() { return this.hand || this.t < .9 ? null : tellOf(this.his); }
  /** Smí hrdina právě teď něco udělat? */
  get free() { return this.state === 'hra' && this.fly <= 0; }
  throw() { if (!this.free || this.sum >= SEVEN) return false; this.next = this.die(); this.fly = FLY; this.wait = 0; this.tell('hod', {}); return true; }
  /** Cinknutí: poslední kostka se překlopí o jedno oko dál, po šestce přijde jednička. */
  turn() {
    if (!this.free || !this.mine.length || this.cool > 0) return false; if (this.watching) { this.tell('chycen', {}); this.#end('on', 'chycen'); return true; }
    this.mine[this.mine.length - 1] = this.mine.at(-1) % 6 + 1; this.cool = TURN; this.wait = 0; this.over = this.sum > SEVEN ? Math.max(this.over, .9) : 0;
    if (!this.hand && !this.deaf) this.#hear(); this.tell('otoceni', {}); return true;
  }
  /** Cvaknutí kosti stařec zaslechne: brzy se podívá. */
  #hear() { const { look, temper: a } = this; if (look.to !== 'ruce') look.left = Math.min(look.left, .3 + this.r() * .45); else if (look.turn > a.otoci) look.turn = a.otoci; }
  stand() { if (!this.free || !this.mine.length) return false; this.#end(better(this.sum, this.his), 'odkryto'); return true; }
  /** „Ukaž ruce!“ Platí, dokud je ruka pod stolem. Podruhé naplano znamená prohrané kolo. */
  accuse() {
    if (this.state !== 'hra') return false;
    if (this.hand?.kind === 'podvod') { this.#end('ja', 'ruka'); return true; }
    if (++this.accused > 1) { this.#end('on', 'krive'); return true; }
    this.hand = null; this.look = { to: 'ruce', turn: 0, left: 3.5 }; this.tell('naplano', {}); return true;
  }
  /** Laskavost: každý jednou za partii. */
  help(id) {
    const p = this.helpers.find(q => q.id === id); if (!p || !this.free) return false; const { mine } = this;
    if (id === 'cvrcek') { this.look = { to: 'jinam', turn: 0, left: 4 }; this.deaf = 4; }
    else if (id === 'nitka') this.seen = true;
    else if (id === 'trasak') { this.dice = this.roll(); this.plan = null; if (this.hand?.kind === 'podvod') this.hand = null; }
    else if (id === 'kamila') { if (!mine.length) return false; mine.pop(); this.over = this.sum > SEVEN ? GRACE : 0; }
    else if (id === 'palec') { if (!mine.length) return false; [this.mine, this.dice] = [this.dice, mine]; this.seen = true; this.plan = null; this.hand = null; this.over = this.sum > SEVEN ? GRACE : 0; }
    else if (id === 'mlcoch') { this.tied = true; this.plan = null; this.hand = null; }
    p.pouzil = true; this.wait = 0; this.tell('laskavost', { id }); return true;
  }
  step(dt) {
    if (this.state !== 'hra') return; const { look, temper: a } = this; this.t += dt; this.cool -= dt; this.wait += dt; this.deaf = Math.max(0, (this.deaf ?? 0) - dt);
    if (this.fly > 0 && (this.fly -= dt) <= 0) { this.mine.push(this.next); this.over = this.sum > SEVEN ? GRACE : 0; this.tell('dopad', { n: this.next }); }
    else if (this.over > 0 && (this.over -= dt) <= 0) return this.#end('on', 'pres');
    // ruka pod stolem, nebo jen svědění
    if (this.hand) { if ((this.hand.t += dt) >= this.hand.len) { if (this.hand.kind === 'podvod') { this.dice = this.k > 2 || this.r() < .5 ? [[6, 1], [5, 2], [4, 3]][Math.floor(this.r() * 3)] : [[5, 1], [4, 2]][Math.floor(this.r() * 2)]; this.cheated = true; } this.hand = null; look.left = Math.min(look.left, .3); } }
    else if (this.plan !== null && this.t > this.plan && !this.watching) { this.plan = null; this.hand = { kind: 'podvod', t: 0, len: REACH + a.pod }; this.look = { to: 'jinam', turn: 0, left: 9 }; this.tell('saha', {}); return; }
    else if (this.decoy !== null && this.t > this.decoy && !this.tied) { this.decoy = null; this.hand = { kind: 'klam', t: 0, len: DECOY }; this.tell('saha', { klam: true }); }
    // oči
    if (look.turn > 0) { look.turn -= dt; return; } if ((look.left -= dt) > 0) return;
    if (this.wait > a.trpelivost) { if (look.to !== 'ruce') this.tell('ceka', {}); this.look = { to: 'ruce', turn: look.to === 'ruce' ? 0 : a.otoci, left: 1 }; return; }
    this.look = look.to === 'ruce' ? { to: this.r() < .5 ? 'kelimek' : 'jinam', turn: 0, left: a.jinam * (.7 + this.r() * .6) } : { to: 'ruce', turn: a.otoci, left: a.kouka * (.8 + this.r() * .5) };
  }
  #end(who, how) {
    this.state = 'odkryti'; this.result = { who, how, kdo: this.kdo, mine: this.sum, his: this.his }; this.k++; this.hand = how === 'ruka' ? { kind: 'chycen', t: 0, len: 99 } : null; this.over = 0; this.fly = 0;
    if (this.kdo === 'hrdina') this.self = who; else { const p = this.people.find(q => q.id === this.kdo); p.drzi = who; } this.tell('konec', this.result);
  }
  /** Po odkrytí: další kolo, nebo konec partie. */
  next_() { if (this.state !== 'odkryti') return; this.state = this.winner ? 'konec' : 'volba'; }
}
