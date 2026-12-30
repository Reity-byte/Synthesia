// Ohrada ve hře: skládá vrstvy z art/scenes/yard.js a přidává, co se během dne mění.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { drawWindow } from '../../art/houses.js';
import { LAYER, amount, mixColor } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { buildRibs, buildSkyline, mistBand } from '../../art/scenes/paint.js';
import { bunting, cloudShade, createAir, pennant } from '../../art/scenes/air.js';
import { FRONT_W, YARD, applyShade, buildFenceShade, buildYardBack, buildYardFence, buildYardFront, buildYardGround, crowdWave, drawBell, drawCrowd, drawCrowdNear, drawCrowdRear, drawSky, drawTorch, drawTrough } from '../../art/scenes/yard.js';
import { drawGym } from '../work/trainart.js';
import { VH, VW } from '../easel.js';

const { P1, P2, P3, P4, P5, D1, W1, W2, W3, W4, W5, B1, B2, B3, S2, S3, F3, V3, V4, V5 } = C;
const G = YARD.ground;
export const BENCH = { x: 224, w: 16 };
export { YARD };
const DUSK = { soumrak: 1, noc: 1 };
/** Světla se nerozsvěcují naráz: každé má svou chvíli. Vrací 0..1. */
const turn = (k, n) => Math.max(0, Math.min(1, k * 3 - (n * 7 % 5) * .5));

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
  const town = mistBand(buildSkyline(900, 5, { base: 168, amp: 26, size: .7, tower: .2 }), 158, 208, D1);
  const roofs = mistBand(buildSkyline(1100, 13, { base: 182, amp: 22, wall: [P4, P5, P3], roof: [P2, P3, P4] }), 176, 226, P5);
  const front = buildYardFront(), shades = {};
  const air = createAir({ ground: G, width: YARD.w, torches: YARD.torches, chimneys: [...town.chimneys.map(([x, y]) => [x, y, .3]), ...roofs.chimneys.map(([x, y]) => [x, y, .5])] });
  const put = (x, y, c, d) => easel.put(x, y, c, d);
  const layer = new Pix(VW, 270), groove = new Uint8Array(YARD.w);
  const S = { t: 0, mood: 'dopoledne', sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, crowd: 'klid', bell: { a: 0, v: 0, fall: 0, down: false }, bench: false, planks: 0, hero: 480, cam: 0, waves: [], calm: false, gym: null };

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
    /** Rána na místě x: dav na ni zareaguje, od nejbližších ke krajům. power 0 až 1 */
    react(x, power) { crowdWave(S.waves, x, S.t, power); },
    /** fall = o kolik je zvon níž, než visel; null = visí */
    hang(fall) { const b = S.bell; if (fall === null) { if (b.down) Object.assign(b, { a: 0, v: 0, fall: 0, down: false }); } else Object.assign(b, { fall, down: true, a: .12 * Math.min(1, fall / 90) }); },
    /** Nový den: prach je zase hladký. */
    clean() { groove.fill(0); },
    /** Srdce zvonu ryje do prachu rýhu, která zůstane. */
    drag(x) { for (let i = -2; i <= 2; i++) { const k = Math.round(x) + i; if (k >= 0 && k < YARD.w) groove[k] = 1; } },
    /** sky = { from, to, k }: mezi kterými náladami je světlo a jak daleko. */
    setSky(sky) { S.sky = sky; S.mood = sky.k >= 1 ? sky.to : sky.from; },
    step(hero) {
      S.t += 1 / 60; S.hero = hero.x;
      S.bell.v += Math.max(0, windAt(S.t, YARD.bell.x) - .45) * .0016;   // zvon se rozhoupe jen v poryvu
      air.step(S.t, S.cam, { fire: amount(S.sky, DUSK) > .5, calm: S.calm });
      bellStep();
    },
    render(cam, people, { zone = null } = {}) {
      const { fb, depth } = easel, t = S.t, { sky } = S, dusk = amount(sky, DUSK), night = amount(sky, { noc: 1 }), wx = x => x - cam;
      const crowd = { waves: S.waves, calm: S.calm };
      S.cam = cam;
      drawSky(fb, depth, cam, t, sky);
      ribs.blit(fb, -Math.round(cam * .14) - 60, 0, false, LAYER.DEEP, depth);
      town.blit(fb, -Math.round(cam * .3), 0, false, LAYER.FAR, depth);
      roofs.blit(fb, -Math.round(cam * .5), 0, false, LAYER.MID, depth);
      air.smoke(put, cam, t, sky);
      back.blit(fb, -cam, 0, false, LAYER.BACK, depth);
      bunting(put, cam, t, [246, 104], [418, 66], 20, 0, LAYER.BACK); bunting(put, cam, t, [544, 66], [772, 138], 22, 3, LAYER.BACK);
      for (let y = 88; y < G; y++) { easel.put(wx(244), y, W2, LAYER.BACK); easel.put(wx(245), y, W3, LAYER.BACK); easel.put(wx(246), y, W1, LAYER.BACK); }
      pennant(put, cam, t, 247, 90, 40, [V5, V4, V3], LAYER.BACK);
      layer.clear(); drawCrowdRear(layer, cam, t, S.crowd, S.hero, crowd); layer.blit(fb, 0, 0, false, LAYER.REAR, depth);
      layer.clear();
      back.windows.forEach((w, n) => { const on = turn(dusk, n) > 0; if (wx(w.x) > -30 && wx(w.x) < VW + 30) drawWindow(layer, wx(w.x), w.y, { ...w, lit: on, night: on, t }); });
      drawBell(layer, cam, S.bell.a, S.bell.fall);
      layer.blit(fb, 0, 0, false, 1, depth);
      layer.clear(); drawCrowd(layer, cam, t, S.crowd, S.hero, crowd); layer.blit(fb, 0, 0, false, LAYER.CROWD, depth);
      fence.blit(fb, -cam, 0, false, 1, depth); floor.blit(fb, -cam, 0, false, 1, depth);
      for (let y = 268; y < 271; y++) for (let x = 0; x < VW; x++) easel.put(x, y, P2);
      for (let i = 0; i < VW; i++) if (groove[i + cam]) { easel.put(i, G + 5, P2); easel.put(i, G + 6, W1); easel.put(i, G + 4, W4); }
      drawTrough(put, cam, t);
      if (S.bench) bench();
      if (S.gym && cam > 200) drawGym(easel, t, S.gym);
      if (zone) ropes(zone);
      if (S.bell.down) { layer.clear(); drawBell(layer, cam, S.bell.a, S.bell.fall); layer.blit(fb, 0, 0, false, 1, depth); }
      layer.clear(); YARD.torches.forEach((q, n) => { if (turn(dusk, n) > 0) drawTorch(layer, wx(q.x), q.y, t, q.x); }); layer.blit(fb, 0, 0, false, 1, depth);
      air.paint(put, cam, t, sky);
      people?.();
      const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0;
      const lights = [...YARD.torches.map((q, n) => ({ x: wx(q.x), y: q.y - 6, r: turn(dusk, n) * (74 + night * 18 + flick) })), ...back.windows.map((w, n) => ({ x: wx(w.x), y: w.y + 12, r: turn(dusk, n) * 26 }))].filter(l => l.r > 2);
      if (S.glow) lights.push({ x: wx(S.glow.x), y: S.glow.y, r: S.glow.r + night * 24 + flick });
      if (night > .1) lights.push({ x: wx(S.hero), y: G - 16, r: 46 * night, plain: true });   // hrdina nesmí v noci zmizet; hranu z toho nemá
      const shade = m => shades[m] ??= buildFenceShade(fence, m);
      easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights, levels: lvl => {      // stíny plotu blednou a naskakují s denní dobou
        for (const [m, power] of sky.from === sky.to ? [[sky.to, 1]] : [[sky.from, 1 - sky.k], [sky.to, sky.k]]) if (!DUSK[m]) applyShade(lvl, VW, VH, shade(m), cam, power);
        if (dusk < 1) cloudShade(lvl, VW, VH, cam, t, YARD.w, 1 - dusk);
      } });
      // popředí jde až přes hotový snímek: samé tmavé siluety, žádné světlo
      const { fin } = easel, ink = c => night > 0 ? mixColor(c, P1, night) : c, over = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) fin[y * VW + x] = ink(c); };
      drawCrowdNear(over, cam, t, S.crowd, crowd);
      const fx = Math.round(cam * 1.3);
      for (const [a, b] of [[0, 60], [FRONT_W - 60, FRONT_W]]) for (let X = Math.max(a, fx); X < Math.min(b, fx + VW); X++) for (let y = 50; y < 270; y++) { const c = front.d[y * FRONT_W + X]; if (c) fin[y * VW + X - fx] = ink(c); }
    },
  };
}
