// Podbrodí: klenby pod mosty, voda, lampiony a dům se sedmi světly. Slunce sem nechodí, svítí tu jen lidé.
import { Pix, rng } from '../../pix.js';
import { TONES } from '../../cloth.js';
import { barrel, crate } from '../paint.js';
import { A1, A2, A3, A4, B1, B2, B3, B4, F2, F3, F4, G, P1, P2, P3, P4, P5, ROCK, S1, S2, S3, V1, V2, V3, V4, W1, W2, W3, W4, W5, arch, ashlar, canvas, cornice, gateDoor, house, ivy, lampPost, moss, pavement, sack, stairsDown, wallStone, walks } from './kit.js';
export const SEVEN = 1000, RING = [430, 690];
const LANTERNS = [[330, 96], [520, 88], [600, 96], [760, 90], [860, 100], [1180, 92], [1300, 100], [1420, 118], [1620, 96], [1700, 104]];
export default function podbrodi(place) {
  const w = place.width, p = canvas(w), near = canvas(w), t = ROCK.tmava, m = ROCK.mech, r = rng(44);
  // strop: klenby mostů nesou město, mezi nimi pilíře
  for (let a = 0; a < w; a += 384) { const x = a + 192; ashlar(p, a, 0, a + 384, 74, t, a + 5, 11, 26); for (let y = 0; y < 90; y++) for (let i = -170; i < 170; i++) { const e = (i / 170) ** 2 + ((y - 92) / 62) ** 2; if (e < 1) p.px(x + i, y, 0); } for (let k = 0; k <= 200; k++) { const an = Math.PI * (1 + k / 200), c = Math.cos(an), s = Math.sin(an); for (let j = 0; j < 9; j++) p.px(x + c * (170 + j), 92 + s * (62 + j), k % 10 === 0 ? P1 : j > 7 ? P2 : c < 0 ? B2 : P5); }
    ashlar(p, a - 22, 74, a + 22, G, t, a + 9, 12, 22); p.rect(a - 22, 74, 3, 150, B1); p.rect(a + 19, 74, 3, 150, P1); cornice(p, a - 28, a + 28, 86, ROCK.zed, 5); p.rect(a - 28, G - 12, 56, 12, P4); p.rect(a - 28, G - 12, 56, 1, B2); moss(p, a - 24, G - 14, 46, a); ivy(p, a + (a ? 12 : 26), G, 50, 10, a + 3); for (let i = 0; i < 9; i++) { const X = x - 150 + r() * 300, L = 6 + r() * 16; p.line(X, 38 + Math.abs(X - x) * .16, X, 38 + Math.abs(X - x) * .16 + L, V2); p.px(X, 38 + Math.abs(X - x) * .16 + L, V4); } }
  // zadní zeď se stokami a okny bez skel
  const back = new Pix(1700, 270); wallStone(back, 0, 1700, 0, 226, [P1, P1, P2, P3], 9, .7); for (let x = 90; x < 1700; x += 210) { arch(back, x, 58, 74, [P1, P2, P3, P3, P4], () => P1, 214); for (let j = 0; j < 9; j++) back.rect(x - 28, 206 + j, 57, 1, j & 1 ? A1 : P1); const X = x + 96; back.rect(X, 120, 16, 20, P1); back.rect(X + 1, 121, 14, 18, x % 4 ? P2 : F2); back.rect(X + 7, 121, 1, 18, P1); back.rect(X, 129, 16, 1, P1); back.rect(X - 2, 140, 20, 2, P4); }
  stairsDown(p, 96, t); stairsDown(p, 1824, t);
  for (const [x, y] of [[212, G - 16], [229, G - 16], [220, G - 32]]) crate(p, x, y); p.rect(210, 184, 46, 8, W3); p.rect(210, 184, 46, 1, W5); p.rect(210, 191, 46, 1, P1);
  // plácek: provaz na kůlech, kruh z křídy, sudy kolem
  for (const x of [RING[0] - 6, RING[1] + 2]) { p.rect(x, 176, 6, 48, W3); p.rect(x, 176, 2, 48, W5); p.rect(x - 1, 184, 8, 3, S2); p.rect(x - 1, 200, 8, 3, S2); } for (const y of [186, 201]) for (let x = RING[0]; x < RING[1] + 4; x++) p.px(x, y + Math.sin((x - RING[0]) / 260 * Math.PI) * 4, x % 5 ? W4 : W2);
  house(p, 470, { bays: 4, style: 'prkna', stone: 'svestka', ground: ['okno', 'prazdno', 'dvere', 'okno'], roofH: 35, roofKind: 'doskova', seed: 71, glass: 1, shutter: 3, doorKind: 1 });
  boat(p, 730, 800); 
  // Dům Sedmi: dva trupy lodí na sobě a sedm světel, jedno pro každého pána
  seven(p); for (const [x, y] of [[1082, G - 24], [1104, G - 24]]) barrel(p, x, y); p.rect(1080, 186, 46, 14, W2); p.rect(1080, 186, 46, 1, W4); p.disc(1092, 192, 4, W4); p.disc(1112, 192, 4, W4); p.disc(1092, 192, 2, W1); p.disc(1112, 192, 2, W1);
  house(p, 1170, { bays: 4, style: 'hrazdeny', wall: 'ruze', stone: 'svestka', ground: ['okno', 'dvere', 'okno', 'prazdno'], roofH: 42, roofKind: 'doskova', seed: 19, glass: 1, shutter: 3, lean: -3, doorKind: 1 });
  // temný kout: průrva mezi pilíři, plachta místo dveří
  ashlar(p, 1384, 108, 1510, G, t, 12, 11, 22); arch(p, 1480, 46, 88, [P1, P2, P3, P4, P5], () => P1); p.poly([[1458, 142], [1482, 136], [1478, 180], [1470, 214], [1458, 222]], P2); p.line(1482, 138, 1470, 214, P4); p.line(1468, 142, 1462, 218, P1); p.rect(1400, 150, 34, 24, W2); for (let i = 0; i < 4; i++) p.rect(1403 + i * 8, 153, 6, 18, i === 2 ? P2 : W3); for (const [x, y] of [[1446, 132], [1512, 128]]) { p.line(x, y, x, y + 14, W4); p.disc(x, y + 17, 3, B3); p.px(x - 1, y + 16, P1); p.px(x + 1, y + 16, P1); }
  sack(p, 1514, G, W4, W2); sack(p, 1534, G, W3, W1); sack(p, 1524, G - 13, W4, W2); p.rect(1512, 184, 44, 3, W3); p.rect(1512, 184, 44, 1, W5); p.rect(1516, 187, 3, 37, W1); p.rect(1548, 187, 3, 37, W1);
  house(p, 1594, { bays: 3, style: 'prkna', stone: 'svestka', ground: ['okno', 'okno', 'dvere'], roofH: 42, roofKind: 'doskova', seed: 88, glass: 1, shutter: 0, lean: 4, doorKind: 1 });
  for (const l of place.ledges.filter(l => l.id.startsWith('lano'))) { p.line(l.x0, l.y, l.x0 - 6, 60, B1); p.line(l.x1, l.y, l.x1 + 6, 60, B1); } walks(p, place.ledges.filter(l => l.id.startsWith('lano')));
  const lamps = [[190, 158], [400, 158], [714, 160], [880, 160], [1140, 158], [1360, 160], [1584, 158], [1760, 158]]; for (const q of lamps) lampPost(p, ...q);
  return { layers: [{ pix: back, k: .62, x: -20, depth: 'NEAR' }], main: p, near, lamps, void: P1, deep: 244, ground: pavement(w, 57, [P1, P2, P3, P4, B1], { moat: 244, puddles: [[340, 234, 60, 5], [900, 235, 70, 5], [1300, 234, 60, 5]], big: 8 }), signs: [{ x: 640, y: 150, icon: 'dzban' }], cats: [[1240, 82], [1536, 184]], dogs: [[1340, G]], doves: [],
    laundry: [{ from: 1240, to: 1348, y: 134, items: [['kosile', 1262, TONES.mech], ['ponozka', 1296, TONES.platno], ['kalhoty', 1312, TONES.vino]] }],
    walkers: { usvit: [['kapuce', 5], ['nosic', 4]], den: [['kapuce', 5], ['nosic', 7], ['hul', 12], ['zoldak', 8], ['kapuce', 14]], vecer: [['kapuce', 5], ['zoldak', 8], ['nosic', 7], ['kupec', 2], ['kapuce', 14], ['zoldak', 3]], noc: [['kapuce', 5], ['zoldak', 8], ['kapuce', 14], ['pani', 9]] },
    chats: [[640, 'zoldak', 4, -1, 'den'], [614, 'nosic', 9, 1, 'den'], [930, 'kapuce', 2, 1, 'vecer'], [952, 'kupec', 9, -1, 'vecer'], [1250, 'hul', 7, 1, 'den'], [1274, 'kosik', 3, -1, 'den']], shade: [[0, 0, w, 226]], life };
}
function boat(p, a, b) { p.poly([[a - 8, 186], [b + 10, 184], [b - 2, 208], [a + 8, 208]], W3); for (let y = 190; y < 208; y += 5) p.line(a - 6 + (y - 186) * .7, y, b + 8 - (y - 184) * .6, y - 1, W1); p.line(a - 8, 185, b + 10, 183, W5, 2); for (const x of [a + 8, b - 14]) { p.rect(x, 206, 5, 18, W2); p.line(x + 2, 208, x - 6, 223, W2, 2); } p.line(a + 20, 184, b + 22, 152, W4, 2); p.rect(a + 2, 192, 12, 6, A2); p.rect(a + 2, 192, 12, 1, A4); }
export const LIGHTS = [[-78, 128], [-52, 112], [-26, 104], [0, 100], [26, 104], [52, 112], [78, 128]];
function seven(p) { // trup lodi dnem vzhůru, přídě na obě strany
  const x = SEVEN; for (let j = 0; j < 62; j++) { const q = 104 * Math.sqrt(1 - ((62 - j) / 64) ** 2) + 6; for (let i = -q; i <= q; i++) { const row = (j + Math.abs(i) * .05) / 7 | 0, c = (j + Math.abs(i) * .05) % 7; p.px(x + i, 90 + j, c < 1 ? W1 : c < 2 ? W4 : (Math.round(i) + row * 23) % 47 === 0 ? P1 : i < -q * .5 ? W3 : i > q * .55 ? W2 : (i * 3 + row * 7 | 0) % 31 < 5 ? W2 : W3); } } p.rect(x - 4, 84, 9, 8, W2); p.line(x - 110, 151, x + 110, 151, W5, 2); p.rect(x - 110, 153, 221, 3, P1);
  ashlar(p, x - 96, 156, x + 97, G, ROCK.tmava, 61, 11, 22); for (const o of [-64, 64]) { p.rect(x + o - 18, 164, 36, 32, W1); p.rect(x + o - 16, 166, 32, 28, F3); for (let i = -16; i < 16; i += 8) p.rect(x + o + i, 166, 1, 28, W1); p.rect(x + o - 16, 179, 32, 1, W1); p.rect(x + o - 16, 166, 32, 5, F2); p.poly([[x + o - 6, 194], [x + o - 4, 182], [x + o + 3, 182], [x + o + 6, 194]], P2); p.disc(x + o, 180, 3, P2); p.rect(x + o - 20, 196, 40, 3, W4); }
  arch(p, x, 34, 58, [P1, S1, S1, S2, S3], () => P1); gateDoor(p, x, 32, 46, [P1, P2, P4, P5]); p.disc(x, 196, 4, W5); p.disc(x, 196, 2, P1); p.rect(x - 28, G - 4, 56, 4, B1); p.rect(x - 28, G - 4, 56, 1, B3);
}
function life({ S, h, put, seen, add, rnd, near, R, easel, wx }) {
  const sway = LANTERNS.map((_, i) => ({ a: 0, v: i * .002 })), eyes = [[1474, 176], [146, 206], [1388, 210]].map(([x, y]) => ({ x, y, k: 0 })); let out = 0;
  return {
    step() { sway.forEach((q, i) => { const [x, y] = LANTERNS[i]; if (near(x, 14) && h.y < y + 70) q.v += h.vx * .01; q.v = (q.v + Math.sin(S.t * .9 + i) * .00012 - q.a * .012) * .985; q.a += q.v; }); for (const e of eyes) e.k += ((near(e.x, 90) && !near(e.x, 34) ? 1 : 0) - e.k) * .06; out = near(SEVEN, 110) ? Math.min(7, out + .06) : Math.max(0, out - .03); if (R() > .97) { const x = S.cam + rnd(0, 480); add(x, 60, 0, .4, A3, 70, .08); } },
    back() {
      LANTERNS.forEach(([x, y], i) => { if (!seen(x)) return; const o = Math.sin(sway[i].a) * 26, c = [[S2, F3], [V3, W5], [S2, F3], [P5, F3]][i % 4]; easel.seg(wx(x), 34, wx(x + o), y, W2); for (let j = 0; j < 15; j++) { const q = 6 * Math.sin((j + 2) / 18 * Math.PI) + 2; for (let k = -q; k <= q; k++) put(x + o + k, y + j, j < 1 || j > 13 ? W2 : j % 4 === 3 ? c[0] : Math.abs(k) < q * .5 ? F4 : c[1], 3); } put(x + o, y + 16, c[0]); put(x + o, y + 18, c[0]); });
      if (seen(SEVEN, 100)) LIGHTS.forEach(([o, y], i) => { const lit = i !== 6 || Math.floor(out) >= 7; easel.box(wx(SEVEN + o) - 4, y - 2, 9, 2, W2); easel.box(wx(SEVEN + o) - 3, y, 7, 9, lit ? F3 : P2, lit ? 3 : 1); if (lit) easel.box(wx(SEVEN + o) - 1, y + 3, 3, 4, F4, 3); easel.box(wx(SEVEN + o) - 4, y + 9, 9, 2, W2); });
      for (const e of eyes) if (e.k > .4 && (S.t + e.x) % 3 > .15) for (const s of [-3, 2]) { put(e.x + s, e.y, W5, 3); put(e.x + s + 1, e.y, W5, 3); }
    },
    lights: () => [...LANTERNS.map(([x, y], i) => ({ x: x + Math.sin(sway[i].a) * 26 - S.cam, y: y + 7, r: 58 + Math.sin(S.t * 5 + i) * 1.5 })), ...LIGHTS.slice(0, out >= 7 ? 7 : 6).map(([o, y]) => ({ x: SEVEN + o - S.cam, y: y + 4, r: 34 })), { x: SEVEN - 64 - S.cam, y: 182, r: 44 }, { x: SEVEN + 64 - S.cam, y: 182, r: 44 }, { x: 96 - S.cam, y: 176, r: 46 }, { x: 1824 - S.cam, y: 176, r: 46 }],
    punch(px, y) { const i = LANTERNS.findIndex(([x, ly]) => Math.abs(px - x) < 18 && y - ly < 80 && y - ly > 10); if (i > -1) { sway[i].v += h.face * .06; return true; } },
  };
}
