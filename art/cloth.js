// Prádlo: horní okraj drží kolíčky na šňůře, zbytek visí vlastní vahou. Látka se vlní odshora dolů, neotáčí se jako deska.
import { C } from './palette.js';
const { P2, P3, P4, P5, V3, V4, V5, W3, W5, B1, B2, B3, B4, B5, A1, A2, A3 } = C;
const N = 6, GRAV = .13;
// tvar(i, j) -> 0 nic, 1 látka, 2 lem / šev
const SHAPES = {
  prosteradlo: { w: 26, h: 30, pegs: [1, 12, 24], f: (i, j) => j > 26 && j < 29 ? 2 : 1 },
  kosile: { w: 22, h: 24, pegs: [2, 19], f: (i, j) => i > 8 && i < 13 && j < 3 - Math.abs(i - 10.5) * .7 ? 0 : i >= 5 && i <= 16 ? (j === 23 || (i === 10 && j > 3) ? 2 : 1) : j > 17 || (i < 5 ? j < 2 - i * .5 : j < (i - 17) * .5) ? 0 : i === 4 || i === 17 ? (j > 6 ? 0 : 2) : j > 15 ? 2 : 1 },
  kalhoty: { w: 14, h: 26, pegs: [1, 12], f: (i, j) => j < 2 ? 2 : j > 8 && i > 5 && i < 8 ? 0 : j > 23 ? 2 : i === 7 ? 2 : 1 },
  ponozka: { w: 7, h: 11, pegs: [1], f: (i, j) => j < 2 ? (i < 4 ? 2 : 0) : j < 7 ? (i < 4 ? 1 : 0) : j === 10 && i < 1 ? 0 : 1 },
};
export function garment(kind, x, tone, drip = 0) {
  const s = SHAPES[kind], seg = s.h / (N - 1);
  return { ...s, x, tone, drip, seg, n: Array.from({ length: N }, (_, k) => ({ x: 0, y: k * seg, px: 0, py: k * seg })) };
}
export const TONES = { platno: [B2, B3, B4, B1], vino: [P3, P4, P5, P2], mech: [V3, V4, V5, P3], modra: [A1, A2, A3, P3] };

// hero: {x, top, y, vx}; anchorY = výška šňůry v místě kusu prádla
export function stepCloth(g, t, hero, anchorY) {
  const c = g.x + g.w / 2, gust = Math.max(0, Math.sin(t * .37 - c * .012)) ** 8; // občasný poryv přejde podél šňůry
  const wind = .004 * Math.sin(t * .9 + c * .04) + .002 * Math.sin(t * 2.3 + c * .1) + gust * .02;
  const inside = Math.abs(hero.x - c) < g.w / 2 + 6 && hero.top < anchorY + g.h && hero.y > anchorY;
  for (let k = 1; k < N; k++) {
    const p = g.n[k], vx = Math.max(-1.2, Math.min(1.2, (p.x - p.px) * .965)), vy = (p.y - p.py) * .965; p.px = p.x; p.py = p.y;
    p.x += vx + wind * k / N; p.y += vy + GRAV;
    if (inside && anchorY + p.y > hero.top) p.x += hero.vx * .12; // látku odhrne jen tělo, které se jí dotkne
  }
  for (let it = 0; it < 6; it++) for (let k = 1; k < N; k++) {
    const a = g.n[k - 1], b = g.n[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - g.seg) / d;
    if (k === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; }
  }
}
// line(x) = výška šňůry ve světě, put(x, y, barva) kreslí do scény
export function drawCloth(g, t, line, put) {
  const [d, b, l, o] = g.tone, cells = new Map(), at = j => { const k = Math.min(N - 1.001, j / g.seg), i = k | 0, f = k - i, p = g.n[i], q = g.n[i + 1]; return [p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f]; };
  const drift = (g.n[N - 1].x - g.n[N - 1].px) * 6;
  for (let j = 0; j < g.h; j++) {
    const [ox, oy] = at(j), k = j / g.h;
    for (let i = 0; i < g.w; i++) {
      const s = g.f(i, j); if (!s) continue;
      let sag = 0; if (g.pegs.length > 1) for (let q = 0; q + 1 < g.pegs.length; q++) if (i > g.pegs[q] && i < g.pegs[q + 1]) sag = Math.sin((i - g.pegs[q]) / (g.pegs[q + 1] - g.pegs[q]) * Math.PI) * 1.4 * (1 - k); // mezi kolíčky se prověsí
      const fold = Math.sin(i * .62 + g.x + drift * k) + .35 * Math.sin(i * .3 + k * 2), y = Math.round(line(g.x + i) + oy + sag + (j > g.h - 3 ? Math.sin(i * .8 + g.x) * .8 : 0)), x = Math.round(g.x + i + ox);
      cells.set(y * 4096 + x, s === 2 ? d : fold > .8 ? l : fold < -.85 && k > .15 ? d : b);
    }
  }
  for (const key of cells.keys()) for (const n of [1, -1, 4096]) if (!cells.has(key + n)) put((key + n) % 4096, (key + n) / 4096 | 0, o);
  for (const [key, c] of cells) put(key % 4096, key / 4096 | 0, c);
  for (const q of g.pegs) { const y = Math.round(line(g.x + q)); put(g.x + q, y - 2, W5); put(g.x + q, y - 1, W3); put(g.x + q, y, W5); put(g.x + q, y + 1, W3); }
  return cells.size;
}
