// Kresba Klikova krámku: trám s háčky a zvonky, stěna klíčů, Klika za pultem a na sukně to, co hrdina zrovna vybral. Jen barvy palety.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { ik } from '../../art/rig.js';
import { VW, VH } from '../easel.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A2, A3, A4, F2, F3, F4 } = C;
export const HOOKS = [52, 108, 164, 316, 372, 428], BEAM = 12, HANG = 74, COUNTER = 138, SPOT = [240, 192];

function key(p, x, y, len, c, d) { p.disc(x, y, 3, c); p.disc(x, y, 1.2, P1); p.rect(x, y + 3, 1, len, c); p.rect(x + 1, y + 3, 1, len, d); p.rect(x + 1, y + len, 2 + len % 2, 1, c); p.rect(x + 1, y + len + 2, 3, 1, c); }
export function buildShop() {
  const p = new Pix(VW, VH), r = rng(41);
  // zadní stěna z cizích dveří: každé prkno odjinud, mezi nimi klíčové dírky
  let x0 = 0; for (let i = 0; x0 < VW; i++) { const w = 26 + (r() * 22 | 0), c = [[W1, W2], [P2, P3], [W1, W2], [V1, V2]][i * 3 % 4]; for (let y = 0; y < COUNTER; y++) for (let x = x0; x < x0 + w; x++) { const g = Math.sin(x * .5 + Math.sin(y * .04 + i) * 2.2); p.px(x, y, x === x0 ? P1 : g > .82 ? c[1] : c[0]); }
    if (i % 2) { const kx = x0 + w / 2 | 0, ky = 108 + (r() * 14 | 0); p.poly([[kx - 4, ky - 6], [kx + 5, ky - 7], [kx + 4, ky + 9], [kx - 3, ky + 8]], B1); p.disc(kx, ky - 1, 2, P1); p.rect(kx - 1, ky, 2, 5, P1); } x0 += w; }
  // klíče na hřebících, řada za řadou, nikdy rovně; za Klikou je místo
  for (let j = 0; j < 3; j++) for (let x = 14 + j * 7; x < VW; x += 15 + r() * 7) { const y = 38 + j * 30 + Math.sin(x * .05 + j) * 4; if (Math.abs(x - 240) < 36) continue; key(p, x | 0, y | 0, 8 + (r() * 8 | 0), j % 2 ? B1 : W3, P2); }
  // trám s háčky
  for (let x = 0; x < VW; x++) { const o = Math.round(Math.sin(x * .013 + 1) * 2); p.rect(x, 0, 1, BEAM + o, W2); p.rect(x, BEAM + o - 4, 1, 3, W3); p.px(x, BEAM + o - 5, W4); p.rect(x, BEAM + o, 1, 2, P1); }
  for (const x of HOOKS) { p.line(x, BEAM, x, BEAM + 5, B2, 2); p.line(x, BEAM + 5, x + 3, BEAM + 7, B2, 2); p.px(x, BEAM + 1, B4); }
  // pult ze starých dveří, na něm odřené sukno
  for (let x = 0; x < VW; x++) { const e = COUNTER + Math.round(Math.sin(x * .02) * 1.2); p.px(x, e - 1, P1); p.rect(x, e, 1, 4, W4); p.px(x, e, W5); for (let y = e + 4; y < VH; y++) p.px(x, y, (y - e) % 34 < 1 ? P1 : Math.sin(y * .7 + Math.sin(x * .03) * 2) > .86 ? W1 : W2); }
  const edge = (x, y) => Math.abs((x - 240) / 206) ** 4 + Math.abs((y - 206) / 62) ** 6 + Math.sin(x * .09) * .04 + Math.sin(y * .16 + x * .02) * .05;
  for (let y = COUNTER + 5; y < VH; y++) for (let x = 20; x < 460; x++) { const e = edge(x, y); if (e > 1) continue; p.px(x, y, e > .93 ? W4 : e > .88 ? P2 : r() < .012 ? P4 : r() < .02 ? P2 : P3); }
  for (const [x, y] of [[32, 170], [452, 178]]) { for (let i = 0; i < 5; i++) { p.disc(x + (i * 7) % 11 - 5, y + i * 4, 3.4, P1); p.disc(x + (i * 7) % 11 - 5, y + i * 4, 2.4, i % 2 ? W4 : B2); } }                  // rozebrané zámky
  return p;
}
/** Zvonek na každém háčku; ring 0..1 = cinká. */
export function drawBell(easel, x, t, ring) { const o = Math.round(Math.sin(t * 34) * ring * 3), y = BEAM + 9; easel.box(x - 5 + o, y, 5, 1, W5, 1); easel.box(x - 6 + o, y + 1, 6, 4, W4, 1); easel.box(x - 6 + o, y + 1, 2, 4, F3, 1); easel.box(x - 7 + o, y + 5, 8, 1, W5, 1); easel.put(x - 3 - o, y + 7, W3, 1); }
/** Provázek, na kterém věc visí, a papírek s cenou: utržený, pokaždé jinak. */
export function drawPledge(easel, pix, x, y, sway, seed, dear) {
  easel.seg(x + 1, BEAM + 7, x + sway, y - (pix.h >> 1) + 2, W5, 1);
  const X = Math.round(x + sway - pix.w / 2), Y = Math.round(y - pix.h / 2); pix.blit(easel.fb, X, Y, false, 3, easel.depth);
  const tx = Math.round(x + sway * 1.5), ty = y + 19; easel.seg(x + sway, y + (pix.h >> 1) - 2, tx, ty, W5, 1);
  for (let j = 0; j < 13; j++) { const l = 13 + Math.round(Math.sin(j * 1.3 + seed * 2)) - (j < 2 ? 4 - j * 2 : 0), r = 13 + Math.round(Math.sin(j * 1.7 + seed)) - (j < 2 ? 4 - j * 2 : 0); for (let i = -l - 1; i <= r + 1; i++) easel.put(tx + i, ty + j, i === -l - 1 || i > r || j === 0 || j === 12 ? P1 : j > 10 ? B3 : dear ? B3 : B4, 3); }
  return [tx, ty];
}

// ---- schránka a měšec, malé na háček
const small = {};
export function smallPix(id) {
  if (small[id]) return small[id]; const p = small[id] = new Pix(28, 26);
  if (id === 'schranka') { p.poly([[4, 10], [7, 6], [21, 5], [24, 9], [24, 21], [4, 22]], W3); p.poly([[4, 10], [7, 6], [21, 5], [24, 9]], W4); p.line(4, 11, 24, 10, P1); p.rect(7, 6, 2, 16, B1); p.rect(19, 6, 2, 15, B1); p.rect(12, 10, 5, 6, B3); p.rect(14, 12, 1, 3, P1); p.line(14, 5, 14, 2, W5); }
  else { p.poly([[10, 6], [18, 6], [23, 15], [21, 22], [7, 22], [5, 15]], W3); p.poly([[10, 7], [13, 7], [10, 21], [7, 21], [6, 15]], W4); p.rect(9, 5, 10, 2, B3); p.poly([[9, 5], [11, 2], [17, 2], [19, 5]], W3); p.line(6, 18, 22, 18, P1); p.line(7, 19, 21, 19, W2); }
  p.outline(P1); return p;
}

// ---- velké věci na sukně
const big = new Pix(200, 96);
/** Schránka; open 0..1 zvedá víko, turn = kolik kolíků už cvaklo, shine = barva toho, co je uvnitř. */
export function drawBox(easel, open, turn, t, shine) {
  const p = big; p.clear(); const x = 100, y = 54, lift = Math.round(open * 24), jolt = turn && !open ? Math.round(Math.sin(t * 40)) : 0;
  p.poly([[x - 44 + jolt, y - 6], [x + 43 + jolt, y - 8], [x + 45 + jolt, y + 32], [x - 42 + jolt, y + 34]], W3); for (let i = 0; i < 5; i++) p.line(x - 42, y + 2 + i * 7, x + 43, y + 1 + i * 7, i % 2 ? W2 : W4);
  if (open > 0) { p.poly([[x - 41, y - 8], [x + 40, y - 10], [x + 36, y - 10 - lift], [x - 37, y - 8 - lift]], P1); if (shine) for (let i = 0; i < 26; i++) { const k = (t * .8 + i * .37) % 1; p.rect(x - 32 + (i * 23) % 64, y - 8 - k * lift, 2, 2, shine[i % shine.length]); } }
  p.poly([[x - 45 + jolt, y - 6 - lift], [x + 44 + jolt, y - 8 - lift], [x + 38, y - 24 - lift * 1.2], [x - 38, y - 22 - lift * 1.2]], W4); p.line(x - 37, y - 21 - lift * 1.2, x + 37, y - 23 - lift * 1.2, W5, 2); p.line(x - 44, y - 7 - lift, x + 43, y - 9 - lift, W2, 2);
  for (const s of [-1, 1]) { const X = x + s * 29 + jolt; p.rect(X - 3, y - 6, 7, 39, B1); p.rect(X - 3, y - 6, 2, 39, B3); for (const k of [2, 14, 27]) p.rect(X, y + k, 2, 2, B4); p.poly([[X - 3, y - 8 - lift], [X + 4, y - 8 - lift], [X + 3 - s * 4, y - 23 - lift * 1.2], [X - 3 - s * 4, y - 23 - lift * 1.2]], B1); }
  p.poly([[x - 9, y - 2], [x + 9, y - 3], [x + 10, y + 13], [x, y + 18], [x - 10, y + 14]], B2); p.poly([[x - 9, y - 2], [x + 9, y - 3], [x + 8, y + 1], [x - 8, y + 2]], B4); p.disc(x, y + 6, 3, P1); p.rect(x - 1, y + 7, 3, 6, P1);
  for (let i = 0; i < 3; i++) p.rect(x - 6 + i * 5, y - 1, 2, 2, i < turn ? F3 : P2);
  p.outline(P1); p.blit(easel.fb, SPOT[0] - 100, SPOT[1] - 54, false, 3, easel.depth);
}
/** Měšec s dvojitým dnem: nahoře pár grošů naoko, pod druhým dnem zbytek. */
export function drawPurse(easel, t) {
  const p = big; p.clear(); const x = 100, y = 48, b = Math.sin(t * 1.6) > .3 ? 1 : 0;
  p.poly([[x - 12, y - 24], [x + 12, y - 25], [x + 33, y + 4], [x + 30, y + 20], [x - 31, y + 20], [x - 34, y + 3]], W3); p.poly([[x - 12, y - 23], [x - 3, y - 23], [x - 14, y + 19], [x - 30, y + 19], [x - 33, y + 3]], W4); for (const i of [-1, 0, 1]) p.line(x + i * 6, y - 22, x + i * 15, y + 6, W2);
  p.poly([[x - 12, y - 25], [x - 17, y - 36], [x - 5, y - 33], [x + 3, y - 38], [x + 9, y - 33], [x + 17, y - 35], [x + 12, y - 25]], W3); p.rect(x - 13, y - 27, 27, 4, B3); p.line(x + 13, y - 25, x + 28, y - 14 + b, B3, 2); p.disc(x + 29, y - 13 + b, 2, B4);
  p.poly([[x - 30, y + 22 + b], [x + 30, y + 22 + b], [x + 25, y + 36 + b], [x - 24, y + 36 + b]], W2); p.line(x - 28, y + 23 + b, x + 28, y + 23 + b, P1, 2); for (let i = 0; i < 7; i++) { const X = x - 21 + i * 7; p.disc(X, y + 27 + b + i % 2, 3.4, W4); p.disc(X - 1, y + 26 + b + i % 2, 2, F3); }
  p.outline(P1); p.blit(easel.fb, SPOT[0] - 100, SPOT[1] - 48, false, 3, easel.depth);
}
/** Klikova lupa: surovina pod sklem třikrát větší, další kusy leží vedle v pravé velikosti. */
export function drawLens(easel, pix, n, t) {
  const [cx, cy] = SPOT, R = 34, x0 = cx + Math.round(Math.sin(t * .8) * 2), K = 3;
  for (let i = 0; i < 40; i++) { const w = 4 - (i > 34 ? 1 : 0); for (let j = -w; j <= w; j++) easel.put(x0 + 25 + i + j * .7, cy + 25 + i * .55 - j, Math.abs(j) === w ? P1 : j < -1 ? W4 : W3, 3); }
  for (let y = -R - 3; y <= R + 3; y++) for (let x = -R - 3; x <= R + 3; x++) { const d = Math.hypot(x, y); if (d > R + 3) continue; const q = d > R ? 0 : pix.get(Math.floor((x + pix.w * K / 2) / K), Math.floor((y + pix.h * K / 2) / K)); easel.put(x0 + x, cy + y, d > R + 2 ? P1 : d > R ? x + y < -8 ? W5 : W4 : d > R - 1 ? P1 : q || (x + y < -34 && x + y > -40 ? A3 : P2), 3); }
  for (let k = 1; k < n; k++) pix.blit(easel.fb, cx - 74 - k * 6, cy - 6 + k * 5, false, 3, easel.depth);
}

// ---- Klika: hubený, sklíčko v oku, na krku kruh klíčů, prsty delší než řeči
const kb = new Pix(170, 100), KX = 85, KY = 98;
/** side -1 | 1 = ke které straně ukazuje, reach 0..1 jak moc, work = páčí zámek */
export function drawKlika({ t = 0, talk = false, blink = false, side = 1, reach = 0, work = false }) {
  const p = kb; p.clear(); const b = Math.sin(t * 1.5) > .2 ? 1 : 0, x = KX, sy = 62 + b, lean = work ? 0 : side * reach * 3, hx = Math.round(x + lean), hy = 38 + b + (work ? 4 : 0);
  p.poly([[x - 25, KY], [x - 23, sy + 6], [x - 12, sy - 3], [x + 12, sy - 3], [x + 23, sy + 6], [x + 25, KY]], V3); p.poly([[x - 25, KY], [x - 23, sy + 6], [x - 12, sy - 3], [x - 7, sy - 2], [x - 15, KY]], V2); p.line(x + 13, sy - 2, x + 22, sy + 6, V4, 2);
  p.poly([[x - 8, sy - 3], [x + 8, sy - 3], [x + 6, KY], [x - 6, KY]], P4); p.line(x, sy + 4, x, KY, P2); p.limb(x, sy - 4, hx, hy + 12, 5, 5, S2);
  for (let i = -13; i <= 13; i++) p.px(x + i, sy + 14 - (i / 13) ** 2 * 14, B3); for (let i = -4; i < 5; i++) { const o = Math.round(Math.sin(t * 2.4 + i) * .8), l = 6 + (i + 9) * 5 % 6, X = x + i * 3 + o, Y = sy + 13 - Math.abs(i) * .8; p.rect(X, Y, 1, l, i % 2 ? W5 : B3); p.rect(X + 1, Y + l - 2, 2, 1, i % 2 ? W5 : B3); p.rect(X + 1, Y + l, 2, 1, i % 2 ? W5 : B3); }
  const arm = (hand, s) => { const q = [x + s * 20, sy + 7], k = ik(...q, ...hand, 24, 24, s); p.limb(...q, ...k, 5.5, 4.5, s < 0 ? V2 : V3); p.limb(...k, ...hand, 4.5, 3, s < 0 ? V2 : V3); p.disc(...hand, 3.2, S3); };
  if (work) for (const s of [-1, 1]) { const h = [x + s * 9, KY - 5 + Math.round(Math.sin(t * 22 + s))]; arm(h, s); p.line(...h, x + s * 2, KY - 1, B4); }
  else for (const s of [-1, 1]) { const h = s === side && reach > .05 ? [x + s * (20 + reach * 24), sy + 28 - reach * 26] : [x + s * 22, KY - 6]; arm(h, s); for (const f of [-2, 0, 2]) p.limb(...h, h[0] + (s === side ? s * 7 * reach : 0) + f, h[1] + (s === side && reach > .05 ? -3 + f : 6), 1.2, .8, S3); }
  // hlava: dlouhá, čapka naraženou do čela, pramen šedin, špičatá brada
  p.poly([[hx - 11, hy - 8], [hx + 11, hy - 8], [hx + 11, hy + 5], [hx + 4, hy + 16], [hx - 4, hy + 16], [hx - 11, hy + 5]], S3); p.poly([[hx - 11, hy - 8], [hx - 6, hy - 8], [hx - 7, hy + 5], [hx - 2, hy + 16], [hx - 4, hy + 16], [hx - 11, hy + 5]], S2);
  for (const s of [-1, 1]) { p.disc(hx + s * 12, hy + 1, 2.6, S2); p.poly([[hx + s * 10, hy - 4], [hx + s * 14, hy + 5], [hx + s * 11, hy + 9]], B2); }
  p.poly([[hx - 13, hy - 5], [hx - 12, hy - 15], [hx - 5, hy - 21], [hx + 8, hy - 20], [hx + 13, hy - 13], [hx + 13, hy - 5]], P3); p.line(hx - 13, hy - 6, hx + 13, hy - 6, P4, 2); p.line(hx - 8, hy - 17, hx + 5, hy - 19, P5);
  const look = work ? 0 : side * (reach > .3 ? 1 : 0); if (blink) p.rect(hx - 7, hy + 1, 5, 1, P1); else { p.rect(hx - 7, hy - 1, 5, 4, B5); p.rect(hx - 5 + look, hy, 2, 3, P1); } p.line(hx - 8, hy - 3, hx - 2, hy - 2, B2, 2);
  p.disc(hx + 5, hy + 1, 5, W5); p.disc(hx + 5, hy + 1, 3.8, A3); p.rect(hx + 4 + look, hy, 3, 3, P1); p.px(hx + 3, hy - 1, B5); p.px(hx + 4, hy - 2, A4); p.line(hx + 9, hy + 4, hx + 13, hy + 14, W5);
  p.poly([[hx - 1, hy + 2], [hx + 2, hy + 2], [hx + 3, hy + 8], [hx - 2, hy + 8]], S2); p.px(hx + 1, hy + 6, S4); const open = talk && Math.sin(t * 17) > 0; p.rect(hx - 3, hy + 11, 7, open ? 3 : 1, P1); if (!open) p.px(hx + 4, hy + 10, P1); p.line(hx - 2, hy + 16, hx + 2, hy + 18, B2, 2);
  p.outline(P1); return { buf: p, ox: KX, oy: KY };
}
