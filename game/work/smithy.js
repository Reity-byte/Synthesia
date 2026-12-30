// Kovárna: vejdeš, domluvíš se s Hromkem a kuješ v rytmu jeho kladívka.
import { C } from '../../art/palette.js';
import { HeroArt } from '../../art/cast.js';
import { POSES, blend } from '../../art/rig.js';
import { drawFoe } from '../../art/foes.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawText, measure } from '../../ui/src/font.js';
import { Lettering } from '../../ui/src/lettering.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { T } from '../../ui/src/strings.cs.js';
import { ACTOR, VW } from '../easel.js';
import { Piece, gradeOf, payFor } from './forge.js';
import { Place, TEXTS } from './place.js';
import { AT, G, IRON, STRIKE, TOP, buildAnvil, buildSmithy, drawHammer, drawIron, drawKovar, drawThing, ironFor } from './smithart.js';
import { overdue } from './dice.js';

const RULES = TEXTS.kovarna, { F2, F3, F4, B5, B2, A3, A4, W4, P1, P2, D2 } = C;
const SPEED = 92, REACH = 22;
const NAMES = { mistr: 'Mistrovský kus', dobre: 'Dobrá práce', ujde: 'Ujde to', smejd: 'Šmejd' };
let room = null, anvil = null;                                          // místnost se staví jednou
const pose = o => ({ ...POSES.recover(), ...o });
const LIFTED = pose({ hy: -11, hx: -1, lean: -1, f: [6, 0], b: [-6, 0], hf: [-4, -10], hb: [6, 5], hd: [0, 0], hem: 1, out: 1 });
const RAISED = pose({ hy: -12, hx: -2, lean: -3, f: [8, 0], b: [-7, 0], hf: [-7, -13], hb: [-3, -11], hd: [0, -1], hem: 2, out: 1 });
const STRUCK = pose({ hy: -8, hx: 3, lean: 6, f: [8, 0], b: [-8, 0], hf: [12, -6], hb: [5, -2], hd: [3, 2], hem: -4, out: 1 });
const FIRE = pose({ hy: -9, hx: 1, lean: 5, f: [7, 0], b: [-5, 0], hf: [12, 4], hb: [9, 6], hd: [2, 1], hem: 0, out: 1 });

export class Smithy extends Place {
  constructor(ctx) {
    super(ctx); room ??= buildSmithy(); anvil ??= buildAnvil(); this.floor = G;
    this.hero = { x: AT.door + 14, vx: 0, facing: 1, stride: 0, goal: null }; this.art = new HeroArt();
    this.piece = null; this.swing = { t: 9, heavy: false }; this.tap = 9; this.gone = false; this.shake = 0; this.show = null; this.beatFlash = 0;
    this.master = { x: AT.master };
    if (this.today.prace?.den !== this.today.day) this.today.prace = { ...this.today.prace, den: this.today.day, dnes: 0 };
    this.work.dobrych ??= 0;
    const { flags } = this, caught = flags.kudla === 'hotovo' && this.today.day > flags.kudla_den;
    this.later(.7, () => { if (caught) this.talk('kovar.kudla'); else if (flags.balicek === 'hromek' && !flags.upis) this.walk(AT.master - 42, () => this.talk('kovar.upis')); else if (!flags.hromek) { flags.hromek = true; if (this.open) this.walk(AT.master - 42, () => this.talk('kovar.poprve')); else this.talk('kovar.zavreno'); } });
  }
  get work() { return this.today.prace; }
  get open() { const { minutes } = this.today; return minutes >= RULES.otevreno[0] && minutes < RULES.otevreno[1]; }
  get boy() { return this.work.dobrych >= 2 && !this.flags.kudla && this.open && !this.piece || this.flags.kudla === 'slibil'; }
  heads() { return { hrdina: [clamp(this.hero.x, 14, 466), G - 40], kovar: [this.master.x + 2, G - 54], cvrcek: [AT.door + 26, G - 36] }; }

  // --- kam dojde řeč ---
  go(id) {
    if (id === '@upis') { this.flags.upis = true; return this.save(); }
    if (id.startsWith('@kovat_')) return this.start(id.slice(7));
    if (this.flags.kudla === 'priznal' && !this.flags.vdova) { this.flags.vdova = true; this.pay(-RULES.pokuta_za_kudlu); this.save(); }
  }
  offer() {
    if (!this.open) return this.talk('kovar.zavreno');
    this.talk(this.work.dnes >= RULES.kusu_za_den ? 'kovar.dost' : 'kovar.prace');
  }
  walk(x, then) { this.hero.goal = { x, then }; }
  start(id) {
    const spec = RULES.veci[id]; this.held.clear();
    if (spec.sam) { this.gone = true; this.say('kovar', 'Jdu na pivo. Hlídej oheň.', 2); }
    this.walk(AT.hero, () => { this.hero.facing = 1; this.id = id; this.piece = new Piece(spec, { um: this.today.stats?.um ?? 1 }); this.iron = ironFor(this.piece); this.show = null; });
  }

  // --- ovládání: stejná tlačítka jako v souboji ---
  press(name, down) {
    const { piece } = this;
    if (piece) {
      if (name === 'guard') { if (down && !piece.done) this.sound('work.bellows'); return piece.hold(down); }
      if (down && (name === 'light' || name === 'heavy') && !piece.done) this.hit(name === 'heavy');
      return;
    }
    if (this.hero.goal || !down) return;
    if (name === 'interact') this.spot?.use();
  }
  get spot() {
    const near = x => Math.abs(this.hero.x - x) < REACH, list = [];
    if (near(AT.door)) list.push({ x: AT.door, y: 128, text: 'Ven', use: () => this.leave() });
    if (this.boy && Math.abs(this.hero.x - AT.door - 26) < REACH + 4) list.unshift({ x: AT.door + 26, y: G - 48, text: 'Cvrček', use: () => this.talk('cvrcek.kudla') });
    if (!this.gone && Math.abs(this.hero.x - this.master.x + 36) < REACH + 12) list.push({ x: this.master.x, y: G - 64, text: 'Práce', use: () => this.offer() });
    return list[0] ?? null;
  }
  hit(heavy) {
    const { piece } = this, at = piece.at, out = piece.strike(heavy); if (!out) return;
    const x = STRIKE, y = TOP - 3, clean = out.result === 'perfect' || out.result === 'good';
    this.swing = { t: 0, heavy }; this.shake = heavy ? 1 : .5; this.beatFlash = out.result === 'perfect' ? 1 : 0;
    this.sound(clean ? heavy ? 'work.hammer.heavy' : 'work.hammer' : out.result === 'hard' || out.result === 'soft' ? 'work.hammer.dull' : 'work.hammer.bad', { pitch: 1 + at * .02 });
    const n = out.result === 'cold' ? 2 : out.result === 'perfect' ? 22 : out.result === 'good' ? 13 : 6;
    for (let i = 0; i < n * (heavy ? 1.5 : 1); i++) this.add(x + this.rnd(-3, 3), y, this.rnd(-130, 130), this.rnd(-150, -10), i % 4 ? i % 2 ? F4 : F3 : B5, this.rnd(.2, .7));
    if (out.result === 'cold') this.say('kovar', 'Studený! Drž ho v ohni.', 1.4);
    else if (out.result === 'soft') this.say('kovar', 'Tady přitlač. Těžkou.', 1.4);
    else if (out.result === 'hard') this.say('kovar', 'Pomalu! To nebyla vrata.', 1.4);
    if (piece.done) this.finish();
  }
  finish() {
    const { piece, id } = this, grade = gradeOf(piece.quality, RULES.znamky), secret = piece.spec.sam;
    this.later(.55, () => { this.sound('work.quench'); for (let i = 0; i < 46; i++) this.add(AT.water + this.rnd(-7, 7), G - 26, this.rnd(-14, 14), this.rnd(-60, -20), i % 3 ? A4 : A3, this.rnd(.6, 1.5), -20); });
    this.later(1.3, () => { this.show = { id, grade: grade.id, t: 0, title: Lettering.text(NAMES[grade.id], VW / 2, 44, 3, 'center') }; this.piece = null; if (!secret) this.say('kovar', this.one(grade.slova), 2.8); });
    this.later(3.1, () => {
      const { work, flags } = this; let coins = payFor(piece.spec, grade); if (coins && flags.upis) coins++;
      this.spend(RULES.minut_za_kus);
      if (secret) { flags.kudla = coins ? 'hotovo' : 'smejd'; flags.kudla_den = this.today.day; this.gone = false; this.pay(coins); this.talk(coins ? 'cvrcek.kudla.hotovo' : 'cvrcek.kudla.smejd'); }
      else {
        work.dnes++; if (coins && grade.od >= .68) work.dobrych++;
        const cut = overdue(this.today) ? Math.min(this.debt, Math.ceil(coins / 2)) : 0;       // Dům Sedmi si přišel k výplatě
        if (coins) this.pay(coins - cut);
        if (cut) { flags.dluh_domu.castka -= cut; if (this.debt <= 0) delete flags.dluh_domu; this.later(.5, () => this.say('kovar', 'Stavil se tu někdo z Domu Sedmi. Půlku si vzal.', 3)); }
        if (work.dobrych >= 3 && !flags.kladivo) { flags.kladivo = true; this.later(.4, () => this.talk('kovar.povysil')); }
      }
      if (grade.id !== 'smejd') this.ctx.story.reward?.(Math.round(piece.spec.xp * (.6 + piece.quality * .6)));
      this.save();
    });
  }

  tick(dt) {
    const { hero, piece } = this;
    for (const k of ['t']) this.swing[k] += dt; this.tap += dt; this.shake = Math.max(0, this.shake - dt * 5); this.beatFlash = Math.max(0, this.beatFlash - dt * 4);
    if (this.show && (this.show.t += dt) > 3.4) this.show = null;
    // chůze
    const goal = hero.goal; let dir = 0;
    if (goal) { dir = Math.sign(goal.x - hero.x); if (Math.abs(goal.x - hero.x) < 2.5) { hero.x = goal.x; hero.goal = null; dir = 0; goal.then?.(); } }
    else if (this.free && !piece && !this.show) dir = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    hero.vx += (dir * SPEED - hero.vx) * Math.min(1, dt * 14); if (Math.abs(hero.vx) < 3) hero.vx = 0;
    if (piece) hero.x += ((piece.heating ? AT.fire + 36 : AT.hero) - hero.x) * Math.min(1, dt * 16), hero.facing = piece.heating ? -1 : 1, hero.vx = 0;
    else { hero.x = clamp(hero.x + hero.vx * dt, 34, AT.master - 40); if (dir) hero.facing = dir; }
    const was = Math.floor(hero.stride / 11); hero.stride += Math.abs(hero.vx * dt); if (Math.floor(hero.stride / 11) !== was && hero.vx) this.sound('step.dirt', { gain: .6 });
    this.master.x += ((this.gone ? VW + 60 : piece ? STRIKE + 27 : AT.master) - this.master.x) * Math.min(1, dt * (this.gone ? 1.2 : 4)); if (piece) this.iron += (ironFor(piece) - this.iron) * Math.min(1, dt * 13);
    // kování stojí, když mluví někdo jiný
    if (piece && this.free) {
      const e = piece.update(dt);
      if (e === 'tap') { this.tap = 0; this.sound(piece.part.heavy ? 'work.tap.heavy' : 'work.tap', { gain: this.gone ? .35 : 1 }); for (let i = 0; i < 4; i++) this.add(STRIKE, TOP - 5, this.rnd(-40, 40), this.rnd(-70, -20), F4, .25); }
      if (e === 'cold') this.say('kovar', 'Vychladlo. Zpátky do ohně.', 1.6);
      if (e === 'burn' && !this.burning) { this.burning = true; this.sound('work.burn'); this.say('kovar', 'Ven s tím, pálíš ho!', 1.3); }
      if (!piece.heating) this.burning = false;
      if (piece.heating && this.R() > .45) this.add(AT.fire + this.rnd(-12, 12), 172, this.rnd(-16, 16), this.rnd(-60, -20), piece.heat > 1.12 ? B5 : F3, .6, -30);
    }
    if (this.R() > .93) this.add(AT.fire + this.rnd(-20, 20), 174, this.rnd(-6, 6), this.rnd(-40, -15), F3, .8, -20);
    this.art.tick(this.view(), {}); if (this.piece) this.pose();
  }
  view() { const h = this.hero, move = Math.abs(h.vx) > 8; return { x: h.x, y: G, vx: h.vx, vy: 0, facing: h.facing, anim: move ? 'walk' : 'idle', stride: h.stride, t: this.t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; }
  /** Ruce při práci: nápřah, dopad hned při stisku, pomalý návrat. */
  pose() {
    const { piece, swing } = this, next = swing.heavy ? RAISED : LIFTED, ready = piece.part?.heavy ? RAISED : LIFTED, k = clamp((swing.t - .1) / .2);
    const q = piece.heating ? FIRE : piece.done ? POSES.recover() : swing.t < .1 ? STRUCK : k < 1 ? blend(STRUCK, next, 1 - (1 - k) ** 2) : blend(next, ready, clamp((swing.t - .3) * 6));
    this.art.pose = q; const { wrist } = this.art.draw(this.view()), th = this.art.thread[0]; th.x = this.hero.x + wrist[0] * this.hero.facing; th.y = G + wrist[1]; this.wrist = [th.x, th.y];
    const up = piece.part?.heavy ? 2.3 : 1.9; this.angle = swing.t < .1 ? -.15 : -.15 + (up + .15) * (1 - (1 - k) ** 2);
  }

  // --- kresba ---
  paint(easel) {
    const { fb, depth, fin } = easel, { t, piece, hero } = this, night = this.mood === 'noc' || this.mood === 'soumrak';
    easel.cam = 0; easel.drop = 0; easel.ground = G;
    fb.d.set(room.d); depth.fill(1);
    // výheň: žár dýchá s měchem
    const puff = piece?.heating ? 1.5 + Math.sin(t * 9) * .3 : 1;
    for (let i = 0; i < 52; i++) { const n = Math.sin(t * 7 + i * 1.7) + Math.sin(t * 11 + i * .8), h = ((3 + n * 1.8) * puff + 4) * Math.sin((i + .5) / 52 * Math.PI) + 1; for (let j = 0; j < h; j++) easel.put(136 + i, 177 - j, j < h * .4 ? F4 : j < h * .72 ? F3 : F2, 3); if ((i * 7 + (t * 3 | 0)) % 5 < 2) easel.put(136 + i, 180, F2, 3); }
    if (night) for (let y = 94; y < 136; y++) for (let x = AT.window - 18; x < AT.window + 20; x++) if (fb.d[y * VW + x] === A3) fb.d[y * VW + x] = C.A1;
    if (this.gone || this.boy) this.crow(easel);
    this.paintParts(easel, true);
    for (const [x, w] of [[hero.x, 10], [this.master.x, 14], [AT.anvil, 20]]) easel.shadow(x, G + 1, w, P2);
    if (this.master.x < VW + 30) {
      const k = clamp(1 - this.tap / .16), v = drawKovar({ t, lift: piece ? piece.lift : 0, tap: k, heavy: piece?.part?.heavy, aim: piece ? [this.master.x - STRIKE, TOP - G - 6] : [20, -24], tongs: piece && !piece.done && !piece.heating ? [this.master.x - this.iron - IRON - 10, -25] : null, talk: this.said?.who === 'kovar' || this.ctx.stage?.speaker === 'kovar', blink: t % 3.9 < .12 });
      if (!piece) v.hand = null; easel.figure(v, this.master.x, G, -1);
      if (piece && v.hand) drawHammer(easel, this.master.x - v.hand[0], G + v.hand[1], v.angle - .1, -1, 0);
    }
    anvil.blit(fb, AT.anvil - 40, G - 39, false, 1, depth);
    if (piece && !piece.heating && !piece.done) drawIron(easel, piece, Math.round(this.iron));
    this.art.paint(easel, this.view());
    if (piece?.heating) { drawIron(easel, piece, AT.fire - 24, 176); easel.seg(AT.fire + 21, 175, this.wrist[0], this.wrist[1], B2, 4); easel.seg(AT.fire + 21, 177, this.wrist[0], this.wrist[1] + 1, P1, 4); }
    else if (piece && !piece.done) drawHammer(easel, this.wrist[0], this.wrist[1], this.angle, hero.facing, this.swing.t < .3 ? this.swing.heavy ? 2 : 1 : piece.part?.heavy ? 2 : 1);
    if (piece && !piece.heating && !piece.done) this.cue(easel);
    if (this.show) drawThing(easel, this.show.id, AT.anvil, TOP - 26 - Math.round(Math.sin(clamp(this.show.t * 3) * Math.PI / 2) * 6), this.show.grade);
    this.paintParts(easel);
    const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 3 : 0, lights = [{ x: AT.fire + 2, y: 168, r: (piece?.heating ? 128 : 104) + flick }];
    if (piece && !piece.heating && piece.heat > .3) lights.push({ x: AT.anvil, y: TOP - 4, r: 26 + piece.heat * 34 + this.beatFlash * 26 });
    if (!night) lights.push({ x: AT.window, y: 116, r: 58, plain: true });
    lights.push({ x: hero.x, y: G - 16, r: 34, plain: true });
    const mood = night ? 'soumrak' : 'odpoledne'; easel.light({ from: mood, mood, lights, shade: [[0, 0, VW, 26]] });
    if (this.shake > .05) { const d = Math.round(this.shake * 2 * (this.ctx.game.settings?.shake ?? 1)); if (d) fin.copyWithin(d * VW, 0, fin.length - d * VW); }
  }
  crow(easel) { const v = drawFoe('cvrcek', { anim: 'idle', t: this.t, phase: null, look: this.gone ? -1 : 1 }); easel.shadow(AT.door + 26, G + 1, 7, P2); easel.figure(v, AT.door + 26, G, 1); }
  /** Dvě jiskry, které se sejdou nad místem přesně ve chvíli, kdy má dopadnout kladivo. */
  cue(easel) {
    const { piece } = this, x = STRIKE, y = TOP - 11 - (piece.part.heavy ? 3 : 0), due = piece.due; if (due === null) return;
    const gap = Math.round(Math.max(0, due) / piece.beat * 22) + 1, hot = Math.abs(due) < .075, c = hot ? B5 : piece.part.heavy ? F2 : F4;
    for (const s of [-1, 1]) for (let j = 0; j < (piece.part.heavy ? 5 : 3); j++) { easel.put(x + s * gap, y - j, c, 3); if (piece.part.heavy || hot) easel.put(x + s * (gap + 1), y - j, c, 3); }
    if (hot) easel.box(x - 1, y - 3, 3, 3, B5, 3);
  }
  overlay(ctx) {
    const { piece, show } = this;
    if (show) { show.title.draw(ctx, { write: show.t / .4, fresh: 1, wash: clamp((show.t - 2.7) / .6) }); }
    if (piece && !piece.done && this.work.dobrych < 2) this.hints(ctx, [['levé', 'úder'], [T.keys.heavy, 'těžká, kde je boule velká'], [`drž ${T.keys.guard}`, 'do ohně']]);
    if (this.free && !piece && !this.hero.goal && !show) { const s = this.spot; if (s) { const w = measure('E') + 8 + measure(s.text), x = clamp(s.x - w / 2, 12, 466 - w) | 0, y = s.y - 12 + Math.sin(this.t * 3) | 0; drawBrush(ctx, x - 10, y - 4, w + 30, 15, PAL.ink, { seed: 3 }); drawText(ctx, 'E', x, y, PAL.cloth.at(-1)); drawText(ctx, s.text, x + measure('E') + 8, y, PAL.text[3]); } }
  }
}
