// Co se na kterém místě hýbe. Obrázek staví art/scenes, tady je jen život: křídla mlýna, ptáci, listí, kapky.
import { C } from '../../art/palette.js';
import { LAYER } from '../../art/light.js';
import { bayer } from '../../art/pix.js';
import { belfry } from '../../art/scenes/belfry.js';
import { depths } from '../../art/scenes/depths.js';
import { CAMP, EYES, FIRE, circle, forest, oldwood } from '../../art/scenes/forest.js';
import { MILL, plains } from '../../art/scenes/plains.js';
import { FALLS, HIDEOUT, LAMPS, POT, TORCHES, den, mine, rocks } from '../../art/scenes/rocks.js';
import { battlefield } from './battlefield.js';
import { VH, VW } from '../easel.js';
const { P1, P2, P3, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F1, F2, F3, F4, A2, A3, A4, D1, S2 } = C;


/** Hejno: sedí v trávě a zvedne se, když kolem někdo běží. */
function flock(kit, homes, tones) {
  const { S, h, ground, put, rnd, seen, R } = kit, birds = homes.map((x, i) => ({ x, y: 0, hx: x, fly: 0, vx: 0, vy: 0, t: i * 1.3, face: i & 1 ? 1 : -1 }));
  return {
    step() { for (const b of birds) { b.t += 1 / 60; if (!b.fly) { b.y = ground(b.x); if (Math.abs(h.x - b.x) < (Math.abs(h.vx) > 1.4 ? 74 : 26) && h.y > b.y - 50) { b.fly = 1; b.vx = rnd(1, 2.6) * (h.vx >= 0 ? 1 : -1); b.vy = -rnd(1.3, 2.4); if (R() > .5) S.noise('amb.bird', { x: b.x }); } } else { b.x += b.vx; b.y += b.vy; b.vy = b.vy * .99 - .002; if (++b.fly > 500 && !seen(b.hx)) { b.fly = 0; b.x = b.hx; } } } },
    draw() { for (const b of birds) if (seen(b.x)) { const [a, c] = tones, f = b.fly ? Math.sin(b.fly * .5) * 3 : 0; if (b.fly) { put(b.x, b.y, a); put(b.x + 1, b.y, a); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) put(b.x + s * i, b.y - f * i / 4, i < 3 ? a : c); } else { const peck = b.t % 2.6 < .6 && (b.t * 7 | 0) & 1; for (let i = 0; i < 4; i++) put(b.x + i * b.face, b.y - 3, a); for (let i = 0; i < 3; i++) put(b.x + i * b.face, b.y - 2, c); put(b.x + 4 * b.face, b.y - (peck ? 1 : 5), a); put(b.x + 5 * b.face, b.y - (peck ? 0 : 5), W5); put(b.x + 1 * b.face, b.y - 1, P1); } } },
  };
}
export const BIOMES = {
  bojiste: battlefield,
  louka(place, ground) {
    const art = plains(place, ground);
    art.life = kit => {
      const { S, put, seen, wind, easel, wx } = kit, birds = flock(kit, [250, 268, 760, 778, 1340, 1660, 1684, 1702, 2380, 2396, 2620], [B2, B1]), arm = { a: .5, v: 0 }, hay = new Map();
      return {
        step() { birds.step(); arm.v = (arm.v + (wind(MILL.x) - .22) * .0006 - Math.sin((arm.a - .5) * 2) * .0005) * .992; arm.a += arm.v; if (Math.abs(arm.v) > .0045 && !(arm.creak > S.t)) { arm.creak = S.t + 5; if (seen(MILL.x)) S.noise('amb.timber', { x: MILL.x }); } },
        /** Křídla se jen kývají: jedno chybí a zbylá tři nemají dost plátna. */
        back() {
          birds.draw(); if (!seen(MILL.x, 90)) return; const { x, hub, r } = MILL;
          for (let n = 0; n < 4; n++) { const a = arm.a + n * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), len = n === 2 ? r * .36 : r; for (let i = 5; i < len; i += .7) { put(x + c * i, hub + s * i, W4); put(x + c * i - s, hub + s * i + c, W1); if (i > 14 && n !== 2) for (let j = 2; j < 13; j++) { const edge = i > len - 1.5 || j === 12, bar = (i | 0) % 8 === 0, torn = n === 1 && i > r * .62 || n === 3 && j > 6 && i < r * .6 || Math.sin(i * .4 + n * 2) > .5 && j > 9; if (edge || bar) put(x + c * i - s * j, hub + s * i + c * j, W3); else if (!torn) put(x + c * i - s * j, hub + s * i + c * j, (i + j | 0) % 9 === 0 ? B2 : j > 9 ? B3 : B4); } } }
          easel.disc(wx(x), hub, 4, W2); easel.disc(wx(x) - 1, hub - 1, 2, W4);
        },
      };
    };
    return art;
  },
  les(place, ground) {
    const art = forest(place, ground);
    art.life = kit => {
      const { S, h, put, seen, rnd, wind, add, wx, R } = kit, leaves = Array.from({ length: 26 }, () => ({ x: rnd(0, 520), y: rnd(0, 220), p: rnd(0, 6) })), bugs = Array.from({ length: 16 }, () => [rnd(0, place.width), rnd(150, 205), rnd(0, 6)]), lids = EYES.map(() => 0);
      return {
        step() {
          for (const l of leaves) { l.p += .05; l.y += .35 + Math.sin(l.p) * .25; l.x += Math.sin(l.p) * .5 + wind(l.x + S.cam) * .8; const X = l.x + S.cam; if (l.y > ground(Math.max(0, Math.min(place.width, X)))) { l.y = rnd(-20, 30); l.x = rnd(0, 520); } }
          EYES.forEach(([x], n) => { const shut = Math.abs(h.x - x) < 54 || Math.sin(S.t * .7 + n * 2) > .985; lids[n] += (shut ? 1 : -1) * .12; lids[n] = Math.max(0, Math.min(1, lids[n])); });
          if (Math.abs(h.x - FIRE) < 500 && R() > .85) add(FIRE + rnd(-4, 4), ground(FIRE) - 8, rnd(-.2, .3), -rnd(.4, 1), R() > .5 ? F2 : F3, 34, -.004, true);
        },
        back() {
          EYES.forEach(([x, y], n) => { if (lids[n] > .7 || !seen(x)) return; const look = Math.sign(h.x - x) * (Math.abs(h.x - x) > 90 ? 1 : 0); for (const s of [-2, 2]) { put(x + 1 + s, y - 1, F3, LAYER.RAW); put(x + 1 + s, y, F2, LAYER.RAW); put(x + 1 + s + (look > 0 ? 1 : 0) - (look < 0 ? 1 : 0), y - 1, F4, LAYER.RAW); } });
          flame(kit, FIRE, ground(FIRE) - 4, 11);
        },
        front() { for (const l of leaves) { const X = l.x + S.cam; put(X, l.y, W5); put(X + Math.sign(Math.sin(l.p)), l.y + (Math.cos(l.p) > 0 ? 1 : 0), V5); } },
        lights(night, deep) { const all = [{ x: wx(FIRE), y: ground(FIRE) - 8, r: 34 + 40 * night + Math.sin(S.t * 9) * 2 }]; if (deep > .3) for (const [x, y, p] of bugs) if (Math.sin(S.t * 1.6 + p * 3) > .1) { const X = x + Math.sin(S.t * .5 + p) * 20, Y = y + Math.sin(S.t * .9 + p * 2) * 9; if (seen(X)) all.push({ x: wx(X), y: Y, r: 9 }); } return all; },
        /** Sluneční pruhy mezi stromy. */
        levels(lvl, day) { if (day < .3 || S.rain) return; for (const x0 of [120, 640, 900, 1240, 1560, 2040, 2540, 2800]) { const at = x0 - S.cam + Math.sin(S.t * .15 + x0) * 5; if (at < -150 || at > VW + 120) continue; for (let y = 34; y < 226; y++) { const a = at - (y - 34) * .42, w = 17 + y * .07; for (let i = 0; i < w; i++) { const x = a + i | 0; if (x < 0 || x >= VW) continue; const e = Math.min(i, w - i, (226 - y) * .2); if (bayer[(y & 3) * 4 + (x & 3)] < e * 2 * day) { const q = y * VW + x; if (lvl[q] < 2) lvl[q] = 2; } } } } },
      };
    };
    return art;
  },
  hvozd(place, ground) {
    const art = oldwood(place, ground);
    art.life = kit => {
      const { S, h, put, seen, rnd, wind, wx } = kit, motes = Array.from({ length: 34 }, () => ({ x: rnd(0, 540), y: rnd(40, 215), p: rnd(0, 6) })), bugs = Array.from({ length: 22 }, () => [rnd(0, place.width), rnd(140, 205), rnd(0, 6)]);
      return {
        step() { for (const m of motes) { m.p += .02; m.y += .16 + Math.sin(m.p) * .12; m.x += wind(m.x + S.cam) * .5 + Math.cos(m.p * .7) * .2; if (m.y > 218 || m.x > 540) { m.y = rnd(20, 90); m.x = rnd(-20, 480); } } },
        front() { for (const m of motes) if (Math.sin(m.p * 3) > -.2) put(m.x + S.cam, m.y, Math.sin(m.p * 3) > .6 ? B5 : V5); },
        lights(night) { return bugs.filter(([x, , p]) => Math.sin(S.t * 1.3 + p * 3) > .1 && seen(x)).map(([x, y, p]) => ({ x: wx(x + Math.sin(S.t * .5 + p) * 22), y: y + Math.sin(S.t * .9 + p * 2) * 9, r: 8 + night * 3 })); },
        levels(lvl, day) { if (day < .3 || S.rain) return; for (let x0 = 180; x0 < place.width; x0 += 430) { const at = x0 - S.cam + Math.sin(S.t * .12 + x0) * 5; if (at < -150 || at > VW + 120) continue; for (let y = 40; y < 226; y++) for (let i = 0, w = 11 + y * .05, a = at - (y - 40) * .4; i < w; i++) { const x = a + i | 0; if (x < 0 || x >= VW) continue; const e = Math.min(i, w - i, (226 - y) * .2); if (bayer[(y & 3) * 4 + (x & 3)] < e * 2 * day) { const q = y * VW + x; if (lvl[q] < 2) lvl[q] = 2; } } } },
      };
    };
    return art;
  },
  /** Patra dolů: každý důl dýchá jinak. */
  dul(place) {
    const art = depths(place), { look } = art;
    art.life = kit => {
      const { S, h, put, wx, seen, add, R, rnd, easel } = kit, tiny = look.hot ? [F2, F3] : look.ice ? [A4, B5] : look.roots ? [look.amber ? F3 : V5, B4] : [B1, B2];
      return {
        step() {
          if (R() > (look.hot ? .8 : .9)) add(S.cam + rnd(0, VW), h.y - rnd(look.hot ? 0 : 30, look.hot ? 40 : 130), rnd(-.15, .15), look.hot ? -rnd(.3, .9) : rnd(.05, .3), tiny[R() * 2 | 0], 100, look.hot ? -.002 : 0, look.hot);
          for (const [x, y] of art.lamps) if (R() > .996 && seen(x)) add(x, y + 6, 0, .2, look.hot ? F2 : A3, 70, .08, look.hot);
        },
        back() { for (const g of art.glow) if (g.w && seen(g.x)) for (let i = -g.w; i <= g.w; i++) { const d = 4 * Math.sqrt(1 - (i / g.w) ** 2); for (let j = 0; j < d; j++) { const k = Math.sin(i * .4 + S.t * 1.3) + Math.sin(i * .17 - S.t * .8 + j); put(g.x + i, g.y - 4 + j, j < 1 ? F1 : k > .7 ? F4 : k > -.5 ? F3 : F2, LAYER.RAW); } } },
        lights() { return [...art.lamps.map(([x, y], n) => ({ x: wx(x), y: y - easel.rise, r: 60 + Math.sin(S.t * (look.ice ? .9 : 4) + n * 2) * 3, plain: Boolean(look.ice || look.roots && !look.amber) })), ...art.glow.map((g, n) => ({ x: wx(g.x), y: g.y - easel.rise, r: (g.w ? 30 + g.w : 26) + Math.sin(S.t * 2 + n) * 3 }))].filter(l => l.y > -90 && l.y < VH + 90 && l.x > -90 && l.x < VW + 90); },
      };
    };
    return art;
  },
  /** Zvonice pod kruhem: svíčky, které nikdo nezapálil, a zvony, které se hýbou bez hlasu. */
  zvonice(place) {
    const art = belfry(place);
    art.life = kit => {
      const { S, h, put, wx, seen, add, R, rnd } = kit;
      return {
        step() { if (R() > .86) add(S.cam + rnd(0, VW), rnd(40, 180), rnd(-.1, .1), rnd(-.12, .1), B3, 130, 0); },
        back() { for (const [x, y] of art.lamps) if (seen(x)) { const f = Math.sin(S.t * 13 + x) * .8, lean = Math.max(-3, Math.min(3, (h.vx || 0) * (Math.abs(h.x - x) < 40 ? 1 : 0))); for (let j = 0; j < 5; j++) put(x + f * j * .25 + lean * j * .3, y + 2 - j, j < 2 ? F2 : j < 4 ? F3 : F4, LAYER.RAW); put(x + 1, y + 1, F3, LAYER.RAW); } },
        lights() { return art.lamps.filter(([x]) => seen(x, 80)).map(([x, y], n) => ({ x: wx(x), y, r: 42 + Math.sin(S.t * 7 + n * 2) * 2 })); },
      };
    };
    return art;
  },
  kruh(place, ground) {
    const art = circle(place, ground);
    art.life = kit => {
      const { S, h, put, rnd } = kit, birds = flock(kit, [300, 318, 760, 1220], [P3, P2]), motes = Array.from({ length: 30 }, () => ({ x: rnd(480, 1120), y: rnd(120, 200), p: rnd(0, 6) }));
      return {
        step() { birds.step(); for (const m of motes) { m.p += .012; m.x += Math.cos(m.p) * .28; m.y += Math.sin(m.p * 1.7) * .12; const d = Math.hypot(m.x - h.x, m.y - h.y + 16); if (d < 30) { m.x += (m.x - h.x) / d * 1.2; m.y += (m.y - h.y + 16) / d; } if (m.y < 100 || m.y > 205 || m.x < 440 || m.x > 1160) { m.x = rnd(480, 1120); m.y = rnd(120, 200); } } },
        back() { birds.draw(); },
        /** Pyl, který padá nahoru. Zelený není: to si nechává magie. */
        front() { for (const m of motes) if (Math.sin(m.p * 5) > -.4) put(m.x, m.y, Math.sin(m.p * 5) > .5 ? B5 : A3, LAYER.RAW); },
      };
    };
    return art;
  },
  skaly(place, ground) {
    const art = rocks(place, ground), fire = 1250;
    art.life = kit => {
      const { S, h, put, rnd, R, add, wx, seen, wind } = kit, birds = flock(kit, [356, 700, 716, 1478, 1826], [P2, P1]);
      return {
        step() { birds.step(); if (R() > .8 && seen(fire)) add(fire + rnd(-4, 4), ground(fire) - 8, rnd(-.2, .4), -rnd(.4, 1), R() > .5 ? F2 : F3, 30, -.004, true); for (const [a, b] of [[506, 712], [1574, 1792]]) if (h.x > a && h.x < b && Math.abs(h.vx) > 1.5 && R() > .93) add(h.x + rnd(-14, 14), h.y - rnd(20, 60), 0, .2, B3, 50, .12); },
        back() { birds.draw(); flame(kit, fire, ground(fire) - 2, 10); if (seen(HIDEOUT)) { const y = ground(HIDEOUT) - 66; for (let i = 0; i < 22; i++) { const w = wind(HIDEOUT + i), o = Math.sin(S.t * 6 - i * .4) * (i / 22) * (1 + w * 4) + (1 - w) * i * .35; for (let j = 0; j < 9 - i * .2; j++) put(HIDEOUT - 5 + i, y + j + o, j < 2 ? P3 : (i / 5 | 0) & 1 ? P2 : P1); } } },
        lights(night) { return [{ x: wx(fire), y: ground(fire) - 8, r: 32 + 42 * night + Math.sin(S.t * 8) * 2 }]; },
      };
    };
    return art;
  },
  stola(place) {
    const art = mine(place), bats = LAMPS.slice(1, 13).map(([x, y], i) => ({ x: x + 40, y: y - 26, hx: x + 40, hy: y - 26, fly: 0, p: i }));
    art.life = kit => {
      const { S, h, put, wx, seen, add, R, rnd, easel } = kit;
      return {
        step() {
          for (const [x, y] of FALLS) if (R() > .975 && seen(x)) add(x, y, 0, .2, A3, 60, .09); 
          for (const b of bats) { if (!b.fly) { if (Math.hypot(h.x - b.x, (h.y - b.y) * .6) < 78 && Math.abs(h.vx) > 1.6) { b.fly = 1; b.s = Math.sign(h.vx) || 1; } } else { b.fly++; b.x += b.s * 2.1 + Math.sin(b.fly * .11 + b.p) * 1.4; b.y += Math.sin(b.fly * .19 + b.p) * 1.5; if (b.fly > 420 && !seen(b.hx)) { b.fly = 0; b.x = b.hx; b.y = b.hy; } } }
          if (R() > .96) add(S.cam + rnd(0, VW), h.y - rnd(20, 90), rnd(-.1, .1), .1, B1, 90, 0);
        },
        back() { for (const b of bats) if (seen(b.x)) { if (b.fly) { const f = Math.sin(b.fly * .7) * 4; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) put(b.x + s * i, b.y - f * Math.sin(i / 2.4), i < 2 ? P2 : P3); put(b.x, b.y + 1, P1); } else { for (let j = 0; j < 7; j++) for (let i = -2 + (j > 4); i <= 2 - (j > 4); i++) put(b.x + i, b.y + j, i ? P1 : P3); } } },
        lights() { return [...LAMPS.map(([x, y], n) => ({ x: wx(x), y: y - easel.rise, r: 62 + Math.sin(S.t * 5 + n * 2) * 2 - (Math.sin(S.t * 1.3 + n * 5) > .97 ? 16 : 0) })), { x: wx(76), y: 200 - easel.rise, r: 84 }].filter(l => l.y > -90 && l.y < VH + 90); },
      };
    };
    return art;
  },
  doupe(place, ground) {
    const art = den(place, ground);
    art.life = kit => {
      const { S, put, wx, seen, add, R, rnd } = kit, py = ground(POT);
      return {
        step() { if (seen(POT) && R() > .85) add(POT + rnd(-9, 9), py - 29, rnd(-.1, .1), -rnd(.2, .6), R() > .5 ? B2 : B3, 46, -.002); for (const [x, y] of TORCHES) if (R() > .96 && seen(x)) add(x, y - 5, rnd(-.2, .2), -rnd(.4, .9), F2, 28, -.004, true); },
        back() { for (const [x, y] of TORCHES) flame(kit, x, y, 7); flame(kit, POT, py - 1, 8); if (seen(POT)) for (let i = 0; i < 3; i++) { const q = (S.t * .9 + i * .33) % 1; put(POT - 8 + i * 8, py - 27 - (q < .8 ? 1 : 2), q < .8 ? W5 : B4); } },
        lights() { return [...TORCHES.map(([x, y], n) => ({ x: wx(x), y: y - 4, r: 58 + Math.sin(S.t * 8 + n * 2) * 3 })), { x: wx(POT), y: py - 8, r: 62 + Math.sin(S.t * 7) * 3 }, { x: wx(1600), y: 10, r: 50, plain: true }]; },
      };
    };
    return art;
  },
};
/** Oheň: jazyky, které se nahoře trhají. */
function flame({ S, put, seen }, x, y, size) {
  if (!seen(x)) return; const t = S.t * 9;
  for (let i = -size * .6; i <= size * .6; i++) { const u = 1 - Math.abs(i) / (size * .62), top = size * u * (1.05 + .45 * Math.sin(t + i * .9) + .25 * Math.sin(t * 1.7 + i * 2.1)); for (let j = 0; j < top; j++) { const k = j / size; put(x + i + Math.sin(t * .6 + j * .4) * k * 2, y - j, k > .95 ? F1 : u < .3 || k > .65 ? F2 : k < .35 && u > .6 ? F4 : F3, LAYER.RAW); } }
}
