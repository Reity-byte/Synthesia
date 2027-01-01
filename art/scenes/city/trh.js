// Velký trh: kašna o sedmi pramenech, plachty stánků, prázdný cechovní dům, schody pod mosty a sklad karavan s jeřábem.
import { TONES } from '../../cloth.js';
import { barrel, crate } from '../paint.js';
import { A1, A2, A3, A4, B1, B2, B3, B4, B5, F3, G, P1, P2, P3, P4, P5, ROCK, S1, S2, S3, S4, V2, V3, V4, V5, W1, W2, W3, W4, W5, arch, ashlar, backRow, canvas, column, cornice, counter, gateDoor, house, ivy, lampPost, moss, pavement, props, sack, stairsDown, vista, walks } from './kit.js';

export const FOUNTAIN = 800;
const goods = [
  (p, x, y, i) => { for (const [a, b] of [[1, 0], [5, 0], [9, 0], [3, -4], [7, -4]]) { p.disc(x + a, y - 2 + b, 2.4, [S2, V4, W5][i % 3]); p.px(x + a - 1, y - 3 + b, [S4, V5, B5][i % 3]); } },
  (p, x, y, i) => { for (let k = 0; k < 3; k++) { p.poly([[x + k * 4, y - 2 - k], [x + 6 + k * 3, y - 5 - k], [x + 10 + k * 1.5, y - 2 - k], [x + 6 + k * 2, y - k]], i & 1 ? A3 : B3); p.px(x + 9 + k, y - 3 - k, P1); } p.rect(x, y - 1, 12, 1, B5); },
  (p, x, y, i) => { p.rect(x + 1, y - 5, 10, 5, [P4, A2, V3, W4][i % 4]); p.rect(x + 1, y - 5, 10, 1, [P5, A3, V4, W5][i % 4]); p.rect(x + 2, y - 9, 8, 4, [W4, P4, A2, V3][i % 4]); p.rect(x + 2, y - 9, 8, 1, [W5, P5, A3, V4][i % 4]); },
];
export default function trh(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla;
  house(p, 40, { bays: 6, style: 'hrazdeny', stoneBase: 1, wall: 'ruze', stone: 'kost', ground: ['okno', 'kram', 'dvere', 'okno', 'kram', 'okno'], floors: [['okno', 'prazdno', 'okno', 'okno', 'prazdno', 'okno']], roofH: 49, roofKind: 'medenka', chimney: 40, dormers: [84, 168], seed: 121, shutter: 2, pipe: 1 });
  // hostinec U Sedmi: široký, teplý, sedm oken a sedmé vede jinam
  house(p, 330, { bays: 5, style: 'hrazdeny', stoneBase: 1, wall: 'slama', stone: 'svestka', ground: ['okno', 'okno', 'dvere', 'okno', 'prazdno'], floors: [['okno', 'okno', 'prazdno', 'okno', 'okno']], roofH: 56, roofKind: 'palena', chimney: 150, dormers: [100], seed: 208, glass: 1, shutter: 3, jut: 4 });
  for (const x of [348, 366]) barrel(p, x, G - 24); p.rect(494, G - 16, 32, 3, W4); p.rect(496, G - 13, 3, 13, W2); p.rect(520, G - 13, 3, 13, W2);
  // průchod do Kováren: dům na oblouku, zdí prosvítá žár
  ashlar(p, 552, 137, 660, G, ROCK.zed, 12, 11, 22); arch(p, 606, 62, 78, ROCK.zed, (x, y) => y > G - 4 ? P3 : y > 200 && (x * 3 + y) % 11 < 2 ? S1 : x > 586 && x < 626 && y > 170 ? (y > 190 && x > 596 && x < 612 ? S2 : P3) : P2);
  p.rect(556, 78, 100, 60, W2); for (let x = 556; x < 656; x += 10) { p.rect(x, 78, 9, 60, x % 3 ? W3 : W2); p.rect(x, 78, 1, 60, W4); p.rect(x + 9, 78, 1, 60, W1); } for (const x of [580, 606, 632]) p.windows.push({ x, y: 88, style: 1, flowers: x === 606, who: x % 8, shutter: [W1, W2, W3, W5] }); cornice(p, 552, 660, 72, ROCK.tmava, 5); p.poly([[548, 74], [562, 50], [650, 50], [664, 74]], P3); for (let y = 52; y < 74; y += 7) for (let x = 552; x < 660; x += 9) if (p.get(x + 4, y + 2) === P3) { p.line(x, y, x + 7, y, P5); p.px(x + 8, y + 4, P1); }
  props(p, 660, 716, 180); crate(p, 672, G - 16); crate(p, 690, G - 16); crate(p, 681, G - 32);
  fountain(p, near); 
  // stánky
  for (const [i, x] of [950, 1034, 1118].entries()) { p.rect(x + 4, 172, 64, 28, P2); for (let q = 0; q < 6; q++) p.rect(x + 7 + q * 10, 174, 1, 24, P3); for (let q = 0; q < 4; q++) { const X = x + 12 + q * 15; p.rect(X, 174, 1, 5, B2); [() => { p.disc(X, 184, 3.4, W4); p.rect(X - 1, 179, 3, 3, W5); }, () => p.poly([[X - 3, 179], [X + 3, 179], [X + 1, 192], [X - 1, 192]], A3), () => p.rect(X - 4, 179, 8, 12, [S2, V3, A2, P5][q])][i](); } counter(near, x + 2, 68, 202, goods[i]); }
  props(p, 906, 944, 190); crate(p, 910, G - 16); crate(p, 927, G - 16); sack(p, 916, G - 16, W4, W3);
  // prázdný stánek: trámky, holý pult, nic na něm
  p.rect(1204, 164, 66, 3, W4); p.rect(1204, 167, 66, 1, P1); for (const x of [1206, 1264]) { p.rect(x, 164, 4, 60, W3); p.rect(x, 164, 1, 60, W5); } p.line(1210, 180, 1218, 167, W3, 2); p.line(1264, 180, 1256, 167, W3, 2); counter(near, 1204, 66, 204); p.line(1232, 168, 1236, 178, B2); p.line(1242, 168, 1236, 178, B2);
  // cechovní dům: kámen, schody, čtyři okna, prázdný štít nade dveřmi
  house(p, 1280, { bays: 7, style: 'kamen', wall: 'kost', stone: 'kost', ground: ['okno', 'okno', 'prazdno', 'dvere', 'prazdno', 'okno', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno', 'prazdno', 'okno', 'okno']], roofH: 49, roofKind: 'bridlice', chimney: 210, dormers: [70, 210], seed: 77, shutter: 4, jut: 0 });
  for (const x of [1392, 1448]) column(p, x, 156, G - 4, 10, k); cornice(p, 1378, 1462, 146, k, 6); p.rect(1376, G - 4, 88, 4, k[3]); p.rect(1376, G - 4, 88, 1, k[4]);
  p.poly([[1408, 108], [1432, 108], [1432, 126], [1420, 138], [1408, 126]], W1); p.poly([[1410, 110], [1430, 110], [1430, 125], [1420, 135], [1410, 125]], B2); p.line(1410, 110, 1430, 110, B4); p.line(1414, 120, 1424, 116, B1); p.line(1417, 126, 1426, 122, B1);
  for (const x of [1300, 1540]) ivy(p, x, G, 100, 12, x);
  // lavice u zdi, prosezená
  ashlar(p, 1572, 176, 1696, G, ROCK.pisek, 6, 9, 20); cornice(p, 1568, 1700, 172, ROCK.pisek, 4); moss(p, 1580, 174, 70, 3); near.rect(1584, 208, 96, 3, W4); near.rect(1584, 208, 96, 1, W5); near.rect(1584, 211, 96, 1, P1); for (const x of [1590, 1630, 1670]) { near.rect(x, 211, 4, 13, W2); near.rect(x, 211, 1, 13, W4); }
  p.rect(1652, 184, 30, 20, W2); p.rect(1654, 186, 12, 9, B4); p.rect(1668, 187, 11, 13, B5); for (let i = 0; i < 3; i++) { p.rect(1656, 188 + i * 2, 8, 1, B1); p.rect(1670, 190 + i * 3, 7 - i, 1, B1); }
  // sklad karavan: holá cihla, velká vrata, rampa a jeřáb pod štítem
  ashlar(p, 1840, 62, 2120, G, ROCK.pisek, 44, 10, 20); cornice(p, 1836, 2124, 56, ROCK.pisek, 6); cornice(p, 1840, 2120, 132, ROCK.pisek, 4); for (const x of [1866, 1914, 2046, 2094]) { arch(p, x, 22, 34, ROCK.pisek, (i, j) => (i - x + 40) % 6 === 0 ? W2 : P2, 122); } arch(p, 1980, 76, 80, ROCK.pisek, () => P1); gateDoor(p, 1980, 68, 58); for (let i = -34; i < 34; i++) for (let j = 146; j < 166; j++) if (i * i + (j - 182) ** 2 < 1300 && (i + 60) % 9 < 2) p.px(1980 + i, j, W3);
  p.poly([[1836, 56], [1880, 30], [2080, 30], [2124, 56]], P3); for (let y = 32; y < 56; y += 7) for (let x = 1838; x < 2122; x += 10) if (p.get(x + 4, y + 2) === P3) { p.line(x, y, x + 8, y, P5); p.px(x + 9, y + 4, P1); }
  p.rect(1964, 96, 32, 24, P1); p.rect(1960, 92, 40, 4, W3); p.line(1980, 92, 1980, 76, W2, 3); 
  props(p, 1880, 1936, 184); props(p, 2040, 2130, 144); p.line(2128, 146, 2128, 88, W3, 4); p.line(2126, 146, 2126, 88, W5); p.line(2128, 90, 2172, 84, W3, 3); p.line(2128, 89, 2172, 83, W5); p.line(2130, 112, 2152, 88, W2, 2); for (let a = 0; a < 20; a++) p.disc(2128 + Math.cos(a * .314) * 9, 124 + Math.sin(a * .314) * 9, 1.4, W4); for (const a of [0, 1.57]) p.line(2128 - Math.cos(a) * 8, 124 - Math.sin(a) * 8, 2128 + Math.cos(a) * 8, 124 + Math.sin(a) * 8, W3);
  house(p, 2210, { bays: 4, style: 'omitka', wall: 'medenka', stone: 'kost', ground: ['okno', 'dvere', 'kram', 'okno'], floors: [['okno', 'prazdno', 'okno', 'okno']], roof: 'stit', roofH: 80, roofKind: 'palena', seed: 65, shutter: 1 });
  wagon(p, 2150); stairsDown(p, 1776, k);
  walks(p, place.ledges.filter(l => l.id !== 'kasna' && l.id !== 'vuz'));
  const ground = pavement(w, 41, [P3, W2, W4, W5, W5], { puddles: [[880, 244, 80, 8], [1500, 250, 90, 8], [2010, 240, 70, 7]], big: 12 }); const lamps = [[296, 160], [724, 160], [1188, 142], [1556, 156], [1724, 156], [2136, 160]]; for (const q of lamps) lampPost(p, ...q);
  return { ...vista({ seed: 31, far: { size: .8, tower: .3 }, ribs: -40 }), main: p, near, ground, lamps, back: backRow(2200, [[10, 21], [220, 3], [560, 14], [760, 30], [980, 5], [1200, 61], [1330, 33], [1700, 8]]), stacks: [[384 + 105, 70]],
    signs: [{ x: 460, y: 142, icon: 'dzban' }, { x: 100, y: 146, icon: 'chleb' }, { x: 2300, y: 146, icon: 'klic' }], banners: [{ x: 1352, y: 98, w: 14, h: 44, c: [S3, S2, S1] }, { x: 1474, y: 98, w: 14, h: 44, c: [S3, S2, S1] }], buntings: [[[656, 96], [930, 120], 26, 1], [[930, 120], [1282, 100], 30, 3]],
    awnings: { 'plachta-0': [V4, V2], 'plachta-1': [A2, A1], 'plachta-2': [P5, P3] }, doves: [[746, G], [760, G], [858, G], [872, G], [890, G], [800, 104], [1400, 146], [1440, 146], [1900, 56], [2060, 56]], cats: [[1060, 137 + 87], [2196, 186]], dogs: [[1560, G]],
    laundry: [{ from: 236, to: 336, y: 128, items: [['prosteradlo', 252, TONES.platno], ['kosile', 288, TONES.vino]] }],
    walkers: { usvit: [['nuse', 3], ['nosic', 4], ['ucen', 1]], den: [['kosik', 9], ['nuse', 3], ['kupec', 2], ['nosic', 7], ['pani', 4], ['hul', 12], ['strazny', 5], ['kosik', 16], ['ucen', 2], ['zoldak', 8], ['nuse', 13], ['kupec', 6]], vecer: [['kupec', 2], ['nosic', 7], ['zoldak', 8], ['strazny', 5], ['pani', 4], ['kosik', 9]], noc: [['strazny', 5], ['kapuce', 5], ['zoldak', 8]] },
    chats: [[968, 'kosik', 11, 1, 'den'], [990, 'nuse', 6, -1, 'den'], [1052, 'kupec', 3, 1, 'den'], [1140, 'pani', 5, 1, 'den'], [1162, 'kupec', 9, -1, 'den'], [480, 'zoldak', 2, 1, 'vecer'], [504, 'nosic', 3, -1, 'vecer'], [2090, 'nosic', 12, 1, 'den'], [2110, 'kupec', 8, -1, 'den'], [250, 'ucen', 4, 1, 'den']], shade: [[575, 150, 62, 74], [1942, 146, 76, 78]], fires: [], life };
}
function fountain(p, near) {
  const x = FOUNTAIN, m = ROCK.svetla; p.rect(x - 9, 130, 19, 60, m[2]); column(p, x, 132, 190, 18, m); p.poly([[x - 28, 186], [x + 28, 186], [x + 18, 200], [x - 18, 200]], m[2]); p.rect(x - 28, 186, 57, 5, m[3]); p.rect(x - 28, 186, 57, 1, m[4]); p.rect(x - 28, 191, 57, 1, m[0]); p.line(x + 26, 192, x + 18, 200, m[1]);
  // sedm rybích hlav, prostřední nahoře je suchá
  for (const s of [-1, 1]) for (const [j, l] of [[142, 9], [156, 11], [170, 13]]) { p.limb(x + s * 8, j, x + s * l, j + 1, 4, 3, m[2]); p.disc(x + s * (l - 2), j - 2, 1.4, m[4]); p.px(x + s * (l - 2), j - 2, P1); p.line(x + s * 9, j - 4, x + s * (l - 3), j - 7, m[3]); p.rect(x + s * l + (s < 0 ? -2 : 1), j + 1, 2, 2, V4); }
  p.poly([[x - 7, 126], [x + 8, 126], [x + 5, 106], [x + 11, 104], [x, 96], [x - 9, 104], [x - 4, 107]], m[2]); p.line(x - 4, 107, x - 7, 125, m[4]); p.disc(x, 104, 3, m[3]); p.px(x + 1, 103, P1); p.rect(x - 1, 111, 4, 4, P1); p.line(x + 3, 116, x + 4, 126, m[1]);
  near.rect(x - 60, 210, 121, 14, m[2]); for (let i = -60; i < 60; i += 15) { near.rect(x + i, 211, 1, 13, m[1]); near.rect(x + i + 1, 211, 1, 13, m[3]); } near.rect(x - 63, 206, 127, 5, m[3]); near.rect(x - 63, 206, 127, 1, m[4]); near.rect(x - 63, 211, 127, 1, m[0]); near.rect(x - 60, 222, 121, 2, m[1]); moss(near, x - 50, 208, 30, 4); moss(near, x + 24, 208, 24, 6);
  p.rect(x - 58, 199, 117, 5, A2);
}
function wagon(p, x) { for (const o of [16, 60]) { p.disc(x + o, G - 11, 11, W2); p.disc(x + o, G - 11, 8, P1); for (let a = 0; a < 6; a++) p.line(x + o, G - 11, x + o + Math.cos(a * 1.047) * 9, G - 11 + Math.sin(a * 1.047) * 9, W4); p.disc(x + o, G - 11, 2, B2); } p.rect(x - 2, G - 30, 80, 12, W3); for (let i = 0; i < 80; i += 13) p.rect(x - 2 + i, G - 30, 1, 12, W1); p.rect(x - 2, G - 30, 80, 1, W5); p.rect(x, 186, 76, 9, B3); p.rect(x, 186, 76, 1, B5); for (let i = 5; i < 76; i += 9) p.line(x + i, 187, x + i - 2, 194, B2); p.line(x + 78, G - 22, x + 96, G - 6, W3, 3); }
function life({ S, h, put, seen, add, rnd, near, R }) {
  const x = FOUNTAIN; let rope = 0, v = 0, last = 0;
  return {
    step() { if (seen(x, 80) && R() > .6) add(x + rnd(-54, 54), 203, rnd(-.2, .2), -rnd(.2, .7), R() > .5 ? A4 : B5, 14, .06); v += Math.sin(S.t * .7) * .0006 - rope * .01; v *= .99; rope += v; if (near(x, 62) && Math.abs(h.vx) > 1.2 && S.t > last) { last = S.t + 1.4; S.noise('amb.drip', { x }); } },
    back() {
      if (seen(x, 80)) for (const s of [-1, 1]) for (const [j, l, r] of [[143, 11, 1], [157, 13, .8], [171, 15, .6]]) for (let i = 0; i < 60; i++) { const k = i / 60, X = x + s * (l + 2 + k * 24 * r), Y = j + 2 + k * k * (201 - j); if (Y > 202) break; put(X, Y, (i + (S.t * 40 | 0)) % 7 < 2 ? B5 : (i + (S.t * 40 | 0)) % 7 < 4 ? A4 : A3); }
      if (seen(x, 80)) for (let i = -56; i < 57; i++) if (Math.sin(i * .4 + S.t * 3) + Math.sin(i * .17 - S.t * 2) > .9) put(x + i, 203, A4);
      if (seen(2168)) { const o = Math.sin(rope) * 12; for (let i = 0; i < 46; i++) put(2170 + o * i / 46, 86 + i, W5); for (let j = 0; j < 14; j++) for (let i = -9; i < 9; i++) put(2170 + o + i, 132 + j, j === 0 || i === -9 ? W5 : i === 8 || j === 13 ? W1 : (i + 9) % 6 === 0 ? W2 : W4); }
    },
    punch(px, y) { if (Math.abs(px - x) < 60 && y > 200) { for (let i = 0; i < 16; i++) add(px + rnd(-8, 8), 204, rnd(-1.4, 1.4), -rnd(1, 2.8), i & 1 ? A4 : B5, 40, .12); S.noise('amb.drip', { x }); return true; } if (Math.abs(px - 2170) < 22 && y < 180) { v += h.face * .12; return true; } },
    lights: glow => glow > .1 ? [{ x: 430 - S.cam, y: 196, r: 40 * glow }] : [],
  };
}
