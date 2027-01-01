// Lidé kolem výdělků ve velkém městě: bankéřka, prodavač zdí, švadlena a ti, kdo patří k podnikům. A jejich zboží u dveří.
import { C } from './palette.js';
import { drawWalker } from './scenes/townsfolk.js';
import { drawCargo } from './trades-desk.js';
import { Pix } from './pix.js';
const { P1, P2, P3, P4, V2, V3, V4, W2, W3, W4, W5, B1, B2, B3, B4, B5, A2, A3, F2, F3, F4 } = C;
const LOOK = { truhlova: ['kosik', 7], kolik: ['hul', 10], nitka: ['kosik', 11], marka: ['kosik', 6], vit: ['nosic', 5], bohous: ['nosic', 9], palec: ['ucen', 10], jitka: ['kosik', 1], souckova: ['kosik', 14] };

const EXTRA = {
  truhlova(p, t) { for (let i = 0; i < 4; i++) p.disc(30 + i * 4, 46 + (i % 2), 1.6, W5); p.rect(34, 47, 4, 5, W5); p.px(35, 49, P1); },
  kolik(p) { p.poly([[42, 32], [57, 29], [58, 43], [43, 46]], B4); p.line(44, 34, 56, 32, W3); p.line(45, 38, 53, 37, B2); p.line(45, 42, 55, 40, B2); },
  nitka(p, t) { const s = Math.sin(t * 3) * 3; p.line(44, 40, 52, 36 + s, B5); p.line(52, 36 + s, 49, 44, B4); p.px(53, 35 + s, B5); p.rect(27, 40, 5, 3, W5); p.rect(27, 41, 5, 1, P3); },
  palec(p, t) { const k = Math.floor(t * 2) % 2; for (const [x, y] of [[44, 42 - k], [51, 41 + k]]) { p.poly([[x, y], [x + 5, y], [x + 6, y + 7], [x - 1, y + 7]], W4); p.line(x, y + 1, x, y + 6, W5); p.line(x - 1, y + 6, x + 6, y + 6, B3); } p.px(48, 38, V4); },
  jitka(p) { p.line(44, 39, 58, 33, W3, 4); p.line(44, 38, 57, 32, W5); p.rect(56, 30, 3, 6, F3); p.disc(33, 45, 2.6, F3); p.px(33, 44, F4); },
  souckova(p, t) { p.rect(39, 43, 14, 12, W2); p.rect(39, 43, 14, 1, W5); p.rect(40, 45, 12, 9, P2); for (let i = 0; i < 3; i++) { const k = Math.floor(t * 1.6 + i) % 3; p.line(40, 46 + i * 3, 51, 46 + i * 3, W4); for (const b of [0, 2, 6 + k]) p.rect(41 + b, 45 + i * 3, 1, 2, i === 1 ? F3 : B5); } p.line(27, 33, 33, 37, B4); p.px(26, 32, B5); },
  marka(p) { p.rect(31, 42, 10, 15, B4); p.line(31, 42, 31, 57, B5); p.line(40, 43, 40, 57, B2); }, vit(p) { p.rect(31, 41, 11, 14, W3); p.line(31, 41, 41, 41, W5); }, bohous(p) { p.line(29, 42, 43, 42, B3, 2); p.rect(35, 41, 4, 4, W5); },
};
export const PEOPLE = Object.keys(LOOK);
export function drawPerson(id, v) { const [kind, seed] = LOOK[id], a = drawWalker({ kind, seed, t: v.t, anim: 'idle', stride: 0, talking: v.talking }); EXTRA[id](a.buf, v.t); a.buf.outline(P1); return a; }

/** Zboží před vlastním podnikem: podle toho, co se tam prodává. Čím větší podnik, tím víc. */
const GOODS = { obili: 'platno', vino: 'sudy', ryby: 'ryby' }, wares = {};
export function waresPix(druh, stupen) {
  const key = `${druh}${stupen}`; if (wares[key]) return wares[key]; const p = wares[key] = new Pix(120, 70), n = 1 + Math.min(1, stupen);
  for (let k = 0; k < n; k++) { const x = 36 + k * 50, y = 62;
    if (druh === 'polevka') { p.poly([[x - 17, y - 20], [x + 17, y - 20], [x + 12, y - 4], [x - 12, y - 4]], B1); p.line(x - 18, y - 20, x + 18, y - 20, B3, 3); p.rect(x - 14, y - 22, 28, 2, W5); p.line(x + 5, y - 22, x + 14, y - 36, W4, 2); for (const s of [-10, 0, 10]) { p.poly([[x + s - 4, y], [x + s, y - 7], [x + s + 4, y]], F2); p.px(x + s, y - 3, F4); } }
    else if (druh === 'hrnce') for (const [i, h, s] of [[-13, 0, 10], [10, 0, 12], [-3, 17, 9]]) { p.disc(x + i, y - s - h, s, W3); p.disc(x + i - 2, y - s - h - 2, s * .6, W4); p.rect(x + i - s * .6, y - s * 2 - h, s * 1.2, 4, W5); p.rect(x + i - s * .5, y - s * 2 - h + 2, s, 2, P2); }
    else if (druh === 'hracky') { p.poly([[x - 18, y - 16], [x + 6, y - 16], [x + 10, y - 27], [x + 17, y - 23], [x + 11, y - 9], [x - 18, y - 8]], W4); for (const s of [-14, 6]) { p.line(x + s, y - 9, x + s, y - 4, W3, 3); p.disc(x + s, y - 3, 4, W2); p.disc(x + s, y - 3, 2, W5); } p.px(x + 12, y - 23, P1); p.rect(x - 8, y - 20, 9, 4, A2); p.line(x + 8, y - 26, x + 2, y - 17, P4, 3); }
    else drawCargo(p, GOODS[druh], x, y);
  }
  p.outline(P1); return p;
}
/** Cedule „na prodej“: klíč na kůlu, protože ne každý ve městě čte. */
export function drawForSale(put, x, y, t) { for (let j = 0; j < 40; j++) { put(x, y - j, W4, 1); put(x + 1, y - j, W2, 1); } const s = Math.round(Math.sin(t * 1.2)); for (let j = 0; j < 17; j++) for (let i = -13; i < 14; i++) { const X = x + i + (j > 12 ? s : 0), edge = i === -13 || i === 13 || !j || j === 16; put(X, y - 40 + j, edge ? P1 : j === 1 ? W5 : W3, 1); } for (let a = 0; a < 16; a++) put(x - 5 + Math.round(Math.cos(a / 2.5) * 3), y - 32 + Math.round(Math.sin(a / 2.5) * 3), F3, 1); for (let i = 0; i < 9; i++) put(x - 1 + i, y - 32, F3, 1); for (const i of [5, 7]) for (let j = 1; j < 4; j++) put(x + i, y - 32 + j, F3, 1); }
