// Pohyblivá ukázka stylu. Pohyb a kolize jsou tu jen proto, aby šla grafika osahat; do hry patří kód jádra.
import { C, RGB } from '../palette.js';
import { Pix, bayer, rng } from '../pix.js';
import { MOODS, WATER, U32, lightLevels } from '../light.js';
import { POSES, blend, drawHero, drawBrawler, drawKvicala, drawVrana, OX, OY } from '../rig.js';
import { drawWindow } from '../houses.js';
import { garment, TONES, stepCloth, drawCloth } from '../cloth.js';
import { G, W, WATER_PX, PUDDLES, buildMain, buildStreet, buildRibs, buildRoofs, buildFront } from './paint.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, S2, S3, F1, F2, F3, F4, R3, A1, A2, A3, A4, D1, D2 } = C;
const VW = 480, VH = 270, TAU = Math.PI * 2;
const SKY = { usvit: [A2, A3, A4, D2, D1, D2], noc: [P1, V1, V1, A1, A1, A1] };
const CLOUD = { usvit: [D2, D1], noc: [A1, A1] };

const CAT = { sit: ['.k...k.....', '.kk.kk.....', '.kkkkk.....', '.kekek.....', '.kkkkkk....', '..kkkkkk...', '..kwkkkkk..', '..kwkkkkk..', '..kwkkkkk..', '..kkkkkkk..'], a: ['............k.k', 't...........kkk', '.t.kkkkkkkkkkek', '..kkkkkkkkkkkk.', '.kkkkkkkkkkk...', 'k.k........kk..', 'k............kk'], b: ['............k.k', '............kkk', 'tttkkkkkkkkkkek', '..kkkkkkkkkkkk.', '...kkkkkkkkk...', '....kk.kk......', '...k.....k.....'] };
const BIRD = { stand: ['..gg..', '..geo.', '.ggg..', 'dggg..', '.dd...', '.o.o..'], peck: ['......', '......', '.ggg..', 'dgggg.', '.ddge.', '.o.oo.'], up: ['d..d...', 'dd.dd..', '.dddggo', '..gggg.'], down: ['.......', '.gggggo', 'ddddgg.', 'dd..d..'] };

export function createScene(canvas) {
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(VW, VH), out32 = new Uint32Array(img.data.buffer);
  const fb = new Pix(VW, VH), depth = new Uint8Array(VW * VH), lvl = new Uint8Array(VW * VH), fin = new Uint8Array(VW * VH);
  const main = buildMain(), street = buildStreet(), ribs = buildRibs(), front = buildFront();
  const roofsA = buildRoofs(800, 3, 196, 42, [P4, P5, D1]), roofsB = buildRoofs(1000, 9, 214, 60, [P3, P4, F3]);
  const R = rng(99), rnd = (a, b) => a + R() * (b - a);

  const h = { x: 92, y: G, vx: 0, vy: 0, face: 1, ground: true, st: 'sit', t: 0, p: 0, land: 0, up: 0, atk: -1, warm: 0, pose: POSES.sit(0) };
  const thread = Array.from({ length: 9 }, () => ({ x: 92, y: 200, px: 92, py: 200 }));
  const S = { mood: 'usvit', from: 'usvit', fade: 1, rain: 1, t: 0, cam: 0, stop: 0, shake: 0, keys: {}, started: false };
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
  const wake = () => { if (h.st === 'sit') { h.st = 'getup'; h.t = 0; S.started = true; } };

  function step() { // 60 kroků za sekundu
    S.t += 1 / 60; if (S.fade < 1) S.fade = Math.min(1, S.fade + 1 / 50);
    if (S.stop > 0) { S.stop--; return; }
    const k = S.keys, t = S.t; h.t += 1 / 60; h.land = Math.max(0, h.land - 1); S.shake *= .8;
    let dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    if (dir || k.jump || k.hit) wake();
    if (h.st === 'getup' && h.t > .55) h.st = 'free';
    if (h.st !== 'free') dir = 0;
    const max = k.walk ? .85 : 2.15;
    if (h.atk >= 0) { if (h.atk === 7) h.vx = h.face * 1.8; h.vx *= .86; dir = 0; }
    if (dir) { h.face = dir; h.vx += (dir * max - h.vx) * (h.ground ? .13 : .08); } else h.vx *= h.ground ? .8 : .96;
    if (Math.abs(h.vx) < .05) h.vx = 0;
    const jumpEdge = k.jump && !h.jheld; h.jheld = k.jump;
    if (h.st === 'free' && jumpEdge && h.ground) { h.vy = -5.3; h.ground = false; splash(h.x, 4, .8); }
    if (!k.jump && h.vy < -2) h.vy += .35;
    h.vy = Math.min(6, h.vy + .24);
    const oy = h.y; h.x = Math.max(12, Math.min(W - 14, h.x + h.vx)); h.y += h.vy;
    const was = h.ground, vy = h.vy; h.ground = false;
    const land = (y) => { h.y = y; h.vy = 0; h.ground = true; if (!was && vy > 2) { h.land = 9; S.shake = vy > 5 ? 2 : 0; } };
    if (h.y >= G) { land(G); if (!was && vy > 2) splash(h.x, 7, 1.2); }
    if (vy >= 0) {
      for (const [a, b, y] of solids) if (h.x > a - 3 && h.x < b + 3 && oy <= y + 1 && h.y >= y) land(y);
      for (const a of awnings) if (h.x > a.x && h.x < a.x + a.w && oy <= a.y + 9 && h.y >= a.y + a.d - 1 && !(k.down)) { // plachta se prohne a vystřelí
        a.v += vy * .34; for (let i = 0; i < 12 && vy > 2; i++) add(rnd(a.x, a.x + a.w), a.y + 12, rnd(-.4, .4), rnd(0, .6), A3, 40);
        if (vy > 2) { h.vy = -4.4; h.y = a.y + a.d - 2; h.t = 0; } else { h.y = a.y + a.d; h.vy = 0; h.ground = true; }
      }
    }
    for (const a of awnings) { a.v += -a.d * .12; a.v *= .88; a.d += a.v; }
    const near = (x, d) => Math.abs(h.x - x) < d;
    // úder
    const hitEdge = k.hit && !h.hheld; h.hheld = k.hit;
    if (h.st === 'free' && hitEdge && h.atk < 0) h.atk = 0;
    if (h.atk >= 0) { h.atk++; if (h.atk === 9) { const px = h.x + h.face * 17; if (Math.abs(px - post.x) < 13 && h.y > G - 10) { post.v += h.face * .16; S.stop = 6; S.shake = 3; for (let i = 0; i < 16; i++) add(post.x - h.face * 4, h.y - 20, -h.face * rnd(-.5, 2), rnd(-2.4, .4), i % 3 ? W5 : B5, 34); } } if (h.atk > 26) h.atk = -1; }
    // Vrána přeskočí na druhý kůl, když se přiblížíš
    if (!vrana.air && near(vrana.x, 34)) { vrana.air = 1; vrana.from = vrana.x; vrana.to = vrana.x < 1040 ? 1092 : 982; }
    if (vrana.air) { const e = vrana.air++ / 38; vrana.x = vrana.from + (vrana.to - vrana.from) * e; vrana.y = G - 58 - Math.sin(e * Math.PI) * 46; if (e >= 1) { vrana.air = 0; vrana.x = vrana.to; vrana.y = G - 58; } }
    bell.v = (bell.v - bell.a * .03 + (near(1034, 16) ? h.vx * .006 : 0)) * .985; bell.a += bell.v; if (S.stop) bell.v += .04;
    post.v += -post.a * .09; post.v *= .92; post.a += post.v;
    // krok: fáze se posouvá ujetou vzdáleností
    const sp = Math.abs(h.vx), run = sp > 1.25, pp = h.p; h.p += sp / (run ? 45 : 21.4);
    if (h.ground && sp > .3 && ((pp * 2 | 0) !== (h.p * 2 | 0)) && h.y === G) splash(h.x + h.face * 5, run ? 4 : 1, run ? 1 : .5);
    // okolí reaguje
    for (const c of cloth) stepCloth(c, t, { x: h.x, y: h.y, top: h.y - 32, vx: h.vx }, rope(c.x + c.w / 2)); if (R() > .97) add(rnd(556, 582), 124, 0, .1, A3, 60);
    for (const l of lanterns) { l.v = (l.v - l.a * .02 + Math.sin(t * .9 + l.x) * .0006) * .985; if (near(l.x, 14) && h.y < G - 18) l.v += h.vx * .012; l.a += l.v; }
    cat.t += 1 / 60;
    if (cat.st === 'sit' && near(cat.x, run ? 62 : 13)) { cat.st = 'run'; cat.vx = 2.7; cat.vy = -2; cat.face = 1; }
    if (cat.st === 'run') { cat.x += cat.vx; cat.vy += .2; cat.y = Math.min(G - 7, cat.y + cat.vy); if (cat.x > 600) { cat.st = 'sit'; cat.x = 585; cat.y = G - 34; cat.face = -1; cat.home = 1; } }
    for (const b of birds) {
      b.t += 1 / 60;
      if (!b.fly && near(b.x, run ? 58 : 20) && h.y > G - 60) { b.fly = 1; b.vx = rnd(1, 2.4) * (h.vx >= 0 ? 1 : -1); b.vy = -rnd(1.6, 2.8); add(b.x, b.y - 5, 0, -.3, B4, 80, .01); }
      if (b.fly) { b.x += b.vx; b.y += b.vy; b.vy *= .99; b.fly++; if (b.fly > 420 && !near(b.home, 170)) { b.fly = 0; b.x = b.home; b.y = G; } }
    }
    for (const w of windows) { const n = near(w.x, 46) && h.st === 'free'; w.seen = n ? w.seen + 1 : 0; const want = n && w.who % 2 === 0 && !w.attic && w.seen > 25 && w.seen < 190 ? 1 : 0; w.peek += (want - w.peek) * .12; if (w.seen === 190) w.shut = 1; if (!n) w.shut = 0; }
    h.warm = near(665, 24) && !sp && h.ground && h.y === G ? h.warm + 1 : 0;
    // částice
    if (R() > .55) add(665 + rnd(-8, 8), 190, rnd(-.1, .1), -rnd(.3, .8), F3, 30, -.005);
    if (R() > .82) add(752, 62, rnd(0, .25), -.35, S.mood === 'noc' ? A1 : B3, 110, -.001);
    for (const a of awnings) if (R() > .9) add(rnd(a.x, a.x + a.w), a.y + 13, 0, .2, A3, 40);
    if (R() > .5) add(44 + rnd(-1, 1), G - 8, rnd(.2, .8), 0, A3, 14);
    if (R() > .93) add(rnd(284, 520), 52, 0, .1, A3, 60);
    for (let i = parts.length; i--;) { const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; if (--q.life < 0 || (q.g > .02 && q.y > G + 12)) { if (q.g > .1 && q.y > G) { const w = inPuddle(q.x); if (w && R() > .4) ripple(q.x, w[1] + rnd(-3, 3)); } parts.splice(i, 1); } }
    for (let i = ripples.length; i--;) if ((ripples[i].r += .28) > 11) ripples.splice(i, 1);
    if (S.rain) for (const d of rain) { d.y += d.s; d.x -= d.s * .22; if (d.y > d.z) { const wx = d.x + S.cam; if (R() > .4) { const w = inPuddle(wx); w ? R() > .75 && ripple(wx, w[1] + rnd(-5, 5)) : add(wx, d.z - 2, rnd(-.4, .4), -.6, A3, 6); } d.y = rnd(-40, 0); d.x = rnd(0, VW + 60); } }
    const target = h.st === 'sit' ? 0 : Math.max(0, Math.min(W - VW, h.x - VW / 2 + h.face * 34)); S.cam += (target - S.cam) * .055;
    if (Math.abs(target - S.cam) < .4) S.cam = target;
    // póza: 12-15 obrázků za sekundu, svět kolem běží na 60
    const q8 = v => Math.floor((v % 1) * 12) / 12;
    let q;
    if (h.st === 'sit') q = POSES.sit(t); else if (h.st === 'getup') { const e = Math.min(1, h.t / .55); q = blend(POSES.sit(0), POSES.land(), Math.min(1, e * 2)); if (e > .5) q = blend(POSES.land(), POSES.idle(0), e * 2 - 1); }
    else if (h.atk >= 0) q = h.atk < 7 ? POSES.windup() : h.atk < 15 ? POSES.hit() : POSES.recover();
    else if (!h.ground) q = h.vy < 0 ? POSES.up() : POSES.down();
    else if (h.land > 3 && sp < 1.4) q = POSES.land();
    else if (sp > .25) q = !dir && run ? POSES.skid() : run ? POSES.run(q8(h.p)) : POSES.walk(q8(h.p));
    else q = h.warm > 25 ? POSES.warm(Math.floor(t * 12) / 12) : POSES.idle(Math.floor(t * 8) / 8);
    const snap = h.atk >= 0 || h.st === 'getup' ? .7 : sp > .25 && h.ground ? 1 : .4; h.pose = blend(h.pose, q, snap);
    h.draw = drawHero(h.pose, { blink: (t % 3.4) < .12, smear: h.atk >= 7 && h.atk < 11 });
    // červená nit
    thread[0].x = h.x + h.draw.wrist[0] * h.face; thread[0].y = h.y + h.draw.wrist[1];
    for (let i = 1; i < thread.length; i++) { const a = thread[i], nx = a.x + (a.x - a.px) * .9 + Math.sin(t * 3 + i) * .02 - (S.rain ? .01 : 0), ny = a.y + (a.y - a.py) * .9 + .09; a.px = a.x; a.py = a.y; a.x = nx; a.y = Math.min(ny, h.y >= G - 1 ? G + 1 : 999); }
    for (let n = 0; n < 4; n++) for (let i = 1; i < thread.length; i++) { const a = thread[i - 1], b = thread[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 2.2) / d; if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; } }
  }

  const rows = (a, x, y, map, flip) => { a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) put(x + (flip ? r.length - 1 - i : i), y + j, c); } }); };
  function put(x, y, c, d = 1) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) { const i = y * VW + x; fb.d[i] = c; depth[i] = d; } }
  const box = (x, y, w, hh, c, d) => { for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c, d); };
  const seg = (x0, y0, x1, y1, c, d) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, d); };

  function render() {
    const t = S.t, sh = S.shake > .5 ? Math.round(Math.sin(t * 90) * S.shake) : 0, cam = Math.round(S.cam) + sh, night = S.mood === 'noc';
    // obloha: ploché pásy s roztřepeným okrajem
    const sky = SKY[S.mood], cl = CLOUD[S.mood];
    for (let x = 0; x < VW; x++) {
      const wob = Math.sin((x + cam * .03) * .021) * 7 + Math.sin(x * .06 + 2) * 2.5, X = x + cam * .05 + t * 1.6;
      for (let y = 0, i = x; y < VH; y++, i += VW) { fb.d[i] = sky[Math.max(0, Math.min(5, (y + wob) / 37 | 0))]; depth[i] = 3; }
      for (let n = 0; n < 3; n++) { const cy = 34 + n * 33, e = Math.sin(X * (.013 + n * .004) + n * 2.1) * 9 + Math.sin(X * .05 + n) * 3.5 + Math.sin(X * .13) * 1.5 - 5; if (e > 0) for (let y = Math.ceil(cy - e); y < cy + 2 + e * .25; y++) fb.d[y * VW + x] = y < cy - e + 2 ? (night ? A2 : B5) : cl[n === 2 ? 1 : 0]; }
    }
    if (night) for (let n = 0; n < 40; n++) { const x = (n * 97 + 13) % VW, y = (n * 53) % 100; if ((t * 2 + n) % 9 > .4) put(x, y, n % 5 ? A3 : B5, 3); }
    ribs.blit(fb, -Math.round(cam * .22) - 40, 0, false, 2, depth);
    roofsA.blit(fb, -Math.round(cam * .3), 0, false, 2, depth); roofsB.blit(fb, -Math.round(cam * .5), 0, false, 2, depth);
    // cvičiště za plotem
    const wx = x => x - cam;
    if (cam > 380) {
      box(wx(866), 180, 130, 4, W2); box(wx(866), 180, 130, 1, W4);
      const look = h.x > 860 ? (h.x > 905 ? 1 : -1) : 0;
      const b1 = drawBrawler(Math.floor(t * 12) / 12 * .9, 0); b1.buf.blit(fb, wx(888) - OX, 181 - OY, false, 1, depth);
      const sway = b1.punch * 3; box(wx(913) + sway, 146, 6, 36, W3); box(wx(911) + sway, 148, 10, 13, B2); box(wx(911) + sway, 151, 10, 1, B1); box(wx(911) + sway, 156, 10, 1, B1);
box(wx(978), 158, 9, 26, W2); box(wx(978), 158, 3, 26, W4); box(wx(977), 157, 11, 2, W5); box(wx(1088), 158, 9, 58, W2); box(wx(1088), 158, 3, 58, W4); box(wx(1087), 157, 11, 2, W5);
      drawVrana(crow, t, h.x > vrana.x ? 1 : -1, vrana.air > 0); crow.blit(fb, Math.round(wx(vrana.x)) - 20, Math.round(vrana.y) - 26, h.x < vrana.x, 1, depth);
      for (let i = 0; i < 26; i++) { const o = Math.sin(t * 3 - i * .28) * i * .12; for (let j = 0; j < 15 - (i > 18 ? (i % 4) * 2 : 0); j++) put(wx(1062) + 5 + i, 134 + j + o, j < 2 ? V5 : (i + j) % 11 < 2 ? V3 : V4); }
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
    // hrdina
    if (h.draw) { h.draw.buf.blit(fb, Math.round(wx(h.x)) - (h.face > 0 ? OX : 63 - OX), Math.round(h.y) - OY + 1, h.face < 0, 1, depth); for (let i = 1; i < thread.length; i++) seg(wx(thread[i - 1].x), thread[i - 1].y, wx(thread[i].x), thread[i].y, R3); }
    for (const q of parts) { put(wx(q.x), q.y, q.c); if (q.g > .1 && q.vy > 1) put(wx(q.x), q.y - 1, q.c); if (q.g < 0 && q.c !== F3) box(wx(q.x) - 2, q.y, 3 + (110 - q.life) / 18, 3, q.c, 2); }

    // světlo: barvy přeskakují po paletě, nic se nemíchá
    const fl = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 2 : 0, L = [];
    for (const l of lanterns) L.push({ x: l.sx, y: l.sy, r: night ? l.r : 20 }); L.push({ x: wx(665), y: 196, r: (night ? 78 : 56) + fl });
    for (const w of windows) if ((w.lit || w.peek > .3) && !w.shut) L.push({ x: wx(w.x), y: w.y + 14, r: night ? 34 : 19 });
    lightLevels(lvl, VW, VH, L.filter(l => l.x > -90 && l.x < VW + 90), shade.map(([x, y, w, hh]) => [Math.round(wx(x)), y, w, hh]));
    const A = MOODS[S.from], B = MOODS[S.mood];
    for (let i = 0; i < fin.length; i++) {
      const c = fb.d[i]; if (c === WATER_PX) { fin[i] = c; continue; }
      const M = S.fade < 1 && (bayer[(i / VW & 3) * 4 + (i % VW & 3)] + .5) / 16 > S.fade ? A : B, d = depth[i];
      fin[i] = d === 1 ? M.levels[lvl[i]][c] : d === 2 ? M.far[c] : c;
    }
    // kaluže: svět vzhůru nohama, rozčeřený kroky
    RB.fill(0, G * VW);
    for (const r of ripples) for (let y = Math.max(G, r.y - 6 | 0); y < Math.min(VH, r.y + 7); y++) for (let x = Math.max(0, r.x - cam - 15 | 0); x < Math.min(VW, r.x - cam + 16); x++) { const d = Math.hypot(x + cam - r.x, (y - r.y) * 2.4) - r.r; if (Math.abs(d) < .7 && r.r < 9) RB[y * VW + x] = 9; else if (Math.abs(d) < 3 && RB[y * VW + x] !== 9) RB[y * VW + x] = d < 0 ? 2 : -2; }
    for (let y = G; y < VH; y++) for (let x = 0; x < VW; x++) {
      const i = y * VW + x; if (fin[i] !== WATER_PX) continue;
      const rb = RB[i], ring = rb === 9, ox = Math.round(Math.sin(y * .8 + t * 2.2) * .7) + (ring ? 0 : rb);
      const sx = Math.max(0, Math.min(VW - 1, x + ox)), sy = Math.max(0, G - 1 - Math.round((y - G - 2) * 1.7)), c = fin[sy * VW + sx];
      fin[i] = ring && c !== WATER_PX ? (night ? A2 : A3) : WATER[c];
    }
    if (S.rain) for (const d of rain) for (let j = 0; j < 7; j++) { const x = d.x + j * .22 | 0, y = d.y - j | 0; if (x >= 0 && x < VW && y >= 0 && y < VH) fin[y * VW + x] = night ? A2 : j < 2 ? A4 : A3; }
    const fx = -Math.round(cam * 1.35); for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const X = x - fx; if (X < 1700) { const c = front.d[y * 1700 + X]; if (c) fin[y * VW + x] = night ? P1 : c; } }
    for (let i = 0; i < fin.length; i++) out32[i] = U32[fin[i]] || U32[1];
    ctx.putImageData(img, 0, 0);
  }

  // první záběr
  h.draw = drawHero(h.pose);
  return { S, h, cloth, step, render, setMood(m) { if (m !== S.mood) { S.from = S.mood; S.mood = m; S.fade = 0; } } };
}
