// Herna pod převrácenou lodí. Sedma proti Liché: vsadit, zatřást, vysypat. Do stolu jde šťouchnout, když se nedívá.
import { C } from '../../art/palette.js';
import { drawText, measure } from '../../ui/src/font.js';
import { drawRing } from '../../ui/src/ring.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { T } from '../../ui/src/strings.cs.js';
import { VW } from '../easel.js';
import { FIELDS, Memory, fieldOf, maxStake, nudge, settle } from './dice.js';
import { DICE_AT, EDGE, FIELD_AT, LAMP, buildDen, drawCoins, drawCup, drawDie, drawLicha } from './denart.js';
import { Place, TEXTS, inflect } from './place.js';

const RULES = TEXTS.herna, { slova } = RULES, { F2, F3, F4, W5, B3, P1, P2, P3, W2 } = C;
const LABEL = { pod: ['pod sedm', '1 : 1'], sedm: ['sedm', '4 : 1'], nad: ['nad sedm', '1 : 1'] };
const FLY = 1.15, TOUCH = [.2, 1.05], CUP = [404, 222];
let hull = null;

export class Den extends Place {
  constructor(ctx) {
    super(ctx); hull ??= buildDen();
    this.field = 'pod'; this.stake = 0; this.state = 'bet'; this.st = 0; this.shaken = 0; this.dice = null; this.pushed = false; this.jolt = 0; this.look = { to: 0, at: 0, left: 1.5 }; this.grab = 0; this.mark = null;
    this.table = this.today.kostky?.den === this.today.day ? this.today.kostky : (this.today.kostky = { den: this.today.day, hodu: 0, banka: RULES.banka, podezreni: 0, zavreno: false });
    this.memory = new Memory(this.run);
    this.later(.6, () => { const later = this.today.day > (this.flags.balicek_den ?? Infinity), { pochuzka } = this.flags; if (this.table.zavreno) this.talk('licha.zavreno'); else if (later && pochuzka === 'okradl') this.talk('licha.okradl'); else if (later && pochuzka === 'hromek') this.talk('licha.ztratil'); else if (!this.flags.licha) { this.flags.licha = true; this.talk('licha.poprve'); } else this.ready(); });
  }
  heads() { return { licha: [378, 92], hrdina: [380, 196], mysl: [380, 196] }; }
  get limit() { return maxStake(this.field, this.today.coins, this.table.banka, RULES.sazka_max); }
  get known() { return this.memory.recall(this.table.hodu); }
  get watching() { return Math.abs(this.look.at) < .35; }
  ready() {
    this.state = 'bet'; this.st = 0; this.dice = null; this.pushed = false;
    if (this.table.banka <= 0) { this.table.zavreno = true; this.say('licha', slova.banka, 3); return this.later(3, () => this.leave()); }
    this.stake = clamp(this.stake || 1, Math.min(1, this.limit), this.limit);
    if (!this.today.coins) this.say('licha', slova.prazdno, 2.6);
  }
  press(name, down) {
    const { state } = this;
    if (name === 'heavy' && down && state === 'roll') return this.push();
    if (name === 'light') { if (down && state === 'bet') return this.shakeStart(); if (!down && state === 'shake') return this.throw(); }
    if (!down || state !== 'bet') return;
    if (name === 'left' || name === 'right') { const i = FIELDS.indexOf(this.field) + (name === 'left' ? -1 : 1); if (FIELDS[i]) { this.field = FIELDS[i]; this.stake = Math.min(this.stake, this.limit); this.sound('dice.coin'); } }
    if (name === 'jump') { if (this.stake < this.limit) { this.stake++; this.coinDrop = 1; this.sound('dice.coin', { pitch: 1 + this.stake * .03 }); } else this.sound('ui.deny'); }
    if (name === 'down') { if (this.stake > 1) { this.stake--; this.sound('dice.coin', { pitch: .85 }); } else this.sound('ui.deny'); }
    if (name === 'interact') this.talk('licha.rec');
  }
  shakeStart() {
    if (!this.stake) return this.say('licha', slova.prazdno, 2.2);
    this.state = 'shake'; this.st = 0; this.shaken = 0; this.look.left = Math.max(this.look.left, .4);
  }
  throw() {
    this.pay(-this.stake, true); this.spend(RULES.minut_za_hod);
    this.state = 'roll'; this.st = 0; this.pushed = false; this.expected = this.known; this.dice = this.memory.roll(this.table.hodu);
    this.memory.see(this.table.hodu, this.dice); this.table.hodu++;
    this.table.v_hre = this.stake; this.save(); this.sound('dice.throw');
    this.look.left = this.rnd(.15, .8);                    // na co se během hodu podívá, se pozná jen z její hlavy
  }
  push() {
    if (this.pushed || this.st < TOUCH[0] || this.st > TOUCH[1]) return;
    this.pushed = true; this.jolt = 1; this.sound('dice.table');
    if (this.watching) { this.caught = true; return; }
    this.dice = nudge(this.dice, this.field); this.table.podezreni += .14;
  }
  land() {
    const { table, stake } = this; delete table.v_hre;
    if (this.caught) { this.caught = false; this.grab = .01; this.sound('combat.block'); this.state = 'caught'; this.st = 0; return this.later(.7, () => this.talk('licha.pristizen')); }
    const gain = settle(this.field, stake, this.dice), won = gain > 0; this.state = 'result'; this.st = 0; this.mark = { won };
    this.table.banka -= gain;
    if (won) { this.pay(stake + gain); if (this.expected && stake >= 3) table.podezreni += .34; this.say('licha', this.one(this.field === 'sedm' ? slova.sedma : slova.vyhra), 1.8); }
    else { this.sound('dice.lose'); this.say('licha', this.one(slova.prohra), 1.6); this.stake = Math.min(stake, this.limit); }
    this.save();
    const limit = 1 + ((this.today.stats?.jazyk ?? 1) - 1) * .12;
    this.later(1.7, () => { if (table.podezreni >= limit) { this.state = 'caught'; this.flags.dum_si_vsiml = true; this.talk('licha.odkud'); } else this.ready(); });
  }
  go(id) {
    const { flags, today, table } = this;
    switch (id) {
      case '@pujcit': flags.dluh_domu = { castka: RULES.vratit, splatno: today.day + 1 }; this.pay(RULES.pujcka); break;
      case '@splatit': this.pay(-this.debt); delete flags.dluh_domu; this.save(); return this.talk('licha.splaceno');
      case '@pokuta': { const due = Math.max(5, this.stake * 3), paid = -this.pay(-due); if (paid < due) flags.dluh_domu = { castka: (flags.dluh_domu?.castka ?? 0) + due - paid, splatno: flags.dluh_domu?.splatno ?? today.day + 1 }; flags.pristizen = (flags.pristizen ?? 0) + 1; return this.shut(); }
      case '@laskavost': if (flags.pochuzka === 'hromek') flags.pochuzka = 'vyrovnano'; flags.laskavost_domu = (flags.laskavost_domu ?? 0) + 1; return this.shut();
      case '@ukecal': table.podezreni = Math.max(table.podezreni, .5); break;
      case '@balicek': flags.balicek = 'nese'; flags.pochuzka = 'nese'; return this.leave();
      case '@vratil': this.pay(-TEXTS.pochuzka.uvnitr); flags.pochuzka = 'vyrovnano'; break;
      case '@nadluh': flags.dluh_domu = { castka: (flags.dluh_domu?.castka ?? 0) + TEXTS.pochuzka.uvnitr * 2, splatno: flags.dluh_domu?.splatno ?? today.day + 3 }; flags.pochuzka = 'vyrovnano'; break;
      case '@zatajil': flags.laskavost_domu = (flags.laskavost_domu ?? 0) + 1; flags.pochuzka = 'vyrovnano'; break;
      case '@statecny': flags.pochuzka = 'vyrovnano'; flags.dum_nepritel = true; return this.shut();
      case '@vyhozen': return this.shut();
      case '@odejit': return this.leave();
    }
    this.grab = 0; this.save(); this.ready();
  }
  shut() { this.table.zavreno = true; this.leave(); }

  tick(dt) {
    this.st += dt; this.jolt = Math.max(0, this.jolt - dt * 5); this.coinDrop = Math.max(0, (this.coinDrop ?? 0) - dt * 7); if (this.grab) this.grab = Math.min(1, this.grab + dt * 7);
    if (this.state === 'shake') { this.shaken += dt; if (Math.floor(this.shaken * 9) !== Math.floor((this.shaken - dt) * 9)) this.sound('dice.shake', { gain: .7 + Math.min(.5, this.shaken * .3) }); if (!this.held.has('light') && this.free) this.throw(); }
    if (this.state === 'roll') { for (const at of [.38, .66, .88]) if (this.st >= at && this.st - dt < at) this.sound('dice.knock', { gain: 1.1 - at * .7 }); if (this.st >= FLY && this.free) this.land(); }
    // kam se dívá: na stůl, na groše vlevo, ke dveřím vpravo
    const { look } = this; look.left -= dt;
    if (look.left <= 0) { const away = look.to !== 0; look.to = away ? 0 : this.R() > .5 ? 1 : -1; look.left = away ? this.rnd(.9, 2.4) : this.rnd(.7, 1.5); }
    if (this.state === 'caught' || this.state === 'result' || this.ctx.ui.screen === 'talk') { look.to = 0; look.left = Math.max(look.left, .5); }
    look.at += (look.to - look.at) * Math.min(1, dt * 11);
    if (this.R() > .96) this.add(this.rnd(190, 290), 150, this.rnd(-3, 3), -8, W5, 1.8, -2);
  }

  // --- kresba ---
  paint(easel) {
    const { fb, depth, fin } = easel, { t, state, st } = this, swing = Math.sin(t * .9) * 5; easel.t0 = t;
    easel.cam = 0; easel.drop = 0; easel.ground = 270;
    fb.d.set(hull.d); depth.fill(1);
    this.patrons(easel);
    easel.seg(240, 6, LAMP[0] + swing, LAMP[1] - 8, W2); easel.disc(LAMP[0] + swing | 0, LAMP[1], 8, P1, 3); easel.disc(LAMP[0] + swing | 0, LAMP[1], 6, F3, 3); easel.disc(LAMP[0] + swing | 0, LAMP[1] + 1, 3, F4, 3); easel.box(LAMP[0] + swing - 6, LAMP[1] - 9, 13, 3, P1);
    this.paintParts(easel, true);
    const look = Math.round(this.look.at), talk = this.said?.who === 'licha' || this.ctx.stage?.speaker === 'licha' && this.ctx.ui.screen === 'talk';
    const v = drawLicha({ t, look, talk, blink: t % 4.3 < .12 && !look, grab: this.grab, grin: state === 'result' && !this.mark.won, stern: state === 'caught' || this.table.podezreni > .6 });
    easel.figure(v, 240, 158); for (let y = 0; y < 4; y++) for (let x = 170; x < 310; x++) { const i = (151 + Math.round(((x - 240) / 240) ** 2 * 16) + y) * VW + x; if (y > 1 && fb.d[i] === P2) fb.d[i] = hull.d[i]; }
    drawCoins(easel, 158, 166, Math.max(0, Math.min(30, this.table.banka)), { tall: 6 });
    const [fx, fy] = FIELD_AT[this.field]; if (this.stake && state !== 'caught' && !(state === 'result' && !this.mark.won && st > .5)) drawCoins(easel, fx, fy, this.stake + (state === 'result' && this.mark.won ? settle(this.field, this.stake, this.dice) : 0), { drop: Math.round(this.coinDrop * 9) });
    const rattle = state === 'shake' ? 1 : 0, out = state === 'roll' ? clamp(st * 7) - clamp((st - .5) * 2.5) : 0;
    const cup = [CUP[0] + rattle * Math.sin(t * 58) * 4 - out * 34, CUP[1] - rattle * (12 + Math.abs(Math.sin(t * 29)) * 9) - out * 22];
    if (this.dice) this.tumble(easel);
    drawCup(easel, cup[0], cup[1], out, state === 'bet' || state === 'shake');
    this.paintParts(easel);
    const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 3 : 0;
    easel.light({ from: 'noc', mood: 'soumrak', lights: [{ x: LAMP[0] + swing, y: LAMP[1] + 20, r: 112 + flick }, { x: 240 + swing * 2, y: 186, r: 150 + flick, plain: true }], shade: [[0, 0, 70, 150], [410, 0, 71, 150]] });
    const d = Math.round(this.jolt * 3 * Math.sin(t * 90)); if (d > 0) fin.copyWithin(d * VW, 0, fin.length - d * VW); else if (d < 0) fin.copyWithin(0, -d * VW);
  }
  /** Kostky letí z pohárku, třikrát se odrazí a zastaví. */
  tumble(easel) {
    const k = this.state === 'roll' ? clamp(this.st / 1.02) : 1, e = 1 - (1 - k) ** 2, hop = k < 1 ? Math.abs(Math.cos(k * Math.PI * 3.2)) * 30 * (1 - k) ** 1.2 : 0;
    this.dice.forEach((n, i) => { const [x1, y1] = DICE_AT[i], x = 370 + (x1 - 370) * e, y = 208 + (y1 - 208) * e, face = k < .93 ? 1 + (Math.floor(this.st * 22) * (i + 2) + i * 3) % 6 : n; easel.box(x - 8, y + 9, 17, 3, C.V1, 1); drawDie(easel, x + (this.jolt > .5 ? 2 : 0), y - hop * (i ? .8 : 1), face, k < .93 ? (this.st * (5 + i * 2)) % 1 : 0); });
  }
  /** Dva štamgasti v pološeru; hlavy se otočí, když se hází. */
  patrons(easel) {
    for (const [x, w, s] of [[104, 17, 1], [386, 20, 2]]) { const b = Math.sin(this.t * 1.1 * s) > .3 ? 1 : 0, turn = this.state === 'roll' || this.state === 'caught' ? Math.sign(240 - x) * 4 : Math.round(Math.sin(this.t * .4 + s) * 2); for (let j = 0; j < 62; j++) { const r = Math.round(w * Math.min(1, .55 + j / 26)); for (let i = -r; i < r; i++) if (106 + b + j < EDGE(x + i) - 1) easel.put(x + i, 106 + b + j, j < 3 ? P3 : P2, 1); } easel.disc(x + turn, 94 + b, 10, P2, 1); easel.disc(x + turn, 92 + b, 9, P3, 1); easel.box(x + turn - 13, 87 + b, 27, 3, P1, 1); easel.box(x + turn - 8, 79 + b, 17, 8, P1, 1); }
  }
  overlay(ctx) {
    const { state } = this;
    for (const id of FIELDS) { const [x, y] = FIELD_AT[id], on = id === this.field, below = id === 'sedm' ? 20 : 25; drawText(ctx, LABEL[id][0], x, y + below, on ? PAL.text[3] : PAL.text[1], { align: 'center' }); if (on && state === 'bet') { ctx.fillStyle = PAL.cloth[4]; const w = measure(LABEL[id][0]); for (let i = 0; i < w; i++) ctx.fillRect(x - w / 2 + i | 0, y + below + 10 + Math.round(Math.sin(i * .3 + this.t * 3) * .8), 1, 1); } }
    if (state === 'bet' && this.ctx.ui.screen === 'hud' && this.stake) {
      const [x, y] = FIELD_AT[this.field]; drawText(ctx, inflect(this.stake), x, y - 24 - Math.min(4, this.stake) * 3, PAL.lamp.fire[2], { align: 'center' });
      if (this.known) { drawRing(ctx, 26, 134, 5, 1, { small: true }); drawText(ctx, `Tohle už padlo. ${this.known[0]} a ${this.known[1]}.`, 36, 130, PAL.magic[1]); }
    }
    if (state === 'result' && this.dice) drawText(ctx, String(this.dice[0] + this.dice[1]), 240, 152, this.mark.won ? PAL.lamp.fire[2] : PAL.text[2], { align: 'center', k: 2 });
    if (this.table.hodu < 4 && this.ctx.ui.screen === 'hud' && !this.over) { if (state === 'bet') this.hints(ctx, [['A D', 'kam'], ['W S', 'kolik'], ['drž levé', 'třást'], ['E', 'Lichá']], 250, 372); else if (state === 'roll' && this.table.hodu > 1) this.hints(ctx, [[`kolečko / ${T.keys.heavy}`, 'drcnout do stolu']], 250, 372); }
  }
}
