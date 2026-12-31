// Dřevorubec a horník: práce přímo v krajině. Hrdina stojí u stromu nebo žíly, klávesy patří nástroji, dokud neodejde.
import { C } from '../../art/palette.js';
import { windAt } from '../../art/wind.js';
import { CUT, LEVELS, ORES, drawAxe, drawPick, drawTree, drawVein, leafOf, star, toolPose, tugPose } from '../../art/gather.js';
import { POSES } from '../../art/rig.js';
import data from '../../design/sber.json' with { type: 'json' };
import { CREAK, Fell } from './fell.js';
import { Dig } from './dig.js';
import { WORDS, stable } from './field.js';
import { oresOf } from '../wilds/depths.js';

/** Které žíly jsou ve tmě vidět zdálky. */
const GLOW = { sopecna: 40, draci: 46, slunecni: 52, manova: 34, opal: 30, blesk: 26, mesicni: 38, hvezdna: 40, srdce: 58, zebro: 34, sirna: 22 };
const FALL = .62, LIE = 1.1, STEP_IN = 95, SWING = .42, HIT = .3 * SWING;
const WOOD = { borovice: [C.W4, C.W5], javor: [C.W5, C.S4], ohorely: [C.P2, C.F2], zeleznik: [C.P3, C.B1], briza: [C.B5, C.W5], jasan: [C.W5, C.W4], dub: [C.W4, C.W3], tis: [C.S3, C.S2] };
const stand = tree => ({ borovice: 28, javor: 29, ohorely: 28, zeleznik: 32, briza: 27, jasan: 28, dub: 31, tis: 29 })[tree.kind];

/** Co v žíle pod zemí je: losuje se podle patra. Dokud ji nikdo nevykope, zůstává stejná; po obnově může být jiná. */
export function oreAt(place, spot, key, dug = 0) {
  if (spot.best) { const list = data.poklady[place.patro][place.dul]; return list[+spot.id.split('-')[1] % list.length]; }
  const list = oresOf(place.dul, place.patro).filter(([kind]) => data.zily[kind].rank <= Math.max(spot.rank, 1 + (place.patro > 3) + (place.patro > 6))), all = list.reduce((n, [, w]) => n + w, 0); let roll = stable(`${key}|${dug}`) % 1000 / 1000 * all;
  for (const [kind, weight] of list) if ((roll -= weight) < 0) return kind; return list[0][0];
}

export class Labour {
  constructor(field) {
    this.f = field; const { w } = field, { memo } = w; memo.stromy ??= {}; memo.zily ??= {}; this.swing = null;
    const kinds = data.zeme[w.id] ?? [], ores = data.rudy[w.id] ?? [], renew = kind => data.zily[kind].obnovi ?? data.obnovi;
    this.trees = w.spots('strom').map((s, i) => { const key = `${w.id}.${s.id}`, cut = memo.stromy[key]; return { key, id: s.id, kind: kinds[i % kinds.length], seed: stable(key) % 97, x: s.x, y: s.y, stump: cut !== undefined && w.day - cut < data.doroste, fell: null, fall: 0, shake: 0 }; });
    this.veins = w.spots('ruda').map((s, i) => { const key = `${w.id}.${s.id}`, dug = memo.zily[key], kind = w.place.patro ? oreAt(w.place, s, key, dug) : ores[i % ores.length]; return { key, id: s.id, kind, seed: stable(key) % 97, x: s.x, y: s.y, empty: dug !== undefined && w.day - dug < renew(kind), dig: null, shake: 0 }; });
    for (const t of this.trees) if (!t.stump) this.#offer(t, 'strom', data.stromy[t.kind].nazev, 'Kácet');
    for (const v of this.veins) { if (!v.empty) this.#offer(v, 'zila', data.zily[v.kind].nazev, 'Kopat'); w.mark({ id: v.id, x: v.x, y: w.place.height ? v.y : undefined, label: data.zily[v.kind].nazev, icon: 'ruda', known: false }); }
    if (w.id === 'skaly' && !memo.krumpac) w.add({ id: 'sber-krumpac', kind: 'krumpac', x: this.veins[0].x - 40, text: 'Vzít krumpáč', anim: 'sit' });
  }
  get w() { return this.f.w; }
  get job() { return this.f.job; }
  #offer(thing, what, name, verb) { this.w.add({ id: `sber-${thing.id}`, kind: what, x: thing.x, y: thing.y, text: `${verb}: ${name.toLowerCase()}`, anim: 'sit', thing }); }

  // --- začátek a konec ---
  use(prop) {
    const { f, w } = this, { thing } = prop, p = f.hero, side = p.x < thing?.x ? -1 : 1;
    if (prop.kind === 'krumpac') { f.memo.krumpac = true; w.remove(prop.id); f.sound('world.pickup'); w.say('hrdina', WORDS.krumpac, 3.4); return w.game.save(); }
    if (prop.kind === 'strom') {
      if (!f.memo.sekera) { w.mark({ id: 'parez', x: 540, label: data.jmena.parez, icon: 'tabor', place: 'les', known: true }); return w.say('hrdina', WORDS.bez_sekery); }
      thing.fell ??= new Fell(data.stromy[thing.kind], side); if (thing.fell.done) return; thing.fell.side = side; thing.fell.power = f.memo.sekera > 1 ? 1.3 : 1;
      f.job = { kind: 'strom', thing, reach: stand(thing), t: 0 };
    } else {
      if (!f.memo.krumpac) return w.say('hrdina', WORDS.bez_krumpace);
      thing.dig ??= new Dig(data.zily[thing.kind], w.random); if (thing.dig.warning) return; f.job = { kind: 'zila', thing, reach: 40, side, t: 0 }; this.mouse = w.aim?.y;
    }
  }
  stop() { if (this.job?.kind === 'strom' || this.job?.kind === 'zila') { this.f.job = null; this.swing = null; } }
  get spot() { const { kind, thing, reach, side } = this.job; return thing.x + (kind === 'strom' ? thing.fell.side : side) * reach; }
  get ready() { return Math.abs(this.f.hero.x - this.spot) < 3; }

  // --- klávesy: true = patří práci ---
  input(action, down) {
    const { job } = this; if (!job) return false; if (action === 'pause') return false; if (!down || job.t < .12) return true;
    const tree = job.kind === 'strom', { fell, dig } = job.thing, side = tree ? fell.side : job.side;
    if (tree && fell.stuck && (action === 'left' || action === 'right')) { const free = fell.tug(action === 'left' ? -1 : 1); this.tug = { dir: action === 'left' ? -1 : 1, t: .16 }; job.thing.shake = 1; this.f.sound(free ? 'sber.sekera' : 'step.wood', job.thing.x); return true; }
    if (action === 'left' || action === 'right') { const away = (action === 'left' ? -1 : 1) === side; if (away) this.stop(); else if (tree && fell.around()) { this.swing = null; this.f.sound('step.dirt'); } return !away; }
    if (['guard', 'dodge', 'interact'].includes(action)) { this.stop(); return action === 'interact'; }
    if (!tree && (action === 'jump' || action === 'down')) { if (dig.look(action === 'jump' ? 1 : -1)) this.f.sound('ui.move'); return true; }
    if ((action === 'light' || action === 'heavy') && !this.swing && this.ready) this.#strike(action === 'heavy');
    return true;
  }
  #strike(heavy) {
    const { job, f } = this, { thing } = job, tree = job.kind === 'strom', how = tree ? heavy ? 'zdola' : 'shora' : thing.dig.aim, result = tree ? thing.fell.strike(how) : thing.dig.strike(heavy);
    if (!result) return; this.swing = { how, t: 0, result, tool: tree ? 'sekera' : 'krumpac', done: false, heavy }; f.loud = .8; if (result.warn) this.roof = { x: f.hero.x, y: this.#ceiling(f.hero.x, f.hero.y) };
  }

  // --- krok ---
  update(dt) {
    const { f, w } = this, { job } = this, p = f.hero;
    if (job && (job.kind === 'strom' || job.kind === 'zila')) {
      job.t += dt; if (p.state !== 'free' || w.game.nearestFoe()) this.stop();
      else { const d = this.spot - p.x; p.x += Math.sign(d) * Math.min(Math.abs(d), STEP_IN * dt); p.vx = 0; p.facing = this.ready ? Math.sign(job.thing.x - p.x) || 1 : Math.sign(d) || p.facing; this.walked = (this.walked ?? 0) + Math.min(Math.abs(d), STEP_IN * dt); }
      if (this.job?.kind === 'zila' && w.aim && Math.abs(w.aim.y - (this.mouse ?? w.aim.y)) > 3) { this.mouse = w.aim.y; const h = job.thing.y - w.aim.y; job.thing.dig.aim = h < 20 ? 0 : h < 34 ? 1 : 2; }
      this.mouse ??= w.aim?.y;
    }
    if (this.swing) { const s = this.swing, was = s.t; s.t += dt; if (was < HIT && s.t >= HIT) this.#land(s); if (s.t >= SWING) this.swing = null; }
    if (this.tug && (this.tug.t -= dt) <= 0) this.tug = null; if (this.zap && (this.zap.t -= dt) <= 0) this.zap = null;
    for (const t of this.trees) { t.shake *= Math.max(0, 1 - dt * 9); if (t.fell && !t.stump) this.#tree(t, dt); }
    for (const v of this.veins) { v.shake *= Math.max(0, 1 - dt * 9); if (v.dig && !v.empty && (this.job?.thing === v || v.dig.warning)) { if (v.dig.warning && Math.random() < dt * 60) f.bit(this.roof.x + f.rnd(-46, 46), this.roof.y, 0, f.rnd(20, 60), [C.B1, C.B3, C.V4][Math.random() * 3 | 0], 1.6, 260); if (v.dig.update(dt) === 'zaval') this.#cave(); } }
  }
  /** Náraz: teprve teď lítají třísky. */
  #land(s) {
    const { job, f } = this; s.done = true; if (!job) return; const { thing } = job, r = s.result;
    if (job.kind === 'strom') {
      const x = thing.x + thing.fell.side * 5, y = thing.y - CUT, good = r.result === 'cisty';
      if (r.result === 'uvizla') { f.sound('sber.uvizla', x); thing.shake = 1.4; f.w.say('hrdina', WORDS.uvizla, 1.2); }
      else { f.sound(good ? 'sber.sekera.cisty' : 'sber.sekera', x); thing.shake = good ? 2 : 1; f.burst(x, y, good ? 15 : r.result === 'dobry' ? 8 : 3, WOOD[thing.kind], good ? 130 : 80, thing.fell.side); if (good) { f.game.freeze(.05); f.game.camera.shake(.2, -thing.fell.side); } }
      for (let i = 0; i < (good ? 5 : 2); i++) f.bit(thing.x + f.rnd(-22, 22), thing.y - f.rnd(70, 110), f.rnd(-10, 10), 10, leafOf(thing.kind)[2 + i % 2], 2.4, 26, false);
      if (thing.fell.done) { f.sound('sber.praskani', x); f.w.say('hrdina', WORDS.pada, 1.4); this.stop(); this.#withdraw(thing); }
      else if (thing.fell.turn && !thing.told) { thing.told = true; if ((f.w.keep.otoc = (f.w.keep.otoc ?? 0) + 1) < 4) f.w.say('hrdina', WORDS.otoc, 2.4); }
      return;
    }
    const x = thing.x + job.side * 14, y = thing.y - LEVELS[s.how], spec = data.zily[thing.kind], clean = r.result === 'cisty';
    f.sound(clean ? 'sber.krumpac' : 'sber.krumpac.tupy', x); thing.shake = clean ? 1.2 : .6; f.burst(x, y, clean ? 11 : 4, clean ? [ORES[thing.kind][2], ORES[thing.kind][1], C.F4] : [C.B1, C.V3], clean ? 120 : 60, job.side); if (clean) { f.game.freeze(.04); f.game.camera.shake(s.heavy ? .3 : .14, -job.side); }
    if (r.piece) { f.sound('sber.kousek', x); f.drop(spec.ruda, r.piece.jakost, x, y, job.side * f.rnd(20, 60), -140); f.w.story.reward(spec.xp); }
    this.#nature(spec.povaha, clean, s.heavy, x, y);
    if (r.warn) { f.sound('sber.sypani', x); f.w.say('hrdina', WORDS.strop, 1.1); this.stop(); }
    if (thing.dig.done) this.#empty(thing);
  }
  /** Některé rudy se brání: horká pálí, bouřková kopne, magnetovec drží krumpáč, křehkou rozdrtí silná rána. */
  #nature(kind, clean, heavy, x, y) {
    const { f, w } = this, tell = word => { const { keep } = w, told = keep.povahy ??= {}; if ((told[word] = (told[word] ?? 0) + 1) < 4) w.say('hrdina', WORDS[word], 2.2); };
    if (kind === 'zar' && !clean) { f.burst(x, y, 16, [C.F2, C.F3, C.F4], 150, this.job.side); f.sound('sber.zar', x); f.hero.hp = Math.max(1, f.hero.hp - 4); f.hero.flash = .6; tell('popalil'); }
    if (kind === 'blesk' && !clean) { const { side } = this.job; f.burst(x, y, 14, [C.A4, C.B5, C.F4], 190, side, 60); f.sound('sber.blesk', x); this.zap = { x, y, t: .22 }; this.stop(); f.hurt(8, side, 'zila'); tell('proud'); }
    if (kind === 'krehka' && heavy) { f.burst(x, y, 12, [C.B5, C.A4, C.B3], 160); f.sound('sber.krehka', x); tell('krehka'); }
    if (kind === 'tah') tell('tah');
  }
  #withdraw(thing) { this.w.remove(`sber-${thing.id}`); }
  #empty(v) {
    const { f, w } = this; v.empty = true; f.memo.zily[v.key] = w.day; f.memo.zil = (f.memo.zil ?? 0) + 1; this.#withdraw(v);
    if (data.zily[v.kind].rank === 3 && w.random() < .3) f.later(.4, () => { f.drop('krystal_many', 2, v.x, v.y - 24); w.say('hrdina', WORDS.krystal, 2.6); });
    f.burst(v.x, v.y - 26, 22, [C.B1, C.V3, ORES[v.kind][1]], 130); w.run.today.minutes += 12; if (v.kind === 'srdce' || v.kind === 'zebro') w.say('hrdina', WORDS.poklad, 3.2); f.later(.3, () => { if (this.job?.thing === v) this.stop(); }); f.dirty = .3;
  }
  #ceiling(x, y) { let top = y - 40; while (top > y - 170 && !this.f.solid(x, top)) top -= 8; return Math.max(top + 4, y - 170); }
  #cave() { const { f, roof } = this; f.sound('sber.zaval', roof.x); f.game.camera.shake(.6); f.loud = 1.5; for (let i = 0; i < 9; i++) f.fallRock(roof.x + (i - 4) * 10 + f.rnd(-4, 4), roof.y, Math.abs(i - 4) * .04 + f.rnd(0, .12)); }

  // --- strom: kýve se, praská, padá, leží ---
  #tree(t, dt) {
    const { f, w } = this, { fell } = t, wind = windAt(f.t, t.x); if (!fell.done && this.job?.thing !== t) return;
    if (t.fall < 1) { fell.update(dt, wind); if (!fell.done) return; const k = (fell.falling - CREAK) / FALL; t.creak = Math.min(1, fell.falling / CREAK); if (k > 0) t.fall = Math.min(1, k * k); if (t.fall >= 1) this.#crash(t); return; }
    if ((t.lie = (t.lie ?? 0) + dt) < LIE) return;
    const spec = data.stromy[t.kind], { dir } = fell; t.stump = true; f.memo.stromy[t.key] = w.day; f.memo.pokaceno = (f.memo.pokaceno ?? 0) + 1;
    for (let i = 0; i < spec.kusu; i++) { const x = t.x + dir * (26 + i * 22); f.drop(spec.drevo, fell.jakost, x, w.place.height ? t.y - 8 : w.ground(x) - 8, dir * f.rnd(-14, 14), -90 - i * 12); f.burst(x, w.ground(x) - 6, 6, WOOD[t.kind], 80); }
    if (['dub', 'tis', 'borovice'].includes(t.kind) && w.random() < .3) { f.drop('jantar', 2, t.x, t.y - 6); w.say('hrdina', WORDS.jantar, 2.4); }
    w.story.reward(Math.round(spec.xp * (.6 + fell.quality * .6))); w.run.today.minutes += spec.minut; f.dirty = .3;
  }
  #crash(t) {
    const { f, w } = this, { dir } = t.fell, long = data.stromy[t.kind].vyska, p = f.hero, inside = (x, y) => (x - t.x) * dir > 6 && (x - t.x) * dir < long && y > t.y - 60;
    f.sound('sber.dopad', t.x + dir * 50); f.game.camera.shake(.85, dir); f.loud = 2;
    for (let i = 0; i < 46; i++) { const x = t.x + dir * f.rnd(20, long), y = w.ground(x); f.bit(x, y - f.rnd(2, 20), f.rnd(-60, 60), -f.rnd(30, 130), i % 3 ? leafOf(t.kind)[1 + i % 3] : C.P4, f.rnd(.6, 1.6), i % 3 ? 90 : 220); }
    if (inside(p.x, p.y)) f.hurt(24, dir, 'strom');
    for (const b of f.hunt.beasts) if (b.alive && inside(b.x, b.y)) f.hunt.strikeBeast(b, { where: .7, power: 1, from: t.x });
    for (const e of w.game.enemies) if (!e.dead && inside(e.x, e.y)) { e.hurtBy(70, 'strom'); if (!e.dead) e.staggerNow('poise'); }
  }

  // --- kresba ---
  pose(view) {
    const { job } = this; if (!job || job.kind !== 'strom' && job.kind !== 'zila') return undefined; if (!this.ready && !this.swing) return POSES.walk((this.walked ?? 0) / 30);
    if (job.thing.fell?.stuck) return tugPose(this.tug?.dir ?? 0, this.f.t); const s = this.swing; return toolPose(job.kind === 'strom' ? 'sekera' : 'krumpac', s?.how ?? 1, s ? s.t / SWING : null, this.f.t).q;
  }
  held(easel, view, heroArt) {
    const { job } = this; if (!job || job.kind !== 'strom' && job.kind !== 'zila') return; const { wrist } = heroArt.draw(view), x = view.x + wrist[0] * view.facing, y = view.y + wrist[1], tree = job.kind === 'strom', s = this.swing;
    const a = tree && job.thing.fell.stuck ? 1.5 + (this.tug?.dir ?? 0) * .12 : toolPose(tree ? 'sekera' : 'krumpac', s?.how ?? 1, s ? s.t / SWING : null).a; (tree ? drawAxe : drawPick)(easel, x, y, a, view.facing);
  }
  paint(put, front) {
    const { f, w } = this; if (front) return;
    for (const t of this.trees) {
      if (!w.visible(t.x, 170)) continue; const { fell } = t, busy = fell && this.job?.thing === t, wind = windAt(f.t, t.x), wob = t.shake > .1 ? Math.sin(f.t * 60) * t.shake : 0;
      if (t.stump) { drawTree(put, t.kind, t.seed, t.x, t.y, { stump: true }); continue; }
      if (fell?.done) { const { dir } = fell, slope = w.place.height ? 0 : Math.atan((w.ground(t.x + dir * 80) - t.y) / 80) / (Math.PI / 2), lean = (t.creak ?? 0) ** 2 * .05; drawTree(put, t.kind, t.seed, t.x, t.y, { fall: Math.max(.004, lean + t.fall * (1 + slope - lean)), dir, floor: w.ground }); continue; }
      const cuts = fell ? [fell.cuts[-1] / fell.hard, fell.cuts[1] / fell.hard] : [0, 0]; drawTree(put, t.kind, t.seed, t.x, t.y, { sway: busy ? fell.sway * 2.3 : wind * .8 + Math.sin(f.t * 1.1 + t.seed) * .35, cuts, shake: Math.round(wob) });
      if (busy && this.ready && !fell.stuck && fell.open > .55) star(put, t.x + fell.side * 7, t.y - CUT, 2 + Math.round(fell.open * 2), C.W5);      // zásek je dokořán
    }
    for (const v of this.veins) {
      if (!w.visible(v.x, 60)) continue; const busy = this.job?.thing === v && v.dig;
      drawVein(put, v.kind, v.seed, v.x, v.y, { empty: v.empty, spot: busy ? v.dig.spot : null, glow: busy ? v.dig.glow : 0, cracks: v.dig?.cracks, shake: v.shake > .3 ? Math.round(Math.sin(f.t * 60)) : 0, t: f.t, host: w.place.dul, floor: w.place.terrain ? w.ground : undefined });
      if (busy && !v.empty) { const y = v.y - LEVELS[v.dig.aim], x = v.x + this.job.side * 32; for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { put(x - this.job.side * i, y + k * (4 - i) , C.B5, 3); put(x - this.job.side * i, y + k * (5 - i), C.P1, 3); } }
    }
  }
  /** Výboj z bouřkové žíly do krumpáče. */
  paintFront(put) { const z = this.zap; if (!z) return; const p = this.f.hero; let x = z.x, y = z.y; for (let i = 0; i < 26; i++) { const k = i / 26; x = z.x + (p.x - z.x) * k + Math.sin(i * 2.7 + z.t * 90) * 4; y = z.y + (p.y - 18 - z.y) * k + Math.cos(i * 1.9 + z.t * 70) * 5; put(x, y, C.B5, 3); put(x + 1, y, C.F4, 3); } }
  figure(easel, view) {
    if (view.kind === 'strom' || view.kind === 'zila') return true; if (view.kind !== 'krumpac') return false;
    drawPick(easel, view.x, view.y - 8, .35, 1); return true;
  }
  lights() {
    const v = this.job?.kind === 'zila' && this.job.thing, out = v ? [{ x: v.x, y: v.y - LEVELS[v.dig.spot], r: 26 + v.dig.glow * 20, plain: true }] : [];
    if (this.w.place.dark) for (const q of this.veins) { const r = GLOW[q.kind]; if (r && !q.empty && this.w.visible(q.x, r)) out.push({ x: q.x, y: q.y - 24, r: r + Math.sin(this.f.t * 2 + q.seed) * 3, plain: !['zar'].includes(data.zily[q.kind].povaha) }); } return out;      // vzácné žíly svítí samy
  }
  get hints() {
    const { job } = this; if (job?.kind === 'strom') return job.thing.fell.stuck ? [['A D', 'vypáčit sekeru']] : [['Levé', 'shora'], ['Kolečko, R', 'zdola'], [job.thing.fell.side < 0 ? 'D' : 'A', 'obejít kmen'], [job.thing.fell.side < 0 ? 'A' : 'D', 'odejít']];
    return job?.kind === 'zila' ? [['W S', 'kam'], ['Levé', 'kopnout'], ['Kolečko, R', 'vší silou'], [job.side < 0 ? 'A' : 'D', 'odejít']] : null;
  }
}
