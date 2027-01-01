// Kovárny: otevřené výhně, trubky, vodní nádrž a hala, kde se lijí zvony. Žár je vidět i ve dne.
import { barrel, crate } from '../paint.js';
import { A1, A2, A3, A4, B1, B2, B3, B4, B5, F1, F2, F3, F4, G, P1, P2, P3, P4, P5, ROCK, S1, S2, S3, V2, V3, W1, W2, W3, W4, W5, arch, ashlar, backRow, canvas, cornice, gateDoor, house, lampPost, pavement, props, rampart, vista, walks } from './kit.js';

const FORGES = [418, 508], STACKS = [[1098, 22, 34], [1214, 10, 40], [1560, 30, 30]], SPOUT = [1010, 150];
export default function kovarny(place) {
  const w = place.width, p = canvas(w), near = canvas(w), t = ROCK.tmava, z = ROCK.zed;
  // zpátky na trh
  ashlar(p, 0, 96, 176, G, z, 9, 11, 24); cornice(p, -2, 180, 90, z, 6); arch(p, 90, 66, 88, z, (x, y) => { const o = Math.abs(x - 90), road = 8 + Math.max(0, y - 186) * .7; if (y > 186 && o < road) return y % 6 === 0 || (x + (y / 6 | 0) * 5) % 11 === 0 ? P2 : B1; const top = 180 - (o - 6) * 1.1; if (o > 6 && y > top) return y < top + 3 ? P2 : (o % 9 > 3 && o % 9 < 7 && (y + o) % 16 < 5 && y < 206) ? W5 : x < 90 ? P4 : P3; return y > 172 ? A4 : A3; }); for (let x = 14; x < 170; x += 38) { p.rect(x, 104, 10, 14, P1); p.rect(x, 104, 10, 1, z[4]); }
  soot(p, 0, 176, 96, 30);
  house(p, 194, { bays: 3, style: 'hrazdeny', stoneBase: 1, wall: 'ruze', stone: 'svestka', ground: ['okno', 'dvere', 'prazdno'], floors: [['okno', 'okno', 'okno']], roofH: 42, roofKind: 'bridlice', chimney: 70, seed: 34, glass: 1, shutter: 3, jut: 3, doorKind: 1 });
  coal(p, 330, 376, 186);
  // dvě otevřené výhně pod jednou střechou
  ashlar(p, 384, 150, 562, G, t, 21, 10, 22); p.rect(392, 160, 162, 64, P1); for (let x = 392; x < 554; x += 9) for (let y = 160; y < G; y += 8) if ((x * 7 + y * 3) % 5 < 2) p.rect(x, y, 8, 7, P2);
  for (const x of FORGES) { p.poly([[x - 28, 160], [x + 28, 160], [x + 16, 184], [x - 16, 184]], P3); p.line(x - 28, 160, x - 16, 184, P5); p.rect(x - 24, 202, 48, 22, B1); for (let y = 202; y < G; y += 6) for (let i = 0; i < 48; i += 12) p.rect(x - 24 + i + (y & 1) * 5, y, 11, 5, (i + y) % 5 ? B2 : P4); p.rect(x - 26, 200, 52, 3, B3); p.rect(x - 14, 196, 28, 5, F1); }
  for (const x of [384, 462, 556]) { p.rect(x, 146, 7, 78, W2); p.rect(x, 146, 2, 78, W4); } for (let i = 0; i < 7; i++) { const x = 472 + i * 2 + (i > 3 ? 62 : 0); p.line(x, 166, x, 178 + i % 3 * 3, B3); p.rect(x - 1, 178 + i % 3 * 3, 3, 3, B2); }
  p.rect(446, 208, 14, 4, B2); p.rect(446, 208, 14, 1, B4); p.rect(450, 212, 6, 5, B1); p.rect(444, 217, 18, 7, W2); p.rect(534, 208, 14, 4, B2); p.rect(534, 208, 14, 1, B4); p.rect(538, 212, 6, 5, B1); p.rect(532, 217, 18, 7, W2);
  roofLine(p, 378, 566, 112, 34, 3); for (const x of FORGES) brick(p, x - 9, 74, 18, 44, x);
  // trubky nad ulicí: vede se jimi voda a trochu i pára
  pipe(p, 384, 560, 145); pipe(p, 570, 640, 104); p.rect(562, 108, 7, 40, B1); p.rect(562, 108, 2, 40, B3); p.rect(636, 108, 7, 116, B1); p.rect(636, 108, 2, 116, B3); for (const y of [130, 170, 208]) p.rect(634, y, 11, 4, B2);
  // dílna k pronájmu: uklizená, cedule na dveřích
  house(p, 670, { bays: 3, style: 'kamen', wall: 'slama', stone: 'kost', ground: ['okno', 'dvere', 'prazdno'], roofH: 49, roofKind: 'palena', chimney: 92, seed: 90, glass: 1, shutter: 3, doorKind: 1 });
  p.rect(761, 170, 22, 15, W4); p.rect(761, 170, 22, 1, W5); p.rect(761, 184, 22, 1, P1); for (let i = 0; i < 3; i++) p.rect(764, 173 + i * 4, [15, 10, 13][i], 1, W1); barrel(p, 764, G - 24);
  tank(p); 
  // hala: kamenné pilíře, okna plná žáru, vrata
  ashlar(p, 1052, 74, 1604, G, t, 63, 12, 26); cornice(p, 1048, 1608, 68, z, 6); for (const x of [1066, 1160, 1236, 1364, 1512, 1586]) { p.rect(x - 8, 76, 16, G - 76, P4); p.rect(x - 8, 76, 3, G - 76, P5); p.rect(x + 6, 76, 2, G - 76, P1); for (let y = 90; y < G; y += 14) p.rect(x - 8, y, 16, 1, P2); p.rect(x - 11, G - 14, 22, 14, B1); p.rect(x - 11, G - 14, 22, 1, B3); }
  for (const x of [1113, 1198, 1438]) { arch(p, x, 40, 46, z, () => P1, 128); } arch(p, 1300, 84, 108, z, () => P1); arch(p, 1438, 54, 52, z, () => P1, 212);
  p.rect(1240, 86, 120, 18, P2); p.rect(1240, 86, 120, 1, B2); p.rect(1240, 103, 120, 1, P1); for (const [i, o] of [[0, 7], [1, 5], [2, 7], [3, 4], [4, 7], [5, 5], [6, 7]]) { const x = 1252 + i * 16; p.poly([[x - o, 100], [x - o + 2, 92], [x + o - 2, 92], [x + o, 100]], i === 6 ? B1 : W4); p.rect(x - 1, 100, 2, 2, W5); }
  roofLine(p, 1046, 1610, 40, 30, 5); for (const [x, y, q] of STACKS) brick(p, x - q / 2, y, q, 60, x);
  for (const x of [1056, 1128]) p.rect(x, 184, 3, 40, W2); props(p, 1504, 1560, 182); for (const x of [1124, 1210, 1394, 1494]) { p.line(x, 141, x, 124, B1, 2); }
  bell(p, 1642, G, 30); crate(p, 1612, G - 16); crate(p, 1620, G - 32); rampart(p, 1664, w + 20, 60, z, 5);
  walks(p, place.ledges.filter(l => !['uhli', 'trubka-0', 'trubka-1'].includes(l.id)));
  // formy na zvony před halou
  for (const x of [1400, 1470]) { near.rect(x, 214, 40, 10, P3); near.rect(x, 214, 40, 1, P5); near.rect(x + 4, 212, 32, 3, P1); near.rect(x + 5, 212, 30, 1, F2); }
  const lamps = [[350, 158], [648, 158], [1030, 160], [1376, 160]]; for (const q of lamps) lampPost(p, ...q, true);
  return { ...vista({ seed: 52, far: { tower: .5, amp: 50, wall: [P3, P4, P2] }, mid: { tower: .4 }, ribs: 160 }), main: p, near, lamps, ground: pavement(w, 93, [P1, P2, P3, B1, B2], { puddles: [[930, 240, 130, 9], [240, 246, 60, 7]], big: 9 }), back: backRow(1500, [[180, 7], [420, 44], [620, 12], [860, 28], [1080, 9]], { roofKind: 'bridlice', wall: 'ruze' }),
    stacks: [...FORGES.map(x => [x, 70]), ...STACKS.map(([x, y]) => [x, y - 3]), [774, 84]], signs: [{ x: 194, y: 148, icon: 'kovadlina' }], fires: [...FORGES.map(x => [x, 198]), [1420, 213], [1490, 213]], cats: [[700, 95]], doves: [[1010, 74], [1130, 68]],
    walkers: { usvit: [['kovar', 3], ['kovar', 8]], den: [['kovar', 3], ['kovar', 8], ['nosic', 7], ['kovar', 14], ['ucen', 2], ['strazny', 5], ['kupec', 11]], vecer: [['kovar', 3], ['kovar', 14], ['nosic', 7], ['strazny', 5]], noc: [['kovar', 3], ['strazny', 5]] },
    chats: [[790, 'kovar', 4, 1, 'den'], [816, 'kupec', 7, -1, 'den'], [176, 'kovar', 9, -1, 'den'], [152, 'kovar', 6, 1, 'den'], [1230, 'kovar', 12, 1, 'vecer']], shade: [[392, 160, 162, 40], [60, 140, 60, 84], [1260, 116, 80, 108]], life };
}
function soot(p, x0, x1, y, n) { for (let i = 0; i < n; i++) { const x = x0 + i * 37 % (x1 - x0); for (let j = 0; j < 14 + i % 5 * 5; j++) if ((x + j) & 1 && p.get(x, y + j)) p.px(x, y + j, P3); } }
function coal(p, x0, x1, top) { for (let i = 0; i < 260; i++) { const u = i * 73 % 101 / 101, v = i * 41 % 67 / 67, h = (G - top) * Math.min(1, Math.sin(u * Math.PI) * 1.7), x = x0 - 6 + u * (x1 - x0 + 12), y = G - v * h; p.rect(x - 2, y, 5, 4, i % 3 ? P2 : P3); p.rect(x - 1, y, 2, 1, i % 4 ? P4 : B2); } p.rect(x0 + 6, top, x1 - x0 - 12, 1, P5); p.line(x1 - 6, 192, x1 + 8, G - 1, W4, 2); p.rect(x1 - 12, 184, 9, 8, B1); }
function brick(p, x, y, w, h, seed) { for (let j = 0; j < h; j += 5) for (let i = -(j / 5 & 1) * 4; i < w; i += 9) for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) if (i + a >= 0 && i + a < w) p.px(x + i + a, y + j + b, i + a < 3 ? S2 : i + a > w - 5 ? P3 : (i * 7 + j * 3 + seed) % 11 < 3 ? P4 : S1); for (let j = 4; j < h; j += 5) p.rect(x, y + j, w, 1, P2); p.rect(x - 3, y - 5, w + 6, 6, P4); p.rect(x - 3, y - 5, w + 6, 1, P5); p.rect(x - 3, y, w + 6, 1, P1); p.rect(x - 1, y + 12, w + 2, 3, B1); p.rect(x - 1, y + 12, w + 2, 1, B3); }
function pipe(p, x0, x1, y) { p.rect(x0, y, x1 - x0, 8, B1); p.rect(x0, y, x1 - x0, 1, B4); p.rect(x0, y + 1, x1 - x0, 2, B2); p.rect(x0, y + 7, x1 - x0, 1, P1); for (let x = x0; x <= x1; x += 44) { const X = Math.min(x, x1 - 5); p.rect(X, y - 1, 5, 11, B2); p.rect(X, y - 1, 2, 11, B4); p.rect(X + 1, y + 9, 3, 1, P1); } for (let x = x0 + 20; x < x1; x += 88) { p.disc(x, y - 2, 3, S1); p.disc(x, y - 2, 1, P1); } }
function roofLine(p, x0, x1, y, h, seed) { p.poly([[x0, y + h], [x0 + h * .7, y], [x1 - h * .7, y], [x1, y + h]], P2); for (let j = 0, k = 0; j < h; j += 7, k++) for (let x = x0 + (k & 1) * 5; x < x1; x += 10) if (p.get(x + 4, y + j + 3) === P2) { const t = (x * 13 + j * 5 + seed) % 9; p.rect(x, y + j, 9, 6, t < 2 ? P4 : t < 7 ? P3 : B1); p.rect(x, y + j, 9, 1, P5); p.rect(x + 9, y + j, 1, 6, P1); } p.rect(x0 - 2, y + h - 1, x1 - x0 + 4, 4, W2); p.rect(x0 - 2, y + h - 1, x1 - x0 + 4, 1, W4); p.rect(x0 - 2, y + h + 3, x1 - x0 + 4, 1, P1); }
function tank(p) { // dřevěná nádrž na nohou, z ní trubka do hutě
  for (const x of [900, 948, 998]) { p.rect(x, 150, 7, 74, W2); p.rect(x, 150, 2, 74, W4); p.rect(x + 6, 150, 1, 74, P1); } p.line(904, 220, 950, 176, W2, 3); p.line(1000, 220, 954, 176, W2, 3); for (let x = 896; x < 1008; x++) { const u = (x - 896) / 112, c = u < .14 ? W3 : u < .42 ? W4 : u < .8 ? W3 : W2; for (let y = 84; y < 140; y++) p.px(x, y, (x - 896) % 9 === 8 ? W1 : (x - 896) % 9 === 0 && u < .7 ? W5 : c); } for (const y of [92, 112, 132]) { p.rect(895, y, 114, 4, B1); p.rect(895, y, 70, 1, B3); } p.poly([[890, 84], [952, 62], [1014, 84]], P3); p.line(890, 83, 952, 61, P5, 2); p.rect(949, 54, 6, 8, W4); props(p, 846, 890, 182);
  p.rect(1006, 122, 46, 7, B1); p.rect(1006, 122, 46, 1, B3); p.rect(1008, 128, 6, 20, B1); p.rect(1008, 128, 2, 20, B3); p.rect(996, 196, 34, 28, W3); for (let i = 0; i < 34; i += 7) p.rect(996 + i, 196, 1, 28, W1); p.rect(995, 199, 36, 3, B2); p.rect(995, 216, 36, 3, B2); p.rect(996, 195, 34, 2, A3); }
function bell(p, x, y, r) { for (let j = 0; j < 46; j++) { const k = j / 46, q = j < 8 ? 8 + j : 14 + k ** 3 * 16; for (let i = -q; i <= q; i++) { const u = i / q; p.px(x + i, y - 46 + j, u < -.6 ? W3 : u < -.2 ? W5 : u < .3 ? W4 : u < .7 ? W3 : W2); } } for (const j of [14, 38, 41]) p.rect(x - 14 - (j > 30 ? 9 : 0), y - 46 + j, 29 + (j > 30 ? 18 : 0), 1, W2); p.rect(x - 4, y - 52, 9, 7, W3); p.line(x + 4, y - 30, x + 9, y, P1); p.line(x + 5, y - 30, x + 2, y - 14, P1); }
function life({ S, h, put, seen, add, rnd, near, R, easel, wx }) {
  let beat = [0, .5], pour = 0, said = 0; const WIN = [[1113, 84, 40, 42], [1198, 84, 40, 42], [1438, 84, 40, 42], [1438, 162, 54, 50], [1300, 118, 84, 106]];
  return {
    step() {
      FORGES.forEach((x, i) => { const k = (S.t * .9 + beat[i]) % 1; if (k < 1 / 54 && seen(x)) { for (let n = 0; n < 8; n++) add(x + 34, 207, rnd(-1.6, 1.6), -rnd(.4, 2), n % 3 ? F3 : F4, 20, .12, true); S.noise('amb.anvil.near', { x: x + 34, gain: near(x, 240) ? .7 : 0 }); } });
      pour = S.t % 9; if (pour > 6 && seen(1300) && R() > .3) add(1300 + rnd(-10, 10), 196, rnd(-1.2, 1.2), -rnd(.6, 2.4), R() > .5 ? F3 : F4, 34, .1, true);
      if (seen(SPOUT[0]) && R() > .5) add(SPOUT[0] + rnd(-8, 8), 195, rnd(-.3, .3), -rnd(.2, .8), A4, 14, .08);
      if (S.t % 5 < .02 && seen(570)) S.steam = 50; if (S.steam) { S.steam--; add(566 + rnd(-2, 2), 104, rnd(-.5, .5), -rnd(.6, 1.4), R() > .5 ? B4 : B3, 40, -.006); }
      if (near(1300, 50) && S.t > said) { said = S.t + 6; for (let i = 0; i < 10; i++) add(1300 + rnd(-30, 30), 210, rnd(-.4, .4), -rnd(.4, 1.4), F3, 50, -.004, true); }
    },
    back() {
      for (const [x, y, w, H] of WIN) if (seen(x, 60)) for (let j = 0; j < H; j++) for (let i = -w / 2 + 1; i < w / 2; i++) { const r = w / 2; if (j < r && i * i + (j - r) ** 2 > r * r - 8) continue; const n = Math.sin(i * .3 + S.t * 2 + j * .1) + Math.sin(i * .13 - S.t * 3 + j * .23), hot = j / H + n * .1; if (w > 80 ? (Math.abs(i % 14) < 1 || j === 46) && j < 46 : i % 10 === 0 || j % 16 === 15) { put(x + i, y + j, P1); continue; } put(x + i, y + j, hot > .86 ? F3 : hot > .6 ? F2 : hot > .4 ? F1 : hot > .2 ? S1 : P2); }
      if (seen(1300, 80)) { for (let i = -13; i < 14; i++) for (let j = 0; j < 16; j++) if (Math.abs(i) < 14 - j * .4) put(1300 + i, 166 + j, i < -8 ? B2 : i > 8 ? P1 : j === 0 ? pour > 5 ? F4 : F3 : P3); if (pour > 6) for (let j = 0; j < 30; j++) for (let i = -1; i < 2; i++) put(1300 + i + Math.sin(j * .3 + S.t * 20) * .5, 180 + j, i ? F3 : F4, 3); for (let i = -20; i < 21; i++) put(1300 + i, 211, F3, 3); const m = Math.sin(S.t * 1.3) * 12; for (const [o, l] of [[-28 + m * .4, 26], [28 + m * .3, 24]]) for (let j = 0; j < l; j++) for (let i = -4 + (j < 6 ? 1 : 0); i < 4; i++) put(1300 + o + i, G - l + j, P1); }
      FORGES.forEach((x, i) => { if (!seen(x)) return; const k = (S.t * .9 + beat[i]) % 1, up = k < .8 ? k / .8 : 1 - (k - .8) / .2, X = x + 22, Y = 196; for (let j = 0; j < 30; j++) for (let q = -5; q < 5; q++) put(X + q, Y - 8 + j, q < -3 ? P4 : j > 8 && q > 0 && j < 26 ? W2 : P3); easel.disc(wx(X) + 1, Y - 12, 4, S1); easel.disc(wx(X) + 1, Y - 13, 3, S2); const a = -2.2 + (1 - up) * 2.2, ex = X + 4 + Math.cos(a) * 14, ey = Y - 2 + Math.sin(a) * 14; easel.seg(wx(X) + 2, Y - 4, wx(ex), ey, S1); easel.box(wx(ex) - 3, ey - 2, 7, 5, B2); easel.box(wx(ex) - 3, ey - 2, 7, 1, B4); });
      if (seen(SPOUT[0])) for (let j = 0; j < 46; j++) for (let i = -1; i < 2; i++) put(SPOUT[0] + 1 + i, SPOUT[1] + j, (j + (S.t * 60 | 0) + i) % 6 < 2 ? B5 : i ? A3 : A4);
    },
    lights: () => [...WIN.map(([x, y, w, H]) => ({ x: x - S.cam, y: y + H * .6, r: w * .9 + Math.sin(S.t * 9 + x) * 2 })), ...FORGES.map(x => ({ x: x - S.cam, y: 196, r: 46 }))],
    punch(px, y) { if (px > 384 && px < 645 && y < 200) { S.steam = 40; S.noise('amb.anvil.near', { x: px, gain: .5 }); return true; } if (Math.abs(px - 1642) < 30) { S.noise('world.chime', { x: 1642 }); return true; } },
  };
}
