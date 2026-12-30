// Krajina za městem ve hře: skládá vrstvy z art/scenes a oživuje je. Co na místě roste a žije navíc, kreslí systémy z game/wilds.
import { C } from '../../art/palette.js';
import { Pix, bayer, rng } from '../../art/pix.js';
import { LAYER, WATER, amount, mixColor } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { WATER_PX } from '../../art/scenes/paint.js';
import { cloudShade, createAir } from '../../art/scenes/air.js';
import { drawSky } from '../../art/scenes/sky.js';
import { grass } from '../../art/scenes/nature.js';
import { PLACES } from '../wilds/places.js';
import { wildLevel } from '../wilds/levels.js';
import { parseLevel } from '../../core/src/level.js';
import { BIOMES } from './biomes.js';
import { VH, VW } from '../easel.js';

const { P1, W4, W5, A2, A3, V4 } = C;
const DAY = { dopoledne: 1, poledne: 1, odpoledne: 1 };

export function createWild(easel, id) {
  const { fb, depth, fin } = easel, place = PLACES[id], ground = parseLevel(wildLevel(id)).ground, H = place.height ?? 270;
  const art = BIOMES[place.biome](place, ground), R = rng(id.length * 131 + place.width), rnd = (a, b) => a + R() * (b - a);
  const S = { t: 0, cam: 0, sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, calm: false, rain: 0, noise() {} }, h = { x: 0, y: 0, vx: 0, ground: true, low: true };
  const air = place.dark ? null : createAir({ ground: 224, width: place.width, chimneys: art.chimneys ?? [] });
  const parts = [], rain = Array.from({ length: 80 }, () => ({ x: rnd(0, VW), y: rnd(0, VH), s: rnd(5, 8), z: rnd(-6, 40) }));
  const seen = (x, m = 60) => x > S.cam - m && x < S.cam + VW + m, wx = x => x - S.cam;
  const add = (x, y, vx, vy, c, life, g = .1, raw = false) => parts.length < 220 && parts.push({ x, y, vx, vy, c, life, g, raw });
  const put = (x, y, c, d = LAYER.NEAR) => easel.put(x - S.cam, y, c, d);
  const kit = { S, h, place, ground, easel, put, wx, seen, add, rnd, R, wind: x => windAt(S.t, x) };
  const life = art.life?.(kit) ?? {};

  function step(hero) {
    S.t += 1 / 60; const was = h.ground; Object.assign(h, hero); S.calm = hero.calm; h.low = h.y > ground(h.x) - 14;
    if (h.ground && !was) for (let i = 0; i < 7; i++) add(h.x + rnd(-6, 6), h.y, rnd(-.8, .8), -rnd(.2, .9), art.dust?.[i & 1] ?? (i & 1 ? V4 : W4), 18, .05);
    air?.step(S.t, S.cam, { calm: S.calm }); life.step?.();
    for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0) parts.splice(i, 1); }
    if (S.rain && !place.dark) { const slant = windAt(S.t, S.cam + 240); for (const d of rain) { d.y += d.s; d.x -= d.s * .22 - (slant - .16) * 1.6; const X = d.x + S.cam, g = ground(Math.max(0, Math.min(place.width, X))) + Math.max(0, d.z); if (d.y > g) { if (R() > .5) add(X, g - 1, rnd(-.4, .4), -.6, A3, 6); d.y = rnd(-40, 0); d.x = rnd(0, VW + 60); } } }
  }
  function render(cam, people, { lights = [], back, front, rise = 0 } = {}) {
    S.cam = cam; const t = S.t, sky = place.dark ? { from: 'noc', to: 'noc', k: 1 } : S.sky, day = amount(sky, DAY), night = amount(sky, { noc: 1 });
    if (place.dark) { fb.d.fill(art.void ?? P1); depth.fill(LAYER.NEAR); } else drawSky(fb, depth, cam, t, sky);
    for (const l of art.layers) l.pix.blit(fb, Math.round(l.x - cam * l.k), Math.round((l.y ?? 0) - rise * (l.ky ?? l.k)), false, LAYER[l.depth], depth);
    air?.smoke((x, y, c, d) => easel.put(x, y, c, d), cam, t, sky);
    life.behind?.();
    art.main.blit(fb, -cam, -rise, false, LAYER.NEAR, depth);
    life.back?.();
    const blades = (o, lift) => art.grass && grass((x, y, c) => put(x, y, c), cam - 4, cam + VW + 4, ground, x => windAt(t, x), h, { ...art.grass, ...o, lift });
    blades({ seed: 1 }, 1);
    air?.paint((x, y, c, d) => easel.put(x, y, c, d), cam, t, sky);
    back?.(); people?.(); front?.();
    blades({ seed: 2, step: 5, height: (art.grass?.height ?? 8) * .55, flowers: null }, 3);
    life.front?.();
    for (const q of parts) put(q.x, q.y, q.c, q.raw ? LAYER.RAW : LAYER.NEAR);
    const glow = [...lights, ...(life.lights?.(1 - day, night) ?? [])];
    if (place.dark) glow.push({ x: wx(h.x), y: h.y - 18 - rise, r: 84, plain: true }); else if (night > .1) glow.push({ x: wx(h.x), y: h.y - 16, r: 44 * night, plain: true });
    easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights: glow, shade: place.dark ? [[0, 0, VW, VH]] : art.shade?.(cam) ?? [], keep: WATER_PX, levels: lvl => {
      if (place.dark) dim(lvl, glow); else if (day > 0 && !S.rain && place.biome !== 'les') cloudShade(lvl, VW, VH, cam, t, place.width, day);
      life.levels?.(lvl, day);
    } });
    life.water?.(fin, sky);
    const drop = mixColor(A3, A2, night); if (S.rain && !place.dark) for (const d of rain) for (let i = 0; i < d.s; i++) { const x = Math.round(d.x + i * .22), y = Math.round(d.y - i); if (x >= 0 && y >= 0 && x < VW && y < VH) fin[y * VW + x] = drop; }
    if (art.front) { const fx = Math.round(cam * 1.3), ink = c => night > 0 ? mixColor(c, P1, night) : c; for (let y = 200; y < VH; y++) for (let x = 0; x < VW; x++) { const c = art.front.get(x + fx, y + rise); if (c) fin[y * VW + x] = ink(c); } }
  }
  /** Tma v podzemí: kolem světel je ještě pás obyčejného šera, dál jen obrysy. */
  function dim(lvl, glow) {
    for (const l of glow) { const r = l.r * 2.1; for (let y = Math.max(0, l.y - r | 0); y < Math.min(VH, l.y + r); y++) for (let x = Math.max(0, l.x - r | 0); x < Math.min(VW, l.x + r); x++) { const i = y * VW + x; if (lvl[i]) continue; const k = Math.hypot(x - l.x, (y - l.y) * 1.15) / r; if (k < .9 + (bayer[(y & 3) * 4 + (x & 3)] - 7.5) * .012) lvl[i] = 1; } }
  }
  return {
    S, step, render,
    setSky(sky) { S.sky = sky; },
    punch(x, y, face) { life.punch?.(x + face * 16, y, face); if (h.low && art.grass) for (let i = 0; i < 5; i++) add(x + face * rnd(8, 22), y - rnd(2, 9), face * rnd(.4, 1.8), -rnd(.3, 1.2), i & 1 ? V4 : W5, 26, .06); return false; },
    bounce(ledge) { life.bounce?.(ledge); for (let i = 0; i < 14; i++) add(rnd(ledge.x0, ledge.x1), ledge.y + 3, rnd(-1.2, 1.2), -rnd(.4, 2), i & 1 ? W5 : W4, 44, .05); },
  };
}
