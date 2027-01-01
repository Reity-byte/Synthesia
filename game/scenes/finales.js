// Scény, které patří jen finále. Stejný tvar jako scéna krajiny: { S, step, render, setSky, punch, bounce }. Klíč = id místa z game/endings/places.js.
import { C } from '../../art/palette.js';
import { Pix } from '../../art/pix.js';
import { LAYER, amount } from '../../art/light.js';
import { buildSkyline, mistBand } from '../../art/scenes/paint.js';
import { bunting, createAir } from '../../art/scenes/air.js';
import { drawCrowd, drawCrowdNear, drawCrowdRear } from '../../art/scenes/crowd.js';
import { drawLamp } from '../../art/scenes/kolbiste.js';
import { drawSky } from '../../art/scenes/sky.js';
import { G, LAMPS, W, buildBoards, buildFrame, buildHouses, buildPlanks, drawCloth, drawFlags, drawFootlight, drawNameStone } from '../../art/scenes/jeviste.js';
import { SHOW } from '../endings/slava-show.js';
import { VH, VW } from '../easel.js';
const { P1, P2, W3, W4, W5, B4, D1 } = C;

function createNamesti(easel) {
  const { fb, depth } = easel, houses = buildHouses(), frame = buildFrame(), boards = buildBoards(), planks = buildPlanks(), layer = new Pix(VW, 270), town = mistBand(buildSkyline(900, 9, { base: 150, amp: 30, size: .8, tower: .3 }), 140, 196, D1);
  const S = { t: 0, cam: 0, sky: { from: 'soumrak', to: 'soumrak', k: 1 }, calm: false, rain: 0, noise() {} }, parts = [], hero = { x: 0, y: G, vx: 0, ground: true }, air = createAir({ ground: G, width: W, chimneys: [] });
  const rnd = (a, b) => a + Math.random() * (b - a), dust = (x, n, dir = 0) => { for (let i = 0; i < n && parts.length < 120; i++) parts.push({ x: x + rnd(-6, 6), y: G, vx: dir * rnd(.2, 1) + rnd(-.5, .5), vy: -rnd(.2, 1), c: i % 3 ? W5 : B4, life: rnd(12, 24) }); };
  const put = (x, y, c, d = LAYER.NEAR) => easel.put(x, y, c, d);
  return {
    S,
    step(h) {
      S.t += 1 / 60; const was = hero.ground; Object.assign(hero, h); S.calm = h.calm; if (hero.ground && !was) dust(hero.x, 7); else if (hero.ground && Math.abs(hero.vx) > 1.6 && Math.random() < .15) dust(hero.x, 1, -Math.sign(hero.vx));
      air.step(S.t, S.cam, { calm: S.calm }); for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += .07; if (--q.life < 0) parts.splice(i, 1); }
    },
    render(cam, people, { lights = [], back, front } = {}) {
      S.cam = cam; const t = S.t, { sky } = S, wx = x => x - cam, here = (x, y, c, d) => put(wx(x), y, c, d), night = amount(sky, { noc: 1 }), crowd = { waves: SHOW.waves.map(q => ({ ...q, t: q.t + t - SHOW.t })), calm: S.calm }, k = (SHOW.shown + 1) / 2;
      drawSky(fb, depth, cam, t, sky); town.blit(fb, -Math.round(cam * .3), -34, false, LAYER.FAR, depth); houses.blit(fb, -cam, 0, false, LAYER.BACK, depth);
      drawCloth(here, t, SHOW.act, SHOW.curtain); frame.blit(fb, -cam, 0, false, LAYER.BACK, depth); bunting(put, cam, t, [196, 96], [358, 40], 20, 3); bunting(put, cam, t, [602, 40], [762, 96], 20, 5);
      layer.clear(); drawCrowdRear(layer, cam, t, SHOW.crowd, hero.x, crowd); layer.blit(fb, 0, 0, false, LAYER.REAR, depth);
      drawNameStone(here, 480, G - 36, { mark: SHOW.mark, write: SHOW.write, glow: k, t }, LAYER.CROWD);
      drawFlags(here, t, k, SHOW.crowd === 'jasot' ? 1 : 0);
      layer.clear(); drawCrowd(layer, cam, t, SHOW.crowd, hero.x, crowd); layer.blit(fb, 0, 0, false, LAYER.CROWD, depth);
      boards.blit(fb, -cam, 0, false, LAYER.NEAR, depth); planks.blit(fb, -cam, 0, false, LAYER.NEAR, depth); for (let x = 0; x < VW; x++) easel.put(x, 270, P2);
      LAMPS.forEach(l => drawLamp(put, wx(l.x), l.y, t, true)); back?.(); air.paint(put, cam, t, sky); people?.(); front?.(); for (const q of parts) put(wx(q.x), q.y, q.c);
      const flick = Math.sin(t * 9) > .6 ? 2 : 0; easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights: [...lights, ...LAMPS.map(l => ({ x: wx(l.x), y: l.y, r: 66 + flick })), { x: wx(480), y: G - 16, r: 190, plain: true }, { x: wx(300), y: G - 10, r: 110, plain: true }, { x: wx(660), y: G - 10, r: 110, plain: true }, { x: wx(hero.x), y: hero.y - 16, r: 40 + night * 10, plain: true }] });
      const over = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) easel.fin[y * VW + x] = c; }; for (let x = 270; x < 720; x += 70) drawFootlight(over, wx(x), 262, t); if (cam > 120) drawCrowdNear(over, cam, t, SHOW.crowd, crowd);
    },
    setSky(sky) { S.sky = sky; }, punch(x, y, face) { dust(x + face * 14, 3, face); return false; }, bounce() {},
  };
}
export const FINALE_SCENES = { namesti: createNamesti };
