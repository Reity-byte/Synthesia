// Hlídka na Velkém trhu: dalekohled z pavlače, dav pod ním a jeden, kdo má cizí měšec.
import { DISTRICTS } from '../../art/scenes/city/index.js';
import '../../art/scenes/city/folk.js';
import { drawWalker } from '../../art/scenes/townsfolk.js';
import { drawWindow } from '../../art/houses.js';
import { drawSky } from '../../art/scenes/sky.js';
import { LAYER } from '../../art/light.js';
import { C } from '../../art/palette.js';
import { CITY } from '../city/places.js';
import { VH, VW } from '../easel.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { DATA, memoOf } from './common.js';
import { LANES, Market } from './market.js';
import { Room } from './room.js';

const RULES = DATA.kapsari, CAM = 868, LENS = 45, AWNINGS = [[950, 72, C.V4, C.V2], [1034, 72, C.A2, C.A1], [1118, 72, C.P5, C.P3]];
let art = null;

export class Watch extends Room {
  constructor(ctx) { super(ctx); this.where = 'kapsari'; art ??= DISTRICTS.trh(CITY.trh); this.market = new Market(this.run); this.x = 240; this.y = 205; this.flash = []; this.say('jitka', RULES.slova.start, 3.4); }
  heads() { return { jitka: [66, 150], kluk: [130, 176], hrdina: [240, 250], mysl: [240, 250] }; }
  get panel() { return true; }
  press(name, down) { if (down && ['interact', 'light', 'jump'].includes(name)) this.call(); }
  point(x, y, click) { this.x = clamp(x, 10, 470); this.y = clamp(y, 150, 262); if (click && this.free) this.call(); return true; }
  call() {
    if (this.closed || this.cool > 0) return; const got = this.market.call(this.x, this.y), w = RULES.slova; if (!got) return; this.cool = .7;
    if (got === 'kluk') { this.sound('crowd.ooh'); return this.talk('prace.kluk'); }
    if (got === 'chyten') { this.sound('crowd.clap'); this.flash.push({ x: this.x, y: this.y, t: 0, good: true }); this.say('jitka', this.any(w.chyten), 2); } else { this.sound('ui.deny'); this.say('jitka', got === 'brzo' ? w.brzo : this.any(w.omyl), 2.6); }
  }
  go(id) {
    if (id === '@prace_kluk_0') { memoOf(this.run).kluk = 0; this.market.took(); this.save(); return; }
    if (id === '@prace_kluk_1') { memoOf(this.run).kluk = 1; this.save(); return this.talk('prace.kluk.pusten'); }
  }
  end() { if (this.closed) return; this.closed = true; const { plat, konec, xp } = this.market.finish(); this.spend(RULES.minut); if (plat) { this.money = { amount: plat, t: 0 }; this.sound('world.coin.gain'); } this.say('jitka', RULES.konec[konec], 3.2); this.reward(xp); this.save(); this.later(3.2, () => this.leave()); }
  back() { this.sound('ui.back'); if (!this.closed) { this.closed = true; this.market.finish(); this.spend(RULES.minut / 2); this.save(); } this.leave(); return true; }
  tick(dt) {
    this.cool = Math.max(0, (this.cool ?? 0) - dt); for (const f of this.flash) f.t += dt; this.flash = this.flash.filter(f => f.t < 1); if (!this.free || this.closed) return;
    const k = 135 * dt, h = this.held; this.x = clamp(this.x + ((h.has('right') ? k : 0) - (h.has('left') ? k : 0)), 10, 470); this.y = clamp(this.y + ((h.has('down') ? k : 0) - (h.has('up') ? k : 0)), 150, 262);
    this.market.step(dt); for (const e of this.market.events.splice(0)) { if (e.co === 'kradez') { this.flash.push({ x: e.x, y: e.y - 18, t: 0 }); this.sound('dice.coin', { gain: .35 }); } else { this.sound('ui.back'); this.say('jitka', RULES.slova.utekl, 2); } }
    if (this.market.done) this.end();
  }

  paint(easel) {
    const { t, mood } = this, { fb, depth } = easel; easel.cam = CAM; easel.drop = 0; easel.rise = 0; easel.ground = 224; drawSky(fb, depth, CAM, t, mood);
    for (const l of art.layers) l.pix.blit(fb, Math.round(l.x - CAM * l.k), l.y ?? 0, false, LAYER[l.depth], depth); art.back?.blit(fb, 60 - Math.round(CAM * .78), 0, false, LAYER.BACK, depth); art.main.blit(fb, -CAM, 0, false, 1, depth); 
    for (let y = 224; y < VH; y++) for (let x = 0; x < VW; x++) { const c = art.ground.get(x + CAM, y); if (c) { fb.d[y * VW + x] = c === 60 ? C.A2 : c; depth[y * VW + x] = 1; } }
    art.main.windows.forEach((w, n) => { const x = w.x - CAM; if (x > -30 && x < VW + 30) drawWindow(fb, x, w.y, { ...w, lit: false, t }); });
    easel.cam = 0; for (const [ax, w, c, d] of AWNINGS) for (let i = 0; i < w; i++) { const x = ax - CAM + i, odd = (i >> 3) & 1, y = 167 + Math.round(Math.sin(i / w * Math.PI) * 2); easel.box(x, y, 1, 7, odd ? c : C.B4); easel.put(x, y - 1, C.P1); easel.box(x, y + 7, 1, 3 + ((i & 7) > 1 && (i & 7) < 6 ? 2 : 0), odd ? d : C.B3); }
    art.near?.blit(fb, -CAM, 0, false, 1, depth);
    for (const p of [...this.market.people].sort((a, b) => a.lane - b.lane || a.x - b.x)) this.person(easel, p);
    for (const f of this.flash) if (f.t < .45 && !f.good) for (let a = 0; a < 6; a++) { const r = 3 + f.t * 14; easel.put(f.x + Math.cos(a * 1.05) * r, f.y + Math.sin(a * 1.05) * r, C.F4, 3); easel.put(f.x + Math.cos(a * 1.05) * (r - 1), f.y + Math.sin(a * 1.05) * (r - 1), C.F3, 3); }
    this.lens(easel); easel.light({ from: mood, mood, lights: [{ x: this.x, y: this.y, r: LENS + 10, plain: true }] });
  }
  person(easel, p) {
    const y = LANES[p.lane], walk = p.thief === 'lepi' || p.thief === 'bezi' || !(p.wait > 0); easel.shadow(p.x, y + 1, 7, C.P2); const a = drawWalker({ kind: p.kind, seed: p.seed, t: this.t + p.seed, anim: walk ? 'walk' : 'idle', stride: p.stride, talking: false }); a.buf.outline(C.P1);
    const [x0, y0] = [Math.round(p.x) - (p.face > 0 ? a.ox : 71 - a.ox), y - a.oy + 1]; easel.blit(a.buf, x0, y0, { flip: p.face < 0, depth: 1 });
    // ruka po cizím opasku, potom cizí měšec v ruce
    if (p.thief === 'lepi' && p.close > .5) { const s = p.mark.face; easel.seg(p.x + s * 3, y - 20, p.x + s * 10, y - 16, C.P1, 1); easel.disc(p.x + s * 10, y - 16, 1, C.S3, 1); }
    if (p.thief === 'bezi') { const x = p.x + p.face * 8, b = y - 15 + (Math.floor(p.stride / 7) & 1); easel.disc(x, b, 3, C.P1, 1); easel.disc(x, b, 2, C.W5, 1); easel.put(x, b - 3, C.F3, 1); easel.put(x - 1, b - 1, C.F4, 1); }
    if (p.robbed) { const b = y - 48 + Math.round(Math.sin(this.t * 8)); easel.box(p.x, b, 2, 5, C.B5, 3); easel.box(p.x, b + 6, 2, 2, C.B5, 3); }
  }
  /** Dalekohled: dvojnásobné zvětšení toho, co je pod ním, v mosazné obroučce. */
  lens(easel) {
    const { fb, depth } = easel, X = Math.round(this.x), Y = Math.round(this.y), r = LENS, col = [], dep = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const x = clamp(X + (i >> 1), 0, VW - 1), y = clamp(Y + (j >> 1), 0, VH - 1); col.push(fb.d[y * VW + x]); dep.push(depth[y * VW + x]); }
    let n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) easel.put(X + i, Y + j, col[n], dep[n++]);
    for (let a = 0; a < 560; a++) { const q = a / 420 * Math.PI * 2, lit = Math.cos(q + 2.3); for (const [d, c] of [[1, C.P1], [2, lit > .3 ? C.W5 : C.W3], [3, lit > .6 ? C.F4 : lit > -.2 ? C.W4 : C.W2], [4, C.P1]]) easel.put(X + Math.cos(q) * (r + d), Y + Math.sin(q) * (r + d), c, 3); }
    easel.box(X - 3, Y, 2, 1, C.B5, 3); easel.box(X + 2, Y, 2, 1, C.B5, 3); easel.box(X, Y - 3, 1, 2, C.B5, 3); easel.box(X, Y + 2, 1, 2, C.B5, 3);
  }
  overlay(ctx) { const m = this.market; drawText(ctx, `Chyceno ${m.caught}`, 470, 14, PAL.text[3], { align: 'right' }); if (m.wrong) drawText(ctx, `Omylů ${m.wrong} ze ${RULES.chyb}`, 470, 26, PAL.text[2], { align: 'right' }); }
  draw(ctx) { super.draw(ctx); if (this.free && !this.closed) this.hints(ctx, [['W A S D', 'dalekohled'], ['E', 'to je on'], ['Esc', 'odejít']], 258, 466); }
}
