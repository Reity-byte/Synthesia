// Kouzla a střely. Magie je v tomhle světě zvuk, který jde vidět: kruhy, uzly na niti a ozvěny. Barva X1, X2, nic jiného ji nemá.
import { drawSharpened } from './brus.js';
import { C } from './palette.js';
import { POSES, blend } from './rig.js';
import { ARENA_BODIES } from './arena.js';
import { DEEP_BODIES, deepLights } from './deepspells.js';
import { CULT_BODIES } from './cult.js';
const { F1, F2, F3, F4, P1, P2, V4, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, X1, X2 } = C;
const RAW = 3, TAU = Math.PI * 2, out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;

/** Hrdina čaruje: niť omotá kolem dlaně, zakloní se a pak ruku vystřelí dopředu. */
export function castPose(v) {
  const c = v.charge ?? 0;
  if (v.spell === 'koreny') { // klekne a dlaň přitiskne k zemi, pak ji škubne vzhůru
    const kneel = { ...POSES.guard(), hy: -6, lean: 7, f: [9, 0], b: [-8, 0], hf: [10, 11], hb: [-4, 3], hd: [2, 3], hem: 2, out: 1 }, pull = { ...POSES.guard(), hy: -13, lean: -4, f: [8, 0], b: [-8, 0], hf: [9, -17], hb: [-8, -2], hd: [-1, -2], hem: -6, out: 1 };
    return v.castForm ? blend(pull, POSES.recover(), out((v.t - .14) * 2)) : { ...kneel, hy: kneel.hy + c, hf: [kneel.hf[0] + (c > .9 ? Math.sin(v.t * 60) * .7 : 0), kneel.hf[1]] };
  }
  if (v.spell === 'ticho') { // ruce sepne před hrudí, při slově je rozhodí do stran
    const hush = { ...POSES.guard(), hy: -10, lean: 0, f: [4, 0], b: [-4, 0], hf: [7, 0], hb: [6, 1], hd: [1, 2], hem: 0, out: 1 }, open = { ...hush, hy: -12, f: [8, 0], b: [-8, 0], hf: [14, -4], hb: [-13, -4], hd: [0, -2], hem: 6 };
    return v.castForm ? blend(v.castForm === 'full' ? open : hush, POSES.recover(), out((v.t - .14) * 2)) : { ...hush, hy: hush.hy + c * 2 };
  }
  const wind = { ...POSES.guard(), hy: -9, lean: -3, f: [7, 0], b: [-7, 0], hf: [-4, -3], hb: [9, -4], hem: 3, out: 1 }, hit = { ...POSES.heavy1(), hy: -9, lean: 4, f: [9, 0], b: [-8, 0], hf: [16, 0], hb: [-7, 5], hem: -6 };
  if (v.castForm) return blend(v.castForm === 'full' ? { ...hit, lean: -2, hd: [-1, 0], hem: 6 } : hit, POSES.recover(), out((v.t - .1) * 2));
  return { ...wind, hy: wind.hy + c * 1.5, hf: [wind.hf[0] + (c > .9 ? Math.sin(v.t * 60) * .7 : 0), wind.hf[1] - c * 5] };
}
/** Kolik magie zbývá: uzly na červené niti svítí. Zlomek uzlu jen doutná. */
export function paintKnots(easel, thread, mana, t, max = 4) {
  const n = Math.ceil(mana), step = Math.min(2, (thread.length - 2) / Math.max(1, max - 1)), at = u => { const j = Math.min(thread.length - 2, Math.floor(u)), k = Math.min(1, u - j), a = thread[j], b = thread[j + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
  for (let i = 0; i < n; i++) { const a = at(Math.min(thread.length - 1, 1.6 + i * step)), full = mana >= i + 1, x = easel.wx(a.x), y = a.y; easel.put(x, y, full ? X2 : X1, RAW); if (full) { easel.put(x + 1, y, X1, RAW); easel.put(x, y + 1, Math.sin(t * 4 + i) > 0 ? X2 : X1, RAW); } }
}
/** Kruhy, které se během vyslovování stahují do dlaně. */
export function paintCast(easel, v, t) {
  if (v.castForm) return;
  const c = v.charge ?? 0, low = v.spell === 'koreny', x = easel.wx(v.x) + v.facing * (low ? 13 : v.spell === 'ticho' ? 8 : -3), y = low ? v.y - 3 : v.spell === 'ticho' ? v.y - 20 : v.y - 26 - c * 5, dot = (X, Y, k) => easel.put(X, Y, k, RAW);
  for (let r = 0; r < 1 + (c > .1 ? 1 : 0) + (c > .55 ? 1 : 0); r++) { const R = 6 + r * 6 + (1 - ((t * 1.6 + r / 3) % 1)) * 5, n = 7 + r * 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * (r & 1 ? -3 : 3); dot(x + Math.cos(a) * R, y + Math.sin(a) * R * .8, i % 3 ? X1 : X2); } }
  easel.disc(x, y, 1 + Math.round(c * 2), c > .98 ? B5 : X2, RAW);
}
/** Znamení na zemi: obrys se zaplňuje, až je plný, udeří. */
function circle(easel, v, t) {
  const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
  if (v.state === 'warn') {
    for (let a = 0; a < TAU; a += .05) { const X = x + Math.cos(a) * w, Y = y + 1 + Math.sin(a) * 4; easel.put(X, Y, Math.sin(a * 9 + t * 8) > -.2 ? X2 : X1, RAW); }
    for (let a = 0; a < TAU; a += .09) easel.put(x + Math.cos(a) * w * k, y + 1 + Math.sin(a) * 4 * k, X2, RAW);
    for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1, a = i * 2.4; easel.seg(x + Math.cos(a) * w * .9, y - u * 20 * k, x + Math.cos(a) * w * .9, y - u * 20 * k - 3, u < .5 ? X2 : X1, RAW); }
    return;
  }
  const h = v.h * out(k * 5), thin = Math.max(0, 1 - Math.max(0, k - .25) * 1.35);
  for (let j = 0; j < h; j++) { const half = w * thin * (.92 + Math.sin(j * .35 + t * 40) * .08); for (let i = -half; i <= half; i++) { const e = Math.abs(i) / half; if (e > .8 && (i + j | 0) % 2) continue; easel.put(x + i, y - j, e < .34 ? B5 : e < .7 ? X2 : X1, RAW); } }
}
/** Kořeny: nejdřív praská zem, pak vyrazí trny. */
function roots(easel, v, t) {
  const x = easel.wx(v.x), y = v.y, w = v.w / 2, k = v.progress;
  if (v.mine) for (let i = 0; i < 10; i++) { const a = i * 2.4, u = (t * 1.8 + i / 10) % 1; easel.put(x + Math.cos(a) * w, y - 2 - u * (v.state === 'warn' ? 14 : 46), u < .5 ? X2 : X1, RAW); }   // hrdinovy kořeny prozařuje magie
  if (v.state === 'warn') { for (let i = -w; i <= w; i++) { const b = Math.abs(Math.sin(i * 1.7 + t * 30)) * k * 4; easel.put(x + i, y - b, W5, 1); easel.put(x + i, y + 1, P1, 1); if (i % 4 === 0) easel.put(x + i, y - b - 2 - (t * 30 + i * 5) % 7 * k, W4, 1); } return; }
  const h = v.h * (k < .3 ? out(k * 8) : Math.max(0, 1 - (k - .3) / .7));
  for (const [o, s, l] of [[-9, .75, -4], [8, .85, 5], [0, 1, 2], [-4, .55, -7], [12, .5, 6]]) for (const pass of [2, 1]) for (let j = 0; j < h * s; j++) { const u = j / (v.h * s), r = (1 - u) * 3.4 + (pass > 1 ? 1 : 0), X = x + o + l * u * u * 1.6 + Math.sin(j * .3 + o) * 1.2; for (let i = -r; i <= r; i++) easel.put(X + i, y - j, pass > 1 ? P1 : i < 0 ? W2 : u > .85 ? B4 : j % 7 === 0 ? V4 : W3, 4); }
}
const DRAW = {
  ...ARENA_BODIES, ...DEEP_BODIES, ...CULT_BODIES, nabrouseno: drawSharpened,
  kruh: circle, koreny: roots,
  /** Ticho: tenká slupka, na které zvuk zhasíná. Celé slovo je prstenec, co se rozletí. */
  ticho(easel, v, t) {
    const x = easel.wx(v.x), y = v.y - (v.form === 'full' ? 30 : 14), k = v.form === 'full' ? out(v.t / .28) : 1, r = v.r * k, fade = v.form === 'full' ? 1 - v.t / .4 : v.left;
    for (let a = 0; a < TAU; a += .7 / r) { const n = Math.sin(a * 9 + t * (v.form === 'full' ? 0 : 7)); if (n > 1.1 - fade * 2.1) easel.put(x + Math.cos(a) * r, y + Math.sin(a) * r * (v.form === 'full' ? .42 : 1), n > .4 ? X2 : X1, RAW); }
    if (v.form === 'full') { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = r * (.55 + i % 3 * .12); easel.seg(x + Math.cos(a) * q, y + Math.sin(a) * q * .42, x + Math.cos(a) * (q + 8 * fade), y + Math.sin(a) * (q + 8 * fade) * .42, i & 1 ? B5 : X2, RAW); } }
    else for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - t * 1.4, u = (t * 1.3 + i / 12) % 1; easel.put(x + Math.cos(a) * r * (1 - u * .35), y + Math.sin(a) * r * (1 - u * .35), i % 3 ? X1 : B5, RAW); }
  },
  /** Ozvěna: obrys hrdiny z kruhů, který se stáhne do bodu a praskne. */
  ozvena(easel, v, t) {
    const x = easel.wx(v.x), y = v.y, f = v.facing, k = v.progress;
    if (v.state === 'warn') {
      const j = k > .7 ? Math.sin(t * 90) : 0, on = (X, Y) => (X + Y | 0) % 2 === 0 || k > .8;
      for (let j2 = 0; j2 < 26; j2++) { const w = j2 < 9 ? 3 : j2 < 18 ? 4.5 : 4; for (let i = -w; i <= w; i++) { const edge = Math.abs(i) > w - 1.2 || j2 === 0 || j2 === 25; if ((edge || (j2 + i | 0) % 4 === 0) && on(i, j2)) easel.put(x + i * f + j + (j2 > 8 ? f : 0), y - j2, edge ? X2 : X1, RAW); } }
      const r = 28 * (1 - k) + 4; for (let a = 0; a < TAU; a += .2) easel.put(x + Math.cos(a) * r, y - 14 + Math.sin(a) * r * .8, X1, RAW); return;
    }
    const r = 6 + out(k * 1.4) * 26; for (let n = 0; n < 3; n++) { const R = r - n * 6; if (R > 2 && k < 1 - n * .1) for (let a = 0; a < TAU; a += .8 / R) if (Math.sin(a * 11 + n) > k * 2 - 1.1) easel.put(x + Math.cos(a) * R, y - 16 + Math.sin(a) * R * .8, n ? X1 : k < .4 ? B5 : X2, RAW); }
  },
  prach(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, big = v.state === 'spent' ? 5 : 8; for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * (1 + i % 3), r = big * Math.sqrt((i + 1) / 34) * (1 + Math.sin(t * 6 + i) * .15); easel.put(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r, i % 4 === 0 ? P2 : i % 3 ? W5 : W4, RAW); } },
  /** Co zbylo z jantarového slizu: nafukuje se a pění, čárkovaný oblouk ukazuje, kam až bouchne. */
  vybuch(easel, v, t) {
    const x = easel.wx(v.x), y = v.y, k = v.progress, R = v.w / 2;
    if (v.state === 'warn') {
      const w = 13 + k * 9 + Math.sin(t * (14 + k * 40)) * 1.3, h = 7 + k * 15; for (let j = 0; j < h; j++) { const half = w * Math.sqrt(1 - (j / h) ** 2); for (let i = -half; i <= half; i++) { const e = i / half; easel.put(x + i, y - j - 1, Math.abs(e) > .9 || j < 1 || j > h - 2 ? P1 : k > .75 && Math.sin(t * 45) > 0 ? F4 : e > .25 && j > h * .5 ? F3 : e < -.5 ? F1 : F2, 4); } }
      for (let i = 0; i < 7; i++) { const u = (t * 1.6 + i / 7) % 1; easel.put(x - w * .6 + i * w * .2, y - h * u, F4, 4); }
      for (let a = 0; a <= Math.PI; a += .06) if (Math.floor(a * 16 + t * 6) % 3) easel.put(x + Math.cos(a) * R, y - Math.sin(a) * v.h, k > .6 ? F4 : F3, RAW); return;
    }
    const r = out(k * 1.6); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI, q = r * (.55 + (i * 7 % 10) / 18), X = x + Math.cos(a) * R * q, Y = y - Math.sin(a) * v.h * q + k * k * 14, s = Math.max(1, Math.round(4 * (1 - k))); easel.box(X, Y, s, s, i % 4 === 0 ? F4 : i & 1 ? F3 : F2, RAW); }
    if (k < .3) easel.disc(x, y - 10, 16 * (1 - k * 2.5), F4, RAW);
  },
  bludicka(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, f = v.state === 'spent' ? 0 : 1; for (let i = 1; i < 8 * f; i++) easel.disc(x - v.vx * i * .016, y - v.vy * i * .016 + Math.sin(t * 16 - i) * 2, Math.round(3 - i * .4), i < 3 ? X2 : X1, RAW); easel.disc(x, y, 4, X1, RAW); easel.disc(x, y, 3, X2, RAW); easel.box(x - 1, y - 1, 2, 2, B5, RAW); },
  jiskra(easel, v, t) { const x = easel.wx(v.x), y = v.y - v.h / 2, f = v.facing; for (let i = 0; i < 16; i++) easel.put(x - f * i, y + Math.sin(i * .9 - t * 50) * Math.min(3, i * .4), i < 6 ? X2 : X1, RAW); easel.disc(x, y, 3, X2, RAW); easel.seg(x - 1, y, x + f * 4, y, B5, RAW); },
  jiskraPlna(easel, v, t) { const x = easel.wx(v.x), y = v.y - v.h / 2, f = v.facing; for (let r = 0; r < 4; r++) { const R = 12 - r * 1.5, X = x - f * r * 8, th = r ? 1 : 3; for (let a = -1.35; a <= 1.35; a += .05) for (let o = 0; o < th; o++) if (!r || Math.sin(a * 14 + r + t * 30) > -.3) easel.put(X + f * (Math.cos(a) * R - 6 - o), y + Math.sin(a) * R * 1.15, r ? (r > 1 ? X1 : X2) : o ? X2 : B5, RAW); } easel.seg(x - f * 26, y, x + f * 5, y, X2, RAW); },   // zvon ležící na boku, který letí
  kamen(easel, v, t) { const x = easel.wx(v.x), y = v.y - 5, a = t * 15; easel.disc(x, y, 4, P1); easel.disc(x, y, 3, B2); easel.put(x + Math.cos(a) * 2, y + Math.sin(a) * 2, B4); easel.put(x - Math.cos(a) * 2, y - Math.sin(a) * 2, B1); },
  sipka(easel, v) { const x = easel.wx(v.x), y = v.y - 5, n = Math.hypot(v.vx, v.vy) || 1, c = v.vx / n, s = v.vy / n, at = u => [x + c * u, y + s * u]; for (const o of [-1, 1]) easel.seg(...at(-9).map((q, i) => i ? q + o : q), ...at(6).map((q, i) => i ? q + o : q), P1, RAW); easel.seg(...at(-9), ...at(5), W5, RAW); easel.seg(...at(5), ...at(8), B5, RAW); easel.box(...at(-10).map((q, i) => i ? q - 1 : q), 3, 3, B4, RAW); if (v.state === 'flying') easel.seg(...at(-14), ...at(-30), B3, RAW); },
};
/** Nakreslí tělo z jádra (game.bodies), když patří sem. Vrací true, když ano. */
export function paintSpell(easel, view, t) { const d = DRAW[view.kind]; if (!d) return false; d(easel, { ...view, y: view.y - easel.drop }, t); return true; }
/** Vlna krystalů po zemi. */
export function crystalWave(easel, v, t) { const x = easel.wx(v.x), y = v.y; for (const [o, h, l] of [[-7, 9, -2], [5, 11, 3], [-1, 16, 1]]) for (let j = 0; j < h; j++) { const r = (1 - j / h) * 3.4, X = x + (o + l * j / h) * v.facing; for (let i = -r - 1; i <= r + 1; i++) easel.put(X + i, y - j - 1 + (Math.sin(t * 40 + o) > 0 ? 1 : 0), Math.abs(i) > r ? P1 : i > 0 ? C.A3 : j > h - 4 ? B5 : C.A2, 4); } }
/** Světla kouzel a luceren ve světových souřadnicích: [{ x, y, r }]. */
export function spellLights(game) {
  const L = deepLights(game);
  for (const b of game.bodies) { if (b.kind === 'kruh') L.push({ x: b.x, y: b.y - 12, r: b.state === 'warn' ? 30 + 20 * b.progress : 78 * (1 - b.progress * .6) }); else if (b.kind === 'bludicka' && b.state !== 'spent') L.push({ x: b.x, y: b.y, r: 34 }); else if (b.kind === 'jiskra') L.push({ x: b.x, y: b.y, r: 40 }); else if (b.kind === 'ticho') L.push({ x: b.x, y: b.y - 14, r: b.form === 'full' ? 120 * (1 - b.t / .4) + 10 : 46 }); else if (b.kind === 'ozvena') L.push({ x: b.x, y: b.y - 14, r: b.state === 'warn' ? 34 : 66 }); else if (b.kind === 'koreny' && b.struck) L.push({ x: b.x, y: b.y - 12, r: 34 }); else if (b.kind === 'jiskraPlna') L.push({ x: b.x, y: b.y - 10, r: 84 }); }
  for (const e of game.enemies) if (e.kind === 'saman' && !e.dead) L.push({ x: e.x + e.facing * 14, y: e.y - 34, r: e.attack ? 52 : 30 }); else if (e.kind === 'svetlonos' && !e.dead) L.push({ x: e.x + e.facing * 22, y: e.y - 34, r: 58 });
  const p = game.player; if (p.state === 'cast') L.push({ x: p.x, y: p.y - 24, r: 34 + 30 * (p.chargeLevel ?? 0) });
  return L;
}
