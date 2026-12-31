// Lov: zvěř na místě, plížení, křoví, luk a šípy, rozzuřený kanec a stahování kořisti.
import { C } from '../../art/palette.js';
import { windAt } from '../../art/wind.js';
import { drawBeast } from '../../art/beasts.js';
import { bowPose, drawArrow, drawBow, drawBush, drawTrail, kneelPose, leafOf, sneakPose } from '../../art/gather.js';
import data from '../../design/sber.json' with { type: 'json' };
import { overlap } from '../../core/src/physics.js';
import { Beast, KINDS, lootOf } from './beasts.js';
import { Arrow, BOW, Bow, arc } from './bow.js';
import { BOAR_HP } from './boar.js';
import { WORDS, stable } from './field.js';

const SNEAK = .36, DRAWN = .28, HAND = 23, FUR = { srnec: [C.W4, C.W3], zajic: [C.W4, C.B4], bazant: [C.W4, C.S2, C.V4], kanec: [C.W2, C.W1], bilyjelen: [C.B5, C.B4] };

export class Hunt {
  constructor(field) {
    this.f = field; this.bow = new Bow(); this.arrows = []; this.sneak = false; this.struck = null; const { w } = field; w.today.ulov ??= {}; w.today.sel ??= {};
    this.beasts = []; this.bushes = [];
    const pool = data.mista[w.id]; if (!pool) return; const list = pool.flatMap(([k, n]) => Array(n).fill(k));
    w.spots('zver').forEach((s, i) => {
      const key = `${w.id}.${s.id}`, roll = w.random(), stag = w.random() < .34, spots = w.random(); let kind = list[Math.floor(roll * list.length)]; for (let n = 0; n < 2 && list.length > 3; n++) if (list.includes(kind)) list.splice(list.indexOf(kind), 1);      // ať není pláň plná jen zajíců
     
      if (w.id === 'les' && i === 3 && stag) kind = 'bilyjelen'; if (w.id === 'les' && i === 1) kind = 'kanec';
      for (const [n, d] of [[0, -96], [1, 104]]) { const x = s.x + d + (stable(key + n) % 40 - 20); if (!w.spots('strom').some(t => Math.abs(t.x - x) < 26)) this.bushes.push({ x, w: 46 + stable(key + n) % 26, seed: stable(key + n) % 50 }); }
      const [from, to] = KINDS[kind].hodiny, away = w.today.sel[key]; if (w.minutes < from || w.minutes > to || w.today.ulov[key] || away !== undefined && w.minutes < away) return;
      this.beasts.push(new Beast(kind, { id: key, x: s.x + (spots - .5) * 80, range: s.range, ground: w.ground, random: w.random }));
    });
  }
  get w() { return this.f.w; }
  get armed() { return Boolean(this.f.memo.luk); }
  get calm() { return !this.w.game.nearestFoe(); }
  get hidden() { const { hero: p } = this.f; return this.sneak && this.bushes.some(b => Math.abs(b.x - p.x) < b.w / 2 && Math.abs(this.w.ground(b.x) - p.y) < 26); }

  // --- klávesy ---
  input(action, down) {
    const p = this.f.hero, free = p.state === 'free' && !p.dead;
    if (action === 'down') { if (!down) { this.sneak = false; return true; } if (!free || !p.onGround || p.onOneway || !this.calm) return false; return this.sneak = true; }
    if (action === 'guard') {
      if (!down) { this.bow.pull(false); return true; } if (!this.armed || !free || !this.calm) return false;
      if (!(this.f.memo.sipy > 0)) { if (!this.arrows.some(a => a.stuck)) this.w.say('hrdina', WORDS.bez_sipu, 1.8); this.f.sound('ui.deny'); return true; }
      this.bow.pull(true); this.f.sound('sber.napnout'); return true;
    }
    if (action === 'light' && this.bow.drawn) { if (down) this.#shoot(); return true; }
    if (this.bow.drawn && (action === 'dodge' || action === 'jump' || action === 'heavy') && down) this.bow.pull(false); return false;
  }
  get hand() { const { hero: p } = this.f; return { x: p.x + p.facing * 9, y: p.y - HAND }; }
  /** Kam se míří: myš, a bez ní nejbližší zvíře před hrdinou. */
  #target() {
    const { w, hand, f } = this, p = f.hero, aim = w.aim, moved = aim && this.cursor && Math.hypot(aim.x - w.game.camera.x - this.cursor.x, aim.y - this.cursor.y) > 2; if (aim) this.cursor = { x: aim.x - w.game.camera.x, y: aim.y }; if (moved) this.byMouse = f.t;
    if (aim && this.byMouse !== undefined) { if (Math.abs(aim.x - p.x) > 8) p.facing = Math.sign(aim.x - p.x); return { x: Math.abs(aim.x - this.hand.x), y: aim.y - hand.y }; }
    const prey = [...this.beasts.filter(b => b.alive), ...w.game.enemies.filter(e => !e.dead)].map(b => ({ d: (b.x - p.x) * p.facing, y: b.y - (b.lift ?? 0) - (b.spec?.h ?? b.h) * .6 })).filter(b => b.d > 14 && b.d < 330).sort((a, b) => a.d - b.d)[0]; return prey ? { x: prey.d - 9, y: prey.y - hand.y } : null;
  }
  #shoot() {
    const shot = this.bow.shoot(this.w.random); if (!shot) return; const { f, hand } = this, p = f.hero; f.memo.sipy--; f.w.keep.strel = (f.w.keep.strel ?? 0) + 1;
    this.arrows.push(new Arrow({ ...hand, facing: p.facing, ...shot })); f.sound('sber.tetiva', p.x); f.game.camera.shake(.08, -p.facing); if (!(f.memo.sipy > 0)) this.bow.pull(false); else f.sound('sber.napnout');
  }

  // --- krok ---
  update(dt) {
    const { f, w } = this, p = f.hero, { heroMods } = w.game;
    if (p.state !== 'free' || !this.calm) { this.bow.pull(false); this.sneak = this.sneak && p.state === 'free' && this.calm; } if (!p.onGround) this.sneak = false;
    heroMods.pace = this.bow.drawn ? DRAWN : this.sneak ? SNEAK : 1; this.bow.update(dt, this.bow.drawn ? this.#target() : null);
    const hero = { x: p.x, y: p.y, vx: p.vx, sneak: this.sneak || this.bow.drawn, hidden: this.hidden, loud: f.loud > 0 || p.state === 'attack' };
    for (const b of this.beasts) this.#beast(b, dt, hero); this.#trunks();
    for (const a of this.arrows) this.#arrow(a, dt); this.arrows = this.arrows.filter(a => !a.gone); this.#fists(p);
    this.beasts = this.beasts.filter(b => b.state !== 'pryc' && !b.done);
  }
  #beast(b, dt, hero) {
    const { f, w } = this; if (b.boar) return; const what = b.update(dt, hero, windAt(f.t, b.x)); if (b.kind === 'bilyjelen' && !b.seen && b.alive && Math.abs(b.x - hero.x) < 200) { b.seen = true; w.say('hrdina', WORDS.jelen, 2.4); }
    if (what) this.#told(b, what); if (b.state === 'mrtvy' && !b.lift && !b.laid) this.#lay(b);
  }
  #told(b, what) {
    const { f, w } = this;
    if (what === 'utekl') { f.sound('sber.kopyta', b.x); f.burst(b.x, b.y - 2, 6, [C.V4, C.P4], 60); for (const o of this.beasts) if (o !== b && o.alive && o.kind === b.kind && o.state !== 'utika' && Math.abs(o.x - b.x) < 90) { const more = o.scare(f.hero.x); if (more) this.#told(o, more); } }
    if (what === 'vzletl') { f.sound('sber.kridla', b.x); f.burst(b.x, b.y - 8, 7, FUR.bazant, 70, 0, 60); }
    if (what === 'zuri') this.#rage(b); if (what === 'pryc') w.today.sel[b.id] = w.minutes + 60;
  }
  /** Kanec se neplaší. Od téhle chvíle je to soupeř a platí pravidla souboje. */
  #rage(b) {
    const { f, w } = this, e = w.enemy({ id: `kanec-${b.id}-${w.day}`, kind: 'kanec', x: b.x, y: b.y, range: [Math.max(20, b.x - 420), Math.min(w.place.width - 20, b.x + 420)] }); if (!e) { b.done = true; return; }
    e.hp = Math.max(12, Math.round(BOAR_HP * b.hp / b.spec.zivot)); e.facing = b.facing; b.boar = e; b.alert = 1; f.sound('sber.kanec', b.x);
  }
  /** Kdo se v rozběhu trefí do kmene, tomu se zatmí před očima. Strom je krytí. */
  #trunks() {
    const { f, w } = this; for (const e of w.game.enemies) { const was = e.sberX; e.sberX = e.x; if (e.kind !== 'kanec' || e.attack?.name !== 'rozbeh' || e.attack.phase !== 'active' || was === undefined) continue;
      const tree = f.labour.trees.find(t => !t.stump && !t.fell?.done && (t.x - was) * (t.x - e.x) <= 0 && Math.abs(t.y - e.y) < 30 && e.rammed !== t); if (!tree) continue; e.rammed = tree;       // podruhé už ten samý kmen oběhne
      e.staggerNow('wall', 1.7); tree.shake = 3; f.sound('sber.sekera', tree.x); w.game.camera.shake(.5, e.facing); f.burst(tree.x, tree.y - 90, 14, leafOf(tree.kind), 50, 0, 40); }
  }
  /** Rána zvířeti, ať šípem, pěstí nebo stromem. */
  strikeBeast(b, hit) {
    const { f } = this, r = b.hit(hit); if (!r) return; const y = b.y - b.lift - b.spec.h * .6; f.sound('sber.sip.zasah', b.x); f.burst(b.x, y, r.clean ? 9 : 5, FUR[b.kind], 80, 0, 200); f.game.freeze(r.dead ? .09 : .05);
    if (r.dead) { f.game.camera.shake(.25); if (!b.lift) this.#lay(b); } else { if (r.what) this.#told(b, r.what); if (b.kind !== 'kanec' && !f.w.keep.stopa) { f.w.keep.stopa = true; f.w.say('hrdina', WORDS.stopy, 2.8); } }
  }
  #lay(b) { b.laid = true; b.done = true; const { w } = this; w.today.ulov[b.id] = 1; this.#carcass(b.kind, b.x, b.facing, b.quality, b.id); w.story.reward(Math.round(b.spec.xp * [0, .7, 1, 1.3][b.quality])); this.f.dirty = .3; }
  #carcass(kind, x, facing, quality, id) { const small = KINDS[kind].zivot === 1; this.w.add({ id: `sber-kus-${id}`, kind: 'mrsina', zver: kind, x, facing, quality, text: `${small ? 'Sebrat' : 'Stáhnout'}: ${KINDS[kind].nazev.toLowerCase()}`, hold: small ? undefined : 1.1 }); }
  use(prop) { const { f, w } = this; for (const { id, n, jakost } of lootOf(prop.zver, prop.quality)) for (let i = 0; i < n; i++) f.drop(id, jakost, prop.px + f.rnd(-8, 8), prop.py - 8); w.remove(prop.id); w.run.today.minutes += KINDS[prop.zver].minut; f.sound('world.pickup'); f.burst(prop.px, prop.py - 5, 8, FUR[prop.zver], 60); }
  won(id) { const b = this.beasts.find(q => q.boar?.id === id); if (!b) return false; const e = b.boar; b.done = true; this.w.today.ulov[b.id] = 1; this.f.later(.55, () => { e.taken = true; this.#carcass('kanec', e.x, e.facing, b.torn || b.hp === b.spec.zivot ? 1 : 2, b.id); this.f.dirty = .1; }); this.w.story.reward(b.spec.xp); return true; }

  #arrow(a, dt) {
    const { f, w } = this, p = f.hero;
    if (a.stuck) { if (a.t > .3 && Math.abs(a.x - p.x) < 15 && a.y > p.y - 44 && a.y < p.y + 12) { a.gone = true; f.memo.sipy++; f.sound('world.pickup'); } return; }
    a.update(dt, (x, y) => f.solid(x, y)); if (a.stuck) { f.sound('sber.sip', a.x); f.burst(a.x, a.y, 4, [C.P4, C.V4], 50); return; }
    for (const b of this.beasts) { if (!b.alive || b.boar) continue; const at = a.through(b.box); if (at === null) continue; a.gone = true; this.strikeBeast(b, { where: b.facing > 0 ? at : 1 - at, power: a.power, from: a.x - a.facing * 60 }); this.#lost(a); return; }
    for (const e of w.game.enemies) {
      if (e.dead || a.through(e.hurtbox) === null) continue; a.gone = true; const sleeping = !e.awake, damage = Math.round(BOW.poskozeni * (.4 + a.power * .6) * (sleeping ? BOW.do_nevedomeho : 1)); e.hurtBy(damage, 'sip'); f.sound('sber.sip.zasah', e.x);
      w.game.bus.emit('hit', { who: 'hero', target: e.id, move: 'sip', dir: a.facing, x: e.x, y: a.y, damage, strength: .4, critical: sleeping, armored: false }); if (!e.dead && !e.def.passive) { e.facing = -a.facing; e.home = p.x; } this.#lost(a); return;       // jde se podívat, odkud to přišlo
    }
  }
  /** Šíp, který zasáhl, jde většinou vytáhnout. */
  #lost(a) { if (this.w.random() < .75) this.arrows.push(Object.assign(new Arrow({ x: a.x, y: a.y, facing: a.facing, angle: .5, power: 0 }), { vx: -a.facing * 22, vy: -60 })); }
  /** Pěstí nebo zbraní zblízka: platí, ale kůže tím utrpí. */
  #fists(p) {
    const { hitbox: box, attack } = p; if (!box) { this.struck = null; return; } if (this.struck?.attack !== attack) this.struck = { attack, hit: new Set() };
    for (const b of this.beasts) if (b.alive && !b.boar && !this.struck.hit.has(b) && overlap(box, b.box)) { this.struck.hit.add(b); const blunt = !['mec', 'katana', 'obourucak', 'dyky', 'kopi', 'sekera', 'kosa'].includes(this.w.game.heroWeapon?.druh); this.strikeBeast(b, { where: .4, power: 1, from: p.x, blunt }); }
  }
  leave() { this.f.memo.sipy = (this.f.memo.sipy ?? 0) + this.arrows.filter(a => a.stuck && Math.abs(a.x - this.f.lastX) < 200).length; }

  // --- kresba ---
  pose(v) {
    if (this.bow.drawn) return bowPose(this.bow.angle, this.bow.power, v.stride, Math.abs(v.vx) > 8); if (this.w.game.holdT > .05) return kneelPose(this.f.t);
    return this.sneak && v.onGround && !v.phase ? sneakPose(v.stride, Math.abs(v.vx) > 8, this.f.t) : undefined;
  }
  held(easel, v, heroArt) {
    if (!this.bow.drawn) return; const { wrist } = heroArt.draw(v), x = v.x + wrist[0] * v.facing, y = v.y + wrist[1], { bow } = this, tremble = bow.shake ? Math.sin(this.f.t * 50) * bow.shake : 0;
    if (bow.power > .3) arc(x + v.facing * 9, y, v.facing, bow.angle + tremble, bow.power, 8).forEach(([a, b], i) => { if (i > 1 && i % 2) easel.put(easel.wx(a), b, i > 5 ? C.B3 : C.B5, 3); }); drawBow(easel, x, y, bow.angle + tremble, v.facing, bow.power, !bow.rest);
  }
  paint(put, front, easel) {
    const { f, w } = this;
    // Křoví zakryje hrdinu, jen když se v něm chce schovat. Jinak roste za ním a nepřekáží.
    if (Boolean(front) === Boolean(this.sneak)) for (const b of this.bushes) if (w.visible(b.x, 50)) drawBush(put, b.seed, b.x, w.ground(b.x), b.w, f.t, windAt(f.t, b.x), front && Math.abs(f.hero.x - b.x) < b.w / 2 + 8 ? f.hero.x : null);
    if (front) return;
    for (const b of this.beasts) {
      b.spots.forEach((s, i) => { if (w.visible(s.x)) drawTrail(put, s.x, s.y, i); }); if (b.boar || !w.visible(b.x, 50)) continue;
      easel.shadow(b.x, w.ground(b.x) + 1, Math.max(4, b.spec.w * .5 - b.lift / 12), C.P2); easel.figure(drawBeast(b.kind, { anim: b.anim, t: b.t, stride: b.stride, alert: b.alert, seed: b.seed }), b.x, b.y - b.lift, b.facing);
    }
    for (const a of this.arrows) drawArrow(put, a.x, a.y, a.stuck ? a.rest : a.angle, a.stuck && a.t < .35 ? Math.sin(a.t * 70) * .12 * (1 - a.t / .35) : 0);
  }
  figure(easel, v) {
    if (v.kind === 'mrsina') { easel.figure(drawBeast(v.prop.zver, { anim: 'dead', t: v.t }), v.x, v.y, v.facing); return true; }
    if (v.kind !== 'kanec') return false; const e = this.w.game.enemies.find(q => q.id === v.id); if (e?.taken) return true;
    const anim = v.anim === 'rozbeh' || v.anim === 'kly' ? v.anim : v.anim === 'dead' ? 'dead' : v.anim === 'stagger' ? 'stagger' : v.anim === 'hurt' ? 'hurt' : v.anim === 'run' ? 'run' : v.anim === 'walk' ? 'walk' : 'alert';
    easel.figure(drawBeast('kanec', { ...v, anim, alert: 1 }), v.x, v.y, v.facing, v.flash > .45); return true;
  }
  get hints() { return this.bow.drawn && (this.w.keep.strel ?? 0) < 6 ? [['Držet pravé', 'napnout'], ['Levé', `pustit, zbývá ${this.f.memo.sipy}`]] : null; }
}
