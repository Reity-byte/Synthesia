// Postavy: kostra (IK) + ručně kreslené hlavy, vždy znovu rozkreslené do pixelů. Stejný kód později vypeče sprite sheety.
// Buffer 64x64, chodidla na (32, 56), postava kouká doprava.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { HAIR, HAIR_COLOR, SKIN, EYES, CLOTH, bodyOf, current, drawFace, drawTail, headOf, drawHelm, drawPlate } from './look.js';

export const OX = 32, OY = 56;
const { P1, P2, P3, P4, V1, V2, V3, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, R2, R3 } = C;
export const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;

export function ik(x0, y0, x1, y1, a, b, dir) { // kloub mezi dvěma body
  const dx = x1 - x0, dy = y1 - y0, d = Math.min(Math.hypot(dx, dy) || .01, a + b - .01), m = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - m * m)) * dir, l = Math.hypot(dx, dy) || .01;
  return [x0 + dx / l * m + dy / l * h, y0 + dy / l * m - dx / l * h];
}

// ---- pózy hrdiny: hx,hy boky | lean předklon | f,b chodidla | hf,hb ruce (vůči ramenům) | hd hlava | hem vlání
const base = { hx: 0, hy: -11, lean: 1, f: [3, 0], b: [-3, 0], hf: [4, 8], hb: [2, 8], hd: [0, 0], hem: 0, out: 0, wide: 0 };
const pose = o => ({ ...base, ...o });
export function blend(a, b, k) {
  const r = {}; for (const i in a) r[i] = Array.isArray(a[i]) ? a[i].map((v, j) => mix(v, b[i][j], k)) : mix(a[i], b[i], k); return r;
}
export const foot = (p, stride, lift, stance) => { // došlap jede přesně rychlostí země, takže nohy nekloužou
  p = (p % 1 + 1) % 1;
  if (p < stance) return [mix(stride, -stride, p / stance), 0];
  const k = (p - stance) / (1 - stance);
  return [mix(-stride, stride, k * k * (3 - 2 * k)), -Math.sin(k * Math.PI) * lift];
};
export const POSES = {
  sit: t => pose({ hy: -4, hx: -3, lean: 1 + .3 * Math.sin(t * 2), f: [8, 0], b: [6, 0], hf: [8, 5], hb: [7, 5], hd: [1, 2 + (Math.sin(t * 2) > 0 ? 0 : 1)], hem: 1, wide: 1 }),
  idle: t => { const s = Math.sin(t * 2.4); return pose({ hy: -11 + (s > .3 ? 1 : 0) * .6, hf: [4, 7 + s * .5], hd: [0, s > 0 ? 0 : 1], hem: Math.sin(t * 1.3) * .6 }); },
  // bojový postoj: nízko, široko, pěsti u brady, pruží v kolenou
  ready: t => { const s = Math.sin(t * 5.2), u = s > 0 ? 1 : 0; return pose({ hy: -9 + u * .8, hx: .5, lean: 3, f: [7, 0], b: [-6, 0], hf: [10, -3 + u], hb: [7, -4 + u * .6], hd: [1, 1 + u * .6], hem: Math.sin(t * 1.3) * .6, out: 1 }); },
  warm: t => { const s = Math.sin(t * 7) * .8; return pose({ lean: 2, hf: [9, 3 + s], hb: [8, 5 - s], hd: [1, 1], out: 1 }); },
  walk: p => pose({ hy: -11 + Math.abs(Math.cos(p * TAU)) * 1.2, lean: 2, f: foot(p, 6, 3.5, .56), b: foot(p + .5, 6, 3.5, .56), hf: [4 + Math.sin(p * TAU), 6], hd: [1, Math.abs(Math.cos(p * TAU)) > .7 ? 1 : 0], hem: -1 + Math.sin(p * TAU * 2) }),
  run: p => pose({ hy: -11 + Math.sin(p * TAU * 2) * 1.6, lean: 5, f: foot(p, 9, 7, .4), b: foot(p + .5, 9, 7, .4), hf: [-3 - Math.sin(p * TAU) * 7, 6 - Math.abs(Math.sin(p * TAU)) * 2], hb: [-2 + Math.sin(p * TAU) * 7, 6], hd: [3, 1], hem: -5 + Math.sin(p * TAU * 2), out: 1 }),
  up: () => pose({ hy: -13, lean: 2, f: [3, -5], b: [-4, 1], hf: [8, 3], hb: [-7, 3], hd: [1, -1], hem: -1, out: 1 }),
  down: () => pose({ hy: -13, lean: 1, f: [4, -2], b: [-3, -5], hf: [10, 1], hb: [-9, 0], hd: [1, 1], hem: 2, wide: 3, out: 1 }),
  land: () => pose({ hy: -7, lean: 4, f: [5, 0], b: [-6, 0], hf: [7, 8], hb: [-6, 6], hd: [2, 3], hem: 1, wide: 3, out: 1 }),
  skid: () => pose({ hy: -9, lean: -3, f: [8, 0], b: [-3, 0], hf: [6, 1], hb: [-6, 3], hd: [-1, 1], hem: 5, out: 1 }),
  windup: () => pose({ hy: -9, lean: -1, f: [5, 0], b: [-6, 0], hf: [-5, 1], hb: [6, 1], hd: [0, 1], hem: 2, out: 1 }),
  hit: () => pose({ hy: -8, hx: 3, lean: 5, f: [9, 0], b: [-8, 0], hf: [14, 0], hb: [-4, 3], hd: [3, 1], hem: -5, out: 1 }),
  cross: () => pose({ hy: -8, hx: 3, lean: 6, f: [9, 0], b: [-8, 0], hb: [15, 0], hf: [-3, 4], hd: [3, 1], hem: -5, out: 1 }),
  hook0: () => pose({ hy: -7, hx: -1, lean: -2, f: [6, 0], b: [-7, 0], hf: [-9, 6], hb: [6, 0], hd: [0, 2], hem: 4, out: 1 }),
  hook1: () => pose({ hy: -12, hx: 4, lean: 6, f: [10, 0], b: [-7, -2], hf: [14, -6], hb: [-7, 5], hd: [2, -1], hem: -6, wide: 1, out: 1 }),
  heavy0: k => pose({ hy: -7, hx: -2, lean: -4, f: [8, 0], b: [-6, 0], hf: [-9 + k, -2], hb: [8, 1], hd: [0, 1], hem: 4, wide: 1, out: 1 }),
  heavy1: () => pose({ hy: -7, hx: 5, lean: 8, f: [13, 0], b: [-10, 0], hf: [17, 0], hb: [-8, 2], hd: [3, 2], hem: -8, wide: 1, out: 1 }),
  air: () => pose({ hy: -14, hx: 1, lean: 4, f: [6, -6], b: [-6, -4], hf: [13, 5], hb: [-6, 0], hd: [2, 1], hem: -4, wide: 1, out: 1 }),
  slam0: () => pose({ hy: -15, lean: -1, f: [4, -8], b: [-4, -6], hf: [2, -10], hb: [-1, -10], hd: [0, 1], hem: 2, wide: 2, out: 1 }),
  slam1: () => pose({ hy: -6, hx: 2, lean: 7, f: [8, 0], b: [-7, 0], hf: [7, 10], hb: [4, 10], hd: [3, 4], hem: -2, wide: 4, out: 1 }),
  dodge: k => pose({ hy: -6, hx: -2 + 4 * k, lean: 8, f: [7 - 4 * k, 0], b: [-10 + 2 * k, -1], hf: [-4, 5], hb: [-6, 4], hd: [3, 3], hem: -9, out: 1 }),
  guard: () => pose({ hy: -8, lean: 1, f: [6, 0], b: [-6, 0], hf: [8, -3], hb: [7, 1], hd: [-1, 2], hem: 1, wide: 1, out: 1 }),
  parry: () => pose({ hy: -10, hx: 2, lean: 3, f: [8, 0], b: [-6, 0], hf: [12, -8], hb: [6, 3], hd: [0, 0], hem: -4, wide: 1, out: 1 }),
  hurt: () => pose({ hy: -9, hx: -2, lean: -6, f: [6, -1], b: [-4, 0], hf: [9, 2], hb: [6, -2], hd: [-2, 1], hem: 6, wide: 1, out: 1 }),
  dizzy: t => pose({ hy: -8, hx: Math.sin(t * 7) * 2, lean: Math.sin(t * 7) * 3, f: [6, 0], b: [-6, 0], hf: [5, 9], hb: [-4, 9], hd: [Math.sin(t * 7) * 2, 3], hem: -Math.sin(t * 7) * 2, out: 1 }),
  recover: () => pose({ hy: -9, hx: 2, lean: 3, f: [8, 0], b: [-6, 0], hf: [8, 3], hb: [3, 4], hd: [2, 1], hem: -2, out: 1 }),
};

let buf; const heroBuf = new Pix(64, 64), foeBuf = new Pix(64, 64);
// Vrací buffer a místo zápěstí, kde je uvázaná červená nit.
export function drawHero(q, { blink = false, smear = 0, hurt = false, look = current() } = {}) {
  buf = heroBuf; buf.clear();
  const SK = SKIN[look.skin], [s1, s2, s3] = SK, HC = HAIR_COLOR[look.hairColor], [c0, c1, c2, c3, c4] = look.armor?.plast ? [...look.armor.plast.slice(1), look.armor.plast[1], look.armor.plast[3]] : CLOTH[look.cloth], body = bodyOf(look), { wide: bw, thick } = body, muscle = look.muscle ?? 0; // muscle = vytrénované svaly: rukávy povolí a paže zesílí
  const hx = OX + q.hx, hy = OY + q.hy + body.leg * q.hy / 11, sx = hx + q.lean, sy = hy - 9 - body.torso; // ramena
  const leg = (f, off, skin, cloth, boot) => {
    const x = OX + f[0], y = OY + f[1] - 1, L = 5.6 + body.leg / 2, k = ik(hx + off, hy, x, y, L, L, 1);
    buf.limb(hx + off, hy, k[0], k[1], 2 + thick, 1.6 + thick, cloth); buf.limb(k[0], k[1], x, y, 1.6 + thick, 1.1 + thick, skin);
    const X = Math.round(x), Y = Math.round(y); // dobré boty, které k němu nejdou
    buf.limb(mix(k[0], x, .35), mix(k[1], y, .35), x, y, 1.8, 1.8, boot[0]); buf.rect(X - 2, Y - 1, 6, 2, boot[0]); buf.rect(X - 2, Y + 1, 6, 1, boot[1]);
    const cx = Math.round(mix(k[0], x, .3)), cy = Math.round(mix(k[1], y, .3)); buf.rect(cx - 2, cy - 1, 4, 1, boot[2]);
  };
  const arm = (h, off, skin, shade) => {
    const x = sx + h[0], y = sy + 1 + h[1], L = 5.5 + body.arm, low = muscle > .5 ? 2 : 0, k = ik(sx + off, sy + 1 + low, x, y, L, L, -1);
    buf.limb(sx + off, sy + 1 + low, k[0], k[1], 1.6 + thick + muscle * .25, 1.3 + thick + muscle * .2, muscle > .5 ? skin === s3 ? s2 : s1 : shade); if (muscle > .5) buf.px(Math.round(mix(sx + off, k[0], .5)), Math.round(mix(sy + 1, k[1], .5)) - 1, skin); buf.limb(k[0], k[1], x, y, 1.2 + thick, 1.2 + thick, skin); buf.disc(x, y, 1.7, skin);
    return [x, y];
  };
  const wrist2 = arm(q.hb, -2 - bw, s2, s1);
  leg(q.b, -1.5, s1, P2, [W2, P1, W4]);
  leg(q.f, 1.5, s3, P3, [W3, W1, W5]);
  // pytlovina: velký cizí hadr, hlavní silueta
  const lift = q.lift ?? 0, w = 6 + bw * .7 + q.wide + Math.max(0, lift) * .5, by = hy + 4 - lift, h = q.hem;
  const L = [hx - w + h, by + (h > 0 ? 0 : -Math.min(3, -h * .7))], Rr = [hx + w + h * .35, by - 1];
  const at = (k, d) => [mix(L[0], Rr[0], k), mix(L[1], Rr[1], k) + d];
  const cloak = [[sx - 3 - bw, sy - 1], [sx + 3 + bw, sy - 1], [sx + 5 + bw, sy + 3], Rr, at(.86, 2), at(.74, -1), at(.6, 2), at(.45, 1), at(.33, 3), at(.2, 0), at(.1, 1), L, [sx - 5 - bw, sy + 3]];
  buf.poly(cloak, c1);
  buf.poly([[sx - 3 - bw, sy - 1], [sx - 1, sy + 1], at(.38, 3), at(.2, 0), at(.1, 1), L, [sx - 5 - bw, sy + 3]], c0);
  buf.line(sx + 1, sy + 5, ...at(.62, 0), c0); buf.line(sx + 3, sy + 7, ...at(.82, 0), c0);
  buf.line(sx - 1, sy, sx + 4 + bw, sy, c2); buf.px(sx + 4 + bw, sy + 2, c2); buf.px(sx + 5 + bw, sy + 3, c2);
  buf.rect(Math.round(mix(sx, hx, .6)) - 3, Math.round(mix(sy, hy, .75)), 3, 3, c3); buf.px(Math.round(mix(sx, hx, .6)) - 3, Math.round(mix(sy, hy, .75)), c4); // záplata
  if (look.armor?.telo) drawPlate(buf, look.armor.telo, [sx, sy], [hx, hy], bw, look.armor.tvar?.telo);
  buf.limb(sx - 4, sy, sx + 2, sy - 1, 1.6, 1.4, c0); // kapuce za krkem
  const hd = [Math.round(sx - 7 + q.hd[0]), Math.round(sy - 13 + q.hd[1])];
  const sw = q.hair ?? 0, up = lift * .9 + Math.abs(sw) * .35; // dva volné prameny vzadu, jeden z nich světlý
  const style = HAIR[look.hair], head = headOf(look.hair);
  drawTail(buf, style.tail, hd, sw, up, HC);
  if (style.bun) { buf.disc(hd[0] + 3, hd[1] + 1, 3, HC[0]); buf.disc(hd[0] + 3, hd[1], 1.6, HC[1]); buf.px(hd[0] + 3, hd[1] - 1, HC[2]); }
  buf.stamp(head.rows, hd[0], hd[1] - head.up, { h: HC[0], H: HC[1], w: HC[2], d: s1, s: s2, S: s3, e: P1, i: EYES[look.eyes] });
  if (hurt) { for (const x of [7, 11]) { buf.px(hd[0] + x, hd[1] + 8, s3); buf.px(hd[0] + x, hd[1] + 9, P1); buf.px(hd[0] + x + (x < 9 ? 1 : -1), hd[1] + 8, P1); } buf.rect(hd[0] + 8, hd[1] + 11, 2, 1, P1); }
  if (blink && !hurt) for (const x of [7, 11]) { buf.px(hd[0] + x, hd[1] + 8, s3); buf.px(hd[0] + x, hd[1] + 9, s1); }
  if (look.face !== 'cista') drawFace(buf, look.face, ...hd, { skin: SK, hair: HC });
  if (look.armor?.hlava) drawHelm(buf, look.armor.hlava, look.armor.chochol, ...hd, sw, look.armor.tvar?.hlava);
  let wrist;
  if (q.out > .5) wrist = arm(q.hf, 2 + bw, s3, c0);
  else { wrist = [sx + q.hf[0], sy + 1 + q.hf[1]]; if (muscle > .5) { // vytrénovaná paže visí před hadrem holá
    const ax = sx - .5, ay = sy + 4, r = 1.7 + thick * .5 + muscle * .25; buf.limb(ax - 1, ay, wrist[0] - 1, wrist[1], r, 1.5, s1); buf.limb(ax, ay, wrist[0], wrist[1], r, 1.4, s2); buf.limb(ax + .6, ay, wrist[0], wrist[1], r - .7, 1.2, s3); } buf.disc(wrist[0], wrist[1], 1.7, s3); }
  buf.outline(P1);
  buf.px(Math.round(wrist[0]) - 1, Math.round(wrist[1]) - 1, R3); buf.px(Math.round(wrist[0]) - 1, Math.round(wrist[1]), R3);
  if (smear) { // šmouha úderu: jeden snímek, tvar místo efektu
    buf.poly([[sx - 6, sy + 5], [sx + 6, sy - 1], [wrist[0] + 5, wrist[1] - 2], [wrist[0] + 7, wrist[1] + 1], [wrist[0] + 3, wrist[1] + 3], [sx + 6, sy + 4]], B5);
    buf.line(sx + 2, sy + 4, wrist[0], wrist[1] + 3, R3);
  }
  return { buf, wrist: [wrist[0] - OX - 1, wrist[1] - OY], wrist2: [wrist2[0] - OX - 1, wrist2[1] - OY] };
}

// ---- Jíra Špalek: čtverec s malou hlavou
const BH = ['..ooooo.', '.ooooooo', '.ossssso', '.sSeSSe.', '.sSSrSS.', '.bbSSbb.', '..bbbb..'];
export function drawBrawler(p, look) { // p: 0..1 fáze úderu, look: kouká na hrdinu
  buf = foeBuf; buf.clear();
  const s = Math.sin(p * TAU), punch = look ? 0 : Math.max(0, s) ** 3, wind = look ? 0 : Math.max(0, -s) ** 2;
  const x = OX + punch * 4 - wind * 2, y = OY - 12, sy = y - 15 + wind * 2;
  buf.limb(x - 5, y, x - 7, OY - 2, 4, 2.6, V1); buf.limb(x + 5, y, x + 7, OY - 2, 4, 2.6, V2); buf.rect(x - 11, OY - 2, 8, 2, W2); buf.rect(x + 4, OY - 2, 8, 2, W2);
  buf.limb(x + 9, sy + 4, x + 14, sy + 10, 3.6, 2.6, S1); buf.disc(x + 14, sy + 11, 3.2, B2); // zadní ruka
  buf.poly([[x - 11, sy + 3], [x - 7, sy], [x + 7, sy - 1], [x + 11, sy + 3], [x + 10, y + 2], [x - 10, y + 2]], S3); // trup
  buf.poly([[x - 11, sy + 3], [x - 7, sy], [x - 5, sy + 5], [x - 4, y + 2], [x - 10, y + 2]], S2);
  buf.line(x + 1, sy + 6, x + 8, sy + 6, S2); buf.px(x + 5, y - 3, S1); buf.line(x + 3, sy + 1, x + 8, sy + 2, S4);
  buf.line(x - 7, sy, x + 8, y - 1, W2, 3); buf.rect(x - 10, y, 21, 3, W3); buf.rect(x + 1, y, 4, 3, W5); // kšanda a pás
  buf.stamp(BH, Math.round(x) - 2, Math.round(sy) - 7, { o: W1, s: S2, S: S3, e: P1, b: W2, r: S1 }, look < 0);
  const ex = x - 13 + punch * 14 - wind * 4, ey = sy + 9 - punch * 5, fx = x - 6 + punch * 27 - wind * 7, fy = sy + 11 - punch * 7 - wind * 5;
  buf.outline(P1); // přední ruka se kreslí po obrysu, aby se neztratila v trupu
  buf.limb(x - 8, sy + 4, ex, ey, 4.8, 3.8, P1); buf.limb(ex, ey, fx, fy, 3.8, 3.4, P1); buf.disc(fx, fy, 4.4, P1);
  buf.limb(x - 8, sy + 4, ex, ey, 3.8, 2.8, S3); buf.limb(ex, ey, fx, fy, 2.8, 2.4, S3); buf.disc(fx, fy, 3.4, B4); buf.line(fx - 3, fy + 1, fx + 2, fy + 2, B2); buf.line(x - 10, sy + 2, x - 7, sy + 1, S4);
  return { buf, punch };
}

// ---- Kvíčala: hromada hadrů, ze které koukají oči a jedna ruka
export function drawKvicala(p, t, look) {
  p.clear();
  const b = Math.sin(t * 1.8) > .2 ? 1 : 0;
  p.poly([[4, 30], [6, 19 + b], [11, 11 + b], [17, 8 + b], [23, 12 + b], [28, 21 + b], [31, 30]], B1);
  p.poly([[4, 30], [6, 19 + b], [11, 11 + b], [14, 18], [12, 30]], P3);
  p.poly([[17, 30], [16, 20 + b], [24, 14 + b], [28, 21 + b], [31, 30]], V3);
  p.poly([[12, 13 + b], [17, 8 + b], [23, 12 + b], [24, 17 + b], [12, 18 + b]], B2); p.line(12, 13 + b, 17, 8 + b, B3); p.line(17, 8 + b, 22, 11 + b, B3);
  p.rect(13, 13 + b, 9, 4, P1);
  if (t % 3.7 > .15) for (const x of [14, 18]) { p.rect(x, 14 + b, 3, 2, B5); p.rect(x + (look > 0 ? 2 : 0), 14 + b, 1, 2, P1); }
  for (const [x, y] of [[8, 24], [21, 23], [26, 27]]) { p.rect(x, y, 3, 3, W3); p.px(x, y, W5); }
  for (let x = 5; x < 31; x += 3) p.px(x, 30, x % 2 ? B1 : V2);
  const r = Math.max(0, Math.sin(t * .8)) * 4; // ruka sahá po botách
  p.limb(9, 23, 4 - r, 25, 1.4, 1, S2); p.px(2 - r, 24, S2); p.px(2 - r, 26, S2); p.px(1 - r, 25, S3);
  p.outline(P1);
}
// ---- Vrána: dřepí na kůlu, dlouhé končetiny, černé cáry
export function drawVrana(p, t, look, air) {
  p.clear();
  const x = 20, y = air ? 17 : 19, f = i => Math.sin(t * 4 - i) * (air ? 3 : 1.4);
  for (let i = 0; i < 4; i++) p.poly([[x - 3, y - 7 + i * 2], [x - 3, y - 2 + i * 2], [x - 13 - i % 2 * 3, y + 3 + i * 3 + f(i)]], i % 2 ? A1 : P3); // cáry
  p.poly([[x - 5, y - 8], [x + 3, y - 9], [x + 4, y + 1], [x - 4, y + 2]], A1); p.line(x - 4, y - 8, x + 3, y - 8, A2, 2);
  if (air) { p.limb(x, y, x + 6, y + 6, 1.6, 1.2, P3); p.limb(x + 6, y + 6, x + 2, y + 12, 1.2, 1, S2); p.limb(x - 2, y, x - 8, y + 9, 1.6, 1, P3); }
  else { p.limb(x - 1, y, x + 8, y - 4, 1.8, 1.4, A1); p.limb(x + 8, y - 4, x + 1, y + 6, 1.3, 1, S2); p.limb(x - 2, y, x + 4, y - 3, 1.6, 1.2, P2); p.limb(x + 4, y - 3, x - 1, y + 6, 1.2, 1, S1); p.rect(x - 3, y + 6, 7, 2, W2); }
  p.limb(x + 1, y - 6, x + 9, y, 1.2, 1, S2); p.limb(x + 9, y, x + 6, y + 9, 1, .9, S3); p.rect(x + 7, y - 1, 3, 3, B2); // obvázaný loket
  const hx = x - 1 + (look > 0 ? 1 : 0), hy = y - 17;
  p.stamp(['..kkkk.k', '.kkkKkk.', 'kkkkkkkk', 'kkkSSSk.', '.kkeSe..', '..sSSS..', '...ss...'], hx - 2, hy + 1, { k: P1, K: P4, S: S3, s: S2, e: P1 });
  p.outline(P1);
}
