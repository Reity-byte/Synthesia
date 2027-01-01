// Zvonice: zahrada, ambit, písárna a věž, která je vyšší než obraz. Za zábradlím končí město a je vidět na kraj.
import { barrel } from '../paint.js';
import { HOUSE, drawSign } from '../../dum.js';
import { A1, A2, A3, A4, B1, B2, B3, B4, B5, F3, G, P1, P2, P3, P4, P5, D1, ROCK, S1, S2, S3, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, arch, ashlar, backRow, bush, canvas, column, cornice, gateDoor, house, ivy, lampPost, moss, pavement, props, vista, walks } from './kit.js';
/** Ráno, kdy zvon nezazvoní: věž se hýbe, ale mlčí (game/endings/pravda.js). */
export const TOLL = { silent: false };
const TOWER = 1180, BELL = [TOWER, 40];
export default function zvonice(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla, z = ROCK.zed;
  // brána zahrady a zeď porostlá břečťanem
  ashlar(p, 0, 150, 240, G, z, 14, 11, 24); cornice(p, -2, 244, 145, z, 5); arch(p, 120, 56, 74, z, (x, y) => y > 206 ? V3 : y > 184 ? V4 : V6()); for (const x of [30, 70, 180, 222]) ivy(p, x, G, 70, 16, x); for (const x of [52, 196]) { p.rect(x, 168, 14, 22, P2); p.rect(x + 2, 170, 10, 18, W5); p.line(x + 7, 171, x + 7, 186, W2); p.line(x + 3, 177, x + 11, 177, W2); }
  // starý strom, na který se dá vylézt
  tree(p); ashlar(p, 250, 188, 330, G, k, 6, 9, 20); moss(p, 252, 189, 74, 8);
  for (const [x, h] of [[440, 96], [472, 118], [508, 88]]) cypress(p, x, h);
  for (const x of [424, 456, 492, 524]) bush(p, x, 216, 9, x);
  // písárna: vysoká okna, za každým svíčka
  ashlar(p, 548, 92, 742, G, k, 19, 13, 28); cornice(p, 544, 746, 86, k, 6); for (const x of [576, 704]) { arch(p, x, 24, 78, k, () => P1, 200); } arch(p, 640, 38, 70, k, () => P1); gateDoor(p, 640, 36, 54); for (const x of [608, 672]) { p.rect(x - 4, 92, 9, G - 92, k[3]); p.rect(x - 4, 92, 2, G - 92, k[4]); p.rect(x + 4, 92, 1, G - 92, k[1]); p.poly([[x - 6, G], [x - 4, 190], [x + 5, 190], [x + 8, G]], k[2]); }
  p.poly([[536, 86], [574, 34], [716, 34], [754, 86]], P3); for (let y = 36, r = 0; y < 86; y += 7, r++) for (let x = 536 + (r & 1) * 5; x < 754; x += 10) if (p.get(x + 4, y + 3) === P3) { p.rect(x, y, 9, 6, (x * 7 + y) % 9 < 2 ? P4 : (x + y * 3) % 13 < 2 ? B1 : P3); p.line(x, y, x + 8, y, P5); p.px(x + 9, y + 3, P1); p.px(x + 9, y + 4, P1); }
  p.disc(640, 116, 13, k[1]); p.disc(640, 116, 11, P1); for (let a = 0; a < 7; a++) { p.line(640, 116, 640 + Math.cos(a * .898 - 1.57) * 10, 116 + Math.sin(a * .898 - 1.57) * 10, k[3]); }
  // ambit: oblouky, za nimi zahrada
  ashlar(p, 780, 138, 1000, 158, k, 23, 10, 22); for (let x = 806; x < 1000; x += 39) { for (let y = 158; y < 182; y++) for (let i = -19; i < 20; i++) if (i * i + (y - 182) ** 2 > 16 * 16 && (y < 182)) p.px(x + i, y, k[2]); for (let a = 0; a < 26; a++) { const t = Math.PI * (1 + a / 26); p.disc(x + Math.cos(t) * 17, 182 + Math.sin(t) * 17, 1.5, a % 5 ? k[3] : k[0]); } } for (let x = 786; x <= 990; x += 39) { column(p, x, 176, 196, 7, k); } ashlar(p, 780, 198, 1000, G, k, 27, 9, 20); cornice(p, 778, 1002, 196, k, 3); cornice(p, 778, 1002, 133, k, 5); ivy(p, 990, G, 70, 10, 4);
  for (let x = 796; x < 990; x += 39) bush(p, x + 10, 196, 8, x); ashlar(p, 780, 197, 1000, G, k, 27, 9, 20);
  tower(p, k, z); scaffold(p, place); 
  // vyhlídka: zábradlí nad krajem
  for (let x = 1390; x < w; x += 16) { p.rect(x + 3, 198, 7, 22, k[2]); p.rect(x + 3, 198, 2, 22, k[4]); p.rect(x + 2, 204, 9, 8, k[3]); p.rect(x + 9, 199, 1, 20, k[0]); } p.rect(1384, 192, w - 1384, 6, k[3]); p.rect(1384, 192, w - 1384, 1, k[4]); p.rect(1384, 198, w - 1384, 1, k[0]); p.rect(1384, G - 4, w - 1384, 4, k[2]); p.rect(1384, G - 4, w - 1384, 1, k[4]); for (const x of [1384, 1520, 1656, 1890]) { p.rect(x, 184, 14, 40, k[2]); p.rect(x, 184, 3, 40, k[4]); p.rect(x - 2, 182, 18, 4, k[3]); p.rect(x - 2, 182, 18, 1, k[4]); p.disc(x + 7, 176, 6, k[3]); p.disc(x + 5, 174, 3, k[4]); }
  p.line(1470, 192, 1470, 170, B1, 3); p.poly([[1452, 158], [1490, 166], [1489, 174], [1452, 170]], W4); p.line(1452, 158, 1490, 166, W5); p.rect(1488, 164, 4, 12, B2);
  walks(p, place.ledges.filter(l => l.id.startsWith('leseni') || l.id.startsWith('ambit')), k);
  house(p, 1730, HOUSE);                                                                       // dům na prodej: dveře vyjdou na 1790
  const lamps = [[244, 160], [532, 160], [762, 160], [1040, 160], [1370, 158], [1700, 160]]; for (const q of lamps) lampPost(p, ...q, true);
  for (let x = 1010; x < 1380; x += 90) { near.rect(x, 216, 26, 8, k[2]); near.rect(x, 216, 26, 1, k[4]); }
  const v = vista({ seed: 83, far: { base: 186, amp: 20 }, mid: { base: 206, amp: 22 }, ribs: 180 });
  return { ...v, main: p, near, lamps, ground: pavement(w, 29, [V1, B1, B2, B3, B4], { puddles: [[880, 246, 80, 8]], big: 15 }), back: backRow(700, [[430, 15]], { wall: 'kost' }),
    signs: [{ x: 1806, y: 140, draw: drawSign }], banners: [{ x: 1128, y: 120, w: 14, h: 56, c: [B4, B3, B2] }, { x: 1218, y: 120, w: 14, h: 56, c: [B4, B3, B2] }], doves: [[270, 188], [288, 188], [820, 133], [850, 133], [930, 133], [1420, 182 + 10], [1580, 192], [1596, 192], [1070, G], [1084, G]], cats: [[960, 182 - 49]],
    walkers: { usvit: [['mnich', 2], ['mnich', 5]], den: [['mnich', 2], ['mnich', 5], ['pisar', 3], ['pani', 9], ['mnich', 11], ['hul', 12]], vecer: [['mnich', 2], ['mnich', 5], ['pisar', 3]], noc: [['mnich', 5], ['strazny', 1]] },
    chats: [[700, 'pisar', 6, -1, 'den'], [676, 'pisar', 9, 1, 'den'], [1540, 'pani', 5, 1, 'vecer'], [1562, 'zoldak', 3, -1, 'vecer']], shade: [[1112, 0, 30, 224]], life };
}
const V6 = () => A4;
function tree(p) {
  const x = 366; p.poly([[x - 11, G], [x - 7, 150], [x - 4, 100], [x + 6, 100], [x + 9, 150], [x + 16, G]], W2); for (const o of [-6, -1, 5, 10]) p.line(x + o * .5, 104, x + o, G - 1, o < 0 ? W3 : W1); p.line(x - 7, 150, x - 11, G - 1, W4); for (const o of [-20, 22]) p.limb(x + o * .3, G - 6, x + o, G, 4, 2, W2);
  p.limb(x, 160, 338, 148, 4, 2.4, W2); p.limb(x, 156, 400, 148, 4, 2.4, W2); p.line(338, 146, 400, 146, W4, 2); p.limb(x, 118, 270, 106, 4, 2.2, W2); p.line(270, 104, 332, 104, W4, 2); p.limb(x, 104, 402, 70, 4, 2, W2); p.limb(x, 104, 330, 66, 4, 2, W2);
  for (const [a, b, r] of [[300, 76, 24], [336, 52, 28], [376, 40, 30], [414, 62, 24], [432, 92, 16], [274, 92, 13], [352, 78, 20], [398, 84, 18]]) bush(p, a, b, r, a + b, .72);
}
function cypress(p, x, h) { for (let j = 0; j < h; j++) { const k = j / h, r = 11 * Math.sin(Math.min(1, k * 1.15) * Math.PI * .56) ** .7 + ((j * 7) % 5 === 0 ? 1 : 0); for (let i = -r; i <= r; i++) p.px(x + i, G - h - 8 + j, i < -r * .45 ? V4 : (i * 3 + j) % 7 < 2 ? V1 : i < r * .3 ? V3 : V2); } p.rect(x - 2, G - 9, 4, 9, W2); }
function tower(p, k, z) {
  const x = TOWER, a = x - 58, b = x + 58; ashlar(p, a, 0, b, G, k, 41, 14, 30); for (const s of [a, b - 14]) for (let y = 0, i = 0; y < G; y += 14, i++) { const q = i & 1 ? 20 : 14, X = s === a ? a - 3 : b - q + 3; p.rect(X, y, q, 13, s === a ? k[4] : k[2]); p.rect(X, y + 13, q, 1, k[0]); p.rect(X, y, q, 1, k[4]); }
  p.poly([[a - 16, G], [a - 4, 150], [a + 2, 150], [a + 2, G]], k[2]); p.poly([[b + 16, G], [b + 4, 150], [b - 2, 150], [b - 2, G]], k[1]); cornice(p, a - 8, b + 8, 92, k, 6); arch(p, x, 58, 74, k, () => P1, 86); arch(p, x, 40, 68, k, () => P1); gateDoor(p, x, 38, 52); for (const y of [112]) for (const o of [-24, 0, 24]) { p.rect(x + o - 3, y, 7, 22, P1); p.rect(x + o - 4, y - 2, 9, 2, k[3]); p.rect(x + o - 4, y + 22, 9, 2, k[3]); }
  for (let i = -26; i < 27; i += 13) p.rect(x + i, 62, 2, 24, k[2]); p.rect(x - 28, 60, 57, 3, k[3]); p.rect(x - 28, 60, 57, 1, k[4]); ivy(p, a + 6, G, 90, 14, 9);
}
function scaffold(p, place) { for (const x of [1256, 1282, 1306, 1336]) { p.rect(x, 60, 3, 164, W3); p.rect(x, 60, 1, 164, W5); } p.line(1284, 222, 1336, 184, W2, 2); p.line(1258, 180, 1306, 140, W2, 2); p.line(1284, 136, 1336, 98, W2, 2); barrel(p, 1312, G - 24); p.rect(1290, 212, 16, 12, B2); p.rect(1290, 212, 16, 2, B4); p.line(1345, 60, 1345, 206, W4); for (let y = 70; y < 206; y += 8) p.rect(1342, y, 7, 1, W4); }
function life({ S, h, put, seen, add, rnd, near, R, wind, easel, wx }) {
  let a = 0, v = 0, hum = 0, last = -1; const leaves = Array.from({ length: 14 }, () => ({ x: rnd(240, 520), y: rnd(40, 220), p: rnd(0, 6) })), rings = [];
  return {
    step() {
      v += (wind(TOWER) - .2) * .0004 - a * .004; v *= .996; a += v; const beat = Math.floor(S.t / 34); if (beat !== last) { if (last >= 0 && !TOLL.silent) { v += .045; rings.push(0); if (seen(TOWER, 300)) S.noise('amb.bell', { x: TOWER }); } last = beat; }
      for (let i = rings.length; i--;) if ((rings[i] += 1.6) > 420) rings.splice(i, 1); for (const l of leaves) { l.y += .28; l.x += Math.sin(S.t * 1.4 + l.p) * .5 + wind(l.x) * .5; if (l.y > G) { l.y = 50; l.x = rnd(270, 440); } }
      if (near(TOWER, 26) && S.t > hum) { hum = S.t + 7; for (let i = 0; i < 10; i++) add(TOWER + rnd(-40, 40), rnd(20, 90), rnd(-.1, .1), rnd(.2, .5), B4, 120, .003); }
    },
    back() {
      if (seen(TOWER, 60)) { const [x, y] = BELL; for (let j = 0; j < 36; j++) { const q = j < 6 ? 6 + j : 11 + (j / 36) ** 3 * 11, o = Math.sin(a) * j; for (let i = -q; i <= q; i++) if (y + j - 14 < 60) put(x + i + o, y + j - 14, i < -q * .5 ? W5 : i < q * .2 ? W4 : i < q * .7 ? W3 : W2); } for (let j = 0; j < 8; j++) put(x + Math.sin(a * 1.6) * 40, y + 20 + j, B1); easel.box(wx(x) - 26, 24, 53, 4, W2); easel.box(wx(x) - 26, 24, 53, 1, W4); }
      for (const [x] of [[576], [704]]) if (seen(x)) for (let j = 0; j < 76; j++) for (let i = -11; i < 12; i++) { if (j < 12 && i * i + (j - 12) ** 2 > 138) continue; const f = Math.sin(S.t * 7 + x) * 1.5, d = Math.hypot(i, (j - 52) * .8) + f; put(x + i, 123 + j, i === 0 || j % 13 === 12 ? k3 : d < 9 ? F3 : d < 17 ? W5 : d < 25 ? W3 : P2); if (j > 54 && Math.abs(i + 3 + Math.sin(S.t * 2 + x) * 1) < 4) put(x + i, 123 + j, P1); if (j > 48 && j < 56 && Math.hypot(i + 3, j - 52) < 3.4) put(x + i, 123 + j, P1); }
    },
    front() { for (const l of leaves) if (seen(l.x)) { put(l.x, l.y, V5); put(l.x + 1, l.y + (Math.sin(S.t * 3 + l.p) > 0 ? 1 : 0), V4); } for (const r of rings) for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; if (i % 4 < 2) put(TOWER + Math.cos(t) * r, 44 + Math.sin(t) * r * .6, B5, 3); } },
    lights: g => [{ x: 576 - S.cam, y: 176, r: 14 + 34 * g }, { x: 704 - S.cam, y: 176, r: 14 + 34 * g }, ...g > .1 ? [{ x: TOWER - S.cam, y: 190, r: 40 * g }] : []],
    punch(px, y) { if (Math.abs(px - 366) < 26) { for (let i = 0; i < 8; i++) add(366 + rnd(-50, 50), rnd(60, 100), rnd(-.4, .4), rnd(0, .4), i & 1 ? V4 : V5, 90, .006); return true; } if (px > 1250 && px < 1345) { S.noise('amb.timber', { x: 1300 }); return true; } },
  };
}
const k3 = B3;
