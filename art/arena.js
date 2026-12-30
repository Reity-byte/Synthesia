// Kolbiště ve městě: kdo se jak kreslí, co létá a co z koho odpadne. Pravidla čitelnosti jsou stejná jako ve foes.js.
import { C } from './palette.js';
import { drawDora } from './arenadora.js';
import { drawCvik } from './arenacvik.js';
import { drawKotva } from './arenakotva.js';
import { drawOzvena } from './arenaozvena.js';
const { P1, V2, V4, V5, W2, W3, W4, W5, B1, B2, B4, B5, A1, A2, A3, A4, X1, X2 } = C, RAW = 3;

export const ARENA = { verej: drawDora, cvik: drawCvik, kotva: drawKotva, ozvena: drawOzvena };
/** Z čeho je čí zbroj: barvy kusů, které odletí. */
export const PLATES = { verej: [B1, B2, B4, W4], cvik: [W3, W4, W5, B5], kotva: [V2, V4, V5, W5], ozvena: [A1, A2, A4, B5] };

/** Co létá: [střed výš než spodek těla]. */
export const ARENA_BODIES = {
  ozSrp(easel, v, t) { // srp ze skla: tlustý uprostřed, ostrý na koncích
    const x = easel.wx(v.x), y = v.y - v.h / 2, f = v.facing;
    for (let j = -17; j <= 17; j++) { const k = 1 - (j / 17) ** 2, X = Math.round(k * 9), w = 1 + k * 5; for (let i = -1; i <= w + 1; i++) { const e = i < 0 || i > w; easel.put(x + f * (X - i), y + j, e ? P1 : i < 1.5 ? B5 : i < 3.4 ? A4 : A2, RAW); } }
    for (let i = 0; i < 5; i++) { const Y = y - 12 + i * 6, l = 7 + (i * 5 + t * 60) % 9; easel.seg(x - f * 4, Y, x - f * (4 + l), Y, i & 1 ? A3 : A4, RAW); }
  },
  ozStrep(easel, v, t) { // střep, který se v letu převrací a chytá světlo
    const x = easel.wx(v.x), y = v.y - v.h / 2, f = v.facing, w = 2 + Math.abs(Math.sin(t * 14)) * 3;
    for (let i = -8; i <= 9; i++) { const r = (i > 0 ? (9 - i) / 9 : (i + 8) / 8) * w; for (let j = -r - 1; j <= r + 1; j++) easel.put(x + f * i, y + j, Math.abs(j) > r ? P1 : j < -r * .2 ? B5 : A3, RAW); }
    easel.seg(x - f * 10, y, x - f * 24, y, A4, RAW);
  },
  odlesk(easel, v, t) { // hrdinovo vlastní kouzlo v zrcadle: zelené jádro, skleněný okraj
    const x = easel.wx(v.x), y = v.y - v.h / 2, f = v.facing; for (let i = 0; i < 18; i++) easel.put(x - f * i, y + Math.sin(i * .9 + t * 50) * Math.min(3, i * .4), i < 6 ? A4 : X1, RAW); easel.disc(x, y, 4, A4, RAW); easel.disc(x, y, 3, X2, RAW); easel.box(x - 1, y - 1, 2, 2, B5, RAW);
  },
};
