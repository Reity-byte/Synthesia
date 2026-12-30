import { clamp, lerp } from './physics.js';

export const VIEW = { w: 480, h: 270 };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export class Camera {
  /** Set to a world x while someone talks out of the picture: the view then moves between them and the hero. */
  focus = null;
  constructor(settings) { this.settings = settings; this.reset(0, 0); }

  reset(x, y) {
    Object.assign(this, { x, y, px: x, py: y, look: 0, groundY: y, trauma: 0, kick: 0, time: 0, snap: true });
  }

  shake(amount, dir = 0) {
    this.trauma = Math.min(1, this.trauma + amount);
    this.kick = clamp(this.kick + dir * amount * 5, -6, 6);
  }

  /** x, y = centre of the view. */
  update(dt, player, level, foe, lockZone) {
    this.px = this.x; this.py = this.y;
    this.time += dt;
    this.look = lerp(this.look, player.facing * 26 + player.vx * 0.2, ease(2.6, dt));
    let tx = player.x + this.look;
    if (this.focus !== null) tx = player.x + clamp((this.focus - player.x) / 2, -VIEW.w / 2 + 40, VIEW.w / 2 - 40);
    else if (foe) tx = lerp(player.x + this.look * 0.4, foe.x, 0.36);
    // Height follows only landings and big moves, so ordinary jumps do not rock the picture.
    if (player.onGround || player.y > this.groundY) this.groundY = player.y;
    else if (player.y < this.groundY - 70) this.groundY = player.y + 70;
    const ty = this.groundY - 62;

    const left = lockZone ? Math.max(0, lockZone.left - 24) : 0;
    const right = lockZone ? Math.min(level.width, lockZone.right + 24) : level.width;
    tx = right - left <= VIEW.w ? (left + right) / 2 : clamp(tx, left + VIEW.w / 2, right - VIEW.w / 2);
    const cy = level.height <= VIEW.h ? level.height - VIEW.h / 2 : clamp(ty, VIEW.h / 2, level.height - VIEW.h / 2);
    this.x = this.snap ? tx : lerp(this.x, tx, ease(this.focus === null ? 5.5 : 3.2, dt));
    this.y = this.snap ? cy : lerp(this.y, cy, ease(5, dt));
    if (this.snap) { this.px = this.x; this.py = this.y; this.snap = false; }
  }

  /** Runs in real time, also during hitstop: the freeze should rattle. */
  updateShake(dt) {
    this.shakeTime = (this.shakeTime ?? 0) + dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.kick = lerp(this.kick, 0, ease(13, dt));
  }

  /** Top-left corner for drawing. */
  view(alpha) {
    const s = this.trauma ** 2 * 7 * this.settings.shake, t = this.shakeTime ?? 0;
    return {
      x: lerp(this.px, this.x, alpha) - VIEW.w / 2 + Math.sin(t * 91) * s + this.kick * this.settings.shake,
      y: lerp(this.py, this.y, alpha) - VIEW.h / 2 + Math.sin(t * 77 + 2) * s * 0.7,
    };
  }
}
