// Prach a střepy světla. Znamení před úderem kreslí art/foes.js. Jen barvy palety, tvar místo záře.
import { C } from '../art/palette.js';
const { P1, B2, B3, B4, B5, W3, W4, W5, F1, F2, F3, F4, A3, V4 } = C;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Effects {
  constructor(bus, easel) {
    this.easel = easel;
    this.bits = []; this.stars = []; this.shake = 0; this.wet = false;
    const at = e => [e.x, e.y - easel.drop];
    const dust = (e, n, pow = 1) => { const [x, y] = at(e); for (let i = 0; i < n; i++) this.add(x + rnd(-6, 6), y, rnd(-1, 1) * pow, -rnd(.2, .9) * pow, this.wet ? A3 : i % 2 ? W5 : W4, rnd(10, 20), .06, this.wet ? 1 : 2); };
    bus.on('jump', e => dust(e, 5));
    bus.on('land', e => dust(e, 3 + e.strength * 7 | 0, 1 + e.strength));
    bus.on('step', e => { if (e.surface !== 'stone') dust(e, 1, .4); });
    bus.on('dodge', e => { if (!e.air) dust(e, 6, 1.3); });
    bus.on('slam', e => dust(e, 16, 2.2));
    bus.on('hit', e => { const [x, y] = at(e); this.star(x, y, 5 + e.strength * 8, e.armored ? B2 : B5, e.critical); this.spray(x, y, 3 + e.strength * 7 | 0, e.armored ? B2 : B4, 1 + e.strength * 2); });
    bus.on('block', e => { const [x, y] = at(e); this.star(x, y, 4, B3); this.spray(x, y, 4, B3, 1.4); });
    bus.on('parry', e => { const [x, y] = at(e); this.star(x, y, 15, B5, true); this.spray(x, y, 14, B5, 3.4); });
    bus.on('guardBreak', e => { const [x, y] = at(e); this.star(x, y, 10, F2); this.spray(x, y, 14, W5, 2.6); });
    bus.on('stagger', e => { if (e.cause === 'wall') this.spray(e.x, e.y - easel.drop - 16, 14, W3, 2.4); });
    bus.on('coins', e => { const [x, y] = at(e); for (let i = 0; i < Math.min(9, e.amount); i++) this.add(x, y - 12, rnd(-1, 1), rnd(-3, -1.6), i % 3 ? F3 : F4, 50, .14, 2); });
  }
  add(x, y, vx, vy, c, life, g = .1, size = 1) { if (this.bits.length < 220) this.bits.push({ x, y, vx, vy, c, life, g, size }); }
  spray(x, y, n, c, pow) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.add(x, y, Math.cos(a) * pow * rnd(.4, 1), Math.sin(a) * pow * rnd(.4, 1) - .4, c, rnd(8, 20), .08); } }
  star(x, y, r, c, big = false) { this.stars.push({ x, y, r, c, big, life: 6, a: rnd(0, 1.5) }); }
  clear() { this.bits.length = 0; this.stars.length = 0; }
  tick() {
    const floor = this.easel.ground + 5;
    for (const b of this.bits) { b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= .97; b.life--; if (b.y > floor && b.g > 0) { b.y = floor; b.vy *= -.3; b.vx *= .6; } }
    this.bits = this.bits.filter(b => b.life > 0);
    for (const s of this.stars) s.life--;
    this.stars = this.stars.filter(s => s.life > 0);
  }
  paint(easel) {
    for (const b of this.bits) easel.box(easel.wx(b.x), b.y, b.size, b.size, b.c);
    for (const s of this.stars) {                    // hvězda se jednou rozevře a zmizí
      const k = 1 - s.life / 6, r = s.r * (.6 + k * .7), n = s.big ? 8 : 5, x = easel.wx(s.x);
      for (let i = 0; i < n; i++) { const a = s.a + i / n * 6.283, q = i % 2 ? .6 : 1; easel.seg(x + Math.cos(a) * r * k, s.y + Math.sin(a) * r * k, x + Math.cos(a) * r * q, s.y + Math.sin(a) * r * q, s.c); }
      if (k < .4) easel.disc(x, s.y, Math.max(1, s.r * .35 | 0), s.c);
    }
  }
}
