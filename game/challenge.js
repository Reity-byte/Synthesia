// Vyzyvatelé: po výhře nad Zvonem občas někdo přijde do Ohrady a chce hrdinu. Pokaždé to hrdinovi přijde říct Důra.
// Texty a časování jsou v design/vyzvy.json, soupeři v core/data. Bije se do dechu: prohra nestojí návrat a souboj jde opakovat.
import data from '../design/vyzvy.json' with { type: 'json' };
import { Enemy } from '../core/src/enemy.js';
import { TOWN } from '../art/scenes/town.js';
import { YARD } from './scenes/yard.js';

export const CHALLENGERS = data.poradi;
const RING = 470, ROPES = 748, REACH = 30, AWAY = 300;
const HOST_FORM = { rytir: 2 };                              // po souboji už je bez přilby a štítu

/** Kdo je na řadě, nebo null, když už nikdo nezbývá. */
export const nextChallenger = flags => CHALLENGERS[flags.vyzva_n ?? 0] ?? null;
/** Má dnes Důra co vyřídit? */
export function isDue({ day, minutes, flags }) {
  return Boolean(nextChallenger(flags)) && flags.vyzva !== 'ceka' && day >= (flags.vyzva_den ?? Infinity) && minutes >= data.od && minutes < data.do;
}

export class Challenge {
  constructor(story) {
    this.story = story; this.reset();
    story.game.bus.on('enemy.phase', e => { if (e.who === 'rytir') this.#dropShield(e); });
  }
  reset() { this.state = null; this.wait = 6; this.called = 0; }
  get game() { return this.story.game; }
  get flags() { return this.story.flags; }
  get day() { return this.story.run.today.day; }
  get kind() { return nextChallenger(this.flags); }
  get dura() { return this.game.props.find(p => p.id === 'dura'); }

  vars() {
    const met = this.story.run.keep.vyzvy ?? {}, { deaths } = this.story.run;
    return { vyzva_n: this.flags.vyzva_n ?? 0, vyzva_ceka: this.flags.vyzva === 'ceka', ...Object.fromEntries(CHALLENGERS.map(k => [`zna_${k}`, met[k] < deaths])) };
  }
  /** Kdo z vyzyvatelů teď stojí v Ohradě, ve tvaru `rest` z levels.js. */
  people() {
    const f = this.flags;
    return [...f.vyzva === 'ceka' && !f.vyzva_boj ? [[this.kind, RING, -1, 'idle']] : [],
      ...f.vyzva_host && f.vyzva_host_den === this.day ? [[f.vyzva_host, ROPES, -1, 'idle', HOST_FORM[f.vyzva_host]]] : []];
  }
  /** Jakým rozhovorem začne řeč s postavou id; undefined, když to není věc vyzyvatelů. */
  talkOf(id) {
    if (id === 'dura' && this.state === 'jde') return this.#message();
    if (id === this.kind && this.flags.vyzva === 'ceka') return `vyzva.${id}.pred`;
    if (id === this.flags.vyzva_host) return `vyzva.${id}.po`;
  }

  // --- Důra jde se vzkazem ---
  update(dt) {
    const { today } = this.story.run, { player: p } = this.game;
    this.flags.vyzva_den ??= this.day + data.za_dni[0] - 1;                 // první noc po výhře už uběhla
    if (this.state === 'odchod') return this.#leave(dt);
    if (!this.state) {
      if (!isDue(today) || (this.wait -= dt) > 0 || this.story.barkState) return;
      this.state = 'jde'; this.called = 0;
      if (!this.dura) this.#arrive();
    }
    const d = this.dura; if (!d) { this.state = null; return; }
    if (this.story.inTown && Math.abs(d.px - p.x) > 520) d.px = this.#behind();   // hrdina jí utekl: doběhne ho zkratkou
    const gap = p.x - d.px, near = Math.abs(gap) <= REACH;
    if ((this.called -= dt) <= 0 && Math.abs(gap) < 170 && !this.story.barkState) { this.called = 5; this.story.bark('dura', data.volani[this.kind], 2); }
    if (!near) return this.#step(d, Math.sign(gap), Math.abs(gap) > 190 ? 165 : 74, dt, Math.abs(gap) - REACH + 1);
    d.anim = 'idle'; d.facing = Math.sign(gap) || 1;
    if (!p.onGround || Math.abs(p.y - d.py) > 24 || p.state !== 'free' || Math.abs(p.vx) > 150) return;   // na střechu za ním neleze
    p.facing = -d.facing; this.story.talk(this.#message());
  }
  #message() { return `vyzva.${this.kind}.zprava`; }
  /** Kousek za okrajem obrazu, na straně, odkud se chodí od Ohrady. */
  #behind() { const { x } = this.game.player, left = x - AWAY; return left >= TOWN.gate ? left : TOWN.gate; }
  #arrive() {
    const px = this.#behind();
    if (px === TOWN.gate) this.story.sound('world.gate.open', { x: px });
    this.game.props.push({ type: 'npc', kind: 'dura', id: 'dura', px, py: TOWN.ground, facing: 1, anim: 'walk', stride: 0 });
  }
  #step(d, dir, speed, dt, most = Infinity) { const go = Math.min(speed * dt, most); d.px += dir * go; d.stride = (d.stride ?? 0) + go; d.facing = dir; d.anim = 'walk'; }
  #leave(dt) {
    const d = this.dura, { player: p } = this.game;
    if (!d) return this.reset();
    if (this.story.inYard) {
      const left = YARD.dura.x - d.px;
      if (Math.abs(left) > 1) return this.#step(d, Math.sign(left), 74, dt, Math.abs(left));
      Object.assign(d, { anim: 'idle', facing: 1 }); return this.reset();
    }
    this.#step(d, -1, 84, dt);
    if (d.px < TOWN.gate || Math.abs(d.px - p.x) > 320) { this.game.props = this.game.props.filter(q => q !== d); this.reset(); }
  }

  /** Kam vedou rozhovory: vše, co začíná @vyzva_. */
  go(id) {
    const { story, flags } = this;
    switch (id) {
      case '@vyzva_jdu': case '@vyzva_ceka': {
        flags.vyzva = 'ceka'; this.game.save(); this.state = 'odchod';
        if (story.inYard) story.restage();                                 // vyzyvatel přijde do kruhu
        story.free();
        if (id === '@vyzva_jdu' && story.inTown) { this.reset(); story.travel('ohrada'); }
        return;
      }
      case '@vyzva_ne': flags.vyzva_den = this.day + data.odmitnuti_dni; this.state = 'odchod'; this.game.save(); return story.free();
      case '@vyzva_boj': return this.#fight();
      default: story.restage(); story.free(); story.hooks.crowd('klid'); return story.calm();   // @vyzva_vyhra
    }
  }

  // --- souboj ---
  #fight() {
    const { story, game, flags, kind } = this, from = game.props.find(p => p.id === kind)?.px ?? RING;
    flags.vyzva_boj = true; (story.run.keep.vyzvy ??= {})[kind] = story.run.deaths;
    story.restage(); story.free();
    const enemy = new Enemy(game, { id: kind, kind, zone: 'ring', px: from, py: YARD.ground });
    enemy.home = RING;
    game.enemies.push(enemy); game.actors = [game.player, ...game.enemies];
    story.sound('world.gate.shut'); story.hooks.crowd('napeti'); game.save();
  }
  /** Bořek zahodí štít: zůstane ležet, kde ho pustil. */
  #dropShield({ x }) {
    const { story, game } = this, side = Math.sign(game.player.x - x) || 1;
    game.props.push({ type: 'npc', kind: 'stitNaZemi', id: 'stitNaZemi', px: Math.max(YARD.ring[0] + 20, Math.min(YARD.ring[1] - 20, x - side * 34)), py: YARD.ground, facing: 1 });
    story.sound('combat.guardbreak', { x }); story.bark('rytir', data.stit, 1.8);
  }
  /** Soupeř padl. Vrací true, když patřil sem. */
  won(who) {
    const { story, game, flags } = this;
    if (!flags.vyzva_boj || who !== this.kind) return false;
    delete flags.vyzva_boj; delete flags.vyzva;
    flags.vyzva_n = (flags.vyzva_n ?? 0) + 1;
    Object.assign(flags, { vyzva_host: who, vyzva_host_den: this.day, vyzva_den: this.day + (data.za_dni[flags.vyzva_n] ?? 0) });
    story.hooks.crowd('jasot'); story.reward(data.xp[who], 2.2); game.save();
    story.settling = true;                                                // než poražený promluví, nikdo jiný nemluví
    story.later(1.5, () => {
      story.settling = false; story.hold();
      const at = game.enemies.find(e => e.id === who)?.x ?? RING;
      game.enemies = game.enemies.filter(e => e.id !== who); game.actors = [game.player, ...game.enemies];
      game.props = [...game.props.filter(p => p.id !== who), { type: 'npc', id: who, kind: who, px: at, py: YARD.ground, facing: Math.sign(game.player.x - at) || -1, anim: 'stagger', form: HOST_FORM[who] }];
      story.talk(`vyzva.${who}.vyhra`);
    });
    return true;
  }
  /** Hrdina leží. Vrací rozhovor, kterým se probere; null, když to nebyl vyzyvatel. */
  lost(by) {
    if (!this.flags.vyzva_boj || by !== this.kind) return null;
    delete this.flags.vyzva_boj;
    const { today } = this.story.run; today.minutes = Math.max(today.minutes, Math.min(1434, today.minutes + 45));
    this.story.hooks.crowd('klid');
    return `vyzva.${by}.ko`;
  }
}
