// Kolbiště ve městě. Stejný tvar jako scéna krajiny: { S, step, render, setSky, punch, bounce }.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { LAYER, amount } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { buildRibs, buildSkyline, mistBand } from '../../art/scenes/paint.js';
import { cloudShade, createAir, pennant } from '../../art/scenes/air.js';
import { crowdWave, drawCrowd, drawCrowdNear, drawCrowdRear } from '../../art/scenes/crowd.js';
import { drawSky } from '../../art/scenes/sky.js';
import { G, LAMPS, W, buildArcade, buildParapet, buildSand, drawLamp } from '../../art/scenes/kolbiste.js';
import { drawSlate } from '../../art/arenaslate.js';
import { KOLBISTE, SHOW } from '../arena/show.js';
import { VH, VW } from '../easel.js';

const { P1, P2, P3, P4, D1, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, V3, V4, V5 } = C;
const DUSK = { soumrak: 1, noc: 1 }, DAY = { dopoledne: 1, poledne: 1, odpoledne: 1 };

export function createKolbiste(easel) {
  const { fb, depth } = easel, back = buildArcade(), wall = buildParapet(), sand = buildSand(), ribs = buildRibs();
  const town = mistBand(buildSkyline(900, 9, { base: 150, amp: 30, size: .8, tower: .3 }), 140, 196, D1), layer = new Pix(VW, 270);
  const S = { t: 0, cam: 0, sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, calm: false, rain: 0, noise() {} }, parts = [];
  const air = createAir({ ground: G, width: W, chimneys: [] }), hero = { x: 0, y: G, vx: 0, ground: true };
  const add = (x, y, vx, vy, c, life, g = .08) => parts.length < 160 && parts.push({ x, y, vx, vy, c, life, g }), rnd = (a, b) => a + Math.random() * (b - a);
  const put = (x, y, c, d = LAYER.NEAR) => easel.put(x, y, c, d);
  const grit = (x, n, dir = 0, pow = 1) => { if (x > 206 && x < 754) for (let i = 0; i < n; i++) add(x + rnd(-6, 6), G, dir * rnd(.3, 1.4) + rnd(-.6, .6) * pow, -rnd(.3, 1.4) * pow, i % 3 ? W5 : B4, rnd(14, 26)); };
  return {
    S,
    step(h) {
      S.t += 1 / 60; const was = hero.ground; Object.assign(hero, h); S.calm = h.calm;
      if (hero.ground && !was) grit(hero.x, 9); else if (hero.ground && Math.abs(hero.vx) > 1.6 && Math.random() < .3) grit(hero.x, 1, -Math.sign(hero.vx));
      air.step(S.t, S.cam, { calm: S.calm });
      for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0 || q.y > G + 8) parts.splice(i, 1); }
    },
    render(cam, people, { lights = [], back: behind, front, zone = null } = {}) {
      S.cam = cam; const t = S.t, { sky } = S, dusk = amount(sky, DUSK), night = amount(sky, { noc: 1 }), wx = x => x - cam, crowd = { waves: SHOW.waves, calm: S.calm };
      drawSky(fb, depth, cam, t, sky);
      ribs.blit(fb, -Math.round(cam * .16) - 30, -22, false, LAYER.DEEP, depth);
      town.blit(fb, -Math.round(cam * .3), -34, false, LAYER.FAR, depth);
      back.blit(fb, -cam, 0, false, LAYER.BACK, depth);
      for (const [x, c] of [[232, [V5, V4, V3]], [372, [B4, B3, B2]], [588, [A3, A2, A1]], [728, [V5, V4, V3]]]) { for (let y = 40; y < 78; y++) { easel.put(wx(x), y, B3, LAYER.BACK); easel.put(wx(x) + 1, y, P3, LAYER.BACK); } pennant(put, cam, t, x + 2, 41, 34, c, LAYER.BACK); }
      layer.clear(); drawCrowdRear(layer, cam, t, SHOW.crowd, hero.x, crowd); layer.blit(fb, 0, 0, false, LAYER.REAR, depth);
      layer.clear(); drawCrowd(layer, cam, t, SHOW.crowd, hero.x, crowd); layer.blit(fb, 0, 0, false, LAYER.CROWD, depth);
      wall.blit(fb, -cam, 0, false, LAYER.NEAR, depth); sand.blit(fb, -cam, 0, false, LAYER.NEAR, depth);
      for (let x = 0; x < VW; x++) easel.put(x, 270, P2);
      const { slate } = KOLBISTE; drawSlate((x, y, c) => put(x, y, c), wx(slate.x), slate.y, slate.w, slate.h, SHOW.book?.stupen ?? {}, SHOW.fresh, t);
      LAMPS.forEach(l => drawLamp(put, wx(l.x), l.y, t, dusk > .3));
      behind?.();
      if (zone) for (const x of [zone.left, zone.right]) { const X = wx(x), side = x < 480 ? -1 : 1; for (let j = 0; j < 56; j++) for (let i = 0; i < 5; i++) put(X + side * 2 + i - 2, G - j, i === 0 || i === 4 ? P1 : i === 1 ? B4 : B2); for (const y of [G - 48, G - 30, G - 12]) for (let i = 0; i < 34; i++) { const Y = Math.round(y + Math.sin(i / 34 * Math.PI) * 5 + Math.sin(t * 6 + i * .4) * .4); put(X + side * (i + 4), Y, i % 4 < 2 ? B3 : P1); put(X + side * (i + 4), Y + 1, i % 4 < 2 ? P1 : B1); } }   // během zápasu natáhnou řetěz
      air.paint(put, cam, t, sky);
      people?.(); front?.();
      for (const q of parts) put(wx(q.x), q.y, q.c);
      const flick = Math.sin(t * 9) + Math.sin(t * 15) > .5 ? 2 : 0, glow = [...lights, ...LAMPS.map(l => ({ x: wx(l.x), y: l.y, r: dusk * (62 + night * 24 + flick) })).filter(l => l.r > 4)]; if (night > .1) glow.push({ x: wx(480), y: G - 20, r: 150 * night, plain: true }, { x: wx(hero.x), y: hero.y - 16, r: 44 * night, plain: true });
      const day = amount(sky, DAY);
      easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights: glow, levels: lvl => { if (day > 0 && !S.rain) cloudShade(lvl, VW, VH, cam, t, W, day * .7); } });
      if (cam > 120) { const near = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) easel.fin[y * VW + x] = c; }; drawCrowdNear(near, cam, t, SHOW.crowd, crowd); }
    },
    setSky(sky) { S.sky = sky; },
    punch(x, y, face) { grit(x + face * 14, 4, face, .8); return false; },
    bounce() {},
    /** Rána na místě x: dav na ni zareaguje. */
    react(x, power) { crowdWave(SHOW.waves, x, S.t, power); },
  };
}
