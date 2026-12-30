// Červená nit na hrdinově zápěstí ukazuje cestu k cíli z mapy: odvine se do směru, plave nad zemí ve větru a běží po ní světlo.
// V boji se navine zpátky, v cíli uváže mašli. Kreslí se jen barvami vyhrazenými hrdinovi (R1-R3).
import { C } from '../../art/palette.js';
import { LAYER } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { textPixels, measure } from '../../ui/src/font.js';
import texts from '../../design/venek.json' with { type: 'json' };
const { P1, R1, R2, R3, B4, B5, F4 } = C, N = 34, REACH = 104, RAW = LAYER.RAW;
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

export class Thread {
  constructor() { this.pts = Array.from({ length: N + 1 }, () => ({ x: 0, y: 0 })); this.reset(); }
  reset() { this.out = 0; this.t = 0; this.dir = 1; this.bow = null; this.title = null; this.bead = 0; this.fresh = true; this.away = 0; }
  /** Nové místo: jméno se napíše a nit ho podšije. */
  found(place) { this.title = { name: place.name, t: 0, px: textPixels(place.name, 3), w: measure(place.name, 3), note: textPixels(texts.mapa.nove, 1), nw: measure(texts.mapa.nove, 1) }; }
  knot(x, y) { this.bow = { x, y, t: 0 }; this.out = 0; }
  /** Volá se 60× za sekundu. lead = { x, y?, here } nebo null. */
  tick(lead, hero, { level, fighting, calm, locked }) {
    this.t += 1 / 60; this.calm = calm; this.hero = hero;
    if (this.title && (this.title.t += 1 / 60) > 4.6) this.title = null;
    if (this.bow && (this.bow.t += 1 / 60) > 3) this.bow = null;
    const show = lead && !fighting && !locked && hero.anim !== 'dead'; if (lead) this.lead = lead;
    if (show) { const d = lead.x - hero.x, dir = Math.abs(d) < 10 ? this.dir : Math.sign(d); if (dir !== this.dir && this.out > .06) this.away = 1; else { this.dir = dir; this.away = 0; } }
    this.out += ((show && !this.away ? 1 : 0) - this.out) * (show && !this.away ? .055 : .16); if (this.out < .002) this.out = 0;
    if (!this.lead || !this.out) { this.fresh = true; return; }
    this.bead = (this.bead + .011) % 1.7;
    const { x, y } = hero, gap = Math.abs(this.lead.x - x), len = Math.min(REACH, Math.max(26, gap)) * this.out, steep = this.lead.y !== undefined ? Math.max(-1, Math.min(1, (this.lead.y - y) / 90)) * smooth(1 - (gap - 30) / 120) : 0;
    const floor = q => level.terrain || level.heights ? level.ground(Math.max(0, Math.min(level.width ?? 1e5, q))) : y;
    for (let i = 0; i <= N; i++) {
      const k = i / N, s = len * k * (1 - Math.abs(steep) * .75), q = x + this.dir * (5 + s), w = calm ? .1 : windAt(this.t, q);
      const air = Math.min(floor(q), y + 26) - 29 + Math.sin(this.t * 2.1 - s * .062) * (3.4 + w * 6) * k + Math.sin(this.t * 3.7 - s * .13) * 1.5 * k, ty = air + steep * len * k, p = this.pts[i];
      if (this.fresh) { p.x = q; p.y = y - 17; } const lag = .5 - k * .32; p.x += (q - p.x) * lag; p.y += (ty - p.y) * lag;
    }
    this.fresh = false;
  }
  paint(easel, wrist) {
    const put = (x, y, c) => easel.put(easel.wx(x), y, c, RAW);
    if (this.out > .02 && this.hero) {
      const start = wrist ?? this.hero, P = this.pts, at = k => { const f = Math.max(0, Math.min(.9999, k)) * N, i = f | 0, m = smooth(k * 5), a = P[i], b = P[i + 1], x = a.x + (b.x - a.x) * (f - i), y = a.y + (b.y - a.y) * (f - i); return [start.x + (x - start.x) * m, start.y + (y - start.y) * m]; };
      for (let i = 0; i < 150; i++) { const k = i / 150, [x, y] = at(k), split = k > .8 ? Math.sin(this.t * 5 + k * 20) * (k - .8) * 14 : 0; put(x, y + 1, k < .55 ? P1 : R1); put(x, y, k > .92 && i & 1 ? R1 : R2); if (split && i % 2) put(x, y + split, R1); }
      if (this.bead < 1) for (let j = 0; j < 9; j++) { const k = this.bead - j * .014; if (k > 0) { const [x, y] = at(k); put(x, y, j < 2 ? F4 : R3); if (!j) { put(x, y - 1, R3); put(x, y + 1, R3); } } }
      else { const [x, y] = at(1), k = (this.bead - 1) / .7, X = x + this.dir * k * 70, Y = y + Math.sin(k * 9) * 5 - k * 4; if (k < .85) { put(X, Y, k < .5 ? F4 : R3); put(X - this.dir * 2, Y + 1, R2); if (k < .4) put(X - this.dir * 4, Y + 1, R1); } }
    }
    if (this.bow) this.#bow(put);
    if (this.title) this.#title(easel);
  }
  #bow(put) {
    const { x, y, t } = this.bow, k = smooth(t * 2.4), drop = Math.max(0, t - 2.1) ** 2 * 60, Y = y - 24 + drop, shut = 1 - smooth((t - 2.1) * 2);
    for (const s of [-1, 1]) { for (let i = 0; i < 30 * k; i++) { const a = i / 30 * Math.PI * 2, r = 9 * shut; put(x + s * (r - Math.cos(a) * r), Y - Math.sin(a) * 4.5 - (1 - Math.cos(a)) * 1.6, i % 9 < 2 ? R3 : R2); } for (let i = 0; i < 13 * k; i++) put(x + s * (i * .55 + Math.sin(t * 5 + i * .3) * 1.4), Y + i, i > 10 ? R1 : R2); }
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) put(x + i, Y + j, i + j < 0 ? R3 : R1);
    if (t < .7) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = 5 + t * 40; put(x + Math.cos(a) * r, Y + Math.sin(a) * r * .8, t < .3 ? F4 : R3); }
  }
  #title(easel) {
    const { t, px, w, note, nw } = this.title, gone = smooth((t - 3.7) / .9), X = Math.round(240 - w / 2), Y = 52, n = px.length * smooth(t / 1.1);
    const dot = (x, y, c) => { if (((x * 5 + y * 3) % 16 + .5) / 16 >= gone) easel.put(x, y + easel.rise, c, RAW); };
    for (let i = 0; i < n; i++) for (const [a, b] of [[1, 1], [0, 2], [-1, 0], [1, 0], [0, -1]]) dot(X + px[i][0] + a, Y + px[i][1] + b, P1); for (let i = 0; i < n; i++) dot(X + px[i][0], Y + px[i][1], B5);
    const l = (w + 40) * smooth((t - .5) / 1.2); for (let i = 0; i < l; i++) { const x = X - 20 + i, y = Y + 31 + Math.sin(i * .05 + t * 1.6) * 2; dot(x, y + 1, P1); if (i % 9 < 7) dot(x, y, i > l - 4 ? R3 : R2); }
    const x0 = Math.round(240 - nw / 2), m = note.length * smooth((t - 1.2) / .7); for (let i = 0; i < m; i++) { dot(x0 + note[i][0] + 1, Y + 41 + note[i][1] + 1, P1); } for (let i = 0; i < m; i++) dot(x0 + note[i][0], Y + 41 + note[i][1], B4);
  }
}
