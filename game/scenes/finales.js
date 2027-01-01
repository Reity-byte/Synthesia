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
import { ASH, DUST, LAMPS as SIN_LAMPS, WINDOWS, buildBeam, buildFloor, buildWall, drawBooks, drawGlass, drawRope, drawShelf } from '../../art/scenes/sinburzy.js';
import { HALL } from '../endings/krach-show.js';
import { trayOf } from '../endings/krach.js';
import { FINALES } from '../endings/places.js';
import { SHOW } from '../endings/slava-show.js';
import * as vez from '../../art/scenes/rano.js';
import { HANG, SHOW as RANO } from '../endings/pravda-show.js';
import * as vyhen from '../../art/scenes/vyhen.js';
import { SHOW as DILO } from '../endings/dilo-show.js';
import { VH, VW } from '../easel.js';
const { P1, P2, W3, W4, W5, B4, D1, F3 } = C;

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

/** Zvonové patro: nahoře je pořád ráno, ať je dole kolik chce hodin. */
function createRano(easel) {
  const { fb, depth } = easel, walls = vez.buildWalls(), frame = vez.buildFrame(), floor = vez.buildFloor(), ground = vez.G, far = mistBand(buildSkyline(900, 31, { base: 176, amp: 26, size: .7, tower: .2 }), 168, 226, D1), sky = { from: 'usvit', to: 'usvit', k: 1 };
  const S = { t: 0, cam: 0, sky, calm: false, rain: 0, noise() {} }, parts = [], hero = { x: 0, y: ground, vx: 0, ground: true }, rnd = (a, b) => a + Math.random() * (b - a);
  const dust = (x, n, dir = 0) => { for (let i = 0; i < n && parts.length < 120; i++) parts.push({ x: x + rnd(-6, 6), y: ground, vx: dir * rnd(.2, 1) + rnd(-.5, .5), vy: -rnd(.2, 1), c: i % 3 ? W5 : B4, life: rnd(12, 24) }); };
  const motes = Array.from({ length: 26 }, () => ({ x: rnd(120, 840), y: rnd(60, 215), p: rnd(0, 6) }));
  return {
    S,
    step(h) {
      S.t += 1 / 60; const was = hero.ground; Object.assign(hero, h); S.calm = h.calm; if (hero.ground && !was) dust(hero.x, 7); else if (hero.ground && Math.abs(hero.vx) > 1.6 && Math.random() < .15) dust(hero.x, 1, -Math.sign(hero.vx));
      if (RANO.len > HANG.low - 6 && Math.abs(RANO.a) < .12) dust(HANG.x + Math.sin(RANO.a) * RANO.len, 4);
      for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += .07; if (--q.life < 0) parts.splice(i, 1); }
    },
    render(cam, people, { lights = [], back, front } = {}) {
      S.cam = cam; const { t } = S, wx = x => x - cam, here = (x, y, c, d) => easel.put(wx(x), y, c, d), calm = S.calm;
      drawSky(fb, depth, cam, t, sky); far.blit(fb, -Math.round(cam * .3) + 20, 0, false, LAYER.FAR, depth); vez.drawPayers((x, y, c, d) => easel.put(x, y, c, d), cam, RANO.paid, t, RANO.mark === 'vratit' ? RANO.write : 0);
      walls.blit(fb, -cam, 0, false, LAYER.BACK, depth); vez.drawWriting((x, y, c) => here(x, y, c, LAYER.BACK), RANO.mark, RANO.write); frame.blit(fb, -cam, 0, false, LAYER.NEAR, depth);
      for (const x of [270, 690]) vez.drawCord((X, y, c, d) => here(X, y, c, d ?? LAYER.NEAR), x, 206, t, false, 18);
      floor.blit(fb, -cam, 0, false, LAYER.NEAR, depth); for (let x = 0; x < VW; x++) easel.put(x, 270, P2); vez.LAMPS.forEach(l => drawLamp((x, y, c, d) => easel.put(x, y, c, d ?? LAYER.NEAR), wx(l.x), l.y, t, true));
      const low = RANO.len > HANG.rest + 20, bell = () => vez.drawGreatBell((x, y, c, d) => here(x, y, c, d), HANG.x, HANG.y, RANO.len, RANO.a, { whole: RANO.whole, t }, low ? LAYER.ACTOR : LAYER.NEAR), bx = HANG.x + Math.sin(RANO.a) * RANO.len;
      if (low) { const w = Math.max(6, 30 - (HANG.y + Math.cos(RANO.a) * RANO.len - ground) * -.16); for (let i = -w; i <= w; i++) for (let j = 0; j < 4; j++) if ((i / w) ** 2 + ((j - 1.5) / 2.2) ** 2 < 1) here(bx + i, ground + 1 + j, P2, LAYER.NEAR); }
      back?.(); bell(); people?.(); front?.(); for (const q of parts) here(q.x, q.y, q.c, LAYER.NEAR);
      if (!calm) for (const m of motes) here(m.x + Math.sin(t * .4 + m.p) * 12, m.y + Math.sin(t * .3 + m.p * 2) * 8, D1, LAYER.NEAR);
      if (RANO.pulse > 0) vez.drawReturn((x, y, c, d) => here(x, y, c, d), bx, HANG.y + Math.cos(RANO.a) * RANO.len - 26, RANO.pulse);
      easel.light({ from: 'usvit', mood: 'usvit', fade: 1, lights: [...lights, ...vez.LAMPS.map(l => ({ x: wx(l.x), y: l.y, r: 54 + (Math.sin(t * 9) > .6 ? 2 : 0) })), { x: wx(480), y: 130, r: 230, plain: true }, { x: wx(250), y: 180, r: 120, plain: true }, { x: wx(710), y: 180, r: 120, plain: true }, { x: wx(hero.x), y: hero.y - 16, r: 44, plain: true }] });
    },
    setSky() {}, punch(x, y, face) { dust(x + face * 14, 3, face); return false; }, bounce() {},
  };
}

/** Síň burzy za krachu: celá se vejde na obrazovku, kamera stojí. */
function createSin(easel) {
  const { fb, depth } = easel, wall = buildWall(), floor = buildFloor(), beam = buildBeam(), layer = new Pix(VW, 270), shelves = FINALES.sin.ledges.filter(l => l.pult);
  const S = { t: 0, cam: 0, sky: { from: 'soumrak', to: 'soumrak', k: 1 }, calm: false, rain: 0, noise() {} }, hero = { x: 0, y: G };
  return {
    S, step(h) { S.t += 1 / 60; Object.assign(hero, h); S.calm = h.calm; },
    render(cam, people, { lights = [], back, front } = {}) {
      S.cam = cam; const { t, sky, calm } = S, { crash } = HALL, crowd = { waves: HALL.waves.map(q => ({ ...q, t: q.t + t - HALL.t })), calm }, half = 240, on = hero.ground && crash?.jak ? { x: hero.x, y: hero.y } : null;
      depth.fill(LAYER.BACK); fb.d.set(wall.d); beam.blit(fb, 0, 0, false, LAYER.BACK, depth);
      layer.clear(); drawCrowdRear(layer, half, t, HALL.crowd, hero.x + half, crowd); layer.blit(fb, 0, 0, false, LAYER.FAR, depth); layer.clear(); drawCrowd(layer, half, t, HALL.crowd, hero.x + half, crowd); layer.blit(fb, 0, 0, false, LAYER.MID, depth);
      floor.blit(fb, 0, 0, false, LAYER.NEAR, depth); for (const l of shelves) drawShelf(easel, l); for (const [x, y] of SIN_LAMPS) drawLamp((a, b, c) => easel.put(a, b, c), x, y, t, true);
      for (const r of crash?.ropes ?? []) { const trays = { podnik: trayOf(r, 'podnik'), zavazi: trayOf(r, 'zavazi') }, side = on && Object.keys(trays).find(k => Math.abs(trays[k][2] - on.y) < 4 && on.x > trays[k][0] - 5 && on.x < trays[k][1] + 5); drawRope(easel, r, { podnik: trays.podnik.map(Math.round), zavazi: trays.zavazi.map(Math.round) }, { t, calm, on: side ? { side } : null, hold: crash.jak === 'drzet' }); }
      if (crash?.jak) drawGlass(easel, crash.left, t); back?.(); people?.(); front?.(); for (const s of crash?.stones ?? []) drawBooks(easel, s, t);
      for (const q of HALL.dust) easel.put(q.x, Math.min(G + 4, q.y), DUST[q.c], LAYER.NEAR); for (const q of HALL.ash) easel.put(q.x, q.y, ASH[q.life > 60 ? 0 : q.life > 30 ? 1 : 2], LAYER.RAW);
      const flick = Math.sin(t * 9) > .6 ? 2 : 0, hot = (crash?.ropes ?? []).filter(r => r.panic > 0 || r.prop > 0);
      easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights: [...lights, ...SIN_LAMPS.map(([x, y]) => ({ x, y, r: 64 + flick })), ...WINDOWS.map(x => ({ x, y: 130, r: 84, plain: true })), ...hot.map(r => ({ x: r.x - 15, y: G - r.h - 27, r: 36 })), { x: 240, y: G - 10, r: 150, plain: true }, { x: hero.x, y: hero.y - 16, r: 52, plain: true }] });
    },
    setSky(sky) { S.sky = sky; }, punch() { return false; }, bounce() {},
  };
}

/** Stará výheň je pod střechou: světlo dělá oheň a hřeb, denní doba sem nesahá. */
function createVyhen(easel) {
  const { fb, depth } = easel, cave = vyhen.buildCave(), room = vyhen.buildRoom(), S = { t: 0, cam: 0, sky: null, calm: false, rain: 0, noise() {} }, hero = { x: 0, y: vyhen.G }, parts = [];
  const rnd = (a, b) => a + Math.random() * (b - a), dust = (x, n) => { for (let i = 0; i < n && parts.length < 60; i++) parts.push({ x: x + rnd(-6, 6), y: vyhen.G, vx: rnd(-.5, .5), vy: -rnd(.2, 1), c: i % 3 ? W4 : W5, life: rnd(12, 24) }); };
  return {
    S,
    step(h) { S.t += 1 / 60; if (h.ground && !hero.ground) dust(h.x, 7); Object.assign(hero, h); S.calm = h.calm; if (Math.random() < .04 + DILO.ohen * .12) parts.push({ x: vyhen.HEARTH + rnd(-18, 18), y: 178, vx: rnd(-.2, .3), vy: -rnd(.5, 1.2), c: F3, life: rnd(20, 50), up: true }); for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; if (!q.up) q.vy += .07; if (--q.life < 0) parts.splice(i, 1); } },
    render(cam, people, { lights = [], back, front } = {}) {
      S.cam = cam; const { t } = S, wx = x => x - cam, here = (x, y, c, d) => easel.put(wx(x), y, c, d), far = Math.round(cam * .9);
      easel.clear(P1); cave.blit(fb, -far, 0, false, LAYER.BACK, depth); room.blit(fb, -cam, 0, false, LAYER.NEAR, depth); vyhen.drawFire(here, t, DILO.ohen);
      if (DILO.kde === 'zed' && DILO.write) vyhen.nailInRib(here, DILO.write, t); back?.(); if (DILO.kde === 'hrebiky') vyhen.drawNails(here, DILO.write, t); people?.(); front?.(); for (const q of parts) here(q.x, q.y, q.c, q.up ? LAYER.RAW : LAYER.NEAR);
      const flick = Math.sin(t * 9) * 2 + Math.sin(t * 23); easel.light({ from: 'soumrak', mood: 'soumrak', fade: 1, lights: [...lights, { x: wx(vyhen.HEARTH), y: 168, r: 84 + DILO.ohen * 60 + flick }, ...[120, 300, 480, 660, 840].map(x => ({ x: wx(x), y: 176, r: 260, plain: true })), { x: wx(hero.x), y: hero.y - 16, r: 54, plain: true }] });
    },
    setSky(sky) { S.sky = sky; }, punch(x, y, face) { dust(x + face * 14, 3); return false; }, bounce() {},
  };
}
export const FINALE_SCENES = {
  namesti: createNamesti,
  rano: createRano,
  sin: createSin,
  vyhen: createVyhen,
};
