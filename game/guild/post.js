// Vývěska na Hradbách zblízka: lovecká mapa, když u ní hrdina stojí venku, a žebříček cechů na praporech.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { bannerPix } from '../../art/rivals.js';
import CIZI from '../../design/cechy.json' with { type: 'json' };
import { inForm } from '../../art/look.js';
import { drawBrush } from '../../ui/src/brush.js';
import { wrap } from '../../ui/src/dialogue.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL } from '../../ui/src/palette.js';
import { Place } from '../work/place.js';
import { Atlas } from './atlas.js';
import { VOICE } from './voice.js';
import { catchUp } from './rules.js';
import { ladder } from './rivals.js';
import data from '../../design/cech.json' with { type: 'json' };

/** Mapa bez domu: co by v domě řekla Vydra, si tu hrdina domyslí sám. */
export class Post extends Place {
  constructor(ctx) { super(ctx); catchUp(this.run); this.desk = new Atlas(this); }
  panel = true;
  get quiet() { return data.hlasky.vsichni_venku; }
  heads() { const at = { hrdina: [240, 200], mysl: [240, 200] }; this.desk?.folk.forEach((id, i) => { at[id] = [this.desk.fx(i), 202]; }); return at; }
  say(who, text, seconds) { super.say(who === 'vydra' ? 'mysl' : who, text, seconds); }
  sound(name, options) { const v = name.startsWith('talk.') && VOICE[name.slice(5)]; if (name === 'talk.mysl') return; super.sound(v ? `talk.${v[0]}` : name, v ? { pitch: v[1], ...options } : options); }
  sent() {}
  goal(job) { this.ctx.story.wilds?.setGoal({ place: job.misto, x: null, label: job.nazev }); }
  press(name, down) { if (down) this.desk.key(name); }
  point(x, y, click) { return this.free && Boolean(this.desk.point(x, y, click)); }
  back() { if (!this.free) return false; if (!this.desk.back()) this.leave(); return true; }
  tick(dt) { this.desk.update(dt); }
  paint(easel) { this.desk.paint(easel); }
  overlay(ctx) { this.desk.overlay(ctx); }
}

const { P1, P2, P3, V1, V2, V3, B1, B2, B3, W1, W2, W3, W5, F3, F4 } = C, T = CIZI.zebricek;
let wall = null;
/** Hradební zeď s kůly, na kterých prapory visí. */
function buildWall() {
  const p = new Pix(481, 271), r = rng(77); p.rect(0, 0, 481, 271, P2);
  for (let y = 0, k = 0; y < 271; y += 17, k++) for (let x = -(k * 23 % 34); x < 481; x += 34 + (k * 7 + x) % 9) { const c = r(); p.rect(x + 1, y + 1, 36, 15, c > .7 ? B1 : c > .3 ? P3 : V1); p.rect(x + 1, y + 1, 36, 1, c > .5 ? B2 : B1); p.rect(x + 1, y + 15, 36, 1, P1); if (c > .8) for (let i = 0; i < 9; i++) p.px(x + r() * 32, y + 2 + r() * 12, V2); }
  for (const [x, n] of [[0, 90], [470, 120]]) for (let i = 0; i < n; i++) { const y = r() * 200, q = (1 - y / 240) * 26 * r(); p.disc(x ? x + 10 - q : q, y, 1.6, r() > .5 ? V2 : r() > .5 ? V3 : V1); }
  p.rect(0, 238, 481, 33, W1); p.rect(0, 238, 481, 2, W3); return p;
}
/** Prapory visí tím výš, čím má cech větší jméno. */
export class Ladder extends Place {
  constructor(ctx) { super(ctx); catchUp(this.run); this.rows = ladder(this.run); this.pick = Math.max(0, this.rows.findIndex(r => r.my)); }
  panel = true;
  heads() { return { hrdina: [240, 210], mysl: [240, 210] }; }
  x(i) { return Math.round(240 + (i - (this.rows.length - 1) / 2) * 72); }
  y(i) { return 22 + i * 17; }
  press(name, down) { if (!down) return; const d = name === 'left' ? -1 : name === 'right' ? 1 : 0; if (d) { this.pick = (this.pick + d + this.rows.length) % this.rows.length; this.sound('ui.move'); } else if (name === 'interact') this.leave(); }
  point(x, y, click) { const i = this.rows.findIndex((_, n) => Math.abs(this.x(n) - x) < 22 && y > this.y(n) - 8 && y < this.y(n) + 104); if (click && i >= 0) { this.pick = i; this.sound('ui.move'); } return i >= 0; }
  back() { if (!this.free) return false; this.leave(); return true; }
  tick() {}
  paint(easel) {
    wall ??= buildWall(); easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.depth.fill(1); wall.blit(easel.fb, 0, 0, false, 1, easel.depth); const lights = [];
    this.rows.forEach((r, i) => {
      const flag = bannerPix(r.id, this.t + i * .4), X = this.x(i), Y = this.y(i), on = i === this.pick; for (let a = 0; a < flag.w * 1.6; a++) for (let b = 0; b < flag.h * 1.6; b++) { const c = flag.d[(b / 1.6 | 0) * flag.w + (a / 1.6 | 0)]; if (!c) continue; easel.put(X - 23 + a, Y + b, c, 1); }
      easel.seg(X - 22, Y + 4, X, Y - 9, W5, 1); easel.seg(X + 22, Y + 4, X, Y - 9, W5, 1); easel.disc(X, Y - 10, 2, B3, 1); lights.push({ x: X, y: Y + 40, r: on ? 86 : 44, plain: !on });
    });
    const f = Math.sin(this.t * 9) * 3; for (const x of [22, 458]) { easel.box(x - 2, 196, 5, 44, W2, 3); easel.disc(x, 192, 5, F3, 3); easel.disc(x, 190 + (f > 0 ? 1 : 0), 3, F4, 3); lights.push({ x, y: 190, r: 74 + f }); }
    easel.light({ from: 'soumrak', mood: 'soumrak', lights, shade: [] });
  }
  overlay(ctx) {
    this.rows.forEach((r, i) => { const lines = wrap(r.jmeno, 68), y = this.y(i) + 80; lines.forEach((s, k) => drawText(ctx, s, this.x(i), y + k * 11, i === this.pick ? PAL.text[3] : PAL.text[2], { align: 'center' })); });
    const r = this.rows[this.pick], text = [`${T.radek.replace('{n}', this.pick + 1).replace('{jmeno}', r.jmeno).replace('{t}', r.trida)}`, r.my ? null : CIZI.cechy[r.id].uvod].filter(Boolean), rows = [text[0], ...text[1] ? wrap(text[1], 330) : this.rows.some(q => q.my) ? [] : [inForm(T.ty)]];
    rows.forEach((s, i) => { const w = measure(s); drawBrush(ctx, 240 - w / 2 - 14, 214 + i * 14, w + 44, 17, PAL.ink, { seed: i + 3 }); drawText(ctx, s, 240, 219 + i * 14, i ? PAL.text[3] : PAL.hemp[3], { align: 'center' }); });
  }
}
