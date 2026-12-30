// Společné pro kovárnu i hernu: rozhovor, krátké repliky, částice, peníze a čas. Místo samo jen říká, co se děje.
import data from '../../design/vydelky.json' with { type: 'json' };
import { inForm } from '../../art/look.js';
import { rng } from '../../art/pix.js';
import { moodAt } from '../../art/scenes/sky.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawSpeech } from '../../ui/src/dialogue.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { T } from '../../ui/src/strings.cs.js';
import { debtOf } from './dice.js';

Object.assign(T.names, data.jmena);                        // kdo se jmenuje jak, i pro rozhovory na ulici
export const TEXTS = data;
export const inflect = n => `${n} ${n === 1 ? 'groš' : n > 1 && n < 5 ? 'groše' : 'grošů'}`;

export class Place {
  constructor(ctx) {
    this.ctx = ctx; this.t = 0; this.parts = []; this.timers = []; this.said = null; this.over = false; this.speaker = null; this.money = null;
    this.R = rng((ctx.game.run.today.minutes | 0) * 31 + 7); this.held = new Set();
  }
  get run() { return this.ctx.game.run; }
  get today() { return this.run.today; }
  get flags() { return this.today.flags; }
  get mood() { const m = moodAt(this.today.minutes); return m === 'usvit' ? 'dopoledne' : m; }
  get free() { return this.ctx.ui.screen === 'hud' && !this.over; }
  get debt() { return debtOf(this.today, data.herna); }
  sound(name, options) { this.ctx.sound?.(name, options); }
  rnd(a, b) { return a + this.R() * (b - a); }
  one(list) { return list[Math.floor(this.R() * list.length)]; }

  // --- peníze a čas: vždycky celé groše, nikdy pod nulu ---
  pay(amount, quiet = false) {
    amount = Math.max(-this.today.coins, Math.round(amount)); if (!amount) return 0;
    this.today.coins += amount; this.money = { amount: (this.money?.t < .4 ? this.money.amount : 0) + amount, t: 0 };
    if (!quiet) this.sound(amount > 0 ? 'world.coin.gain' : 'world.coin.spend'); return amount;
  }
  spend(minutes) { this.today.minutes = Math.min(1439, this.today.minutes + minutes); }
  save() { this.ctx.game.save(); }

  // --- řeč ---
  vars() { return { navraty: this.run.deaths, prani: this.run.keep.wish, grose: this.today.coins, dluh: this.debt, ma_na_dluh: this.today.coins >= this.debt, jazyk: this.today.stats?.jazyk ?? 1, um: this.today.stats?.um ?? 1, dobrych: this.today.prace?.dobrych ?? 0, pochuzka: this.flags.pochuzka ? 1 : 0 }; }
  talk(start) { this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: data.dialogy, start, vars: this.vars(), at: this.heads() }); }
  say(who, text, seconds = 2.4) { this.said = { who, text: inForm(text), t: 0, left: seconds }; this.sound(`talk.${who}`); }
  choice({ set }) { if (!set) return; const [key, value] = set.split('='); this.flags[key] = value === 'true' ? true : value; this.save(); }
  talkEnd(go) { this.echo = true; this.ctx.ui.show('hud'); this.go(go); }
  later(seconds, fn) { this.timers.push({ left: seconds, fn }); }
  leave() { if (this.over) return; this.over = true; this.save(); this.ctx.done(); }
  close() { this.over = true; this.timers = []; }

  // --- krok ---
  add(x, y, vx, vy, c, life, g = 260) { if (this.parts.length < 220) this.parts.push({ x, y, vx, vy, c, life, g }); }
  /** echo: stisk, který právě zavřel rozhovor, nesmí hned něco udělat i na místě. */
  action(name, down) { if (!this.free || (this.echo && down)) return; if (down) this.held.add(name); else this.held.delete(name); this.press?.(name, down); }
  update(dt) {
    this.t += dt; this.echo = false;
    if (!this.free) this.held.clear();
    for (const q of [...this.timers]) if ((q.left -= dt) <= 0) { this.timers.splice(this.timers.indexOf(q), 1); q.fn(); }
    for (const p of this.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (this.floor && p.y > this.floor && p.vy > 0) { p.y = this.floor; p.vy *= -.35; p.vx *= .6; } } this.parts = this.parts.filter(p => p.life > 0);
    if (this.said) { this.said.t += dt; if ((this.said.left -= dt) <= 0) this.said = null; }
    if (this.money && (this.money.t += dt) > 2.2) this.money = null;
    this.tick(dt);
  }
  paintParts(easel, back = false) { for (const p of this.parts) if ((p.g < 0) === back) easel.put(p.x, p.y, p.c, 3); }

  // --- nad světem ---
  draw(ctx) {
    this.overlay?.(ctx);
    this.speech(ctx);
    purse(ctx, this.today.coins, this.money, this.t);
  }
  speech(ctx) {
    if (this.said && this.ctx.ui.screen !== 'talk') { const at = this.heads()[this.said.who] ?? [240, 100]; drawSpeech(ctx, this.said.who, this.said.text, at, { t: this.said.t, calm: this.ctx.ui.settings?.calm }); }
  }
  hints(ctx, rows, y, right) { hints(ctx, rows, y, right); }
}

/** Nápověda dole: jen dokud je potřeba. rows = [[klávesa, co dělá]] */
export function hints(ctx, rows, y = 250, right = 462) {
  const w = rows.reduce((n, [k, s]) => n + measure(k) + measure(s) + 24, -14); let x = right - w;
  drawBrush(ctx, x - 14, y - 4, w + 40, 15, PAL.ink, { seed: 6 });
  for (const [k, s] of rows) { drawText(ctx, k, x, y, PAL.hemp[3], { shade: null }); x += measure(k) + 6; drawText(ctx, s, x, y, PAL.text[2], { shade: null }); x += measure(s) + 18; }
}

/** Měšec: s penězi tloustne. Číslo se ukáže vedle něj, přírůstek nad ním. `drawn` říká pouličnímu měšci, že už jeden na obrázku je. */
export function purse(ctx, coins, change, t) {
  purse.drawn = true;
  const fat = 1 - Math.exp(-coins / 45), jump = change && change.t < .3 ? Math.sin(change.t / .3 * Math.PI) * 3 : 0, cx = 26, base = 258, h = Math.round(11 + fat * 9), w = 7 + fat * 7;
  const box = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), a, b); };
  for (let j = -1; j <= h; j++) { const k = clamp(j / h), r = Math.round(w * Math.sin(Math.min(1, .18 + k * .95) * Math.PI * .62) + (j > h - 2 ? -2 : 0)); box(cx - r - 1, base - h + j - jump, r * 2 + 3, 1, PAL.ink); if (j >= 0 && j < h) { box(cx - r, base - h + j - jump, r * 2 + 1, 1, PAL.wood[2]); box(cx - r, base - h + j - jump, Math.ceil(r * .7), 1, PAL.wood[3]); if (j > h * .6) box(cx + r * .2, base - h + j - jump, Math.ceil(r * .6), 1, PAL.wood[1]); } }
  box(cx - 5, base - h - 5 - jump, 11, 5, PAL.ink); box(cx - 4, base - h - 5 - jump, 3, 3, PAL.wood[3]); box(cx, base - h - 4 - jump, 4, 3, PAL.wood[2]); box(cx - 4, base - h - 1 - jump, 9, 2, PAL.hemp[3]); box(cx + 5, base - h - jump, 1, 5, PAL.hemp[2]);
  drawBrush(ctx, cx + w - 1, base - 12, measure(String(coins)) + 30, 15, PAL.ink, { seed: 9 });      // číslo musí jít přečíst na každé podlaze
  drawText(ctx, String(coins), cx + w + 8, base - 8, PAL.text[3]);
  if (change) drawBrush(ctx, cx + w - 1, base - 24 - Math.min(6, change.t * 14), 34, 14, PAL.ink, { seed: 4 });
  if (change) drawText(ctx, `${change.amount > 0 ? '+' : '–'}${Math.abs(change.amount)}`, cx + w + 8, base - 20 - Math.min(6, change.t * 14), change.amount > 0 ? PAL.lamp.fire[2] : PAL.text[1], { alpha: clamp((2.2 - change.t) * 6) });
}
