// Pole beze jména: dva zákopy, obléhací věž, lípa uprostřed a lazaret. Dokud je válka, hoří obzor a létají šípy; potom pole zaroste.
import { C } from '../../art/palette.js';
import { LAYER } from '../../art/light.js';
import { Pix, rng } from '../../art/pix.js';
import { boulder, bush, crown, hillLayer, jag, soil, trunk } from '../../art/scenes/nature.js';
import { buildRibs } from '../../art/scenes/paint.js';
import { walks } from '../../art/scenes/city/kit.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S2, S3, B1, B2, B3, B4, B5, F2, F3, F4, A1, A2, A3, D1, D2 } = C;
/** Co se na poli mění koncem války; nastavuje ho systém valka při příchodu. */
export const WAR = { on: true };
const BLUE = [A2, A1, P2], GREY = [B2, B1, P3], FIRES = [[356, 0], [2432, 0], [2700, 0]], FLAGS = [[250, BLUE], [520, BLUE], [2240, GREY], [2450, GREY]];

function stakes(p, x0, x1, g, dir, r) { for (let x = x0; x < x1; x += 11 + r() * 7) { const y = g(x), h = 19 + r() * 8; p.line(x, y + 3, x + dir * h * .7, y - h, W2, 3); p.line(x - 1, y + 2, x + dir * h * .7 - 1, y - h, W4); p.px(x + dir * h * .7, y - h - 1, W5); } }
function palisade(p, x0, x1, g, tones) { // stěna zákopu z klád a proutí
  for (let x = x0, k = 0; x < x1; x += 9, k++) { const y = g(x), top = y - 27 - (k * 7 % 5); p.rect(x, top, 7, y - top + 3, W2); p.rect(x, top, 2, y - top + 3, W4); p.rect(x + 6, top, 1, y - top + 3, P1); p.poly([[x, top], [x + 3, top - 5], [x + 7, top]], W3); if (k % 6 === 2) { p.rect(x - 6, top + 7, 19, 12, tones[1]); p.rect(x - 6, top + 7, 19, 1, tones[0]); p.line(x - 6, top + 18, x + 12, top + 18, tones[2]); p.line(x + 3, top + 9, x + 3, top + 16, B5); p.line(x, top + 12, x + 6, top + 12, B5); } } for (const o of [-9, -20]) for (let x = x0 - 2; x < x1; x++) p.px(x, g(x) + o + Math.sin(x * .7), x % 9 < 2 ? W5 : W3);
}
function tent(p, x, y, w, h, [l, m, d]) { p.poly([[x - w / 2, y], [x - w * .12, y - h], [x + w * .16, y - h], [x + w / 2, y]], m); p.poly([[x - w / 2, y], [x - w * .12, y - h], [x - w * .05, y - h], [x - w * .24, y]], l); p.poly([[x + w * .16, y - h], [x + w / 2, y], [x + w * .28, y], [x + w * .08, y - h]], d); p.poly([[x - 8, y], [x, y - h * .62], [x + 9, y]], P1); p.line(x, y - h * .62, x + 13, y - 1, l); for (const s of [-1, 1]) { p.line(x + s * w * .48, y - 2, x + s * w * .62, y + 1, W5); p.rect(x + s * w * .62 - 1, y - 2, 2, 5, W3); } p.line(x + 1, y - h - 9, x + 1, y - h, W2, 2); }
function fence(p, x0, x1, g, r) { for (let x = x0; x < x1; x += 21) { const y = g(x); p.line(x, y + 2, x + 6, y - 15, W3, 2); p.line(x + 8, y + 2, x + 1, y - 15, W2, 2); } for (let x = x0; x < x1 - 12; x++) { const y = g(x) - 8 + Math.sin(x * .3) * 2; p.px(x, y, B1); if (x % 7 === 0) { p.px(x - 1, y - 2, B3); p.px(x + 1, y + 2, B3); } } }
function siege(p, place, g) { // rozbitá obléhací věž, po patrech se dá vylézt
  const q = place.ledges.filter(l => l.id.startsWith('vez')), a = 1682, b = 1802, G = g(1740);
  for (let y = 84; y < G; y++) for (let x = 1690; x < 1796; x++) { const hole = Math.sin(x * .09 + y * .05) + Math.sin(y * .13 - x * .04) > .85 || y < 128 && x > 1742 + (y - 84) * .5; if (!hole) p.px(x, y, (x - 1690) % 11 === 0 ? P1 : (x - 1690) % 11 === 1 ? W3 : (x * 3 + (y >> 5)) % 17 === 0 ? W1 : P3); }
  for (const [x, top] of [[a, 74], [1738, 92], [b, 122]]) { p.rect(x, top, 6, G - top + 4, W2); p.rect(x, top, 2, G - top + 4, W4); p.rect(x + 5, top, 1, G - top + 4, P1); p.poly([[x, top], [x + 2, top - 7], [x + 6, top - 2]], W3); }
  p.line(a, G - 4, 1740, 176, W3, 3); p.line(1742, 172, b, 134, W3, 3); p.line(a, 172, 1738, 134, W2, 3); for (const x of [1700, 1784]) { p.disc(x, G - 9, 13, P1); p.disc(x, G - 9, 12, W2); p.disc(x - 1, G - 10, 9.5, W3); for (let k = 0; k < 6; k++) p.line(x, G - 9, x + Math.cos(k * 1.05) * 10, G - 9 + Math.sin(k * 1.05) * 10, W1, 2); p.disc(x, G - 9, 3, B1); p.px(x - 1, G - 10, B4); }
  for (const l of q) for (const x of [l.x0 + 6, l.x1 - 8]) p.line(x, l.y + 4, x + 3, l.y + 13, W2, 2); for (const [x, y, d] of [[1712, 112, -1], [1766, 154, 1], [1750, 118, 1], [1694, 146, -1]]) { p.line(x, y, x + d * 11, y - 5, W4); p.line(x + d * 9, y - 6, x + d * 13, y - 8, B5); }
}
function linden(p, g) { // jediný strom, na který se nestřílí
  const x = 1400, y = g(x); trunk(p, x, y - 92, y, 25, { seed: 4, tones: [P2, W1, W2, W3] }); for (const [a, b, c] of [[-52, -112, 9], [44, -118, 9], [-24, -138, 7], [20, -142, 7]]) p.limb(x, y - 74, x + a, y + b, c, 2, W2); for (const s of [-1, 1]) { p.limb(x + s * 8, y - 5, x + s * 34, y + 3, 5, 1.5, W1); p.line(x + s * 8, y - 8, x + s * 30, y, W3); }
  for (const [a, b, rx, ry, s] of [[-52, -112, 34, 23, 3], [48, -116, 35, 24, 8], [0, -144, 44, 27, 5], [-14, -110, 30, 18, 12]]) crown(p, x + a, y + b, rx, ry, s, [V1, V2, V3, V4, V5]); p.disc(x - 3, y - 40, 5.5, W1); p.disc(x - 3, y - 40, 4, W3); p.disc(x - 3, y - 40, 2, W1); for (const a of [0, 1.6, 3.1, 4.7]) p.px(x - 3 + Math.cos(a) * 5, y - 40 + Math.sin(a) * 5, W4);
}
function lazaret(p, place, g) {
  const { x0, x1, y } = place.ledges.find(l => l.id === 'plachta-lazaret'), G = g(2596); p.rect(x0 + 3, y + 8, x1 - x0 - 6, G - y - 7, W2); for (let x = x0 + 3; x < x1 - 3; x++) for (let j = y + 8; j < G; j++) p.px(x, j, Math.sin(x * .24 + j * .02) > .6 ? D2 : Math.sin(x * .24) < -.7 ? B2 : B4); p.poly([[2582, G + 1], [2596, y + 14], [2612, G + 1]], P2); p.line(2596, y + 14, 2616, G, B5, 2);
  for (const x of [x0, x1 - 4]) { p.rect(x, y, 4, G - y + 3, W3); p.rect(x, y, 1, G - y + 3, W5); p.rect(x + 3, y, 1, G - y + 3, P1); } for (let x = x0 - 5; x < x1 + 5; x++) { const s = Math.sin((x - x0) / (x1 - x0) * Math.PI) * 3, odd = (x >> 3) & 1; p.rect(x, y + s, 1, 9 + (odd ? 1 : 0), odd ? B5 : B4); p.px(x, y + s, B5); p.px(x, y + s + 9, B1); } p.rect(2566, y + 18, 11, 11, B5); p.rect(2571, y + 20, 2, 7, V3); p.rect(2568, y + 22, 8, 2, V3);
  for (const x of [2660, 2690]) { const h = g(x); p.rect(x, h - 9, 25, 3, W4); p.rect(x, h - 12, 25, 3, B4); p.rect(x, h - 14, 6, 3, B5); for (const o of [1, 21]) p.rect(x + o, h - 6, 2, 8, W2); } const b = g(2534); p.poly([[2526, b - 11], [2543, b - 11], [2541, b + 1], [2528, b + 1]], W3); p.rect(2525, b - 12, 19, 2, W5); p.rect(2528, b - 11, 13, 2, A3);
}
function cart(p, place, g) { const { x0, x1, y } = place.ledges.find(l => l.id === 'vuz'), G = g(673); p.rect(x0, y + 4, x1 - x0, 17, W2); for (let j = y + 5; j < y + 21; j += 5) { p.rect(x0, j, x1 - x0, 1, W4); p.rect(x0, j + 4, x1 - x0, 1, P1); } p.line(x1, y + 18, x1 + 23, g(x1 + 23), W3, 3); for (const x of [x0 + 14, x1 - 13]) { p.disc(x, G - 11, 13, P1); p.disc(x, G - 11, 12, W3); p.disc(x, G - 11, 9.6, 0); for (let k = 0; k < 8; k++) p.line(x, G - 11, x + Math.cos(k * .785) * 11, G - 11 + Math.sin(k * .785) * 11, W4); p.disc(x, G - 11, 3, B1); } }

export function battlefield(place, ground) {
  const w = place.width, main = new Pix(w, 270), r = rng(77), g = x => Math.round(ground(Math.max(0, Math.min(w, x))));
  const smoke = hillLayer(1200, 9, 160, 52, [P4, P4, P3], { shape: jag }), camp = hillLayer(1800, 21, 200, 34, [V3, W3, W2], { trees: [.05, 12, [P2, W1]] }), ridge = hillLayer(2500, 5, 222, 24, [V4, V2, W2], { trees: [.03, 20, [P2, P3]] });
  for (const [x, t] of [[180, BLUE], [214, BLUE], [262, BLUE], [330, BLUE], [830, GREY], [868, GREY], [930, GREY], [980, GREY]]) { const y = camp.top[x] | 0; camp.poly([[x - 9, y + 3], [x, y - 11], [x + 10, y + 3]], t[1]); camp.poly([[x, y - 11], [x + 10, y + 3], [x + 4, y + 3]], t[2]); camp.line(x, y - 16, x, y - 11, W2); camp.rect(x + 1, y - 16, 5, 3, t[0]); }
  for (const x of [520, 700, 1300, 1660]) { const y = ridge.top[x] | 0; ridge.line(x, y + 2, x + 3, y - 27, P2, 3); ridge.line(x + 2, y - 15, x + 15, y - 26, P2, 2); ridge.line(x + 2, y - 11, x - 9, y - 20, P2); }
  soil(main, ground, w, 270, 9, { rim: V4, turf: V3, under: W1, body: W2, deep: P2, stone: [B1, B3] }, x => x < 260 || x > 2640 ? .8 : .42 + Math.sin(x * .023) * .3 + Math.sin(x * .009 + 2) * .32 - (Math.abs(x - 1400) < 130 ? .8 : 0));
  linden(main, g); siege(main, place, g); cart(main, place, g);
  palisade(main, 298, 500, g, BLUE); palisade(main, 2230, 2424, g, GREY); stakes(main, 510, 590, g, 1, r); stakes(main, 2130, 2216, g, -1, r); tent(main, 200, g(200) + 2, 74, 44, BLUE); tent(main, 118, g(118) + 2, 54, 34, [B5, B4, B2]); tent(main, 2486, g(2486) + 2, 66, 42, GREY); tent(main, 2790, g(2790) + 2, 70, 40, [B5, B4, B2]);
  lazaret(main, place, g); for (const [a, b] of [[760, 880], [1110, 1210], [1570, 1660], [1930, 2060]]) fence(main, a, b, g, r);
  { const l = place.ledges.find(q => q.id === 'kul-0'); for (const x of [l.x0 + 4, l.x1 - 8]) { main.rect(x, l.y, 5, g(x) - l.y + 3, W2); main.rect(x, l.y, 1, g(x) - l.y + 3, W4); } main.line(l.x0 + 6, g(l.x0) - 2, l.x1 - 6, l.y + 6, W3, 2); }
  for (const x of [900, 1010, 1270, 1536, 1890, 1985]) { const y = g(x); main.line(x, y + 1, x - 4, y - 17, W4); main.line(x - 7, y - 11, x, y - 13, W3); main.disc(x - 4, y - 18, 3.4, B2); main.px(x - 5, y - 20, B4); }   // helmy na křížích
  for (const [x, a, b, s] of [[720, 20, 10, 2], [1180, 28, 14, 5], [1620, 22, 12, 9], [2090, 26, 13, 4]]) boulder(main, x, g(x) + 2, a, b, s); for (const [x, q, s] of [[40, 14, 2], [1300, 8, 4], [1496, 9, 6], [2850, 15, 3]]) bush(main, x, g(x) + 2, q, s);
  walks(main, place.ledges);
  return {
    main, layers: [{ pix: buildRibs(), k: .08, x: 40, depth: 'DEEP' }, { pix: smoke, k: .16, x: 0, depth: 'DEEP' }, { pix: camp, k: .36, x: 0, depth: 'FAR' }, { pix: ridge, k: .62, x: 0, depth: 'MID' }], grass: { height: 7, tones: [V2, V3, V4], flowers: [[S3, S2], [B5, B3]], skip: x => x > 290 && x < 500 || x > 2226 && x < 2430 || x > 2540 && x < 2650 }, dust: [W4, W3], chimneys: [[356, 190, 1], [2432, 190, 1], [1000, 180, .36]],
    life({ S, h, put, seen, wx, easel, rnd, R, add, wind }) {
      const arrows = [], fields = Array.from({ length: 22 }, (_, i) => 780 + i * 61 + (i * 37 % 23)), leaves = Array.from({ length: 9 }, () => ({ x: rnd(1330, 1470), y: rnd(80, 190), p: rnd(0, 6) }));
      const flag = (x, top, [l, m, d], n = 24) => { if (!seen(x)) return; const gust = wind(x); for (let y = top; y < g(x); y++) { put(x, y, W4); put(x + 1, y, W1); } for (let i = 0; i < n; i++) for (let j = 0; j < 15 - i * .1; j++) { const o = Math.sin(S.t * 4 - i * .32) * i * (.05 + gust * .12) + i * (.35 - gust * .3); put(x + 2 + i, top + 1 + j + o, j === 0 ? B5 : Math.sin(S.t * 4 - i * .32) > .5 ? l : j > 12 ? d : m); } };
      return {
        step() {
          if (WAR.on && !S.calm && R() > .987 && arrows.length < 7) { const s = R() > .5 ? 1 : -1; arrows.push({ x: S.cam + (s > 0 ? -20 : 500), y: rnd(70, 120), vx: s * rnd(3.4, 4.4), vy: -rnd(.7, 1.6) }); }
          for (let i = arrows.length; i--;) { const a = arrows[i]; a.x += a.vx; a.y += a.vy; a.vy += .028; if (a.y > 190 || Math.abs(a.x - 1400) < 120 && a.y > 90) arrows.splice(i, 1); }
          for (const [x] of FIRES) if (seen(x) && R() > .84) add(x + rnd(-3, 3), g(x) - 9, rnd(-.12, .12), -rnd(.4, .9), R() > .5 ? F3 : F4, 34, -.004, true);
          for (const l of leaves) { l.p += .04; l.y += .3; l.x += Math.sin(l.p) * .4 + wind(l.x) * .5; if (l.y > g(l.x)) { l.y = rnd(60, 110); l.x = rnd(1340, 1460); } }
        },
        behind() { if (!WAR.on) return; for (const a of arrows) for (let i = 0; i < 9; i++) put(a.x - a.vx * i * .3, a.y - a.vy * i * .3, i < 2 ? B4 : i > 6 ? B5 : W3, LAYER.MID); },
        back() {
          for (const [x, c] of WAR.on ? FLAGS : [[1346, BLUE], [1452, GREY]]) flag(x, g(x) - 62, c); flag(2548, g(2548) - 70, [B5, B5, B4], 18);
          if (!WAR.on) { for (const x of fields) if (seen(x)) { const y = g(x); for (let j = 0; j < 11; j++) put(x + Math.sin(S.t * 1.4 + x) * j * .1, y - j, j > 7 ? W5 : V4); put(x + 1, y - 11, W5); put(x - 2, y - 5, V5); } for (const x of [1356, 1428]) if (seen(x)) { const y = g(x); easel.box(wx(x), y - 10, 22, 3, W4); easel.box(wx(x), y - 10, 22, 1, W5); easel.box(wx(x) + 3, y - 7, 2, 8, W2); easel.box(wx(x) + 17, y - 7, 2, 8, W2); } }
          for (const [x] of FIRES) if (seen(x)) { const y = g(x) - 2; for (let i = -8; i < 9; i++) put(x + i, y + 1, i & 1 ? W1 : P1); for (let i = -4; i <= 4; i++) { const n = 9 + Math.sin(S.t * 11 + i * 1.7) * 2 - Math.abs(i) * 1.8; for (let j = 0; j < n; j++) put(x + i, y - j, j < n * .3 ? F4 : j < n * .7 ? F3 : F2, LAYER.RAW); } for (const s of [-10, 10]) for (let j = 0; j < 24; j++) put(x + s, y + 2 - j, W3); for (let i = -10; i < 11; i++) put(x + i, y - 22, W4); easel.box(wx(x) - 4, y - 18, 9, 6, B1); easel.box(wx(x) - 5, y - 18, 11, 1, B3); }
        },
        front() { for (const l of leaves) { put(l.x, l.y, V5); put(l.x + 1, l.y, V4); } },
        lights(night) { return FIRES.map(([x]) => ({ x: wx(x), y: g(x) - 8, r: 32 + 42 * night + Math.sin(S.t * 9 + x) * 2 })); },
      };
    },
  };
}
