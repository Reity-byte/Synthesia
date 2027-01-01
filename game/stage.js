// Jeviště: ze stavu jádra a příběhu složí jeden snímek světa. Nic nerozhoduje, jen kreslí.
import { C } from '../art/palette.js';
import { bodyOf, current } from '../art/look.js';
import { moodAt, skyAt } from '../art/scenes/sky.js';
import { HeroArt, drawSecondCut, paintFoe } from '../art/cast.js';
import { FOLK_KINDS, paintFolk } from '../art/scenes/townsfolk.js';
import { crystalWave, paintSpell } from '../art/spells.js';
import { Effects } from '../art/effects.js';
import { drawClub } from '../art/challengers.js';
import { drawCrescent, drawStone } from '../art/weapons.js';
import { createAlley } from './scenes/alley.js';
import { rainAt } from './town-life.js';
import { createTown } from './scenes/town.js';
import { SYSTEMS } from './wilds/systems.js';
import { Thread } from './wilds/thread.js';
import { gymMarks } from './work/training.js';
import { createWild } from './scenes/wild.js';
import { createCity } from './scenes/city.js';
import { createKolbiste } from './scenes/kolbiste.js';
import { FINALE_SCENES } from './scenes/finales.js';
import { SITES } from './wilds/places.js';
import { createYard, drawBeet, drawWave, YARD } from './scenes/yard.js';

const TICK = 1 / 60;
const HEIGHT = { hrdina: 36, dura: 36, jira: 44, vrana: 38, klin: 46, sojka: 40, soudek: 44, mnisek: 46, udice: 38, lasicka: 40, zvon: 60, cvrcek: 32, dummy: 48, vorar: 44, jiskra: 40, rytir: 50 };
const KVICALA = [130, 185];                              // hlava ve výklenku, souřadnice kresby
const ELSEWHERE = { cvrcek: [YARD.cvrcek.x, 192] };      // kdo mluví, i když ve scéně zrovna nestojí
const TALKING = { dura: 'point', cvrcek: 'whisper' };

export class Stage {
  constructor({ game, easel, screen }) {
    this.wilds = null; this.thread = new Thread();
    Object.assign(this, { game, easel, screen, t: 0, late: 0, clock: 420, rush: 0, crowd: 'klid', calm: false, sitting: false, speaker: null, tutorial: null });
    this.hero = new HeroArt();
    this.effects = new Effects(game.bus, easel);
    this.scenes = { yard: createYard(easel), alley: createAlley(easel) };
    this.activity = null;                              // práce nebo hra uvnitř domu: kreslí místo ulice
    const { bus } = game;
    bus.on('swing', e => { if (e.who === 'hero' && this.inAlley) this.scene.punch(e.x, e.y - easel.drop, game.player.facing); });
    bus.on('swing', e => { if (e.who === 'hero' && (this.inTown || this.inWild)) this.scene.punch(e.x, e.y, game.player.facing); });
    bus.on('bounce', e => { if (this.inTown || this.inWild) this.scene.bounce(e.ledge, e.strength); });
    bus.on('bounce', e => { if (this.inAlley && e.ledge.startsWith('plachta')) this.scene.bounce({ id: e.ledge }, e.strength); });
    // diváci vidí každou ránu, reakce se od ní šíří do stran
    bus.on('hit', e => this.scenes.yard.react(e.x, Math.min(1, .35 + e.strength * .6 + (e.critical ? .3 : 0))));
    bus.on('parry', e => this.scenes.yard.react(e.x, 1));
    bus.on('enemy.phase', () => this.scenes.yard.ring());
    bus.on('bell.land', e => { this.effects.spray(e.x, YARD.ground - 4, 26, C.W5, 3.4); game.camera.shake(.8); });
    bus.on('planks.broken', e => this.effects.spray(e.x + 14, e.y - easel.drop, 26, C.W4, 3.2));
    for (const name of ['level.loaded', 'run.started', 'return.begin']) bus.on(name, () => this.enter());
    for (const name of ['run.started', 'return.begin']) bus.on(name, () => this.scenes.yard.clean());
    this.enter();
  }
  get inAlley() { return this.game.level.id === 'ulicka'; }
  get inTown() { return this.game.level.id === 'mestecko'; }
  get inWild() { return this.game.level.wild; }
  get scene() { if (this.inWild) { const id = this.game.level.place; if (!this.scenes[id]) { for (const old of Object.keys(this.scenes)) if (/-\d+$/.test(old)) delete this.scenes[old]; this.scenes[id] = this.#site(id); } return this.scenes[id]; } return this.inAlley ? this.scenes.alley : this.inTown ? this.scenes.town ??= createTown(this.easel) : this.scenes.yard; }
  /** Krajina, čtvrť města, nebo Kolbiště: všechny scény mají stejný tvar. */
  #site(id) { return FINALE_SCENES[id] ? FINALE_SCENES[id](this.easel) : id === 'kolbiste' ? createKolbiste(this.easel) : SITES[id].city ? createCity(this.easel, id) : createWild(this.easel, id); }
  get minutes() { return this.game.run?.today.minutes ?? 420; }
  /** Světlo jde za hodinami. Když příběh poskočí o hodiny, dožene je během pár vteřin, aby se nesetmělo naráz. */
  #clock(dt) {
    const gap = this.minutes - this.clock;
    if (Math.abs(gap) > 2 && !this.rush) this.rush = Math.max(20, Math.abs(gap) / 6);
    this.clock = Math.abs(gap) < .02 ? this.minutes : this.clock + (this.rush ? Math.sign(gap) * Math.min(Math.abs(gap), this.rush * dt) : gap * Math.min(1, dt * 3));
    if (Math.abs(this.minutes - this.clock) < 1) this.rush = 0;
  }
  get sky() {
    const s = skyAt(this.clock), name = m => this.inTown || this.inWild ? m : m === 'usvit' ? 'dopoledne' : m, from = name(s.from), to = name(s.to);
    return { from, to, k: from === to ? 1 : s.k };
  }
  get mood() { const m = moodAt(this.clock); if (this.inTown || this.inWild) return m; return this.inAlley ? m === 'noc' ? m : 'usvit' : m === 'usvit' ? 'dopoledne' : m; }

  /** Po změně místa: nic se nedolétává z minulé scény. */
  enter() {
    this.easel.drop = this.inAlley ? 8 : 0; this.easel.ground = this.inAlley ? 216 : 224;
    this.easel.rise = 0; this.easel.floorAt = this.inWild ? x => this.game.level.ground(x) : null; this.thread.reset();
    this.effects.clear(); this.effects.wet = this.inAlley;
    if (this.inTown) this.scene.S.voices = {};
    const { player } = this.game; this.hero.reset(player.x, player.y - this.easel.drop);
    this.clock = this.minutes; this.rush = 0;
    this.inAlley ? this.scene.setMood(this.mood) : this.scene.setSky(this.sky, true);
  }

  heroView(alpha = 1) {
    const v = this.game.player.view(alpha);
    v.y -= this.easel.drop;
    const posed = this.#each((s, w) => s.pose?.(w, v)); if (posed) { v.pose = posed; v.weapon = null; }        // obě ruce má na nástroji
    if (this.sitting) Object.assign(v, { anim: 'sit', t: this.t, phase: null });
    return v;
  }
  npcView(p) {
    if (p.system) p = { ...p };
    let anim = p.anim ?? 'idle', progress = 0;
    if (this.speaker === p.kind && anim !== 'sit' && anim !== 'walk') anim = TALKING[p.kind] ?? anim;
    if (p.kind === 'dura' && this.throwing > 0) { anim = 'throw'; progress = 1 - this.throwing / .4; }
    return { id: undefined, prop: p, kind: p.kind, x: p.px, y: p.py - this.easel.drop, facing: p.facing || 1, anim, progress, phase: null, t: this.t, stride: p.stride ?? 0,
      vx: 0, vy: 0, onGround: true, form: p.form, flash: 0, squash: 1, charge: 0, telegraph: null };
  }

  /** Běží i při zpomalení a zásahové pauze, aby déšť a prádlo nezamrzaly. */
  update(dt) {
    this.late = Math.min(this.late + dt, .1);
    while (this.late >= TICK) { this.late -= TICK; this.#tick(); }
  }
  #tick() {
    this.t += TICK;
    const { game, scene } = this, v = this.heroView();
    if (this.tutorial?.throwing > 0) { this.throwing = this.tutorial.throwing; this.tutorial.throwing = 0; }
    if (this.throwing > 0) this.throwing -= TICK;
    this.#clock(TICK); this.inAlley ? scene.setMood(this.mood) : scene.setSky(this.sky);
    if (this.inTown) { const { day, minutes } = game.run.today, at = this.voices ?? {}; Object.assign(scene.S, { danger: Boolean(this.danger), rain: rainAt(day, minutes), voices: Object.assign(scene.S.voices, { at }), noise: this.noise ?? (() => {}), forging: game.props.some(p => p.id === 'mechova' && p.anim === 'work') && this.speaker !== 'mechova' }); }
    if (this.inWild) Object.assign(scene.S, { rain: rainAt(game.run?.today.day ?? 1, this.minutes), noise: this.noise ?? (() => {}) });
    if (this.inTown || this.inWild) scene.step({ x: v.x, y: v.y, vx: v.vx / 60, vy: v.vy, face: v.facing, ground: v.onGround, free: !game.locked, calm: this.calm });
    else if (this.inAlley) scene.step({ x: v.x, y: v.y, vx: v.vx / 60, face: v.facing, ground: v.onGround, free: !game.locked });
    else {
      scene.S.crowd = this.crowd; scene.S.calm = this.calm; scene.S.bench = Boolean(this.tutorial); if (!this.activity) scene.S.gym = game.run?.today.flags.stage === 'mesto' ? { marks: gymMarks(game.run) } : null;
      const bell = game.bodies.find(b => b.kind === 'bell');
      if (bell) scene.hang(bell.state === 'hanging' ? null : bell.y - YARD.bell.y - YARD.bell.h);
      const zvon = this.#dragging(); if (zvon) scene.drag(zvon.x - zvon.facing * 40);
      scene.S.glow = this.#glow();
      scene.step({ x: v.x });
    }
    if (this.inWild) this.wilds?.tick();
    this.thread.tick(this.wilds?.lead() ?? null, v, { level: game.level, fighting: Boolean(game.nearestFoe()), calm: this.calm, locked: game.locked });
    if (game.hitstop <= 0) this.hero.tick(v, { wind: this.inAlley ? .012 : .02 });
    this.effects.tick();
  }
  /** Pochodeň kejklířky a oheň z jejích úst svítí na okolí. */
  #glow() {
    const { game } = this, e = game.enemies.find(q => q.kind === 'jiskra' && !q.dead), p = e ?? game.props.find(q => q.kind === 'jiskra');
    if (!p) return null;
    return e?.attack?.name === 'ohen' && e.attack.phase === 'active' ? { x: e.x + e.facing * 36, y: YARD.ground - 22, r: 74 } : { x: (e ? e.x : p.px) - (p.facing || 1) * 10, y: (e ? e.y : p.py) - 34, r: 30 };
  }
  /** Zvon právě jde a vleče srdce. */
  #dragging() {
    const { game } = this, p = game.props.find(q => q.kind === 'zvon' && q.anim === 'walk');
    if (p) return { x: p.px, facing: p.facing };
    const e = game.enemies.find(q => q.kind === 'zvon' && !q.dead && q.onGround && q.anim === 'walk');
    return e ? { x: e.x, facing: e.facing } : null;
  }
  get drag() { return this.inAlley || this.inTown || this.inWild ? null : this.#dragging(); }

  draw(alpha, veil = 0) {
    if (this.activity?.paint) { this.easel.cam = 0; this.top = 0; this.activity.paint(this.easel); return this.screen.world(this.easel.fin, 0, 0, 0, veil); }
    const { game, easel, scene } = this, cam = game.camera.view(alpha), right = Math.max(0, game.level.width - 480);
    const x = Math.max(0, Math.min(right, cam.x)), y = Math.max(0, Math.min(Math.max(0, game.level.height - 271), cam.y)), ix = Math.floor(x), iy = Math.floor(y);
    const tall = game.level.height > 288;
    easel.cam = ix; easel.rise = tall ? iy : 0; this.top = iy - easel.drop;
    scene.render(ix, () => this.#people(alpha), { zone: game.closedZone, rise: easel.rise, lights: this.inWild ? this.#lights() : [], back: () => this.#systems('back'), front: () => this.#systems('front') });
    easel.rise = 0;
    this.screen.world(easel.fin, tall ? 0 : this.top, x - ix, y - iy, veil);
  }
  /** Zeptá se systémů venku; první odpověď platí. */
  #each(fn) { const w = this.wilds; if (w?.place) for (const s of w.active) { const r = fn(s, w.worlds.get(s)); if (r) return r; } return null; }
  #systems(layer) { const w = this.wilds; if (w?.place) for (const s of w.active) s.paint?.(this.easel, w.worlds.get(s), layer); }
  #lights() { const w = this.wilds; return w?.place ? w.active.flatMap(s => s.lights?.(w.worlds.get(s)) ?? []).map(l => ({ ...l, x: l.x - this.easel.cam, y: l.y - this.easel.rise })) : []; }
  /** Kreslí postavu ten systém, který ji zná. */
  #theirs(v) { return Boolean(this.#each((s, w) => s.figure?.(this.easel, v, w))); }
  #people(alpha) {
    const { game, easel, effects } = this, ground = easel.ground, hero = this.heroView(alpha);
    const foes = game.enemies.map(e => { const v = e.view(alpha); v.y -= easel.drop; v.planks = e.kind === 'dummy' ? this.tutorial?.planks ?? 0 : 0; return v; });
    const people = game.props.filter(p => p.type === 'npc').map(p => this.npcView(p));
    const dark = this.inAlley || this.inTown || this.inWild ? C.P2 : C.W1, floor = v => this.inWild ? Math.round(v.onGround ? v.y : Math.max(v.y, game.level.ground(v.x))) : this.inTown ? Math.min(ground, Math.round(v.y)) : ground;
    for (const v of [...people, ...foes, hero]) if (v.anim !== 'sit') easel.shadow(v.x, floor(v.onGround || this.inWild ? v : { y: ground }) + 1, Math.max(4, (v.kind === 'zvon' ? 17 : 10) - (v.onGround ? 0 : Math.max(0, (this.inWild ? game.level.ground(v.x) : ground) - v.y) / 9)), dark);
    for (const v of people) if (!this.#theirs(v)) FOLK_KINDS.has(v.kind) ? paintFolk(easel, { ...v, hero: hero.x, talking: this.speaker === v.kind }) : paintFoe(easel, v);
    for (const v of foes) {
      if (!this.#theirs(v)) paintFoe(easel, v);
      if (v.planks) this.#planks(v);
    }
    this.thread.paint(easel, this.hero.thread[0]);
    this.hero.paint(easel, hero);
    this.#each((s, w) => { s.held?.(easel, hero, w, this.hero); });
    for (const b of game.bodies) {
      const v = b.view(alpha);
      if (v.kind === 'repa') drawBeet(easel, v, v.t); else if (v.kind === 'kuzelka') drawClub((x, y, c) => easel.put(x, y, c, 3), easel.wx(v.x), v.y - easel.drop - 5, v.t * 13 * v.facing); else if (v.kind === 'vlna') b.name === 'krystaly' || b.name === 'ledotres' ? crystalWave(easel, v, v.t) : drawWave(easel, v, v.t);
      else if (v.kind === 'srp') drawCrescent((x, y, c) => easel.put(easel.wx(v.x) + x * v.facing, v.y - easel.drop + y, c, 3), v);
      else if (v.kind === 'druhySek') drawSecondCut(easel, v);
      else if (v.kind === 'kamen') drawStone((x, y, c) => easel.put(easel.wx(v.x) + x * v.facing, v.y - easel.drop + y, c, 4), v);
      else paintSpell(easel, v, this.t);
    }
    effects.paint(easel);
  }
  /** Prkna přes Starostu: rozrazí je jen nabitý úder. */
  #planks(v) {
    const e = this.easel, x = e.wx(v.x), y = v.y;
    for (const [dy, tilt] of [[-32, 1], [-20, -1]]) for (let i = -13; i <= 13; i++) for (let j = 0; j < 6; j++) e.put(x + i, y + dy + j + Math.round(i / 9) * tilt, j === 0 || j === 5 || Math.abs(i) === 13 ? C.P1 : j === 1 ? C.W5 : Math.abs(i) === 10 && j === 3 ? C.B3 : (i + j * 3) % 9 ? C.W4 : C.W3, 4);
  }

  /** Kde stojí mluvčí, na kterého by od hrdiny nebylo vidět; jinak null a záběr se nehne. */
  faraway(kind) {
    const { game } = this, who = game.props.find(p => p.type === 'npc' && p.kind === kind) ?? game.enemies.find(e => e.kind === kind); if (!who) return this.away = null;
    const x = who.px !== undefined && who.type === 'npc' ? who.px : who.x, gap = Math.abs(x - game.player.x);
    return this.away = gap > (this.away === null ? 150 : 110) && gap < 520 ? x : null;
  }
  away = null;
  /** Bod na obrazovce nad hlavou postavy. */
  above(px, y) { return [Math.max(14, Math.min(466, Math.round(px - this.easel.cam))), Math.max(46, Math.round(y - (this.top ?? 0)))]; }
  #height(kind) { return HEIGHT[kind] ?? SYSTEMS.find(s => s.vyska?.[kind])?.vyska[kind] ?? 36; }
  anchors(into) {
    const { game } = this, hero = this.heroView();
    into.hrdina = this.above(hero.x, hero.y - (this.sitting ? 26 : HEIGHT.hrdina + Math.max(0, Math.round(bodyOf(current()).leg + bodyOf(current()).torso))));
    if (this.inAlley) { into.kvicala = this.above(...KVICALA); into.okno = this.above(game.player.x + 40, 96); }
    for (const [id, at] of Object.entries(ELSEWHERE)) into[id] = this.above(...at);
    for (const p of [...game.props.filter(q => q.type === 'npc'), ...game.enemies]) into[p.kind] = this.above(p.px ?? p.x, (p.py ?? p.y) - this.easel.drop - (p.anim === 'sit' ? 32 : this.#height(p.kind)));
    into.dav = [240, 78];
    if (this.inTown) for (const [id, x, y] of this.scene.voices()) into[id] = this.above(x, y);
    if (this.inWild) this.#each((s, w) => { for (const [id, [x, y]] of Object.entries(s.voices?.(w) ?? {})) into[id] = this.above(x, y); });
    return into;
  }
}
