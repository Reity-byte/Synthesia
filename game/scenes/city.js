// Čtvrti velkého města ve hře. Obrázek a seznam věcí dodá art/scenes/city/<čtvrť>.js, tady se to všechno hýbe a reaguje na hrdinu.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { LAYER, WATER, amount, mixColor } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { drawWindow, sign } from '../../art/houses.js';
import { drawCloth, garment, stepCloth } from '../../art/cloth.js';
import { WATER_PX, recede } from '../../art/scenes/paint.js';
import { bunting, cloudShade, createAir, pennant } from '../../art/scenes/air.js';
import { drawSky } from '../../art/scenes/sky.js';
import { paintWalker } from '../../art/scenes/townsfolk.js';
import '../../art/scenes/city/folk.js';
import { crowdAt } from '../../art/scenes/city/davy.js';
import { DISTRICTS } from '../../art/scenes/city/index.js';
import { SITES } from '../wilds/places.js';
import { VH, VW } from '../easel.js';

const { P1, P2, P3, W2, W3, W4, W5, B1, B2, B3, B4, B5, F2, F3, F4, A1, A2, A3, A4, D1, V3 } = C, G = 224;
const DARK = { soumrak: 1, noc: 1 }, DAY = { dopoledne: 1, poledne: 1, odpoledne: 1 }, LAMP = { usvit: 22, soumrak: 56, noc: 70 }, PHASE = { usvit: 'usvit', dopoledne: 'den', poledne: 'den', odpoledne: 'den', soumrak: 'vecer', noc: 'noc' };
const turn = (k, n) => Math.max(0, Math.min(1, k * 3 - (n * 7 % 11) * .2));           // každé světlo má svou chvíli
const DOVE = { stand: ['..gg..', '..geo.', '.ggg..', 'dggg..', '.dd...', '.o.o..'], peck: ['......', '......', '.ggg..', 'dgggg.', '.ddge.', '.o.oo.'], up: ['d..d...', 'dd.dd..', '.dddggo', '..gggg.'], down: ['.......', '.gggggo', 'ddddgg.', 'dd..d..'] };
const CAT = { sit: ['.........', '..k.k....', '..kkk....', '..eke....', '..kkk....', '.kkkk..k.', '.kkkkk..k', '.kwkkk..k', '.kkkkkkk.'], arch: ['k........', '.k..kk...', '.kkkkkkk.', '.kkkkkekk', '.kkkkkkkk', '.k.kk.k..', '.k.k..k..'] };
const DOG = ['..........kk.k.', '..........kkkk.', '..........kekk.', '.kkkkkkkkkkwwwn', 'kkkkkkkkkkww...', 'kk.ww....ww....', '.k.ww....ww....'], NAP = ['..kkkkkk...kk..', '.kkkkkkkkkkkekk', 'kkkkkkkkkkwwwkn'];

export function createCity(easel, id) {
  const place = SITES[id], art = DISTRICTS[id](place), W = place.width, under = Boolean(place.under);
  const { fb, depth, fin } = easel, R = rng(id.length * 173 + W), rnd = (a, b) => a + R() * (b - a), RB = new Int8Array(VW * VH);
  const S = { t: 0, cam: 0, mood: 'dopoledne', sky: { from: 'dopoledne', to: 'dopoledne', k: 1 }, calm: false, rain: 0, noise() {} };
  const h = { x: 0, y: G, vx: 0, face: 1, ground: true, free: true };
  const wx = x => x - S.cam, put = (x, y, c, d) => easel.put(x - S.cam, y, c, d), raw = (x, y, c, d) => easel.put(x, y, c, d);
  const seen = (x, m = 50) => x > S.cam - m && x < S.cam + VW + m, near = (x, d) => Math.abs(h.x - x) < d;
  const parts = [], ripples = [], rain = Array.from({ length: 90 }, () => ({ x: rnd(0, VW), y: rnd(0, VH), s: rnd(5, 8), z: rnd(G, 268) }));
  const add = (x, y, vx, vy, c, life, g = .1, glow = false) => parts.length < 240 && parts.push({ x, y, vx, vy, c, life, g, glow });
  const ripple = (x, y) => ripples.length < 30 && ripples.push({ x, y, r: 1 });
  const kit = { S, h, W, place, easel, put, raw, wx, seen, near, add, ripple, rnd, R, wind: x => windAt(S.t, x), turn };
  const stalls = art.near && recede(art.near, G);
  const life = art.life?.(kit) ?? {}, wet = (x, y) => art.ground.get(Math.round(x), Math.round(y)) === WATER_PX;

  const air = under ? null : createAir({ ground: G, width: W, chimneys: art.chimneys ?? [] }), stacks = under ? null : createAir({ ground: G, width: W, chimneys: (art.stacks ?? []).map(([x, y]) => [x, y, 1]) });
  const lamps = (art.lamps ?? []).map(([x, y]) => ({ x: x + 10, y, a: 0, v: 0 })), windows = art.main.windows.map((w, i) => ({ ...w, n: i, home: (i * 7 + 3) % 5 > 0, peek: 0, seen: 0 }));
  const signs = (art.signs ?? []).map(q => { const p = new Pix(30, 26); if (q.icon) sign(p, 0, 2, q.icon); q.draw?.(p); return { ...q, p, a: 0, v: 0 }; });
  const banners = (art.banners ?? []).map(b => ({ c: [A3, A2, A1], ...b, a: 0, v: 0 }));
  const awnings = place.ledges.filter(l => l.bounce).map((l, i) => ({ id: l.id, x: l.x0, w: l.x1 - l.x0, y: l.y, d: 0, v: 0, c: art.awnings?.[l.id] ?? [[V3, C.V1], [C.P4, P3], [A2, A1]][i % 3] }));
  const ropes = (art.laundry ?? []).map(L => ({ ...L, at: x => L.y + Math.sin((x - L.from) / (L.to - L.from) * Math.PI) * 4, cloth: L.items.map(([kind, x, tone]) => garment(kind, x, tone)) }));
  const doves = (art.doves ?? []).map(([x, y], i) => ({ x, y, hx: x, hy: y, fly: 0, vx: 0, vy: 0, t: i * 1.7, face: i & 1 ? 1 : -1 })), cats = (art.cats ?? []).map(([x, y]) => ({ x, y, up: 0 })), dogs = (art.dogs ?? []).map(([x, y]) => ({ x, y, up: 0 }));
  const walkers = [], chats = (art.chats ?? []).map(([x, kind, seed, face, when]) => ({ x, kind, seed, face, when, on: false }));

  function recast(all = false) {
    const phase = under ? S.phase === 'usvit' ? 'usvit' : S.phase : S.phase, want = [...art.walkers?.[phase] ?? [], ...crowdAt(id, phase, walkers)];
    for (const c of chats) if (all || !seen(c.x)) c.on = c.when === phase || c.when === 'vecer' && phase === 'noc' && under;
    for (let i = walkers.length; i--;) if ((all || !seen(walkers[i].x)) && !want.some(([k, s]) => k === walkers[i].kind && s === walkers[i].seed)) walkers.splice(i, 1);
    want.forEach(([kind, seed], i) => {
      if (walkers.some(w => w.kind === kind && w.seed === seed)) return;
      const x = all ? 60 + (i + .5) * (W - 120) / want.length + rnd(-50, 50) : h.x > W / 2 ? 30 : W - 30; if (!all && seen(x)) return;
      walkers.push({ kind, seed, x, y: G, face: R() > .5 ? 1 : -1, stride: rnd(0, 20), v: kind === 'strazny' ? .5 : kind === 'hul' || kind === 'pani' ? .3 : rnd(.4, .66), wait: 0, look: 0, shy: 0 });
    });
  }
  function stepWalkers() {
    for (const w of walkers) {
      if (w.wait > 0) { w.wait--; if (w.look) w.face = Math.sign(h.x - w.x) || w.face; if (!w.wait) { w.face = w.go; w.look = 0; } continue; }
      if (w.shy) w.shy--;
      const rush = Math.abs(h.vx) > 1.6;
      if (!w.shy && near(w.x, rush ? 32 : place.polite ? 40 : 0) && h.y > G - 30) {                     // za běžícím se otočí každý, ve vznešených čtvrtích i za chodcem
        w.go = w.face; w.look = 1; w.wait = rush ? 55 : 36; w.shy = 420;
        if (rush && ['kosik', 'nuse', 'nosic'].includes(w.kind)) for (let i = 0; i < 4; i++) add(w.x + rnd(-6, 6), G - 24, rnd(-1, 1), -rnd(.8, 1.8), i & 1 ? C.V5 : C.S3, 46, .1);
        if (rush && w.kind === 'pisar') for (let i = 0; i < 6; i++) add(w.x, G - 26, rnd(-1, 1), -rnd(.5, 1.4), B5, 80, .02);
        continue;
      }
      w.x += w.face * w.v; w.stride += w.v; if (w.x > W - 30) w.face = -1; if (w.x < 30) w.face = 1;
      if (R() > .9985 && w.kind !== 'strazny') { w.go = R() > .7 ? -w.face : w.face; w.wait = 60 + R() * 160 | 0; }
    }
  }
  function stepBeasts() {
    const run = Math.abs(h.vx) > 1.4;
    for (const b of doves) {
      b.t += 1 / 60;
      if (!b.fly && near(b.x, run ? 56 : 24) && Math.abs(h.y - b.y) < 50) { b.fly = 1; b.vx = rnd(1, 2.4) * (h.vx >= 0 ? 1 : -1); b.vy = -rnd(1.4, 2.6); if (R() > .6) S.noise('amb.bird', { x: b.x }); }
      if (b.fly) { b.x += b.vx; b.y += b.vy; b.vy *= .99; if (++b.fly > 420 && !seen(b.hx)) { b.fly = 0; b.x = b.hx; b.y = b.hy; } }
    }
    for (const c of cats) c.up = near(c.x, run ? 60 : 30) && Math.abs(h.y - c.y) < 40 ? 50 : Math.max(0, c.up - 1);
    for (const d of dogs) { d.up += ((near(d.x, 60) ? 1 : 0) - d.up) * .06; if (d.up > .5 && !d.said) { d.said = 1; S.noise('amb.dog', { x: d.x }); } if (d.up < .1) d.said = 0; }
  }
  const swing = (q, k = .02, damp = .985) => { q.v = (q.v - q.a * k) * damp; q.a += q.v; };

  function step(hero) {
    S.t += 1 / 60; const t = S.t, was = h.ground; Object.assign(h, hero); S.calm = hero.calm;
    if (h.ground && !was) for (let i = 0; i < 6; i++) add(h.x + rnd(-5, 5), h.y, rnd(-.7, .7), -rnd(.1, .6), wet(h.x, G + 12) ? A3 : h.y < G ? W5 : B3, 16, .04);
    for (const a of awnings) { a.v += -a.d * .12; a.v *= .88; a.d += a.v; }
    for (const l of lamps) { if (!under) l.v += (windAt(t, l.x) - .16) * .0011; if (near(l.x, 12) && h.y < G - 22) l.v += h.vx * .012; swing(l); }
    for (const q of signs) { q.v += (windAt(t, q.x) - .16) * .0009; if (Math.abs(h.x - q.x - 14) < 12 && h.y < G - 34) q.v += h.vx * .01; swing(q, .03); }
    for (const b of banners) { b.v += (windAt(t, b.x) - .16) * .002; if (Math.abs(h.x - b.x - b.w / 2) < 14 && h.y < b.y + b.h + 34 && h.y > b.y) b.v += h.vx * .012; swing(b, .025, .97); }
    for (const L of ropes) for (const c of L.cloth) stepCloth(c, t, { x: h.x, y: h.y, top: h.y - 32, vx: h.vx }, L.at(c.x + c.w / 2));
    for (const w of windows) { const n = near(w.x, 50) && Math.abs(w.y + 24 - h.y) < 150 && h.free; w.seen = n ? w.seen + 1 : 0; const want = n && w.home && !w.attic && w.seen > 25 && w.seen < 200 ? 1 : 0; w.peek += (want - w.peek) * .12; if (w.seen === 200) { w.shut = 1; S.noise('amb.shutter', { x: w.x }); } if (!n) w.shut = 0; }
    stepWalkers(); if (Math.floor(t) !== Math.floor(t - 1 / 60)) recast(); stepBeasts();
    air?.step(t, S.cam, { calm: S.calm }); life.step?.();
    for (const [x, y] of art.fires ?? []) if (seen(x) && R() > .88) add(x + rnd(-2, 2), y - 8, rnd(-.12, .12), -rnd(.3, .8), R() > .5 ? F3 : F4, 34, -.003, true);
    for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0 || q.g > .02 && q.y > G + 14) parts.splice(i, 1); }
    for (let i = ripples.length; i--;) if ((ripples[i].r += .28) > 11) ripples.splice(i, 1);
    if (h.ground && h.y >= G && Math.abs(h.vx) > .8 && Math.floor(t * 5) !== Math.floor((t - 1 / 60) * 5) && wet(h.x, G + 5)) ripple(h.x, G + 6);
    if (under && R() > .985) ripple(S.cam + rnd(0, VW), rnd(G + 24, 264));
    if (S.rain && !under) { const slant = windAt(t, S.cam + 240); for (const d of rain) { d.y += d.s; d.x -= d.s * .22 - (slant - .16) * 1.6; if (d.y > d.z) { const X = d.x + S.cam; if (R() > .4) wet(X, d.z) ? R() > .6 && ripple(X, d.z) : add(X, d.z - 2, rnd(-.4, .4), -.6, A3, 6); d.y = rnd(-40, 0); d.x = rnd(0, VW + 60); } } }
  }

  const rows = (a, x, y, map, flip) => a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) raw(x + (flip ? r.length - 1 - i : i), y + j, c); } });
  function beasts() {
    const dm = { g: B2, d: B1, e: P1, o: W4 };
    for (const b of doves) if (seen(b.x)) b.fly ? rows((b.fly >> 2) & 1 ? DOVE.up : DOVE.down, wx(b.x), b.y - 8, dm, b.vx < 0) : rows(b.t % 2.3 < .5 && (b.t * 8 | 0) % 2 ? DOVE.peck : DOVE.stand, wx(b.x), b.y - 6, dm, b.face < 0);
    for (const c of cats) if (seen(c.x)) { const a = c.up ? CAT.arch : CAT.sit; rows(a, wx(c.x) - 4, c.y - a.length, { k: P2, e: W5, w: B3 }, h.x < c.x); }
    for (const d of dogs) if (seen(d.x)) { const a = d.up > .5 ? DOG : NAP; rows(a, wx(d.x) - 7, d.y - a.length, { k: W3, w: B4, e: P1, n: P1 }, d.up > .5 && h.x < d.x); }
  }
  function hanging(t) {
    for (const b of banners) if (seen(b.x)) { const [l, m, d] = b.c; easel.box(wx(b.x) - 2, b.y - 2, b.w + 4, 2, W2); for (let j = 0; j < b.h; j++) { const k = j / b.h, o = Math.sin(b.a) * 14 * k * k + Math.sin(t * 2.4 + j * .16 + b.x) * k * 1.4; for (let i = 0; i < b.w; i++) { if (j > b.h - 8 && Math.abs(i - b.w / 2) < (j - b.h + 8) * .9) continue; const f = Math.sin(i * .55 + j * .05 + t * 1.2); put(b.x + i + o, b.y + j, i < 1 || i > b.w - 2 ? W5 : f > .7 ? l : f < -.75 ? d : m); } }
      const cx = b.x + b.w / 2 + Math.sin(b.a) * 2, cy = b.y + b.h * .36, r = Math.min(5, b.w * .24); for (let a = 0; a < 26; a++) put(cx + Math.cos(a * .242) * r, cy + Math.sin(a * .242) * r, W5); for (let i = -r; i <= r; i++) put(cx + i, cy, W5); }
    for (const [x, y, n] of art.pennants ?? []) if (seen(x)) { easel.box(wx(x) - 1, y, 2, 44, B1); easel.box(wx(x) - 1, y, 1, 44, B3); pennant(raw, S.cam, t, x + 1, y + 1, n, [A3, A2, A1]); }
    for (const [a, b, sag, seed] of art.buntings ?? []) bunting(raw, S.cam, t, a, b, sag, seed);
    for (const a of awnings) { const x = wx(a.x); if (x < -100 || x > VW) continue; for (const o of [2, a.w - 4]) easel.box(x + o, a.y, 2, G - a.y, W2);
      for (let i = 0; i < a.w; i++) { const s = Math.sin(i / a.w * Math.PI), y = Math.round(a.y + 1 + s * (2 + a.d)), odd = (i >> 3) & 1; easel.box(x + i, y, 1, 7, odd ? a.c[0] : B4); raw(x + i, y - 1, P1); raw(x + i, y, odd ? D1 : B5); easel.box(x + i, y + 7, 1, 3 + ((i & 7) > 1 && (i & 7) < 6 ? 2 : 0), odd ? a.c[1] : B3); } }
    for (const L of ropes) if (seen((L.from + L.to) / 2, 90)) { for (let x = L.from; x <= L.to; x++) put(x, L.at(x), B2); for (const c of L.cloth) drawCloth(c, t, L.at, (x, y, c) => put(x, y, c)); }
    for (const q of signs) if (seen(q.x)) for (let j = 0; j < 26; j++) for (let i = 0; i < 30; i++) { const c = q.p.d[j * 30 + i]; if (c) put(q.x + i + (j > 4 ? Math.sin(q.a) * (j - 4) : 0), q.y + j, c); }
  }

  function render(cam, people, { lights = [], back, front } = {}) {
    S.cam = cam; const t = S.t, sky = under ? { from: 'noc', to: 'noc', k: 1 } : S.sky, dusk = amount(sky, DARK), glow = 1 - amount(sky, DAY), night = amount(sky, { noc: 1 });
    if (under) { fb.d.fill(art.void ?? P1); depth.fill(LAYER.NEAR); } else drawSky(fb, depth, cam, t, sky);
    for (const l of art.layers) l.pix.blit(fb, Math.round(l.x - cam * l.k), l.y ?? 0, false, LAYER[l.depth], depth);
    air?.smoke(raw, cam, t, sky); if (art.back) art.back.blit(fb, 60 - Math.round(cam * .78), 0, false, LAYER.BACK, depth);
    stacks?.smoke(raw, cam, t, sky); life.behind?.();
    art.main.blit(fb, -cam, 0, false, LAYER.NEAR, depth); art.ground.blit(fb, -cam, 0, false, LAYER.NEAR, depth);
    for (const w of windows) { const x = wx(w.x); if (x > -30 && x < VW + 30) drawWindow(fb, x, w.y, { ...w, lit: turn(glow, w.n) > 0 && w.home || turn(night, w.n) > 0 && w.who % 3 === 0 || w.peek > .3, look: h.x > w.x ? 1 : -1, blink: (t + w.who) % 2.7 < .1, night: turn(dusk, w.n) > 0, t }); }
    life.back?.(); hanging(t); back?.();
    lamps.forEach((l, n) => { const x = wx(l.x), lit = under || turn(glow, n) > 0, ex = x + Math.sin(l.a) * 11, ey = l.y + Math.cos(l.a) * 11; l.sx = ex; l.sy = ey + 5; if (x < -20 || x > VW + 20) return; easel.seg(x, l.y, ex, ey, B1); easel.box(ex - 4, ey, 8, 1, P1); easel.box(ex - 3, ey + 1, 6, 8, lit ? F3 : A3); easel.box(ex - 1, ey + 3, 3, 4, lit ? F4 : A4); raw(ex - 3, ey + 4, P2); raw(ex + 2, ey + 4, P2); easel.box(ex - 4, ey + 9, 8, 2, P2); });
    for (const [x, y] of art.fires ?? []) if (seen(x)) for (let i = -3; i <= 3; i++) { const n = 5 + Math.sin(t * 11 + i * 1.7 + x) * 2 + Math.sin(t * 17 + i) - Math.abs(i) * 1.4; for (let j = 0; j < n; j++) put(x + i, y - j, j < n * .3 ? F4 : j < n * .7 ? F3 : F2, LAYER.RAW); }
    stalls?.blit(fb, -cam, 0, false, LAYER.NEAR, depth);     // pulty, kašna a zábradlí patří za lidi: po ulici se chodí před nimi
    beasts();
    const glows = [...lights], folk = [...walkers, ...chats.filter(c => c.on).map(c => ({ ...c, y: G, wait: 1, stride: 0, still: 1 }))];
    for (const w of folk) if (seen(w.x)) { easel.shadow(w.x, G + 1, 7, P2); const lamp = night > .5 && !w.still && w.kind !== 'mnich'; paintWalker(easel, { ...w, facing: w.face, anim: w.wait ? 'idle' : 'walk', t, talking: w.still && Math.sin(t * .7 + w.x) * w.face > 0, lantern: lamp }); if (lamp) glows.push({ x: wx(w.x) + w.face * 10, y: G - 13, r: 34 }); }
    air?.paint(raw, cam, t, sky);
    people?.(); front?.(); life.front?.();
    for (const q of parts) { put(q.x, q.y, q.c, q.glow ? LAYER.RAW : LAYER.NEAR); if (!q.glow && q.vy > 1) put(q.x, q.y - 1, q.c); }
    const lamp = amount(sky, LAMP), fl = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0;
    for (const [x, y] of art.fires ?? []) glows.push({ x: wx(x), y: y - 4, r: 26 + dusk * 26 + fl });
    if (glow > 0) { lamps.forEach((l, n) => { const k = under ? 1 : turn(glow, n); if (k) glows.push({ x: l.sx, y: l.sy, r: under ? 62 : 4 + k * (glow < 1 ? lamp / glow : lamp) }); }); for (const w of windows) { const k = turn(glow, w.n); if (k && w.home && !w.shut) glows.push({ x: wx(w.x), y: w.y + 14, r: k * (22 + night * 10) }); } }
    glows.push(...life.lights?.(glow, night) ?? []);
    if (night > .1) glows.push({ x: wx(h.x), y: h.y - 16, r: (under ? 56 : 44) * night, plain: true });
    easel.light({ from: sky.from, mood: sky.to, fade: sky.k, lights: glows, shade: (art.shade ?? []).map(([x, y, w, q]) => [Math.round(wx(x)), y, w, q]).filter(q => q[0] < VW && q[0] + q[2] > 0), keep: WATER_PX, levels: lvl => { if (glow < 1 && !S.rain && !under) cloudShade(lvl, VW, VH, cam, t, W, 1 - glow); } });
    water(cam, t, night); life.over?.(fin);
    const drop = mixColor(A3, A2, night); if (S.rain && !under) for (const d of rain) for (let i = 0; i < d.s; i++) { const x = Math.round(d.x + i * .22), y = Math.round(d.y - i); if (x >= 0 && y >= 0 && x < VW && y < VH) fin[y * VW + x] = drop; }
    if (art.front) { const fx = Math.round(cam * 1.3), ink = c => night > 0 ? mixColor(c, P1, night) : c; for (let y = 236; y < VH; y++) for (let x = 0; x < VW; x++) { const c = art.front.get(x + fx, y); if (c) fin[y * VW + x] = ink(c); } }
  }
  function water(cam, t, night) {
    RB.fill(0, G * VW); const shine = mixColor(A4, A2, night), deep = art.deep ?? 1e9;
    for (const r of ripples) for (let y = Math.max(G, r.y - 6 | 0); y < Math.min(VH, r.y + 7); y++) for (let x = Math.max(0, r.x - cam - 15 | 0); x < Math.min(VW, r.x - cam + 16); x++) { const d = Math.hypot(x + cam - r.x, (y - r.y) * 2.4) - r.r; if (Math.abs(d) < .7 && r.r < 9) RB[y * VW + x] = 9; else if (Math.abs(d) < 3 && RB[y * VW + x] !== 9) RB[y * VW + x] = d < 0 ? 2 : -2; }
    for (let y = G; y < VH; y++) for (let x = 0; x < VW; x++) {
      const i = y * VW + x; if (fin[i] !== WATER_PX) continue;
      const X = x + cam, river = y >= deep, k = RB[i], ring = k === 9, flow = river ? Math.sin(y * .9 + t * 2 + X * .02) * 1.8 : Math.sin(y * .8 + t * 2.2) * .7;
      const sx = Math.max(0, Math.min(VW - 1, x + Math.round(flow) + (ring ? 0 : k))), sy = Math.max(0, G - 1 - Math.round((y - G - (river ? deep - G : 2)) * (river ? 3 : 1.7))), c = fin[sy * VW + sx];
      const glint = river && Math.sin(X * .09 + y * 1.7 - t * 1.2) + Math.sin(X * .031 + y * .9 + t * .7) > 1.72;
      fin[i] = ring && c !== WATER_PX || glint ? shine : WATER[c === WATER_PX ? A2 : c];
    }
  }
  S.phase = 'den'; recast(true);
  return {
    S, step, render,
    punch(x, y, face) {
      const px = x + face * 16; let hit = false;
      for (const [q, qx, qy, power, sound] of [...lamps.map(l => [l, l.x, l.y + 14, .14, 'amb.shutter']), ...signs.map(s => [s, s.x + 12, s.y + 14, .16, 'amb.shutter']), ...banners.map(b => [b, b.x + b.w / 2, b.y + b.h - 10, .12, 'amb.rope'])]) if (Math.abs(px - qx) < 17 && Math.abs(y - 18 - qy) < 24) { q.v += face * power; S.noise(sound, { x: qx }); hit = true; }
      if (life.punch?.(px, y, face)) hit = true;
      if (hit) for (let i = 0; i < 6; i++) add(px, y - 18, face * rnd(0, 1.4), -rnd(.2, 1.2), W5, 20);
      return hit;
    },
    bounce(id, strength) { const a = awnings.find(q => q.id === id); if (!a) return; a.v += 2 + strength * 2; for (let i = 0; i < 9; i++) add(rnd(a.x, a.x + a.w), a.y + 12, rnd(-.4, .4), rnd(0, .5), S.rain ? A3 : B4, 30); },
    setSky(sky, now = false) { S.sky = sky; S.mood = sky.k >= 1 ? sky.to : sky.from; S.phase = PHASE[S.mood]; if (now) recast(true); },
  };
}
