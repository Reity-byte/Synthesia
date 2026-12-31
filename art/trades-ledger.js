// Účetní kniha na stole u Vah: rozevřené listy, počítadlo a svíčka.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
const { P1, P2, P3, V1, V2, W1, W2, W3, W4, W5, B2, B3, B4, B5, F2, F3, F4 } = C;
/** Kde na listech začíná a končí písmo a po kolika bodech jdou řádky. */
export const PAGE = { left: [66, 222], right: [258, 414], top: 84, step: 15 };
const RODS = [[384, 22], [384, 33], [384, 44]];

export function buildLedger() {
  const p = new Pix(481, 271), r = rng(29);
  for (let y = 0; y < 271; y++) for (let x = 0; x < 481; x++) p.px(x, y, y % 45 === 0 ? P1 : Math.sin(x * .03 + Math.sin(y * .4) * 2 + (y / 45 | 0) * 5) > .93 ? W1 : W2);
  // desky a oblouk listů: hřbet je níž, okraje se zvedají
  const bend = x => Math.round(6 - Math.sin(Math.min(1, Math.abs(x - 240) / 192) * Math.PI * .62) * 6);
  for (let x = 40; x < 441; x++) p.rect(x, 52 + bend(x), 1, 188, x < 43 || x > 437 ? V1 : V2);
  for (let k = 3; k >= 0; k--) for (let x = 48 - k; x < 433 + k; x++) { const e = 54 + bend(x); p.rect(x, e, 1, 180 + k, k ? (k & 1 ? B2 : B3) : B4); }
  for (let x = 48; x < 433; x++) { const d = Math.abs(x - 240), e = 54 + bend(x); if (d < 9) p.rect(x, e, 1, 180, d < 2 ? P3 : d < 5 ? B2 : B3); else if (d > 180) p.rect(x, e, 1, 180, B5); p.px(x, e, B5); }
  for (let i = 0; i < 90; i++) p.px(52 + r() * 376, 66 + r() * 164, B3);
  for (const [a, b] of [PAGE.left, PAGE.right]) p.line(a, PAGE.top - 7, b, PAGE.top - 7, B2);
  // počítadlo nahoře vpravo, brk a svíčka
  p.rect(376, 12, 92, 42, W3); p.rect(376, 12, 92, 2, W5); p.rect(380, 16, 84, 34, P2); for (const [x, y] of RODS) p.line(x - 3, y, 462, y, B2);
  p.line(20, 226, 34, 92, B4, 3); p.line(21, 228, 35, 90, B2); p.poly([[17, 236], [22, 224], [24, 226]], P1);
  p.rect(18, 24, 12, 26, B4); p.rect(18, 24, 4, 26, B5); p.rect(12, 48, 24, 5, F2); p.rect(12, 48, 24, 1, F4);
  return p;
}
/** Kuličky ukazují, co je v truhlici: jednotky, desítky, stovky. Zbytek čeká vpravo. */
export function drawBeads(easel, n) { RODS.forEach(([x, y], i) => { const on = Math.min(9, Math.floor(n / 10 ** i) % 10); for (let k = 0; k < 9; k++) easel.disc(x + k * 6 + (k < on ? 0 : 22), y, 2, k < on ? F3 : B3, 1); }); }
export function drawFlame(easel, t) { const s = Math.sin(t * 9) * .8; for (let j = 0; j < 9; j++) { const w = Math.round((j < 3 ? j + 1 : 9 - j) * .5); easel.box(24 - w + Math.round(s * j / 9), 22 - j, w * 2 + 1, 1, j < 5 ? F4 : F3, 1); } }
