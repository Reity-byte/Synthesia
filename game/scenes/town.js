// Dolní Brod ve hře: skládá vrstvy z art/scenes/town.js a oživuje je. Každých zhruba 100 px něco reaguje na hrdinu.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { LAYER, WATER, amount, mixColor } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { drawWindow, sign } from '../../art/houses.js';
import { TONES, drawCloth, garment, stepCloth } from '../../art/cloth.js';
import { WATER_PX, buildRibs, buildSkyline, mistBand } from '../../art/scenes/paint.js';
import { bunting, cloudShade, createAir } from '../../art/scenes/air.js';
import { drawSky } from '../../art/scenes/sky.js';
import { CATWALKS, CHATS, TOWN, TOWN_HOUSES, TOWN_PUDDLES, buildTown, buildTownBack, buildTownGround, buildTownNear, drawWell, drawWheel } from '../../art/scenes/town.js';
import { paintWalker } from '../../art/scenes/townsfolk.js';
import { VH, VW } from '../easel.js';

const { P1, P2, P3, P4, P5, D1, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F2, F3, F4, V1, V4, V5, A2, A3, A4 } = C;
const G = TOWN.ground, W = TOWN.w, DARK = new Set(['soumrak', 'noc']), LIT = new Set(['soumrak', 'noc', 'usvit']), BACK = .78;
const DUSK = { soumrak: 1, noc: 1 }, DAY = { dopoledne: 1, poledne: 1, odpoledne: 1 }, LAMP = { usvit: 22, soumrak: 54, noc: 66 };
/** Světla se nerozsvěcují ani nezhasínají naráz: každé má svou chvíli. Vrací 0..1. */
const turn = (k, n) => Math.max(0, Math.min(1, k * 3 - (n * 7 % 11) * .2));
const GOOSE = ['.......ww.', '......wewo', '.......ww.', '.......w..', '......ww..', '.wwwwwww..', 'wwwswwww..', '.wssssww..', '..wwwww...', '...o.o....'], HISS = ['..........', '..........', '..........', '.......www', '......wweo', '.wwwwwww..', 'wwwswwww..', '.wssssww..', '..wwwww...', '...o.o....'];
const GFLY = [['.w......ww', '.ww....weo', '..wwwwwww.', '..wwwwww..', '...oo.....'], ['.......ww.', '......weo.', '.wwwwwww..', '.wsssww...', '.ww.oo....', '.w........']];
const DOVE = { stand: ['..gg..', '..geo.', '.ggg..', 'dggg..', '.dd...', '.o.o..'], peck: ['......', '......', '.ggg..', 'dgggg.', '.ddge.', '.o.oo.'], up: ['d..d...', 'dd.dd..', '.dddggo', '..gggg.'], down: ['.......', '.gggggo', 'ddddgg.', 'dd..d..'] };
const DOG = { sleep: ['...............', '...............', '..kkkkkk...kk..', '.kkkkkkkkkkkekk', 'kkkkkkkkkkwwwkn'], up: ['..........kk.k.', '..........kkkk.', '..........kekk.', '.kkkkkkkkkkwwwn', 'kkkkkkkkkkww...', 'kk.ww....ww....', '.k.ww....ww....'] };

/** Kdo zrovna chodí ulicí: [druh, semínko]. */
const ABOUT = { usvit: [['ucen', 1], ['nosic', 4], ['kapuce', 5]], dopoledne: [['kosik', 9], ['nosic', 7], ['ucen', 2], ['hul', 12], ['kosik', 16], ['nosic', 11], ['kapuce', 5]], poledne: [['kosik', 9], ['nosic', 7], ['ucen', 2], ['hul', 12], ['kosik', 16], ['ucen', 13]], odpoledne: [['kosik', 9], ['nosic', 7], ['hul', 12], ['nosic', 11], ['kosik', 18], ['kapuce', 5]], soumrak: [['nosic', 7], ['ucen', 2], ['hul', 12], ['kapuce', 5]], noc: [['kapuce', 5], ['nosic', 14]] };

export function createTown(easel) {
  const { fb, depth, fin } = easel, put = (x, y, c, d) => easel.put(x, y, c, d), wx = x => x - S.cam;
  const main = buildTown(), back = buildTownBack(), floor = buildTownGround(), near = buildTownNear(), ribs = buildRibs(), front = buildFront();
  const city = mistBand(buildSkyline(1200, 17, { base: 168, amp: 34, size: .7, tower: .22 }), 160, 210, D1), roofs = mistBand(buildSkyline(1500, 29, { base: 184, amp: 34, wall: [P4, P5, P3], roof: [P2, P3, P4] }), 178, 226, P5);
  const chimneys = TOWN_HOUSES.filter(([, s]) => s.chimney != null && s.roof !== 'stit').map(([x, s]) => [x + s.chimney + 9, G - 80 - (s.floors?.length ?? 0) * 64 - s.roofH - 24, 1]);
  const air = createAir({ ground: G, width: W, chimneys: [...city.chimneys.map(([x, y]) => [x, y, .3]), ...roofs.chimneys.map(([x, y]) => [x, y, .5])] });
  const hearths = createAir({ ground: G, width: W, chimneys });
  const R = rng(71), rnd = (a, b) => a + R() * (b - a), layer = new Pix(VW, 270), RB = new Int8Array(VW * VH);
  const S = { t: 0, cam: 0, mood: 'dopoledne', sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, calm: false, rain: 0, pull: 0, wheel: 0, voices: {}, noise: () => {} };
  const h = { x: 90, y: G, vx: 0, face: 1, ground: true, lift: 0, base: G };
  const near2 = (x, d) => Math.abs(h.x - x) < d;

  const lamps = TOWN.lanterns.map(([x, y]) => ({ x: x + 10, y, a: 0, v: 0 }));
  const signs = TOWN.signs.map(q => { const p = new Pix(30, 26); sign(p, 0, 2, q.kind); return { ...q, p, a: 0, v: 0 }; });
  const awnings = TOWN.awnings.map(a => ({ ...a, d: 0, v: 0 })), bells = { a: 0, v: 0, still: 0 }, vane = { a: .3, v: .02 };
  const cloth = [garment('prosteradlo', 2166, TONES.vino), garment('kalhoty', 2196, TONES.platno)], rope = x => TOWN.laundry.y + Math.sin((x - TOWN.laundry.from) / 49 * Math.PI) * 3;
  const windows = main.windows.map((w, i) => ({ ...w, n: i, home: (i * 7 + 3) % 5 > 0, peek: 0, seen: 0 }));
  const geese = [214, 236, 262, 304].map((x, i) => ({ x, y: G, home: x, st: 'graze', t: i * 1.3, face: i & 1 ? 1 : -1, vx: 0, vy: 0 }));
  const doves = [...[[340, 76], [352, 76], [420, 76], [790, 76], [806, 76], [1150, 116], [1890, 76], [1902, 76], [1470, G - 21], [1484, G - 21]], ...[640, 652, 668].map(x => [x, G])].map(([x, y], i) => ({ x, y, hx: x, hy: y, fly: 0, vx: 0, vy: 0, t: i * 1.7, face: i & 1 ? 1 : -1 }));
  const dog = { x: 1822, wake: 0 }, kids = [0, 1].map(i => ({ home: 596 + i * 26, x: 596 + i * 26, y: G, face: 1, stride: 0, walk: false, air: false, on: 0, seed: i ? 9 : 2 })), track = [];
  const walkers = [], parts = [], ripples = [], rain = Array.from({ length: 80 }, () => ({ x: rnd(0, VW), y: rnd(0, VH), s: rnd(5, 8), z: rnd(G, 268) }));
  const add = (x, y, vx, vy, c, life, g = .16, raw = false) => parts.length < 240 && parts.push({ x, y, vx, vy, c, life, g, raw });
  const wet = (x, y = G + 14) => x > TOWN.river[0] && x < TOWN.river[1] ? y > G + 14 : TOWN_PUDDLES.some(([cx, cy, w, k]) => Math.abs(x - cx) < w / 2 - 4 && Math.abs(y - cy) < k);
  const ripple = (x, y) => ripples.length < 30 && ripples.push({ x, y, r: 1 });
  const seen = x => x > S.cam - 40 && x < S.cam + VW + 40;

  const chatting = CHATS.map(() => false);
  /** Lidé na ulici podle denní doby; střídají se jen mimo záběr. */
  function recast(all = false) {
    CHATS.forEach(([x, , , , when], i) => { if (all || !seen(x)) chatting[i] = when === (DARK.has(S.mood) ? 'vecer' : S.mood === 'usvit' ? '' : 'den'); });
    const want = ABOUT[S.mood];
    for (let i = walkers.length; i--;) if ((all || !seen(walkers[i].x)) && !want.some(([k, s]) => k === walkers[i].kind && s === walkers[i].seed)) walkers.splice(i, 1);
    want.forEach(([kind, seed], i) => {
      if (walkers.some(w => w.kind === kind && w.seed === seed)) return;
      const x = all ? 180 + (i + .5) * 2000 / want.length + rnd(-60, 60) : h.x > W / 2 ? 150 : 2190; if (!all && seen(x)) return;
      walkers.push({ kind, seed, x, y: G, face: R() > .5 ? 1 : -1, stride: rnd(0, 20), v: kind === 'hul' ? .26 : rnd(.42, .62), wait: 0, look: 0 });
    });
  }
  function stepWalkers() {
    const [from, to] = [TOWN.bridge[0] - 100, TOWN.bridge[1] + 100], out = (from + to) / 2;
    for (const w of walkers) {
      if (S.danger && w.x > from && w.x < to) { w.wait = w.look = 0; w.face = w.x < out ? -1 : 1; const v = w.kind === 'hul' ? 1.3 : 2.1; w.x += w.face * v; w.stride += v; continue; }   // od rvačky se utíká
      if (S.danger && (w.x <= from && w.x > from - 12 && w.face > 0 || w.x >= to && w.x < to + 12 && w.face < 0)) { w.face = Math.sign(out - w.x) || 1; w.go = w.face; w.wait = 40; continue; }          // a zpovzdálí se kouká
      if (w.wait > 0) { w.wait--; if (w.look) w.face = Math.sign(h.x - w.x) || w.face; if (!w.wait) { w.face = w.go; w.look = 0; } continue; }
      if (near2(w.x, 30) && h.y > G - 30 && Math.abs(h.vx) > 1.6 && !w.shy) { w.go = w.face; w.look = 1; w.wait = 55; w.shy = 240; if (w.kind === 'ucen') { for (let i = 0; i < 9; i++) add(w.x + rnd(-14, 14), G - 14, rnd(-.6, .6), -rnd(.3, 1.2), A3, 30); S.noise('amb.drip', { x: w.x }); } continue; } // uskočí a kouká za tebou
      if (w.shy) w.shy--;
      w.x += w.face * w.v; w.stride += w.v; if (w.x > 2190) w.face = -1; if (w.x < 150) w.face = 1;
      if (R() > .9985) { w.go = R() > .7 ? -w.face : w.face; w.wait = 60 + R() * 160 | 0; }
    }
  }
  /** Děti opakují, co hrdina právě udělal, o chvilku později. Za most nesmějí. */
  function stepKids() {
    const out = !DARK.has(S.mood) && S.mood !== 'usvit';
    track.unshift({ x: h.x, lift: h.lift, face: h.face }); if (track.length > 110) track.pop();
    kids.forEach((k, i) => {
      if (!out) { if (!seen(k.x)) k.hidden = true; } else if (!seen(k.x)) k.hidden = false;
      if (k.hidden) return;
      if (!k.on && near2(k.x, 70) && h.y > G - 60) { k.on = 900; if (!i) S.voices.kids = 120; } if (k.on) k.on--;
      const q = track[Math.min(track.length - 1, 30 + i * 24)], goal = k.on && q ? Math.max(500, Math.min(1318, q.x - q.face * (16 + i * 13))) : k.home, d = goal - k.x, v = Math.max(-2.3, Math.min(2.3, d * .12));
      k.walk = Math.abs(d) > 3; if (k.walk) { k.x += v; k.stride += Math.abs(v); k.face = Math.sign(d); } else k.face = Math.sign(h.x - k.x) || 1;
      const lift = k.on && q ? Math.min(46, q.lift) : 0; k.y = G - lift; k.air = lift > 3;
    });
  }
  function stepBeasts() {
    const run = Math.abs(h.vx) > 1.4;
    for (const g of geese) {
      g.t += 1 / 60;
      if (g.st === 'fly') { g.x += g.vx; g.y += g.vy; g.vy += .05; if (g.y >= G) { g.y = G; g.st = 'graze'; g.vx = 0; } if (R() > .8) add(g.x, g.y - 8, 0, .1, B5, 40, .004); continue; }
      const d = h.x - g.x, close = Math.abs(d) < 46 && h.y > G - 40;
      if (close && (run || h.y < G - 4 && Math.abs(d) < 24)) { g.st = 'fly'; g.vx = -Math.sign(d || 1) * rnd(1.1, 2); g.vy = -rnd(1.1, 1.9); g.face = Math.sign(g.vx); if (g.x + g.vx * 60 < 150 || g.x + g.vx * 60 > 480) { g.vx *= -1; g.face *= -1; } S.noise('amb.goose', { x: g.x }); }
      else if (close) { g.st = 'hiss'; g.face = Math.sign(d); }
      else { g.st = 'graze'; const far = g.home - g.x; if (g.t % 5 < 1.4) { g.x += Math.sign(Math.abs(far) > 30 ? far : g.face) * .22; g.face = Math.sign(Math.abs(far) > 30 ? far : g.face); } }
    }
    for (const b of doves) {
      b.t += 1 / 60;
      if (!b.fly && near2(b.x, run ? 54 : 22) && Math.abs(h.y - b.y) < 50) { b.fly = 1; b.vx = rnd(1, 2.4) * (h.vx >= 0 ? 1 : -1); b.vy = -rnd(1.4, 2.6); add(b.x, b.y - 5, 0, -.3, B4, 80, .01); }
      if (b.fly) { b.x += b.vx; b.y += b.vy; b.vy *= .99; if (++b.fly > 420 && !seen(b.hx)) { b.fly = 0; b.x = b.hx; b.y = b.hy; } }
    }
    dog.wake += ((near2(dog.x, 60) ? 1 : 0) - dog.wake) * .06; if (dog.wake > .5 && !dog.said) { dog.said = 1; S.noise('amb.dog', { x: dog.x }); } if (dog.wake < .1) dog.said = 0;
  }
  const swing = (q, k = .02, damp = .985) => { q.v = (q.v - q.a * k) * damp; q.a += q.v; };

  function step(hero) {
    S.t += 1 / 60; const t = S.t, was = h.ground, wasY = h.y;
    Object.assign(h, hero); S.calm = hero.calm; if (h.ground) h.base = h.y; h.lift = Math.max(0, h.base - h.y);
    if (h.ground && !was) for (let i = 0; i < 6; i++) add(h.x + rnd(-5, 5), h.y, rnd(-.7, .7), -rnd(.1, .6), wet(h.x) ? A3 : h.y < G ? W5 : W4, 16, .04);
    S.wheel += .011 + S.rain * .006; if (S.pull > 0) S.pull = Math.max(0, S.pull - 1 / 80);
    for (const a of awnings) { a.v += -a.d * .12; a.v *= .88; a.d += a.v; }
    for (const l of lamps) { l.v += (windAt(t, l.x) - .16) * .0011; if (near2(l.x, 12) && h.y < G - 22) l.v += h.vx * .012; swing(l); }
    for (const q of signs) { q.v += (windAt(t, q.x) - .16) * .0009; if (Math.abs(h.x - q.x - 14) < 12 && h.y < G - 34) q.v += h.vx * .01; swing(q, .03); }
    if (near2(TOWN.bells.x, 9) && Math.abs(h.vx) > .3) { bells.v += h.vx * .012; if (t > bells.still) { bells.still = t + 1.4; S.noise('world.chime', { x: TOWN.bells.x }); } } swing(bells, .04, .97);
    vane.v += (windAt(t, TOWN.vane.x) - .3) * .003; vane.v *= .985; vane.a += vane.v;
    for (const c of cloth) stepCloth(c, t, { x: h.x, y: h.y, top: h.y - 32, vx: h.vx }, rope(c.x + c.w / 2));
    for (const w of windows) { const n = near2(w.x, 50) && Math.abs(w.y + 24 - h.y) < 150 && h.free; w.seen = n ? w.seen + 1 : 0; const want = n && w.home && !w.attic && w.seen > 25 && w.seen < 200 ? 1 : 0; w.peek += (want - w.peek) * .12; if (w.seen === 200) { w.shut = 1; S.noise('amb.shutter', { x: w.x }); } if (!n) w.shut = 0; }
    stepWalkers(); if (Math.floor(t) !== Math.floor(t - 1 / 60)) recast(); stepKids(); stepBeasts();
    air.step(t, S.cam, { calm: S.calm });
    // jiskry výhně, voda z kola, déšť
    if (R() > .72) add(TOWN.hearth.x + rnd(-7, 7), 200, rnd(-.12, .12), -rnd(.3, .9), R() > .5 ? F3 : F4, 34, -.004, true);
    if (R() > .35) { const { x, y, r } = TOWN.wheel; add(x + rnd(-r * .5, r), y + rnd(-6, 20), rnd(.1, .5), rnd(0, .5), R() > .5 ? A3 : A4, 30); }
    if (S.forging) { const k = (t * 1.05) % 1; if (S.lastBeat < .62 && k >= .62) { for (let i = 0; i < 11; i++) add(1277, 203, rnd(-1.8, 1.8), -rnd(.4, 2.2), i % 3 ? F3 : F4, 20, .12, true); S.noise('amb.anvil.near', { x: 1277, gain: near2(1277, 260) ? 1 : 0 }); } S.lastBeat = k; }
    for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0 || q.g > .02 && q.y > G + 14) parts.splice(i, 1); }
    for (let i = ripples.length; i--;) if ((ripples[i].r += .28) > 11) ripples.splice(i, 1);
    if (R() > .9) ripple(rnd(TOWN.wheel.x, TOWN.wheel.x + 50), rnd(G + 18, 262));
    if (S.rain) { const slant = windAt(t, S.cam + 240); for (const d of rain) { d.y += d.s; d.x -= d.s * .22 - (slant - .16) * 1.6; if (d.y > d.z) { const X = d.x + S.cam; if (R() > .4) wet(X, d.z) ? R() > .6 && ripple(X, d.z) : add(X, d.z - 2, rnd(-.4, .4), -.6, A3, 6); d.y = rnd(-40, 0); d.x = rnd(0, VW + 60); } } }
  }

  const rows = (a, x, y, map, flip, d) => a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) put(x + (flip ? r.length - 1 - i : i), y + j, c, d); } });
  function beasts() {
    const gm = { w: B4, s: B3, e: P1, o: W5 }, dm = { g: B2, d: B1, e: P1, o: W4 };
    for (const g of geese) if (seen(g.x)) { const a = g.st === 'fly' ? GFLY[(g.t * 9 | 0) % 2] : g.st === 'hiss' || g.t % 4 > 2.6 ? HISS : GOOSE; rows(a, wx(g.x) - 5, g.y - a.length, gm, g.face < 0); }
    for (const b of doves) if (seen(b.x)) { if (b.fly) rows((b.fly >> 2) & 1 ? DOVE.up : DOVE.down, wx(b.x), b.y - 8, dm, b.vx < 0); else rows(b.t % 2.3 < .5 && (b.t * 8 | 0) % 2 ? DOVE.peck : DOVE.stand, wx(b.x), b.y - 6, dm, b.face < 0); }
    if (seen(dog.x)) { const up = dog.wake > .5, a = up ? DOG.up : DOG.sleep, left = up && h.x < dog.x; rows(a, wx(dog.x) - 7, G - a.length, { k: W3, w: B4, e: P1, n: P1 }, left); if (up) for (let i = 0; i < 6; i++) put(wx(dog.x) + (left ? 8 + i * .5 : -8 - i * .5) + Math.sin(S.t * 16) * i * .4, G - 4 - i, W3); }
  }

  function render(cam, people) {
    S.cam = cam; const t = S.t, { sky } = S, dusk = amount(sky, DUSK), glow = 1 - amount(sky, DAY), night = amount(sky, { noc: 1 });
    drawSky(fb, depth, cam, t, sky);
    ribs.blit(fb, 60 - Math.round(cam * .14), 0, false, LAYER.DEEP, depth); city.blit(fb, -Math.round(cam * .3), 0, false, LAYER.FAR, depth); roofs.blit(fb, -Math.round(cam * .5), 0, false, LAYER.MID, depth);
    air.smoke(put, cam, t, sky); back.blit(fb, 60 - Math.round(cam * BACK), 0, false, LAYER.BACK, depth); hearths.smoke(put, cam, t, sky);
    // řeka v dálce za mostem
    for (let x = Math.max(0, wx(TOWN.river[0] - 10)); x < Math.min(VW, wx(TOWN.river[1] + 14)); x++) for (let y = 206; y < G; y++) { const X = x + cam, w = Math.sin(X * .11 + y * 2.1 + t * 1.6) + Math.sin(X * .043 - y * .8 - t); easel.put(x, y, y === 206 ? A4 : w > 1.25 ? A4 : w > .3 ? A3 : A2, LAYER.MID); }
    main.blit(fb, -cam, 0, false, LAYER.NEAR, depth); floor.blit(fb, -cam, 0, false, LAYER.NEAR, depth);
    for (const w of windows) { const x = wx(w.x); if (x > -30 && x < VW + 30) drawWindow(fb, x, w.y, { ...w, lit: turn(glow, w.n) > 0 && w.home || turn(night, w.n) > 0 && w.who % 3 === 0 || w.peek > .3, look: h.x > w.x ? 1 : -1, blink: (t + w.who) % 2.7 < .1, night: turn(dusk, w.n) > 0, t }); }
    // výheň
    if (seen(TOWN.hearth.x)) for (let i = 0; i < 18; i++) { const n = Math.sin(t * 9 + i * 1.7) + Math.sin(t * 13 + i * .8), k = (3 + n * 2) * Math.sin((i + .5) / 18 * Math.PI) + 4; for (let j = 0; j < k; j++) put(wx(1208) + i, 206 - j, j < k * .35 ? F4 : j < k * .7 ? F3 : F2); }
    if (seen(TOWN.wheel.x)) drawWheel((x, y, c) => put(wx(x), y, c), S.wheel);
    if (seen(TOWN.well)) drawWell((x, y, c) => put(wx(x), y, c), TOWN.well, t, S.pull);
    for (const q of signs) { const x = wx(q.x); if (x > -40 && x < VW) for (let j = 0; j < 26; j++) for (let i = 0; i < 30; i++) { const c = q.p.d[j * 30 + i]; if (c) put(x + i + (j > 4 ? Math.sin(q.a) * (j - 4) : 0), q.y + j, c); } }
    near.blit(fb, -cam, 0, false, LAYER.NEAR, depth);
    for (const a of awnings) { const x = wx(a.x); if (x < -90 || x > VW) continue; for (const o of a.w > 60 ? [2, a.w - 4] : []) easel.box(x + o, a.y, 2, G - a.y, W2);
      for (let i = 0; i < a.w; i++) { const s = Math.sin(i / a.w * Math.PI), y = Math.round(a.y + 1 + s * (2 + a.d)), odd = (i >> 3) & 1; easel.box(x + i, y, 1, 7, odd ? a.c[0] : B4); put(x + i, y - 1, P1); put(x + i, y, odd ? D1 : B5); easel.box(x + i, y + 7, 1, 3 + ((i & 7) > 1 && (i & 7) < 6 ? 2 : 0), odd ? a.c[1] : B3); } }
    bunting(put, cam, t, [742, 128], [1036, 132], 16, 2); bunting(put, cam, t, [2024, 134], [2226, 96], 18, 4);
    { const L = TOWN.laundry; if (seen(L.from + 25)) { for (let x = L.from; x <= L.to; x++) put(wx(x), rope(x), B2); for (const c of cloth) drawCloth(c, t, rope, (x, y, c) => put(wx(x), y, c)); } }
    if (seen(TOWN.vane.x)) { const c = Math.cos(vane.a), x = wx(TOWN.vane.x), y = TOWN.vane.y; for (let i = -9; i <= 9; i++) { const X = x + i * c; for (let j = i > 5 ? -2 : i < -4 ? -4 : -1; j <= (i > 5 ? 0 : 0); j++) put(X, y + j, W5); if (i > 6) put(X, y - 3, W4); } easel.box(x - 1, y - 3, 3, 7, B1); } // korouhvička
    if (seen(TOWN.bells.x)) for (let i = -2; i <= 2; i++) { const o = Math.sin(bells.a + i * .3 * Math.abs(bells.v) * 8) * 8, x = wx(TOWN.bells.x) + i * 4, l = 8 + (i & 1) * 4; easel.seg(x, TOWN.bells.y, x + o, TOWN.bells.y + l, B2); easel.box(x + o - 1, TOWN.bells.y + l, 3, 3, W5); put(x + o, TOWN.bells.y + l + 3, W2); }
    lamps.forEach((l, n) => { const x = wx(l.x), lit = turn(glow, n) > 0, ex = x + Math.sin(l.a) * 11, ey = l.y + Math.cos(l.a) * 11; l.sx = ex; l.sy = ey + 5; if (x < -20 || x > VW + 20) return; easel.seg(x, l.y, ex, ey, B1); easel.box(ex - 4, ey, 8, 1, P1); easel.box(ex - 3, ey + 1, 6, 8, lit ? F3 : A3); easel.box(ex - 1, ey + 3, 3, 4, lit ? F4 : A4); put(ex - 3, ey + 4, P2); put(ex + 2, ey + 4, P2); easel.box(ex - 4, ey + 9, 8, 2, P2); });
    beasts();
    const extra = [...walkers, ...CHATS.filter((_, i) => chatting[i]).map(([x, kind, seed, face]) => ({ x, y: G, kind, seed, face, wait: 1, stride: 0, still: 1 })), ...kids.filter(k => !k.hidden).map(k => ({ ...k, kind: 'dite', wait: k.walk ? 0 : 1 }))];
    const lights = [];
    for (const w of extra) if (seen(w.x)) { easel.shadow(w.x, G + 1, 7, P2); const lamp = night > .5 && !w.still && w.kind !== 'dite'; paintWalker(easel, { ...w, facing: w.face, anim: w.wait ? 'idle' : 'walk', t, lantern: lamp }); if (lamp) lights.push({ x: wx(w.x) + w.face * 10, y: G - 13, r: 34 }); }
    air.paint(put, cam, t, sky);
    people?.();
    for (const q of parts) { put(wx(q.x), q.y, q.c, q.raw ? LAYER.RAW : LAYER.NEAR); if (!q.raw && q.vy > 1) put(wx(q.x), q.y - 1, q.c); }
    // světlo
    const fl = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0;
    lights.push({ x: wx(1217), y: 198, r: 40 + dusk * 34 + fl });
    const lamp = amount(sky, LAMP);
    if (glow > 0) { lamps.forEach((l, n) => { const k = turn(glow, n); if (k) lights.push({ x: l.sx, y: l.sy, r: 4 + k * (glow < 1 ? lamp / glow : lamp) }); }); for (const w of windows) { const k = turn(glow, w.n); if (k && w.home && !w.shut) lights.push({ x: wx(w.x), y: w.y + 14, r: k * (22 + night * 10) }); } lights.push({ x: wx(TOWN.boat.door), y: 200, r: glow * 46 + fl }); }
    if (night > .1) lights.push({ x: wx(h.x), y: h.y - 16, r: 44 * night, plain: true });
    easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights, shade: [[wx(1200), 158, 122, 12]].map(q => q.map(Math.round)), keep: WATER_PX, levels: lvl => { if (glow < 1 && !S.rain) cloudShade(lvl, VW, VH, cam, t, W, 1 - glow); } });
    water(cam, t, night);
    const drop = mixColor(A3, A2, night), ink = c => night > 0 ? mixColor(c, P1, night) : c;
    if (S.rain) for (const d of rain) for (let i = 0; i < d.s; i++) { const x = Math.round(d.x + i * .22), y = Math.round(d.y - i); if (x >= 0 && y >= 0 && x < VW && y < VH) fin[y * VW + x] = drop; }
    const fx = Math.round(cam * 1.3); for (let y = 236; y < VH; y++) for (let x = 0; x < VW; x++) { const c = front.get(x + fx, y); if (c) fin[y * VW + x] = ink(c); }
  }
  /** Řeka a louže: svět vzhůru nohama, rozčeřený kroky, deštěm a kolem. */
  function water(cam, t, night) {
    RB.fill(0, G * VW); const shine = mixColor(A4, A2, night);
    for (const r of ripples) for (let y = Math.max(G, r.y - 6 | 0); y < Math.min(VH, r.y + 7); y++) for (let x = Math.max(0, r.x - cam - 15 | 0); x < Math.min(VW, r.x - cam + 16); x++) { const d = Math.hypot(x + cam - r.x, (y - r.y) * 2.4) - r.r; if (Math.abs(d) < .7 && r.r < 9) RB[y * VW + x] = 9; else if (Math.abs(d) < 3 && RB[y * VW + x] !== 9) RB[y * VW + x] = d < 0 ? 2 : -2; }
    const [ra, rb] = TOWN.river;
    for (let y = G; y < VH; y++) for (let x = 0; x < VW; x++) {
      const i = y * VW + x; if (fin[i] !== WATER_PX) continue;
      const X = x + cam, river = X > ra && X < rb, k = RB[i], ring = k === 9, flow = river ? Math.sin(y * .9 + t * 2.6 + X * .02) * 1.8 : Math.sin(y * .8 + t * 2.2) * .7;
      const sx = Math.max(0, Math.min(VW - 1, x + Math.round(flow) + (ring ? 0 : k))), sy = Math.max(0, G - 1 - Math.round((y - G - (river ? 12 : 2)) * (river ? 3 : 1.7))), c = fin[sy * VW + sx];
      const glint = river && Math.sin(X * .09 + y * 1.7 - t * 1.2) + Math.sin(X * .031 + y * .9 + t * .7) > 1.72;
      fin[i] = ring && c !== WATER_PX || glint ? shine : WATER[c === WATER_PX ? A2 : c];
    }
  }
  recast(true);
  return {
    S, step, render,
    /** Úder rozhoupe, co visí po ruce. */
    punch(x, y, face) {
      const px = x + face * 16; let hit = false;
      for (const [q, qx, qy, power, sound] of [...lamps.map(l => [l, l.x, l.y + 14, .14, 'amb.shutter']), ...signs.map(s => [s, s.x + 12, s.y + 14, .16, 'amb.shutter']), [bells, TOWN.bells.x, 162, .3, 'world.chime'], [vane, TOWN.vane.x, 84, .5, 'combat.block']]) if (Math.abs(px - qx) < 17 && Math.abs(y - 18 - qy) < 24) { q.v += face * power; S.noise(sound, { x: qx }); hit = true; }
      const at = CATWALKS.some(([a, b, cy]) => px > a && px < b && Math.abs(cy - y) < 4); if (hit || at) for (let i = 0; i < 6; i++) add(px, y - 18, face * rnd(0, 1.4), -rnd(.2, 1.2), W5, 20);
      return hit;
    },
    bounce(id, strength) { const a = awnings.find(q => q.id === id); if (!a) return; a.v += 2 + strength * 2; for (let i = 0; i < 9; i++) add(rnd(a.x, a.x + a.w), a.y + 12, rnd(-.4, .4), rnd(0, .5), S.rain ? A3 : B4, 30); },
    draw() { S.pull = 1; },
    voices() { const k = kids.find(q => !q.hidden) ?? kids[0]; return [['dite', k.x, k.y - 28], ...Object.entries(S.voices.at ?? {}).map(([id, [x, y]]) => [id, x, y])]; },
    /** sky = { from, to, k }: mezi kterými náladami je světlo a jak daleko. */
    setSky(sky, now = false) { S.sky = sky; S.mood = sky.k >= 1 ? sky.to : sky.from; if (now) { recast(true); for (const k of kids) { k.x = k.home; k.on = 0; k.hidden = LIT.has(S.mood); } } },
  };
}
/** Popředí: jen tmavé siluety dole, nohy nikdy nezakryjí. */
function buildFront() {
  const p = new Pix(3000, 270), r = rng(15), P = P2, L = P3;
  for (let x = 40; x < 3000; x += 170 + r() * 190) {
    const k = r(), top = 252 + (r() * 5 | 0);
    if (k < .3) for (let i = 0; i < 26; i++) { const o = (r() - .5) * 34; p.line(x + o, 270, x + o + (r() - .5) * 9, top + r() * 10, i % 3 ? P : L); }                 // tráva
    else if (k < .55) { p.rect(x, top, 22, 20, P); p.rect(x, top, 22, 2, L); p.rect(x, top, 2, 20, L); p.rect(x + 25, top + 7, 18, 14, P); p.rect(x + 25, top + 7, 18, 1, L); } // bedny
    else if (k < .8) { for (let j = 0; j < 20; j++) { const b = Math.round(Math.sin((j + 6) / 23 * Math.PI) * 3); p.rect(x - b, top + j, 18 + b * 2, 1, P); p.px(x - b, top + j, L); } p.rect(x - 1, top + 4, 20, 2, P1); p.rect(x, top, 18, 1, L); }
    else for (let i = 0; i < 4; i++) { p.rect(x + i * 11, top + 2 + i % 2 * 3, 7, 20, P); p.poly([[x + i * 11, top + 3 + i % 2 * 3], [x + i * 11 + 3, top - 2], [x + i * 11 + 7, top + 3 + i % 2 * 3]], P); p.rect(x + i * 11, top + 4 + i % 2 * 3, 1, 18, L); }
  }
  return p;
}
