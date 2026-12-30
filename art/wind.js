// Jeden vítr pro celý svět: prapory, kouř, plameny, prádlo, prach i pláště se řídí stejnou hodnotou.
// Vrací zhruba -0.3 až 1. Kladná fouká doprava, poryvy běží světem zleva doprava.
export function windAt(t, x = 0) {
  const p = t - x / 260;                                              // poryv dorazí doprava později
  const gust = Math.max(0, Math.sin(p * .41) + Math.sin(p * .173 + 1.3) * .6 - .55) / 1.05;
  return .16 + Math.sin(p * .9) * .1 + Math.sin(p * 2.3 + 1) * .06 + gust * gust * .75;
}
