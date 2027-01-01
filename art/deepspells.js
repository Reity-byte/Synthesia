// Co po hrdinovi v dolech létá a co na něj padá nebo leze ze země. Kreslí se stejně jako kouzla v spells.js, jen bez barvy magie.
import { C } from './palette.js';
const { P1, P2, P3, V2, V3, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A2, A3, A4, D1, F1, F2, F3, F4 } = C;
const RAW = 3, TAU = Math.PI * 2, out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
/** Zub ze země nebo ze stropu: dir -1 roste nahoru, 1 visí dolů. */
function spike(easel, x, y, h, w, dir, [c0, c1, c2], lean = 0) { for (const pass of [1, 0]) for (let j = 0; j < h; j++) { const u = j / h, r = (1 - u) * w + pass; for (let i = -r; i <= r; i++) easel.put(x + i + lean * u, y + dir * j, pass ? P1 : i < -r * .3 ? c0 : i > r * .35 ? c2 : c1, 4); } }
/** Pruh na zemi, který se plní: tady to udeří. Stejný jazyk u všech, jen jiná barva. */
function warnLine(easel, x, y, w, k, a, b) { for (let i = -w; i <= w; i++) { if ((i + 64) % 4 < 2) easel.put(x + i, y + 1, a, RAW); if (Math.abs(i) <= w * k) { easel.put(x + i, y, b, RAW); if (Math.abs(i) > w * k - 2) easel.put(x + i, y - 1, b, RAW); } } }
/** Něco padá ze stropu: stín na zemi, prach shora, pak pád. */
function falling(easel, v, t, drop, a, b) {
  const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
  if (v.state === 'warn') { warnLine(easel, x, y, w, k, a, b); for (let i = 0; i < 9; i++) { const u = (t * 1.6 + i / 9) % 1; easel.put(x + Math.sin(i * 2.4) * w * .8, y - v.h + u * v.h, i & 1 ? a : b, RAW); } drop(x + (k > .6 ? Math.sin(t * 70) : 0), y - v.h - 8, 1, 0); return; }
  const u = Math.min(1, k * 7), shard = Math.max(0, k - .14) / .86; if (u < 1) drop(x, y - v.h * (1 - u) - 6, 1, 1);
  else for (let i = 0; i < 16; i++) { const an = -i / 15 * Math.PI, r = out(shard) * (18 + i * 5 % 13), s = shard > .7 ? 1 : 3; easel.box(x + Math.cos(an) * r, y - 3 + Math.sin(an) * r * .8 + shard * shard * 12, s, s, i % 3 ? a : b, RAW); }
}
function rockBall(easel, x, y, r, a) { easel.disc(x, y, r + 1, P1); easel.disc(x, y, r, B1); easel.disc(x + 1, y - 1, r - 1.6, B2); easel.disc(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4, r * .35, B3); easel.disc(x - Math.cos(a) * r * .5, y - Math.sin(a) * r * .5, r * .28, P2); }
export const DEEP_BODIES = {
  zaval(easel, v, t) { falling(easel, v, t, (x, y) => { rockBall(easel, x, y, 9, 1); rockBall(easel, x - 9, y - 6, 5, 2); rockBall(easel, x + 8, y - 5, 6, 4); }, W4, B3); },
  rampouch(easel, v, t) { falling(easel, v, t, (x, y) => { spike(easel, x, y - 14, 26, 5, 1, [A2, A3, B5]); spike(easel, x - 7, y - 14, 13, 3, 1, [A2, A3, A4]); }, A3, B5); },
  zar(easel, v, t) {
    const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
    if (v.state === 'warn') { warnLine(easel, x, y, w, k, F1, F3); for (let i = 0; i < 5; i++) { const a = -w + i * w / 2; easel.seg(x + a, y, x + a + Math.sin(i * 3) * 5, y - 3 - k * 6 * (1 + Math.sin(t * 25 + i)), k > .7 ? F4 : F2, RAW); } return; }
    const h = v.h * out(k * 5) * (1 - Math.max(0, k - .45) / .55); for (let j = 0; j < h; j += 2) { const u = j / v.h, r = (w * .8 * (1 - u * .6)) * (.8 + Math.sin(j * .3 - t * 45) * .2), X = x + Math.sin(j * .16 - t * 24) * 4 * u; easel.box(X - r, y - j - 2, r * 2, 2, u > .66 ? F1 : F2, RAW); easel.box(X - r * .62, y - j - 2, r * 1.24, 2, F3, RAW); if (u < .6) easel.box(X - r * .28, y - j - 2, r * .56, 2, F4, RAW); }
  },
  houby(easel, v, t) {
    const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
    if (v.state === 'warn') { warnLine(easel, x, y, w, k, B3, D1); for (let i = 0; i < 6; i++) { const X = x - w + (i + .5) * w / 3, h = k * (3 + i % 3 * 2); easel.seg(X, y, X, y - h, B4, 4); easel.box(X - 1, y - h - 1, 3, 2, i & 1 ? D1 : W4, 4); } return; }
    const up = out(k * 7) * (1 - Math.max(0, k - .6) / .4); for (const [o, s, c] of [[-10, .62, P3], [11, .72, P3], [0, 1, C.P5]]) { const h = v.h * s * up, r = 11 * s; if (h < 3) continue; for (let j = 0; j < h; j++) easel.box(x + o - 3 * s, y - j - 1, 6 * s, 1, j % 5 ? B3 : B2, 4); for (let j = 0; j < r; j++) { const q = r * Math.sqrt(1 - (j / r) ** 2); easel.box(x + o - q - 1, y - h - j, q * 2 + 2, 1, P1, 4); easel.box(x + o - q, y - h - j, q * 2, 1, c, 4); } easel.disc(x + o - r * .4, y - h - r * .4, 1.6, B5); easel.disc(x + o + r * .3, y - h - r * .55, 2, B5); }
    for (let i = 0; i < 12; i++) { const a = i * 2.4; easel.put(x + Math.cos(a) * w * (1 + k), y - v.h * up * (.3 + i % 5 * .2) - k * 10, i & 1 ? D1 : W5, RAW); }
  },
  smola(easel, v, t) {
    const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
    if (v.state === 'warn') { warnLine(easel, x, y, w, k, W4, F3); for (let i = 0; i < 4; i++) { const u = (t * 1.8 + i / 4) % 1; easel.disc(x - w * .7 + i * w * .47, y - 1, 1 + u * 3 * k, u > .85 ? F4 : F2, 4); } return; }
    const h = v.h * out(k * 6) * (1 - Math.max(0, k - .5) / .5); for (const [o, s, l] of [[-9, .7, -5], [9, .6, 6], [0, 1, 0]]) spike(easel, x + o, y, h * s, 6 * s, -1, [F1, F2, F3], l); for (let i = 0; i < 9; i++) { const a = -(i + .5) / 9 * Math.PI, r = k * 34; easel.disc(x + Math.cos(a) * r, y - h * .6 + Math.sin(a) * r * .6 + k * k * 34, 2, i & 1 ? F3 : F2, 4); }
  },
  /** Netopýří křik: oblouky zvuku. Nejsou zelené, protože to není magie, jen mizerný hlas. */
  pisk(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, n = Math.hypot(v.vx, v.vy) || 1, a0 = Math.atan2(v.vy, v.vx); for (let r = 0; r < 3; r++) for (let a = -.9; a <= .9; a += .08) { const R = 13 - r * 4, w = Math.sin(t * 50 + r) * .7; easel.put(x + Math.cos(a0 + a) * (R + w) - v.vx / n * 7, y + Math.sin(a0 + a) * (R + w) - v.vy / n * 7, r ? B3 : B5, RAW); } },
  mince(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, w = Math.abs(Math.cos(t * 18)) * 3.4; for (let j = -4; j <= 4; j++) { const q = w * Math.sqrt(1 - (j / 4.6) ** 2); easel.box(x - q - 1, y + j, q * 2 + 3, 1, P1, 4); easel.box(x - q, y + j, q * 2 + 1, 1, j < 0 ? F4 : F3, 4); } easel.put(x - v.vx * .03, y, F4, RAW); easel.put(x - v.vx * .05, y, F3, RAW); },
  plomba(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, w = Math.sin(t * 20) * 2; for (let i = 1; i < 7; i++) easel.put(x - v.vx * i * .014, y - v.vy * i * .014 + Math.sin(i + t * 16), i < 4 ? W5 : W4, RAW); easel.disc(x, y, 5, P1, 4); easel.disc(x, y, 4, B2, 4); easel.disc(x - 1, y - 1, 2, B4, 4); easel.seg(x - 3, y + w, x + 3, y - w, B1, 4); },
  kahan(easel, v, t) { const x = easel.wx(v.x), y = v.y - 6; for (let i = 1; i < 9; i++) easel.disc(x - v.vx * i * .012, y - v.vy * i * .012 - i * .6, Math.max(0, 3.4 - i * .4), i < 3 ? F4 : i < 6 ? F3 : F2, RAW); easel.box(x - 4, y - 3, 8, 7, P1, 4); easel.box(x - 3, y - 2, 6, 5, W4, 4); easel.box(x - 2, y - 2, 4, 3, F4, RAW); easel.seg(x - 3, y - 4, x + 3, y - 4 - Math.sin(t * 20) * 2, B2, 4); },
  pavucina(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, s = t * 7, P = (a, r) => [x + Math.cos(s + a) * r, y + Math.sin(s + a) * r]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; easel.seg(x, y, ...P(a, 9), B5, RAW); for (const r of [4, 7]) easel.seg(...P(a, r), ...P(a + TAU / 7, r), r > 4 ? B4 : B5, RAW); } for (let i = 1; i < 8; i++) easel.put(x - v.vx * i * .016, y - v.vy * i * .016 + Math.sin(i + t * 20), B4, RAW); },
  balvan(easel, v, t) { const x = easel.wx(v.x), y = v.y - 7; rockBall(easel, x, y, 8, t * 9 * v.facing); easel.seg(x - 3, y - 3, x + 2, y + 1, F2, RAW); for (let i = 0; i < 6; i++) easel.put(x - v.vx * (.03 + i * .012), y - v.vy * (.03 + i * .012) + Math.sin(i * 4) * 5, i & 1 ? B2 : B1, 4); },
  vytrus(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5; for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * 1.6, r = 9 * Math.sqrt((i + 1) / 26) * (1 + Math.sin(t * 5 + i) * .15); easel.box(x + Math.cos(a) * r, y + Math.sin(a) * r * .9, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 5 === 0 ? B5 : i % 3 ? D1 : W5, RAW); } easel.disc(x, y, 3, D1, RAW); easel.disc(x - 1, y - 1, 1, B5, RAW); },
};
/** Světla z nových nestvůr: kahany, žíly, dech, jantar. */
export function deepLights(game) {
  const L = [];
  for (const b of game.bodies) { if (b.kind === 'zar') L.push({ x: b.x, y: b.y - 14, r: b.state === 'warn' ? 18 + 26 * b.progress : 84 * (1 - b.progress * .6) }); else if (b.kind === 'smola') L.push({ x: b.x, y: b.y - 10, r: b.state === 'warn' ? 14 + 16 * b.progress : 46 }); else if (b.kind === 'kahan') L.push({ x: b.x, y: b.y - 5, r: 44 }); else if (b.kind === 'rampouch' && b.state === 'warn') L.push({ x: b.x, y: b.y, r: 24 }); }
  for (const e of game.enemies) { if (e.dead) continue; const f = e.facing, a = e.attack;
    if (e.kind === 'havir') L.push({ x: e.x + f * 10, y: e.y - 44, r: 58 }); else if (e.kind === 'krtek') L.push({ x: e.x + f * 16, y: e.y - 48, r: a?.name === 'podkop' && a.phase === 'startup' ? 26 : 74 }); else if (e.kind === 'zvonik') L.push({ x: e.x, y: e.y - 62, r: a ? 80 : 56 }); else if (e.kind === 'san') L.push({ x: e.x + f * 10, y: e.y - 20, r: a?.name === 'plamen' && a.phase === 'active' ? 170 : a ? 96 : 66 }); else if (e.kind === 'kralovna') L.push({ x: e.x, y: e.y - 24, r: 66 }); else if (e.kind === 'golem') L.push({ x: e.x, y: e.y - 26, r: 42 }); else if (e.kind === 'obr') L.push({ x: e.x, y: e.y - 36, r: 62 }); else if (e.kind === 'pavouk') L.push({ x: e.x - f * 12, y: e.y - 16, r: 30 }); else if (e.kind === 'baba') L.push({ x: e.x, y: e.y - 40, r: 50 }); }
  return L;
}
