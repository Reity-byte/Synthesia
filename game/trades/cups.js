// Skořápky na obrazovce. Shell game z obou stran: buď hlídáš hrášek ty, nebo někdo hlídá tebe.
import { PLAYER_LOOKS, bustOf, drawBust } from '../../art/trades-faces.js';
import { CUP_Y, LANTERN, LEDGE, PLACES, buildUnderBridge, drawPea, drawShell } from '../../art/trades-cups.js';
import { drawWalker } from '../../art/scenes/townsfolk.js';
import '../../art/scenes/city/folk.js';
import { C } from '../../art/palette.js';
import { drawCoins } from '../work/denart.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp, ease } from '../../ui/src/palette.js';
import { DATA, memoOf } from './common.js';
import { Room } from './room.js';
import { Hustle, Shells } from './shells.js';

const RULES = DATA.skorapky, LEAD = RULES.vest;
let room = null;
/** Společné: podmostí, lucerna nad stolem a světlo. */
class Under extends Room {
  constructor(ctx) { super(ctx); room ??= buildUnderBridge(); this.where = 'skorapky'; this.st = 0; }
  get panel() { return true; }
  back() { this.sound('ui.back'); this.leave(); return true; }
  set(state) { this.state = state; this.st = 0; }
  base(easel) { easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(room.d); easel.depth.fill(1); }
  shine(easel, more = []) {
    const { t } = this, [x, y] = LANTERN, s = Math.round(Math.sin(t * .8) * 2); easel.seg(x, 0, x + s, y - 9, C.W2, 3); easel.box(x + s - 6, y - 9, 13, 2, C.P1, 3); easel.box(x + s - 5, y - 7, 11, 14, C.F2, 3); easel.box(x + s - 3, y - 5, 7, 11, C.F3, 3); easel.box(x + s - 1, y - 2, 3, 6, C.F4, 3); easel.box(x + s - 6, y + 7, 13, 2, C.P1, 3);
    easel.light({ from: 'noc', mood: 'noc', lights: [{ x, y, r: 150 + Math.sin(t * 9) * 2 }, { x: 240, y: 130, r: 105, plain: true }, { x: 240, y: 228, r: 170, plain: true }, ...more] });
  }
}

export class Cups extends Under {
  constructor(ctx) { super(ctx); this.game = new Shells(this.run); this.glad = 0; this.set('sit'); this.say('palec', this.any(RULES.slova.start), 2.6); this.later(1.5, () => this.next()); }
  heads() { return { palec: [348, 78], hrdina: [240, 250], mysl: [240, 206] }; }
  next() {
    const { game } = this; if (game.closed || game.poor) { this.set('end'); this.say('palec', game.closed ? RULES.slova.konec : RULES.slova.chudy, 3); return this.later(2.8, () => this.leave()); }
    this.hand = game.deal(); this.stake = game.stake; this.cups = [0, 1, 2]; this.step = 0; this.res = null; this.glad = 0; this.aim = 1; this.set('show'); this.later(1.2, () => { this.set('mix'); this.say('palec', this.any(RULES.slova.michal), 2); });
  }
  press(name, down) {
    if (!down) return; if (this.state === 'result' && this.st > .6 && ['interact', 'light', 'jump'].includes(name)) return this.next(); if (this.state !== 'pick' || this.st < .1) return;
    if (name === 'left') { this.aim = Math.max(0, this.aim - 1); this.sound('ui.move'); } if (name === 'right') { this.aim = Math.min(2, this.aim + 1); this.sound('ui.move'); }
    if (['interact', 'light', 'jump'].includes(name)) this.guess(this.aim); if (name === 'down') this.guess('rukav');
  }
  point(x, y, click) { if (this.state === 'pick') { const i = PLACES.findIndex(q => Math.abs(q - x) < 34); if (y > 176 && i >= 0) { this.aim = i; if (click && this.free) this.guess(i); return true; } if (click && this.free && y < 176 && Math.abs(x - 240) < 70) { this.guess('rukav'); return true; } return false; } if (click && this.free) this.press('light', true); return Boolean(click); }
  guess(kam) {
    this.pickd = kam; this.res = this.game.guess(kam); this.spend(RULES.minut); this.save(); this.set('result'); this.sound(kam === 'rukav' ? 'dice.knock' : 'dice.table');
    this.later(.6, () => { const { won, zisk } = this.res, w = RULES.slova; this.money = zisk ? { amount: zisk, t: 0 } : null; this.glad = won ? -1 : 1; this.sound(won ? 'world.coin.gain' : 'dice.lose'); this.say('palec', kam === 'rukav' ? won ? this.any(w.rukav) : w.neprav : this.any(won ? w.vyhra : w.prohra), 2.4); });
  }
  tick(dt) {
    this.st += dt; if (this.state !== 'mix' || !this.free) return; const { hand } = this;
    if (this.st >= hand.tempo) { const [a, b] = hand.swaps[this.step]; [this.cups[a], this.cups[b]] = [this.cups[b], this.cups[a]]; this.st = 0; this.sound('world.sand', { gain: .4 }); if (this.step === hand.trik && memoOf(this.run).kluk === 1) this.say('mysl', 'Něco se mu blýsklo u rukávu.', 2); if (++this.step >= hand.swaps.length) this.set('pick'); }
  }
  paint(easel) {
    const { t, st, state, hand } = this; this.base(easel); const mix = state === 'mix', swap = mix ? hand.swaps[this.step] : null, trik = mix && hand.trik === this.step;
    easel.figure(drawBust(PLAYER_LOOKS.palec, { t, talk: this.speaks('palec'), blink: t % 3.1 < .12, gaze: trik ? 1 : mix ? Math.sin(t * 5) * .5 : Math.sin(t * .6), glad: this.glad }), 240, 176, 1);
    if (hand) {
      const u = swap ? ease(clamp(st / hand.tempo)) : 0, list = PLACES.map((x, i) => { const other = swap?.[0] === i ? swap[1] : swap?.[1] === i ? swap[0] : i, front = swap?.[0] === i; return { id: this.cups[i], place: i, x: x + (PLACES[other] - x) * u, y: CUP_Y + (other === i ? 0 : Math.sin(u * Math.PI) * (front ? 13 : -13)) }; }).sort((a, b) => a.y - b.y);
      const up = state === 'show' ? Math.min(1, st / .25, Math.max(0, (1.15 - st) / .25)) : 0, open = state === 'result' ? ease(clamp((st - .15) / .3)) : 0;
      for (const c of list) { const pea = c.id === hand.start, lift = state === 'show' ? pea ? up : 0 : state === 'result' ? (this.pickd === c.place || st > 1 && this.res.kde === c.place || this.pickd === 'rukav') ? open : 0 : state === 'pick' && this.aim === c.place ? .07 : 0; if (pea && lift > .15 && (state === 'show' || !this.res.cheat)) drawPea(easel, c.x, c.y); drawShell(easel, c.x, c.y, lift); }
      // rukáv: hrášek na okamžik zableskne na cestě od kelímku k zápěstí
      if (trik) { const c = list.find(q => q.id === hand.start), k = clamp((st / hand.tempo - .25) / .5); if (k > 0 && k < 1) { const x = c.x + (272 - c.x) * k, y = c.y - 20 - (c.y - 186) * k; easel.disc(x, y, 2, C.V6, 3); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) easel.put(x + a, y + b, C.B5, 3); } }
      if (state === 'result' && this.res.cheat && st > .4) { drawPea(easel, 276, 180); }
      if (state !== 'result' || st < .6) drawCoins(easel, 400, 236, this.stake);
      if (state === 'pick') { const x = PLACES[this.aim], y = 170 + Math.round(Math.sin(t * 5) * 2); for (let i = 0; i < 6; i++) easel.seg(x - 5 + i, y + i, x + 5 - i, y + i, C.F3, 3); }
    }
    this.shine(easel);
  }
  overlay(ctx) { if (this.state === 'result' && this.st > .6) drawText(ctx, this.res.cheat ? this.res.won ? 'Hrášek byl v rukávu.' : 'Hrášek nebyl pod žádným.' : this.res.won ? 'Tady je.' : 'Byl jinde.', 240, 256, PAL.text[3], { align: 'center' }); }
  draw(ctx) { super.draw(ctx); if (!this.free) return; if (this.state === 'pick') this.hints(ctx, [['A D', 'kelímek'], ['E', `ukázat (${this.stake})`], ['S', 'má ho v rukávu'], ['Esc', 'odejít']], 16, 466); if (this.state === 'result' && this.st > .6) this.hints(ctx, [['E', 'znovu'], ['Esc', 'odejít']], 16, 466); }
}

export class Lead extends Under {
  constructor(ctx) { super(ctx); this.game = new Hustle(this.run); this.set('wait'); this.later(.4, () => palecTalk(this)); }
  heads() { return { zakaznik: [334, 74], palec: [60, 128], hrdina: [240, 250], mysl: [240, 206] }; }
  go(id) { if (id === '@prace_stul_start') this.next(); else this.leave(); }
  next() {
    const { game } = this; if (game.done) return this.end(); const w = LEAD.slova; this.look = bustOf(this.today.day * 37 + game.i * 7); this.looking = true; this.gaze = 0; this.turn = this.rnd(.9, 1.6); this.left = LEAD.cas; this.res = null; this.set('come');
    this.later(.7, () => { this.set('play'); this.say('zakaznik', game.poor ? w.chudak : w.prisel[(game.i * 5 + this.today.day) % w.prisel.length], 2.6); });
  }
  press(name, down) { if (!down || this.state !== 'play') return; if (name === 'left') this.act('nechat'); if (name === 'right') this.act('schovat'); }
  point(x, y, click) { const on = this.state === 'play'; if (click && on && this.free) this.act(x < 240 ? 'nechat' : 'schovat'); return on; }
  act(how) {
    const w = LEAD.slova; this.res = this.game.act(how, this.looking); this.set('result'); this.spend(LEAD.minut); const { zisk, videl } = this.res; this.sound(videl ? 'ui.deny' : zisk > 0 ? 'dice.coin' : 'dice.lose');
    this.say('zakaznik', videl ? w.videl : this.any(zisk < 0 ? w.vyhral : w.prohral), 1.9); this.later(2, () => this.next());
  }
  end() { if (this.closed) return; this.closed = true; const { plat, konec } = this.game.finish(); this.set('end'); this.look = null; if (plat) { this.money = { amount: plat, t: 0 }; this.sound(plat > 0 ? 'world.coin.gain' : 'world.coin.spend'); } this.say('palec', LEAD.konec[konec], 3); this.reward(konec === 'straz' ? 10 : 30); this.save(); this.later(3, () => this.leave()); }
  back() { if (this.game.i && !this.closed) { this.timers = []; this.end(); return true; } return super.back(); }
  tick(dt) {
    this.st += dt; if (this.state !== 'play' || !this.free) return; if ((this.turn -= dt) <= 0) { this.looking = !this.looking; this.side = this.R() < .5 ? -1 : 1; this.turn = this.looking ? this.rnd(.7, 1.7) : this.rnd(.5, .85); }
    if ((this.left -= dt) <= 0) this.act('poctive');
  }
  paint(easel) {
    const { t, st, state, game, res } = this; this.base(easel); const gx = Math.round(24 + Math.min(1, game.oci) * 150), far = game.oci > .05 || state === 'end';
    // stráž jde po ochozu tím blíž, čím víc lidí se dívá
    if (far) { const a = drawWalker({ kind: 'strazny', seed: 5, t, anim: st < .8 ? 'walk' : 'idle', stride: t * 26, lantern: true }); easel.figure(a, gx, LEDGE + 1, 1); }
    for (let i = 0; i < Math.min(3, game.dav); i++) { const x = [362, 416, 52][i]; easel.figure(drawBust(bustOf(i * 53 + this.today.day), { t: t + i, blink: (t + i) % 3 < .1, gaze: x < 240 ? 1 : -1, glad: 1, hands: false }), x, 200 + (i % 2) * 5, 1); }
    if (this.look && state !== 'wait' && state !== 'end') { const k = state === 'come' ? ease(clamp(st / .6)) : 1, off = state === 'result' ? ease(clamp((st - 1.4) / .6)) : 0; easel.figure(drawBust(this.look, { t, talk: this.speaks('zakaznik'), blink: t % 2.9 < .1, gaze: this.looking ? 0 : this.side ?? 1, gesto: this.looking && state === 'play' ? 'pohled' : null, glad: res ? res.zisk < 0 ? 1 : -1 : 0 }), 240 + (1 - k) * 260 - off * 280, 178, 1); }
    for (let y = 178; y < 271; y++) for (let x = 0; x < 481; x++) easel.put(x, y, room.d[y * room.w + x], 1);
    const hide = state === 'result' && res.how === 'schovat', s = state === 'play' ? Math.sin(t * 6) * 5 : 0; PLACES.forEach((x, i) => { if (state === 'result' && i === 1 && res.zisk < 0) drawPea(easel, x, CUP_Y); drawShell(easel, x + (i === 1 ? 0 : i ? -s : s), CUP_Y, state === 'result' && i === 1 ? ease(clamp(st / .25)) : 0); }); if (hide && st < .5) drawPea(easel, 240 - st * 160, CUP_Y + st * 60);
    if (game.kasa > 0) drawCoins(easel, 412, 240, Math.min(24, game.kasa));
    this.shine(easel, far ? [{ x: gx + 9, y: LEDGE - 13, r: 34 + game.oci * 20 }] : []);
  }
  overlay(ctx) { if (this.state !== 'play' && this.state !== 'result') return; drawText(ctx, this.state === 'play' ? this.looking ? 'Dívá se ti na ruce.' : 'Teď se nedívá.' : this.res.videl ? 'Všiml si.' : this.res.zisk > 0 ? `Do kasy ${this.res.zisk}.` : `Z kasy ${-this.res.zisk}.`, 240, 254, this.state === 'play' && !this.looking ? PAL.lamp.fire[2] : PAL.text[3], { align: 'center' }); drawText(ctx, `V kase ${this.game.kasa}`, 440, 252, PAL.text[2], { align: 'right' }); }
  draw(ctx) { super.draw(ctx); if (this.free && this.state === 'play') this.hints(ctx, [['A', 'nechat vyhrát'], ['D', `schovat hrášek (${this.game.stake})`], ['Esc', 'sbalit to']], 16, 466); }
}
const palecTalk = a => a.talk('prace.palec.stul');
