import { W, H, PAL } from './palette.js';
export class Rain {
  constructor(n = 70) { this.d = Array.from({ length: n }, () => ({ x: Math.random() * (W + 60), y: Math.random() * H, z: .5 + Math.random() * .5 })); this.dir = 1; }
  /** dir: 1 padá, 0 visí ve vzduchu, -1 vrací se nahoru */
  update(dt, dir = 1) { this.dir += (dir - this.dir) * Math.min(1, dt * 5);
    for (const p of this.d) { p.y += 430 * p.z * dt * this.dir; p.x -= 62 * p.z * dt * this.dir;
      if (p.y > H + 14) { p.y = -14; p.x = Math.random() * (W + 60); } if (p.y < -16) { p.y = H + 12; p.x = Math.random() * (W + 60) - 30; } } }
  draw(ctx, alpha = .75) { ctx.fillStyle = PAL.rain; for (const p of this.d) { if (p.z < 1 - alpha) continue; const l = 2 + Math.abs(this.dir) * 9 * p.z | 0;
      for (let i = 0; i < l; i += 4) ctx.fillRect(p.x - i / 7 | 0, p.y + i | 0, 1, Math.min(4, l - i)); } }
}
