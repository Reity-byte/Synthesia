// Noční sledování: držet se dost blízko, aby bylo slyšet, a dost daleko, aby se neotočil. Tři zastávky, tři věty.
import { buildNightStreet, HIDES, STOPS, STREET } from '../../art/trades-street.js';
import { HeroArt } from '../../art/cast.js';
import { sneakPose } from '../../art/gather.js';
import { drawWalker } from '../../art/scenes/townsfolk.js';
import { drawSky } from '../../art/scenes/sky.js';
import { C } from '../../art/palette.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { VH, VW } from '../easel.js';
import { DATA, inflect } from './common.js';
import { Room } from './room.js';
import { active, finish, spooked } from './contracts.js';

const G = 224, HEAR = 150, SEE = 230, LOST = 300, WALK = 96, SNEAK = 48, PACE = 44;
let street = null;

export class Shadow extends Room {
  constructor(ctx) {
    super(ctx); street ??= buildNightStreet(); this.id = active(this.run); this.target = DATA.zakazky.cile[this.id]; this.hero = { x: 60, vx: 0, facing: 1, stride: 0 }; this.art = new HeroArt();
    this.foe = { x: 220, facing: 1, stride: 0, state: 'walk', left: 3, stop: 0, look: 0 }; this.alarm = 0; this.lost = 0; this.clues = []; this.cam = 0;
    this.later(.6, () => this.say('mysl', 'Držet se blízko. A mimo světlo.', 3));
  }
  values() { const { target: t } = this; return { cil_pravda: t.pravda, cil_cena: inflect(t.cena), cil_kdo: t.kdo, cil_firma: Boolean(t.firma) }; }
  heads() { const at = [clamp(this.foe.x - this.cam, 20, 460), G - 44], me = [clamp(this.hero.x - this.cam, 20, 460), G - 42]; return { [this.target.kdo]: at, neznamy: [clamp(at[0] + 26, 20, 460), at[1]], hrdina: me, mysl: me }; }
  get pace() { return PACE * (this.target.krok ?? 1); }
  get hide() { return HIDES.find(h => Math.abs(h - this.hero.x) < 17); }
  get hidden() { return this.held.has('down') && this.hide !== undefined; }
  get sneaking() { return this.held.has('down') || this.held.has('dodge'); }
  back() { this.sound('ui.back'); this.leave(); return true; }
  go(id) {
    const how = { '@prace_splnit': 'splnit', '@prace_varovat': 'varovat', '@prace_nahrat': 'nahrat', '@prace_udat': 'udat' }[id];
    if (how) { const { coins } = finish(this.run, how); this.money = { amount: coins, t: 0 }; this.sound(how === 'splnit' ? 'bell.cracked' : 'world.coin.gain'); this.spend(60); this.gone = how; this.save(); this.reward(50); return this.talk({ splnit: 'prace.splneno', varovat: 'prace.varovan', nahrat: 'prace.nahrano', udat: 'prace.udano' }[how]); }
    this.leave();
  }
  tick(dt) {
    const { hero, foe } = this, dir = this.free && !this.finished && !this.hidden ? (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0) : 0, top = this.sneaking ? SNEAK : WALK;
    hero.vx += (dir * top - hero.vx) * Math.min(1, dt * 12); if (Math.abs(hero.vx) < 3) hero.vx = 0; hero.x = clamp(hero.x + hero.vx * dt, 16, STREET - 16); if (dir) hero.facing = dir;
    const was = Math.floor(hero.stride / 11); hero.stride += Math.abs(hero.vx * dt); if (Math.floor(hero.stride / 11) !== was && hero.vx) this.sound('step.stone', { gain: this.sneaking ? .15 : .6 });
    this.art.tick(this.view(), {}); this.cam += (clamp((hero.x + foe.x) / 2 - 240, 0, STREET - VW) - this.cam) * Math.min(1, dt * 4);
    if (this.finished || !this.free) return;
    this.#walk(dt); this.#notice(dt);
  }
  #walk(dt) {
    const { foe } = this; foe.left -= dt;
    if (foe.state === 'walk') {
      foe.facing = 1; foe.x += this.pace * dt; foe.stride += this.pace * dt; const stop = STOPS[foe.stop];
      if (stop !== undefined && foe.x >= stop) { foe.state = 'talk'; foe.left = 4.6; foe.met = true; foe.said = false; return; }
      if (stop === undefined && foe.x > STREET - 130) return this.#end('prace.volba');
      if (foe.left <= 0) { foe.state = 'wary'; foe.left = 1.1; this.say(this.target.kdo, '…', 1.1); }                      // než se otočí, zpomalí: na to se dá čekat
    } else if (foe.state === 'wary') { if (foe.left <= 0) { foe.state = 'look'; foe.left = 1.5; foe.facing = -1; this.sound('amb.shutter', { gain: .4 }); } }
    else if (foe.state === 'look') { if (foe.left <= 0) { foe.state = 'walk'; foe.left = this.rnd(3, 5); } }
    else if (foe.state === 'talk') {
      if (!foe.said && foe.left < 4.1) { foe.said = true; if (foe.x - this.hero.x < HEAR) { this.clues[foe.stop] = true; this.say(this.target.kdo, this.target.stopy[foe.stop], 3.8); this.sound('hero.hint', { gain: .6 }); } else this.say('mysl', 'Mluví moc daleko. Nic neslyším.', 2.4); }
      if (foe.left <= 0) { foe.stop++; foe.state = 'walk'; foe.left = this.rnd(2, 3.5); }
    }
  }
  #notice(dt) {
    const { foe, hero } = this, gap = foe.x - hero.x, near = Math.abs(gap), sees = foe.state === 'look' && gap > 0 && gap < SEE && !this.hidden, steps = near < 74 && Math.abs(hero.vx) > SNEAK + 8 || near < 30 || gap < 0 && !this.hidden && near < 120;
    this.alarm = clamp(this.alarm + (sees ? dt * (.9 - gap / SEE * .6) : steps ? dt * .8 : -dt * .16)); this.lost = gap > LOST ? this.lost + dt : 0;
    if (this.alarm >= 1) { this.sound('ui.deny'); return this.#end('prace.utekl'); } if (this.lost > 3) return this.#end('prace.utekl');
  }
  /** Kdo slyšel aspoň dvě věty, ví dost na to, aby se rozhodl. Jinak dnešek nestačil. */
  #end(id) { this.finished = true; const enough = this.clues.filter(Boolean).length >= 2; if (id !== 'prace.volba' || !enough) { spooked(this.run); this.save(); this.foe.flee = id === 'prace.utekl'; return this.later(.6, () => { this.missed = !enough && id === 'prace.volba'; this.missed ? (this.say('mysl', 'Zmizel ve dveřích. A já pořád nevím, kdo to je.', 3), this.later(3, () => this.leave())) : this.talk('prace.utekl'); }); } this.later(.5, () => this.talk('prace.volba')); }
  view() { const h = this.hero, move = Math.abs(h.vx) > 6; return { x: h.x, y: G, vx: h.vx, vy: 0, facing: h.facing, anim: move ? 'walk' : 'idle', stride: h.stride, t: this.t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0, ...(this.sneaking ? { pose: sneakPose(h.stride, move, this.t) } : {}) }; }

  paint(easel) {
    const { t, foe, hero, target } = this, cam = Math.round(this.cam), { fb, depth } = easel; easel.drop = 0; easel.rise = 0; easel.ground = G; easel.cam = cam; drawSky(fb, depth, cam, t, 'noc');
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const c = street.back.d[y * street.back.w + x + cam]; if (c) { fb.d[y * VW + x] = c; depth[y * VW + x] = 1; } }
    if (foe.flee) { foe.x += 150 * (this.ctx.ui.screen === 'hud' ? 1 / 60 : 1 / 60); foe.stride += 2.5; foe.facing = 1; }
    const person = (kind, seed, x, face, walk, stride, talking, lantern) => { easel.shadow(x, G + 1, 9, C.P2); const a = drawWalker({ kind, seed, t, anim: walk ? 'walk' : 'idle', stride, talking, lantern }); a.buf.outline(C.P1); easel.figure(a, x, G, face); };
    STOPS.forEach((s, i) => person(['hul', 'kosik', 'ucen'][i], 5 + i * 3, s + 30, foe.stop === i && Math.abs(foe.x - s) < 70 ? -1 : 1, false, 0, false));
    if (this.gone !== 'splnit') person(target.kresba[0], target.kresba[1], foe.x, foe.facing, foe.flee || foe.state === 'walk' && !this.finished, foe.stride, this.speaks(target.kdo), true);
    if (!this.hidden) easel.shadow(hero.x, G + 1, 10, C.P2); this.art.paint(easel, this.view());
    street.front.blit(fb, -cam, 0, false, this.hidden ? 3 : 1, depth);
    const lamp = { x: foe.x + foe.facing * 10 - cam, y: G - 14, r: 74 + Math.sin(t * 9) * 2 }; easel.light({ from: 'noc', mood: 'noc', lights: [...(this.gone === 'splnit' ? [] : [lamp]), ...street.lamps.map(([x, y]) => ({ x: x - cam, y, r: 66 })), { x: hero.x - cam, y: G - 18, r: this.hidden ? 20 : 34, plain: true }] }); easel.cam = 0;
  }
  overlay(ctx) {
    const { foe, alarm } = this; if (this.finished) return; const x = foe.x - this.cam, k = clamp(alarm * 1.2);
    if (alarm > .06) drawText(ctx, alarm > .66 ? '!' : '?', x, G - 66 - (this.said?.who === this.target.kdo ? 34 : 0), alarm > .66 ? PAL.lamp.fire[1] : PAL.lamp.fire[2], { align: 'center', k: 2, alpha: Math.max(.3, k) });
    if (this.lost > .4) drawText(ctx, 'Ztrácí se ti.', 240, 40, PAL.text[2], { align: 'center' });
  }
  draw(ctx) { super.draw(ctx); if (this.free && !this.finished) this.hints(ctx, [['A D', 'jít'], ['Shift', 'potichu'], ['S', this.hide === undefined ? 'schovat se u sudů' : 'schovat se'], ['Esc', 'nechat ho jít']], 256, 466); }
}
