// Diváci Ohrady. Každý typ má vlastní siluetu, výšku a způsob, jak fandí. Bez obrysu: ten patří jen bojovníkům.
// Kreslí se do Pix v souřadnicích obrazovky. Póza se mění 12x za sekundu.
import { C } from '../palette.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, A3 } = C;
const G = 224, SPREAD = 380;                 // rychlost, jakou se reakce šíří davem (px/s)

// typ, poloha ve světě, výška ramen nad zemí
const FRONT = [['reznik', 318], ['kluk', 343], ['zena', 366], ['dlouhan', 392], ['babka', 416], ['otec', 446], ['pijak', 512], ['kluk', 536], ['strazny', 556], ['zena', 582], ['babka', 606], ['kovar', 632], ['dlouhan', 690], ['reznik', 716]];
const REAR = [['dlouhan', 330], ['zena', 354], ['pijak', 379], ['strazny', 404], ['reznik', 462], ['zena', 486], ['kovar', 526], ['dlouhan', 570], ['otec', 596], ['pijak', 646], ['zena', 672], ['strazny', 702]];
export const COATS = [[V2, V3, V4], [P3, P4, P5], [P2, A1, A2], [W2, W3, W4], [V1, V2, V3], [W1, W2, W3], [P3, B1, B2]];
export const HAIRS = [P2, W1, W4, W3, B1, W2];
export const SKIN = [[P3, W2, W3], [S1, S2, S3]];

/** Jak moc je divák zrovna strhnutý vlnou po ráně: 0 až 1. */
function shock(waves, wx, t) {
  let best = 0, dir = 0;
  for (const w of waves) { const age = t - w.t - Math.abs(wx - w.x) / SPREAD; if (age > 0 && age < .62) { const v = Math.sin(Math.min(1, age / .62 * 1.6) * Math.PI * .5) * (1 - age / .62) * 1.5 * w.power; if (v > best) { best = v; dir = Math.sign(wx - w.x) || 1; } } }
  return [Math.min(1, best), dir];
}
export function arm(p, x0, y0, x1, y1, [d, m], skin, bend = 0) {
  const ex = (x0 + x1) / 2 + bend, ey = (y0 + y1) / 2 + Math.abs(bend) * .6;
  p.limb(x0, y0, ex, ey, 2.3, 2, d); p.limb(ex, ey, x1, y1, 1.9, 1.5, m); p.disc(x1, y1, 1.8, skin[2]); p.px(x1, y1 + 1, skin[1]);
}
function torso(p, x, y, w, [d, m, l], lean = 0) { // ramena y, dolů až za plot
  p.poly([[x - w + 2 + lean, y], [x + w - 2 + lean, y], [x + w, y + 5], [x + w + 1, y + 34], [x - w - 1, y + 34], [x - w, y + 5]], m);
  for (let j = 1; j < 34; j++) { const a = Math.round(x + w - 2 + (j < 5 ? lean : 0)); p.over(a, y + j, d); p.over(a - 1, y + j, d); if (j < 16) p.over(x - w + 2 + (j < 5 ? lean : 0), y + j, l); }
}
export function head(p, x, y, r, skin, look, { blink, mouth, brow } = {}) { // střed hlavy; o má kulatý tvar, ne čtverec
  p.disc(x, y, r, skin[1]); p.disc(x - .6, y - .6, r - 1, skin[2]);
  p.rect(x + look * (r - .5), y, 1, 2, skin[2]); p.px(x - look * (r - 1.5), y + 1, skin[0]);             // nos a ucho
  const e = Math.round(x + look * 1.4);
  if (!blink) { p.px(e - 1, y - 1, P1); p.px(e + 2, y - 1, P1); }
  if (brow) { p.px(e - 1, y - 3, P2); p.px(e + 2, y - 3, P2); }
  if (mouth === 'open') p.rect(e, y + 2, 2, 2, P1); else if (mouth === 'yawn') p.rect(e, y + 1, 2, 3, P1); else if (mouth === 'grin') p.rect(e - 1, y + 2, 3, 1, B4); else p.rect(e, y + 2, 2, 1, skin[0]);
}

/* a = { x, y ramena, look, cheer 0..1, beat -1..1, tense, bored, hit 0..1, n, coat, hair, skin, face, t } */
const KIND = {
  reznik(p, a) { // široký, holá hlava, zástěra, knír
    const { x, y } = a; torso(p, x, y, 12, [W1, W3, W4]); p.poly([[x - 6, y + 5], [x + 6, y + 5], [x + 7, y + 34], [x - 7, y + 34]], B3); p.line(x - 6, y + 5, x - 4, y, B2); p.line(x + 6, y + 5, x + 4, y, B2); for (const [i, j] of [[-3, 9], [1, 12], [3, 8]]) p.rect(x + i, y + j, 2, 1, S1);
    p.rect(x - 4, y - 2, 9, 4, a.skin[1]); head(p, x, y - 7, 6, a.skin, a.look, a.face); p.rect(x + a.look - 3, y - 6, 7, 2, W1); p.px(x + a.look - 4, y - 5, W1); p.px(x + a.look + 4, y - 5, W1);
    if (a.cheer) for (const s of [-1, 1]) arm(p, x + s * 11, y + 4, x + s * (12 - a.cheer * 2), y - 4 - a.cheer * (9 + s * a.beat * 4), a.skin, a.skin, s * 3);
    else { p.limb(x - 11, y + 5, x + 4, y + 13, 3, 2.4, a.skin[1]); p.limb(x + 11, y + 5, x - 3, y + 12, 3, 2.4, a.skin[2]); } // založené ruce
  },
  babka(p, a) { // malá, shrbená, šátek, vařečka
    const { x, look } = a, y = a.y + 4, hx = x + look * 3; torso(p, x, y, 8, a.coat, look * 2); p.poly([[x - 8, y + 3], [hx, y - 3], [x + 8, y + 3], [x, y + 13]], a.coat[0]);
    p.disc(hx, y - 6, 6, a.scarf[1]); head(p, hx + look, y - 5, 4, a.skin, look, a.face); p.poly([[hx - 6, y - 6], [hx, y - 13], [hx + 6, y - 6], [hx + 4, y - 8], [hx - 4, y - 8]], a.scarf[2]); p.disc(hx + look * 2, y, 1.4, a.scarf[1]);
    if (a.cheer) { const u = 6 + a.beat * 4; arm(p, x + look * 7, y + 4, x + look * 10, y - u, a.coat, a.skin, look * 2); p.line(x + look * 10, y - u, x + look * (12 + a.beat * 2), y - u - 9, W4); p.disc(x + look * (12 + a.beat * 2), y - u - 10, 2, W5); }
    else { p.poly([[x - look * 12 - 5, y + 6], [x - look * 12 + 5, y + 6], [x - look * 12 + 4, y + 12], [x - look * 12 - 4, y + 12]], W4); p.line(x - look * 12 - 5, y + 6, x - look * 12 + 5, y + 6, W5); p.disc(x - look * 12, y + 4, 2, V5); }
  },
  dlouhan(p, a) { // o hlavu vyšší, krk, vysoký klobouk; po ráně mu nadskočí
    const { x } = a, y = a.y - 5, up = a.hit * 6; torso(p, x, y, 6, a.coat); p.rect(x - 1, y - 4, 3, 5, a.skin[1]); head(p, x, y - 8, 4.4, a.skin, a.look, a.face);
    p.rect(x - 7, y - 13 - up, 15, 2, P2); p.rect(x - 4, y - 21 - up, 9, 8, P3); p.rect(x - 4, y - 21 - up, 2, 8, P4); p.rect(x - 4, y - 15 - up, 9, 2, a.scarf[1]);
    if (a.cheer) arm(p, x + a.look * 5, y + 3, x + a.look * 9, y - 12 - a.beat * 5, a.coat, a.skin, a.look * 3); else arm(p, x + a.look * 5, y + 3, x + a.look * 2, y + 11, a.coat, a.skin, a.look * 3);
  },
  otec(p, a) { // dítě na ramenou mává praporkem
    const { x, y } = a; torso(p, x, y, 9, a.coat); head(p, x, y - 6, 5, a.skin, a.look, a.face); p.poly([[x - 5, y - 6], [x + 5, y - 6], [x + 3, y + 1], [x - 3, y + 1]], a.hair); p.rect(x + a.look * 1.4 - 1, y - 4, 3, 1, a.skin[0]);
    for (const s of [-1, 1]) { p.limb(x + s * 4, y - 11, x + s * 5, y - 1, 2, 1.6, V3); p.rect(x + s * 5 - 1, y - 1, 3, 2, W2); }
    const by = y - 13 - a.cheer * Math.max(0, a.beat) * 3; torso2(p, x, by, W5, W4); head(p, x, by - 9, 4.2, [S1, S2, S3], a.look, a.face); p.rect(x - 4, by - 14, 9, 3, W3); p.px(x + a.look * 4, by - 11, W3);
    const w = a.cheer ? a.beat * 5 : 1, fx = x + 8 + w; p.limb(x + 3, by - 4, x + 7, by - 8, 1.4, 1.2, W4); p.line(x + 7, by - 5, fx, by - 21, W2);
    for (let i = 0; i < 9; i++) { const o = Math.sin(a.t * 7 - i * .7) * i * .16, hh = 6 - i * .55; for (let j = 0; j < hh; j++) p.px(fx + 1 + i, by - 21 + i * .28 + j + o, j < 1 ? V6 : V4); }
  },
  kluk(p, a) { // visí na plotě, vidět je jen čepice a oči; když je co vidět, vyleze
    const { x } = a, y = a.y + 13 - a.cheer * 6 - a.tense * 3 - a.hit * 3; torso(p, x, y, 6, a.coat); head(p, x, y - 6, 4.6, [S1, S2, S3], a.look, a.face);
    p.poly([[x - 5, y - 7], [x - 4, y - 11], [x + 4, y - 11], [x + 5, y - 7]], a.scarf[1]); p.rect(x + (a.look > 0 ? 2 : -7), y - 8, 6, 1, a.scarf[0]); p.px(x, y - 12, a.scarf[2]);
    if (a.cheer > .5 && a.beat > 0) arm(p, x + 5, y + 2, x + 8, y - 8 - a.beat * 3, a.coat, [S1, S2, S3]); else for (const s of [-1, 1]) p.disc(x + s * 7, y + 1, 1.8, S3);
  },
  zena(p, a) { // dlouhé vlasy, tleská
    const { x, y, look } = a; p.poly([[x - 6, y - 8], [x + 6, y - 8], [x + 7 - look, y + 7], [x - 7 - look, y + 7]], a.hair); torso(p, x, y + 1, 7, a.coat); p.poly([[x - 3, y + 1], [x + 3, y + 1], [x, y + 6]], a.skin[2]);
    p.disc(x, y - 7, 5.6, a.hair); head(p, x + look, y - 6, 4.4, a.skin, look, a.face); p.poly([[x - 6, y - 6], [x - 4, y - 12], [x + 4, y - 12], [x + 6, y - 6], [x + look * 2, y - 9]], a.hair); p.line(x - 6 - look, y - 2, x - 6 - look, y + 6, a.hair, 2);
    const g = a.cheer ? 1 + Math.abs(a.beat) * 4 : 1, hy = y + 6 - a.cheer * 6; if (a.tense || a.hit > .5) { for (const s of [-1, 1]) arm(p, x + s * 6, y + 5, x + look + s * 2, y - 2, a.coat, a.skin, s * 2); } else for (const s of [-1, 1]) arm(p, x + s * 6, y + 5, x + look * 2 + s * g, hy, a.coat, a.skin, s * 3);
  },
  pijak(p, a) { // korbel, červený nos, kymácí se
    const { y, look } = a, x = a.x + Math.sin(a.t * 1.3 + a.n) * 1.6; torso(p, x, y, 10, a.coat); head(p, x, y - 6, 5.4, a.skin, look, a.face); p.disc(x + look * 5, y - 5, 1.3, S2); p.poly([[x - 6, y - 7], [x - 5, y - 12], [x + 5, y - 12], [x + 6, y - 7], [x + 1, y - 9]], a.hair); p.rect(x - 3, y - 2, 7, 3, a.hair);
    const mx = x + look * (11 - a.cheer), my = y + 3 - a.cheer * (13 + a.beat * 4); arm(p, x + look * 9, y + 5, mx, my, a.coat, a.skin, look * 2); p.rect(mx - 3, my - 5, 7, 7, W3); p.rect(mx - 3, my - 5, 2, 7, W4); p.rect(mx - 3, my - 3, 7, 1, B1); p.rect(mx - 3, my - 7, 7, 2, B5); if (a.cheer && a.beat > .3) { p.px(mx - 4, my - 9, B4); p.px(mx + 5, my - 10, B4); }
  },
  strazny(p, a) { // klobouková přilba a kopí, jediný, kdo nefandí
    const { x, y, look } = a, sx = x - 10; p.line(sx, y - 34, sx, y + 30, W2, 2); p.poly([[sx - 2, y - 33], [sx + .5, y - 43], [sx + 4, y - 33]], B2); p.line(sx, y - 41, sx, y - 34, B4); p.rect(sx - 1, y - 33, 4, 2, W4);
    torso(p, x, y, 9, [P2, A1, A2]); p.rect(x - 9, y, 7, 5, B1); p.rect(x + 3, y, 7, 5, B1); p.rect(x - 9, y, 7, 1, B3); p.rect(x + 3, y, 7, 1, B2);
    head(p, x, y - 6, 4.8, a.skin, look, { ...a.face, mouth: a.hit > .4 ? 'open' : '' }); p.rect(x - 8, y - 10, 17, 2, B1); p.rect(x - 8, y - 10, 9, 1, B3); p.poly([[x - 5, y - 10], [x - 3, y - 15], [x + 3, y - 15], [x + 6, y - 10]], B1); p.line(x - 4, y - 11, x - 2, y - 14, B3); p.disc(sx + 1, y + 4, 2, a.skin[2]);
  },
  kovar(p, a) { // plnovous, svalnaté ruce, zatíná pěst
    const { x, y, look } = a; torso(p, x, y, 11, [P2, P3, P4]); p.rect(x - 5, y + 3, 11, 30, W2); p.rect(x - 5, y + 3, 1, 30, W3); head(p, x, y - 7, 5.6, a.skin, look, { ...a.face, brow: 1 }); p.poly([[x - 6, y - 6], [x + 6, y - 6], [x + 4, y + 4], [x, y + 7], [x - 4, y + 4]], a.hair); p.rect(x + look - 1, y - 5, 4, 1, a.skin[0]); p.rect(x - 5, y - 13, 11, 3, a.hair); p.rect(x - 6, y - 10, 13, 1, W4);
    const f = a.cheer ? 12 + a.beat * 5 : -5; arm(p, x + look * 11, y + 4, x + look * 13, y - f, a.skin, a.skin, look * 4); arm(p, x - look * 11, y + 4, x - look * 7, y + 13, a.skin, a.skin, -look * 3);
  },
};
function torso2(p, x, y, l, m) { p.poly([[x - 4, y - 5], [x + 4, y - 5], [x + 5, y + 3], [x - 5, y + 3]], m); p.line(x - 4, y - 4, x - 4, y + 2, l); }

function row(p, list, lift, seed, cam, t, mood, focus, { waves = [], calm = false } = {}) {
  const q = Math.floor(t * 12) / 12;
  list.forEach(([kind, wx], i) => {
    const X = wx - cam; if (X < -24 || X > p.w + 24) return;
    const n = i * 7 + seed, own = (n * 37 % 10) / 10, [hit, dir] = shock(waves, wx, t), beat = Math.sin(q * (7 + own * 3) + n * 2.1);
    const cheer = mood === 'jasot' ? 1 : hit > .55 && own > .3 ? .8 : 0, bored = mood === 'nuda' && own > .35, tense = mood === 'napeti' ? 1 : 0;
    const away = bored ? Math.sin(q * .5 + n) > 0 : mood === 'klid' && Math.sin(q * .37 + n * 1.7) > .72;      // v klidu si povídají se sousedem
    const look = (focus > wx ? 1 : -1) * (away ? -1 : 1), hop = (calm ? .4 : 1) * (cheer && kind !== 'strazny' ? Math.max(0, beat) * 4 : 0) + hit * 3;
    const breath = Math.sin(q * 1.8 + n) > .5 ? 1 : 0, blink = (t + own * 9) % 3.3 < .12;
    KIND[kind](p, { x: Math.round(X + (tense ? (focus > wx ? 2 : -2) : 0) + dir * hit * 2), y: Math.round(G - lift - hop - breath + (n * 5 % 5) + (bored ? 2 : 0)), look, cheer, beat, tense, bored, hit, n, t: q,
      coat: COATS[(i * 5 + seed) % COATS.length], scarf: COATS[(i * 5 + seed + 3) % COATS.length], hair: HAIRS[n * 5 % HAIRS.length], skin: SKIN[n % 5 === 3 ? 0 : 1],
      face: { blink, mouth: cheer || hit > .3 ? 'open' : bored && (q + own * 7) % 5 < .8 ? 'yawn' : mood === 'klid' && away && beat > 0 ? 'grin' : '' } });
  });
}
/** Přední řada. waves = [{ x, t, power }] rány, na které dav reaguje, viz crowdWave. */
export function drawCrowd(p, cam, t, mood = 'klid', focus = 480, o) { row(p, FRONT, 50, 0, cam, t, mood, focus, o); }
/** Zadní řada na vyšším stupni. Patří do vrstvy LAYER.MID, ať zůstane tmavší a matnější. */
export function drawCrowdRear(p, cam, t, mood = 'klid', focus = 480, o) { row(p, REAR, 66, 3, cam, t, mood, focus, o); }
/** Přidá ránu na místě x. Reakce se od něj šíří do stran. */
export function crowdWave(waves, x, t, power = 1) { waves.push({ x, t, power }); while (waves.length > 5 || waves.length && t - waves[0].t > 2.2) waves.shift(); }

// Popředí: špičky kůlů a lidé zády k nám na spodním okraji. Jen tmavé siluety, nikdy výš než 250, takže nezakryjí nohy.
const NEAR = [34, 78, 168, 250, 292, 402, 446, 566, 668, 706, 818, 912, 954, 1060];
export function drawCrowdNear(put, cam, t, mood, { waves = [], calm = false } = {}) {
  const shift = Math.round(cam * (calm ? 1 : 1.3)), q = Math.floor(t * 12) / 12;
  NEAR.forEach((nx, n) => {
    const x = nx - shift; if (x < -30 || x > 511) return;
    const [hit] = shock(waves, x + cam, t), jump = (mood === 'jasot' ? Math.max(0, Math.sin(q * 8 + n * 2.4)) * 3 : 0) + hit * 2, y = Math.round(261 + n * 5 % 3 - jump * (calm ? .4 : 1)), hat = n % 4, tilt = Math.round(Math.sin(q * .6 + n * 2) * 1.4);
    const dot = (i, j, c) => { if (y + j >= 250) put(x + i, y + j, c); };
    for (let j = 5; j < 22; j++) { const half = Math.min(17, 8 + (j - 5) * 3.2); for (let i = -Math.round(half); i <= half; i++) dot(i, j, j === 5 || i < -half + 1.5 ? P3 : P2); }         // ramena
    for (let j = -7; j < 7; j++) { const half = Math.sqrt(52 - j * j); for (let i = Math.ceil(-half); i <= half; i++) dot(i + tilt, j, i < -half + 1.6 || j < -6 ? P4 : j > 3 ? P2 : P1); } // hlava a krk
    if (hat === 1) { for (let i = -12; i <= 12; i++) { dot(i + tilt, -2, i < 0 ? P4 : P3); dot(i + tilt, -1, P2); } }
    if (hat === 2) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 11) dot(i + tilt, j - 8, i + j < -2 ? P4 : P1);
    if (hat === 3) for (let j = 0; j < 10; j++) { dot(-6 + tilt + (j >> 2), 3 + j, P1); dot(6 + tilt - (j >> 2), 3 + j, P1); }
  });
  for (let k = Math.floor(shift / 11); k * 11 - shift < 481; k++) { // kůly
    const h = 5 + (k * 37 % 7 + 7) % 7, x = k * 11 - shift; for (let j = 0; j < h; j++) { const cut = j < 4 ? 4 - j : 0; for (let i = cut; i < 9 - cut * .6; i++) put(x + i, 271 - h + j, i <= cut ? P3 : P1); }
  }
}
