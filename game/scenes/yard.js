// Ohrada ve hře: skládá vrstvy z art/scenes/yard.js a přidává, co se během dne mění.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { drawWindow } from '../../art/houses.js';
import { buildRibs, buildRoofs } from '../../art/scenes/paint.js';
import { YARD, buildYardBack, buildYardFence, buildYardGround, drawBell, drawTorch, drawCrowd, drawSky } from '../../art/scenes/yard.js';
import { FAR, VW } from '../easel.js';

const { P1, P2, P3, P4, P5, D1, W1, W2, W3, W4, W5, B1, B2, B3, S2, S3, F3, V3, V4, V5 } = C;
const G = YARD.ground;
export const BENCH = { x: 224, w: 16 };
export { YARD };

/** Letící řepa: buřt s natí, otáčí se. */
export function drawBeet(easel, b, t) {
  const x = easel.wx(b.x), y = b.y - easel.drop, a = t * 14;
  easel.disc(x, y, 5, P1); easel.disc(x, y, 4, P4); easel.disc(x - 1, y - 1, 2, P5); easel.put(x - 2, y - 2, S3);
  for (const s of [-.5, 0, .5]) easel.seg(x + Math.cos(a + s) * 5, y + Math.sin(a + s) * 5, x + Math.cos(a + s) * 9, y + Math.sin(a + s) * 9, s ? V4 : V5);
}
/** Vlna po zemi: hřbet hlíny, který se žene od zvonu. */
export function drawWave(easel, b, t) {
  const x = easel.wx(b.x);
  for (let i = -13; i <= 13; i++) {
    const h = (1 - (i / 13) ** 2) * (13 + Math.sin(t * 40 + i) * 2);
    for (let j = 0; j < h; j++) easel.put(x + i, G - 1 - j, j > h - 2 ? W5 : j > h - 5 ? W4 : (i + j) % 5 ? W3 : W2);
    if ((i + (t * 30 | 0)) % 4 === 0) easel.put(x + i, G - h - 3 - (t * 50 + i * 7) % 6, B3);
  }
}

export function createYard(easel) {
  easel.drop = 0; easel.ground = G;
  const back = buildYardBack(), fence = buildYardFence(), floor = buildYardGround(), ribs = buildRibs();
  const roofsA = buildRoofs(900, 5, 190, 40, [P4, P5, D1]), roofsB = buildRoofs(1100, 13, 206, 52, [P3, P4, F3]);
  const layer = new Pix(VW, 270), groove = new Uint8Array(YARD.w);
  const S = { t: 0, mood: 'dopoledne', from: 'dopoledne', fade: 1, crowd: 'klid', bell: { a: 0, v: 0, fall: 0, down: false }, bench: false, planks: 0, hero: 480 };

  const bellStep = () => {
    const b = S.bell;
    if (b.down) return;                          // padá a leží podle jádra
    b.v = (b.v - b.a * .03) * .985; b.a += b.v;
  };
  const bench = () => {
    const x = easel.wx(BENCH.x), y = G - 16;
    easel.box(x - 5, y + 6, 26, 3, W4); easel.box(x - 5, y + 8, 26, 1, W2); easel.box(x - 2, y + 9, 3, 7, W2); easel.box(x + 15, y + 9, 3, 7, W2);
    const puff = Math.sin(S.t * 2) > 0 ? 1 : 0;          // kdo prohrál, ten tu leží a oddychuje
    easel.box(x - 3, y + 1 - puff, 14, 5 + puff, P1); easel.box(x - 2, y + 2 - puff, 12, 4 + puff, V3); easel.box(x - 2, y + 2 - puff, 12, 1, V4);
    easel.disc(x + 13, y + 2, 4, P1); easel.disc(x + 13, y + 2, 3, S3); easel.box(x + 11, y - 1, 5, 2, B1); easel.put(x + 14, y + 2, P1); easel.box(x - 7, y + 3, 5, 3, W1);
  };
  const ropes = zone => {
    for (const x of [zone.left, zone.right]) {
      const X = easel.wx(x); if (X < -10 || X > VW + 10) continue;
      easel.box(X - 3, G - 52, 6, 54, P1); easel.box(X - 2, G - 51, 4, 52, W3); easel.box(X - 2, G - 51, 1, 52, W5);
      const side = x === zone.left ? -1 : 1;
      for (const y of [G - 44, G - 28, G - 12]) for (let i = 0; i < 40; i++) { const Y = y + Math.sin(i / 40 * Math.PI) * 4 + Math.sin(S.t * 9 + i * .3) * .5; easel.box(X + side * i, Y, 1, 3, P1); easel.put(X + side * i, Y + 1, i % 3 ? W4 : W5); }
    }
  };

  return {
    S, bench: BENCH,
    ring() { S.bell.v += .05; },
    /** fall = o kolik je zvon níž, než visel; null = visí */
    hang(fall) { const b = S.bell; if (fall === null) { if (b.down) Object.assign(b, { a: 0, v: 0, fall: 0, down: false }); } else Object.assign(b, { fall, down: true, a: .12 * Math.min(1, fall / 90) }); },
    /** Nový den: prach je zase hladký. */
    clean() { groove.fill(0); },
    /** Srdce zvonu ryje do prachu rýhu, která zůstane. */
    drag(x) { for (let i = -2; i <= 2; i++) { const k = Math.round(x) + i; if (k >= 0 && k < YARD.w) groove[k] = 1; } },
    setMood(m, now = false) { if (m === S.mood) return; S.from = now ? m : S.mood; S.mood = m; S.fade = now ? 1 : 0; },
    step(hero) {
      S.t += 1 / 60; S.hero = hero.x; if (S.fade < 1) S.fade = Math.min(1, S.fade + 1 / 150);
      if (Math.random() < .004) S.bell.v += .006;           // vítr
      bellStep();
    },
    render(cam, people, { zone = null } = {}) {
      const { fb, depth } = easel, t = S.t, dark = S.mood === 'soumrak' || S.mood === 'noc', wx = x => x - cam;
      drawSky(fb, depth, cam, t, S.mood);
      ribs.blit(fb, -Math.round(cam * .22) - 30, 0, false, FAR, depth);
      roofsA.blit(fb, -Math.round(cam * .3), 0, false, FAR, depth); roofsB.blit(fb, -Math.round(cam * .5), 0, false, FAR, depth);
      back.blit(fb, -cam, 0, false, 1, depth);
      layer.clear();
      for (const w of back.windows) if (wx(w.x) > -30 && wx(w.x) < VW + 30) drawWindow(layer, wx(w.x), w.y, { ...w, lit: dark, night: dark, t });
      drawBell(layer, cam, S.bell.a, S.bell.fall);
      drawCrowd(layer, cam, t, S.crowd, S.hero);
      layer.blit(fb, 0, 0, false, 1, depth);
      fence.blit(fb, -cam, 0, false, 1, depth); floor.blit(fb, -cam, 0, false, 1, depth);
      for (let y = 268; y < 271; y++) for (let x = 0; x < VW; x++) easel.put(x, y, P2);
      for (let i = 0; i < VW; i++) if (groove[i + cam]) { easel.put(i, G + 5, P2); easel.put(i, G + 6, W1); easel.put(i, G + 4, W4); }
      if (S.bench) bench();
      if (zone) ropes(zone);
      if (S.bell.down) { layer.clear(); drawBell(layer, cam, S.bell.a, S.bell.fall); layer.blit(fb, 0, 0, false, 1, depth); }
      layer.clear(); for (const q of YARD.torches) if (dark) drawTorch(layer, wx(q.x), q.y, t + q.x); layer.blit(fb, 0, 0, false, 1, depth);
      people?.();
      const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0;
      const lights = dark ? [...YARD.torches.map(q => ({ x: wx(q.x), y: q.y - 6, r: (S.mood === 'noc' ? 92 : 74) + flick })), ...back.windows.map(w => ({ x: wx(w.x), y: w.y + 12, r: 26 }))] : [];
      if (S.mood === 'noc') lights.push({ x: wx(S.hero), y: G - 16, r: 46 });   // hrdina nesmí v noci zmizet
      easel.light({ from: S.from, mood: S.mood, fade: S.fade, lights, keep: 255 });
    },
  };
}
