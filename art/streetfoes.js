// Šaty lidí, co se perou v ulicích velkého města. Tělo a údery půjčuje Jíra nebo Vrána z foes.js.
import { C } from './palette.js';
const { P1, P3, P4, P5, V1, V2, V3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1 } = C;
/** Přes tělo Jíry: (p, rameno x, y, bok x, y, hlava x, y). */
export const OVER_JIRA = {
  soudek(p, sx, sy, x, y, hx, hy) { // vězí v sudu, obruče, koudel místo vlasů
    p.poly([[sx - 11, sy + 4], [sx + 11, sy + 3], [x + 14, (sy + y) / 2 + 2], [x + 11, y + 6], [x - 11, y + 6], [x - 14, (sy + y) / 2 + 2]], W3);
    for (const o of [-8, -3, 3, 8]) p.line(sx + o, sy + 5, x + o * 1.1, y + 5, o < 0 ? W4 : W1); p.line(sx - 10, sy + 5, x - 12, y - 1, W5);
    p.line(sx - 12, sy + 7, sx + 12, sy + 6, B2, 2); p.line(sx - 11, sy + 6, sx, sy + 6, B4); p.line(x - 12, y + 3, x + 12, y + 3, B2, 2); p.line(x - 11, y + 2, x, y + 2, B4);
    for (const s of [-1, 1]) p.line(sx + s * 6, sy - 1, sx + s * 7, sy + 5, W1, 2); p.rect(hx, hy - 2, 9, 3, W5); for (let i = 0; i < 5; i++) p.px(hx + i * 2, hy - 3 - (i & 1), W5);
  },
  mnisek(p, sx, sy, x, y, hx, hy) { // kutna přes jedno rameno, provaz, kápě do čela
    p.poly([[sx - 11, sy + 2], [sx + 6, sy - 1], [x + 9, y + 8], [x - 10, y + 8]], B2); p.poly([[sx - 11, sy + 2], [sx - 6, sy], [x - 5, y + 8], [x - 10, y + 8]], B3); for (const o of [-1, 4]) p.line(sx + o, sy + 4, x + o * 1.4, y + 7, B1);
    p.line(x - 9, y, x + 9, y, W5, 2); p.line(x + 4, y + 1, x + 6, y + 9, W5); p.disc(x + 6, y + 9, 1.5, W4);
    p.poly([[hx - 2, hy + 8], [hx - 3, hy], [hx + 2, hy - 4], [hx + 8, hy - 2], [hx + 9, hy + 1], [hx + 4, hy + 1], [hx + 2, hy + 8]], B2); p.line(hx - 2, hy, hx + 3, hy - 3, B4); p.line(hx + 4, hy + 1, hx + 9, hy + 1, B1);
  },
};
/** Přes hlavu Vrány: (p, levý horní roh hlavy, póza, čas). */
export const OVER_VRANA = {
  udice(p, X, Y, q, t) { // šátek uvázaný dozadu, háček v uchu, na zádech vlasec
    p.poly([[X, Y + 4], [X, Y - 1], [X + 4, Y - 3], [X + 8, Y - 1], [X + 9, Y + 2]], P5); p.line(X, Y + 1, X + 8, Y, B5); const w = Math.sin(t * 5) * 1.6; p.limb(X, Y + 1, X - 7 - q.fly * .4, Y + 2 + w, 1.7, .8, P5); p.px(X + 2, Y + 6, W5); p.px(X + 2, Y + 7, W5); p.px(X + 1, Y + 8, W5);
  },
  lasicka(p, X, Y, q, t) { // kápě s ušima a škraboška přes oči
    p.poly([[X, Y + 7], [X - 1, Y + 1], [X + 1, Y - 5], [X + 3, Y - 2], [X + 6, Y - 5], [X + 8, Y], [X + 8, Y + 2], [X + 4, Y + 3], [X + 3, Y + 7]], W4); p.line(X, Y, X + 1, Y - 4, W5); p.rect(X + 3, Y + 3, 6, 2, P1); p.px(X + 6, Y + 3, B5); const w = Math.sin(t * 6) * 2; p.limb(X - 1, Y + 9, X - 9 - q.fly * .4, Y + 14 + w, 2.4, 1, W4); p.disc(X - 9 - q.fly * .4, Y + 14 + w, 1.6, B5);
  },
};
/** Přebarvení Vrániných cárů. */
export const DYE = { udice: new Map([[A1, V1], [P3, V2], [P4, V3]]), lasicka: new Map([[A1, W1], [P3, W2], [P4, W3]]) };
