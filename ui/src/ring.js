// Tmavý kroužek na zápěstí = jeden návrat po smrti. crack 0 celý, 1 puklý a rozestouplý.
import { PAL, dither, hash } from './palette.js';
export function drawRing(ctx, cx, cy, r, crack = 0, { small = false, show = 1, heat = 0 } = {}) {
  const w = small ? 1.6 : r * .24, R = Math.ceil(r + 9), C = PAL.ring;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    // po prasknutí se půlky rozestoupí a poklesnou
    const seam = Math.sin(y * .9) * (small ? .3 : 1.6), side = x + y * .35 > seam ? 1 : -1, g = crack * (small ? 1.2 : 5), u = x - side * g, v = y - crack * (small ? 0 : side > 0 ? 3 : 1);
    if ((u + v * .35 > seam ? 1 : -1) !== side) continue;
    const d = Math.hypot(u * 1.12, v), px = cx + x | 0, py = cy + y | 0; if (!dither(px, py, show)) continue;
    const e = Math.abs(d - r + w / 2) - w / 2; if (e > 1.1) continue;
    const edge = Math.abs(u + v * .35 - seam) < (small ? 1 : 1 + heat * 2.4), lit = (-u - v * 1.4) / r + (hash(px >> 1, py) - .5) * .5;
    ctx.fillStyle = e > 0 ? (small ? PAL.ink : heat > .5 && hash(px, py) < heat * .3 ? PAL.magic[0] : PAL.ink) : edge && heat > .05 ? PAL.magic[heat > .35 ? 1 : 0] : crack >= 1 ? C[small ? 0 : lit > .6 ? 1 : 0] : small ? C[lit > .2 ? 3 : 2] : C[lit > 1.1 ? 3 : lit > .2 ? 2 : lit > -.8 ? 1 : 0];
    ctx.fillRect(px, py, 1, 1);
  }
}
