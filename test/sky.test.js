import test from 'node:test';
import assert from 'node:assert/strict';
import { skyAt, moodAt, drawSky } from '../art/scenes/sky.js';
import { shadeWorld, mixColor, LAYER } from '../art/light.js';
import { C, HEX } from '../art/palette.js';

const W = 64, H = 200;
function frame(m) {
  const fb = { w: W, h: H, d: new Uint8Array(W * H), px(x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) this.d[y * W + x] = c; }, rect() {}, seg() {} };
  drawSky(fb, new Uint8Array(W * H), 0, 0, skyAt(m)); return fb.d;
}
/** Domy, zem i dálka: každá barva palety ve čtyřech vrstvách. */
function world(m) {
  const w = 160, src = Uint8Array.from({ length: w * 32 }, (_, i) => 1 + (i % w / 4 | 0) % (HEX.length - 1)), depth = Uint8Array.from(src, (_, i) => [LAYER.NEAR, LAYER.FAR, LAYER.DEEP, LAYER.ACTOR][i / w / 8 | 0]);
  const out = new Uint8Array(src.length), s = skyAt(m); shadeWorld(out, src, depth, new Uint8Array(src.length).fill(1), w, { from: s.from, mood: s.to, fade: s.k }); return out;
}
const changed = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0) / a.length;

test('denní doba začíná už s hotovým světlem', () => {
  for (const m of [0, 300, 480, 690, 870, 1080, 1260]) assert.deepEqual(skyAt(m), { from: moodAt(m), to: moodAt(m), k: 1 });
  assert.deepEqual(skyAt(1050), { from: 'odpoledne', to: 'soumrak', k: .5 });
  assert.equal(skyAt(1259.9).to, 'noc');
});
test('světlo se za celý den nikdy nepřepne naráz', () => {
  let sky = frame(0), ground = world(0);
  for (let m = 1; m < 1440; m++) {
    const s = frame(m), g = world(m), a = changed(sky, s), b = changed(ground, g);
    assert.ok(a < .3, `obloha v minutě ${m}: změnilo se ${Math.round(a * 100)} %`); assert.ok(b < .2, `svět v minutě ${m}: změnilo se ${Math.round(b * 100)} %`);
    sky = s; ground = g;
  }
});
test('barva cestou neuhne do vyhrazených odstínů', () => {
  const taken = ['R1', 'R2', 'R3', 'X1', 'X2', 'F1', 'F2', 'F3', 'F4'].map(k => C[k]);
  for (let a = 1; a < HEX.length; a++) for (let b = 1; b < HEX.length; b++) for (let k = 0; k <= 1; k += .1) { const c = mixColor(a, b, k, 5); assert.ok(c === a || c === b || !taken.includes(c)); }
});
