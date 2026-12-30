// Mokrá ulička ve hře. Vychází z ukázky art/scenes/alley.js: okolí je stejné, ale hrdinu vede jádro.
// Souřadnice jsou v grafice (zem na G), jádro má všechno o DROP níž.
import { C } from '../../art/palette.js';
import { Pix, bayer, rng } from '../../art/pix.js';
import { LAYER, WATER } from '../../art/light.js';
import { windAt } from '../../art/wind.js';
import { createAir } from '../../art/scenes/air.js';
import { drawBrawler, drawKvicala, drawVrana, OX, OY } from '../../art/rig.js';
import { drawWindow } from '../../art/houses.js';
import { garment, TONES, stepCloth, drawCloth } from '../../art/cloth.js';
import { W, WATER_PX, PUDDLES, buildMain, buildStreet, buildRibs, buildSkyline, mistBand, buildFront, G } from '../../art/scenes/paint.js';
import { VW, VH } from '../easel.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, S2, S3, F1, F2, F3, F4, R3, A1, A2, A3, A4, D1, D2 } = C;
const TAU = Math.PI * 2;
const SKY = { usvit: [A2, A3, A4, D2, D1, D2], noc: [P1, V1, V1, A1, A1, A1] };
const CLOUD = { usvit: [D2, D1], noc: [A1, A1] };

const CAT = { sit: ['.k...k.....', '.kk.kk.....', '.kkkkk.....', '.kekek.....', '.kkkkkk....', '..kkkkkk...', '..kwkkkkk..', '..kwkkkkk..', '..kwkkkkk..', '..kkkkkkk..'], a: ['............k.k', 't...........kkk', '.t.kkkkkkkkkkek', '..kkkkkkkkkkkk.', '.kkkkkkkkkkk...', 'k.k........kk..', 'k............kk'], b: ['............k.k', '............kkk', 'tttkkkkkkkkkkek', '..kkkkkkkkkkkk.', '...kkkkkkkkk...', '....kk.kk......', '...k.....k.....'] };
const BIRD = { stand: ['..gg..', '..geo.', '.ggg..', 'dggg..', '.dd...', '.o.o..'], peck: ['......', '......', '.ggg..', 'dgggg.', '.ddge.', '.o.oo.'], up: ['d..d...', 'dd.dd..', '.dddggo', '..gggg.'], down: ['.......', '.gggggo', 'ddddgg.', 'dd..d..'] };

const DROP = 8;                       // jádro má zem na y = 224, kresba uličky na 216

/** Na čem se dá v uličce stát, v pixelech světa. Plachty hrdinu vymrští. */
export const LEDGES = [
  ...[[152, 169, G - 16], [169, 186, G - 16], [160, 177, G - 33], [203, 222, G - 24], [560, 577, G - 16], [581, 600, G - 24]]
    .map(([x0, x1, y], i) => ({ id: `bedna-${i}`, x0, x1, y: y + DROP, surface: 'wood' })),
  { id: 'plachta-0', x0: 60, x1: 136, y: 159 + DROP, surface: 'straw', bounce: 270 },
  { id: 'plachta-1', x0: 630, x1: 702, y: 157 + DROP, surface: 'straw', bounce: 270 },
];

export function createAlley(easel) {
  const { fb, depth, fin } = easel;
  easel.drop = DROP; easel.ground = G;
  const main = buildMain(), street = buildStreet(), ribs = buildRibs(), front = buildFront();
  const town = mistBand(buildSkyline(860, 3, { base: 166, amp: 34, size: .7, tower: .2 }), 160, 210, D1);
  const roofs = mistBand(buildSkyline(1100, 9, { base: 184, amp: 40, wall: [P4, P5, P3], roof: [P2, P3, P4] }), 178, 226, P5);
  const air = createAir({ ground: G, width: W, chimneys: [[753, 62, 1], ...town.chimneys.map(([x, y]) => [x, y, .3]), ...roofs.chimneys.map(([x, y]) => [x, y, .5])] });
  const R = rng(99), rnd = (a, b) => a + R() * (b - a);

  const h = { x: 92, y: G, vx: 0, face: 1, ground: true, free: false, warm: 0 };
  const S = { mood: 'usvit', from: 'usvit', fade: 1, rain: 1, t: 0, cam: 0, bucket: 0 };
  const cat = { x: 206, y: G - 34, st: 'sit', vx: 0, face: -1, t: 0 };
  const birds = [462, 474, 489, 497, 512].map((x, i) => ({ x, y: G, home: x, fly: 0, vx: 0, vy: 0, t: i * 1.7, face: i & 1 ? 1 : -1 }));
  const cloth = [garment('kosile', 531, TONES.platno), garment('prosteradlo', 556, TONES.vino), garment('kalhoty', 585, TONES.modra)];
  const rope = x => 88 + (x - 526) * .09 + Math.sin((x - 526) / 80 * Math.PI) * 6; // šňůra prověšená vahou
  const lanterns = [{ x: 384, y: 146, a: 0, v: 0, r: 62 }, { x: 806, y: 150, a: 0, v: 0, r: 58 }];
  const awnings = [{ x: 60, w: 76, y: 158, d: 0, v: 0, c: [P5, P3] }, { x: 630, w: 72, y: 156, d: 0, v: 0, c: [W4, W3] }];
  const windows = main.windows.map((w, i) => ({ ...w, lit: [1, 0, 1, 1, 0, 1, 1][i % 7], peek: 0, seen: 0 }));
  const solids = [[152, 169, G - 16], [169, 186, G - 16], [160, 177, G - 33], [203, 222, G - 24], [560, 577, G - 16], [581, 600, G - 24]];
  const rag = new Pix(36, 34), crow = new Pix(44, 40), vrana = { x: 982, y: G - 58, air: 0, from: 0, to: 0 }, bell = { a: 0, v: 0 }, RB = new Int8Array(VW * VH);
  const post = { x: 936, a: 0, v: 0 };
  const parts = [], ripples = [], rain = Array.from({ length: 90 }, () => ({ x: rnd(0, VW), y: rnd(0, VH), s: rnd(5, 8), z: rnd(G, 268) }));
  const shade = [[0, 0, 60, G], [60, 166, 76, 9], [296, 134, 210, 12], [632, 160, 68, 10]];
  const add = (x, y, vx, vy, c, life, g = .16) => parts.length < 260 && parts.push({ x, y, vx, vy, c, life, g });
  const inPuddle = (x, y = G + 9) => PUDDLES.find(([a, , w]) => x > a + 4 && x < a + w - 4);
  const ripple = (x, y) => ripples.length < 30 && ripples.push({ x, y, r: 1 });
  function splash(x, n, pow) {
    const wet = inPuddle(x);
    for (let i = 0; i < n * (wet ? 2 : 1); i++) add(x + rnd(-4, 4), G + 2, rnd(-1, 1) * pow, -rnd(.6, 1.6) * pow, wet ? A3 : A2, 24);
    if (wet) ripple(x, wet[1]);
  }

  /** 60 kroků za sekundu. hero = { x, y, vx (px/krok), face, ground, free } v souřadnicích grafiky */
  function step(hero) {
    S.t += 1 / 60; if (S.fade < 1) S.fade = Math.min(1, S.fade + 1 / 50);
    const t = S.t, was = { x: h.x, y: h.y, ground: h.ground };
    Object.assign(h, hero);
    if (h.ground && !was.ground && h.y === G) splash(h.x, 7, 1.2);
    for (const a of awnings) { a.v += -a.d * .12; a.v *= .88; a.d += a.v; }
    const near = (x, d) => Math.abs(h.x - x) < d;
    // Vrána přeskočí na druhý kůl, když se přiblížíš
    if (!vrana.air && near(vrana.x, 34)) { vrana.air = 1; vrana.from = vrana.x; vrana.to = vrana.x < 1040 ? 1092 : 982; }
    if (vrana.air) { const e = vrana.air++ / 38; vrana.x = vrana.from + (vrana.to - vrana.from) * e; vrana.y = G - 58 - Math.sin(e * Math.PI) * 46; if (e >= 1) { vrana.air = 0; vrana.x = vrana.to; vrana.y = G - 58; } }
    bell.v = (bell.v - bell.a * .03 + (near(1034, 16) ? h.vx * .006 : 0)) * .985; bell.a += bell.v; 
    post.v += -post.a * .09; post.v *= .92; post.a += post.v;
    // krok: fáze se posouvá ujetou vzdáleností
    const sp = Math.abs(h.vx), run = sp > 1.25;
    // okolí reaguje
    for (const c of cloth) stepCloth(c, t, { x: h.x, y: h.y, top: h.y - 32, vx: h.vx }, rope(c.x + c.w / 2)); if (R() > .97) add(rnd(556, 582), 124, 0, .1, A3, 60);
    for (const l of lanterns) { l.v = (l.v - l.a * .02 + (windAt(t, l.x) - .16) * .0011) * .985; if (near(l.x, 14) && h.y < G - 18) l.v += h.vx * .012; l.a += l.v; }
    cat.t += 1 / 60;
    if (cat.st === 'sit' && near(cat.x, run ? 62 : 13)) { cat.st = 'run'; cat.vx = 2.7; cat.vy = -2; cat.face = 1; }
    if (cat.st === 'run') { cat.x += cat.vx; cat.vy += .2; cat.y = Math.min(G - 7, cat.y + cat.vy); if (cat.x > 600) { cat.st = 'sit'; cat.x = 585; cat.y = G - 34; cat.face = -1; cat.home = 1; } }
    for (const b of birds) {
      b.t += 1 / 60;
      if (!b.fly && near(b.x, run ? 58 : 20) && h.y > G - 60) { b.fly = 1; b.vx = rnd(1, 2.4) * (h.vx >= 0 ? 1 : -1); b.vy = -rnd(1.6, 2.8); add(b.x, b.y - 5, 0, -.3, B4, 80, .01); }
      if (b.fly) { b.x += b.vx; b.y += b.vy; b.vy *= .99; b.fly++; if (b.fly > 420 && !near(b.home, 170)) { b.fly = 0; b.x = b.home; b.y = G; } }
    }
    for (const w of windows) { const n = near(w.x, 46) && h.free; w.seen = n ? w.seen + 1 : 0; const want = n && w.who % 2 === 0 && !w.attic && w.seen > 25 && w.seen < 190 ? 1 : 0; w.peek += (want - w.peek) * .12; if (w.seen === 190) w.shut = 1; if (!n) w.shut = 0; }
    h.warm = near(665, 24) && !sp && h.ground && h.y === G ? h.warm + 1 : 0;
    // částice
    if (R() > .55) add(665 + rnd(-8, 8), 190, rnd(-.1, .1), -rnd(.3, .8), F3, 30, -.005);
    for (const a of awnings) if (R() > .9) add(rnd(a.x, a.x + a.w), a.y + 13, 0, .2, A3, 40);
    if (R() > .5) add(44 + rnd(-1, 1), G - 8, rnd(.2, .8), 0, A3, 14);
    if (R() > .93) add(rnd(284, 520), 52, 0, .1, A3, 60);
    for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0 || (q.g > .02 && q.y > G + 12)) { if (q.g > .1 && q.y > G) { const w = inPuddle(q.x); if (w && R() > .4) ripple(q.x, w[1] + rnd(-3, 3)); } parts.splice(i, 1); } }
    for (let i = ripples.length; i--;) if ((ripples[i].r += .28) > 11) ripples.splice(i, 1);
    const slant = windAt(t, S.cam + 240); if (S.rain) for (const d of rain) { d.y += d.s; d.x -= d.s * .22 - (slant - .16) * 1.6; if (d.y > d.z) { const wx = d.x + S.cam; if (R() > .4) { const w = inPuddle(wx); w ? R() > .75 && ripple(wx, w[1] + rnd(-5, 5)) : add(wx, d.z - 2, rnd(-.4, .4), -.6, A3, 6); } d.y = rnd(-40, 0); d.x = rnd(0, VW + 60); } }
    for (let i = 0; i < 3 && S.bucket > 0; i++, S.bucket--) add(452 + rnd(-5, 5), 118, rnd(-.5, .5), rnd(0, 1), i ? A3 : A4, 60, .2);
  }

  const rows = (a, x, y, map, flip) => { a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) put(x + (flip ? r.length - 1 - i : i), y + j, c); } }); };
  function put(x, y, c, d = 1) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) { const i = y * VW + x; fb.d[i] = c; depth[i] = d; } }
  const box = (x, y, w, hh, c, d) => { for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c, d); };
  const seg = (x0, y0, x1, y1, c, d) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, d); };

  /** people(): dokreslí hrdinu a postavy, než se obraz nasvítí a zrcadlí v kalužích. */
  function render(cam, people) {
    S.cam = cam;
    const t = S.t, night = S.mood === 'noc';
    // obloha: ploché pásy s roztřepeným okrajem
    const sky = SKY[S.mood], cl = CLOUD[S.mood];
    for (let x = 0; x < VW; x++) {
      const wob = Math.sin((x + cam * .03) * .021) * 7 + Math.sin(x * .06 + 2) * 2.5, X = x + cam * .05 + t * 1.6;
      for (let y = 0, i = x; y < VH; y++, i += VW) { fb.d[i] = sky[Math.max(0, Math.min(5, (y + wob) / 37 | 0))]; depth[i] = 3; }
      for (let n = 0; n < 3; n++) { const cy = 34 + n * 33, e = Math.sin(X * (.013 + n * .004) + n * 2.1) * 9 + Math.sin(X * .05 + n) * 3.5 + Math.sin(X * .13) * 1.5 - 5; if (e > 0) for (let y = Math.ceil(cy - e); y < cy + 2 + e * .25; y++) fb.d[y * VW + x] = y < cy - e + 2 ? (night ? A2 : B5) : cl[n === 2 ? 1 : 0]; }
    }
    if (night) for (let n = 0; n < 40; n++) { const x = (n * 97 + 13) % VW, y = (n * 53) % 100; if ((t * 2 + n) % 9 > .4) put(x, y, n % 5 ? A3 : B5, 3); }
    ribs.blit(fb, -Math.round(cam * .14) - 60, 0, false, LAYER.DEEP, depth);
    town.blit(fb, -Math.round(cam * .3), 0, false, LAYER.FAR, depth); roofs.blit(fb, -Math.round(cam * .5), 0, false, LAYER.MID, depth);
    air.smoke(put, cam, t, S.mood);
    // cvičiště za plotem
    const wx = x => x - cam;
    if (cam > 380) {
      box(wx(866), 180, 130, 4, W2); box(wx(866), 180, 130, 1, W4);
      const look = h.x > 860 ? (h.x > 905 ? 1 : -1) : 0;
      const b1 = drawBrawler(Math.floor(t * 12) / 12 * .9, 0); b1.buf.blit(fb, wx(888) - OX, 181 - OY, false, 1, depth);
      const sway = b1.punch * 3; box(wx(913) + sway, 146, 6, 36, W3); box(wx(911) + sway, 148, 10, 13, B2); box(wx(911) + sway, 151, 10, 1, B1); box(wx(911) + sway, 156, 10, 1, B1);
box(wx(978), 158, 9, 26, W2); box(wx(978), 158, 3, 26, W4); box(wx(977), 157, 11, 2, W5); box(wx(1088), 158, 9, 58, W2); box(wx(1088), 158, 3, 58, W4); box(wx(1087), 157, 11, 2, W5);
      drawVrana(crow, t, h.x > vrana.x ? 1 : -1, vrana.air > 0); crow.blit(fb, Math.round(wx(vrana.x)) - 20, Math.round(vrana.y) - 26, h.x < vrana.x, 1, depth);
      const flag = windAt(t, 1062); for (let i = 0; i < 26; i++) { const o = Math.sin(t * (2.5 + flag * 5) - i * .28) * i * (.08 + flag * .1) + Math.max(0, .3 - flag) * i * .9; for (let j = 0; j < 15 - (i > 18 ? (i % 4) * 2 : 0); j++) put(wx(1062) + 5 + i, 134 + j + o, j < 2 ? V5 : (i + j) % 11 < 2 ? V3 : V4); }
    }
    main.blit(fb, -cam, 0, false, 1, depth); street.blit(fb, -cam, 0, false, 1, depth);
    // prasklý zvon nad branou
    if (cam > 540) for (let j = 0; j < 22; j++) { const w = j < 3 ? 1 : j < 6 ? 4 : j < 16 ? 6 + (j >> 3) : 9 + (j - 16 >> 1), o = Math.sin(bell.a) * j, y = 126 + j; if (j === 20) box(wx(1034) + o - 2, y + 2, 4, 4, B1); for (let i = -w; i <= w; i++) { const crack = j > 8 && i === 2 + [0, 1, 1, 0, -1, 0, 1][j % 7]; put(wx(1034) + o + i, y, j === 21 || i === -w || i === w ? P1 : crack ? P1 : i < -w * .4 ? W5 : i < w * .4 ? W4 : W3); } }
    // Kvíčala
    drawKvicala(rag, t, h.x > 128 ? 1 : -1); rag.blit(fb, Math.round(wx(112)), G - 31, false, 1, depth);
    // okna: lidé vykukují, a když moc okouníš, zabouchnou
    for (const w of windows) { const x = wx(w.x); if (x > -30 && x < VW + 30) drawWindow(fb, x, w.y, { ...w, lit: w.lit || w.peek > .3, look: h.x > w.x ? 1 : -1, blink: (t + w.who) % 2.7 < .1, night, t }); }
    // plachty
    for (const a of awnings) { const x = wx(a.x); if (x < -90 || x > VW) continue; for (const px of [2, a.w - 4]) box(x + px, a.y, 2, G - a.y, W2);
      for (let i = 0; i < a.w; i++) { const s = Math.sin(i / a.w * Math.PI), y = a.y + 1 + s * (2 + a.d), c = (i >> 3) & 1 ? a.c[0] : B3; box(x + i, y, 1, 7, c); put(x + i, y - 1, P1); put(x + i, y, (i >> 3) & 1 ? D1 : B4); box(x + i, y + 7, 1, 3 + ((i & 7) > 1 && (i & 7) < 6 ? 2 : 0), (i >> 3) & 1 ? a.c[1] : B2); } }
    // prádlo
    for (let x = 524; x < 607; x++) put(wx(x), rope(x), B2);
    for (const c of cloth) drawCloth(c, t, rope, (x, y, col) => put(wx(x), y, col));
    // lucerny
    for (const l of lanterns) { const x = wx(l.x), ex = x + Math.sin(l.a) * 13, ey = l.y + Math.cos(l.a) * 13; if (l.x > 800) { box(x - 2, l.y - 3, 4, G - l.y + 3, W2, 1); box(x - 2, l.y - 3, 1, G - l.y + 3, W4); } box(x - 8, l.y - 3, 12, 2, W3); seg(x, l.y, ex, ey, B1); box(ex - 4, ey, 8, 1, P1); box(ex - 3, ey + 1, 6, 8, F3); box(ex - 1, ey + 3, 3, 4, F4); put(ex - 3, ey + 4, P2); put(ex + 2, ey + 4, P2); box(ex - 4, ey + 9, 8, 2, P2); l.sx = ex; l.sy = ey + 5; }
    // oheň v peci
    for (let i = 0; i < 24; i++) { const n = Math.sin(t * 9 + i * 1.7) + Math.sin(t * 13 + i * .8), hh = (3 + n * 2) * Math.sin((i + .5) / 24 * Math.PI) + 5; for (let j = 0; j < hh; j++) put(wx(653) + i, 203 - j, j < hh * .35 ? F4 : j < hh * .7 ? F3 : F2); }
    // cvičný kůl
    { const x = wx(post.x), a = post.a; for (let j = 0; j < 38; j++) { const o = Math.sin(a) * j; box(x - 4 + o, G + 2 - j, 9, 1, P1); box(x - 3 + o, G + 2 - j, 7, 1, j > 13 && j < 30 ? (j % 4 ? B3 : B2) : W3); put(x - 3 + o, G + 2 - j, j > 13 && j < 30 ? B4 : W5); if (j === 23) box(x - 13 + o, G - j, 26, 3, W3); } }
    // kočka a ptáci
    { const x = wx(cat.x), m = { k: P2, e: night ? F4 : V5, w: B4, t: P2 }; if (cat.st === 'sit') { const watch = h.x > cat.x ? 1 : 0; rows(CAT.sit, x, cat.y, m, watch); for (let i = 0; i < 9; i++) put(x + (watch ? 1 : 9) + (watch ? -1 : 1) * Math.sin(t * 1.6 + i * .3) * i * .3, cat.y + 9 + i, P2); if (t % 4.1 < .14) { box(x + 1, cat.y + 3, 8, 1, P2); } } else rows((cat.t * 9 | 0) % 2 ? CAT.a : CAT.b, x, cat.y, m, false); }
    for (const b of birds) { const m = { g: B2, d: B1, e: P1, o: W4 }; if (b.fly) rows((b.fly >> 2) & 1 ? BIRD.up : BIRD.down, wx(b.x), b.y - 8, m, b.vx < 0); else rows((b.t % 2.3) < .5 && (b.t * 8 | 0) % 2 ? BIRD.peck : BIRD.stand, wx(b.x), G - 6, m, b.face < 0); }
    people?.();
    for (const q of parts) { put(wx(q.x), q.y, q.c); if (q.g > .1 && q.vy > 1) put(wx(q.x), q.y - 1, q.c); if (q.g < 0 && q.c !== F3) box(wx(q.x) - 2, q.y, 3 + (110 - q.life) / 18, 3, q.c, 2); }

    // světlo: barvy přeskakují po paletě, nic se nemíchá
    const fl = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0, L = [];
    for (const l of lanterns) L.push({ x: l.sx, y: l.sy, r: night ? l.r : 20 }); L.push({ x: wx(665), y: 196, r: (night ? 78 : 56) + fl });
    for (const w of windows) if ((w.lit || w.peek > .3) && !w.shut) L.push({ x: wx(w.x), y: w.y + 14, r: night ? 34 : 19 });
    easel.light({ from: S.from, mood: S.mood, fade: S.fade, lights: L, shade: shade.map(([x, y, w, hh]) => [Math.round(wx(x)), y, w, hh]), keep: WATER_PX });
    // kaluže: svět vzhůru nohama, rozčeřený kroky
    RB.fill(0, G * VW);
    for (const r of ripples) for (let y = Math.max(G, r.y - 6 | 0); y < Math.min(VH, r.y + 7); y++) for (let x = Math.max(0, r.x - cam - 15 | 0); x < Math.min(VW, r.x - cam + 16); x++) { const d = Math.hypot(x + cam - r.x, (y - r.y) * 2.4) - r.r; if (Math.abs(d) < .7 && r.r < 9) RB[y * VW + x] = 9; else if (Math.abs(d) < 3 && RB[y * VW + x] !== 9) RB[y * VW + x] = d < 0 ? 2 : -2; }
    for (let y = G; y < VH; y++) for (let x = 0; x < VW; x++) {
      const i = y * VW + x; if (fin[i] !== WATER_PX) continue;
      const rb = RB[i], ring = rb === 9, ox = Math.round(Math.sin(y * .8 + t * 2.2) * .7) + (ring ? 0 : rb);
      const sx = Math.max(0, Math.min(VW - 1, x + ox)), sy = Math.max(0, G - 1 - Math.round((y - G - 2) * 1.7)), c = fin[sy * VW + sx];
      fin[i] = ring && c !== WATER_PX ? (night ? A2 : A3) : WATER[c];
    }
    const lean = .22 - (windAt(t, cam + 240) - .16) * .24; if (S.rain) for (const d of rain) for (let j = 0; j < 7; j++) { const x = d.x + j * lean | 0, y = d.y - j | 0; if (x >= 0 && x < VW && y >= 0 && y < VH) fin[y * VW + x] = night ? A2 : j < 2 ? A4 : A3; }
    const fx = -Math.round(cam * 1.35); for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const X = x - fx; if (X < 1700) { const c = front.d[y * 1700 + X]; if (c) fin[y * VW + x] = night ? P1 : c; } }
  }

  return {
    S, step, render,
    /** Úder do cvičného kůlu před plotem. */
    punch(x, y, face) { const px = x + face * 17; if (Math.abs(px - post.x) > 15 || y < G - 10) return false; post.v += face * .16; bell.v += .02; for (let i = 0; i < 16; i++) add(post.x - face * 4, y - 20, -face * rnd(-.5, 2), rnd(-2.4, .4), i % 3 ? W5 : B5, 34); return true; },
    bounce(ledge, strength) { const a = awnings[ledge.id === 'plachta-0' ? 0 : 1]; a.v += 2 + strength * 2; for (let i = 0; i < 12; i++) add(rnd(a.x, a.x + a.w), a.y + 12, rnd(-.4, .4), rnd(0, .6), A3, 40); },
    bucket() { S.bucket = 60; },
    setMood(m) { if (m !== S.mood) { S.from = S.mood; S.mood = m; S.fade = 0; } },
  };
}
