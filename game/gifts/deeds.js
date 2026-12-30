// Co dary dělají v boji a při pohybu. Pohyb sám (běh, druhý skok, plachta) je v core/src/player.js, odsud jen dostane čísla.
import { oresOf } from '../items/index.js';
import { deedsOf } from './index.js';

const near = (game, reach, at = game.player) => game.enemies.filter(e => !e.dead && !e.def.passive && e.awake && Math.hypot(e.x - at.x, e.y - at.y) < reach);

class Deeds {
  constructor(game) {
    this.game = game; this.on = {}; this.reset();
    const { bus } = game;
    bus.on('hit', e => e.target === 'hero' ? this.#hurt(e) : e.who === 'hero' && this.#struck(e));
    bus.on('dodge', () => { this.cut = new Set(); });
    for (const name of ['perfectDodge', 'parry']) bus.on(name, e => { const { dech_sveta: d } = this.on; if (d && e.target === 'hero') for (const foe of near(game, 320)) foe.chill = { ...d }; });
    bus.on('cast', e => { const { slovo } = this.on; if (slovo && e.who === 'hero' && ++this.words % slovo === 0) { game.player.gainMana(e.cost ?? 1); this.fx('ozvena', game.player); } });
    bus.on('day.started', () => { this.habits.clear(); });
    for (const name of ['level.loaded', 'run.started', 'return.begin']) bus.on(name, () => { const { habits, flame } = this; this.reset(); if (name === 'level.loaded') Object.assign(this, { habits, flame }); });
  }
  reset() { Object.assign(this, { quiet: 9, mend: 0, blows: 0, taken: 0, words: 0, flame: 0, cut: new Set(), habits: new Map(), due: [] }); }
  fx(kind, at, more) { this.game.bus.emit('ore', { who: 'hero', kind, x: at.x, y: at.y, ...more }); }
  heal(n) { const p = this.game.player; if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + n); }

  /** Po výbavě: přibalí se k tomu, co už dělají rudy a zbroj. */
  wear(mods) {
    const d = this.on = deedsOf(this.game.run), { against, taken, tick } = mods;
    Object.assign(mods, { sprint: d.boure?.rychlost ?? 0, airJumps: d.schod ?? 0, glide: d.plachta ?? 0, dodges: d.uskoky ?? 1, rooted: d.kamen?.ustoji ?? 0, xp: d.zkusenosti ?? 1, coins: d.grose ?? 1, lastStand: d.dech || d.popel ? () => this.#rise() : null });
    if (d.stity) mods.breaks = (mods.breaks ?? 1) * d.stity;
    if (!Object.keys(d).length) return;
    mods.against = (enemy, m, a) => (against?.(enemy, m, a) ?? 1) * this.#power(enemy, a);
    mods.taken = (foe, m) => (taken?.(foe, m) ?? 1) * this.#soften(foe, m);
    mods.tick = dt => { tick?.(dt); this.#tick(dt); };
  }
  #power(enemy, a) {
    const { oko, krev, boure } = this.on, p = this.game.player; let by = 1;
    if (oko && enemy.state === 'stagger') by *= oko;
    if (krev) by *= 1 + krev * (1 - p.hp / p.maxHp);
    if (boure && a?.rush) by *= boure.rana;
    return by;
  }
  #soften(foe, m) {
    const { kamen, sudicka, zvyk } = this.on; let by = 1;
    if (kamen) by *= kamen.odpor;
    if (sudicka && ++this.taken % sudicka === 0) { by *= .1; this.fx('stit', this.game.player); }
    if (zvyk) { const key = foe.attack?.name ?? foe.kind, n = this.habits.get(key) ?? 0; by *= 1 - Math.min(zvyk.strop, n * zvyk.krok); this.habits.set(key, n + 1); }
    return by;
  }
  /** Smrtelná rána, která ještě není konec. Vrací, kolik zdraví zbude, nebo 0. */
  #rise() {
    const { game } = this, p = game.player, { dech, popel } = this.on, { today } = game.run;
    if (popel && this.flame <= 0) { this.flame = popel.pauza; this.due.push(() => oresOf(game).burst(p, Math.round(popel.rana * game.heroMods.damage), 90)); return Math.ceil(p.maxHp * popel.zdravi); }
    if (dech && today.flags.dech !== today.day) { today.flags.dech = today.day; this.fx('hora', p); return Math.ceil(p.maxHp * dech.zdravi); }
    return 0;
  }
  // Zásah se ohlásí uprostřed výpočtu rány, proto se odveta a blesk pustí až v dalším kroku.
  #hurt(e) {
    const { trni } = this.on, foe = this.game.enemies.find(q => q.id === e.who); this.quiet = 0;
    if (trni && foe && e.damage > 0) this.due.push(() => { if (!foe.dead) { this.fx('jiskra', foe); foe.hurtBy(Math.max(1, Math.round(e.damage * trni)), 'dar'); } });
  }
  #struck(e) {
    const { zizen, hrom } = this.on, { game } = this;
    if (zizen) this.heal(e.damage * zizen);
    if (!hrom || ++this.blows % hrom.kazda) return;
    this.due.push(() => { const p = game.player; for (const foe of near(game, 150).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)).slice(0, hrom.kolik)) oresOf(game).bolt(p, foe, e.damage * hrom.sila); });
  }
  #tick(dt) {
    const { game, on } = this, p = game.player; this.quiet += dt; this.flame = Math.max(0, this.flame - dt);
    for (const fn of this.due.splice(0)) fn();
    if (on.hojeni && this.quiet > 4 && p.hp > 0 && p.hp < p.maxHp && (this.mend += dt * p.maxHp * on.hojeni) >= 1) { const n = Math.floor(this.mend); this.mend -= n; this.heal(n); }
    if (on.vteriny) for (const foe of near(game, 400)) if (!foe.chill) foe.chill = { t: .3, rate: on.vteriny, tick: 9 };
    if (on.stin && p.state === 'dodge') for (const foe of game.enemies) {
      if (foe.dead || foe.def.passive || this.cut.has(foe.id) || Math.abs(foe.x - p.x) > (foe.w + p.w) / 2 || Math.abs(foe.y - p.y) > 30) continue;
      this.cut.add(foe.id); this.fx('jiskra', foe); foe.hurtBy(Math.round(on.stin * game.heroMods.damage), 'dar');
    }
  }
}
const all = new WeakMap();
export const giftDeeds = game => { if (!all.has(game)) all.set(game, new Deeds(game)); return all.get(game); };
export const wearGifts = game => giftDeeds(game).wear(game.heroMods);
