// Skořápky: čistá pravidla obou stran stolu. Hráč sleduje hrášek a rukáv, šejdíř sleduje oči zákazníka a stráž.
import { DATA, earn, memoOf, noise, seedOf, setWanted, wanted } from './common.js';

const RULES = DATA.skorapky, LEAD = RULES.vest;
export const palecOf = run => memoOf(run).palec ??= { celkem: 0, vedl: 0 };
export const apprentice = run => palecOf(run).celkem >= RULES.k_ucednictvi;

/** Jedno kolo: kde hrášek začíná, jaká místa se prohodí a při kolikátém prohození zmizí v rukávu (null = poctivě). */
export function round(seed, day, i, level) {
  const r = k => noise(seed, day, 800 + i * 23 + k), swaps = Array.from({ length: 5 + level * 2 }, (_, k) => { const a = Math.floor(r(3 + k) * 3); return [a, (a + 1 + (k % 2)) % 3]; });
  return { start: Math.floor(r(1) * 3), swaps, tempo: .46 - level * .055, trik: level > 0 && r(2) < RULES.trik ? 1 + Math.floor(r(20) * (swaps.length - 2)) : null };
}
/** Kde je po všech prohozeních kelímek, který začal na daném místě. */
export const follow = (d, at = d.start) => d.swaps.reduce((p, [a, b]) => p === a ? b : p === b ? a : p, at);

export class Shells {
  constructor(run) { this.run = run; const m = memoOf(run), { day } = run.today; if (m.skorapky?.den !== day) m.skorapky = { den: day, kol: 0, vyher: 0, banka: RULES.banka }; this.state = m.skorapky; }
  get level() { return Math.min(RULES.sazky.length - 1, this.state.vyher); }
  get stake() { return RULES.sazky[this.level]; }
  get closed() { return this.state.banka <= 0; }
  get poor() { return this.run.today.coins < this.stake; }
  deal() { return this.hand = round(seedOf(this.run), this.run.today.day, this.state.kol, this.level); }
  /** kam: místo 0 až 2, nebo 'rukav'. */
  guess(kam) {
    const d = this.hand, { stake } = this, cheat = d.trik !== null, won = kam === 'rukav' ? cheat : !cheat && kam === follow(d), gain = won ? stake * (kam === 'rukav' ? RULES.za_rukav : 1) : -stake;
    const zisk = earn(this.run, Math.min(gain, this.state.banka)); this.state.kol++; this.state.banka -= zisk; if (won) { this.state.vyher++; palecOf(this.run).celkem++; }
    return { won, zisk, cheat, kde: cheat ? null : follow(d) };
  }
}

/** Proč dnes za stůl nesmí, nebo null. */
export const leadRefusal = run => wanted(run) >= 2 ? LEAD.hledany : palecOf(run).vedl === run.today.day ? LEAD.hotovo : run.today.minutes < LEAD.otevreno ? LEAD.zavreno : null;
export class Hustle {
  constructor(run) { this.run = run; this.i = 0; this.dav = 0; this.oci = 0; this.kasa = 0; this.caught = false; this.seed = seedOf(run); }
  get poor() { return this.i === 3 + Math.floor(noise(this.seed, this.run.today.day, 900) * 4); }       // jeden za večer nemá skoro nic
  get stake() { return this.poor ? 3 : LEAD.sazka + this.dav * LEAD.za_dav; }
  get done() { return this.i >= LEAD.lidi || this.caught; }
  /** how: 'nechat' (vyhraje) | 'schovat' (jen když se nedívá) | 'poctive' (nic neudělal). */
  act(how, looking) {
    const { stake } = this; let zisk, videl = false;
    if (how === 'nechat') { zisk = this.poor ? -9 : -Math.ceil(stake / 2); this.dav = Math.min(LEAD.dav, this.dav + 1); this.oci -= LEAD.vyhra_oci; }
    else if (how === 'schovat' && looking) { zisk = 0; videl = true; this.oci += LEAD.pristizen; this.dav = Math.max(0, this.dav - 2); }
    else if (how === 'schovat') { zisk = stake; this.oci += LEAD.trik_oci; }
    else { const win = noise(this.seed, this.run.today.day, 910 + this.i) < .6; zisk = win ? -stake : stake; if (win) this.dav = Math.min(LEAD.dav, this.dav + 1); }
    this.oci = Math.max(0, this.oci); this.kasa += zisk; this.i++; if (this.oci >= 1) this.caught = true; return { zisk, videl, how };
  }
  /** Rozdělení: třetina Palcovi, prodělek platí ten, kdo stál za stolem. Když přišla stráž, půlka zůstala na zemi. */
  finish() {
    palecOf(this.run).vedl = this.run.today.day; let mine = this.kasa > 0 ? this.kasa * (1 - LEAD.podil) : this.kasa; if (this.caught) { mine = mine > 0 ? mine * LEAD.pokuta : mine; setWanted(this.run, wanted(this.run) + 1); }
    if (this.i >= 4) this.run.today.flags.reci_mesto = { id: `prace_skorapky_${this.caught ? 'straz' : 'dobre'}`, den: this.run.today.day };
    return { plat: earn(this.run, mine), konec: this.caught ? 'straz' : mine > 0 ? 'dobre' : 'nic' };
  }
}
