// Kdo jak vypadá: převádí stav z jádra (view) na pózy z grafiky.
import { C } from '../art/palette.js';
import { blend, drawHero, OX, OY } from '../art/rig.js';
import { heroPose } from '../art/heroview.js';
import { drawFoe, layDown } from '../art/foes.js';

const { R3 } = C;
const step = (v, n = 12) => Math.floor(v * n) / n;
const SMEARED = new Set(['light1', 'dashLight', 'heavy']);
const SNAPPY = new Set(['run', 'dodge', 'airDodge', 'hurt', 'parry', 'sit']);

/** Hrdina s pamětí: plynulý přechod mezi pózami a červená nit na zápěstí. */
export class HeroArt {
  constructor() { this.reset(); }
  reset(x = 0, y = 0) {
    this.pose = null; this.t = 0;
    this.thread = Array.from({ length: 9 }, () => ({ x, y: y - 14, px: x, py: y - 14 }));
  }
  /** 60× za sekundu; v má souřadnice grafiky */
  tick(v, { wind = 0 } = {}) {
    this.t += 1 / 60;
    if (Math.hypot(v.x - this.thread[0].x, v.y - this.thread[0].y) > 80) this.reset(v.x, v.y);
    const goal = heroPose({ ...v, anim: v.anim === 'run' && Math.abs(v.vx) < 75 ? 'walk' : v.anim });
    this.pose = this.pose ? blend(this.pose, goal, v.phase ? .75 : SNAPPY.has(v.anim) ? 1 : .4) : goal;
    const { wrist } = this.draw(v), th = this.thread;
    th[0].x = v.x + wrist[0] * v.facing; th[0].y = v.y + wrist[1];
    for (let i = 1; i < th.length; i++) {
      const a = th[i], nx = a.x + (a.x - a.px) * .9 + Math.sin(this.t * 3 + i) * .02 - wind, ny = a.y + (a.y - a.py) * .9 + .09;
      a.px = a.x; a.py = a.y; a.x = nx; a.y = v.onGround ? Math.min(ny, v.y + 1) : ny;
    }
    for (let n = 0; n < 4; n++) for (let i = 1; i < th.length; i++) {
      const a = th[i - 1], b = th[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 2.2) / d;
      if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; }
    }
  }
  draw(v) {
    const drawn = drawHero(this.pose ?? heroPose(v), { blink: this.t % 3.4 < .12, smear: SMEARED.has(v.anim) && v.phase === 'active' && v.progress < .6 });
    return { ...drawn, ox: OX, oy: OY };
  }
  paint(easel, v) {
    const down = v.anim === 'dead' && v.t > .12, art = this.draw(v);
    easel.figure(down ? layDown(art) : art, v.x, v.y, v.facing, v.flash > .45);
    if (!down) for (let i = 1; i < this.thread.length; i++) {
      const a = this.thread[i - 1], b = this.thread[i];
      easel.seg(easel.wx(a.x), a.y, easel.wx(b.x), b.y, R3);
    }
  }
}

/** Ostatní: kreslí je grafika podle stejných jmen animací. Pózy se mění 12× za sekundu, úder plynule. */
export function paintFoe(easel, v) {
  const art = drawFoe(v.kind, { ...v, t: v.phase ? v.t : step(v.t), look: v.look ?? (v.kind === 'kvicala' ? v.facing : undefined) });
  const mirrored = v.kind === 'kvicala' ? 1 : v.facing;     // Kvíčala jen otáčí oči
  easel.figure(art, v.x, v.y, mirrored, v.flash > .45);
}
