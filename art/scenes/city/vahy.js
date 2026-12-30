// Váhy: banka se sloupy, socha s miskami, které se nikdy nehnou, sloupořadí burzy, loubí a pozemkový úřad.
import { A1, A2, A3, A4, B1, B2, B3, B4, B5, F3, G, P1, P2, P3, P4, P5, D1, D2, ROCK, S1, S2, S3, S4, V2, V3, V4, V5, W1, W2, W3, W4, W5, arch, ashlar, backRow, bush, canvas, column, cornice, dome, gateDoor, house, ivy, lampPost, pavement, pediment, props, stairsDown, vista, walks } from './kit.js';

const COINS = 660;
export default function vahy(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla, z = ROCK.pisek;
  house(p, 44, { bays: 4, style: 'omitka', wall: 'kost', stone: 'kost', quoins: 1, ground: ['okno', 'dvere', 'okno', 'okno'], floors: [['okno', 'okno', 'okno', 'okno'], ['okno', 'okno', 'okno', 'okno']], jut: 0, roofH: 28, roofKind: 'medenka', seed: 141, shutter: 2 });
  stairsDown(p, 266, k);
  bank(p, k); statue(p, k, z); exchange(p, k); 
  // loubí s růžemi: tady se čeká na lepší cenu
  ashlar(p, 1160, 178, 1400, G, k, 71, 10, 24); cornice(p, 1158, 1402, 174, k, 4); for (const x of [1180, 1392]) bush(p, x, 200, 14, x, 1.7); for (const x of [1236, 1320]) bush(p, x, 210, 13, x, 1);
  props(p, 1210, 1262, 182); for (const x of [1280, 1320, 1358]) { p.rect(x, 144, 5, 80, B4); p.rect(x, 144, 1, 80, B5); p.rect(x + 4, 144, 1, 80, B2); } for (let x = 1270; x < 1374; x += 8) p.rect(x, 134, 4, 6, x & 8 ? W4 : W3); for (let i = 0; i < 80; i++) { const x = 1272 + i * 37 % 98, y = 138 + (i * 13 % 11) + (i % 7 === 0 ? 14 : 0); p.disc(x, y, 2.4, [V3, V4, V2][i % 3]); if (i % 5 === 0) { p.disc(x, y, 1.6, P5); p.px(x, y - 1, D1); } }
  // pozemkový úřad: patro z razítek a kamenná mapa v průčelí
  house(p, 1420, { bays: 5, style: 'kamen', stone: 'kost', wall: 'kost', ground: ['okno', 'okno', 'dvere', 'okno', 'okno'], floors: [['okno', 'prazdno', 'prazdno', 'prazdno', 'okno']], roofH: 42, roofKind: 'medenka', chimney: 150, seed: 53, shutter: 4, jut: 0 });
  p.rect(1470, 92, 100, 44, k[1]); p.rect(1473, 95, 94, 38, k[3]); for (const [x0, y0, x1, y1] of [[1473, 108, 1500, 112], [1500, 112, 1512, 95], [1500, 112, 1506, 132], [1506, 122, 1540, 118], [1540, 118, 1566, 124], [1540, 118, 1534, 96], [1540, 118, 1546, 132]]) p.line(x0, y0, x1, y1, k[1], 2); p.poly([[1514, 98], [1530, 98], [1536, 114], [1508, 118]], W5); p.disc(1522, 107, 2, S1); p.line(1473, 128, 1500, 124, A2, 2); p.line(1500, 124, 1566, 130, A2, 2);
  house(p, 1664, { bays: 5, style: 'omitka', wall: 'ruze', stone: 'kost', quoins: 1, ground: ['okno', 'okno', 'dvere', 'okno', 'kram'], floors: [['okno', 'okno', 'okno', 'okno', 'okno'], ['okno', 'prazdno', 'okno', 'prazdno', 'okno']], jut: 0, roofH: 28, roofKind: 'bridlice', chimney: 30, seed: 29, shutter: 4 });
  for (const x of [1700, 1760, 1830]) bush(p, x - 32, 214, 9, x);
  walks(p, place.ledges.filter(l => l.id === 'rimsa-burzy' || l.id.startsWith('kurna')), k);
  const lamps = [[224, 158], [312, 158], [588, 160], [1150, 158], [1408, 158], [1640, 158]]; for (const q of lamps) lampPost(p, ...q, true);
  for (const x of [600, 720]) { for (let i = 0; i < 5; i++) { near.rect(x - 28 + i * 14, 212, 3, 12, B2); near.rect(x - 28 + i * 14, 212, 1, 12, B4); near.disc(x - 27 + i * 14, 210, 2, W5); } for (let q = -28; q < 28; q++) near.px(x + q, 214 + Math.sin((q + 28) % 14 / 14 * Math.PI) * 4, B1); }
  return { ...vista({ seed: 61, far: { tower: .5, size: .9, wall: [B2, B3, P5], roof: [V2, V3, V4] }, ribs: 240 }), main: p, near, lamps, ground: pavement(w, 17, [B1, B2, B3, B4, B5], { puddles: [[500, 244, 90, 8], [1240, 246, 100, 8]], big: 18 }), back: backRow(1600, [[60, 15], [300, 52], [900, 33], [1100, 15], [1280, 41]], { style: 'omitka', wall: 'kost' }),
    signs: [], banners: [{ x: 352, y: 118, w: 14, h: 60, c: [V4, V3, V2] }, { x: 534, y: 118, w: 14, h: 60, c: [V4, V3, V2] }], pennants: [[940, 6, 34]], doves: [[618, 142], [706, 142], [800, 100], [830, 100], [1040, 100], [1100, 100], [560, G], [576, G], [760, G]], cats: [[1300, 134]], fires: [],
    walkers: { usvit: [['ucen', 2], ['pisar', 3]], den: [['pani', 4], ['kupec', 2], ['pisar', 3], ['pani', 9], ['kupec', 6], ['strazny', 5], ['pisar', 8], ['hul', 12], ['kosik', 9]], vecer: [['pani', 4], ['kupec', 2], ['strazny', 5], ['pisar', 8]], noc: [['strazny', 5], ['strazny', 1]] },
    chats: [[890, 'kupec', 3, 1, 'den'], [914, 'kupec', 11, -1, 'den'], [974, 'pisar', 6, -1, 'den'], [530, 'pani', 7, 1, 'den'], [554, 'pani', 2, -1, 'den'], [1240, 'pani', 11, 1, 'vecer'], [1264, 'kupec', 4, -1, 'vecer']], shade: [[782, 112, 316, 112]], life };
}
function bank(p, k) {
  ashlar(p, 334, 84, 566, G, k, 3, 14, 34); for (const x of [366, 534]) { p.rect(x - 11, 128, 22, 40, P1); for (let i = -9; i < 10; i += 5) p.rect(x + i, 128, 2, 40, B2); p.rect(x - 15, 122, 30, 5, k[3]); p.rect(x - 15, 122, 30, 1, k[4]); p.rect(x - 13, 168, 26, 4, k[3]); p.rect(x - 13, 172, 26, 1, k[0]); }
  p.rect(388, 104, 124, 116, k[1]); arch(p, 450, 44, 74, k, () => P1); gateDoor(p, 450, 42, 56, [W1, V2, V3, V4]); p.disc(450, 186, 6, W5); p.disc(450, 186, 4, W3); p.rect(449, 183, 3, 7, P1);
  for (const x of [394, 422, 478, 506]) column(p, x, 104, G - 12, 14, k); p.rect(380, 90, 140, 8, k[3]); p.rect(380, 90, 140, 1, k[4]); p.rect(380, 97, 140, 1, k[0]); pediment(p, 380, 520, 90, 40, k); p.disc(450, 74, 9, W3); p.disc(450, 74, 7, W5); p.disc(449, 73, 4, S4); p.rect(449, 70, 2, 8, W2); p.rect(447, 72, 6, 1, W2);
  for (let i = 0; i < 3; i++) { p.rect(376 + i * 5, G - 4 - i * 4, 148 - i * 10, 4, k[2 + (i & 1)]); p.rect(376 + i * 5, G - 4 - i * 4, 148 - i * 10, 1, k[4]); } cornice(p, 330, 380, 80, k, 5); cornice(p, 520, 570, 80, k, 5); dome(p, 450, 52, 46, 34, ROCK.mech);
}
function statue(p, k, z) { // žena se zavázanýma očima; misky visí na řetězech, ale řetězy jsou z kamene
  const x = COINS + 2; p.rect(636, 184, 52, 40, k[2]); p.rect(636, 184, 52, 5, k[3]); p.rect(636, 184, 52, 1, k[4]); p.rect(632, 216, 60, 8, k[2]); p.rect(632, 216, 60, 1, k[4]); p.rect(640, 192, 44, 20, k[1]); p.rect(642, 194, 40, 16, k[2]); for (const [i, l] of [[196, 30], [200, 24], [204, 28]]) p.rect(x - l / 2, i, l, 1, k[0]);
  p.poly([[x - 7, 130], [x + 7, 130], [x + 13, 184], [x - 13, 184]], z[2]); for (const o of [-8, -3, 3, 8]) p.line(x + o * .5, 134, x + o, 183, z[1]); p.line(x - 6, 132, x - 12, 183, z[4]); p.poly([[x - 8, 112], [x + 8, 112], [x + 7, 132], [x - 7, 132]], z[3]); p.line(x + 6, 113, x + 6, 131, z[1]); p.disc(x, 103, 6, z[3]); p.disc(x - 1, 102, 4, z[4]); p.rect(x - 6, 101, 13, 3, k[4]); p.disc(x + 2, 97, 5, z[2]);
  p.limb(x - 6, 115, x - 20, 100, 3, 2.2, z[3]); p.limb(x + 6, 115, x + 20, 100, 3, 2.2, z[2]); p.line(608, 98, 716, 98, W3, 3); p.line(608, 97, 716, 97, W5); p.disc(x, 97, 3, W5); for (const c of [610, 714]) { for (const o of [-17, 17]) for (let i = 0; i < 40; i += 1) if (i % 3) p.px(c + o * i / 40, 100 + i, W4); p.rect(c - 20, 142, 40, 3, W5); p.rect(c - 20, 145, 40, 1, W2); p.poly([[c - 17, 146], [c + 17, 146], [c + 9, 152], [c - 9, 152]], W3); }
  for (const [a, b] of [[700, 0], [706, 0], [712, 0], [703, 3], [709, 3], [718, 0]]) { p.disc(a, 140 - b, 2.2, W5); p.px(a - 1, 139 - b, S4); } p.poly([[598, 141], [600, 131], [612, 128], [622, 134], [624, 141]], P4); p.line(600, 131, 612, 128, P5);
}
function exchange(p, k) {
  ashlar(p, 762, 106, 1118, G, k, 8, 13, 30); p.rect(782, 112, 316, 112, P2); for (let x = 782; x < 1098; x += 26) for (let y = 112; y < G; y += 13) p.rect(x + (y & 1) * 6, y, 25, 12, (x + y * 3) % 7 < 2 ? P4 : P3);
  // tabule cen za sloupy, dveře uprostřed
  for (const x of [830, 1050]) { p.rect(x - 34, 134, 68, 46, W2); p.rect(x - 32, 136, 64, 42, P1); for (let i = 0; i < 5; i++) { p.rect(x - 28, 140 + i * 8, 14 + i * 7 % 9, 2, B3); p.rect(x + 4, 140 + i * 8, 8, 2, W5); p.poly(i & 1 ? [[x + 20, 143 + i * 8], [x + 23, 139 + i * 8], [x + 26, 143 + i * 8]] : [[x + 20, 139 + i * 8], [x + 26, 139 + i * 8], [x + 23, 143 + i * 8]], i & 1 ? V5 : S2); } }
  arch(p, 940, 46, 74, k, () => P1); gateDoor(p, 940, 44, 56, [W1, W2, W3, W5]); 
  for (let x = 782; x <= 1098; x += 39.5) if (Math.abs(x - 940) > 6) column(p, Math.round(x), 122, G - 8, 15, k); p.rect(758, G - 8, 364, 4, k[3]); p.rect(758, G - 8, 364, 1, k[4]); p.rect(752, G - 4, 376, 4, k[2]); p.rect(752, G - 4, 376, 1, k[4]); p.rect(764, 106, 352, 9, k[3]); p.rect(764, 114, 352, 1, k[0]); for (let x = 772; x < 1112; x += 14) { p.rect(x, 108, 6, 5, k[1]); p.px(x, 108, k[2]); }
  // nad římsou atika s hodinami
  ashlar(p, 850, 62, 1030, 100, k, 12, 12, 26); cornice(p, 846, 1034, 56, k, 5); pediment(p, 880, 1000, 56, 26, k); p.disc(940, 80, 15, W3); p.disc(940, 80, 13, B5); for (let a = 0; a < 12; a++) p.px(940 + Math.cos(a * .524) * 11, 80 + Math.sin(a * .524) * 11, P1); for (const x of [866, 1014]) { p.disc(x, 50, 5, k[3]); p.disc(x - 1, 49, 3, k[4]); p.rect(x - 4, 54, 9, 3, k[2]); }
}
function life({ S, h, put, seen, add, rnd, near }) {
  let tick = 0, tip = 0, v = 0, said = 0; const sheets = [];
  return {
    step() { v += ((h.ground && h.y === 142 && Math.abs(h.x - COINS) < 80 ? Math.sign(h.x - COINS) * .5 : 0) - tip) * .02; v *= .9; tip += v; if (near(940, 60) && Math.abs(h.vx) > 1.4 && S.t > said) { said = S.t + 5; for (let i = 0; i < 9; i++) sheets.push({ x: h.x + rnd(-30, 30), y: 206, vx: rnd(-.8, .8), vy: -rnd(.6, 1.8), p: rnd(0, 6) }); } for (let i = sheets.length; i--;) { const q = sheets[i]; q.x += q.vx + Math.sin(S.t * 4 + q.p) * .4; q.y += q.vy; q.vy = Math.min(.5, q.vy + .03); if (q.y > G + 4) sheets.splice(i, 1); } if (S.t - tick > 1) { tick = S.t; } },
    back() {
      if (seen(940)) { const m = S.t * .02, H = S.t * .35; for (let i = 0; i < 10; i++) put(940 + Math.sin(H) * i, 80 - Math.cos(H) * i, P1); for (let i = 0; i < 6; i++) put(940 + Math.sin(m) * i, 80 - Math.cos(m) * i, S1); }
      if (seen(COINS) && Math.abs(tip) > .02) for (const [c, s] of [[610, -1], [714, 1]]) for (let i = -6; i < 7; i++) put(c + i, 153 + Math.round(s * tip * 3), W5);
    },
    front() { for (const q of sheets) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) put(q.x + i + (Math.sin(S.t * 6 + q.p) > 0 ? j * .5 : 0), q.y + j, j === 3 ? B3 : i === 2 ? B4 : B5); },
    lights: g => g > .1 ? [{ x: 450 - S.cam, y: 180, r: 44 * g }, { x: 830 - S.cam, y: 156, r: 40 * g }, { x: 940 - S.cam, y: 176, r: 40 * g }, { x: 1050 - S.cam, y: 156, r: 40 * g }] : [],
    punch(px, y) { if (Math.abs(px - COINS) < 80 && y < 200) { v += .2 * h.face; for (let i = 0; i < 4; i++) add(710, 138, rnd(-.5, .5), -rnd(.4, 1.2), W5, 30, .1); S.noise('world.chime', { x: COINS }); return true; } },
  };
}
