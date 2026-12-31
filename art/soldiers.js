// Vojáci války o Pole beze jména. Tělo a pohyby půjčují Jíra, Vrána a Bořek, uniforma je jejich: modří nosí hrncovou helmu, šedí špičatou.
import { C } from './palette.js';
import { OVER_JIRA, OVER_VRANA } from './streetfoes.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, S2, S3 } = C;
/** [stín, látka, světlo, znak] */
export const SIDES = { modra: [A1, A2, A3, B5], seda: [P2, B1, B2, F()] };
function F() { return C.F2; }
const helmet = { modra(p, x, y) { p.poly([[x - 2, y + 2], [x - 2, y - 3], [x + 2, y - 6], [x + 7, y - 6], [x + 10, y - 2], [x + 10, y + 1]], B2); p.line(x - 1, y - 3, x + 3, y - 5, B4); p.rect(x - 4, y + 1, 17, 2, B1); p.line(x - 4, y + 1, x + 6, y + 1, B3); },
  seda(p, x, y) { p.poly([[x - 2, y + 2], [x, y - 4], [x + 3, y - 11], [x + 7, y - 4], [x + 10, y + 2]], P3); p.line(x, y - 3, x + 3, y - 10, B2); p.rect(x - 3, y + 1, 14, 2, P2); p.line(x + 8, y + 2, x + 8, y + 6, P2, 2); p.px(x + 3, y - 12, C.F2); } };
const coat = side => (p, sx, sy, x, y, hx, hy) => { // prošívaný kabát, bandalír přes prsa, znak, svinutá deka na zádech
  const [d, m, l, c] = SIDES[side];
  p.poly([[sx - 11, sy + 2], [sx - 6, sy - 1], [sx + 7, sy - 1], [sx + 11, sy + 3], [x + 11, y + 6], [x - 11, y + 7]], m); p.poly([[sx - 11, sy + 2], [sx - 6, sy], [x - 6, y + 6], [x - 11, y + 7]], l); p.line(sx + 9, sy + 3, x + 10, y + 5, d, 2);
  for (const o of [-5, 0, 5]) p.line(sx + o, sy + 2, x + o * 1.1, y + 5, d); p.line(sx - 8, sy + 1, x + 8, y, W4, 2); p.rect(x - 11, y + 1, 22, 2, W2); p.rect(x - 1, y + 1, 4, 2, W5);
  p.rect(Math.round(sx) + 3, Math.round(sy) + 4, 5, 5, d); if (side === 'modra') { p.rect(Math.round(sx) + 4, Math.round(sy) + 5, 3, 1, c); p.rect(Math.round(sx) + 4, Math.round(sy) + 7, 3, 1, c); } else { p.rect(Math.round(sx) + 5, Math.round(sy) + 4, 1, 4, c); p.px(sx + 4, sy + 7, c); p.px(sx + 6, sy + 7, c); }
  p.disc(sx - 9, sy + 1, 3.6, W3); p.disc(sx - 9, sy + 1, 1.6, W5); helmet[side](p, hx, hy);
};
Object.assign(OVER_JIRA, { zakopnik_m: coat('modra'), zakopnik_s: coat('seda'), siska: coat('modra'), mour: coat('seda') });
const hood = side => (p, X, Y, q, t) => { // zvěd: kápě v barvě strany, brýle na čele, dlouhý šál
  const [d, m, l, c] = SIDES[side], w = Math.sin(t * 5) * 1.6; p.poly([[X, Y + 8], [X - 2, Y + 2], [X - 1, Y - 2], [X + 4, Y - 4], [X + 9, Y], [X + 8, Y + 2], [X + 4, Y + 2], [X + 3, Y + 8]], m); p.line(X - 1, Y - 1, X + 4, Y - 3, l); p.rect(X + 2, Y, 7, 2, W2); p.px(X + 4, Y, B5); p.px(X + 7, Y, B5);
  p.limb(X, Y + 8, X - 9 - q.fly * .4, Y + 11 + w, 2.2, 1.1, c === B5 ? B4 : C.F2); p.line(X, Y + 9, X - 5, Y + 11 + w * .5, d);
};
Object.assign(OVER_VRANA, { zved_m: hood('modra'), zved_s: hood('seda') });
const RAGS = { m: new Map([[A1, A1], [P3, A1], [P4, A2]]), s: new Map([[A1, P2], [A2, B1], [P3, P2], [P4, B1]]) };
const KNIGHT = { m: new Map([[V3, A2], [V4, A3], [A2, B4], [A3, B5]]), s: new Map([[V3, P3], [V4, P4], [W4, B2], [A2, C.F1], [A3, C.F2]]) };
const dyed = (draw, map) => v => { const o = draw(v), b = o.buf.d; for (let i = 0; i < b.length; i++) { const c = map.get(b[i]); if (c !== undefined) b[i] = c; } return o; };
export const soldiers = (jira, vrana, rytir) => ({ zakopnik_m: jira, zakopnik_s: jira, siska: jira, mour: jira, zved_m: dyed(vrana, RAGS.m), zved_s: dyed(vrana, RAGS.s), prapor_m: dyed(rytir, KNIGHT.m), prapor_s: dyed(rytir, KNIGHT.s) });
