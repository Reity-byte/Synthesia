// Poprsí lidí z velkého města: kdo stojí u okna opisovny a kdo sedí naproti u karet. Jeden stavitel, podoba z popisu.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { ik } from './rig.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, A3, D1 } = C;

const COAT = [[V1, V2, V3], [P2, P3, P4], [W1, W2, W3], [P2, A1, A2], [P2, B1, B2], [V2, V3, V4], [W2, W3, W4]];
const HAIR = [[P1, P2, P3], [W1, W2, W3], [W2, W3, W4], [W3, W4, W5], [B1, B2, B3], [P2, S1, S2]], TONE = [[S1, S2, S3], [S2, S3, S4], [W1, W2, W3]];
export const bustOf = seed => { const r = rng(seed * 977 + 5); for (let i = 0; i < 6; i++) r(); const of = n => Math.floor(r() * n); return { coat: of(COAT.length), hair: of(HAIR.length), tone: of(5) % 3, cut: of(3), hat: of(6), beard: of(5), wide: of(7) - 2, long: of(6) - 1, nose: of(3), old: of(4) === 0 }; };
export const PLAYER_LOOKS = {
  trasak: { coat: 6, hair: 2, tone: 0, cut: 3, hat: 9, beard: 9, wide: -4, long: 5, nose: 2, old: false },
  kamila: { coat: 1, hair: 4, tone: 1, cut: 1, hat: 1, beard: 9, wide: 5, long: -2, nose: 0, old: true },
  palec: { coat: 3, hair: 3, tone: 1, cut: 0, hat: 3, beard: 0, wide: 0, long: 0, nose: 2, old: false },
  mlcoch: { coat: 4, hair: 0, tone: 0, cut: 0, hat: 4, beard: 2, wide: 1, long: 2, nose: 1, old: false },
};

const buf = new Pix(190, 170), X = 95, Y = 166;
/** v = { t, talk, blink, gaze: -1..1, gesto: ucho | pohled | prsty | null, glad: -1..1, hands } */
export function drawBust(look, v) {
  const p = buf, t = v.t ?? 0, breath = Math.sin(t * 1.5) > .2 ? 1 : 0, [c0, c1, c2] = COAT[look.coat], [h0, h1, h2] = HAIR[look.hair], [s0, s1, s2] = TONE[look.tone]; p.clear();
  const sy = 92 + breath, w = 34 + look.wide * 2, stare = v.gesto === 'pohled', hx = X + (stare ? 0 : Math.round((v.gaze ?? 0) * 3)), hy = 57 + breath + (stare ? 4 : 0) - look.long, hw = 15 + look.wide * .6, hh = 19 + look.long;
  // dlouhé vlasy visí za krkem
  if (look.cut === 1) p.poly([[hx - hw - 5, hy - 8], [hx + hw + 5, hy - 8], [hx + hw + 7, hy + hh + 12], [hx - hw - 7, hy + hh + 12]], h0);
  // ramena a kabát
  p.poly([[X - w - 5, Y], [X - w, sy + 14], [X - 18, sy - 2], [X + 18, sy - 2], [X + w, sy + 14], [X + w + 5, Y]], c1); p.poly([[X + 10, sy], [X + 18, sy - 2], [X + w, sy + 14], [X + w + 5, Y], [X + w - 10, Y], [X + w - 14, sy + 22]], c0); p.line(X - 18, sy - 1, X - w + 1, sy + 13, c2, 2);
  p.poly([[X - 10, sy - 5], [X + 10, sy - 5], [X, sy + 34]], look.coat % 2 ? B3 : W4); p.line(X - 11, sy - 5, X, sy + 34, c2, 2); p.line(X + 11, sy - 5, X, sy + 34, c0, 2); for (let y = sy + 42; y < Y; y += 13) { p.disc(X, y, 2, c0); p.px(X - 1, y - 1, c2); }
  p.limb(X, sy - 4, hx, hy + hh, 8, 7, s0);
  // hlava, uši
  for (const s of [-1, 1]) { p.disc(hx + s * (hw + 1), hy + 3, 4, s < 0 ? s2 : s0); p.disc(hx + s * (hw + 1), hy + 3, 1.8, s0); }
  const skull = [[hx - hw, hy - 9], [hx - hw + 5, hy - 19], [hx + hw - 5, hy - 19], [hx + hw, hy - 9], [hx + hw - 1, hy + 7], [hx + hw * .5, hy + hh], [hx - hw * .5, hy + hh], [hx - hw + 1, hy + 7]]; p.poly(skull, s1);
  p.poly([[hx + hw - 5, hy - 12], [hx + hw, hy - 9], [hx + hw - 1, hy + 7], [hx + hw * .5, hy + hh], [hx + 1, hy + hh], [hx + hw - 7, hy + 7]], s0); p.line(hx - hw + 2, hy - 7, hx - hw + 3, hy + 5, s2, 2); p.line(hx - 6, hy - 14, hx + 2, hy - 14, s2);
  if (look.old) for (const s of [-1, 1]) { p.line(hx + s * 5, hy + 9, hx + s * 9, hy + 13, s0); p.line(hx + s * 10, hy + 1, hx + s * 12, hy + 3, s0); }
  // oči, obočí, nos, pusa
  const g = Math.round(stare ? 0 : (v.gaze ?? 0) * 2), wide = stare ? 1 : 0;
  for (const s of [-1, 1]) { const ex = hx + s * 7; if (v.blink && !stare) p.rect(ex - 3, hy + 1, 6, 1, P1); else { p.rect(ex - 3, hy - 1 - wide, 6, 4 + wide, B5); p.rect(ex - 1 + g, hy - wide, 3, 3 + wide, P1); p.px(ex + g, hy - wide, B5); p.line(ex - 3, hy - 2 - wide, ex + 2, hy - 2 - wide, s0); }
    const lift = (v.glad ?? 0) > 0 ? -1 : 0, frown = (v.glad ?? 0) < 0 || stare ? 2 : 0; p.line(ex - 4, hy - 5 + lift + (s > 0 ? frown : 0), ex + 4, hy - 5 + lift + (s < 0 ? frown : 0), h0, 2); }
  const nl = 6 + look.nose * 2; p.poly([[hx - 1, hy], [hx + 2, hy], [hx + 4 + look.nose, hy + nl], [hx - 2, hy + nl + 1]], s0); p.px(hx, hy + nl - 1, s2); p.px(hx, hy + nl - 2, s2);
  const my = hy + hh - 5, open = v.talk && Math.sin(t * 16) > 0;
  if (look.beard < 3) { const b = look.beard; p.poly([[hx - hw + 1, hy + 6], [hx - 6, my - 3], [hx + 6, my - 3], [hx + hw - 1, hy + 6], [hx + hw * .6, hy + hh + 5 + b * 5], [hx, hy + hh + 9 + b * 6], [hx - hw * .6, hy + hh + 5 + b * 5]], h1); for (let i = -2; i < 3; i++) p.line(hx + i * 4, my + 5, hx + i * 3, hy + hh + 5 + b * 4, i % 2 ? h2 : h0); }
  p.rect(hx - 4, my, 9, open ? 4 : 1, P1); if (!open && (v.glad ?? 0) > 0) { p.px(hx - 5, my - 1, P1); p.px(hx + 5, my - 1, P1); } if (!open && (v.glad ?? 0) < 0) { p.px(hx - 5, my + 1, P1); p.px(hx + 5, my + 1, P1); }
  // účes a pokrývka
  if (look.cut !== 3) { p.poly([[hx - hw - 2, hy + 1], [hx - hw - 2, hy - 13], [hx - 8, hy - 24], [hx + 8, hy - 24], [hx + hw + 2, hy - 13], [hx + hw + 2, hy + 1], [hx + hw - 2, hy - 9], [hx + 4, hy - 13 - look.cut], [hx - hw + 2, hy - 8]], h1); for (let i = -2; i < 3; i++) p.line(hx + i * 5, hy - 22, hx + i * 6.4, hy - 13, i % 2 ? h0 : h2); }
  else for (const [i, l] of [[-12, 2], [-5, 5], [3, 3], [10, 4]]) p.limb(hx + i, hy - 16, hx + i * 1.3 + 2, hy - 18 - l, 2.4, .7, h1);
  if (look.hat === 1) { p.poly([[hx - hw - 5, hy + 8], [hx - hw - 4, hy - 13], [hx - 7, hy - 26], [hx + 8, hy - 26], [hx + hw + 4, hy - 13], [hx + hw + 5, hy + 8], [hx + hw, hy - 8], [hx, hy - 15], [hx - hw, hy - 8]], c2); p.line(hx - hw - 3, hy - 9, hx - 5, hy - 24, B3); p.disc(hx, hy + hh + 6, 4, c2); p.poly([[hx - 2, hy + hh + 7], [hx - 11, hy + hh + 19], [hx - 5, hy + hh + 20]], c2); }
  if (look.hat === 2) { p.poly([[hx - hw - 13, hy - 10], [hx + hw + 13, hy - 12], [hx + hw + 9, hy - 8], [hx - hw - 10, hy - 6]], W4); p.poly([[hx - hw + 2, hy - 11], [hx - 10, hy - 28], [hx + 10, hy - 28], [hx + hw - 2, hy - 12]], W4); for (let i = -3; i < 4; i++) p.line(hx + i * 3, hy - 27, hx + i * 4.4, hy - 13, i % 2 ? W3 : W5); p.line(hx - hw + 1, hy - 13, hx + hw - 1, hy - 14, c0, 3); }
  if (look.hat === 3) { p.poly([[hx - hw - 3, hy - 9], [hx - hw + 1, hy - 21], [hx + 2, hy - 28], [hx + hw + 5, hy - 19], [hx + hw + 3, hy - 9]], c1); p.line(hx - hw - 3, hy - 9, hx + hw + 3, hy - 9, c0, 3); p.line(hx - hw + 3, hy - 20, hx + 2, hy - 26, c2, 2); }
  if (look.hat === 4) { p.poly([[hx - hw - 7, hy + 10], [hx - hw - 6, hy - 14], [hx - 4, hy - 31], [hx + 6, hy - 30], [hx + hw + 7, hy - 13], [hx + hw + 7, hy + 10], [hx + hw + 1, hy + 9], [hx + hw, hy - 9], [hx, hy - 17], [hx - hw, hy - 9], [hx - hw - 1, hy + 9]], c0); p.line(hx - hw - 5, hy - 13, hx - 4, hy - 29, c2, 2); }
  // ruce: gesto je jediné, podle čeho se dá číst
  const arm = (hand, s, tap = 0) => { const a = [X + s * (w - 6), sy + 20], k = ik(...a, ...hand, 36, 36, s); p.limb(...a, ...k, 9, 8, s < 0 ? c1 : c0); p.limb(...k, ...hand, 8, 5, s < 0 ? c1 : c0); p.line(k[0] - 3, k[1] - 5, hand[0] - 2, hand[1] - 5, s < 0 ? c2 : c1, 2); p.disc(...hand, 5, s1); for (let i = 0; i < 4; i++) { const up = tap && Math.floor(t * 9) % 4 === i ? -4 : 0; p.limb(hand[0] - 4 + i * 3, hand[1] + 1, hand[0] - 5 + i * 3.4, hand[1] + 7 + up, 1.7, 1.4, i % 2 ? s1 : s2); } };
  if (v.hands !== false) { arm([X - 30, Y - 12], -1); if (v.gesto === 'ucho') { const e = [hx + hw + 5, hy + 7 + Math.round(Math.sin(t * 6))], a = [X + w - 6, sy + 20], k = ik(...a, ...e, 38, 38, -1); p.limb(...a, ...k, 9, 8, c0); p.limb(...k, ...e, 8, 5, c1); p.disc(...e, 4.6, s1); for (const i of [-2, 1]) p.limb(e[0], e[1] + i, e[0] - 6, e[1] + i - 3, 1.7, 1.4, s2); } else arm([X + 30, Y - 12], 1, v.gesto === 'prsty' ? 1 : 0); }
  p.outline(P1); return { buf: p, ox: X, oy: Y };
}
