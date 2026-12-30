// Krčma: přes den prázdná, večer plná. Drby jedou podle toho, co hrdina udělal, a co tu řekne, si město pamatuje.
import data from '../design/krcma.json' with { type: 'json' };
import { C } from '../art/palette.js';
import { HeroArt } from '../art/cast.js';
import { drawFoe } from '../art/foes.js';
import { TAVERN, buildTavern, buildTavernFront } from '../art/scenes/tavern.js';
import { drawFolk, drawWalker } from '../art/scenes/townsfolk.js';
import { drawBrush } from '../ui/src/brush.js';
import { check } from '../ui/src/dialogue.js';
import { drawText, measure } from '../ui/src/font.js';
import { PAL, clamp } from '../ui/src/palette.js';
import { T } from '../ui/src/strings.cs.js';
import { fill } from './town-life.js';
import { VW } from './easel.js';
import { carrying, handOver } from './work/errand.js';
import { Place } from './work/place.js';
import { inForm } from '../art/look.js';

Object.assign(T.names, data.jmena);
const { F2, F3, F4, B4, P2, A1, A3 } = C, G = TAVERN.ground, REACH = 20, SPEED = 92;
/** Hlas = zvuk mluvčího při poznámkách přes celý lokál. */
const VOICE = { zejdlik: 'dura', brblal: 'cvrcek', stary: 'kvicala', host: 'dav', jira: 'jira', vrana: 'vrana' };
let room = null, front = null;

/** Kdo tu je. sit = sedí za stolem, cast = z čeho se kreslí: folk, foe, nebo walker (obyčejný host). */
function guests(run, evening) {
  const knows = id => run.knowledge.includes(id), list = [{ id: 'zejdlik', cast: 'folk', x: TAVERN.keeper, face: -1, talk: evening ? 'zejdlik' : 'prazdno', near: TAVERN.bar - 12, name: 'Žejdlík' }];
  const hood = { id: 'kapuce', cast: 'walker', kind: 'kapuce', seed: 1, x: 78, face: 1, talk: 'kapuce', name: '???' };
  if (carrying(run)) Object.assign(hood, { name: 'Muž v koutě', near: 86 });
  if (!evening) return [...list, ...carrying(run) ? [hood] : [], { id: 'brblal', cast: 'folk', x: 262, face: -1, sit: 1, anim: 'sleep', talk: 'spi', name: 'Brblal' }];
  list.push({ id: 'brblal', cast: 'folk', x: 266, face: -1, sit: 1, talk: 'brblal', name: 'Brblal' }, { id: 'host', cast: 'walker', kind: 'nosic', seed: 4, x: 210, face: 1, sit: 1 }, { id: 'host2', cast: 'walker', kind: 'kosik', seed: 2, x: 236, face: 1, sit: 1 },
    { id: 'stary', cast: 'walker', kind: 'hul', seed: 6, x: 108, face: 1, talk: 'stary', name: 'Stařík' }, hood);
  if (knows('vrana_vyresena')) list.push({ id: 'vrana', cast: 'foe', x: 184, face: 1, talk: 'vrana', name: 'Vrána' });
  if (knows('jira_porazen')) list.push({ id: 'jira', cast: 'foe', x: 326, face: -1, talk: 'jira', name: 'Jíra' });
  return list;
}

export class Tavern extends Place {
  static open(run) { return run.today.minutes >= data.otevreno; }
  constructor(ctx) {
    super(ctx); room ??= buildTavern(); front ??= buildTavernFront(); this.floor = G;
    this.evening = this.today.minutes >= data.vecer; this.people = guests(this.run, this.evening);
    this.hero = { x: TAVERN.door + 12, vx: 0, facing: 1, stride: 0 }; this.art = new HeroArt();
    this.lines = this.gossip(); this.quiet = 2.2; this.cheer = 0;
    ctx.music?.level?.(this.evening ? 1 : 0);
  }
  vars() { return { ...this.ctx.story.vars(), ...super.vars() }; }
  /** Hlášky, které teď platí, v pořadí ze scénáře: některé na sebe odpovídají. */
  gossip() { const vars = this.vars(); return data.hlasky.filter(h => check(h.kdyz, vars)); }
  person(id) { return this.people.find(g => g.id === id); }
  heads() {
    const at = { hrdina: [clamp(this.hero.x, 14, 466), G - 40], dav: [230, 120] };
    for (const g of this.people) at[g.id] = [g.x, G - (g.cast === 'foe' ? 46 : g.id === 'zejdlik' ? 52 : g.sit ? 44 : 38)];
    at.kout = at.kapuce; return at;
  }
  talk(id) {
    if (id === 'kapuce' && carrying(this.run)) return super.talk('kout.prichod');
    this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: fill(data.dialogy, this.run), start: `mesto.krcma.${id}`, vars: this.vars(), at: this.heads() });
  }
  go(id) {
    const { ceny } = data, { flags } = this;
    if (flags.pochuzka === 'nese' && flags.balicek !== 'nese') handOver(this, id);
    if (!carrying(this.run)) Object.assign(this.person('kapuce') ?? {}, { name: '???' });
    if (id === '@pivo') { this.pay(-ceny.pivo); this.spend(15); this.save(); return this.talk('pivo'); }
    if (id === '@kase') { this.pay(-ceny.kase); flags.stary = 'najed'; this.save(); return this.talk('stary.kase'); }
    if (id === '@runda') { this.pay(-ceny.runda); flags.runda = true; this.cheer = 3; this.sound('crowd.cheer'); this.spend(30); this.save(); return this.talk('runda'); }
    this.lines = this.gossip(); this.quiet = 1.5;
  }
  press(name, down) { if (down && name === 'interact') this.spot?.use(); }
  get spot() {
    const { x } = this.hero, list = this.people.filter(g => g.talk).map(g => ({ d: Math.abs((g.near ?? g.x) - x), x: g.x, y: this.heads()[g.id][1] - 10, text: g.name, use: () => this.talk(g.talk) }));
    list.push({ d: Math.abs(TAVERN.door - x), x: TAVERN.door, y: 122, text: 'Ven', use: () => this.leave() });
    return list.filter(s => s.d < REACH).sort((a, b) => a.d - b.d)[0] ?? null;
  }

  tick(dt) {
    const { hero } = this, dir = this.free ? (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0) : 0;
    hero.vx += (dir * SPEED - hero.vx) * Math.min(1, dt * 14); if (Math.abs(hero.vx) < 3) hero.vx = 0;
    hero.x = clamp(hero.x + hero.vx * dt, 34, TAVERN.bar - 10); if (dir) hero.facing = dir;
    const was = Math.floor(hero.stride / 11); hero.stride += Math.abs(hero.vx * dt); if (Math.floor(hero.stride / 11) !== was && hero.vx) this.sound('step.wood', { gain: .5 });
    this.art.tick(this.view(), {}); this.cheer = Math.max(0, this.cheer - dt);
    if (this.R() > .9) this.add(TAVERN.hearth + this.rnd(-16, 16), 200, this.rnd(-6, 6), this.rnd(-44, -18), F3, .7, -20);
    if (this.evening && this.free && !this.said && (this.quiet -= dt) <= 0) {
      const line = this.lines.shift(); if (!line) { this.lines = this.gossip(); this.quiet = 9; return; }
      this.murmur(line);
    }
  }
  murmur({ kdo, text }) {
    if (!this.person(kdo)) return;
    const full = fill({ 'mesto.x': { radky: [{ text }] } }, this.run)['mesto.x'].radky[0].text;
    this.said = { who: kdo, text: inForm(full), t: 0, left: 2.8 }; this.quiet = .5; this.sound(`talk.${VOICE[kdo]}`, { gain: .6 });
  }
  view() { const h = this.hero, move = Math.abs(h.vx) > 8; return { x: h.x, y: G, vx: h.vx, vy: 0, facing: h.facing, anim: move ? 'walk' : 'idle', stride: h.stride, t: this.t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; }

  paint(easel) {
    const { fb, depth } = easel, { t, hero } = this, dark = this.mood === 'noc' || this.mood === 'soumrak', h = TAVERN.hearth;
    easel.cam = 0; easel.drop = 0; easel.ground = G; fb.d.set(room.d); depth.fill(1);
    if (dark) for (let y = 94; y < 166; y++) for (const [a, b] of [[TAVERN.window - 17, TAVERN.window + 19], [37, 49]]) for (let x = a; x < b; x++) if (fb.d[y * VW + x] === A3) fb.d[y * VW + x] = A1;
    for (let i = 0; i < 40; i++) { const n = Math.sin(t * 7 + i * 1.7) + Math.sin(t * 11 + i * .8), k = (9 + n * 3) * Math.sin((i + .5) / 40 * Math.PI) + 1; for (let j = 0; j < k; j++) easel.put(h - 20 + i, 211 - j, j < k * .4 ? F4 : j < k * .72 ? F3 : F2, 3); }
    for (let i = 0; i < 5; i++) { const a = t * .35 + i * .2, k = a % 1; easel.put(h - 6 + i * 3 + Math.sin(a * 9) * 2, 169 - k * 16, B4, 3); }     // pára z kotle
    this.paintParts(easel, true);
    const draw = g => {
      const up = this.cheer && g.id !== 'zejdlik' ? Math.abs(Math.sin(t * 8 + g.x)) * 3 : 0, y = (g.sit ? G - 9 : G) - up;
      const talking = this.said?.who === g.id || this.ctx.stage?.speaker === g.id, near = !g.sit && g.id !== 'zejdlik' && Math.abs(hero.x - g.x) < 60, face = near ? Math.sign(hero.x - g.x) || g.face : g.face;
      const v = { t, seed: g.seed ?? 0, stride: 0, anim: g.anim ?? (g.sit ? 'sit' : 'idle'), talking, look: 1, phase: null };
      if (!g.sit) easel.shadow(g.x, G + 1, 9, P2);
      if (g.cast === 'walker') { const a = drawWalker({ ...v, kind: g.kind }); if (g.talk) a.buf.outline(C.P1); easel.figure(a, g.x, y, face); }
      else easel.figure(g.cast === 'foe' ? drawFoe(g.id, v) : drawFolk(g.id, v), g.x, y, face);
    };
    for (const g of this.people) draw(g);
    front.blit(fb, 0, 0, false, 3, depth);
    for (const [x, y] of TAVERN.lamps) { const s = Math.round(Math.sin(t * 1.1 + x) * 1.4); easel.seg(x, 33, x + s, y, C.B1, 3); easel.box(x - 4 + s, y, 9, 2, C.B2, 3); easel.box(x - 3 + s, y + 2, 7, 7, F3, 3); easel.box(x - 1 + s, y + 3, 3, 4, F4, 3); easel.box(x - 4 + s, y + 9, 9, 2, C.B1, 3); }
    easel.shadow(hero.x, G + 1, 10, P2); this.art.paint(easel, this.view()); this.paintParts(easel);
    const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 3 : 0, lights = [{ x: h, y: 196, r: 96 + flick }, ...TAVERN.lamps.map(([x, y]) => ({ x, y: y + 8, r: 104 })), { x: TAVERN.keeper, y: 150, r: 66 }, { x: hero.x, y: G - 16, r: 36, plain: true }];
    if (!dark) lights.push({ x: TAVERN.window, y: 114, r: 60, plain: true });
    const mood = 'soumrak'; easel.light({ from: mood, mood, lights, shade: [[0, 0, VW, 24]] });
  }
  overlay(ctx) {
    const s = this.free && this.spot; if (!s) return;
    const w = measure('E') + 8 + measure(s.text), x = clamp(s.x - w / 2, 12, 466 - w) | 0, y = s.y - 6 + Math.sin(this.t * 3) | 0; if (this.said) return;
    drawBrush(ctx, x - 10, y - 4, w + 30, 15, PAL.ink, { seed: 3 }); drawText(ctx, 'E', x, y, PAL.cloth.at(-1)); drawText(ctx, s.text, x + measure('E') + 8, y, PAL.text[3]);
  }
}
