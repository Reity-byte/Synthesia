// Opisovna: u okna stojí člověk s papírem a hrdina rozhoduje, jestli ho město pustí. Občas je pod papírem mince.
import { CARGO, PERSON, SHEET, SILL, buildDesk, buildTop, drawCargo, drawSheet } from '../../art/trades-desk.js';
import { bustOf, drawBust } from '../../art/trades-faces.js';
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { drawCoins } from '../work/denart.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp, ease } from '../../ui/src/palette.js';
import { inflect } from '../work/place.js';
import { DATA, memoOf, seedOf } from './common.js';
import { Room } from './room.js';
import { Shift, bannedOn, levelOf, refusal, thanks } from './papers.js';

const RULES = DATA.opisovna, cargo = new Pix(90, 70), HOW = { left: 'odmitnout', right: 'pustit', interact: 'uplatek' };
let back = null, front = null;

export class Desk extends Room {
  constructor(ctx) {
    super(ctx); back ??= buildDesk(); front ??= buildTop(); this.state = 'wait'; this.st = 0; this.shift = null;
    const no = refusal(this.run); this.no = !no ? null : no.kontrola === undefined ? no : RULES.kontrola_rec.replace('{c}', inflect(no.kontrola)); this.save();
    this.later(.5, () => { const m = memoOf(this.run).opisovna; if (this.no) return this.talk('prace.kanka.ne'); this.vdek = thanks(this.run); if (this.vdek) { this.money = { amount: this.vdek, t: 0 }; this.sound('world.coin.gain'); } const seen = this.flags.kanka; this.flags.kanka = true; this.talk(seen ? 'prace.kanka.pravidlo' : 'prace.kanka.vitej'); if (m) this.save(); });
  }
  values() { return { kanka_ne: this.no ?? '', pravidlo: RULES.pravidla[levelOf(this.run)].replace('{zakazany}', this.banned), vdek: inflect(this.vdek ?? 0), vdecny: Boolean(this.vdek) }; }
  heads() { return { kanka: [410, 92], prichozi: [PERSON[0], 62], hrdina: [240, 250], mysl: [240, 250] }; }
  get banned() { return bannedOn(seedOf(this.run), this.today.day); }
  get panel() { return true; }
  go(id) { if (id === '@prace_smena') { this.shift = new Shift(this.run); this.next(); } else this.leave(); }
  next() {
    if (this.shift.done) return this.end();
    this.v = this.shift.now; this.look = bustOf(this.v.tvar); if (/[ae]$/.test(this.v.rika.split(' ')[0])) Object.assign(this.look, { beard: 9, cut: 1 }); this.left = this.shift.patience; this.full = this.left; this.state = 'come'; this.st = 0; this.verdict = null;
    this.later(.7, () => { this.state = 'judge'; this.st = 0; this.sound('ui.page'); this.say('prichozi', `${this.v.rika}. ${this.v.hlaska}`, 4.5); });
  }
  press(name, down) { if (down && this.state === 'judge' && HOW[name]) this.judge(HOW[name]); }
  point(x, y, click) { const on = this.state === 'judge' && y > 200; if (click && on && this.free) this.judge(x < 200 ? 'odmitnout' : 'pustit'); return on; }
  judge(how) {
    const res = this.shift.judge(how); if (!res) return;
    this.verdict = { how: how === 'pozde' ? null : how === 'uplatek' ? 'pustit' : how, ...res }; this.state = 'leave'; this.st = 0; this.sound(how === 'pozde' ? 'ui.deny' : 'ui.seal');
    if (res.bribe) { this.money = { amount: res.bribe, t: 0 }; this.sound('world.coin.gain', { delay: .2 }); }
    this.say(res.ok ? 'prichozi' : 'kanka', res.ok ? this.any(res.bribe ? RULES.vzal : how === 'pustit' ? RULES.pustil : RULES.odmitl) : RULES.chybne[res.proc], 1.9); if (!res.ok) this.sound('ui.deny', { delay: .25 });
    this.spend(RULES.minut / RULES.lidi); this.later(1.9, () => this.next());
  }
  end() {
    if (this.closed) return; this.closed = true; const { plat, konec, xp } = this.shift.finish(); if (plat) { this.money = { amount: plat, t: 0 }; this.sound('world.coin.gain'); }
    this.state = 'end'; this.st = 0; this.say('kanka', RULES.konec[konec], 3.2); this.reward(xp); this.save(); this.later(3.2, () => this.leave());
  }
  /** Odejít jde kdykoli. Co odpracoval, dostane zaplaceno, ale dnes už se nevrátí. */
  back() { this.sound('ui.back'); if (this.shift && !this.closed) { this.closed = true; this.shift.finish(); this.save(); } this.leave(); return true; }
  tick(dt) { this.st += dt; if (this.state === 'judge' && this.free && (this.left -= dt) <= 0) this.judge('pozde'); }

  paint(easel) {
    const { t, st, state, v } = this; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(back.d); easel.depth.fill(1);
    if (v && state !== 'wait' && state !== 'end') {
      const k = state === 'come' ? ease(clamp(st / .65)) : 1, off = state === 'leave' ? ease(clamp((st - .8) / .9)) : 0, dir = this.verdict?.how === 'pustit' ? 1 : -1, x = PERSON[0] - (1 - k) * 190 + off * dir * 210, bob = state === 'judge' ? 0 : Math.round(Math.abs(Math.sin(st * 13)) * 3);
      const late = state === 'judge' && this.left < this.full * .35; if (x > -60 && x < 330) easel.figure(drawBust(this.look, { t, talk: this.speaks('prichozi'), blink: (t + v.tvar) % 3.3 < .12, gaze: late ? Math.sin(t * 5) : state === 'judge' ? .7 : dir, glad: this.verdict ? this.verdict.how === 'pustit' ? 1 : -1 : late ? -1 : 0, hands: false }), x, PERSON[1] + bob, 1);
      cargo.clear(); drawCargo(cargo, v.naklad, 45, 60); cargo.outline(C.P1); for (let y = 0; y < SILL + 3; y++) for (const [a, b] of [[0, 16], [280, 481]]) for (let q = a; q < b; q++) easel.put(q, y, back.d[y * back.w + q], 1);     // co je za zdí, to zeď schová
      front.blit(easel.fb, 0, 0, false, 1, easel.depth); cargo.blit(easel.fb, Math.round(CARGO[0] - 45 - (1 - k) * 200 + off * dir * 260), CARGO[1] - 58 + bob, false, 3, easel.depth);
      drawSheet(easel, v, { slide: state === 'come' ? 0 : state === 'judge' ? ease(clamp(st / .3)) : 1 - ease(clamp((st - 1) / .5)), stamp: this.verdict?.how, hit: clamp(st / .12) });
      if (v.uplatek && state === 'judge' && st > .5) drawCoins(easel, 262, 218, Math.min(10, v.uplatek));
    } else front.blit(easel.fb, 0, 0, false, 1, easel.depth);
    const f = Math.sin(t * 9) > .3 ? 1 : 0; easel.box(287, 186 - f, 3, 9 + f, C.F3, 3); easel.box(288, 189, 1, 5, C.F4, 3);
    if (state === 'judge') { const left = clamp(this.left / this.full), h = Math.round(22 * (1 - left)); easel.box(284, 195, 9, h, C.W2, 1); easel.box(283, 195 + h, 11, 2, C.B5, 3); }      // svíčka odměřuje trpělivost fronty
    easel.light({ from: 'odpoledne', mood: 'odpoledne', lights: [{ x: 288, y: 190, r: 90 }, { x: 148, y: 110, r: 170, plain: true }, { x: SHEET[0], y: SHEET[1], r: 110, plain: true }] });
  }
  overlay(ctx) {
    const { v, state, st } = this; if (!v || !(state === 'judge' && st > .28 || state === 'leave' && st < 1)) return; const [x, y] = SHEET, row = (label, text, dy) => { drawText(ctx, label, x - 57, y + dy, PAL.sack[1], { shade: null }); drawText(ctx, text, x - 57, y + dy + 10, PAL.ink, { shade: null }); };
    drawText(ctx, 'Propustka', x, y - 59, PAL.wood[1], { align: 'center', shade: null }); row('Jméno', v.jmeno, -44); row('Náklad', RULES.naklady[v.papir], -17); drawText(ctx, `Platí do dne ${v.do}`, x - 57, y + 12, PAL.ink, { shade: null });
    drawText(ctx, `Den ${this.today.day}`, 474, 80, PAL.text[3], { align: 'right' }); if (this.shift.level > 2) { drawText(ctx, 'Nepustit:', 474, 108, PAL.text[2], { align: 'right' }); for (const [i, w] of this.banned.split(' ').entries()) drawText(ctx, w, 474, 119 + i * 10, PAL.lamp.fire[2], { align: 'right' }); }
  }
  draw(ctx) {
    super.draw(ctx); if (this.shift && this.free && this.v) drawText(ctx, `${Math.min(this.shift.i + (this.state === 'judge' || this.state === 'come' ? 1 : 0), RULES.lidi)}. z ${RULES.lidi}`, 474, 92, PAL.hemp[3], { align: 'right' });
    if (this.free && this.state === 'judge') this.hints(ctx, [['A', 'odmítnout'], ['D', 'pustit'], ...this.v.uplatek ? [['E', `vzít ${inflect(this.v.uplatek)}`]] : [], ['Esc', 'odejít']], 258, 466);
  }
}
