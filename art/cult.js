// Kult Nedoznělých: Nedoznělý se zvonem na hlavě, Šeptač s rohem, svíce a čtyři Hlasy.
// Všichni mají stejnou kostru, ale každého pozná oko podle obrysu: zvon, roh, bečka s knihou, svícen, muž bez rukou, hrdinova dvojnice.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { foot, mix, TAU } from './rig.js';
import { trail, glint, flinch } from './motion.js';
import { base, bend, moved } from './deepfolk.js';
const { P1, P2, P3, P4, P5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B2, B3, B4, B5, D1, D2, A1, A2, A3, F1, F2, F3, F4, X1, X2 } = C;
const wave = (t, f) => Math.sin(t * f), R = Math.round, pained = v => v.anim === 'hurt' || v.flinch > .3;
const buf = new Pix(320, 190), CX = 140, CY = 160;

// f, b = chodidla, h, hb = ruce od středu a od země, a = úhel zbraně, hd = hlava, open = kniha / ústa / plášť, up = vznášení
const pose = I => o => ({ x: 0, hd: [0, 0], open: 0, up: 0, ...I, ...o });
/** Útok ze tří póz: protipohyb, výdrž, zásah. Zotavení se vrací samo. */
const hit = (wind, hold, land, after = land) => ({ s: [[.42, wind, 'snap'], [1, hold]], a: [[.5, land, 'snap'], [1, land]], r: [[.4, after]] });
function moving(v, I, P, T, o = {}) {
  const c = (v.stride || 0) / (o.step ?? 26), s = wave(v.t, 2.3) > 0 ? 1 : 0, L = o.len ?? 8;
  switch (v.anim) {
    case 'walk': case 'run': return P({ lean: I.lean + (v.anim === 'run' ? 5 : 2), hy: I.hy + Math.abs(Math.sin(c * TAU)) * 2, f: foot(c, L, 4, .55), b: foot(c + .5, L, 4, .55), h: [I.h[0] + Math.sin(c * TAU) * 3, I.h[1]], hb: [I.hb[0] - Math.sin(c * TAU) * 3, I.hb[1]] });
    case 'jump': case 'fall': return P({ f: [5, -6], b: [-6, -3], h: [I.h[0] - 1, I.h[1] - 9], hb: [I.hb[0] - 6, I.hb[1] - 9], a: I.a - .5 });
    case 'hurt': return P({ x: -4, lean: -7, h: [I.h[0] - 3, I.h[1] - 6], hb: [I.hb[0] - 4, I.hb[1] - 8], hd: [-3, 0] });
    case 'stagger': { const w = wave(v.t, 6); return P({ x: w * 2, hy: I.hy + 5, lean: 8 + w * 2, h: [I.h[0] + 2, I.h[1] + 9], hb: [I.hb[0] + 2, I.hb[1] + 8], a: 1.1, hd: [3, 4] }); }
    case 'vraceni': return P({ up: 7 + wave(v.t, 9) * 2, lean: -6, h: [-13, I.h[1] - 14], hb: [-16, I.hb[1] - 4], f: [3, 3], b: [-4, 5], hd: [-3, -1], a: -2.4 });
    case 'dead': return P({ lean: -4, h: [8, I.h[1] + 6], hb: [-7, I.hb[1] + 6], a: .4 });
  } return moved(P({ hy: I.hy + s, h: [I.h[0], I.h[1] + s] }), T, v);
}
/** Kde má postava klouby v obrázku. */
function rig(q, tall) { const x = CX + q.x, fl = CY - q.up, hy = fl + q.hy, sx = x + q.lean, sy = hy - tall; return { x, fl, hy, sx, sy, Hf: [x + q.h[0], fl + q.h[1]], Hb: [x + q.hb[0], fl + q.hb[1]], F: [CX + q.f[0], fl + q.f[1] - 1], B: [CX + q.b[0], fl + q.b[1] - 1], hx: sx + 2 + q.hd[0], hh: sy - 6 + q.hd[1] }; }
const boot = (p, [x, y], c, hi) => { p.rect(x - 3, y - 2, 8, 3, c); p.rect(x - 3, y - 2, 5, 1, hi); };
const ends = p => ({ buf: p, ox: CX, oy: CY });
const draw = (P, I, pick, paint) => v => { const p = buf, q = flinch(pick(v), P({ x: -5, lean: -8, hd: [-3, 0] }), v); p.clear(); paint(p, q, v); return ends(p); };
function sickle(p, x, y, a, r = 9, c = B4) { const co = Math.cos(a), si = Math.sin(a), at = (u, n) => [x + co * u - si * n, y + si * u + co * n]; p.line(...at(-4, 0), ...at(6, 0), W3, 2); let last = at(6, 0); for (let i = 1; i <= 9; i++) { const k = i / 9 * 3.5, e = at(6 + r - Math.cos(k) * r, -Math.sin(k) * r); p.limb(...last, ...e, 2 - i * .14, 1.8 - i * .14, i < 3 ? B2 : c); last = e; } }
const point = (H, a, l) => [H[0] + Math.cos(a) * l, H[1] + Math.sin(a) * l];
/** Sukně z hadrů: roztřepený lem, který se vlní. */
function robe(p, g, v, w0, w1, bottom, c, m, d) { const n = 6, hem = []; for (let i = 0; i <= n; i++) hem.push([g.x - w1 + i / n * w1 * 2 + wave(v.t * 3 + i, 1) * .8, bottom - (i & 1 ? 0 : 4)]); p.poly([[g.sx - w0, g.sy + 2], [g.sx + w0, g.sy + 2], ...hem.slice().reverse()], c); p.poly([[g.sx - w0, g.sy + 2], [g.sx - w0 * .2, g.sy + 2], hem[2], hem[1], hem[0]], d); for (let i = 2; i < n; i += 2) p.line(g.sx + (i - 3) * w0 * .28, g.sy + 9, hem[i][0], hem[i][1] - 1, i === 4 ? m : d); }

// ============ Nedoznělý: na hlavě nese puklý zvon bez srdce ============
const NI = { hy: -15, lean: 3, f: [5, 0], b: [-6, 0], h: [12, -19], hb: [-5, -17], a: -1.2 }, N = pose(NI);
const NT = {
  srpek: hit(N({ x: -4, lean: -5, f: [8, 0], b: [-9, 0], h: [-9, -37], a: -2.4, hd: [-1, 0] }), N({ x: -6, lean: -8, f: [9, 0], b: [-11, 0], h: [-14, -38], a: -2.9, hd: [-2, 0] }), N({ x: 5, lean: 9, f: [13, 0], b: [-8, 0], h: [22, -13], a: .7, hd: [2, 1] })),
  poklona: hit(N({ x: -5, hy: -11, lean: 9, f: [7, 0], b: [-10, 0], h: [-6, -10], a: 2.8, hd: [4, 5] }), N({ x: -8, hy: -8, lean: 13, f: [7, 0], b: [-13, 0], h: [-14, -8], a: 3, hd: [6, 9] }), N({ x: 6, hy: -8, lean: 14, f: [14, 0], b: [-12, 0], h: [24, -6], a: .1, hd: [6, 7] })),
};
const cultist = v => moving(v, NI, N, NT);
const NH = v => { const z = cultist(v); return point([CX + z.x + z.h[0], CY + z.h[1]], z.a, 15); };
const drawToll = draw(N, NI, cultist, (p, q, v) => {
  const g = rig(q, 13); boot(p, g.B, P2, P3); boot(p, g.F, P2, W2); bend(p, g.sx - 4, g.sy + 4, ...g.Hb, 8.5, -1, 2.6, P3, P4); p.disc(...g.Hb, 2, S2);
  robe(p, g, v, 7, 11, CY - q.up - 3, P5, D1, P4); p.line(g.sx - 5, g.sy + 13, g.sx + 6, g.sy + 13, W4, 2); p.line(g.sx + 3, g.sy + 14, g.sx + 4, g.sy + 20, W4);
  bell(p, g.hx, g.hh + 7, wave(v.t, 3) * .05 + q.hd[0] * .05, v); sickle(p, ...g.Hf, q.a); bend(p, g.sx + 4, g.sy + 5, ...g.Hf, 9, -1, 2.8, P5, D1); p.disc(...g.Hf, 2.2, S3); p.outline(P1);
  if (NT[v.anim]) { trail(p, NH, v, 4.4); glint(p, ...NH(v), v); }
});
/** Zvon přes hlavu: štěrbina na oči, prasklina a zelený zbytek tónu uvnitř. */
function bell(p, x, y, a, v) { const co = Math.cos(a), si = Math.sin(a), at = (u, n) => [x + co * u - si * n, y + si * u + co * n]; const L = [[-10, 0], [-7.5, -4], [-6.5, -12], [-3.5, -16], [3.5, -16], [6.5, -12], [7.5, -4], [10, 0]].map(q => at(...q)); p.poly(L, F1); p.poly([L[4], L[5], L[6], L[7], at(3, 0), at(2, -15)], F2); p.line(...at(-10, 0), ...at(10, 0), W4, 2); p.line(...at(5, -12), ...at(6, -4), F3); p.disc(...at(0, -18), 2, W4); p.line(...at(0, -8), ...at(7, -8), P1, 2); if (v.anim !== 'dead' && !pained(v)) { p.px(...at(3, -8), X1); p.px(...at(6, -8), X2); } p.line(...at(-4, 0), ...at(-2, -5), P1); p.line(...at(-2, -5), ...at(-4, -9), P1); }

// ============ Šeptač: mluví do rohu delšího než on sám ============
const SI = { hy: -17, lean: 0, f: [4, 0], b: [-4, 0], h: [11, -29], hb: [4, -30], a: -.1 }, Sp = pose(SI);
const ST = {
  slovo: hit(Sp({ x: -4, lean: -6, h: [4, -36], hb: [-3, -35], a: -.8, hd: [-2, -1], open: .4 }), Sp({ x: -6, lean: -9, h: [1, -38], hb: [-6, -36], a: -.95, hd: [-3, -2], open: 1 }), Sp({ x: 4, lean: 8, h: [15, -28], hb: [7, -30], a: .06, hd: [2, 1], open: 1 })),
  septani: hit(Sp({ hy: -12, lean: 6, h: [11, -20], hb: [5, -24], a: 1.1, hd: [3, 3], open: .5 }), Sp({ hy: -9, lean: 8, h: [13, -17], hb: [7, -22], a: 1.35, hd: [4, 4], open: 1 }), Sp({ hy: -11, lean: 7, h: [13, -21], hb: [7, -25], a: 1.25, hd: [4, 2], open: 1.6 })),
  odstrceni: hit(Sp({ x: -4, lean: -4, h: [-4, -25], hb: [-9, -24], a: 2.6 }), Sp({ x: -6, lean: -6, h: [-8, -25], hb: [-12, -23], a: 2.9 }), Sp({ x: 6, lean: 8, h: [17, -25], hb: [9, -24], a: -1.5 })),
};
const drawWhisper = draw(Sp, SI, v => moving(v, SI, Sp, ST, { len: 5 }), (p, q, v) => {
  const g = rig(q, 14); bend(p, g.sx - 3, g.sy + 4, ...g.Hb, 8.5, 1, 3, P4, P4); robe(p, g, v, 6, 9, CY - q.up, B2, B3, P5);
  for (let i = 0; i < 3; i++) p.line(g.sx - 2 + i * 3, g.sy + 5, g.x - 1 + i * 4, g.hy + 8, i & 1 ? D1 : P4);
  p.disc(g.hx - 1, g.hh, 6.4, P4); p.poly([[g.hx - 7, g.hh - 2], [g.hx - 11, g.hh + 9], [g.hx, g.hh + 6]], P4); p.disc(g.hx - 1, g.hh - 1, 5.2, B2); p.disc(g.hx + 2, g.hh + 1, 3.8, S2);       // uši má zavázané
  p.line(g.hx - 4, g.hh - 1, g.hx + 5, g.hh - 2, B4, 3); p.line(g.hx - 4, g.hh, g.hx + 5, g.hh - 1, B3); p.disc(g.hx + 4, g.hh + 4, 1 + q.open * .8, P1);
  const co = Math.cos(q.a), si = Math.sin(q.a), at = (u, n) => [g.Hf[0] + co * u - si * n, g.Hf[1] + si * u + co * n]; p.limb(...at(-8, 0), ...at(12, 0), 1.2, 2.4, F1); p.poly([at(10, -2.4), at(20, -8), at(20, 8), at(10, 2.4)], F2); p.line(...at(10, -2), ...at(20, -7), F3); p.line(...at(20, -8), ...at(20, 8), W5, 2); if (q.open > .3) for (let i = 0; i < 5; i++) p.px(...at(18, -5 + i * 2.5), (i + R(v.t * 12)) & 1 ? X1 : P1);
  bend(p, g.sx + 3, g.sy + 5, ...g.Hf, 9, 1, 3.4, B2, B3); p.disc(...g.Hf, 2, S3); p.outline(P1); if (ST[v.anim]) glint(p, ...at(20, 0), v);
});

// ============ Svíce: kdysi stála v kostele, vosk na ní vzal podobu dítěte ============
function drawCandle(v) {
  const p = buf, d = v.anim === 'dead', k = d ? Math.min(1, v.t / .3) : 0, h = mix(27, 9, k), s = pained(v) ? 2 : 0; p.clear(); p.poly([[CX - 9, CY], [CX + 9, CY], [CX + 5, CY - 4], [CX - 5, CY - 4]], W4); p.line(CX - 9, CY - 1, CX + 8, CY - 1, F2);
  p.poly([[CX - 6, CY - 3], [CX + 6, CY - 3], [CX + 4 - s, CY - h], [CX - 4 - s, CY - h]], B4); p.poly([[CX - 6, CY - 3], [CX - 2, CY - 3], [CX - 2 - s, CY - h], [CX - 4 - s, CY - h]], B3); for (const [o, l] of [[-5, 13], [-1, 7], [4, 16]]) { p.line(CX + o - s * .5, CY - h + 2, CX + o, CY - h + 2 + l * (1 - k * .8), B5, 2); }
  if (!d) { p.rect(CX - 1 - s, CY - h + 7, 2, 2, P2); p.rect(CX + 3 - s, CY - h + 7, 2, 2, P2); p.line(CX - s, CY - h + 12, CX + 3 - s, CY - h + 12, P3); p.line(CX - 6, CY - 13, CX + 5, CY - 11, B3, 2); }
  p.outline(P1); p.line(CX - s, CY - h, CX - s, CY - h - 3, P1); if (!d) flame(p, CX - s, CY - h - 3, 1.5, v.t); else for (let i = 0; i < 5; i++) p.px(CX + wave(v.t * 4 + i, 1) * 3, CY - h - 4 - i * 4 - (v.t * 9 % 4), B2);
  return ends(p);
}
function flame(p, x, y, s, t) { const f = wave(t * 14 + x, 1); p.disc(x, y - 2 * s, 2.4 * s, F2); p.disc(x + f * .6, y - 3 * s, 1.6 * s, F3); p.disc(x + f, y - 3.4 * s, .8 * s, F4); p.px(x + f * 1.4, y - 6 * s, F3); }

// ============ Ambrož Úrok: břicho jako bečka, na něm přikovaná kniha, v ruce počitadlo na tyči ============
const UI = { hy: -14, lean: 0, f: [9, 0], b: [-9, 0], h: [20, -23], hb: [-14, -19], a: -1.35 }, U = pose(UI);
const UT = {
  pocitadlo: hit(U({ x: -6, lean: -6, f: [13, 0], b: [-13, 0], h: [-8, -52], hb: [-14, -42], a: -2.3, hd: [-1, -1] }), U({ x: -9, lean: -9, f: [14, 0], b: [-15, 0], h: [-14, -53], hb: [-19, -42], a: -2.7, hd: [-2, -1] }), U({ x: 7, hy: -11, lean: 9, f: [17, 0], b: [-12, 0], h: [26, -17], hb: [15, -21], a: .35, hd: [3, 2] })),
  mesec: hit(U({ x: -4, lean: -4, h: [18, -14], hb: [-22, -29], a: -1.6 }), U({ x: -6, lean: -7, h: [17, -13], hb: [-28, -33], a: -1.7, hd: [-1, 0] }), U({ x: 5, lean: 6, h: [15, -16], hb: [24, -32], a: -1.9, hd: [2, 0] })),
  kniha: { s: [[.1, U({ hy: -10, lean: 0, f: [13, 0], b: [-13, 0], h: [22, -28], hb: [16, -30], a: -1.5, hd: [3, 3], open: 1 }), 'snap'], [.88, U({ hy: -10, lean: 1, f: [13, 0], b: [-13, 0], h: [22, -29], hb: [18, -28], a: -1.5, hd: [4, 4], open: 1 })], [1, U({ hy: -15, lean: -7, f: [13, 0], b: [-13, 0], h: [22, -42], hb: [-18, -44], a: -1.6, hd: [-2, -2], open: 1.2 }), 'snap']], a: [[1, U({ hy: -9, lean: 5, f: [14, 0], b: [-13, 0], h: [22, -14], hb: [12, -21], a: -1.4, hd: [2, 2], open: 0 }), 'snap']], r: [[.5, U({ hy: -11, lean: 4 })]] },
};
const debtor = v => moving(v, UI, U, UT, { step: 30, len: 8 }), UH = v => { const z = debtor(v); return point([CX + z.x + z.h[0], CY + z.h[1]], z.a, 27); };
const drawUsurer = draw(U, UI, debtor, (p, q, v) => {
  const g = rig(q, 19), cx = (g.x + g.sx) / 2, cy = g.hy - 8; bend(p, g.sx - 8, g.sy + 5, ...g.Hb, 11, -1, 4, P4, P5); p.disc(...g.Hb, 3, S3); if (base(v) === 'mesec') { p.disc(g.Hb[0], g.Hb[1] + 5, 4.6, W4); p.disc(g.Hb[0] + 1, g.Hb[1] + 4, 2.8, W5); p.px(g.Hb[0] + 1, g.Hb[1] + 1, F4); }
  bend(p, g.x - 6, g.hy, g.B[0], g.B[1] - 1, 7.4, 1, 4, P3, P4); bend(p, g.x + 6, g.hy, g.F[0], g.F[1] - 1, 7.4, 1, 4, P4, P5); boot(p, g.B, P2, W2); boot(p, g.F, W1, W3);
  p.disc(cx - 1, cy, 17, P4); p.disc(cx + 2, cy - 1, 14.5, P5); p.poly([[g.sx - 12, g.sy + 5], [g.sx - 5, g.sy], [g.sx + 9, g.sy], [g.sx + 13, g.sy + 6], [cx + 14, cy], [cx - 15, cy]], P5); p.poly([[cx - 4, cy - 14], [cx + 10, cy - 14], [cx + 12, cy + 14], [cx - 3, cy + 15]], B3); for (let i = 0; i < 4; i++) p.px(cx + 1, cy - 10 + i * 6, F3); p.line(cx - 15, cy + 8, cx + 16, cy + 8, W2, 3); p.rect(cx + 4, cy + 6, 5, 5, F3); p.line(cx - 13, cy - 7, cx - 11, cy + 4, P4);
  const hx = g.hx, hh = g.hh + 1; p.disc(hx, hh, 7.4, S2); p.disc(hx + 1.6, hh, 6, S3); p.disc(hx + 1, hh + 6, 5.4, S3); p.line(hx - 3, hh + 6, hx + 6, hh + 7, S2); p.disc(hx + 9, hh + 1, 2, S4); for (const o of [1, 6]) { p.disc(hx + o, hh - 1, 2.6, F2); p.disc(hx + o, hh - 1, 1.6, pained(v) ? W2 : F4); } p.line(hx, hh + 4, hx + 6, hh + (q.open ? 3 : 5), P1); p.poly([[hx - 8, hh - 4], [hx - 6, hh - 10], [hx + 5, hh - 11], [hx + 8, hh - 5]], P4); p.line(hx - 10, hh - 4, hx + 10, hh - 5, P5, 2); p.rect(hx - 1, hh - 9, 4, 4, X1);
  const bx = cx + 13, by = cy - 5; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) p.px(mix(g.sx + s * 7, bx, i / 6), mix(g.sy + 3, by, i / 6) + Math.sin(i / 6 * 3) * 3, i & 1 ? B4 : B2);      // řetěz z krku
  const book = () => {if (q.open > .1) { p.poly([[bx, by + 8], [bx - 14, by + 4], [bx - 16, by - 11], [bx, by - 6]], B4); p.poly([[bx, by + 8], [bx + 14, by + 3], [bx + 16, by - 12], [bx, by - 6]], B5); p.line(bx - 15, by + 6, bx, by + 10, W3, 2); p.line(bx, by + 10, bx + 15, by + 5, W3, 2); for (let i = 0; i < 4; i++) { p.line(bx - 12, by - 6 + i * 3, bx - 3, by - 3 + i * 3, B2); const w = Math.min(1, Math.max(0, v.progress * 5 - i)); p.line(bx + 3, by - 3 + i * 3, bx + 3 + 9 * w, by - 3 + i * 3 - 3 * w, P5); } } else { p.poly([[bx - 7, by - 8], [bx + 6, by - 9], [bx + 7, by + 8], [bx - 6, by + 9]], W2); p.poly([[bx - 5, by - 7], [bx + 5, by - 8], [bx + 5, by + 6], [bx - 4, by + 7]], W4); p.disc(bx, by, 2.6, F3); p.line(bx + 7, by - 8, bx + 8, by + 7, B5); } }; if (q.open <= .1) book();
  const co = Math.cos(q.a), si = Math.sin(q.a), at = (u, n) => [g.Hf[0] + co * u - si * n, g.Hf[1] + si * u + co * n]; p.line(...at(-12, 0), ...at(16, 0), W3, 3); p.poly([at(15, -9), at(35, -9), at(35, 9), at(15, 9)], W2); p.poly([at(17, -7), at(33, -7), at(33, 7), at(17, 7)], P2); for (const e of [[15, 35, -9], [15, 35, 9]]) p.line(...at(e[0], e[2]), ...at(e[1], e[2]), W4, 2); for (let i = 0; i < 4; i++) { const u = 18.5 + i * 4.3; p.line(...at(u, -7), ...at(u, 7), B2); for (let j = 0; j < 3; j++) p.disc(...at(u, -5 + j * 3 + (i * 7 + R(v.t * 3)) % 4), 1.4, [F3, B5, S3, F2][i]); }
  bend(p, g.sx + 9, g.sy + 6, ...g.Hf, 11, -1, 4.4, P5, D1); p.disc(...g.Hf, 3.2, S3); if (q.open > .1) book(); p.outline(P1); if (base(v) === 'pocitadlo') { trail(p, UH, v, 7); glint(p, ...UH(v), v); } if (v.anim === 'mesec') glint(p, g.Hb[0], g.Hb[1] + 2, v); if (v.anim === 'kniha') glint(p, bx, by - 8, v, .86);
});

// ============ Božena Devět plamínků: koruna z devíti svíček, šaty z vosku ============
const BI = { hy: -23, lean: 1, f: [3, 0], b: [-4, 0], h: [14, -32], hb: [-7, -26], a: -1.5 }, Bz = pose(BI);
const BT = {
  zhasinadlo: hit(Bz({ x: -6, lean: -5, h: [-6, -30], hb: [-15, -30], a: .02, f: [8, 0], b: [-10, 0] }), Bz({ x: -10, lean: -8, h: [-13, -30], hb: [-22, -30], a: 0, f: [9, 0], b: [-13, 0], hd: [-1, 0] }), Bz({ x: 9, hy: -20, lean: 10, h: [28, -27], hb: [15, -28], a: .03, f: [18, 0], b: [-9, 0], hd: [2, 1] })),
  vosk: hit(Bz({ hy: -19, lean: 7, h: [15, -20], hb: [9, -14], a: -1.3, hd: [4, 5] }), Bz({ hy: -17, lean: 10, h: [16, -18], hb: [13, -9], a: -1.25, hd: [6, 8] }), Bz({ hy: -24, lean: -3, h: [17, -36], hb: [15, -40], a: -1.6, hd: [-2, -2] })),
  plameny: hit(Bz({ hy: -25, lean: -3, h: [15, -56], hb: [-14, -52], a: -1.7, hd: [-1, -2], open: .6 }), Bz({ hy: -26, lean: -5, h: [16, -62], hb: [-18, -58], a: -1.75, hd: [-2, -3], open: 1 }), Bz({ hy: -20, lean: 5, h: [18, -26], hb: [-15, -22], a: -1.2, hd: [2, 2], open: 1.4 })),
};
const lady = v => moving(v, BI, Bz, BT, { len: 6 }), BH = v => { const z = lady(v); return point([CX + z.x + z.h[0], CY + z.h[1]], z.a, 36); };
const drawChandler = draw(Bz, BI, lady, (p, q, v) => {
  const g = rig(q, 17), dim = v.anim === 'stagger' || v.anim === 'dead'; bend(p, g.sx - 4, g.sy + 3, ...g.Hb, 11, -1, 2.8, B2, B3); p.disc(...g.Hb, 2, S3);
  p.poly([[g.sx - 6, g.sy + 1], [g.sx + 6, g.sy + 1], [g.x + 5, g.hy], [CX + 15, CY - 1], [CX - 16, CY - 1], [g.x - 5, g.hy]], B3); p.poly([[g.sx, g.sy + 1], [g.sx + 6, g.sy + 1], [g.x + 5, g.hy], [CX + 15, CY - 1], [CX + 2, CY - 1], [g.x + 1, g.hy]], B4); for (let i = 0; i < 7; i++) { const x = CX - 14 + i * 4.6, u = (i * 5 % 4) * 4; p.limb(mix(x, g.x, .6), g.hy + 3 + u * .3, x, CY - 3 - u * .4, 1, 2, i > 3 ? B5 : i & 1 ? B4 : B2); } p.line(g.x - 5, g.hy - 1, g.x + 5, g.hy - 1, D2, 2); for (let i = 0; i < 4; i++) p.px(g.sx + 1, g.sy + 5 + i * 3, D2);   // vosk stéká k zemi
  const hx = g.hx, hh = g.hh; p.line(g.sx, g.sy + 1, hx, hh + 3, S3, 4); p.poly([[hx - 5, hh - 4], [hx - 9, hh + 14], [hx - 2, hh + 12], [hx, hh]], P3); p.disc(hx, hh, 5, S3); p.disc(hx + 1.6, hh, 4, S4); p.line(hx, hh - 1, hx + 5, hh - 1, P2); p.px(hx + 1, hh + 1, B5); p.px(hx + 1, hh + 3, B5); p.px(hx + 5, hh + 2, B5); p.line(hx + 2, hh + 3, hx + 4, hh + 3, D2);
  p.poly([[hx - 7, hh - 3], [hx + 7, hh - 4], [hx + 6, hh - 7], [hx - 6, hh - 6]], F2); p.line(hx - 6, hh - 6, hx + 6, hh - 7, F3);
  const co = Math.cos(q.a), si = Math.sin(q.a), at = (u, n) => [g.Hf[0] + co * u - si * n, g.Hf[1] + si * u + co * n]; p.line(...at(-22, 0), ...at(28, 0), W2, 3); p.line(...at(-22, -.5), ...at(28, -.5), W4); p.poly([at(27, -2), at(38, -7), at(38, 7), at(27, 2)], F1); p.line(...at(27, -2), ...at(38, -7), F3); p.line(...at(38, -7), ...at(38, 7), F2, 2);
  bend(p, g.sx + 4, g.sy + 3, ...g.Hf, 11, -1, 3, B3, B4); p.disc(...g.Hf, 2.2, S4); const wicks = Array.from({ length: 9 }, (_, i) => { const o = i - 4, x = hx + o * 2.6, y = hh - 7 - (4 - Math.abs(o)) * 1.6; p.line(x, hh - 6, x, y, i & 1 ? B4 : B5, 2); return [x, y]; }); p.outline(P1);
  wicks.forEach(([x, y], i) => { if (!dim) flame(p, x, y, .62 + q.open * .5 + (i === 4 ? .2 : 0), v.t + i); else p.px(x, y - 2 - (v.t * 8 + i * 3) % 8, B2); }); if (v.anim === 'zhasinadlo') { trail(p, BH, v, 6); glint(p, ...BH(v), v); } if (v.anim === 'vosk') glint(p, ...g.Hb, v); if (v.anim === 'plameny') glint(p, hx, hh - 18, v);
});

// ============ Vratislav Cizí ruka: své ruce má zavázané ve svěrací kazajce, drží tě jiné ============
const VI = { hy: -21, lean: 3, f: [6, 0], b: [-6, 0], h: [6, -28], hb: [-3, -28], a: 0 }, Vr = pose(VI);
const VT = {
  kop: hit(Vr({ x: -4, lean: -8, f: [9, -14], b: [-5, 0], hd: [-2, 0] }), Vr({ x: -6, lean: -12, f: [5, -22], b: [-6, 0], hd: [-3, 0] }), Vr({ x: 4, lean: -9, f: [38, -24], b: [-2, 0], hd: [-2, 1] })),
  celo: { s: [[.4, Vr({ x: -5, lean: -9, f: [9, 0], b: [-9, 0], hd: [-5, 0] }), 'snap'], [1, Vr({ x: -9, hy: -19, lean: -13, f: [10, 0], b: [-14, 0], hd: [-8, 2] })]], a: [[.12, Vr({ x: 5, hy: -16, lean: 19, f: [13, 0], b: [-12, 0], hd: [6, 6] }), 'snap'], [1, Vr({ x: 5, hy: -16, lean: 20, f: [13, 0], b: [-12, 0], hd: [7, 7] })]], r: [[.4, Vr({ lean: 12, hy: -18, hd: [3, 4] })]] },
  ruce: hit(Vr({ up: 5, lean: -2, f: [3, 2], b: [-4, 3], hd: [-2, -2], open: .5 }), Vr({ up: 9, lean: -4, f: [2, 3], b: [-5, 5], hd: [-3, -3], open: 1 }), Vr({ up: 2, lean: 5, f: [4, 0], b: [-4, 1], hd: [3, 3], open: 1 })),
};
const bound = v => moving(v, VI, Vr, VT, { len: 9 });
const drawBound = draw(Vr, VI, bound, (p, q, v) => {
  const g = rig(q, 17);
  bend(p, g.x - 2, g.hy, g.B[0], g.B[1] - 1, 10.5, 1, 3.4, P3, P4); boot(p, g.B, S1, S2); bend(p, g.x + 2, g.hy, g.F[0], g.F[1] - 1, 11.5, 1, 3.6, P4, P5); boot(p, g.F, S2, S3);
  p.poly([[g.sx - 8, g.sy + 2], [g.sx - 3, g.sy - 1], [g.sx + 6, g.sy - 1], [g.sx + 9, g.sy + 4], [g.x + 7, g.hy + 4], [g.x - 7, g.hy + 4]], B4); p.poly([[g.sx - 8, g.sy + 2], [g.sx - 3, g.sy], [g.x - 2, g.hy + 4], [g.x - 7, g.hy + 4]], B2);
  p.limb(g.sx + 7, g.sy + 4, g.x - 4, g.hy - 4, 3.6, 3, B5); p.limb(g.sx - 7, g.sy + 5, g.x + 6, g.hy - 7, 3.4, 3, B3); for (let i = 0; i < 3; i++) { const y = g.sy + 5 + i * 5; p.line(g.sx - 7 - i * .3, y, g.sx + 8 - i * .4, y + 1, W3, i === 1 ? 2 : 1); p.rect(g.sx + 3 - i, y - 1, 3, 3, F2); } const tail = wave(v.t, 4) * 3; p.line(g.x - 6, g.hy - 5, g.x - 14, g.hy + 2 + tail, W4, 2); p.line(g.x - 5, g.hy, g.x - 11, g.hy + 9 - tail, W3, 2);
  const hx = g.hx, hh = g.hh; p.line(g.sx, g.sy, hx, hh + 4, S2, 5); p.disc(hx, hh, 5.6, S2); p.disc(hx + 1.5, hh, 4.6, S3); for (let i = 0; i < 6; i++) p.line(hx - 4 + i * 1.3, hh - 4, hx - 11 + i * 3.4 + wave(v.t * 3 + i, 1), hh - 9 - (i * 5 % 4), i & 1 ? P4 : P2, 1); p.disc(hx + 2, hh - 1, 1.7, B5); p.disc(hx + 6, hh - 1, 1.5, B5); p.px(hx + 3, hh - 1, P1); p.px(hx + 6, hh - 1, P1); p.line(hx + 1, hh + 4, hx + 6, hh + 3, P1, pained(v) || q.open ? 2 : 1); p.px(hx + 3, hh + 3, B5); p.outline(P1);
  if (q.open > .1 && v.fx !== false) for (const [o, s, u] of [[-22, .9, 1], [21, 1, 1], [0, 1.15, 1]]) { const y = g.hh - 4 - q.open * 12 + wave(v.t * 5 + o, 1) * 2 - (o ? 0 : 12); for (let k = 0; k < 5; k++) { const a = -1.57 * u + (k - 2) * .42, l = (k === 0 || k === 4 ? 9 : 13) * s; for (let j = 3; j < l; j += 2) p.px(hx + o + Math.cos(a) * j, y + Math.sin(a) * j, (j + k) & 2 ? P5 : D1); } }   // jen mihnutí prstů ve vzduchu
  const hoof = u => { const z = bound(u); return [CX + z.f[0] + 3, CY + z.f[1] - 2]; }; if (base(v) === 'kop') { trail(p, hoof, v, 4.6); glint(p, ...hoof(v), v); } if (v.anim === 'celo') glint(p, hx + 5, hh - 3, v); if (v.anim === 'ruce') glint(p, hx, hh - 18, v);
});

// ============ Ludmila Včerejší: vrací se jako hrdina, jen o mnoho rán déle ============
const LI = { hy: -18, lean: 3, f: [6, 0], b: [-7, 0], h: [12, -20], hb: [-8, -19], a: -.6, ab: 2.6 }, Lu = pose(LI);
const LT = {
  srpy: hit(Lu({ x: -5, lean: -6, f: [9, 0], b: [-11, 0], h: [-9, -34], hb: [-15, -26], a: -2.5, ab: -2.9 }), Lu({ x: -7, lean: -9, f: [10, 0], b: [-13, 0], h: [-14, -36], hb: [-20, -26], a: -2.9, ab: -3.1, hd: [-1, 0] }), Lu({ x: 6, hy: -15, lean: 10, f: [15, 0], b: [-10, 0], h: [23, -16], hb: [18, -25], a: .5, ab: -.2, hd: [2, 1] })),
  predevcirem: hit(Lu({ hy: -14, lean: 0, h: [-7, -28], hb: [8, -28], a: -.6, ab: -2.5, f: [6, 0], b: [-6, 0], open: .7 }), Lu({ x: -2, hy: -20, lean: -3, h: [10, -49], hb: [-12, -47], a: -1.2, ab: -1.9, f: [7, 0], b: [-8, 0], open: 1 }), Lu({ x: 6, hy: -12, lean: 11, h: [22, -7], hb: [16, -11], a: 1.1, ab: .8, f: [14, 0], b: [-11, 0], hd: [3, 3] })),
  hodiny: hit(Lu({ up: 4, lean: 0, h: [17, -30], hb: [-17, -30], a: -.2, ab: 3.3, f: [2, 2], b: [-3, 3], open: 1 }), Lu({ up: 9, lean: -2, h: [20, -37], hb: [-20, -37], a: -.9, ab: 4, f: [1, 4], b: [-4, 5], hd: [-1, -2], open: 1.6 }), Lu({ hy: -11, lean: 6, h: [14, -7], hb: [-11, -7], a: 1.4, ab: 1.8, f: [10, 0], b: [-10, 0], hd: [2, 2], open: 1 })),
};
const twin = v => moving(v, LI, Lu, LT, { len: 9 }), LH = v => { const z = twin(v); return point([CX + z.x + z.h[0], CY + z.h[1]], z.a, 15); };
const drawTwin = draw(Lu, LI, twin, (p, q, v) => {
  const g = rig(q, 14), hx = g.hx, hh = g.hh, rew = v.anim === 'vraceni';
  sickle(p, ...g.Hb, q.ab, 9, B3); bend(p, g.sx - 4, g.sy + 3, ...g.Hb, 9.5, -1, 2.4, A1, S2); p.disc(...g.Hb, 2, S3); bend(p, g.x - 2, g.hy, g.B[0], g.B[1] - 1, 9.4, 1, 3, W1, W2); bend(p, g.x + 2, g.hy, g.F[0], g.F[1] - 1, 9.4, 1, 3.1, W2, W3); boot(p, g.B, S1, S2); boot(p, g.F, S2, S3);
  for (let i = 0; i < 9; i++) { const a = -2.75 + i * .16, l = 13 + (i * 5 % 8) + q.open * 5, sw = wave(v.t * 2.2 + i * .8, 1) * 3, mx = hx - 1 + Math.cos(a) * l * .62, my = hh - 2 + Math.sin(a) * l * .5; p.limb(hx - 2 + i * .4, hh - 1, mx, my, 2.6, 2, i & 1 ? B2 : B3); p.limb(mx, my, mx - 1 + sw, my - l * .6, 2, .6, i % 4 === 0 ? B4 : i & 1 ? B2 : B3); }   // vlasy stoupají, jako by padala
  p.poly([[g.sx - 6, g.sy + 1], [g.sx + 6, g.sy + 1], [g.x + 6, g.hy + 1], [g.x + 9, g.hy + 8], [g.x + 3, g.hy + 5], [g.x - 2, g.hy + 9], [g.x - 9, g.hy + 6], [g.x - 5, g.hy]], A2); p.poly([[g.sx - 6, g.sy + 1], [g.sx - 1, g.sy + 1], [g.x - 1, g.hy], [g.x - 9, g.hy + 6], [g.x - 5, g.hy]], A1); p.line(g.sx - 3, g.sy + 4, g.x + 4, g.hy - 1, A3); p.line(g.x - 5, g.hy - 1, g.x + 6, g.hy - 1, W4, 2); p.poly([[g.sx + 1, g.sy + 5], [g.sx + 4, g.sy + 5], [g.sx + 3, g.sy + 9]], S3);
  p.disc(hx, hh, 5.2, S3); p.disc(hx + 1.4, hh, 4.2, S4); p.poly([[hx - 5, hh], [hx - 4, hh - 5], [hx + 2, hh - 6], [hx + 5, hh - 3], [hx - 1, hh - 2]], B4); p.rect(hx + 1, hh - 1, 2, 2, P1); p.rect(hx + 4, hh - 1, 2, 2, P1); if (!pained(v) && v.anim !== 'dead') { p.px(hx + 2, hh - 1, X1); p.px(hx + 5, hh - 1, X1); } p.line(hx + 2, hh + 3, hx + 5, hh + 3, S1);
  sickle(p, ...g.Hf, q.a, 9, B5); bend(p, g.sx + 4, g.sy + 3, ...g.Hf, 9.5, -1, 2.6, A2, S3); p.disc(...g.Hf, 2.1, S4); for (let i = 0; i < 3; i++) p.disc(mix(g.Hf[0], g.sx + 4, .2 + i * .13), mix(g.Hf[1], g.sy + 3, .2 + i * .13), 1.7, i < 3 - (v.form ?? 1) + 1 ? X1 : P3); p.outline(P1);
  if (rew && v.fx !== false) for (let r = 0; r < 3; r++) for (let a = 0; a < TAU; a += .22) { const k = 28 - ((v.t * 22 + r * 9) % 28), b = a - v.t * 6; if (Math.sin(b * 3) > -.2) p.px(g.x + Math.cos(b) * k, g.hy - 4 + Math.sin(b) * k, r & 1 ? X2 : X1); }
  if (['srpy', 'predevcirem'].includes(base(v))) { trail(p, LH, v, 5); glint(p, ...LH(v), v); } if (v.anim === 'hodiny') glint(p, hx, hh - 16, v);
});
export const CULT = { nedoznely: drawToll, septac: drawWhisper, plamen: drawCandle, uctar: drawUsurer, bozena: drawChandler, vratislav: drawBound, ludmila: drawTwin };

// ============ Co po nich létá a co leze ze země ============
const RAW = 3, out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
const strip = (e, x, y, w, k, a, b) => { for (let i = -w; i <= w; i++) { if ((i + 64) % 4 < 2) e.put(x + i, y + 1, a, RAW); if (Math.abs(i) <= w * k) e.put(x + i, y, b, RAW); } };
export const CULT_BODIES = {
  /** Šeptané slovo: tři oblouky zvuku a uprostřed slabika. */
  slovo(e, v, t) { const x = e.wx(v.x), y = v.y, d = Math.sign(v.vx || v.facing || 1); if (v.state === 'spent') { for (let i = 0; i < 9; i++) e.put(x + Math.cos(i * .7) * 12 * v.progress, y + Math.sin(i * .7) * 12 * v.progress, X1, RAW); return; } for (let q = 0; q < 3; q++) for (let a = -1; a <= 1; a += .14) { const r = 5 + q * 4 + Math.sin(t * 20 + q); e.put(x + d * (Math.cos(a) * r - q * 2), y + Math.sin(a) * r, q ? X1 : X2, RAW); } e.disc(x, y, 2, X2, RAW); },
  /** Dozvuk po padlém Nedoznělém: jeho poslední úder teprve přijde. */
  dozneni(e, v, t) { const x = e.wx(v.x), y = v.y, w = v.w / 2, k = v.progress; if (v.state === 'warn') { strip(e, x, y, w, k, P5, X1); for (let a = 0; a < TAU; a += .16) { const r = w * (1.1 - k * .8); if (Math.sin(a * 5 + t * 8) > 0) e.put(x + Math.cos(a) * r, y - 18 + Math.sin(a) * r * .6, X1, RAW); } e.disc(x, y - 18, 1 + k * 4, k > .7 ? X2 : X1, RAW); return; } for (let q = 0; q < 3; q++) for (let a = 0; a < TAU; a += .06) { const r = out(k * 2) * w * (1.15 - q * .25); if (k < .85 || Math.sin(a * 9) > 0) e.put(x + Math.cos(a) * r, y - 18 + Math.sin(a) * r * .62, q & 1 ? X1 : X2, RAW); } },
  /** Splátka: sloupec mincí, který spadne shora. */
  splatka(e, v, t) { const x = e.wx(v.x), y = v.y, w = v.w / 2, k = v.progress; const coin = (X, Y, r) => { e.disc(X, Y, r + 1, P1, RAW); e.disc(X, Y, r, F2, RAW); e.disc(X - 1, Y - 1, r * .55, F4, RAW); }; if (v.state === 'warn') { strip(e, x, y, w, k, F1, F4); for (let i = 0; i < 5; i++) e.put(x - w + (i * 9 + t * 30) % (w * 2), y - 4 - i * 3 * k, F3, RAW); coin(x, y - v.h - 4 + Math.sin(t * 9) * 2, 6); return; } const u = out(k * 5), s = Math.max(0, k - .2) / .8; for (let i = 0; i < 8; i++) coin(x + Math.sin(i * 2.1) * w * .5 + Math.sin(i * 7) * s * 16, y - 5 - (1 - u) * v.h - i * 11 * (1 - s) + s * s * 4, 5 - s * 2.5); },
  /** Cizí ruce: vidět je jen jejich stín na zemi. Až když chytí, na chvíli zešednou. */
  ruce(e, v, t) { const x = e.wx(v.x), y = v.y, w = v.w / 2, k = v.progress; if (v.state === 'warn') { for (let f = 0; f < 5; f++) { const a = -2.4 + f * .42, l = w * (.5 + k * .6) * (f % 4 ? 1 : .75); for (let i = 3; i < l; i++) { const X = x + Math.cos(a) * i * 1.5, Y = y + 2 + Math.sin(a) * i * .16; e.put(X, Y, P1, RAW); e.put(X, Y + 1, k > .7 && (i + R(t * 20)) & 1 ? F2 : P1, RAW); } } strip(e, x, y + 2, w, k, P2, k > .7 ? F2 : D1); for (let i = 0; i < 5; i++) { const u = (t * 2 + i / 5) % 1; e.put(x + Math.sin(i * 3) * w, y - u * 14 * k, W5, RAW); } return; }
    const up = out(k * 7) * (1 - Math.max(0, k - .5) * 2), h = v.h * up; if (h < 3) return; for (const pass of [1, 0]) { const c = pass ? P1 : D1; for (let j = 0; j < h * .55; j++) e.box(x - 4 - pass + Math.sin(j * .12) * 2, y - j, 8 + pass * 2, 1, pass ? P1 : j % 7 ? P5 : D1, RAW); for (let f = 0; f < 5; f++) { const a = -2.35 + f * .4, l = h * (f % 4 ? .48 : .34); for (let i = 0; i < l; i++) { const cl = i / l; e.disc(x + Math.cos(a) * i + (f - 2) * -cl * cl * 5, y - h * .55 + Math.sin(a) * i, 2.2 - cl + pass, c, RAW); } } } },
};
