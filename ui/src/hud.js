// HUD bez panelů: život je pruh látky na hřebíku, kryt napjatý provázek,
// návraty po smrti jsou kroužky navlečené na hřebíku,
// soupeř je lano ohrady, které se trhá.
import { W, PAL, clamp, hash, toward } from './palette.js';
import { Strand, Gauge } from './strand.js';
import { Lettering } from './lettering.js';
import { drawText } from './font.js';
import { drawRing } from './ring.js';
const X = 40, Y = 17, LEN = 132, TH = 9;
export class Hud {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.cloth = new Strand(LEN, { tension: 700, damp: 2.2 }); this.cord = new Strand(LEN, { tension: 2600, damp: 5 }); this.rope = new Strand(220, { tension: 1500, damp: 3 }); this.enter(); }
  enter() { this.t = 0; this.hp = new Gauge(); this.st = new Gauge(); this.foe = new Gauge(); this.bits = []; this.foeName = null; this.foeIn = 0; this.num = 0; this.tired = 0; this.seen = new Map(); this.lastFoe = null; this.current = null; }
  /** Lano patří tomu, koho hráč trefil naposled; jinak prvnímu živému. */
  pick({ foes = [] }) { let best = foes.find(f => f.id === this.lastFoe && (f.hp > 0 || this.foe.lag > .01)) || foes.find(f => f.hp > 0) || null;
    for (const f of foes) { const was = this.seen.get(f.id); if (was !== undefined && f.hp < was) best = f; this.seen.set(f.id, f.hp); } this.lastFoe = best?.id; return best; }
  tear(x, y, n, colors, sp = 1) { for (let i = 0; i < n && this.bits.length < 160; i++) this.bits.push({ x: x + Math.random() * 10 - 5, y: y + Math.random() * 9, vx: (Math.random() * 60 - 10) * sp, vy: -Math.random() * 60 * sp, w: 2 + Math.random() * 4 | 0, p: Math.random() * 6, c: colors[Math.random() * colors.length | 0], t: 1 + Math.random() }); }
  action(a) { if (a === 'back') this.emit('ui:pause'); }
  update(dt, state) {
    this.t += dt; const foe = this.current = this.pick(state), calm = this.opts.calm;
    const ratio = clamp(state.hp / state.maxHp), lost = this.hp.update(dt, ratio);
    if (lost < 0) { this.num = 1.6; const at = ratio * LEN; this.cloth.hit(at, calm ? 60 : 110 + -lost * 260, 12); this.tear(X + at, Y, 5 - lost * 60 | 0, PAL.cloth.slice(1, 4)); }
    if (lost > 0) { this.num = 1.6; this.cloth.hit(this.hp.lag * LEN, 50); }
    const s = clamp(state.guard / state.maxGuard), ds = this.st.update(dt, s); if (ds < -.02) this.cord.hit(LEN / 2, calm ? 30 : 160, 14); this.tired = toward(this.tired, s < .2 ? 1 : 0, 8, dt);
    this.num -= dt;
    if (foe && foe.id !== this.foeName) { this.foeName = foe.id; this.foe.reset(); this.foeIn = 0; this.foeText = Lettering.text(foe.name, W / 2, 226, 2, 'center'); }
    if (!foe) this.foeName = null;
    if (foe) { this.foeIn += dt; const df = this.foe.update(dt, clamp(foe.hp / foe.maxHp)); if (df < 0) { const at = this.foe.v * 220; this.rope.hit(at, calm ? 60 : -260, 10); this.tear(130 + at, 246, 5, PAL.hemp.slice(1), .8); } }
    const T = this.t, wind = calm ? 0 : 1;
    this.cloth.update(dt, i => wind * (Math.sin(T * 5.2 - i * .085) * 85 + Math.sin(T * 2.1 - i * .03) * 45) * (i / LEN)); this.cord.update(dt); this.rope.update(dt);
    for (const b of this.bits) { b.t -= dt * .8; b.vy += 150 * dt; b.vx *= 1 - dt; b.x += (b.vx + Math.sin(T * 7 + b.p) * 26) * dt; b.y += Math.min(b.vy, 60) * dt; } this.bits = this.bits.filter(b => b.t > 0);
  }
  draw(ctx, state) {
    const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h); }, C = PAL.cloth, S = PAL.hemp, { cloth: q, cord: g } = this;
    const live = this.hp.shown * LEN, lag = this.hp.lag * LEN, low = this.hp.v < .28, beat = low && !this.opts.calm ? Math.max(0, Math.sin(this.t * 6)) : 0;
    // tři kroužky vedle hřebíku; puklý už nevrátí. Na lehkou visí jeden celý
    const left = state.returnsLeft, n = Number.isFinite(left) ? 3 : 1; for (let i = 0; i < n; i++) drawRing(ctx, X - 10 - (n - 1 - i) * 10, Y + 5, 5, left > i ? 0 : 1, { small: true });
    // látka; za utrženým koncem zůstávají holé osnovní nitě = plný život
    for (let i = 0; i < LEN; i++) {
      const y = Y + q.y[i] + Math.sin(i / LEN * 3.14) * 3, sl = q.y[Math.min(LEN, i + 2)] - q.y[Math.max(0, i - 2)], edge = live - i;
      if (i < lag) { const rag = edge < 5 && edge >= 0 ? (hash(i, 3) * 5 | 0) : 0, on = edge >= 0, h = TH - rag + (hash(i, 8) > .85 ? 1 : 0);
        box(X + i, y - 1, 1, h + 2, PAL.ink); let t = 2 + (sl > .55 ? 1 : sl < -.55 ? -1 : 0) + (beat > .5 ? 1 : 0); if (!on) { box(X + i, y, 1, h, S[3]); continue; }
        box(X + i, y, 1, h, C[clamp(t, 0, 4)]); box(X + i, y, 1, 1, C[Math.min(4, t + 1)]); box(X + i, y + h - 1, 1, 1, C[Math.max(0, t - 1)]); if (i % 6 < 3) box(X + i, y + h - 3, 1, 1, S[2]); }
      else { box(X + i, y, 1, 4, PAL.ink); box(X + i, y + 1, 1, 1, PAL.thread); box(X + i, y + 5, 1, 3, PAL.ink); if (i % 9 !== 4) box(X + i, y + 6, 1, 1, S[2]); }
    }
    // provázek krytu: plný je napjatý, prolomený se prověsí
    const st = this.st.shown, sag = (1 - st) * 9;
    for (let i = 0; i <= LEN; i++) { const y = Y + 19 + g.y[i] * .35 + Math.sin(i / LEN * 3.14) * sag + (this.tired > .3 && !this.opts.calm ? Math.sin(this.t * 40 + i) * .6 : 0), on = i <= st * LEN;
      box(X + i, y - 1, 1, 4, PAL.ink); box(X + i, y, 1, on ? 2 : 1, on ? PAL.guard[this.tired > .5 ? 0 : 1] : S[1]); }
    for (const [a, b] of [[X - 1, Y + 1], [X + LEN, Y + 1], [X - 1, Y + 18], [X + LEN, Y + 18]]) { box(a - 2, b - 1, 5, 5, PAL.ink); box(a - 1, b, 3, 3, S[1]); box(a - 1, b, 2, 1, S[3]); }
    const keep = this.opts.settings.numbers; if (this.num > 0 || keep) drawText(ctx, `${Math.max(0, Math.ceil(state.hp))}`, X + LEN + 10, Y + 3, low ? C[4] : PAL.text[3], { alpha: keep ? 1 : clamp(this.num * 3) });
    if (this.current) this.drawFoe(ctx, this.current, box);
    for (const b of this.bits) box(b.x, b.y, Math.max(1, b.w * Math.abs(Math.sin(this.t * 6 + b.p))), 2, b.c);
  }
  drawFoe(ctx, foe, box) {
    const x0 = 130, y0 = 248, S = PAL.hemp, n = 220 * clamp(this.foeIn / .7) | 0, live = this.foe.shown * 220, lag = this.foe.lag * 220, r = foe.boss ?? foe.maxHp >= 300 ? 4 : 2;
    for (let i = 0; i < n; i++) { const y = y0 + this.rope.y[i] * .7 + Math.sin(i / 220 * 3.14) * (foe.staggered ? 10 : 5);
      if (i < lag) { const on = i < live, tw = (i + 600) % 8, end = live - i < 6 && on; box(x0 + i, y - r - 1, 1, r * 2 + 3, PAL.ink);
        for (let j = -r; j <= r; j++) { if (end && hash(i, j) > .55) continue; const k = (tw + j + 8) % 8; box(x0 + i, y + j, 1, 1, !on ? PAL.text[3] : k < 1 ? S[0] : j === -r ? S[3] : k < 4 ? S[2] : S[1]); } }
      else { const z = y + Math.sin(i * .5) * 1.2 | 0; box(x0 + i, z - 1, 1, 3, PAL.ink); if (i % 9) box(x0 + i, z, 1, 1, PAL.thread); } }
    for (const x of [x0 - 4, x0 + n]) { box(x - 1, y0 - 9, 6, 18, PAL.ink); box(x, y0 - 8, 4, 16, S[0]); box(x, y0 - 8, 1, 16, S[1]); for (let j = -3; j < 4; j += 2) box(x - 1, y0 + j, 6, 1, S[2]); }
    if (this.opts.settings.numbers && this.foeIn > .7) drawText(ctx, `${Math.ceil(foe.hp)}`, x0 + 234, y0 - 3, PAL.text[3]);
    const c = this.foeText, m = clamp((this.foeIn - .3) / .6) * c.p.length | 0; ctx.fillStyle = PAL.ink; for (let i = 0; i < m; i++) ctx.fillRect(c.x + c.p[i][0] - 1, c.y + c.p[i][1] - 1, 3, 3);
    ctx.fillStyle = PAL.text[3]; for (let i = 0; i < m; i++) ctx.fillRect(c.x + c.p[i][0], c.y + c.p[i][1], 1, 1);
  }
}
