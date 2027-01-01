// Lidé Rady vah. Zřízenci a stěhováci mají tělo a údery Jíry, měřič Vrány; radní Olovnice je celý vlastní.
// Olovnice: vysoký, šedý, na hlavě klobouk jako závaží, v ruce přezmen: vahadlo, na jednom konci miska, na druhém olověná hruška.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { trail, glint } from './motion.js';
import { R, wave, pained, poser, jolt, bend, over, chain } from './arenarig.js';
import { DYE, OVER_JIRA, OVER_VRANA } from './streetfoes.js';
const { P1, P2, P3, P4, S1, S2, S3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3 } = C, TAU = Math.PI * 2;

/** Odznak Rady: olověná plomba na proužku. */
const badge = (p, x, y) => { p.rect(x - 1, y - 4, 3, 4, W5); p.disc(x, y + 1, 2.6, B2); p.px(x - 1, y, B5); };
Object.assign(OVER_JIRA, {
  zrizenec(p, sx, sy, x, y, hx, hy) { // dlouhý úřední kabát do pasu přepásaný, čepice se štítkem, kotouč pásky na boku
    p.poly([[sx - 11, sy + 2], [sx - 6, sy - 1], [sx + 7, sy - 1], [sx + 11, sy + 3], [x + 11, y + 8], [x - 11, y + 8]], A2); p.poly([[sx - 11, sy + 2], [sx - 6, sy], [x - 6, y + 7], [x - 11, y + 8]], A3); p.line(sx + 9, sy + 3, x + 10, y + 7, A1, 2);
    p.line(sx + 2, sy + 1, x + 2, y + 7, A1); for (let i = 0; i < 4; i++) p.px(sx + 4, sy + 3 + i * 4, B5); p.rect(x - 11, y, 22, 2, W2); p.rect(x + 1, y, 3, 2, W5); badge(p, R(sx) - 4, R(sy) + 7);
    p.disc(x - 8, y + 5, 3.6, W5); p.disc(x - 8, y + 5, 1.4, W2);
    p.rect(hx - 1, hy - 1, 9, 3, A1); p.poly([[hx - 2, hy], [hx - 1, hy - 4], [hx + 8, hy - 5], [hx + 9, hy - 1]], A2); p.line(hx - 1, hy - 4, hx + 7, hy - 5, A3); p.rect(hx + 5, hy + 1, 6, 1, P1); p.rect(hx + 4, hy - 3, 2, 2, B5);
  },
  stehovak(p, sx, sy, x, y, hx, hy) { // nátělník, popruhy přes ramena, na zádech cizí židle
    for (const [a, b, c, d] of [[-16, -12, -16, 8], [-25, -3, -25, 8], [-25, -3, -14, -3], [-25, 8, -14, 8]]) p.line(sx + a, sy + b, sx + c, sy + d, W4, 2); p.line(sx - 17, sy - 12, sx - 17, sy + 6, W5); p.rect(sx - 24, sy - 1, 8, 3, W3);
    p.poly([[sx - 10, sy + 2], [sx - 5, sy], [sx + 6, sy], [sx + 10, sy + 3], [x + 11, y + 4], [x - 11, y + 4]], B3); p.poly([[sx - 10, sy + 2], [sx - 5, sy], [x - 5, y + 3], [x - 11, y + 4]], B4); for (const j of [6, 11, 16]) p.line(sx - 10, sy + j, sx + 10, sy + j, A2);
    for (const o of [-6, 5]) { p.line(sx + o, sy - 1, x + o * 1.3, y + 2, W2, 3); p.line(sx + o - 1, sy - 1, x + o * 1.3 - 1, y + 2, W3); } p.rect(x - 11, y + 1, 23, 3, W1); badge(p, R(x), R(y) + 3);
    p.poly([[hx - 1, hy + 2], [hx, hy - 3], [hx + 6, hy - 3], [hx + 8, hy + 1]], W4); p.line(hx, hy - 2, hx + 5, hy - 3, W5); p.px(hx - 2, hy + 2, W4); p.px(hx - 3, hy + 3, W4);
  },
});
OVER_VRANA.meric = (p, X, Y, q, t) => { // vysoká čapka, brýle a krejčovský metr, který za ním vlaje
  p.poly([[X + 1, Y + 1], [X + 1, Y - 9], [X + 7, Y - 8], [X + 8, Y + 1]], A2); p.line(X + 2, Y - 8, X + 2, Y, A3); p.rect(X - 1, Y, 11, 2, A1); p.rect(X + 4, Y - 6, 2, 2, B5); p.rect(X + 3, Y + 3, 3, 3, B4); p.rect(X + 7, Y + 3, 2, 3, B4); p.px(X + 4, Y + 4, P1); p.px(X + 7, Y + 4, P1);
  let x = X + 1, y = Y + 9; for (let i = 0; i < 16; i++) { const nx = x - 1.1 - q.fly * .06, ny = y + .7 + Math.sin(t * 6 - i * .7) * .7; p.line(x, y, nx, ny, W5, 2); if (i % 3 === 1) p.px(nx, ny, P1); x = nx; y = ny; }
};
DYE.meric = new Map([[A1, A1], [P3, A1], [P4, A2]]);

// ============ Radní Olovnice ============
const OX = 150, OY = 140, buf = new Pix(320, 160), FORE = 36, AFT = 18;
// g = ruka na vahadle, a = úhel vahadla (kladný = přední konec dolů), w = kde je hruška (null = visí), h2 = druhá ruka, pan = miska v ruce jako lopata
const Q = o => ({ x: 0, hy: -21, lean: 0, f: [6, 0], b: [-5, 0], g: [11, -32], a: -.5, h2: [-9, -24], hd: [0, 0], w: [0, 0], free: 0, tail: 0, ...o });
const T = {
  vahadlo: { // přezmen za rameno, miska vzadu nad hlavou, pak rovně vpřed
    s: [[.45, Q({ x: -4, hy: -19, lean: -6, f: [12, 0], b: [-10, 0], g: [-8, -40], a: -2.5, h2: [12, -34] }), 'snap'], [1, Q({ x: -7, hy: -18, lean: -8, f: [14, 0], b: [-13, 0], g: [-12, -40], a: -2.65, h2: [10, -36], hd: [1, 0] })]],
    a: [[1, Q({ x: 8, hy: -16, lean: 10, f: [21, 0], b: [-15, 0], g: [27, -31], a: .02, h2: [-13, -28], hd: [2, 1], tail: 7 }), 'lin']], r: [[.5, Q({ x: 7, hy: -16, lean: 8, f: [20, 0], b: [-13, 0], g: [24, -29], a: .15 })]] },
  zavazi: { // hrušku vytáhne nad hlavu, celý se natáhne a hodí ji obloukem dolů
    s: [[.3, Q({ hy: -16, lean: 4, f: [11, 0], b: [-10, 0], g: [6, -22], a: -2.2, w: [-20, -6], free: 1 }), 'snap'], [1, Q({ x: -5, hy: -22, lean: -8, f: [14, -3], b: [-13, 0], g: [-5, -58], h2: [-10, -54], a: -2.4, w: [-20, -84], free: 1, hd: [0, -2] })]],
    a: [[.5, Q({ x: 5, hy: -18, lean: 8, f: [18, 0], b: [-13, 0], g: [18, -46], h2: [12, -44], a: -2.2, w: [44, -56], free: 1, tail: 6 }), 'lin'], [1, Q({ x: 8, hy: -14, lean: 14, f: [21, 0], b: [-14, 0], g: [25, -29], h2: [19, -28], a: -2.4, w: [46, -7], free: 1, hd: [2, 3], tail: 8 }), 'lin']],
    r: [[.6, Q({ x: 7, hy: -14, lean: 12, f: [20, 0], b: [-13, 0], g: [22, -26], h2: [16, -25], a: -2.4, w: [46, -6], free: 1, hd: [2, 4] })]] },
  nabrat: { // dřep, miska u země, pak nahoru
    s: [[.45, Q({ hy: -13, lean: 6, f: [13, 0], b: [-11, 0], g: [2, -18], a: .42, h2: [-12, -22] }), 'snap'], [1, Q({ hy: -11, lean: 7, f: [14, 0], b: [-12, 0], g: [0, -16], a: .4, h2: [-14, -20], hd: [1, -2] })]],
    a: [[1, Q({ hy: -23, lean: -2, f: [5, -2], b: [-5, 0], g: [9, -48], a: -1.25, h2: [-10, -26], hd: [0, -2] }), 'lin']], r: [[.5, Q({ hy: -19, g: [11, -44], a: -1.1 })]] },
  olovo: { // sáhne do brašny, olovo nad hlavou u ucha, druhá ruka míří
    s: [[.35, Q({ x: -2, hy: -18, lean: 3, g: [13, -30], a: -1.4, h2: [-6, -20] }), 'snap'], [1, Q({ x: -6, hy: -19, lean: -8, f: [13, -1], b: [-11, 0], g: [17, -37], a: -1.5, h2: [-15, -56], hd: [1, -1] })]],
    a: [[1, Q({ x: 5, hy: -18, lean: 9, f: [16, 0], b: [-12, 0], g: [3, -28], a: -1.9, h2: [25, -42], hd: [2, 0], tail: 6 }), 'snap']], r: [[.4, Q({ x: 4, hy: -18, lean: 7, f: [15, 0], g: [4, -28], a: -1.7, h2: [20, -26] })]] },
  vyvazit: { // vahadlo vodorovně před prsa, široký postoj, pak se s ním celý otočí
    s: [[.35, Q({ hy: -17, lean: 0, f: [14, 0], b: [-13, 0], g: [6, -36], a: 0, h2: [-9, -36] }), 'snap'], [1, Q({ hy: -14, lean: -4, f: [17, 0], b: [-16, 0], g: [4, -31], a: 0, h2: [-12, -31], hd: [0, 2] })]],
    a: [[1, Q({ hy: -15 })]], live: v => { const u = v.progress * TAU * 2, c = Math.cos(u); return { hy: -15, lean: -c * 3, g: [c * 9, -29], a: c >= 0 ? 0 : Math.PI, spin: Math.max(.25, Math.abs(c)), h2: [-c * 11, -30], f: [9 + c * 4, 0], b: [-9 - c * 4, 0], tail: 7 * Math.sin(u) }; },
    rFrom: Q({ hy: -15, lean: 9, g: [16, -24], a: .4 }), r: [[.7, Q({ hy: -14, lean: 9, g: [15, -22], a: .5, hd: [2, 4] })]] },
  vystehovat: { // misku opře o zem jako lopatu, hrábne nohou a běží
    s: [[.35, Q({ x: -3, hy: -17, lean: 3, f: [10, 0], b: [-13, 0], g: [3, -26], a: .5, h2: [-8, -30] }), 'snap'], [1, Q({ x: -10, hy: -15, lean: 9, f: [3, 0], b: [-24, 0], g: [-5, -24], a: .5, h2: [-15, -29], hd: [3, 2] })]],
    a: [[1, Q({ hy: -16, lean: 12, g: [9, -25], a: .5 })]], live: v => { const c = v.t * 3.2 * TAU, s = Math.sin(c), d = Math.cos(c); return { f: [s * 15 - 2, Math.min(0, -d * 6)], b: [-s * 15 - 2, Math.min(0, d * 6)], hy: -16 - Math.abs(s) * 2, lean: 12, g: [9, -25 + s], a: .5, h2: [0, -29 + s], tail: 11, hd: [2, 2] }; },
    rFrom: Q({ x: 2, hy: -17, lean: 5, g: [10, -26], a: .4 }), r: [[.5, Q({ hy: -17, lean: -2, g: [11, -29], a: 0 })]] },
  plomba: { // zády k boji: obě ruce nahoře u dveří a krátké údery
    s: [[.15, Q({ hy: -21, lean: 2, g: [-10, -26], a: -1.9, h2: [11, -46], hd: [1, -1] }), 'snap'], [1, Q({ hy: -21, lean: 2, g: [-10, -26], a: -1.9, h2: [11, -46], hd: [1, -1] })]], a: [[1, Q({ hy: -20, lean: 4, g: [-10, -26], a: -1.9, h2: [14, -42] }), 'snap']], r: [[.4, Q({ hy: -21, lean: -2, h2: [6, -24] })]] },
};
const pose = poser(Q({}), {
  idle: v => { const s = wave(v.t, 1.8) > 0 ? 1 : 0; return { hy: -21 + s, g: [11, -32 + s], h2: [-9, -24 + s], a: -.5 + wave(v.t, 1.8) * .05 }; }, walk: () => ({ g: [10, -33], a: -.7 }), run: () => ({ g: [7, -32], a: -1, h2: [-10, -26], tail: 7 }),
  air: { g: [11, -38], tail: 4 }, hurt: { g: [9, -36], a: -.9 }, stagger: w => ({ hy: -17, g: [14, -24], a: .3 + w * .1, h2: [-12, -32 + w] }), dead: { g: [8, -28], a: .2 },
  kryt: {}, talk: v => ({ h2: [-13, -34 + wave(v.t, 4) * 3], hd: [wave(v.t, 2) > .5 ? 1 : 0, 0] }),
}, T, { stride: 42, step: 8, dash: 13, lift: 5 });
const at = (q, r) => [OX + q.g[0] + Math.cos(q.a) * r * (q.spin ?? 1), OY + q.g[1] + Math.sin(q.a) * r];
const panOf = q => { const t = at(q, FORE); return [t[0], Math.min(OY - 3, t[1] + 9)]; }, bobOf = q => { if (q.free) return [OX + q.w[0], OY + q.w[1]]; const t = at(q, -AFT); return [t[0], Math.min(OY - 6, t[1] + 9)]; };
const FACE = ['.WWWWW..', 'WSSSSSS.', 'WSkSSkS.', 'SSSSSSSn', 'SsSSSSnn', '.SSkkk..', '.sSSSS..', '..sSS...'];

function weight(p, x, y, r = 5) { p.disc(x, y + 1, r + 1, P1); p.disc(x, y + 1, r, B1); p.disc(x - 1, y, r - 1.4, B2); p.disc(x - 1.6, y - 1, r * .4, B4); p.rect(x - 1.5, y - r - 3, 4, 4, P1); p.rect(x - .5, y - r - 2, 2, 3, B3); }
function pan(p, x, y, top) { for (const o of [-8, 0, 8]) p.line(x + o, y, ...top, W5); for (let i = -10; i <= 10; i++) { const d = Math.sqrt(1 - (i / 10.5) ** 2) * 5; for (let j = 0; j <= d + 1; j++) p.px(x + i, y + j, j > d ? P1 : j === 0 ? W5 : i < -4 ? W5 : i < 4 ? W4 : W3); } p.line(x - 11, y, x + 10, y, W5); p.line(x - 11, y - 1, x + 10, y - 1, P1); }
function beam(p, q) { // železné vahadlo s vruby, jazýček nad rukou
  const a = at(q, -AFT), b = at(q, FORE); p.line(...a, ...b, P1, 5); p.line(...a, ...b, B2, 3); p.line(a[0], a[1] - 1, b[0], b[1] - 1, B4); for (let r = 6; r < FORE; r += 5) { const z = at(q, r); p.px(z[0], z[1], P1); } const g = at(q, 0); p.line(g[0], g[1] - 7, g[0], g[1], W5, 2);
  for (const z of [a, b]) { p.disc(...z, 2.6, P1); p.disc(...z, 1.6, W5); }
}
export function drawOlovnice(v) {
  const q = jolt(pose(v), v), p = buf; p.clear(); const A = v.anim, x = OX + q.x, hy = OY + q.hy, sx = x + q.lean, sy = hy - 17, G = [OX + q.g[0], OY + q.g[1]], H = [OX + q.h2[0], OY + q.h2[1]], light = v.form > 2;
  const fly = q.tail + Math.max(-4, Math.min(8, Math.abs(v.vx || 0) * .03)), s = (v.sway || 0) * .5;
  bend(p, sx - 5, sy + 4, ...H, 11, H[1] < sy ? 1 : -1, 3, B1, B1);
  for (const [f, o, c] of [[q.b, -2, P2], [q.f, 2, P3]]) { const X = OX + f[0], Y = OY + f[1] - 2; bend(p, x + o, hy, X, Y, 11, 1, 3.2, c, c); p.rect(R(X) - 3, R(Y) - 1, 10, 3, W1); p.rect(R(X) + 2, R(Y) - 2, 2, 2, B4); }
  // roucho: rovný sloup látky rozstřižený vpředu, dlouhý ocas; ve třetí části souboje shodí olověný límec a je užší
  const lo = Math.min(OY - 4, hy + 15); p.poly([[sx - 8, sy + 2], [sx + 2, sy], [x + 3, hy + 8], [x + 1 - fly * .6, lo - fly * .3], [x - 13 - fly * 1.6 + s, lo - fly * .6], [x - 9 - fly * .5, hy]], B1);
  p.poly([[sx - 8, sy + 2], [sx - 3, sy], [x - 5 - fly * .6, lo - 2 - fly * .4], [x - 13 - fly * 1.6 + s, lo - fly * .6], [x - 9 - fly * .5, hy]], B2); p.line(sx - 6, sy + 4, x - 10 - fly * 1.3 + s, lo - 3 - fly * .5, B3);
  p.poly([[sx - 1, sy], [sx + 8, sy + 2], [x + 8, hy + 3], [x + 10 - fly * .2, hy + 11], [x + 4, hy + 10], [x, hy + 1]], B2); p.line(sx + 7, sy + 3, x + 7, hy + 9, P3, 2); p.line(sx, sy + 1, x + 1, hy + 9, P2); for (let i = 0; i < 4; i++) p.rect(sx + 2 + (x - sx) * i / 4, sy + 4 + i * 4, 2, 2, W5);
  p.rect(x - 9, hy - 1, 18, 3, W1); p.rect(x - 9, hy - 1, 18, 1, W3); p.rect(x - 11, hy + 1, 7, 8, W2); p.rect(x - 11, hy + 1, 7, 3, W4); p.disc(x - 7.5, hy + 5, 1.4, B3);   // brašna na plomby
  if (!light) { for (const [k, c] of [[0, B3], [1, B4]]) for (let i = -3; i <= 3; i++) { const X = sx + i * 3.2, Y = sy + 1 + Math.abs(i) * .7 + (k ? 0 : 3); p.rect(X - 1, Y, 3, 4, i & 1 ? B2 : c); p.px(X - 1, Y, B5); } }   // límec z olověných plíšků
  else p.poly([[sx - 5, sy], [sx + 5, sy], [sx + 1, sy + 7]], B5);
  const hx = R(sx + q.hd[0]), hh = R(sy + q.hd[1]); p.rect(hx - 2, hh - 3, 4, 4, S2);
  p.stamp(FACE, hx - 4, hh - 11, { W: B4, S: S3, s: S2, k: P1, n: S2 }); p.rect(hx - 1, hh - 6, 5, 1, B4); p.line(hx - 4, hh - 8, hx - 5, hh - 2, B4, 2); if (pained(v) || A === 'stagger' || A === 'dead') p.rect(hx, hh - 5, 3, 2, P1); else if (A === 'talk') p.rect(hx + 1, hh - 5, 2, Math.sin(v.t * 14) > 0 ? 2 : 1, P1);
  const ky = hh - 11; p.rect(hx - 7, ky, 15, 2, B1); p.rect(hx - 7, ky, 9, 1, B3); p.poly([[hx - 5, ky], [hx - 4, ky - 10], [hx + 5, ky - 10], [hx + 6, ky]], B2); p.line(hx - 4, ky - 9, hx - 4, ky - 1, B4, 2); p.line(hx + 4, ky - 9, hx + 5, ky - 1, P3); p.rect(hx - 3, ky - 11, 8, 1, B4); p.rect(hx - 1, ky - 14, 4, 3, B1); p.px(hx, ky - 13, 0); p.px(hx + 1, ky - 13, 0); p.rect(hx - 4, ky - 3, 9, 1, W5);   // klobouk jako závaží s uchem
  p.outline(P1);
  const pw = panOf(q), bw = bobOf(q);
  if (A === 'vahadlo' || A === 'nabrat') trail(p, u => panOf(pose(u)), v, 8, .8); if (A === 'zavazi') trail(p, u => bobOf(pose(u)), v, 11, .7);
  if (A === 'vyvazit' && v.phase === 'active') for (let i = -58; i <= 58; i++) { const e = Math.sqrt(1 - (i / 60) ** 2) * 6; if ((i + R(v.t * 200)) % 9 < 6) { p.px(OX + i, OY - 27 + e, B5); p.px(OX + i, OY - 26 + e, B4); } if ((i + R(v.t * 160)) % 11 < 5) p.px(OX + i, OY - 31 - e, B3); }
  beam(p, q); if (q.free) chain(p, ...at(q, -AFT), bw[0], bw[1] - 6, 0); else p.line(...at(q, -AFT), bw[0], bw[1] - 6, B3); weight(p, ...bw, q.free ? 7 : 5); pan(p, ...pw, at(q, FORE));
  if (A === 'vystehovat' && v.phase === 'active') for (let i = 0; i < 6; i++) { const o = (v.t * 190 + i * 37) % 26; p.line(OX - 24 - o, OY - 8 - i * 7, OX - 38 - o * .6, OY - 8 - i * 7, i & 1 ? B4 : B5); }
  over(p, sx + 4, sy + 4, ...G, 11, G[1] < sy ? 1 : -1, 3, B2, B2); p.disc(...G, 3.4, P1); p.disc(...G, 2.4, S3); p.disc(...H, 2.6, S2);
  if (A === 'olovo' && v.phase === 'startup' && v.progress > .3) { p.disc(H[0], H[1] - 3, 5, P1); p.disc(H[0], H[1] - 3, 4, B2); p.disc(H[0] - 1, H[1] - 4, 1.8, B5); }
  if (A === 'plomba' && v.phase) { const k = Math.sin(v.t * 15) * 5; p.line(H[0], H[1], H[0] + 2, H[1] - 8 + k, W4, 2); p.rect(H[0] - 2, H[1] - 11 + k, 8, 4, P1); p.rect(H[0] - 1, H[1] - 10 + k, 6, 2, B4); }
  if (A === 'zavazi') glint(p, ...bw, v); else if (A === 'olovo') glint(p, H[0], H[1] - 3, v); else if (A === 'vyvazit') { glint(p, ...at(q, FORE), v); glint(p, ...at(q, -AFT), v, .8); } else if (A === 'vahadlo' || A === 'nabrat' || A === 'vystehovat') glint(p, ...pw, v);
  return { buf: p, ox: OX, oy: OY };
}
