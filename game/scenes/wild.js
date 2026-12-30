import { C } from '../../art/palette.js';
import { LAYER } from '../../art/light.js';
import { drawSky } from '../../art/scenes/sky.js';
import { PLACES } from '../wilds/places.js';
import { VH, VW } from '../easel.js';
export function createWild(easel, id) {
  const place = PLACES[id], S = { t: 0, sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, rain: 0, noise() {} };
  let level = null;
  return { S, punch() {}, bounce() {}, setSky(sky) { S.sky = sky; }, step() { S.t += 1 / 60; },
    render(cam, people, { lights = [], back, front }) {
      drawSky(easel.fb, easel.depth, cam, S.t, S.sky);
      const { ground, rock = [], ledges } = { ground: easel.floorAt, ...place };
      if (place.terrain) for (let x = 0; x < VW; x++) for (let y = Math.round(ground(x + cam)); y < VH; y++) easel.put(x, y, C.V3, LAYER.NEAR);
      for (const [a, b, c, d] of rock) easel.box(a * 16 - cam, c * 16, (b - a + 1) * 16, (d - c + 1) * 16, C.B1);
      for (const l of ledges) easel.box(l.x0 - cam, l.y, l.x1 - l.x0, 4, C.W4);
      back?.(); people?.(); front?.();
      easel.light({ from: S.sky.from, mood: S.sky.to, fade: S.sky.k, lights });
    } };
}
