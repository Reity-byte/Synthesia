// Hradby: vnitřní strana městské zdi, posádka, vývěska žoldnéřů a průčelí Kolbiště.
import { TONES } from '../../cloth.js';
import { barrel, crate } from '../paint.js';
import { A1, A2, B1, B2, B3, B4, B5, F2, G, P1, P2, P3, P4, P5, ROCK, S1, S2, V3, V4, V5, W1, W2, W3, W4, W5, arch, ashlar, backRow, canvas, cornice, gateDoor, house, ivy, lampPost, pavement, props, rampart, vista, walks } from './kit.js';

export default function hradby(place) {
  const w = place.width, p = canvas(w), m = ROCK.zed, view = vista({ seed: 23, far: { tower: .4, amp: 44 }, mid: { tower: .2 } });
  // brána, kterou hrdina přišel: tma uvnitř, padací mříž vytažená
  rampart(p, 0, 236, 28, m, 91); arch(p, 96, 60, 92, m, (x, y) => y > G - 9 ? P2 : P1); for (let x = 70; x < 124; x += 9) { p.rect(x, 134, 2, 13, B2); p.poly([[x - 1, 147], [x + 3, 147], [x + 1, 152]], B3); } p.rect(68, 138, 56, 2, B1);
  for (const x of [30, 158]) { p.rect(x, 70, 6, 20, P1); p.rect(x - 2, 90, 10, 3, B3); p.rect(x - 2, 90, 10, 1, B4); } ivy(p, 14, G, 130, 14, 6);
  // zeď běží dál za domy
  rampart(p, 236, 470, 96, m, 47); ivy(p, 462, G, 90, 16, 12);
  // strážnice: nízká, tlustá, mříž v okně
  house(p, 252, { bays: 5, style: 'kamen', stone: 'kost', ground: ['okno', 'prazdno', 'dvere', 'okno', 'okno'], roofH: 0.1, roofKind: 'bridlice', seed: 73, glass: 1, shutter: 3, doorKind: 1 });
  ashlar(p, 246, 136, 460, 148, ROCK.zed, 9, 6, 20); p.rect(246, 141, 214, 1, B4);
  for (const [x, c] of [[272, W4], [280, W3], [288, W4]]) { p.line(x, 176, x + 5, G - 1, c, 2); p.poly([[x - 2, 178], [x, 164], [x + 3, 178]], B3); }
  // vývěska žoldnéřů: kůl, stříška, papíry s přibitými dýkami
  const n = 520; for (const o of [-36, 32]) { p.rect(n + o, 152, 5, G - 152, W2); p.rect(n + o, 152, 1, G - 152, W4); p.rect(n + o + 4, 152, 1, G - 152, P1); } p.rect(n - 36, 162, 73, 42, W2); for (const y of [172, 183, 194]) p.rect(n - 36, y, 73, 1, W1); p.rect(n - 36, 162, 73, 1, W4); p.poly([[n - 43, 160], [n, 144], [n + 44, 160], [n + 44, 164], [n, 149], [n - 43, 164]], P4); p.line(n - 43, 160, n, 144, B3);
  for (const [i, j, a, b, c] of [[-31, 4, 15, 20, B3], [-13, 7, 13, 15, B4], [3, 3, 16, 23, B5], [21, 8, 11, 17, W5], [-12, 25, 12, 13, B3], [-29, 27, 13, 11, B4]]) { p.rect(n + i, 162 + j, a, b, c); p.rect(n + i, 162 + j + b, a, 1, P1); for (let k = 4; k < b - 3; k += 3) p.rect(n + i + 2, 162 + j + k, a - 4 - (k * 7 % 4), 1, B1); p.line(n + i + a / 2, 159 + j, n + i + a / 2, 164 + j, B2, 2); p.px(n + i + a / 2, 159 + j, W5); }
  // cvičiště posádky: panáci, stojany, truhla se zbraněmi
  for (const x of [606, 640]) { p.rect(x, 184, 4, 40, W3); p.rect(x, 184, 1, 40, W5); p.rect(x - 11, 194, 26, 3, W3); p.disc(x + 2, 180, 6, W5); p.disc(x + 3, 181, 4, W4); p.poly([[x - 6, 192], [x + 10, 192], [x + 8, 212], [x - 4, 212]], B2); for (let y = 194; y < 212; y += 4) p.line(x - 5, y, x + 8, y + 1, B1); }
  p.rect(660, 184, 46, 5, W4); p.rect(662, 189, 4, 35, W2); p.rect(700, 189, 4, 35, W2); p.rect(660, 204, 46, 3, W2); for (let i = 0; i < 6; i++) { const x = 667 + i * 6; p.line(x, 170, x, G - 2, i & 1 ? W4 : W3); p.poly([[x - 2, 172], [x, 160 + i % 3 * 3], [x + 2, 172]], i & 1 ? B3 : B4); }
  crate(p, 720, G - 16); barrel(p, 740, G - 24);
  colosseum(p); 
  // sedlář a stáje
  house(p, 1330, { bays: 3, style: 'hrazdeny', wall: 'medenka', stone: 'kost', ground: ['kram', 'dvere', 'okno'], floors: [['okno', 'prazdno', 'okno']], roof: 'stit', roofH: 66, roofKind: 'palena', seed: 18, shutter: 1 });
  stable(p, 1500, 1730);
  house(p, 1760, { bays: 4, style: 'omitka', wall: 'slama', stone: 'svestka', ground: ['okno', 'dvere', 'okno', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno'], ['okno', 'prazdno', 'okno', 'okno']], jut: 3, roofH: 35, roofKind: 'bridlice', chimney: 110, seed: 57, pipe: 1, shutter: 4 });
  props(p, 1426, 1470, 188); for (const [x, c] of [[1432, W3], [1450, S1]]) { p.poly([[x - 2, 187], [x + 2, 180], [x + 11, 181], [x + 15, 187], [x + 12, 196], [x + 1, 196]], c); p.line(x + 2, 180, x + 11, 181, W5); p.rect(x + 5, 196, 2, 8, W2); p.rect(x + 4, 203, 4, 3, B2); }
  props(p, 170, 232, 180); props(p, 836, 896, 180); walks(p, place.ledges);
  const lamps = [[484, 160], [586, 158], [812, 160], [1226, 160], [1488, 156], [1744, 158]]; for (const q of lamps) lampPost(p, ...q, true);
  const near = canvas(w); // provazy cvičiště a zábradlí před Kolbištěm
  for (const [a, b] of [[840, 962], [1080, 1202]]) { for (let x = a; x <= b; x += 30) { near.rect(x, G - 17, 4, 18, W2); near.rect(x, G - 17, 1, 18, W4); near.rect(x - 1, G - 19, 6, 3, B2); } for (let x = a; x < b; x++) near.px(x + 2, G - 13 + Math.sin((x - a) % 30 / 30 * Math.PI) * 3, W5); }
  return { ...view, main: p, near, lamps, back: backRow(1900, [[250, 12], [470, 9], [600, 44], [1010, 18], [1290, 52], [1500, 7]], { roofKind: 'bridlice' }), ground: pavement(w, 78, [P2, P3, B1, B2, B3], { puddles: [[300, 242, 70, 8], [760, 250, 90, 8], [1450, 238, 70, 7]] }),
    signs: [{ x: 1326, y: 146, icon: 'bota' }], banners: [{ x: 188, y: 60, w: 16, h: 48 }, { x: 20, y: 100, w: 14, h: 40 }, { x: 390, y: 152, w: 12, h: 26 }, { x: 868, y: 118, w: 20, h: 58, c: [S2, S1, W1] }, { x: 1152, y: 118, w: 20, h: 58, c: [S2, S1, W1] }], pennants: [[846, 34, 30], [1020, 16, 38], [1194, 34, 30]],
    awnings: { 'plachta-sedlar': [W5, W3] }, doves: [[260, 141], [300, 141], [420, 141], [900, 98], [930, 98], [1130, 98], [700, G], [716, G]], dogs: [[1740, G]], cats: [[1650, 142]], fires: [[968, 160], [1072, 160]],
    laundry: [{ from: 1436, to: 1494, y: 146, items: [['kosile', 1442, TONES.modra], ['kalhoty', 1470, TONES.platno]] }],
    walkers: { usvit: [['strazny', 1], ['nosic', 4]], den: [['strazny', 1], ['strazny', 5], ['nosic', 7], ['zoldak', 3], ['ucen', 2], ['zoldak', 8], ['kosik', 9]], vecer: [['strazny', 1], ['zoldak', 3], ['zoldak', 8], ['nosic', 7]], noc: [['strazny', 1], ['strazny', 5]] },
    chats: [[560, 'zoldak', 4, -1, 'den'], [478, 'zoldak', 7, 1, 'den'], [900, 'kosik', 3, 1, 'den'], [924, 'ucen', 8, -1, 'den'], [1236, 'zoldak', 2, -1, 'vecer'], [1210, 'nosic', 6, 1, 'vecer']], shade: [[66, 134, 60, 90]] };
}
/** Průčelí Kolbiště: dvě řady oblouků, nad vchodem kamenné ruce, které drží meč ostřím dolů. */
function colosseum(p) {
  const m = ROCK.pisek, k = ROCK.svetla, a = 820, b = 1220, x = 1020; ashlar(p, a, 104, b, G, k, 31, 13, 30); cornice(p, a - 6, b + 6, 98, k, 6);
  for (let q = a; q < b; q += 40) { p.rect(q + 3, 78, 30, 20, k[2]); p.rect(q + 3, 78, 30, 2, k[4]); p.rect(q + 3, 78, 3, 20, k[3]); p.rect(q + 29, 80, 4, 18, k[1]); }
  for (const q of [858, 906, 1134, 1182]) { arch(p, q, 26, 40, k, (i, j) => j > 146 ? P3 : P2, 160); arch(p, q, 26, 46, k, (i, j) => (i - q + 40) % 7 === 0 ? B1 : P1, G); } for (const q of [882, 930, 1110, 1158]) { p.rect(q - 4, 106, 8, G - 106, k[3]); p.rect(q - 4, 106, 2, G - 106, k[4]); p.rect(q + 3, 106, 1, G - 106, k[1]); }
  cornice(p, a, b, 162, k, 4);
  ashlar(p, 950, 66, 1090, G, m, 5, 13, 28); cornice(p, 944, 1096, 60, m, 6); arch(p, x, 66, 88, m, () => P1); gateDoor(p, x, 58, 60); for (let i = -29; i < 30; i++) for (let j = 136; j < 164; j++) if (i * i + (j - 166) ** 2 < 860 && j < 164 && (i + 60) % 8 < 2) p.px(x + i, j, B2);
  // znak: dvě ruce a meč
  p.line(x, 72, x, 116, B4, 3); p.line(x + 1, 72, x + 1, 116, B2); p.poly([[x - 2, 115], [x + 3, 115], [x, 124]], B4); p.rect(x - 9, 82, 20, 3, W5); p.rect(x - 9, 84, 20, 1, W3); p.disc(x, 71, 3, W5); for (const s of [-1, 1]) { p.limb(x + s * 34, 104, x + s * 14, 96, 6, 5, k[2]); p.limb(x + s * 34, 102, x + s * 14, 94, 4, 3, k[3]); for (let f = 0; f < 4; f++) p.limb(x + s * 12, 90 + f * 4, x + s * 2, 89 + f * 4, 2, 1.6, f & 1 ? k[2] : k[3]); }
  for (const s of [-1, 1]) { const q = x + s * 52; p.rect(q - 4, 166, 9, 5, B1); p.rect(q - 4, 166, 9, 1, B3); p.poly([[q - 3, 171], [q + 4, 171], [q + 1, 184], [q, 184]], B1); }
  p.rect(926, G - 3, 188, 3, k[3]); p.rect(926, G - 3, 188, 1, k[4]);
}
function stable(p, a, b) { // stáje: otevřená stání, sedla, seno
  for (let y = 146; y < G; y++) for (let x = a + 90; x < b; x++) p.px(x, y, y < 154 ? P1 : (x * 7 + (y >> 4) * 3) % 13 === 0 ? P2 : W1); for (let x = a + 90; x <= b; x += 46) { p.rect(x - 3, 146, 6, G - 146, W3); p.rect(x - 3, 146, 2, G - 146, W4); p.rect(x + 2, 146, 1, G - 146, P1); }
  for (const x of [a + 116, a + 162]) { p.poly([[x - 14, G], [x - 13, 196], [x - 6, 188], [x + 12, 190], [x + 16, 198], [x + 15, G]], x > a + 120 ? W3 : B1); p.poly([[x + 6, 192], [x + 13, 172], [x + 24, 180], [x + 26, 186], [x + 17, 188], [x + 16, 200]], x > a + 120 ? W3 : B1); p.poly([[x + 6, 192], [x + 12, 170], [x + 10, 190]], x > a + 120 ? W1 : P2); p.px(x + 18, 179, P1); p.px(x + 25, 184, P1); p.line(x + 14, 170, x + 15, 173, P1); }
  for (const x of [a + 92, a + 138]) { p.rect(x, 200, 44, 3, W4); p.rect(x, 200, 44, 1, W5); p.rect(x, 212, 44, 3, W3); }
  p.poly([[a + 80, 146], [a + 92, 124], [b - 6, 124], [b + 8, 146]], P3); for (let y = 124; y < 146; y += 6) for (let x = a + 80; x < b + 8; x += 8) if (p.get(x, y + 3) === P3) { p.line(x, y, x + 6, y, P5); p.px(x + 7, y + 4, P1); } p.rect(a + 80, 142, b - a - 72, 4, W2);
  for (let k = 0; k < 420; k++) { const u = k * 137 % 97 / 97, v = k * 61 % 89 / 89, h = Math.sqrt(1 - (u * 2 - 1) ** 2 * .9) * 38, x = a + 24 + u * 62, y = G - v * h; p.line(x, y, x + (k % 5 - 2) * 2, y - 4, k % 3 ? W5 : k % 4 ? W4 : S2); } p.rect(a + 30, 184, 50, 2, W5);
}
