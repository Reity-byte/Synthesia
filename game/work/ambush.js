// Lapkové na mostě. Po setmění čekají na toho, kdo nese moc peněz nebo si zadělal u Domu Sedmi.
// Bijí se údery lidí z Ohrady, ale vydrží víc a tlačí víc: hrdina je tou dobou silnější. Prohra bere peníze, ne život.
import data from '../../design/vydelky.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { Enemy } from '../../core/src/enemy.js';
import { TOWN } from '../../art/scenes/town.js';
import { debtOf, overdue } from './dice.js';
import { inflect } from './place.js';
import { visibleCoins } from './pledges.js';

const R = data.lapkove, MID = (TOWN.bridge[0] + TOWN.bridge[1]) / 2, G = TOWN.ground, OUT = 330;
/** Kde se perou: most a kousek břehu. Dál za hrdinou nejdou, proto se dá utéct. */
const PLACE = { id: 'most', left: TOWN.bridge[0] - R.breh, right: TOWN.bridge[1] + R.breh, top: 0, bottom: 999, closed: false, lockCamera: false };
ENEMIES.klin ??= { ...ENEMIES.jira, name: 'Klín', coins: R.kapsa.klin, hp: 190, poise: 140, think: [.25, .55], burst: .3 };
ENEMIES.sojka ??= { ...ENEMIES.vrana, name: 'Sojka', coins: R.kapsa.sojka, hp: 210, poise: 160, think: [.2, .45], burst: .35 };

/** Proč na hrdinu čekají: 'dum' | 'dluh' | 'penize' | null */
export function motive(today) {
  const { flags, minutes, day } = today;
  if (minutes < R.od || flags.lapka_klid >= day) return null;
  if (flags.dum_nepritel || (flags.pochuzka === 'okradl' && day > (flags.balicek_den ?? Infinity))) return 'dum';
  if (overdue(today)) return 'dluh';
  return visibleCoins(today) >= R.nos && !flags.lapka_znamy ? 'penize' : null;
}
/** Kolik si řeknou. Dům a dluh mají pevnou cenu, za most se platí podle měšce. */
export const toll = (today, why) => why === 'dum' ? R.dum : why === 'dluh' ? debtOf(today, data.herna) : Math.max(R.mytne_min, Math.ceil(visibleCoins(today) * R.mytne));
/** O kolik hrdina přijde, když prohraje. */
export const loot = (today, why) => Math.min(today.coins, why === 'penize' ? Math.ceil(visibleCoins(today) * R.lup) : toll(today, why));

export class Ambush {
  constructor(story) { this.story = story; this.reset(); }
  reset() { this.state = null; this.why = null; this.side = 1; this.wait = 0; }
  get game() { return this.story.game; }
  get today() { return this.game.run.today; }
  /** Během setkání a rvačky město nemluví. */
  get busy() { return this.state !== null && this.state !== 'ceka'; }
  get knows() { const { run } = this.game; return run.deaths > 0 && run.keep.lapky === this.today.day; }
  vars() { const cost = this.why ? toll(this.today, this.why) : 0; return { mytne: inflect(cost), ma_na_mytne: this.today.coins >= cost, lapky_znam: this.knows, nosic: this.today.flags.balicek === 'predal' && this.today.flags.pochuzka === 'hotovo' }; }

  // --- čekání ---
  update(dt) {
    if (this.state === 'boj') return this.#chase(dt);
    if (this.busy) return;
    const { player } = this.game, why = motive(this.today), at = MID + this.side * R.stoji;
    if (this.state === 'ceka') {
      const past = Math.sign(MID - player.x) !== this.side && this.#hidden(at);
      if ((!why || past) && this.#hidden(at)) return this.#clear();     // obešel je, nebo už nemá proč stát
      if (why && Math.abs(player.x - at) < R.dosah && G - player.y < 30 && player.onGround) this.#meet(why);
      return;
    }
    if (!why || (this.wait -= dt) > 0) return;
    this.wait = .4; this.side = player.x < MID ? 1 : -1;
    if (!this.#hidden(MID + this.side * R.stoji)) return;                // nikdo se neobjeví před očima
    this.state = 'ceka'; this.#put('klin', MID + this.side * R.stoji, -this.side);
  }
  #hidden(x) { return Math.abs(x - this.game.player.x) > OUT; }
  #put(kind, x, facing, more = {}) { const p = { type: 'npc', kind, id: kind, px: x, py: G, facing, anim: 'idle', stride: 0, ...more }; this.game.props = [...this.game.props.filter(q => q.id !== kind), p]; return p; }
  #prop(id) { return this.game.props.find(p => p.id === id); }
  #walk(id, goal, look, done) { const p = this.#prop(id); if (p) Object.assign(p, { goal, look, rest: 'idle', anim: p.speed > 80 ? 'run' : 'walk', stride: p.stride ?? 0, done }); }
  #clear() { const { game } = this; game.props = game.props.filter(p => p.id !== 'klin' && p.id !== 'sojka'); game.enemies = game.enemies.filter(e => e.kind !== 'klin' && e.kind !== 'sojka'); game.actors = [game.player, ...game.enemies]; this.reset(); }

  // --- setkání ---
  #meet(why) {
    const { story, game, side } = this, { player } = game;
    this.state = 'rec'; this.why = why; story.hold(); story.life.reset(); story.barkState = null; player.facing = side;
    this.story.bark('klin', R.stuj, 1.2);
    this.#put('sojka', player.x - side * 262, side, { speed: 150 }); this.#walk('sojka', player.x - side * 50, side, () => { story.talk(`lapka.${why}`); game.run.keep.lapky = this.today.day; });
  }

  /** Kam rozhovor vede: vše, co začíná @lapka_. */
  go(id) {
    const { story, today } = this, { flags } = today;
    switch (id) {
      case '@lapka_plat': { const cost = Math.min(today.coins, toll(today, this.why)); this.#take(cost); this.#settle(); return this.#part(); }
      case '@lapka_pytlik': flags.pytlik_okraden = today.day; flags.lapka_klid = today.day; return this.#part();
      case '@lapka_nosic': flags.lapka_klid = today.day; return this.#part();
      case '@lapka_pisek': return this.#fight({ stunned: true });
      case '@lapka_znam': this.#leaves('sojka'); return this.#fight({ stunned: true, alone: true });
      case '@lapka_mesec': story.reward(R.xp[this.why]); today.coins += R.mesec; story.sound('world.coin.gain'); return this.#part();
      case '@lapka_pustit': story.reward(R.xp[this.why]); flags.lapka_znamy = true; return this.#part();
      default: return this.#fight({});
    }
  }
  #take(amount) { if (amount <= 0) return; this.today.coins -= amount; this.story.sound('world.coin.spend'); }
  /** Účet s Domem je vyrovnaný, ať penězi, nebo pěstmi. */
  #settle(paid = Infinity) {
    const { flags, day } = this.today;
    if (this.why === 'dum') { delete flags.dum_nepritel; if (flags.pochuzka === 'okradl') flags.pochuzka = 'vyrovnano'; }
    if (this.why === 'dluh' && flags.dluh_domu) { if (paid >= debtOf(this.today, data.herna)) delete flags.dluh_domu; else flags.dluh_domu.castka = Math.max(1, flags.dluh_domu.castka - paid); }
    flags.lapka_klid = day;
  }
  #leaves(id) { const p = this.#prop(id); if (!p) return; const dir = Math.sign(p.px - this.game.player.x) || -this.side; p.speed = 110; this.#walk(id, this.game.player.x + dir * (OUT + 60), dir, () => { this.game.props = this.game.props.filter(q => q !== p); }); }
  /** Rozejdou se. Hrdina se hned může hnout. */
  #part() { const { story } = this; this.state = 'odchod'; this.#leaves('klin'); this.#leaves('sojka'); this.game.save(); story.free(); story.later(5, () => this.#clear()); }

  // --- rvačka ---
  #enemy(kind, stunned) {
    const { game } = this, from = this.#prop(kind);
    game.props = game.props.filter(p => p.id !== kind);
    const e = new Enemy(game, { id: kind, kind, px: from?.px ?? game.player.x + this.side * 90, py: G });
    e.facing = Math.sign(game.player.x - e.x) || -1; e.fought = true; e.zone = PLACE;
    game.enemies.push(e); game.actors = [game.player, ...game.enemies];
    if (stunned) e.staggerNow('sand', R.pisek);
    return e;
  }
  #fight({ stunned = false, alone = false }) {
    this.state = 'boj'; this.second = this.why !== 'penize' && !alone; this.alone = alone; this.shout = 1.5;
    this.story.free(); this.#enemy('klin', stunned);
    if (stunned && !alone) this.story.bark('klin', R.pisek_rec, 1.6);
  }
  #chase(dt) {
    const { game, story } = this, foes = game.enemies.filter(e => e.fought && !e.dead);
    if (foes.length && (game.player.x < PLACE.left - R.utek || game.player.x > PLACE.right + R.utek)) {   // utekl jim
      this.today.flags.lapka_klid = this.today.day; story.bark('hrdina', R.utekl, 2.4); this.#clear(); story.calm(); return game.save();
    }
    if (!this.#prop('sojka') || (this.shout -= dt) > 0 || story.barkState) return;
    this.shout = 4.5; story.bark('sojka', R.pokrik[Math.floor(game.random() * R.pokrik.length)], 1.7);
  }
  /** Soupeř padl. Vrací true, když patřil sem. */
  won(who) {
    if (who !== 'klin' && who !== 'sojka') return false;
    const { story, game } = this;
    if (who === 'klin' && this.second && this.#prop('sojka')) { this.second = false; story.bark('sojka', R.druha, 1.6); story.later(1.3, () => { if (this.state === 'boj') this.#enemy('sojka'); }); return true; }
    this.state = 'konec'; this.#settle(0);
    story.later(1.5, () => {
      story.hold();
      const at = game.enemies.find(e => e.id === who)?.x ?? game.player.x + this.side * 40;
      game.enemies = game.enemies.filter(e => !e.fought); game.actors = [game.player, ...game.enemies];
      this.#put('klin', who === 'klin' ? at : at + this.side * 34, Math.sign(game.player.x - at) || -1, { anim: 'stagger' });
      if (who === 'sojka') this.#put('sojka', at, Math.sign(game.player.x - at) || -1, { anim: 'stagger' });
      story.calm(); story.talk(this.alone ? 'lapka.vyhra_sam' : 'lapka.vyhra');
    });
    return true;
  }
  /** Hrdina leží. Vrací, kde se probere, a čím to začne; null, když to nebyla jejich práce. */
  lost(by) {
    if (by !== 'klin' && by !== 'sojka') return null;
    const amount = loot(this.today, this.why), at = MID - this.side * 190;
    this.today.coins -= amount; this.#settle(amount); this.today.flags.lapka_klid = this.today.day;
    this.today.minutes = Math.min(1434, this.today.minutes + 40); const talk = amount ? 'lapka.prohra' : 'lapka.prohra_nic'; this.reset();
    return { at, talk };
  }
}
