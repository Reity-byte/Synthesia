// Dlaň: město v otevřené kamenné ruce mrtvého obra. Zápěstí (brána mezi kostmi), Dlaň (ulice v čarách) a Prsty (věže s okny).
import '../dlan/folk.js';
import { TONES } from '../../cloth.js';
import { rng } from '../../pix.js';
import { barrel, crate } from '../paint.js';
import { A1, A2, A3, A4, B1, B2, B3, B4, B5, D1, D2, F2, F3, F4, G, P1, P2, P3, P4, P5, ROCK, S1, S2, S3, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, arch, ashlar, backRow, bush, canvas, column, cornice, counter, gateDoor, house, ivy, lampPost, moss, pavement, props, sack, vista, walks } from '../city/kit.js';
const BONE = [P2, P3, B1, B2, B3, B4], BLUE = [A3, A2, A1], GREY = [B2, B1, P3];

/** Kus kamenné ruky: tělo prstu nebo kosti s vráskami, prasklinami a mechem. pts = [[x, y, poloměr]…] odspodu nahoru. */
function limb(p, pts, seed, { nail = false, tones = BONE } = {}) {
  const [j0, dd, d, b, l, hi] = tones, r = rng(seed); let last = pts[0];
  for (const q of pts.slice(1)) { const flat = Math.abs(q[0] - last[0]) > Math.abs(q[1] - last[1]), n = Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1])); if (flat) { const [x, y, R] = last; for (let j = -R; j <= 0; j++) for (let i = -Math.sqrt(R * R - j * j); i <= 0; i++) p.px(x + i, y + j, j < -R * .6 || i < -R * .52 ? hi : j < -R * .15 || i < -R * .12 ? l : b); } for (let k = 0; k <= n; k++) { const u = k / n, x = last[0] + (q[0] - last[0]) * u, y = last[1] + (q[1] - last[1]) * u, R = last[2] + (q[2] - last[2]) * u; if (flat) { for (let i = -R; i <= R; i++) for (const o of [0, 1]) { const t = i / R + Math.sin(x * .05) * .06; p.px(x + o, y + i, t < -.6 ? hi : t < -.15 ? l : t < .35 ? b : t < .75 ? d : dd); } continue; } for (let i = -R; i <= R; i++) { const s = i / R, w = Math.sin(y * .05 + seed) * .06 + Math.sin(i * .21 + y * .13) * .04; p.px(x + i, y, s < -.9 ? b : s < -.52 + w ? hi : s < -.12 + w ? l : s < .36 + w ? b : s < .74 + w ? d : dd); p.px(x + i, y + 1, s < -.9 ? b : s < -.52 + w ? hi : s < -.12 + w ? l : s < .36 + w ? b : s < .74 + w ? d : dd); } } last = q; }
  const [tx, ty, tr] = last; for (let y = -tr; y < 1; y++) for (let i = -tr; i <= tr; i++) if (i * i + y * y * 1.25 < tr * tr) { const s = i / tr; p.px(tx + i, ty + y, y < -tr * .6 && s < .3 ? hi : s < -.35 ? hi : s < .1 ? l : s < .5 ? b : d); }
  for (let k = 1; k < pts.length - 1; k++) { const [x, y, R] = pts[k]; for (const [o, a] of [[-6, 1], [0, .86], [7, .95]]) for (let i = -R * a; i < R * a; i++) { const Y = y + o + (i / R) ** 2 * 5 + Math.sin(i * .3 + o) * .8; p.over(x + i, Y, i < -R * .3 ? d : j0); p.over(x + i, Y + 1, i < R * .2 ? hi : b); } }   // vrásky v kloubech
  if (nail) for (let y = 0; y < tr * 1.25; y++) { const w = tr * .56 * Math.sqrt(Math.max(0, 1 - Math.max(0, .35 - y / (tr * 1.25)) ** 2 * 7)); for (let i = -w; i <= w; i++) p.px(tx + i, ty - tr * .5 + y, Math.abs(i) > w - 1.5 || y > tr * 1.2 ? dd : i < -w * .4 ? B5 : i < w * .4 ? B4 : l); }
  const [bx, by] = pts[0]; for (let n = 0; n < pts.length * 2; n++) { let y = by + (ty - by) * r(), x = bx + (tx - bx) * ((y - by) / ((ty - by) || 1)) + (r() - .5) * tr * 1.3; for (let k = 0; k < 7 + r() * 14; k++) { p.over(x, y, dd); p.over(x + 1, y, l); x += (r() - .5) * 2.6; y += 1.4; } }
}
/** Okno a lávka vytesané do prstu. Okna svítí jako domy, zapíšou se do p.windows. */
const pane = (p, x, y, who) => { p.rect(x - 9, y - 4, 19, 3, B3); p.rect(x - 9, y - 4, 19, 1, B5); p.rect(x - 8, y + 24, 17, 2, B4); p.windows.push({ x, y, who, kind: 0 }); };
/** Čára v dlani: rýha v dlažbě, kterou vyplnili jinou barvou. */
function lines(g, w, list, c) { for (const [x0, x1, y, amp, seed] of list) for (let x = x0; x < Math.min(w, x1); x++) { const Y = y + Math.sin((x - x0) / (x1 - x0) * Math.PI) * amp + Math.sin(x * .05 + seed) * 1.3; g.px(x, Y, c[0]); g.px(x, Y + 1, c[1]); g.px(x, Y + 2, c[2]); } return g; }
/** Dálka: prsty nad městem, za nimi hory Popelce. */
function hand(seed, shift) {
  const v = vista({ seed, far: { base: 190, amp: 18, size: .6, tower: .05 }, mid: { base: 200, amp: 22 }, ribs: -400 }), p = canvas(1100);
  [[120, 232, 58, 28, 1], [292, 236, 26, 34, 2], [470, 238, 8, 37, 3], [640, 236, 30, 33, 4], [800, 230, 82, 24, 5]].forEach(([x, b, t, r, s]) => limb(p, [[x, b, r + 8], [x + 3, b - (b - t) * .42, r + 3], [x + 7, b - (b - t) * .74, r], [x + 9, t + r, r - 3]], s, { tones: [P2, P3, P4, P5, P5, D1] }));
  for (const [x, y] of [[112, 120], [130, 160], [284, 90], [306, 130], [464, 70], [486, 116], [470, 160], [640, 100], [660, 142], [806, 130], [796, 168]]) { p.rect(x, y, 5, 8, P2); p.rect(x + 1, y + 1, 3, 5, F2); p.rect(x - 1, y + 8, 7, 1, D1); }
  v.layers.splice(1, 0, { pix: p, k: .2, x: shift, depth: 'FAR' }); return v;
}
const banner = (x, y, c, h = 46, w = 15) => ({ x, y, w, h, c });

export function zapesti(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla, z = ROCK.zed;
  // dvě kosti předloktí drží bránu, mezi nimi je napůl modrá, napůl šedá brána
  ashlar(p, 0, 118, 780, G, z, 5, 12, 26); cornice(p, -2, 782, 112, z, 5); for (let x = 0; x < 780; x += 24) { p.rect(x, 96, 14, 16, z[2]); p.rect(x, 96, 14, 2, z[4]); p.rect(x + 12, 98, 2, 14, z[1]); }
  limb(p, [[92, G + 4, 52], [104, 150, 34], [118, 66, 31], [124, 6, 42]], 11); limb(p, [[770, G + 4, 46], [762, 150, 30], [752, 70, 28], [746, 10, 40]], 12);
  arch(p, 420, 70, 92, k, () => P1); gateDoor(p, 420, 64, 74); for (let y = 142; y < G; y++) for (let x = 388; x < 420; x++) if (p.get(x, y) >= W1 && p.get(x, y) <= W3 && (x + y * 3) % 7) p.px(x, y, (x & 7) < 2 ? A1 : A2); p.disc(420, 122, 11, k[1]); p.disc(420, 122, 9, k[3]); for (let i = 0; i < 4; i++) p.rect(414 + i * 3, 114, 2, 8, k[1]); p.rect(413, 121, 13, 7, k[1]); p.rect(411, 122, 3, 4, k[1]);
  { const l = place.ledges.find(q => q.id === 'kost-0'); ashlar(p, l.x0, l.y, l.x1, l.y + 12, k, 7, 6, 14); for (const x of [l.x0 + 6, l.x1 - 14]) { p.poly([[x, l.y + 12], [x + 10, l.y + 12], [x + 4, l.y + 25]], k[2]); } }
  // stůl obou hejtmanů: jedna deska, jeden kalamář a uprostřed křídou čára
  for (const [x, c] of [[540, BLUE], [660, GREY]]) { p.poly([[x - 44, 178], [x, 146], [x + 46, 178]], c[1]); p.poly([[x, 146], [x + 46, 178], [x + 18, 178]], c[2]); p.line(x - 44, 178, x, 146, c[0], 2); for (const o of [-40, 40]) p.rect(x + o, 178, 3, G - 178, W3); for (let i = -44; i < 46; i += 8) p.poly([[x + i, 178], [x + i + 8, 178], [x + i + 4, 184]], c[1]); }
  near.rect(604, 200, 40, 4, W4); near.rect(604, 200, 40, 1, W5); near.rect(604, 204, 40, 1, P1); for (const x of [607, 637]) near.rect(x, 204, 4, 20, W2); near.rect(623, 200, 1, 4, B5); near.rect(608, 198, 10, 2, B5); near.rect(630, 197, 10, 3, B4); near.rect(622, 195, 4, 5, P2); near.line(624, 195, 629, 187, B5);
  { const l = place.ledges.find(q => q.id === 'bedny'); crate(p, l.x0, G - 16); crate(p, l.x0 + 20, G - 16); crate(p, l.x0 + 9, G - 32); p.rect(l.x0, l.y, 50, 40, W2); for (let i = 0; i < 50; i += 10) { p.rect(l.x0 + i, l.y, 1, 40, W4); p.rect(l.x0 + i + 9, l.y, 1, 40, P1); } p.rect(l.x0, l.y + 16, 50, 4, W3); p.rect(l.x0, l.y + 20, 50, 1, P1); p.rect(l.x0 + 6, l.y + 23, 14, 9, A2); p.rect(l.x0 + 28, l.y + 23, 14, 9, B3); }
  // dům s lešením, plný vojáků obou stran
  house(p, 830, { bays: 5, style: 'hrazdeny', wall: 'kost', stone: 'kost', ground: ['okno', 'dvere', 'okno', 'kram', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno', 'okno'], ['okno', 'prazdno', 'okno', 'okno', 'prazdno']], roofH: 34, roofKind: 'bridlice', chimney: 120, seed: 31, shutter: 2 }); for (const x of [866, 906, 936, 1002]) { p.rect(x, 86, 3, G - 86, W3); p.rect(x, 86, 1, G - 86, W5); }
  // lazaret s velkou bílou plachtou nad dveřmi
  ashlar(p, 1190, 128, 1392, G, k, 17, 12, 26); cornice(p, 1186, 1396, 122, k, 5); p.poly([[1180, 122], [1212, 82], [1370, 82], [1402, 122]], P3); for (let y = 84, r = 0; y < 122; y += 7, r++) for (let x = 1180 + (r & 1) * 5; x < 1402; x += 10) if (p.get(x + 4, y + 3) === P3) { p.line(x, y, x + 8, y, P5); p.px(x + 9, y + 4, P1); if ((x * 7 + y) % 9 < 2) p.rect(x, y + 1, 8, 5, B1); }
  arch(p, 1290, 42, 62, k, () => P1); gateDoor(p, 1290, 38, 48); for (const x of [1216, 1340]) { arch(p, x + 12, 22, 40, k, (i, j) => (i + j) % 9 < 1 ? A2 : A1, 196); } p.rect(1276, 134, 28, 18, B5); p.rect(1287, 136, 6, 14, V3); p.rect(1281, 140, 18, 6, V3); for (const x of [1210, 1370]) { p.rect(x, 212, 24, 3, W4); p.rect(x + 2, 215, 3, 9, W2); p.rect(x + 19, 215, 3, 9, W2); }
  // poslední kost a obchod s botami
  limb(p, [[1460, G + 4, 26], [1466, 178, 19], [1474, 150, 22]], 14); props(p, 1420, 1480, 184); house(p, 1520, { bays: 3, style: 'omitka', wall: 'modra', stone: 'svestka', ground: ['kram', 'dvere', 'okno'], floors: [['okno', 'prazdno', 'okno']], roof: 'stit', roofH: 60, roofKind: 'palena', seed: 44, shutter: 3 });
  walks(p, place.ledges); const lamps = [[330, 158], [500, 160], [806, 160], [1100, 160], [1410, 160], [1650, 160]]; for (const q of lamps) lampPost(p, ...q, true); barrel(p, 1120, G - 24); crate(p, 1140, G - 16); moss(p, 30, 222, 70, 5);
  return { ...hand(41, 60), main: p, near, lamps, back: backRow(1700, [[760, 21], [1060, 33], [1330, 12], [1480, 5]], { roofKind: 'bridlice' }), ground: pavement(w, 61, [P2, P3, B1, B2, B3], { puddles: [[250, 244, 70, 7], [980, 240, 90, 8], [1440, 250, 60, 7]] }),
    signs: [{ x: 1506, y: 150, icon: 'bota' }], banners: [banner(340, 128, BLUE), banner(484, 128, GREY), banner(210, 170, BLUE, 34, 13), banner(560, 104, BLUE, 36), banner(640, 104, GREY, 36)], pennants: [[404, 52, 28]], doves: [[60, 224], [600, 111], [640, 111], [1230, 121], [1250, 121], [1330, 121]], dogs: [[1170, G]], cats: [[1444, 183]], fires: [],
    laundry: [{ from: 1012, to: 1184, y: 150, items: [['kosile', 1030, TONES.modra], ['kalhoty', 1064, TONES.platno], ['kosile', 1100, TONES.platno]] }],
    walkers: { usvit: [['zoldak', 5], ['nosic', 2]], den: [['zoldak', 5], ['zoldak', 9], ['strazny', 1], ['nosic', 7], ['kupec', 3], ['nuse', 6]], vecer: [['zoldak', 5], ['zoldak', 9], ['kosik', 2]], noc: [['strazny', 1], ['strazny', 6]] },
    chats: [[1080, 'zoldak', 4, 1, 'den'], [1104, 'zoldak', 7, -1, 'den'], [1370, 'hul', 3, -1, 'den'], [1000, 'zoldak', 2, 1, 'vecer'], [1024, 'zoldak', 11, -1, 'vecer']], shade: [] };
}

export function dlan(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla, z = ROCK.zed, B = [B1, B2, B3, B4];
  house(p, 60, { bays: 5, style: 'hrazdeny', wall: 'slama', stone: 'kost', ground: ['kram', 'okno', 'dvere', 'okno', 'kram'], floors: [['okno', 'okno', 'prazdno', 'okno', 'okno']], roofH: 40, roofKind: 'palena', chimney: 60, seed: 81, shutter: 1 });
  // hospoda v ohbí palce: palec leží přes střechu
  house(p, 386, { bays: 5, style: 'kamen', wall: 'medenka', stone: 'kost', ground: ['okno', 'prazdno', 'dvere', 'okno', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno', 'okno'], ['okno', 'prazdno', 'okno', 'okno', 'okno']], roofH: 26, roofKind: 'doskova', chimney: 130, seed: 23, glass: 1, shutter: 4 }); limb(p, [[340, G + 6, 40], [328, 132, 32], [346, 72, 29], [424, 34, 23], [500, 36, 17]], 21, { nail: false }); ivy(p, 318, G, 90, 18, 5); arch(p, 470, 34, 54, k, () => P1); gateDoor(p, 470, 30, 42); p.disc(470, 158, 6, F3); p.disc(470, 158, 3, F4);
  // pavlače
  house(p, 640, { bays: 4, style: 'hrazdeny', wall: 'ruze', stone: 'svestka', ground: ['okno', 'dvere', 'kram', 'okno'], floors: [['okno', 'prazdno', 'okno', 'okno'], ['okno', 'okno', 'prazdno', 'okno']], roofH: 36, roofKind: 'palena', seed: 9, shutter: 0 }); props(p, 640, 700, 182); props(p, 706, 800, 140);
  // kašna: malý obr drží misku
  { const x = 878; ashlar(p, 846, 186, 910, G, k, 3, 9, 18); cornice(p, 843, 913, 184, k, 4); p.rect(850, 189, 56, 3, A3); limb(p, [[x, 188, 9], [x + 1, 168, 6], [x, 152, 8]], 4); p.poly([[x - 17, 146], [x + 18, 146], [x + 11, 155], [x - 10, 155]], k[2]); p.rect(x - 18, 144, 37, 3, k[4]); for (const s of [-13, 13]) for (let y = 147; y < 188; y++) p.px(x + s + Math.sin(y * .5), y, y & 1 ? A4 : A3); }
  // radnice: sloupy, hodiny a dva prapory stejně vysoko
  ashlar(p, 960, 92, 1200, G, k, 61, 13, 28); cornice(p, 954, 1206, 86, k, 6); for (const x of [984, 1036, 1124, 1176]) column(p, x, 106, G, 14, k); arch(p, 1080, 52, 76, k, () => P1); gateDoor(p, 1080, 48, 58); for (const x of [1010, 1150]) { pane(p, x, 118, x); pane(p, x, 172, x + 1); } ashlar(p, 1044, 34, 1116, 86, k, 8, 11, 22); cornice(p, 1040, 1120, 30, k, 5); p.poly([[1036, 30], [1080, 2], [1124, 30]], V2); p.line(1036, 30, 1080, 2, V4, 2); p.disc(1080, 58, 17, k[0]); p.disc(1080, 58, 15, B5); for (let a = 0; a < 12; a++) p.px(1080 + Math.cos(a * .5236) * 12, 58 + Math.sin(a * .5236) * 12, P2); p.line(1080, 58, 1080, 47, P2, 2); p.line(1080, 58, 1080, 48, P2); p.line(1080, 58, 1072, 54, P2, 2); p.disc(1080, 58, 1.6, W4); p.rect(956, G - 4, 248, 4, k[3]); p.rect(956, G - 4, 248, 1, k[4]);
  // tržnice pod plachtami, za ní dům s římsou
  house(p, 1286, { bays: 4, style: 'omitka', wall: 'medenka', stone: 'kost', ground: ['okno', 'okno', 'dvere', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno']], roofH: 44, roofKind: 'bridlice', chimney: 40, seed: 64, shutter: 2 }); ashlar(p, 1470, 120, 1540, G, z, 71, 11, 22); arch(p, 1505, 34, 58, z, (x, y) => y > 200 ? P3 : P2); ivy(p, 1530, G, 80, 12, 3);
  counter(near, 1296, 62, 200, (q, x, y, i) => { q.disc(x + 5, y - 3, 3, [S3, V4, W5, S2][i % 4]); q.disc(x + 10, y - 2, 2.6, [V4, W5, S2, S3][i % 4]); q.px(x + 4, y - 5, B5); }); counter(near, 1390, 62, 200, (q, x, y, i) => { q.rect(x + 1, y - 7 - i % 2 * 3, 9, 7 + i % 2 * 3, [A2, B3, A2, B3][i % 4]); q.rect(x + 1, y - 7 - i % 2 * 3, 9, 1, B5); });
  // Dvojákův krám: půl fasády modré, půl šedé
  house(p, 1562, { bays: 5, style: 'omitka', wall: 'modra', stone: 'svestka', ground: ['okno', 'kram', 'dvere', 'kram', 'okno'], floors: [['okno', 'okno', 'prazdno', 'okno', 'okno']], roof: 'stit', roofH: 62, roofKind: 'palena', seed: 27, shutter: 4 });
  { const swap = new Map([[V1, P3], [A1, B1], [A2, B2], [A3, B3]]); for (let y = 90; y < G; y++) for (let x = 1640; x < 1760; x++) { const c = p.get(x, y); if (swap.has(c)) p.px(x, y, swap.get(c)); } } arch(p, 1640, 30, 50, z, () => P1); gateDoor(p, 1640, 28, 40); sack(p, 1600, G); sack(p, 1668, G, B3, B1); barrel(p, 1690, G - 24);
  // sudy, střešní lávka a poslední domy v úpatí malíku
  { const l = place.ledges.find(q => q.id === 'sudy'); for (const x of [l.x0 + 2, l.x0 + 27]) { barrel(p, x, G - 24); } p.rect(l.x0, 196, 50, 4, W3); p.rect(l.x0, 196, 50, 1, W5); for (const x of [l.x0 + 8, l.x0 + 28]) crate(p, x, 184); }
  house(p, 1826, { bays: 5, style: 'hrazdeny', wall: 'kost', stone: 'kost', ground: ['dvere', 'okno', 'kram', 'okno', 'okno'], floors: [['okno', 'prazdno', 'okno', 'okno', 'okno'], ['okno', 'okno', 'okno', 'prazdno', 'okno']], roofH: 30, roofKind: 'doskova', chimney: 100, seed: 90, shutter: 1 }); limb(p, [[2094, G + 6, 48], [2100, 150, 38], [2112, 80, 34], [2128, 20, 34]], 26); for (const [x, y] of [[2092, 150], [2108, 96]]) pane(p, x, y, x); ivy(p, 2060, G, 70, 14, 8);
  walks(p, place.ledges); const lamps = [[300, 158], [590, 160], [830, 160], [936, 158], [1222, 158], [1548, 160], [1760, 160], [2030, 160]]; for (const q of lamps) lampPost(p, ...q);
  const ground = lines(pavement(w, 17, [P3, W2, B2, B3, B4], { puddles: [[620, 246, 60, 6], [1240, 250, 80, 7], [1960, 244, 60, 6]], big: 12 }), w, [[0, 1160, 236, 18, 1], [380, 2160, 262, -24, 4], [1040, 1900, 232, 12, 2]], [S1, S2, S3]);
  return { ...hand(52, -40), main: p, near, lamps, ground, back: backRow(1900, [[230, 6], [520, 14], [1000, 28], [1190, 40], [1410, 11]], {}), signs: [{ x: 500, y: 150, icon: 'luzko' }, { x: 1746, y: 148, icon: 'klic' }], banners: [banner(1022, 96, BLUE, 56, 16), banner(1124, 96, GREY, 56, 16)], buntings: [[590, 936, 14, 3], [1222, 1548, 16, 7]], pennants: [], awnings: { 'plachta-0': [A2, A1], 'plachta-1': [B2, B1] }, doves: [[860, 183], [896, 183], [990, 85], [1006, 85], [1160, 85], [1250, G], [1264, G]], dogs: [[1950, G]], cats: [[1520, 119], [660, 181]], fires: [],
    laundry: [{ from: 706, to: 800, y: 96, items: [['kosile', 716, TONES.platno], ['kalhoty', 752, TONES.modra]] }],
    walkers: { usvit: [['nosic', 1], ['kosik', 4]], den: [['kosik', 4], ['pani', 6], ['kupec', 2], ['zoldak', 8], ['nuse', 5], ['pisar', 3], ['nosic', 1], ['hul', 9], ['ucen', 7]], vecer: [['pani', 6], ['zoldak', 8], ['kosik', 4], ['hul', 9]], noc: [['strazny', 2], ['kapuce', 5]] },
    chats: [[1270, 'kosik', 3, 1, 'den'], [1460, 'pani', 8, -1, 'den'], [930, 'hul', 4, -1, 'den'], [540, 'zoldak', 3, -1, 'vecer'], [518, 'zoldak', 10, 1, 'vecer']], shade: [] };
}

const TIPS = [[190, 44, 60], [560, 50, -20], [1010, 56, -60], [1400, 40, 24]];
export function prsty(place) {
  const w = place.width, p = canvas(w), near = canvas(w), k = ROCK.svetla, z = ROCK.zed;
  for (const [i, [x, R, t]] of TIPS.entries()) limb(p, [[x, G + 6, R + 14], [x + 3, 150, R + 2], [x + 8, 84, R - 3], [x + 10, t + R, R - 6]], 31 + i, { nail: t > 0 });
  // ukazovák: obytná věž, okna a pavlačky
  for (const [x, y] of [[176, 92], [204, 124], [178, 160], [206, 176]]) pane(p, x, y, x + y); { const l = place.ledges.find(q => q.id === 'nehet'); ashlar(p, l.x0, l.y, l.x1, G, k, 5, 9, 20); moss(p, l.x0 + 4, l.y + 1, 60, 3); for (let i = 0; i < 40; i++) { const u = i / 40; p.rect(l.x0 + 20 + i, l.y + 8 + Math.sin(u * Math.PI) * -4, 1, 18, i < 14 ? B5 : B4); } }
  // archiv v nejdelším prstu: brána, řady úzkých oken a svitky ve výklenku
  arch(p, 560, 46, 74, k, () => P1); gateDoor(p, 560, 42, 56); for (const y of [38, 78, 112]) for (const x of [538, 566, 592]) { p.rect(x, y, 7, 20, P1); p.rect(x + 1, y + 2, 5, 17, y === 78 ? F2 : A1); p.rect(x + 1, y + 2, 2, 17, y === 78 ? F3 : A2); p.rect(x - 1, y - 2, 9, 2, k[4]); p.rect(x - 1, y + 20, 9, 2, k[3]); } for (const s of [-1, 1]) { const x = 560 + s * 40; p.rect(x - 6, 160, 13, 22, P2); for (let j = 0; j < 3; j++) { p.rect(x - 5, 164 + j * 6, 11, 4, j & 1 ? W5 : B4); p.disc(x + s * 4, 166 + j * 6, 1.4, W2); } p.rect(x - 8, 182, 17, 2, k[4]); }
  // lešení u archivu: opravují kloub
  for (const x of [692, 742, 762, 840]) { p.rect(x, 78, 3, G - 78, W3); p.rect(x, 78, 1, G - 78, W5); } p.line(694, 220, 742, 184, W2, 2); p.line(764, 180, 840, 144, W2, 2); crate(p, 700, G - 16); p.line(800, 80, 800, 138, W4); p.rect(794, 128, 13, 10, W3); p.rect(794, 128, 13, 1, W5);
  // Prostředník: schody nahoru k vyhlídce
  arch(p, 1010, 40, 66, k, (x, y) => y > 178 ? (y - 178) % 7 < 2 ? B3 : B1 : P1); for (let y = 150, n = 0; y > 4; y -= 13, n++) { const x = 1010 + Math.sin(n * 1.1) * 42; p.rect(x - 6, y, 13, 3, k[4]); p.rect(x - 6, y + 3, 13, 1, k[0]); } for (const [x, y] of [[994, 104], [1030, 62], [992, 24]]) pane(p, x, y, x + y);
  // Malíček: Matějova dílna se zvonky
  house(p, 1100, { bays: 2, style: 'hrazdeny', wall: 'slama', stone: 'kost', ground: ['okno', 'dvere'], floors: [], roof: 'stit', roofH: 46, roofKind: 'doskova', seed: 12, shutter: 0, chimney: 20 });
  for (const x of [1200, 1246, 1258, 1328]) { p.rect(x, 104, 4, G - 104, W2); p.rect(x, 104, 1, G - 104, W4); p.rect(x + 3, 104, 1, G - 104, P1); } p.rect(1194, 102, 144, 5, W3); p.rect(1194, 102, 144, 1, W5); for (const [x, y, r] of [[1216, 112, 6], [1236, 110, 4], [1276, 112, 8], [1300, 110, 5], [1318, 113, 7]]) { p.line(x, 107, x, y, B2); for (let j = 0; j < r * 2; j++) { const q = r * .45 + (j / (r * 2)) ** 2 * r * .6; for (let i = -q; i <= q; i++) p.px(x + i, y + j, i < -q * .3 ? W5 : i > q * .5 ? W2 : W4); } }
  for (const [x, y] of [[1392, 110], [1418, 148]]) pane(p, x, y, x + y); ivy(p, 1370, G, 60, 14, 4);
  // konec prstů: zábradlí nad propastí
  for (let x = 1510; x < w; x += 16) { p.rect(x + 3, 198, 7, 24, k[2]); p.rect(x + 3, 198, 2, 24, k[4]); p.rect(x + 9, 199, 1, 22, k[0]); } p.rect(1504, 192, w - 1504, 6, k[3]); p.rect(1504, 192, w - 1504, 1, k[4]); p.rect(1504, 198, w - 1504, 1, k[0]);
  for (const [x, r] of [[340, 9], [430, 11], [880, 10], [910, 7], [1080, 8], [1490, 10]]) { p.rect(x - 9, 214, 18, 10, k[2]); p.rect(x - 9, 214, 18, 1, k[4]); bush(p, x, 206, r, x); }
  walks(p, place.ledges); const lamps = [[80, 160], [360, 158], [470, 160], [660, 160], [900, 158], [1090, 160], [1180, 160], [1480, 158]]; for (const q of lamps) lampPost(p, ...q, true);
  const v = vista({ seed: 66, far: { base: 200, amp: 14 }, mid: { base: 214, amp: 16 }, ribs: -400 });
  return { ...v, main: p, near, lamps, back: backRow(1500, [[300, 17], [660, 50], [1160, 36]], { wall: 'kost', roofKind: 'bridlice' }), ground: lines(pavement(w, 88, [P2, P4, B2, B3, B4], { puddles: [[740, 246, 70, 7]], big: 16 }), w, [[0, 900, 240, 10, 3], [700, 1680, 256, -8, 6]], [S1, S2, S3]),
    signs: [], banners: [banner(520, 150, [V4, V3, V1], 40, 12), banner(588, 150, [V4, V3, V1], 40, 12)], doves: [[262, 183], [300, 183], [1540, 191], [1556, 191], [1600, 191], [860, G], [874, G]], cats: [[812, 139]], dogs: [], fires: [], awnings: {},
    walkers: { usvit: [['mnich', 3]], den: [['pisar', 4], ['pisar', 8], ['mnich', 3], ['pani', 5], ['hul', 6], ['kosik', 7]], vecer: [['pisar', 4], ['mnich', 3], ['hul', 6]], noc: [['strazny', 3], ['kapuce', 8]] },
    chats: [[610, 'pisar', 6, -1, 'den'], [1560, 'pani', 5, 1, 'vecer'], [1584, 'zoldak', 9, -1, 'vecer']], shade: [] };
}
