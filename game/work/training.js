// Výcvik v Ohradě: Jíra pomáhá zvedat kládu (svaly) a strká do visícího hrdiny (výška). Tělo se změní až po vyspání.
import { HeroArt, paintFoe } from '../../art/cast.js';
import { asLook, inForm } from '../../art/look.js';
import { POSES } from '../../art/rig.js';
import { C } from '../../art/palette.js';
import { drawText } from '../../ui/src/font.js';
import { Lettering } from '../../ui/src/lettering.js';
import { drawBrush } from '../../ui/src/brush.js';
import { measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { VW } from '../easel.js';
import { Hang, Lift, RULES, bodyOfRun, doneToday, gradeOf, roomFor, train } from './drill.js';
import { Place } from './place.js';
import { GYM, SHADE, crown, drawGym, drawLog, hangPose, liftPose, logAt } from './trainart.js';

const G = GYM.ground, CAM = 480, WALK = 92, ACTIVE = .14, { W3, W4, W5, B5, A4 } = C;
const hereIs = (game, id) => game.props.some(p => p.id === id);
export const ringBusy = game => Boolean(game.run.today.flags.vyzva_boj) || game.enemies.some(e => e.kind !== 'dummy' && !e.dead);
/** Pro řeč u nářadí, když se zrovna cvičit nedá. */
export const trainVars = game => ({ kruh_plny: ringBusy(game), klada_dnes: doneToday(game.run, 'klada'), hrazda_dnes: doneToday(game.run, 'hrazda'), jira_tu: hereIs(game, 'jira') });
/** Zářezy na kůlu hrazdy. */
export function gymMarks(run) { const pick = asLook(run.keep.look); return { start: crown(pick), now: crown({ ...pick, height: Math.min(RULES.strop, pick.height + bodyOfRun(run).vyska) }) }; }

class Training extends Place {
  static open(run, game) { return !ringBusy(game) && !doneToday(run, this.id) && hereIs(game, 'jira'); }
  constructor(ctx) {
    super(ctx); const { player, props } = ctx.game, { id } = this.constructor;
    this.id = id; this.floor = G; this.spotX = GYM[id]; this.drill = null; this.show = null; this.touch = 0; this.jolt = 0; this.said = null;
    this.hero = { x: player.x, y: G, facing: 1, stride: 0, walking: true }; this.art = new HeroArt(); this.art.reset(player.x, G);
    const jira = props.find(p => p.id === 'jira'); this.jira = { x: jira.px, stride: 0, facing: 1, goal: this.spotX - (id === 'klada' ? 46 : 40), act: 9, kind: null };
    this.met = false;
  }
  heads() { return { hrdina: [clamp(this.hero.x - CAM, 14, 466), G - 44], jira: [clamp(this.jira.x - CAM, 14, 466), G - 48], mysl: [240, 100] }; }
  talk(start) { this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: RULES.dialogy, start, vars: this.vars(), at: this.heads() }); }
  go() { this.begin(); }
  ready() {
    const { flags, id } = this, seen = `vycvik_${id}`;
    if (!flags[seen]) { flags[seen] = true; return this.talk(`vycvik.${id}`); }
    this.say('jira', id === 'klada' ? 'Osmkrát. K provazu.' : 'Drž se. A rovně.', 1.6); this.later(.7, () => this.begin());
  }
  begin() { if (this.over || this.drill) return; this.drill = this.create(); this.sound('hero.effort'); }
  finish(delay = .5) {
    if (this.finished) return; this.finished = true;
    const { id, run } = this, { quality } = this.drill, grade = gradeOf(quality), full = roomFor(run, id) <= 0, gain = train(run, id, quality);
    this.spend(RULES.minut); this.save();
    this.later(delay, () => {
      this.show = { t: 0, title: Lettering.text(grade.nadpis, 240, 44, 3, 'center'), note: RULES.nocni[full ? 'strop' : gain ? id : 'nic'] };
      this.say('jira', this.one(grade.slova), 3); this.sound(gain ? 'crowd.cheer' : 'ui.deny', { gain: .6 });
    });
    this.later(delay + 3.4, () => this.leave());
  }
  leave() { this.ctx.game.player.x = this.hero.x; this.ctx.game.player.vx = 0; super.leave(); }
  /** Kdo skončí dřív, než začal, o dnešní cvičení nepřijde. */
  press(name, down) { if (name === 'interact' && down && this.drill && !this.finished) return this.drill.started ? this.finish(.1) : this.leave(); if (this.drill && !this.finished) this.input(name, down); }

  tick(dt) {
    const { hero, jira } = this;
    this.touch = Math.max(0, this.touch - dt * 2.5); this.jolt = Math.max(0, this.jolt - dt * 4); jira.act += dt;
    if (this.show) this.show.t += dt;
    if (hero.walking) { this.stroll(hero, this.spotX, dt); if (hero.x === this.spotX && jira.x === jira.goal) { hero.walking = false; hero.facing = 1; this.ready(); } }
    this.stroll(jira, jira.goal, dt); if (jira.x === jira.goal) jira.facing = 1;
    if (this.drill && !this.finished && this.free) this.work(dt);
    this.art.tick(this.view(), {}); if (!hero.walking) this.pose();
  }
  stroll(who, goal, dt) {
    const d = goal - who.x; who.moving = Math.abs(d) > .5; if (!who.moving) { who.x = goal; return; }
    const step = Math.min(Math.abs(d), WALK * dt), was = Math.floor(who.stride / 11); who.x += Math.sign(d) * step; who.stride += step; who.facing = Math.sign(d);
    if (who === this.hero && Math.floor(who.stride / 11) !== was) this.sound('step.dirt', { gain: .6 });
  }
  view() { const h = this.hero, go = h.walking && h.moving; return { x: h.x, y: h.y, vx: go ? WALK * h.facing : 0, vy: 0, facing: h.facing, anim: go ? 'walk' : 'idle', stride: h.stride, t: this.t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; }
  setPose(q) { this.art.pose = q; const { wrist } = this.art.draw(this.view()), th = this.art.thread[0]; th.x = this.hero.x + wrist[0]; th.y = G + wrist[1]; }

  // --- kresba: skutečná Ohrada, jen s nářadím v pohybu ---
  paint(easel) {
    const { stage, game } = this.ctx, yard = stage.scenes.yard; easel.cam = CAM; easel.drop = 0; easel.ground = G;
    yard.S.gym = { ...this.gym(), marks: gymMarks(this.run) };
    yard.render(CAM, () => {
      for (const p of game.props) if (p.type === 'npc' && p.id !== 'jira' && p.px > CAM - 40) { easel.shadow(p.px, G + 1, p.kind === 'zvon' ? 17 : 10, C.W1); paintFoe(easel, stage.npcView(p)); }
      this.paintParts(easel, true);
      for (const [x, w] of [[this.jira.x, 12], [this.hero.x, this.id === 'hrazda' && !this.hero.walking ? 7 : 10]]) easel.shadow(x, G + 1, w, SHADE);
      this.paintJira(easel); this.art.paint(easel, this.view()); this.front(easel); this.paintParts(easel);
    });
    if (this.jolt > .1) { const d = Math.round(this.jolt * 2 * (game.settings?.shake ?? 1)), { fin } = easel; if (d) fin.copyWithin(d * VW, 0, fin.length - d * VW); }
  }
  paintJira(easel) {
    const j = this.jira, w = this.drill?.windup ?? null, go = j.moving, hit = j.act < ACTIVE, back = j.act < ACTIVE + .3;
    const phase = go ? null : hit ? 'active' : back ? 'recovery' : w !== null && !this.finished ? 'startup' : null, progress = hit ? j.act / ACTIVE : back ? (j.act - ACTIVE) / .3 : w ?? 0;
    paintFoe(easel, { kind: 'jira', x: j.x, y: G, facing: j.facing, anim: go ? 'walk' : phase ? 'jab' : 'idle', phase, progress, t: this.t, stride: j.stride, vx: 0, vy: 0, onGround: true, flash: 0, squash: 1, charge: 0, telegraph: null, fx: false });
  }
  paintParts(easel, back = false) { for (const p of this.parts) if ((p.g < 0) === back) easel.put(easel.wx(p.x), p.y, p.c, 3); }
  overlay(ctx) {
    const { show } = this;
    if (show) {
      const wash = clamp((show.t - 2.8) / .5); show.title.draw(ctx, { write: show.t / .4, fresh: 1, wash });
      const note = inForm(show.note), w = measure(note); if (show.t > .5 && !wash) { drawBrush(ctx, 240 - w / 2 - 12, 74, w + 28, 15, PAL.ink, { seed: 5 }); drawText(ctx, note, 240, 78, PAL.text[3], { align: 'center' }); }
    }
    if (this.drill && !this.finished) this.hints(ctx, [...this.keys, ['E', 'dost']]);
  }
}

export class LogLift extends Training {
  static id = 'klada';
  create() { return new Lift(); }
  keys = [['drž levé', 'zvedat'], ['pusť', 'u provazu']];
  input(name, down) { if (name === 'light') { if (down && this.drill.state === 'dole') this.sound('hero.effort', { gain: .5 }); this.result(this.drill.hold(down)); } }
  work(dt) {
    // tlačítko puštěné mimo hru (pauza, jiné okno) kládu taky pustí
    if (this.drill.state === 'nahoru' && !this.held.has('light')) this.result(this.drill.hold(false));
    const e = this.drill.update(dt);
    if (e === 'dole') { this.sound('land.dirt'); this.jolt = .8; for (let i = 0; i < 14; i++) this.add(this.hero.x + this.rnd(-24, 24), G, this.rnd(-40, 40), this.rnd(-50, -10), i % 2 ? W3 : W4, .4); if (this.drill.done) this.finish(); }
    else this.result(e);
    if (this.drill.state === 'nahoru' && this.drill.h > .4 && this.R() > .88) this.add(this.hero.x + this.rnd(-5, 5), G - 34, this.rnd(-20, 20), -30, A4, .4);   // pot
  }
  result(r) {
    if (!r || r === 'dole') return; const { klada } = RULES, top = r === 'skvele' || r === 'dobre';
    if (top) { this.touch = r === 'skvele' ? 1 : .5; this.sound(r === 'skvele' ? 'world.chime' : 'work.tap'); if (r === 'skvele') for (let i = 0; i < 12; i++) this.add(this.hero.x + this.rnd(-22, 22), G - logAt(1) - 5, this.rnd(-50, 50), this.rnd(-60, 0), i % 2 ? W5 : B5, .5); }
    else this.sound('ui.deny', { gain: .5 });
    this.say('jira', this.one(klada.slova[r]).replace('{n}', klada.pocty[this.drill.rep]), 1.1);
  }
  get height() { return this.drill && !this.finished ? Math.min(1.25, this.drill.h) : 0; }
  pose() {
    if (!this.drill || this.finished) return this.setPose(this.show ? POSES.recover() : POSES.idle(this.t));
    const { state } = this.drill, h = this.height, shake = state === 'nahoru' && h > .3 ? Math.sin(this.t * 40) * .5 : 0, q = state === 'padá' ? { ...POSES.hurt(), hf: [8, -8], hb: [3, -9] } : liftPose(h); this.setPose({ ...q, hx: q.hx + shake });
  }
  front(easel) {
    if (!this.drill || this.finished) return drawLog(easel, this.spotX, G - 5);
    const { state } = this.drill, h = this.height; drawLog(easel, this.hero.x + (state === 'padá' ? -(1 - h) * 6 : 0), G - Math.max(5, state === 'padá' ? h * logAt(1) : h ? logAt(h) : 5), state === 'padá' ? .22 * Math.min(1, h * 3) : Math.sin(this.t * 5) * .04 * h);
  }
  gym() { return { log: false, touch: this.touch }; }
}

export class BarHang extends Training {
  static id = 'hrazda';
  create() { this.jumped = 0; return new Hang(); }
  keys = [['A  D', 'zabrat proti houpání']];
  input() {}
  work(dt) {
    const { drill } = this, { slova, sekund } = RULES.hrazda, was = drill.t, e = drill.update(dt, (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0)), past = s => was < s && drill.t >= s;
    this.jumped = Math.min(1, this.jumped + dt * 5);
    if (e === 'strk') { this.jira.act = 0; this.jolt = .4; this.sound('combat.block', { gain: .5 }); this.say('jira', slova.strk[(drill.next - 1) % slova.strk.length], 1); }
    if (past(sekund / 2)) this.say('jira', slova.pul, 1); if (past(sekund - 3)) this.say('jira', slova.konec, 1.4);
    if (e === 'pad') { this.say('jira', slova.pad, 1.6); this.sound('combat.ko'); this.jolt = 1; for (let i = 0; i < 24; i++) this.add(this.hero.x + this.rnd(-12, 12), G, this.rnd(-70, 70), this.rnd(-70, -10), i % 2 ? W3 : W4, .5); return this.finish(1.4); }
    if (drill.done) { this.sound('land.dirt'); this.finish(); }
  }
  pose() {
    if (!this.drill) return this.setPose(POSES.idle(this.t));
    if (this.finished) return this.setPose(this.drill.fell && !this.show ? POSES.sit(this.t) : this.show ? POSES.recover() : POSES.land());
    this.setPose(hangPose(this.drill.a, this.drill.v, this.t));
  }
  front() {}
  gym() { return { bend: this.drill && !this.finished ? 1.5 : 0 }; }
}

