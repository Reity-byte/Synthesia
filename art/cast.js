// Kdo jak vypadá: převádí stav z jádra (view) na pózy. Stejné tvary funkcí jako dřív: HeroArt, paintFoe.
// Reakce na ránu (bliknutí, třes, trhnutí, vlání) si bere z efektů přes easel.fx.
import { C } from './palette.js';
import { POSES, blend, drawHero, OX, OY } from './rig.js';
import { heroPose, contactPose, swoosh } from './heroview.js';
import { drawFoe, layDown } from './foes.js';
import { paintCast, paintKnots } from './spells.js';

const { R3, B2, B5, A2, P4 } = C;
const step = (v, n = 12) => Math.floor(v * n) / n, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SNAPPY = new Set(['run', 'dodge', 'airDodge', 'hurt', 'parry', 'sit']);
const LINGER = 7;                                        // kolik kroků po úderu ještě visí stopa

/** Hrdina s pamětí: přechody mezi pózami, nit na zápěstí, hadr a vlasy, které dobíhají za tělem. */
export class HeroArt {
  constructor() { this.reset(); }
  reset(x = 0, y = 0) {
    this.pose = null; this.t = 0; this.sway = this.swing = this.lift = 0; this.face = 1; this.arc = null; this.ghosts = [];
    this.thread = Array.from({ length: 9 }, () => ({ x, y: y - 14, px: x, py: y - 14 }));
  }
  /** 60× za sekundu; v má souřadnice grafiky */
  tick(v, { wind = 0 } = {}) {
    this.t += 1 / 60;
    if (Math.hypot(v.x - this.thread[0].x, v.y - this.thread[0].y) > 80) this.reset(v.x, v.y);
    const goal = v.pose ?? heroPose({ ...v, fight: v.fight ?? this.fx?.fighting, anim: v.anim === 'run' && Math.abs(v.vx) < 75 ? 'walk' : v.anim });
    this.pose = this.pose ? blend(this.pose, goal, v.phase ? .75 : SNAPPY.has(v.anim) ? 1 : .4) : goal;
    // hadr a vlasy: pružina, tělo a ruce zůstávají přesné
    if (v.facing !== this.face) { this.sway *= -1; this.swing *= -1; this.face = v.facing; }
    this.swing = (this.swing + (clamp(-(v.vx || 0) * v.facing / 22 - wind * 40 * v.facing, -9, 9) - this.sway) * .2) * .8; this.sway += this.swing;
    this.lift += (clamp((v.onGround ? 0 : v.vy || 0) / 45, -3, 6) - this.lift) * .25;
    // stopa úderu a mizející obrazy při úskoku
    if (v.phase === 'active' && this.arc?.key !== v.anim) this.arc = { key: v.anim, age: -1, left: 0 };
    if (v.phase === 'startup') this.arc = null;
    if (this.arc && ++this.arc.age > LINGER) this.arc.done = true;
    if (this.arc && !v.phase) this.arc = null;
    const { buf, wrist } = this.draw(v), th = this.thread, dodging = v.anim === 'dodge' || v.anim === 'airDodge';
    for (const g of this.ghosts) g.life--; this.ghosts = this.ghosts.filter(g => g.life > 0);
    if (dodging && (this.beat = (this.beat ?? 0) + 1) % 3 === 1) this.ghosts.push({ d: buf.d.slice(), w: buf.w, h: buf.h, x: v.x, y: v.y, facing: v.facing, life: 12 }); else if (!dodging) this.beat = 0;
    th[0].x = v.x + wrist[0] * v.facing; th[0].y = v.y + wrist[1];
    for (let i = 1; i < th.length; i++) {
      const a = th[i], nx = a.x + (a.x - a.px) * .9 + Math.sin(this.t * 4 - i * .8) * .05 - wind - v.facing * (v.onGround ? .055 : 0), ny = a.y + (a.y - a.py) * .9 + .09;
      a.px = a.x; a.py = a.y; a.x = nx; a.y = v.onGround ? Math.min(ny, v.y + 1) : ny;
    }
    for (let n = 0; n < 4; n++) for (let i = 1; i < th.length; i++) {
      const a = th[i - 1], b = th[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 1.8) / d;
      if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; }
    }
    for (let i = 1; i < th.length; i++) { const a = th[i - 1], b = th[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 2.6) { b.x = a.x + dx / d * 2.6; b.y = a.y + dy / d * 2.6; } } // nit se při pádu nenatáhne
  }
  draw(v) {
    let q = this.pose ?? heroPose(v);
    if (v.flinch > 0 && v.anim !== 'dead') q = blend(q, POSES.hurt(), v.flinch);
    const give = clamp((1 - (v.squash ?? 1)) * 9, -2, 3);  // dopad pokrčí kolena, odraz tělo natáhne
    q = { ...q, hy: q.hy + give, hem: q.hem * .45 + this.sway * .8, lift: this.lift, hair: this.sway };
    const drawn = drawHero(q, { blink: this.t % 3.4 < .12, hurt: v.flinch > .15 || v.anim === 'hurt' });
    return { ...drawn, ox: OX, oy: OY };
  }
  paint(easel, view) {
    this.fx = easel.fx; const v = easel.fx?.touch(view) ?? view, white = easel.fx ? v.flash > 0 : v.flash > .45;
    if (v.landed && v.phase === 'active') { const q = contactPose(v.anim); if (q) { this.pose = q; if (!this.arc || this.arc.key !== v.anim || this.arc.age < 1) this.arc = { key: v.anim, age: 1 }; const { wrist } = this.draw(v); this.thread[0].x = v.x + wrist[0] * v.facing; this.thread[0].y = v.y + wrist[1]; } }
    for (const g of this.ghosts) this.#ghost(easel, g, v.perfect);
    const down = v.anim === 'dead' && v.t > .12, art = this.draw(v);
    easel.figure(down ? layDown(art) : art, v.x, v.y, v.facing, white);
    if (down) return;
    for (let i = 1; i < this.thread.length; i++) {
      const a = this.thread[i - 1], b = this.thread[i];
      easel.seg(easel.wx(a.x), a.y, easel.wx(b.x), b.y, R3);
    }
    if (v.mana > 0) paintKnots(easel, this.thread, v.mana, this.t);
    if (v.anim === 'cast') paintCast(easel, v, this.t);
    if (this.arc && !this.arc.done) swoosh(this.arc.key, Math.max(0, this.arc.age), LINGER, (x, y, c) => easel.put(easel.wx(v.x) + x * v.facing, v.y + y, c, 3));
  }
  /** Obraz po úskoku: rastr v jedné barvě, řídne. Po dokonalém úskoku svítí. */
  #ghost(easel, g, perfect) {
    const c = perfect ? B5 : g.life > 6 ? B2 : P4, X = Math.round(easel.wx(g.x)), Y = Math.round(g.y) - OY + 1;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.d[y * g.w + x] && (g.life > 6 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0)) easel.put(X + (x - OX) * g.facing, Y + y, perfect && (x + y) % 4 === 0 ? A2 : c, perfect ? 3 : 1);
  }
}

/** Ostatní: kreslí je grafika podle stejných jmen animací. Pózy se mění 12× za sekundu, úder a reakce na ránu plynule. */
export function paintFoe(easel, view) {
  const v = easel.fx?.touch(view) ?? view, white = easel.fx && view.id ? v.flash > 0 : v.flash > .45;
  const art = drawFoe(v.kind, { ...v, t: v.phase ? v.t : step(v.t), look: v.look ?? (v.kind === 'kvicala' ? v.facing : undefined) });
  const mirrored = v.kind === 'kvicala' ? 1 : v.facing;     // Kvíčala jen otáčí oči
  easel.figure(art, v.x, v.y, mirrored, white);
}
