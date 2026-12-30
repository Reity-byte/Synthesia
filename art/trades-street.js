// Noční ulice pro sledování: domy ze stavebnice, tři sloupy s lampou a hromady sudů, za které se dá schovat.
import { C } from './palette.js';
import { Pix, rng } from './pix.js';
import { buildHouse, drawWindow, randomHouse } from './houses.js';
import { barrel, crate, stones } from './scenes/paint.js';
const { P1, P2, P3, P4, V1, V2, W2, W3, W4, W5, B1, B2, B3, F2, F3, F4 } = C, G = 224;
export const STREET = 1720, STOPS = [560, 960, 1340], HIDES = [150, 300, 432, 610, 770, 890, 1050, 1210, 1390, 1520];
const LAMPS = [500, 900, 1290];

export function buildNightStreet() {
  const back = new Pix(STREET, 271), front = new Pix(STREET, 271), r = rng(12);
  for (let x = -20, seed = 3; x < STREET; seed++) { const spec = { ...randomHouse(seed * 5 + 2), lean: 0 }, h = buildHouse(spec), y = G - h.h; h.pix.blit(back, x - 30, y); for (const w of h.windows) drawWindow(back, w.x + x - 30, w.y + y, { ...w, glass: undefined, lit: (seed + w.x) % 3 === 0 }); x += spec.bays * 40 + (seed % 3 === 0 ? 22 : 4); }
  stones(back, 0, STREET, G, 271, 77, [P2, P3, P4], .5); back.rect(0, G, STREET, 1, B1); back.rect(0, G + 1, STREET, 1, P1);
  for (const x of LAMPS) { back.rect(x - 2, G - 92, 5, 92, W2); back.rect(x - 2, G - 92, 1, 92, W4); back.rect(x - 5, G - 5, 11, 5, B1); back.line(x, G - 90, x + 18, G - 96, W3, 3); back.line(x + 18, G - 95, x + 18, G - 88, B1); back.poly([[x + 13, G - 88], [x + 24, G - 88], [x + 22, G - 74], [x + 15, G - 74]], F2); back.rect(x + 16, G - 85, 5, 9, F3); back.rect(x + 18, G - 83, 2, 5, F4); back.rect(x + 12, G - 90, 13, 2, P1); back.rect(x + 14, G - 74, 9, 2, P1); }
  // úkryty stojí v popředí, takže za nimi hrdina opravdu zmizí
  HIDES.forEach((x, i) => { const pile = new Pix(64, 60); if (i % 2) { crate(pile, 8, 32, 22); crate(pile, 30, 34, 20); crate(pile, 19, 13, 20); } else { barrel(pile, 6, 32); barrel(pile, 25, 32); barrel(pile, 15, 9); } pile.outline(P1); pile.blit(front, x - 30, G + 5 - 56); if (r() > .5) for (let k = 0; k < 9; k++) front.line(x + 18 + k, G + 1, x + 15 + k * 1.6, G - 6 - r() * 6, W5); });
  return { back, front, lamps: LAMPS.map(x => [x + 18, G - 80]) };
}
