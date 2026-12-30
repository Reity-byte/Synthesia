// Co umí ruda, z které je kus ukovaný. Zbraň bere „zbran“, zbroj a helma „zbroj“. Texty jsou u surovin v design/predmety.json (efekt), čísla tady.
import { SITES } from '../wilds/places.js';
import { MATERIALS, SLOTS, equipped } from './bag.js';

export const NUM = {
  ozvena: 1.5, prvni: .5, ohen: .3, popal: 9, chlad: { t: 2.4, rate: .75 }, sul: 1.2, solOdpor: .8, tah: 1.5, kryt: .67, uskok: 1.6, okno: 1.5, uhyb: 1.33, blesk: .6, odvetny: 14, krev: 8, dno: .3, dnoOdpor: .67,
  vybuch: 18, vlna: 10, pauza: 8, noc: 1.25, nocOdpor: .8, drak: 1.33, tezka: 18, drakOdpor: .67, hora: .05, strop: .5, stit: 25, otres: 1.33, odhoz: .5, mech: .5, klid: 1.2, klidOdpor: .67, dosah: 120,
};
/** Efekty na sobě: { zbran: { id: 1 }, zbroj: { id: 1 nebo 2 } }. Počet říká, kolik kusů zbroje stejnou rudu má. */
export function effectsOf(run) {
  const out = { zbran: {}, zbroj: {} };
  for (const slot of SLOTS) { const item = equipped(run, slot), side = slot === 'zbran' ? 'zbran' : 'zbroj'; for (const e of effectsIn(item)) out[side][e.id] = (out[side][e.id] ?? 0) + 1; }
  return out;
}
/** Efekty kusu nebo návrhu pro popis: [{ id, nazev, text }] */
export const effectsIn = item => item ? Object.values(item.dily).map(id => MATERIALS[id]?.efekt).filter(Boolean).map(e => ({ id: e.id, nazev: e.nazev, text: item.typ === 'zbroj' || item.typ === 'helma' ? e.zbroj : e.zbran })) : [];

const night = game => { const m = game.run?.today.minutes ?? 600; return m >= 1200 || m < 330; }, under = game => Boolean(SITES[game.level?.place]?.dark);
/** Stejná ruda na helmě i na těle chrání o něco víc, ne dvakrát. */
const guard = (by, n) => 1 - (1 - by) * (n > 1 ? 1.4 : 1);

export class Ores {
  constructor(game) {
    this.game = game; this.on = { zbran: {}, zbroj: {} }; this.reset();
    const { bus } = game;
    bus.on('hit', e => e.target === 'hero' ? this.#hurt(e) : e.who === 'hero' && e.weapon && this.#struck(e));
    bus.on('parry', e => { const foe = e.target === 'hero' && this.foe(e.who); if (!foe) return; const { zbroj: z } = this.on; if (z.blesk) this.bolt(game.player, foe, NUM.odvetny); });
    bus.on('dodge', () => { if (this.on.zbran.rtutova) this.slip = NUM.okno; });
    bus.on('enemy.died', e => this.#killed(e));
    bus.on('ward.break', () => { this.ward = 0; });
    for (const name of ['level.loaded', 'run.started', 'return.begin']) bus.on(name, () => { this.fresh = true; this.slip = 0; });
  }
  reset() { Object.assign(this, { n: 0, slip: 0, fresh: true, quiet: 9, blast: 0, ward: NUM.stit, heavy: false, turn: 0, mend: 0 }); }
  foe(id) { return this.game.enemies.find(e => e.id === id && !e.dead); }
  fx(kind, at, more) { this.game.bus.emit('ore', { who: 'hero', kind, x: at.x, y: at.y, ...more }); }

  /** Po každé změně výbavy: přidá k vlastnostem hrdiny to, co se dá říct číslem. */
  wear(mods) {
    const { zbran: a, zbroj: b } = this.on = effectsOf(this.game.run), all = { ...a, ...b }, any = Object.keys(all).length > 0, { player } = this.game;
    mods.breaks = a.magnet ? NUM.tah : 1; mods.guardWear = b.magnet ? guard(NUM.kryt, b.magnet) : 1; mods.stagger = a.olovo ? NUM.otres : 1; mods.planted = b.olovo ? NUM.odhoz : 1;
    if (b.rtutova) mods.dodgeInvuln *= NUM.uhyb;
    if (mods.magic && (all.safir || a.ametyst)) mods.magic = { ...mods.magic, max: mods.magic.max + (all.safir ? 1 : 0), power: (mods.magic.power ?? 1) * (a.ametyst ? NUM.klid : 1) };
    mods.taken = Object.keys(b).length ? (foe, m) => this.taken(foe, m) : null; mods.tick = any ? dt => this.tick(dt) : null;
    if (!b.srdce && player?.ward?.hora) player.ward = null;
  }
  /** Násobek rány zbraní. Nic nemění, jen si zapamatuje, jestli byla těžká. */
  power(enemy, m, a) {
    const { zbran: z } = this.on, { game } = this; if (!a?.weapon) return 1; let by = 1; this.heavy = a.name === 'heavy' || Boolean(m?.heavy);
    if (z.cin && this.n % 4 === 3) by *= NUM.ozvena;
    if (z.solna && enemy.def?.nestvura) by *= NUM.sul;
    if (z.rtutova && this.slip > 0) by *= NUM.uskok;
    if (z.mesicni && (night(game) || under(game))) by *= NUM.noc;
    if (z.slunecni && !night(game) && !under(game)) by *= NUM.noc;
    if (z.draci && this.heavy) by *= NUM.drak;
    if (z.srdce) by *= 1 + Math.min(NUM.strop, (game.run?.today.hora ?? 0) * NUM.hora);
    return by;
  }
  taken(foe, m) {
    const { zbroj: z } = this.on, { game } = this, p = game.player; let by = 1;
    if (z.cin && this.fresh) by *= guard(NUM.prvni, z.cin);
    if (z.solna && (foe.def ?? foe.owner?.def)?.nestvura) by *= guard(NUM.solOdpor, z.solna);
    if (z.krevel && p.hp < p.maxHp * NUM.dno) by *= guard(NUM.dnoOdpor, z.krevel);
    if (z.mesicni && (night(game) || under(game))) by *= guard(NUM.nocOdpor, z.mesicni);
    if (z.slunecni && !night(game) && !under(game)) by *= guard(NUM.nocOdpor, z.slunecni);
    if (z.draci && m.damage >= NUM.tezka) by *= guard(NUM.drakOdpor, z.draci);
    if (z.ametyst && !game.enemies.includes(foe)) by *= NUM.klidOdpor;                      // co přiletí nebo vyroste ze země, je kouzlo nebo hod
    return by;
  }

  ignite(foe, total) { if (foe.def.passive || foe.dead) return; foe.burn = { t: 2.5, dps: Math.max(total / 2.5, foe.burn?.dps ?? 0) }; this.fx('zazeh', foe); }
  freeze(foe) { if (foe.dead) return; foe.chill = { ...NUM.chlad }; this.fx('zmrazeni', foe); }
  bolt(from, foe, damage) { this.fx('blesk', foe, { from: from.x, fromY: from.y }); foe.hurtBy(Math.max(1, Math.round(damage)), 'ruda'); }
  /** Nejbližší další soupeř, který už o hrdinovi ví. */
  next(foe, reach = NUM.dosah) { return this.game.enemies.filter(e => e !== foe && !e.dead && !e.def.passive && e.awake && Math.hypot(e.x - foe.x, e.y - foe.y) < reach).sort((a, b) => Math.abs(a.x - foe.x) - Math.abs(b.x - foe.x))[0]; }
  burst(at, damage, reach = 72, not = null) {
    this.fx('vybuch', at); this.game.camera.shake(.35);
    for (const e of [...this.game.enemies]) if (e !== not && !e.dead && !e.def.passive && e.awake && Math.hypot(e.x - at.x, e.y - at.y) < reach) { e.takePush(Math.sign(e.x - at.x) || 1, [170, -90]); e.hurtBy(damage, 'ruda'); }
  }

  #struck(e) {
    const { zbran: z } = this.on, { game } = this, foe = this.foe(e.target), n = this.n++; if (!foe) return;
    if (z.cin && n % 4 === 3) this.fx('ozvena', e);
    if (this.slip > 0) { this.slip = 0; this.fx('uskok', e); }
    if (z.manova) game.player.gainMana(.14);
    if (z.draci && this.heavy) this.ignite(foe, e.damage * NUM.ohen);
    if (z.sirna) this.ignite(foe, e.damage * NUM.ohen);
    if (z.ledova) this.freeze(foe);
    if (z.blesk && n % 5 === 4) this.#jump(foe, e.damage);
    if (z.opal) [() => this.ignite(foe, e.damage * NUM.ohen), () => this.freeze(foe), () => this.#jump(foe, e.damage)][n % 3]();
  }
  #jump(foe, damage) { const to = this.next(foe); if (to) this.bolt(foe, to, damage * NUM.blesk); else this.fx('jiskra', foe); }
  #hurt(e) {
    const { zbroj: z } = this.on, { game } = this, foe = this.foe(e.who); this.quiet = 0; this.fresh = false;
    if (z.manova) game.player.gainMana(.5);
    if (z.sopecna && this.blast <= 0 && game.player.hp > 0) { this.blast = NUM.pauza; this.burst(game.player, NUM.vlna); }
    if (!foe) return;
    if (z.sirna || z.opal && this.turn % 2 === 0) this.ignite(foe, NUM.popal * (z.sirna > 1 ? 1.4 : 1));
    if (z.ledova || z.opal && this.turn % 2 === 1) this.freeze(foe);
    if (z.opal) this.turn++;
  }
  #killed(e) {
    const { zbran: z } = this.on, { game } = this, p = game.player, foe = game.enemies.find(q => q.id === e.who); if (!foe) return;
    if (z.krevel && p.hp > 0) { p.hp = Math.min(p.maxHp, p.hp + NUM.krev); this.fx('krev', p); }
    if (z.srdce && game.run) { game.run.today.hora = Math.min(NUM.strop / NUM.hora, (game.run.today.hora ?? 0) + 1); this.fx('hora', p); }
    if (z.sopecna) this.burst(foe, Math.round(NUM.vybuch * (game.heroWeapon?.poskozeni ?? 1)), 72, foe);
  }
  tick(dt) {
    const { game, on } = this, p = game.player; this.slip = Math.max(0, this.slip - dt); this.blast = Math.max(0, this.blast - dt); this.quiet += dt; if (this.quiet > 12) this.fresh = true;
    if ((on.zbran.mechova || on.zbroj.mechova) && this.quiet > 4 && p.hp > 0 && p.hp < p.maxHp && !game.nearestFoe() && (this.mend += dt * NUM.mech) >= 1) { this.mend = 0; p.hp = Math.min(p.maxHp, p.hp + 1); this.fx('mech', p); }
    if (on.zbroj.srdce && !p.ward && (this.ward += dt) >= NUM.stit) { p.ward = { hora: true }; this.fx('stit', p); }
  }
}
