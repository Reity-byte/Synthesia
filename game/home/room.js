// Pokoj hrdinova domu: chodí se po něm, na zdi visí klíče od všeho, co má, a vedle jsou dveře plné dírek. Kam který klíč patří, ví keys.js.
import data from '../../design/dum.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { HeroArt } from '../../art/cast.js';
import { ROOM, buildRoom, drawDoor, drawFire, drawKey, drawView } from '../../art/dum.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { Place } from '../work/place.js';
import { KEYS } from './keys.js';

const G = ROOM.ground, REACH = 20, SPEED = 96, H = data.hlasky, N = data.napisy, START = { ven: [ROOM.exit + 14, 1], dvere: [ROOM.door, -1], postel: [ROOM.bed - 34, -1] };
let room = null;

export class Home extends Place {
  constructor(ctx) {
    super(ctx); room ??= buildRoom(); this.floor = G; const [x, facing] = START[ctx.from];
    this.hero = { x, vx: 0, facing, stride: 0 }; this.art = new HeroArt(); this.going = null; this.open = ctx.from === 'dvere' ? 1 : 0; this.swing = KEYS.map(() => 0);
    this.keys = KEYS.map((k, i) => { const mine = k.owned(this.run); return { ...k, at: ROOM.hooks[i], mine, label: mine ? k.name(this.run) : data.hacky[k.id].prazdny, now: mine ? k.state(this.run) : null }; });
    if (ctx.first) this.later(.9, () => this.say('hrdina', H.poprve, 3)); else if (ctx.from === 'postel') this.later(.9, () => this.say('hrdina', H.rano[this.today.day % H.rano.length], 3));
  }
  get ready() { return this.free && !this.going; }
  vars() { return { ...this.ctx.story.vars?.(), ...super.vars() }; }
  heads() { const at = [clamp(this.hero.x, 14, 466), G - 42]; return { hrdina: at, mysl: at }; }

  // --- co kde je ---
  get spot() {
    const { x } = this.hero, list = [{ at: ROOM.exit, y: 118, text: N.ven, use: () => this.leave() }, { at: ROOM.bench, y: G - 58, text: N.ponk, use: () => this.say('hrdina', this.one(H.ponk), 3) },
      ...this.keys.map(k => ({ at: k.at, y: 76, text: k.label, more: k.now?.text, use: () => k.mine ? this.take(k) : this.say('hrdina', H.prazdny[k.id], 3.4) })),
      { at: ROOM.door, y: 98, text: N.dvere, use: () => { this.sound('ui.deny'); this.say('hrdina', H.dvere, 2.6); } }, { at: ROOM.bed, y: G - 54, text: N.postel, use: () => this.ask() }];
    return list.map(s => ({ ...s, d: Math.abs(s.at - x) })).filter(s => s.d < REACH).sort((a, b) => a.d - b.d)[0] ?? null;
  }
  ask() { this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: data.dialogy, start: 'dum.postel', vars: this.vars(), at: this.heads() }); }
  go(id) { if (id !== '@dum_spat') return; this.over = true; this.ctx.sleep(); }
  /** Sundá klíč z háčku a dojde s ním ke dveřím. Dál už rozhoduje klíč. */
  take(key) { this.said = null; this.held.clear(); this.going = { key, t: 0, step: 'jde' }; this.sound('world.chime'); }

  // --- ovládání ---
  press(name, down) { if (down && name === 'interact' && this.ready) this.spot?.use(); }
  back() { if (this.ready) this.leave(); return true; }

  tick(dt) {
    const { hero, going } = this, want = going ? going.step === 'jde' ? Math.sign(ROOM.door - 20 - hero.x) : going.step === 'vchazi' ? 1 : 0 : this.ready ? (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0) : 0;
    hero.vx += (want * SPEED - hero.vx) * Math.min(1, dt * 14); if (Math.abs(hero.vx) < 3) hero.vx = 0; hero.x = clamp(hero.x + hero.vx * dt, 24, 456); if (want) hero.facing = want;
    const was = Math.floor(hero.stride / 11); hero.stride += Math.abs(hero.vx * dt); if (Math.floor(hero.stride / 11) !== was && hero.vx) this.sound('step.wood', { gain: .5 });
    this.art.tick(this.view(), {}); if (going) this.#travel(going, dt); else this.open = Math.max(0, this.open - dt * 1.2);
    this.keys.forEach((k, i) => { const near = Math.abs(k.at - hero.x) < 12 ? hero.vx * .004 : 0; this.swing[i] += near - this.swing[i] * Math.min(1, dt * 3); });
    if (this.open > .3 && this.R() > .55) this.add(ROOM.door + this.rnd(-13, 13), this.rnd(130, G - 6), this.rnd(-24, 24), this.rnd(-26, -6), this.R() > .5 ? C.X2 : C.X1, .7, -10);
    if (this.R() > .92) this.add(ROOM.hearth + this.rnd(-10, 10), 200, this.rnd(-6, 6), this.rnd(-36, -16), C.F3, .6, -20);
  }
  #travel(go, dt) {
    go.t += dt; const next = step => { go.step = step; go.t = 0; };
    if (go.step === 'jde' && Math.abs(ROOM.door - 20 - this.hero.x) < 5) { next('odmyka'); this.hero.vx = 0; this.hero.facing = 1; this.sound('ui.seal'); }
    if (go.step === 'odmyka' && go.t > .35) { next('otvira'); this.sound('kouzlo.plne'); }
    if (go.step === 'otvira' || go.step === 'vchazi') this.open = Math.min(1, this.open + dt * 2.2);
    if (go.step === 'otvira' && this.open >= 1) next('vchazi');
    if (go.step === 'vchazi' && this.hero.x >= ROOM.door - 3) { next('pryc'); this.hero.vx = 0; this.over = true; this.save(); this.ctx.travel(go.key); }
  }
  view() { const h = this.hero; return { x: h.x, y: G, vx: h.vx, vy: 0, facing: h.facing, anim: Math.abs(h.vx) > 8 ? 'walk' : 'idle', stride: h.stride, t: this.t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; }

  // --- kresba ---
  paint(easel) {
    const { t, hero, going } = this, near = this.ready && this.spot, dark = this.mood === 'noc' || this.mood === 'soumrak';
    easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = G; easel.depth.fill(1); easel.fb.d.fill(C.P1); drawView(easel, t, this.mood); room.blit(easel.fb, 0, 0, false, 1, easel.depth);
    drawFire(easel, t); drawDoor(easel, this.open, t);
    this.keys.forEach((k, i) => { if (k.mine && going?.key !== k) drawKey(easel, k.at, ROOM.rail + 5, k.id, { swing: this.swing[i] + Math.sin(t * 1.3 + i) * .03, near: near?.at === k.at, glint: k.now.ceka ? t + i * .7 : null }); });
    this.paintParts(easel, true); easel.shadow(hero.x, G + 1, 10, C.P2); this.art.paint(easel, this.view());
    if (going && going.step !== 'pryc') drawKey(easel, hero.x + hero.facing * 10, G - 24, going.key.id, { swing: -hero.facing * (going.step === 'jde' ? .3 : 1.5), near: true }); this.paintParts(easel);
    const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 3 : 0, lights = [{ x: ROOM.hearth, y: 194, r: 84 + flick }, { x: ROOM.lamp[0], y: ROOM.lamp[1] + 8, r: 116 }, { x: ROOM.bed + 26, y: 158, r: 58 }, { x: hero.x, y: G - 16, r: 36, plain: true }];
    if (!dark) lights.push({ x: ROOM.window, y: 118, r: 72, plain: true }); if (this.open > 0) lights.push({ x: ROOM.door, y: 170, r: 30 + this.open * 46, plain: true }); easel.light({ from: 'soumrak', mood: 'soumrak', lights, shade: [[0, 0, 481, 24]] });
  }
  overlay(ctx) {
    const s = this.ready && !this.said && this.spot; if (!s) return; const key = measure('E') + 8, w = key + measure(s.text), x = clamp(s.at - w / 2, 14, 456 - w) | 0, y = s.y - 6 + Math.sin(this.t * 3) | 0;
    drawBrush(ctx, x - 10, y - 4, w + 30, 15, PAL.ink, { seed: 3 }); drawText(ctx, 'E', x, y, PAL.cloth.at(-1)); drawText(ctx, s.text, x + key, y, PAL.text[3]);
    if (s.more) { const v = measure(s.more), q = clamp(s.at - v / 2, 14, 456 - v) | 0; drawBrush(ctx, q - 10, y + 11, v + 30, 15, PAL.ink, { seed: 7 }); drawText(ctx, s.more, q, y + 15, PAL.text[2]); }
  }
}
