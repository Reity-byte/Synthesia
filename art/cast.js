// Kdo jak vypadá: převádí stav z jádra (view) na pózy. Stejné tvary funkcí jako dřív: HeroArt, paintFoe.
// Reakce na ránu (bliknutí, třes, trhnutí, vlání) si bere z efektů přes easel.fx.
import { C } from './palette.js';
import { POSES, blend, drawHero, OX, OY } from './rig.js';
import { heroPose, contactPose, swoosh } from './heroview.js';
import { drawFoe, layDown } from './foes.js';
import { paintCast, paintKnots } from './spells.js';
import { armContact, armPose, armTrail, heldBehind, unarmed } from './arms.js';
import { auraOf, drawAura, drawWeapon } from './weapons.js';
import { SKIN, current } from './look.js';

const { R3, B2, B3, B4, B5, A2, P4 } = C;
const step = (v, n = 12) => Math.floor(v * n) / n, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SNAPPY = new Set(['run', 'dodge', 'airDodge', 'hurt', 'parry', 'sit']);
const LINGER = 7;                                        // kolik kroků po úderu ještě visí stopa

/** Druhý sek: červená ozvěna rány, o kousek výš a obráceně, ať je poznat, že sekla podruhé. */
export function drawSecondCut(easel, { shown: v, x, y, facing, age, weapon }) {
  if (age < 0) return; const a = armed(v), ground = y - easel.drop;
  swoosh(v.anim, 1 + age * 60 * .6, LINGER, (i, j, c) => { const h = -20 - (j + 20) * .8; easel.put(easel.wx(x) + (i + 3) * facing, Math.min(ground + h, ground + 1), c, 3); }, { shape: a, ramp: auraOf(weapon)?.ramp ?? RED });
}
const RED = [C.P2, C.R1, C.R2, R3], armed = v => v.weapon ? armTrail(v) : undefined;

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
    const kind = v.weapon?.druh ?? null; if (kind !== this.kind) { this.kind = kind; this.pose = null; this.arc = null; }
    this.#blink(v);
    if (Math.hypot(v.x - this.thread[0].x, v.y - this.thread[0].y) > 80) this.reset(v.x, v.y);
    const now = { ...v, fight: v.fight ?? this.fx?.fighting, anim: v.anim === 'run' && Math.abs(v.vx) < 75 ? 'walk' : v.anim };
    const goal = v.pose ? kind ? unarmed(v.pose) : v.pose : kind ? armPose(now) : heroPose(now);
    this.pose = this.pose ? blend(this.pose, goal, v.phase ? .75 : SNAPPY.has(v.anim) ? 1 : .4) : goal;
    // hadr a vlasy: pružina, tělo a ruce zůstávají přesné
    if (v.facing !== this.face) { this.sway *= -1; this.swing *= -1; this.face = v.facing; }
    this.swing = (this.swing + (clamp(-(v.vx || 0) * v.facing / 22 - wind * 40 * v.facing, -9, 9) - this.sway) * .2) * .8; this.sway += this.swing;
    this.lift += (clamp((v.onGround ? 0 : v.vy || 0) / 45, -3, 6) - this.lift) * .25;
    // stopa úderu a mizející obrazy při úskoku
    const key = v.anim + (v.hit > 1 ? v.hit : ''); if (v.phase === 'active' && this.arc?.key !== key) this.arc = this.#arc(v, key, -1);
    if (v.phase === 'startup' && !(v.hit > 1)) this.arc = null;
    if (this.arc && ++this.arc.age > LINGER) this.arc.done = true;
    if (this.arc?.shape?.long && v.phase === 'active') { this.arc.age = Math.min(this.arc.age, 1); this.arc.done = false; }
    if (this.arc && !v.phase && !this.arc.still) this.arc = null; if (this.arc?.done && !v.phase) this.arc = null;
    const art = this.draw(v), { buf, wrist } = art, th = this.thread, dodging = v.anim === 'dodge' || v.anim === 'airDodge';
    if (this.streak && ++this.streak.age > 9) this.streak = null;
    for (const g of this.ghosts) g.life--; this.ghosts = this.ghosts.filter(g => g.life > 0);
    if ((dodging || v.sprint) && (this.beat = (this.beat ?? 0) + 1) % 3 === 1) this.ghosts.push({ d: buf.d.slice(), w: buf.w, h: buf.h, x: v.x, y: v.y, facing: v.facing, life: 12 }); else if (!dodging && !v.sprint) this.beat = 0;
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
    if (q.grip > 1) { const g = q.grip * q.wl; q.hb = [q.hf[0] - Math.cos(q.wa) * g, q.hf[1] - Math.sin(q.wa) * q.grip]; }
    const drawn = drawHero(q, { blink: this.t % 3.4 < .12, hurt: v.flinch > .15 || v.anim === 'hurt' });
    return { ...drawn, ox: OX, oy: OY, q };
  }
  /** Bleskový přesun: nit přeskočí s hrdinou a po cestě zůstanou jeho obrazy. */
  #blink(v) {
    const b = v.blink; if (!b || b.n === this.blinked) return;
    const first = this.blinked === undefined; this.blinked = b.n; if (first && b.n > 1) return;
    const d = v.x - this.thread[0].x, dy = v.y - 14 - this.thread[0].y;
    if (this.pose) { const { buf } = this.draw(v), n = Math.min(7, Math.ceil(Math.abs(b.to - b.from) / 22)); for (let i = 0; i < n; i++) this.ghosts.push({ d: buf.d.slice(), w: buf.w, h: buf.h, x: b.from + (b.to - b.from) * i / n, y: v.y, facing: Math.sign(b.to - b.from) || v.facing, life: 7 + i, flash: true }); }
    for (const p of this.thread) { p.x += d; p.px += d; p.y += dy; p.py += dy; }
    this.streak = { from: b.from, to: b.to, y: v.y, age: 0 }; this.pose = null;
  }
  #arc(v, key, age) { const shape = v.weapon ? armTrail(v) : null; return { key, move: v.anim, age, shape, still: Boolean(shape?.still), at: { x: v.x, y: v.y, facing: v.facing } }; }
  /** Zbraň k ruce hrdiny. Vrací, co nakreslit pod tělo a co na něj. */
  #weapon(easel, v, art, white) {
    const q = art.q, w = v.weapon, f = v.facing, [hx, hy] = art.wrist, hot = v.phase === 'active' || v.phase === 'recovery' && v.progress < .25 ? Math.max(.05, v.progress) : v.phase === 'startup' && v.progress > .7 ? .02 : 0;
    const sheathed = w.druh === 'katana' && q.in > .5, saya = w.druh === 'katana' ? q.sa : null, X = easel.wx(v.x), aura = auraOf(w), glow = Boolean(aura) && (hot > 0 || v.anim === 'charge');
    const bottom = v.y + 1, blit = (d, ox, oy, depth) => { const { buf } = d, x0 = Math.round(X), y0 = Math.round(v.y) + 1; for (let j = 0; j < buf.h; j++) for (let i = 0; i < buf.w; i++) { const c = buf.d[j * buf.w + i]; if (!c) continue; const y = y0 + Math.round(oy) + j - d.oy; if (y > bottom + 2) continue; easel.put(x0 + (Math.round(ox) + i - d.ox) * f, y, white && c !== 1 ? B5 : c, depth && c !== 1 ? depth : 4); } };
    const state = { a: q.wa, len: q.wl, flip: q.flip > .5, sheath: sheathed, t: this.t, sway: this.sway, hot };
    const flames = (a, len, x, y) => { if (!sheathed) drawAura(w, { a, len, t: this.t, hot, put: (i, j, c) => { if (y + j < 2) easel.put(X + (x + i) * f, v.y + 1 + y + j, c, 3); } }); };
    const main = () => { const hip = [q.hx - 1 - hx, q.hy + 1 - hy]; blit(drawWeapon(w, { ...state, saya: sheathed ? saya : null, hip }), hx, hy, glow ? 3 : 0); flames(q.wa, q.wl, hx, hy); };
    const second = () => { const [x, y] = art.wrist2; blit(drawWeapon(w, { ...state, a: q.wb, len: 1, off: true }), x, y, glow ? 3 : 0); flames(q.wb, 1, x, y); };
    const hand = (x, y) => { const s = SKIN[current().skin]; for (const [i, j, c] of [[0, -1, s[2]], [-1, 0, s[2]], [0, 0, s[2]], [1, 0, s[1]], [0, 1, s[1]], [1, -1, s[2]], [-1, 1, s[1]]]) easel.put(X + (Math.round(x) + i) * f, Math.round(v.y) + 1 + Math.round(y) + j, white ? B5 : c, 4); };
    return {
      under: () => { if (!sheathed && saya !== null) { blit(this.#saya(w, saya), q.hx - 1, q.hy + 1, 0); } if (w.druh === 'dyky') second(); if (heldBehind(q) || sheathed && !v.fight && v.anim !== 'charge') main(); },
      over: () => { if (!(heldBehind(q) || sheathed && !v.fight && v.anim !== 'charge')) main(); if (!sheathed) { hand(hx, hy); if (q.grip > 3) { const g = q.grip * q.wl; hand(hx - Math.cos(q.wa) * g, hy - Math.sin(q.wa) * q.grip); } } },
    };
  }
  #saya(w, a) { return drawWeapon(w, { a, len: 1, saya: a, only: true }); }
  paint(easel, view) {
    this.fx = easel.fx; const v = easel.fx?.touch(view) ?? view, white = easel.fx ? v.flash > 0 : v.flash > .45;
    if (v.landed && v.phase === 'active') { const q = v.weapon ? armContact(v) : contactPose(v.anim), key = v.anim + (v.hit > 1 ? v.hit : ''); if (q) { this.pose = q; if (!this.arc || this.arc.key !== key || this.arc.age < 1) this.arc = this.#arc(v, key, 1); const { wrist } = this.draw(v); this.thread[0].x = v.x + wrist[0] * v.facing; this.thread[0].y = v.y + wrist[1]; } }
    for (const g of this.ghosts) this.#ghost(easel, g, v.perfect, auraOf(v.weapon));
    const down = v.anim === 'dead' && v.t > .12, art = this.draw(v);
    const steel = v.weapon && art.q && !art.q.hidden && !down ? this.#weapon(easel, v, art, white) : null;
    if (this.streak) this.#paintStreak(easel, v.weapon);
    steel?.under();
    easel.figure(down ? layDown(art) : art, v.x, v.y, v.facing, white);
    if (down) return;
    steel?.over();
    if (v.ready) this.#ready(easel, v);
    for (let i = 1; i < this.thread.length; i++) {
      const a = this.thread[i - 1], b = this.thread[i];
      easel.seg(easel.wx(a.x), a.y, easel.wx(b.x), b.y, R3);
    }
    if (v.mana > 0) paintKnots(easel, this.thread, v.mana, this.t, v.maxMana);
    if (v.anim === 'cast') paintCast(easel, v, this.t);
    if (this.arc && !this.arc.done) { const { at, still } = this.arc, o = still ? at : v, aura = auraOf(v.weapon); swoosh(this.arc.move, Math.max(0, this.arc.age), LINGER + (aura ? aura.tier : 0), (x, y, c) => easel.put(easel.wx(o.x) + x * o.facing, Math.min(o.y + y, o.y + 2), c, 3), { shape: this.arc.shape, ramp: aura?.ramp, tier: aura?.tier, steel: Boolean(v.weapon) }); }
  }
  /** Obraz po úskoku: rastr v jedné barvě, řídne. Po dokonalém úskoku svítí. */
  /** Připravená odveta nebo okamžitý blesk: po čepeli přeběhne hvězdička. */
  #ready(easel, v) { const k = this.t * 2.4 % 1, X = easel.wx(v.x) + v.facing * 8, Y = v.y - 34, c = auraOf(v.weapon)?.ramp[3] ?? B5; for (let i = -4; i <= 4; i++) if (Math.abs(i) < 5 * Math.sin(k * Math.PI)) { easel.put(X + i, Y, c, 3); easel.put(X, Y + i, c, 3); } }
  /** Čára, kudy hrdina proletěl. */
  #paintStreak(easel, weapon) {
    const s = this.streak, k = s.age / 9, c = auraOf(weapon)?.ramp ?? [B2, B3, B4, B5], x0 = Math.min(s.from, s.to), x1 = Math.max(s.from, s.to);
    for (let i = 0; i < 9; i++) { const y = s.y - 5 - i * 3.4, a = (i * 37 % 11) / 11, l = (x1 - x0) * (1 - k) * (.45 + a * .55), from = s.to > s.from ? x1 - l - a * 8 : x0 + a * 8; for (let x = 0; x < l; x++) if ((x + i * 5) % 9 < 8 - k * 7) easel.put(easel.wx(from + x), y, c[k > .5 ? 1 : i % 3 ? 2 : 3], 3); }
  }
  #ghost(easel, g, perfect, aura) {
    const c = g.flash ? aura ? aura.ramp[g.life > 6 ? 2 : 1] : g.life > 6 ? B4 : B2 : perfect ? B5 : g.life > 6 ? B2 : P4, X = Math.round(easel.wx(g.x)), Y = Math.round(g.y) - OY + 1;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.d[y * g.w + x] && (g.life > 6 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0)) easel.put(X + (x - OX) * g.facing, Y + y, perfect && !g.flash && (x + y) % 4 === 0 ? A2 : c, perfect || g.flash ? 3 : 1);
  }
}

/** Ostatní: kreslí je grafika podle stejných jmen animací. Pózy se mění 12× za sekundu, úder a reakce na ránu plynule. */
export function paintFoe(easel, view) {
  const v = easel.fx?.touch(view) ?? view, white = easel.fx && view.id ? v.flash > 0 : v.flash > .45;
  const art = drawFoe(v.kind, { ...v, t: v.phase ? v.t : step(v.t), look: v.look ?? (v.kind === 'kvicala' ? v.facing : undefined) });
  const mirrored = v.kind === 'kvicala' ? 1 : v.facing;     // Kvíčala jen otáčí oči
  easel.figure(art, v.x, v.y, mirrored, white);
}
