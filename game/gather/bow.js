// Luk: natažení, míření a let šípu. Čím déle hrdina drží, tím dál šíp letí; přetažený luk se začne třást.
import data from '../../design/sber.json' with { type: 'json' };
export const BOW = data.luk;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export class Bow {
  constructor() { this.t = 0; this.drawn = false; this.angle = 0; this.rest = 0; }
  /** 0..1 */
  get power() { return this.drawn ? clamp(this.t / BOW.natah) : 0; }
  /** Po dlouhém držení se ruka třese: odchylka v radiánech. */
  get shake() { return clamp((this.t - BOW.natah - BOW.vydrzi) / 1.5) * .09; }
  pull(on) { if (on === this.drawn) return; this.drawn = on; this.t = 0; }
  /** target = { x, y } vůči ruce, nebo null. Úhel se dorovnává, neskáče. */
  update(dt, target) {
    this.rest = Math.max(0, this.rest - dt); if (this.drawn && !this.rest) this.t += dt;
    const goal = target ? aimAt(target.x, target.y, speedOf(Math.max(.35, this.power))) : -.06; this.angle += (goal - this.angle) * Math.min(1, dt * 14);
  }
  /** Vystřelí. Vrací { angle, power }, nebo null, když ještě není nataženo ani trochu. */
  shoot(random = Math.random) {
    if (!this.drawn || this.power < .22) return null;
    const out = { angle: this.angle + (random() - .5) * 2 * this.shake, power: this.power }; this.t = 0; this.rest = .22; return out;
  }
}
export const speedOf = power => BOW.rychlost[0] + (BOW.rychlost[1] - BOW.rychlost[0]) * power;
/** Úhel (záporný = nahoru), pod kterým šíp doletí na (dx > 0, dy). Když nedoletí, míří pod 45 stupni. */
export function aimAt(dx, dy, v) {
  const g = BOW.tiha, x = Math.max(6, dx), D = v ** 4 - g * (g * x * x - 2 * dy * v * v);
  return clamp(D < 0 ? -Math.PI / 4 : -Math.atan((v * v - Math.sqrt(D)) / (g * x)), -1.35, .9);
}
export class Arrow {
  constructor({ x, y, facing, angle, power }) { const v = speedOf(power); Object.assign(this, { x, y, px: x, py: y, facing, power, vx: Math.cos(angle) * v * facing, vy: Math.sin(angle) * v, t: 0, stuck: false, gone: false }); }
  get angle() { return this.rest ?? Math.atan2(this.vy, this.vx); }
  /** solid(x, y) = je tam zem nebo skála */
  update(dt, solid) {
    this.t += dt; if (this.stuck) return; this.px = this.x; this.py = this.y;
    this.vy += BOW.tiha * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (solid(this.x, this.y)) { this.rest = Math.atan2(this.vy, this.vx); this.stuck = true; this.t = 0; } else if (this.t > 5) this.gone = true;
  }
  /** Prošel šíp v tomhle kroku obdélníkem? Vrací kde po délce, 0 vlevo až 1 vpravo, nebo null. */
  through({ left, right, top, bottom }) {
    for (let i = 0; i <= 6; i++) { const x = this.px + (this.x - this.px) * i / 6, y = this.py + (this.y - this.py) * i / 6; if (x >= left && x <= right && y >= top && y <= bottom) return (x - left) / (right - left); } return null;
  }
}
/** Body dráhy pro vodítko: jen začátek letu, zbytek je na oku. */
export function arc(x, y, facing, angle, power, n = 9) { const v = speedOf(power), out = []; for (let i = 1; i <= n; i++) { const t = i * .035; out.push([x + Math.cos(angle) * v * t * facing, y + Math.sin(angle) * v * t + BOW.tiha * t * t / 2]); } return out; }
