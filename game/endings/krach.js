// Krach na burze: čistá pravidla bez kreslení. Každé lano má dva konce, na jednom visí podnik, na druhém závaží.
// Kdo stojí na závaží, zvedá podnik. Kdo stojí na podniku, táhne ho k zemi. Čísla: design/konec-bohatstvi.json, cisla.krach.
import data from '../../design/konec-bohatstvi.json' with { type: 'json' };
import { rng } from '../../art/pix.js';
import { FIRMS } from '../trades/shares.js';

const R = data.cisla.krach;
/** Výšky nad podlahou: podnik mezi LOW a HIGH, závaží dorovnává lano. */
export const LOW = 40, HIGH = 122, ROPE = 148, GROUND = 224, FIRST = 50, STEP = 76;
export const ropeX = i => FIRST + i * STEP, TRAY = { podnik: [-31, 1], zavazi: [5, 31] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Crash {
  /** jak = 'drzet' | 'srazit' | null (jen visí), upisy = kolik radních dluží. */
  constructor(jak, upisy = 0, seed = 1) {
    Object.assign(this, { jak, upisy, t: 0, wave: 0, wait: 2.6, rain: R.trosky[0], stood: 0, on: null, result: '', events: [], stones: [], R: rng(seed) });
    this.ropes = FIRMS.map((id, i) => ({ id, i, x: ropeX(i), h: jak ? 86 + this.R() * 18 : 84 + i * 37 % 26, panic: 0, prop: 0, up: 0, strands: R.prameny, broken: false, jolt: 0, v: 0 }));
  }
  /** Kam až lano pustí podnik: při strhávání níž, ať se na něj dá doskočit z police. */
  get top() { return this.jak === 'srazit' ? R.strop_srazit : HIGH; }
  get left() { return clamp(1 - this.t / R.cas, 0, 1); }
  get broken() { return this.ropes.filter(r => r.broken).length; }
  tell(co, more) { this.events.push({ co, ...more }); }
  /** Škubnutí: dopad na podnik nebo závaží, úder dolů škubne víc. */
  kick(on, hard) { const r = this.ropes[on.i]; if (r.broken || r.up || this.result) return; this.pull(r, on.side, hard ? R.drop : R.skok); r.jolt = 1; }
  pull(r, side, by) { if (r.prop > 0 && side === 'podnik') by *= .25; r.h = clamp(r.h + (side === 'zavazi' ? by : -by), LOW, this.top); }

  /** on = { i, side } na čem hrdina stojí, nebo null; hero = { x, y }. */
  step(dt, on, hero) {
    if (!this.jak || this.result) return; const { ropes } = this; this.t += dt;
    const wave = Math.min(R.vlny - 1, Math.floor(this.t / R.cas * R.vlny)); if (wave !== this.wave) { this.wave = wave; this.tell('vlna', { wave }); }
    const was = ropes.map(r => r.h), hold = this.jak === 'drzet';
    for (const r of ropes) { r.jolt = Math.max(0, r.jolt - dt * 2.4); if (r.broken) continue;
      if (r.up) { r.h = Math.min(r.up, r.h + R.vymrst * dt); if (r.h >= r.up) r.up = 0; continue; }      // chycené lano vymrští podnik zpátky
      if (hold) { r.h -= (R.klesa[wave] + (r.panic > 0 ? R.panika[wave] : 0)) * dt; r.panic = Math.max(0, r.panic - dt); }
      else { r.h += (R.stoupa + (r.prop > 0 ? R.opora : 0)) * dt; r.prop = Math.max(0, r.prop - dt); } }
    const r = on && !ropes[on.i].broken && !ropes[on.i].up ? ropes[on.i] : null; if (r) this.pull(r, on.side, (on.side === 'zavazi' || hold ? R.tah : R.tah_dolu) * dt);
    hold ? this.#panic(dt, r) : this.#support(dt, r, on);
    for (const q of ropes) { if (!q.broken && !q.up) { q.h = clamp(q.h, LOW, this.top); if (q.h <= LOW) this.#down(q); } q.v = (q.h - was[q.i]) / dt; }
    this.#stones(dt, hero);
    if (this.result) return;
    if (hold ? this.broken >= R.padlych : this.broken >= R.srazit) this.#end(hold ? 'prohra' : 'vyhra');
    else if (this.t >= R.cas) this.#end(hold ? 'vyhra' : 'prohra');
  }
  #end(result) { this.result = result; this.stones = []; this.tell('konec', { result }); }
  /** Dav popadne lano a prodává, dokud podnik nevyjede až nahoru. */
  #panic(dt, held) {
    if (held?.panic > 0 && held.h >= HIGH - 2) { held.panic = 0; this.tell('klid', { i: held.i }); }
    if ((this.wait -= dt) > 0) return; this.wait = R.panika_co[this.wave]; const calm = this.ropes.filter(r => !r.broken && !r.panic && r !== held); if (!calm.length) return;
    const r = calm[Math.floor(this.R() * calm.length)]; r.panic = R.panika_trva; this.tell('panika', { i: r.i });
  }
  /** Kdo na jednom laně stojí moc dlouho, tomu Rada začne přikupovat. */
  #support(dt, r, on) {
    const key = r && on.side === 'podnik' ? r.i : null; if (key === null || key !== this.on) { this.on = key; this.stood = 0; } if (key === null || r.prop > 0) return;
    if ((this.stood += dt) > R.opora_po) { this.stood = 0; r.prop = this.#held(); this.tell('opora', { i: r.i }); }
  }
  /** Jak dlouho Rada lano udrží. Čím víc dluží, tím dřív jí dojdou peníze. */
  #held() { return R.opora_trva[0] - R.opora_trva[1] * this.upisy; }
  #down(r) {
    if (this.jak === 'drzet' && this.upisy > 0) { this.upisy--; r.up = R.zpet; r.panic = 0; r.jolt = 1; return this.tell('upis', { i: r.i }); }
    if (this.jak === 'srazit' && --r.strands > 0) { r.up = this.top - 8; r.prop = this.#held(); r.jolt = 1; return this.tell('pramen', { i: r.i }); }
    r.broken = true; r.panic = r.prop = 0; this.tell('krach', { i: r.i });
  }
  /** Ze stropu se sype účetnictví: nejdřív stín na podlaze, pak balík knih. */
  #stones(dt, hero) {
    if ((this.rain -= dt) <= 0) { this.rain = R.trosky[this.wave] * (.8 + this.R() * .4); this.stones.push({ x: clamp(hero.x + (this.R() - .5) * 70, 14, 466), y: 36, warn: 1, v: 0, seed: Math.floor(this.R() * 9) }); }
    for (const s of this.stones) {
      if (s.warn > 0) { s.warn -= dt; continue; } s.v = Math.min(330, s.v + 620 * dt); s.y += s.v * dt;
      if (!s.hit && Math.abs(s.x - hero.x) < 13 && s.y > hero.y - 30 && s.y < hero.y + 6) { s.hit = true; this.tell('zasah', { x: s.x }); }
      if (s.y >= GROUND) { s.gone = true; this.tell('dopad', { x: s.x }); }
    }
    this.stones = this.stones.filter(s => !s.gone);
  }
}
/** Kde je plošina: [x0, x1, y]. Utržená už nikoho neunese. */
export function trayOf(r, side) { const [a, b] = TRAY[side]; return [r.x + a, r.x + b, r.broken ? 9999 : GROUND - (side === 'podnik' ? r.h : ROPE - r.h)]; }
