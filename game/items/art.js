// Kresba předmětů: kus rozložený na ponku, ikony surovin 16x16 a malé ikony hotových kusů. Jen barvy palety.
import { C } from '../../art/palette.js';
import { Pix, rng } from '../../art/pix.js';
import { MATERIALS, shapeKey } from './bag.js';

const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, A4, D1, D2, X1, X2 } = C;
/** Čtyři tóny suroviny: tma, stín, plocha, světlo. */
export const TONE = {
  ruda_med: [S1, S2, W4, S4], ruda_zelezo: [P2, B1, B2, B3], ruda_stribro: [B1, B2, B4, B5], ruda_modra: [P3, A1, A2, A4], ruda_nocni: [P1, P2, P3, P5], ruda_hvezdna: [W3, W4, F4, B5], kost_zeber: [B1, B3, B4, D2],
  ruda_cin: [P3, B2, B3, B4], ruda_sirna: [W3, W5, F4, B5], ruda_ledova: [A2, A3, A4, B5], ruda_solna: [B2, D2, B4, B5], ruda_magnet: [P1, P3, B1, B3], ruda_rtutova: [P4, B2, B4, B5], ruda_blesk: [P3, A1, A3, F4], ruda_krevel: [P2, F1, S2, S3], ruda_manova: [A1, V4, A3, A4], ruda_opal: [P5, D2, A4, B5], ruda_sopecna: [P1, W1, F2, F4], ruda_mesicni: [P2, P4, A3, B5], ruda_draci: [W1, F1, F3, F4], ruda_srdce: [S1, D1, S4, B5], ruda_olovo: [P2, P4, B2, B3], ruda_mechova: [V1, V2, V4, V5], ruda_slunecni: [W4, F3, F4, B5],
  rubin: [S1, F1, F2, S3], safir: [P3, A1, A2, A4], smaragd: [V1, V2, V4, V6], topaz: [W3, W5, F4, B5], ametyst: [P3, P5, D1, D2],
  drevo_borovice: [W3, W5, S4, D2], drevo_javor: [S1, S2, S3, S4], drevo_zeleznik: [P1, P3, B1, B3],
  drevo_briza: [B1, B3, B4, B5], drevo_jasan: [W2, W3, W4, W5], drevo_dub: [W1, W2, W3, W4], drevo_tis: [P2, S1, S2, W4], paroh: [W3, B2, B3, B4], paroh_bily: [B2, B4, B5, A4],
  kuze_zajic: [B1, B2, B3, B4], kuze_srnec: [W2, W3, W4, W5], kuze_kanec: [P2, W1, W2, W3], kozesina_vlci: [P2, B1, B2, B3], latka_platno: [B2, B3, B4, B5], latka_goblini: [V1, V2, V3, V5], latka_modra: [P2, A1, A2, A3], latka_hedvabi: [W4, W5, F4, B5],
  peri: [B1, B3, B4, B5], kel: [W4, B3, B4, B5], zub_goblini: [V3, W5, B4, B5], jantar: [W3, W4, F3, F4], krystal_many: [V3, X1, X2, B5], strep_proklety: [P1, P3, P4, D1], zvonek_svaty: [W4, F3, F4, B5], oko_draci: [F1, F2, F3, B5],
  slit_ocel: [P3, B1, B2, A4], slit_zvon: [W2, W4, W5, F4], slit_damasek: [P3, B1, B3, A4], slit_svecene: [B2, B4, B5, F4], slit_ruzove: [P5, D1, D2, B5], slit_krvava: [P1, S1, P5, D1],
  drevo_ohorele: [P1, P2, B1, B2], drevo_eben: [P1, P2, P3, P5], kuze_jester: [V1, V2, V3, V4], kuze_rejnok: [P3, B1, B2, B5], latka_smutek: [P1, P2, P3, P4], latka_samet: [P2, P4, P5, D1], latka_zlatohlav: [W3, W5, F3, F4],
  kolecko: [W2, W4, W5, F4], perla: [B2, B3, B4, B5], slza_pece: [F1, F2, F3, B5], mince_mrtveho: [P2, B1, B2, B3], pecet: [P3, S1, S2, S3],
  maso: [P3, S1, S2, S4],
};

// ---- velký kus, plátno 360 x 116. Osa běží vodorovně, rukojeť vlevo, hrot vpravo.
export const BW = 360, BH = 116; const Y = 56;
const taper = (p, x0, x1, half, [d, s, m, l], { curve = 0, tip = 30, single = false, fuller = false } = {}) => {
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / (x1 - x0), left = x1 - x, w = half * Math.min(1, single ? (left / tip) ** .6 : left / tip) * (1 - u * .12), c = Y - curve * u * u, up = single ? w * .55 + Math.min(0, left / tip - 1) * half * .5 : w, dn = single ? w : w;
    for (let y = -up; y <= dn; y++) { const k = y / (half + .01), edge = y > dn - 1.6; p.px(x, c + y, single ? edge ? l : k > .18 + Math.sin(x * .19) * .13 ? m : k < -.35 ? d : s : y < -up + 1.2 ? l : k < 0 ? m : edge ? d : s); }
    if (fuller && u > .02 && u < .72) { p.px(x, c, d); p.px(x, c + 1, s); p.px(x, c - 1, d); p.px(x, c - 2, l); }
    if (!single && !fuller && left > tip * .4) p.px(x, c, l);
  }
};
/** Rukojeť i omotávka jdou po stejné křivce, takže kůže nikde nepřečnívá ani neodstává. h = půl tloušťky, belly = o kolik je uprostřed plnější. */
const grip = (x0, x1, h, belly = 0) => { const g = x => h + belly * Math.sin(Math.max(0, Math.min(1, (x - x0) / (x1 - x0))) * Math.PI); return Object.assign(g, { x0, x1 }); };
const GRIPS = { mec: grip(34, 87, 5, 1.4), katana: grip(18, 95, 6, .6), obourucak: grip(24, 105, 6, 1.2), dyky: grip(96, 142, 5, 1), kopi: grip(6, 250, 4), sekera: grip(18, 326, 5), kladivo: grip(22, 324, 6), kosa: grip(10, 306, 5) };
const bar = (p, x0, x1, g, [d, s, m, l]) => { for (let x = x0; x <= x1; x++) { const half = Math.round(g(x)); for (let y = -half; y <= half; y++) { const vein = (y === 1 || y === -half + 3) && Math.sin(x * .11 + y * 2) + Math.sin(x * .037 + y) > .5; p.px(x, Y + y, y < -half + 1 ? l : y > half - 2 ? d : vein ? s : y > half * .3 ? s : m); } } };
/** Omotávka: celý počet závitů mezi dvěma převázanými konci, o bod širší než dřevo pod ní. wind 0..1 = kolik je už namotáno. */
const wrap = (p, x0, x1, g, [d, s, m, l], { cross = false, wind = 1 } = {}) => {
  const span = x1 - x0 - 4, turn = cross ? 10 : span / Math.max(2, Math.round(span / 8)), end = x0 + (x1 - x0) * wind;
  for (let x = x0; x <= end; x++) {
    const tie = x < x0 + 3 || x > x1 - 3, half = Math.round(g(x)) + 1, u = x - x0 - 2;
    for (let y = -half; y <= half; y++) {
      if (tie) { p.px(x, Y + y, x === x0 + 1 || x === x1 - 1 ? y < 0 ? l : m : d); continue; }
      const k = cross ? Math.min(((u + y) % turn + turn) % turn, ((u - y) % turn + turn) % turn) : ((u + y * .55) % turn + turn) % turn, seam = k < 1.1;
      if (seam && Math.abs(y) === half) continue;                                      // závity jsou na okraji oblé
      p.px(x, Y + y, seam ? d : y < -half + 2 ? l : y > half - 2 ? d : y > half * .35 || k > turn - (cross ? 0 : 2) ? s : m);
    }
  }
  if (wind > 0 && wind < 1) for (let i = 0; i < 26; i++) for (let w = 0; w < 4; w++) p.px(end + i * .5 + w * .7, Y + g(end) + i + Math.sin(i * .3) * 1.5, w === 0 ? l : w === 3 ? d : m);   // volný konec řemene
};
const knob = (p, x, r, [d, s, m, l]) => { p.disc(x, Y, r, d); p.disc(x - .5, Y - .5, r - 1.3, s); p.disc(x - 1, Y - 1.5, r - 3, m); p.rect(x - r * .5, Y - r * .55, 2, 2, l); };
const block = (p, pts, [d, s, m, l]) => { p.poly(pts, m); const ys = pts.map(q => q[1]), top = Math.min(...ys), bot = Math.max(...ys); for (let y = top | 0; y <= bot; y++) for (let x = 0; x < BW; x++) if (p.get(x, y) === m) { if (!p.get(x, y - 1)) { p.px(x, y, l); p.px(x, y + 1, l); } else if (!p.get(x, y + 1) || !p.get(x, y + 2)) p.px(x, y, d); else if (y > (top + bot) / 2 + 2) p.px(x, y, s); } };
const ribbon = (p, x, y, [d, s, m, l], t, len = 58) => { for (let i = 0; i < len; i++) { const X = x - i * .62, o = y + i * .62 + Math.sin(i * .16 - t * 2.2) * (i * .08), w = i > len - 7 ? (i % 4) + 1 : 5; for (let j = 0; j < w; j++) p.px(X, o + j, j === 0 ? l : Math.sin(i * .16 - t * 2.2) > .3 ? s : j > 3 ? d : m); } };
/** Ozdoba na šňůrce: samotná surovina, jen větší. */
const trinket = (p, id, x, y, t, len = 13) => { const sway = Math.sin(t * 1.6) * 2.5, X = x + sway; p.line(x, y, X, y + len, W5); p.line(x + 1, y, X + 1, y + len, W3); const icon = materialPix(id), at = { x: Math.round(X - 8), y: Math.round(y + len - 2) }; icon.blit(p, at.x, at.y); };

/** Na helmě nic nevisí: ozdoba sedí v kovové obrubě na čele, nad průzory. */
const crest = (p, id, x, y, plat) => { const c = TONE[plat] ?? TONE.ruda_zelezo; p.disc(x, y, 11, P1); p.disc(x, y, 10, c[1]); p.disc(x - .5, y - .5, 9, c[3]); p.disc(x, y, 8, c[0]); materialPix(id).blit(p, x - 9, y - 9); };

const blade = { mec: [98, 330, 11], obourucak: [112, 346, 16], katana: [96, 336, 8] };
/** Díly podle typu: co se nakreslí a kde má díl popisek [x, y] a jak se při rozložení odsune. */
const SHAPES = {
  mec: { cepel: (p, c) => { taper(p, 98, 330, 11, c, { tip: 38, fuller: true }); block(p, [[86, Y - 24], [92, Y - 27], [99, Y - 22], [97, Y], [99, Y + 22], [92, Y + 27], [86, Y + 24], [88, Y]], c); knob(p, 26, 9, c); }, rukojet: (p, c) => bar(p, 34, 87, GRIPS.mec, c), omotka: (p, c, o) => wrap(p, 37, 84, GRIPS.mec, c, o), hang: [26, Y + 8], tie: [84, Y + 6] },
  katana: { cepel: (p, c) => { taper(p, 104, 338, 9, c, { curve: 17, tip: 26, single: true }); block(p, [[96, Y - 15], [103, Y - 15], [105, Y], [103, Y + 15], [96, Y + 15], [94, Y]], c); }, rukojet: (p, c) => { bar(p, 18, 95, GRIPS.katana, c); p.rect(15, Y - 6, 5, 13, c[1]); p.rect(16, Y - 5, 2, 5, c[2]); }, omotka: (p, c, o) => wrap(p, 21, 92, GRIPS.katana, c, { ...o, cross: true }), hang: [20, Y + 6], tie: [92, Y + 8] },
  obourucak: { cepel: (p, c) => { taper(p, 116, 350, 17, c, { tip: 46, fuller: true }); block(p, [[104, Y - 34], [112, Y - 36], [118, Y - 26], [115, Y], [118, Y + 26], [112, Y + 36], [104, Y + 34], [107, Y]], c); p.poly([[118, Y - 17], [134, Y - 27], [138, Y - 16]], c[2]); p.poly([[118, Y + 17], [134, Y + 27], [138, Y + 16]], c[1]); knob(p, 14, 11, c); }, rukojet: (p, c) => bar(p, 24, 105, GRIPS.obourucak, c), omotka: (p, c, o) => wrap(p, 28, 101, GRIPS.obourucak, c, o), hang: [14, Y + 10], tie: [102, Y + 8] },
  dyky: { cepel: (p, c) => pair(p, q => { taper(q, 150, 262, 8, c, { tip: 44 }); block(q, [[142, Y - 13], [148, Y - 13], [151, Y], [148, Y + 13], [142, Y + 13]], c); }), rukojet: (p, c) => pair(p, q => { bar(q, 96, 142, GRIPS.dyky, c); q.disc(95, Y, 7, c[1]); q.disc(94, Y - 1, 4, c[3]); }), omotka: (p, c, o) => pair(p, q => wrap(q, 104, 139, GRIPS.dyky, c, o)), hang: [254, Y + 28], tie: [86, Y - 18] },
  kopi: { cepel: (p, c) => { const [d, s, m, l] = c; for (let x = 262; x <= 346; x++) { const u = (x - 262) / 84, w = u < .3 ? 5 + u * 32 : (1 - u) * 20.7; for (let y = -w; y <= w; y++) p.px(x, Y + y, Math.abs(y) < 1 ? l : y < -w + 1.5 ? l : y < 0 ? m : y > w - 1.5 ? d : s); } bar(p, 244, 264, () => 6, c); }, rukojet: (p, c) => bar(p, 6, 250, GRIPS.kopi, c), omotka: (p, c, o) => wrap(p, 104, 168, GRIPS.kopi, c, o), hang: [238, Y + 4], tie: [234, Y + 4] },
  sekera: { cepel: (p, c) => { block(p, [[272, Y + 8], [275, Y - 10], [264, Y - 24], [246, Y - 36], [252, Y - 45], [290, Y - 50], [328, Y - 45], [334, Y - 36], [314, Y - 24], [305, Y - 10], [308, Y + 8], [298, Y + 24], [290, Y + 30], [282, Y + 24]], c); for (let x = 248; x <= 332; x++) { const y = Y - 50 + ((x - 290) / 42) ** 2 * 7; p.rect(x, y, 1, 4, c[3]); p.px(x, y + 6, c[0]); } p.rect(276, Y - 8, 28, 1, c[0]); p.rect(276, Y + 7, 28, 1, c[0]); }, rukojet: (p, c) => { bar(p, 18, 326, GRIPS.sekera, c); p.disc(18, Y, 8, c[1]); p.disc(17, Y - 1, 5, c[2]); }, omotka: (p, c, o) => wrap(p, 27, 98, GRIPS.sekera, c, o), hang: [18, Y + 6], tie: [262, Y + 5] },
  kladivo: { cepel: (p, c) => { block(p, [[232, Y - 34], [240, Y - 40], [304, Y - 40], [312, Y - 34], [312, Y + 26], [304, Y + 32], [240, Y + 32], [232, Y + 26]], c); for (const x of [244, 298]) { p.rect(x, Y - 38, 2, 68, c[0]); p.rect(x + 2, Y - 38, 1, 68, c[3]); } for (const [a, b] of [[256, -26], [288, -26], [256, 18], [288, 18]]) { p.disc(a, Y + b, 3, c[0]); p.px(a - 1, Y + b - 1, c[3]); } }, rukojet: (p, c) => { bar(p, 22, 232, GRIPS.kladivo, c); bar(p, 313, 324, GRIPS.kladivo, c); }, omotka: (p, c, o) => wrap(p, 27, 98, GRIPS.kladivo, c, o), hang: [28, Y + 6], tie: [224, Y + 6] },
  zbroj: { plat: (p, c) => { block(p, [[136, 18], [152, 12], [164, 22], [180, 26], [196, 22], [208, 12], [224, 18], [230, 50], [220, 84], [204, 98], [156, 98], [140, 84], [130, 50]], c); for (const s of [-1, 1]) { block(p, [[180 + s * 48, 14], [180 + s * 62, 14], [180 + s * 82, 28], [180 + s * 84, 46], [180 + s * 58, 40]], c); p.line(180 + s * 60, 28, 180 + s * 80, 36, c[0]); } p.rect(179, 28, 1, 68, c[0]); p.rect(180, 28, 1, 68, c[3]); for (const y of [66, 80]) for (let x = 138; x < 222; x++) p.px(x, y + Math.abs(x - 180) * -.12, c[0]); }, podsivka: (p, c) => { block(p, [[142, 8], [160, 4], [170, 16], [190, 16], [200, 4], [218, 8], [226, 40], [216, 104], [144, 104], [134, 40]], c); for (let x = 146; x < 216; x += 7) p.line(x, 98, x + 1, 103, c[0]); }, hang: [209, 90], len: 5, spread: { ozdoba: [-62, 0] }, tie: [216, 20] },
  helma: { plat: (p, c) => { for (let y = 18; y < 88; y++) { const w = y < 54 ? Math.sqrt(1 - ((54 - y) / 37) ** 2) * 40 : 40 - (y - 54) * .16; for (let x = -w; x <= w; x++) p.px(180 + x, y, x < -w + 2 ? c[0] : x < -w * .3 ? c[2] : x < w * .1 ? c[3] : x > w - 5 ? c[0] : x > w * .5 ? c[1] : c[2]); } p.rect(150, 52, 60, 7, P1); p.rect(176, 52, 9, 36, c[1]); p.rect(178, 50, 3, 38, c[3]); for (const s of [-1, 1]) p.poly([[180 + s * 5, 62], [180 + s * 22, 62], [180 + s * 14, 88], [180 + s * 5, 88]], P1); for (let x = 142; x <= 218; x += 9) { p.disc(x, 47, 1.6, c[0]); p.px(x - 1, 46, c[3]); } }, podsivka: (p, c) => { block(p, [[142, 78], [218, 78], [228, 96], [220, 108], [140, 108], [132, 96]], c); for (let x = 140; x < 222; x += 8) p.line(x, 100, x + 1, 106, c[0]); }, crest: [180, 35], spread: { ozdoba: [30, 0] }, tie: [180, 18] },
};
SHAPES.kosa = { cepel: (p, c) => { reaper(p, c); block(p, [[298, Y - 12], [326, Y - 12], [329, Y], [325, Y + 13], [298, Y + 12]], c); for (const x of [305, 318]) { p.disc(x, Y, 2.6, c[0]); p.px(x - 1, Y - 1, c[3]); } }, rukojet: (p, c) => { bar(p, 10, 306, GRIPS.kosa, c); p.disc(10, Y, 7, c[1]); p.disc(9, Y - 1, 4, c[2]); p.poly([[142, Y - 4], [150, Y - 4], [146, Y - 24], [138, Y - 24]], c[2]); p.rect(136, Y - 27, 12, 5, c[1]); p.rect(136, Y - 27, 12, 1, c[3]); }, omotka: (p, c, o) => wrap(p, 44, 118, GRIPS.kosa, c, o), hang: [12, Y + 6], tie: [290, Y - 6] };
/** Ostří kosy: z objímky dolů a obloukem zpátky; brousí se vnitřní hrana. */
function reaper(p, [d, s, m, l]) { for (let x = 172; x <= 326; x++) { const u = (326 - x) / 154, y = Y + 4 + 49 * u ** .62, h = 19 * Math.min(1, (1 - u) / .75) ** .7 * (1 - Math.max(0, .06 - u) * 6); for (let j = 0; j < h; j++) p.px(x, y - 2 + j * (1 - u * .25), j < 2.4 ? l : j < h * .4 ? m : j > h - 2 ? d : s); if (h > 9) p.px(x, y + h * .52, d); } }
/** Zvlněná čepel: jeden sloupec za druhým, okraje běží proti sobě o půl vlny. */
const flame = (p, x0, x1, half, [d, s, m, l]) => { for (let x = x0; x <= x1; x++) { const u = (x - x0) / (x1 - x0), w = half * Math.min(1, (1 - u) / .13), c = Y + Math.sin(u * 30) * 3.6 * (1 - u * .3) * Math.min(1, u * 8); for (let y = -w; y <= w; y++) p.px(x, c + y, y < -w + 1.3 ? l : y > w - 1.4 ? d : Math.abs(y) < 1 && u < .84 ? d : y < 0 ? m : s); } };
const reshaped = (typ, more) => ({ ...SHAPES[typ], ...more });
Object.assign(SHAPES, {
  mec_plamenec: reshaped('mec', { cepel: (p, c) => { flame(p, 98, 330, 9.5, c); block(p, [[84, Y - 20], [90, Y - 28], [99, Y - 18], [97, Y], [99, Y + 18], [90, Y + 28], [84, Y + 20], [88, Y]], c); for (const s of [-1, 1]) p.disc(90, Y + s * 26, 4, c[2]); knob(p, 26, 9, c); } }),
  katana_zubata: reshaped('katana', { cepel: (p, c) => { for (let x = 128; x < 300; x += 14) { const u = (x - 104) / 234, y = Y - 17 * u * u - 5; p.poly([[x, y], [x + 11, y - 1], [x + 9, y - 10]], c[1]); p.line(x + 1, y - 1, x + 9, y - 9, c[2]); } SHAPES.katana.cepel(p, c); } }),
  obourucak_popravci: reshaped('obourucak', { cepel: (p, c) => { const [d, s, m, l] = c; for (let x = 116; x <= 340; x++) for (let y = -19; y <= 19; y++) { if (Math.hypot(x - 322, y + 8) < 3.6 || Math.hypot(x - 322, y - 8) < 3.6 || Math.hypot(x - 312, y) < 3.6) continue; const edge = Math.abs(y) > 16.5 || x > 337; p.px(x, Y + y, edge ? y < 0 ? l : d : Math.abs(y) < 4 && x < 262 ? y < -2 ? d : y > 2 ? l : s : y < 0 ? m : s); } block(p, [[104, Y - 26], [114, Y - 26], [116, Y], [114, Y + 26], [104, Y + 26], [106, Y]], c); knob(p, 14, 11, c); } }),
  dyky_srpove: reshaped('dyky', { cepel: (p, c) => pair(p, q => { taper(q, 150, 252, 9, c, { tip: 60, curve: -22, single: true }); block(q, [[142, Y - 13], [148, Y - 13], [151, Y], [148, Y + 13], [142, Y + 13]], c); }) }),
  kopi_trojzubec: reshaped('kopi', { cepel: (p, c) => { const [d, s, m, l] = c; bar(p, 244, 280, () => 6, c); p.poly([[272, Y - 30], [282, Y - 30], [284, Y + 30], [272, Y + 30]], s); p.rect(273, Y - 30, 2, 60, l); for (const [dy, end, w] of [[-27, 334, 4], [0, 350, 5], [27, 334, 4]]) for (let x = 278; x <= end; x++) { const left = end - x, h = left < 22 ? left * .42 : w - 1; for (let y = -h; y <= h; y++) p.px(x, Y + dy + y, y < -h + 1.3 ? l : y > h - 1.3 ? d : y < 0 ? m : s); } } }),
  sekera_dvoubrita: reshaped('sekera', { cepel: (p, c) => { for (const s of [-1, 1]) { block(p, [[274, Y], [276, Y + s * 12], [262, Y + s * 26], [246, Y + s * 34], [254, Y + s * 44], [290, Y + s * 50], [326, Y + s * 44], [334, Y + s * 34], [318, Y + s * 26], [304, Y + s * 12], [306, Y]], c); for (let x = 250; x <= 330; x++) { const y = Y + s * (50 - ((x - 290) / 40) ** 2 * 7); p.rect(x, s < 0 ? y : y - 3, 1, 4, s < 0 ? c[3] : c[2]); p.px(x, y - s * 6, c[0]); } } p.disc(290, Y, 9, c[0]); p.disc(290, Y, 7, c[2]); p.disc(288, Y - 2, 3, c[3]); } }),
  kladivo_zobak: reshaped('kladivo', { cepel: (p, c) => { block(p, [[236, Y - 14], [308, Y - 14], [312, Y - 8], [312, Y + 28], [304, Y + 34], [240, Y + 34], [232, Y + 28], [232, Y - 8]], c); block(p, [[250, Y - 13], [298, Y - 13], [286, Y - 30], [262, Y - 45], [230, Y - 52], [252, Y - 34]], c); p.line(252, Y - 34, 232, Y - 51, c[3], 2); for (const x of [244, 298]) { p.rect(x, Y - 10, 2, 42, c[0]); p.rect(x + 2, Y - 10, 1, 42, c[3]); } } }),
  kosa_valecna: reshaped('kosa', { cepel: (p, c) => { const [d, s, m, l] = c; for (let x = 218; x <= 350; x++) { const u = (x - 218) / 132, y = Y - 10 - 22 * u * u, h = 24 * (1 - u) ** .5; for (let j = 0; j < h; j++) p.px(x, y + j, j > h - 2.6 ? l : j > h * .6 ? m : j < 2 ? d : s); if (h > 10) p.px(x, y + h * .5, d); } block(p, [[196, Y - 10], [224, Y - 12], [228, Y + 13], [196, Y + 10]], c); }, rukojet: (p, c) => { bar(p, 10, 206, GRIPS.kosa, c); p.disc(10, Y, 7, c[1]); p.disc(9, Y - 1, 4, c[2]); }, tie: [192, Y - 6] }),
  zbroj_supiny: reshaped('zbroj', { plat: (p, c) => { const [d, s, m, l] = c, q = new Pix(BW, BH); SHAPES.zbroj.plat(q, c); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const o = q.d[y * BW + x]; if (!o) continue; if (y < 28 || Math.abs(x - 180) > 47) { p.px(x, y, o); continue; } const row = Math.floor((y - 28) / 7), k = ((x + (row & 1) * 5) % 10 + 10) % 10 - 4.5, v = (y - 28) % 7, cut = v > 6.6 - Math.abs(k) * .75; p.px(x, y, cut ? d : v < 1 && Math.abs(k) < 3 ? l : k < -2.4 ? l : k > 2 ? s : m); } } }),
  helma_rohy: reshaped('helma', { plat: (p, c) => { for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const u = i / 46, x = 180 + s * (36 + Math.sin(u * 2.1) * 30), y = 50 - u * u * 40 - u * 4, r = 7.5 * (1 - u) + .8; p.disc(x, y, r, i % 9 < 2 ? W5 : B3); p.disc(x - 1.5, y - 1, r * .5, B4); } SHAPES.helma.plat(p, c); } }),
});
function pair(p, draw) { const q = new Pix(BW, BH); draw(q); q.blit(p, -12, -24); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const c = q.d[y * BW + x]; if (c) p.px(BW - 12 - x, y + 24, c); } }
/** O kolik se díl při rozložení odsune: [x, y] */
const SPREAD = { cepel: [8, 0], rukojet: [-2, 0], omotka: [0, -30], ozdoba: [-4, 2], latka: [6, 4], plat: [30, 0], podsivka: [-62, 0] };
const ORDER = { rukojet: 0, podsivka: 0, latka: 1, cepel: 2, plat: 2, omotka: 3, ozdoba: 4 };
const CHARCOAL = P1, layer = new Pix(BW, BH);

/**
 * Nakreslí kus do put(x, y, c). own(part) = má hráč surovinu? Co nemá, je jen obrys uhlem.
 * place = { díl: null (ještě leží stranou) | { at: [x, y], wind } } pro skládání: díl na cestě a pod ním uhlem, kam patří.
 * apart 0..1 rozložení; look = [tmavá, hlavní, světlá] aury jako indexy barev. Vrací { part: [x, y, w, h] } pro výběr.
 */
export function drawBig(put, { typ, tvar, dily }, { own = null, apart = 0, t = 0, aura = null, power = 0, place = null } = {}) {
  const shape = SHAPES[shapeKey({ typ, tvar })], boxes = {}, solid = aura ? new Uint8Array(BW * BH) : null;
  for (const part of Object.keys(dily).sort((a, b) => ORDER[a] - ORDER[b])) {
    if (place && place[part] === null || !own && !dily[part]) continue;      // hotový kus nemá žádné „tady mohlo něco být“
    const id = dily[part], tone = id ? TONE[id] : [B2, B2, B2, B2]; layer.clear();
    if (part === 'ozdoba') { const [hx, hy] = shape.crest ?? shape.hang; if (!id) layer.disc(hx, hy + (shape.crest ? 0 : 16), 6, B2); else if (shape.crest) crest(layer, id, hx, hy, dily.plat); else trinket(layer, id, hx, hy, t, shape.len); }
    else if (part === 'latka') { if (typ === 'helma') plume(layer, tone, t, Boolean(id)); else if (typ === 'zbroj') cape(layer, tone, t, Boolean(id)); else ribbon(layer, ...shape.tie, tone, id ? t : 0, id ? 58 : 34); }
    else shape[part](layer, tone, place?.[part]);
    if (id === 'slit_damasek') for (let i = 0; i < BW * BH; i++) { const c = layer.d[i], x = i % BW, y = i / BW | 0; if (c === tone[1] || c === tone[2]) layer.d[i] = [tone[1], tone[1], tone[2], B2][Math.floor((Math.sin(x * .16 + Math.sin(y * .5 + x * .05) * 2.4) + 1) * 1.99)]; }      // vlny vrstvené oceli
    const have = id && (!own || own(part)); if (have) layer.outline(P1);
    const moved = place?.[part]?.at, [dx, dy] = moved ?? (shape.spread?.[part] ?? SPREAD[part]).map(v => Math.round(v * apart * (typ === 'dyky' && part === 'omotka' ? .3 : 1))); let x0 = BW, y0 = BH, x1 = 0, y1 = 0;
    for (let y = 1; y < BH - 1; y++) for (let x = 1; x < BW - 1; x++) {
      const i = y * BW + x, c = layer.d[i]; if (!c) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (have) { put(x + (typ === 'dyky' && y > Y && moved && part === 'rukojet' ? -dx : dx), y + dy, c); if (solid) solid[i] = 1; if (!moved || !(dx || dy)) continue; }
      const rim = !layer.d[i - 1] || !layer.d[i + 1] || !layer.d[i - BW] || !layer.d[i + BW];
      if (rim ? (x * 7 + y * 13) % 11 > (id ? 1 : 5) : id && (x + y) % 7 === 0 && (x * 5 + y) % 9 > 3) put(x + (moved ? 0 : dx), y + (moved ? 0 : dy), CHARCOAL);
    }
    boxes[part] = [x0 + dx, y0 + dy, x1 - x0, y1 - y0];
  }
  if (solid) glow(put, solid, aura, t, power);
  return boxes;
}
/** Záře běží po obrysu a místy se odtrhne. Není to kruh kolem věci. */
function glow(put, solid, [dark, main, light], t, power) {
  for (let x = 2; x < BW - 2; x++) for (let y = 4; y < BH - 1; y++) if (solid[y * BW + x] && !solid[(y - 1) * BW + x]) {
    const n = Math.sin(x * .13 - t * 5) + Math.sin(x * .31 + t * 3.1), h = 2 + power * 2 + Math.max(0, n) * (4 + power * 6); for (let j = 1; j <= h; j++) if (!solid[(y - j) * BW + x] && y - j >= 0) put(x, y - j, j === 1 ? light : j < h * .6 ? main : dark);
  }
  for (let i = 0; i < 14 + power * 30; i++) { const k = (t * .7 + i * .37) % 1, x = (i * 73 + 40) % BW, y = Y - 12 - k * 34; if ((i * 5 + (t | 0)) % 3) put(x + Math.sin(t * 3 + i) * 3, y, k < .4 ? light : k < .7 ? main : dark); }
}
function plume(p, [d, s, m, l], t, full) { for (let i = 0; i < 46; i++) { const a = i / 46, x = 180 - a * 58, y = 14 - Math.sin(a * 2.4) * 11 + a * a * 46 + Math.sin(i * .2 - t * 2) * a * 3; for (let j = 0; j < (full ? 9 : 7) * (1 - a * .5); j++) p.px(x, y + j, j < 2 ? l : (i + j) % 5 === 0 ? d : j > 5 ? s : m); } }
function cape(p, [d, s, m, l], t) { for (let y = 16; y < 114; y++) { const u = (y - 16) / 98, w = 30 + u * 26, o = Math.sin(y * .06 - t * 1.6) * u * 4; for (const side of [-1, 1]) for (let i = 0; i < w * .5; i++) { const x = 180 + side * (46 + i) + o; p.px(x, y + (y > 108 ? i % 3 : 0), i % 8 < 1 ? d : i % 8 < 3 ? s : i % 8 > 6 ? l : m); } } }

// ---- ikony surovin 16 x 16
const GEM = { rubin: [[5, 4], [12, 4], [15, 9], [12, 14], [5, 14], [2, 9]], safir: [[9, 2], [14, 6], [14, 12], [9, 16], [4, 12], [4, 6]], smaragd: [[5, 3], [13, 3], [14, 9], [13, 15], [5, 15], [4, 9]], topaz: [[3, 5], [15, 5], [12, 10], [9, 16], [6, 10]], ametyst: [[8, 1], [12, 5], [13, 15], [6, 16], [4, 8]] };
/** Kámen, ze kterého ruda kouká: tři různé obrysy, ať nejsou všechny stejné. */
const rock = (p, k, a = B1, b = B2) => { const f = [[[3, 14], [2, 9], [6, 4], [11, 3], [15, 8], [15, 13], [11, 16]], [[2, 13], [4, 6], [9, 3], [14, 6], [16, 12], [12, 15], [5, 16]], [[3, 15], [3, 7], [7, 3], [13, 4], [15, 10], [13, 15]]][k]; p.poly(f, a); p.poly([f[0], f[1], f[2], [8, 9]], b); };
const lumps = (p, [, s, m, l], list) => { for (const [x, y, q] of list) { p.disc(x, y, q, s); p.disc(x - .4, y - .4, q - .7, m); p.px(x - 1, y - 1, l); } };
/** Každá nová ruda má vlastní tvar žíly, aby šla poznat i bez barvy. */
const ORE = {
  ruda_cin: (p, c) => { rock(p, 1); for (const [x, y] of [[5, 8], [9, 6], [12, 10], [7, 12]]) { p.rect(x, y, 3, 3, c[2]); p.rect(x, y, 3, 1, c[3]); p.px(x + 2, y + 2, c[1]); } },
  ruda_olovo: (p, c) => { p.poly([[2, 14], [3, 8], [8, 5], [14, 7], [16, 14], [9, 16]], c[1]); p.poly([[3, 8], [8, 5], [14, 7], [8, 10]], c[2]); p.line(4, 8, 8, 6, c[3]); p.line(8, 10, 9, 15, c[0]); },
  ruda_sirna: (p, c) => { rock(p, 2, W2, W3); lumps(p, c, [[6, 7, 2.6], [11, 6, 2], [10, 11, 3], [5, 12, 1.6]]); },
  ruda_ledova: (p, c) => { rock(p, 0, P3, P4); for (const [x, h] of [[5, 7], [9, 11], [13, 6]]) { p.poly([[x - 2, 14], [x, 14 - h], [x + 2, 14]], c[2]); p.line(x - 1, 13, x, 15 - h, c[3]); p.line(x + 1, 13, x, 16 - h, c[1]); } },
  ruda_solna: (p, c) => { for (const [x, y, q] of [[3, 9, 6], [9, 5, 6], [8, 11, 5]]) { p.rect(x, y, q, q, c[2]); p.rect(x, y, q, 2, c[3]); p.rect(x + q - 1, y + 1, 1, q - 1, c[1]); p.rect(x, y + q - 1, q, 1, c[0]); } },
  ruda_magnet: (p, c) => { rock(p, 1, c[1], c[2]); for (const [a, b, x, y] of [[4, 8, 1, 5], [9, 3, 9, 0], [14, 6, 17, 4], [12, 15, 14, 17]]) p.line(a, b, x, y, c[3]); p.line(5, 13, 12, 8, c[0]); p.px(8, 7, c[3]); },
  ruda_rtutova: (p, c) => { rock(p, 0, P3, P4); lumps(p, c, [[6, 7, 2.4], [11, 9, 3], [6, 13, 1.8]]); p.line(7, 8, 10, 9, c[2]); p.disc(12, 15, 1.6, c[3]); },
  ruda_blesk: (p, c) => { rock(p, 2, c[0], P4); for (const [a, b] of [[c[1], 1], [c[3], 0]]) { p.line(12 + b, 3, 7 + b, 8, a); p.line(7 + b, 8, 11 + b, 9, a); p.line(11 + b, 9, 5 + b, 15, a); } p.px(13, 12, c[2]); p.px(4, 7, c[2]); },
  ruda_krevel: (p, c) => { lumps(p, c, [[6, 7, 3.6], [11, 7, 3.4], [8, 12, 3.8], [13, 12, 2.6]]); },
  ruda_mechova: (p, c, r) => { rock(p, 1); for (let i = 0; i < 26; i++) { const x = 4 + r() * 10, y = 4 + r() * 6; p.px(x, y, c[1 + (i % 3)]); p.px(x, y + 1, c[1]); } p.line(6, 10, 6, 14, c[2]); p.line(11, 9, 11, 12, c[1]); },
  ruda_manova: (p, c) => { rock(p, 0, P3, P4); for (let i = 0; i < 26; i++) { const a = i * .42, q = i * .22; p.px(9 + Math.cos(a) * q, 9.5 + Math.sin(a) * q, c[i % 3 ? 2 : 3]); } p.disc(9, 9.5, 1.3, c[3]); },
  ruda_opal: (p, c) => { rock(p, 2, B2, B3); p.disc(9, 9, 4.6, c[0]); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 18) p.px(9 + i, 9 + j, [D1, c[1], F4, c[2], c[3]][((i + j * 2 + 20) / 2 | 0) % 5]); },
  ruda_sopecna: (p, c) => { rock(p, 1, c[0], P3); p.line(4, 12, 8, 8, c[2]); p.line(8, 8, 12, 11, c[2]); p.line(8, 8, 9, 4, c[2]); p.line(12, 11, 14, 9, c[3]); p.disc(8, 8, 1.4, c[3]); p.line(8, 9, 7, 14, c[2]); },
  ruda_mesicni: (p, c) => { rock(p, 0, c[0], P3); p.disc(9, 9, 4.8, c[2]); p.disc(11, 8, 4, c[0]); p.px(5, 9, c[3]); p.px(6, 6, c[3]); p.px(6, 12, c[3]); p.px(12, 7, c[3]); },
  ruda_slunecni: (p, c) => { rock(p, 2, W2, W3); p.disc(9, 9, 3, c[2]); p.disc(8.5, 8.5, 1.6, c[3]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.line(9 + Math.cos(a) * 4.5, 9 + Math.sin(a) * 4.5, 9 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, c[1]); } },
  ruda_draci: (p, c) => { p.poly([[9, 1], [15, 7], [13, 14], [9, 17], [5, 14], [3, 7]], c[1]); for (const [x, y] of [[9, 5], [6, 9], [12, 9], [9, 13]]) { p.poly([[x - 3, y - 2], [x + 3, y - 2], [x, y + 3]], c[2]); p.line(x - 2, y - 2, x + 2, y - 2, c[3]); } },
  ruda_srdce: (p, c) => { p.disc(6, 7, 3.8, c[1]); p.disc(12, 7, 3.8, c[1]); p.poly([[2, 8], [16, 8], [9, 16]], c[1]); p.disc(6, 6.5, 2.2, c[2]); p.line(9, 8, 9, 14, c[0]); p.line(9, 10, 6, 12, c[0]); p.line(9, 9, 12, 11, c[0]); p.px(5, 5, c[3]); p.px(6, 5, c[3]); },
};
const icons = new Map();
/** Pix 16x16 suroviny. Nepřepisujte ho, je společný. */
export function materialPix(id) {
  let p = icons.get(id); if (p) return p; p = new Pix(18, 18); const c = TONE[id], [d, s, m, l] = c, { druh } = MATERIALS[id], r = rng(id.length * 977 + id.charCodeAt(6) * 31);
  if (id.startsWith('slit_')) { p.poly([[2, 12], [5, 7], [16, 7], [14, 12]], l); p.poly([[2, 12], [14, 12], [13, 16], [3, 16]], m); p.poly([[14, 12], [16, 7], [16, 11], [13, 16]], s); p.line(6, 9, 13, 9, m); if (id === 'slit_damasek') for (let i = 3; i < 13; i++) p.px(i, 14 + Math.round(Math.sin(i * 1.3)), d); if (id === 'slit_zvon') { p.disc(9, 9, 1.6, s); } if (id === 'slit_krvava') { p.line(5, 13, 8, 16, d); p.line(9, 12, 11, 15, d); } if (id === 'slit_svecene') p.rect(8, 13, 2, 2, F4); if (id === 'slit_ruzove') p.px(5, 5, l); }
  else if (ORE[id]) ORE[id](p, c, r);
  else if (druh === 'kov') { p.poly([[3, 14], [2, 9], [6, 4], [11, 3], [15, 8], [15, 13], [11, 16]], id === 'kost_zeber' ? m : B1); p.poly([[3, 14], [2, 9], [6, 4], [8, 9], [6, 15]], id === 'kost_zeber' ? l : B2); for (const [x, y, w] of [[7, 5, 4], [4, 9, 3], [10, 9, 4], [6, 12, 4], [12, 6, 2]]) { p.rect(x, y, w, 2, m); p.px(x, y, l); p.px(x + w - 1, y + 1, s); } p.px(9 + r() * 4, 7, l); }
  else if (druh === 'drevo') { p.limb(4, 13, 13, 6, 3, 3, s); p.line(4, 11, 12, 4, l); p.line(5, 13, 13, 7, m, 2); p.line(6, 15, 14, 9, d); p.disc(4, 13, 2.6, l); p.disc(4, 13, 1.3, m); if (id === 'drevo_briza') for (const [x, y] of [[7, 9], [10, 7], [9, 11], [12, 8]]) p.rect(x, y, 2, 1, P2); p.px(11, 3, m); if (id === 'drevo_ohorele') { p.disc(13, 6, 2.6, P1); p.px(12, 6, F2); p.px(14, 7, F1); } }
  else if (druh === 'kost') { p.line(5, 15, 8, 9, m, 2); p.line(8, 9, 7, 2, m, 2); p.line(8, 9, 13, 4, m, 2); p.line(7, 6, 3, 4, s); p.line(11, 6, 14, 8, s); p.line(5, 14, 7, 9, l); p.px(7, 2, l); p.px(13, 3, l); if (id === 'paroh_bily') { p.px(3, 2, l); p.px(15, 5, l); } }
  else if (druh === 'kuze') { p.poly([[3, 3], [7, 5], [11, 5], [15, 3], [14, 8], [16, 14], [11, 13], [9, 16], [7, 13], [2, 14], [4, 8]], m); p.poly([[3, 3], [7, 5], [6, 13], [2, 14], [4, 8]], s); p.line(9, 6, 9, 14, d); p.line(11, 6, 14, 4, l); if (id === 'kozesina_vlci') for (let i = 0; i < 9; i++) p.px(4 + i * 1.2, 7 + (i * 5) % 7, i % 2 ? l : d); if (id === 'kuze_jester') for (let i = 0; i < 14; i++) p.px(5 + (i * 3) % 9, 6 + (i * 5) % 8, i % 3 ? d : l); if (id === 'kuze_rejnok') for (let i = 0; i < 12; i++) p.px(5 + (i * 4) % 9, 6 + (i * 3) % 8, l); }
  else if (druh === 'latka') { p.rect(3, 5, 11, 9, m); p.rect(3, 5, 11, 2, l); p.rect(3, 9, 11, 1, s); p.rect(3, 12, 11, 2, s); p.disc(13, 9, 3.4, s); p.disc(13, 9, 1.6, d); p.rect(2, 13, 4, 2, d); if (id === 'latka_goblini') { p.px(5, 14, 0); p.px(8, 13, 0); p.rect(6, 8, 2, 2, W2); } }
  else if (GEM[id]) { const g = GEM[id]; p.poly(g, m); p.poly([g[0], g[1], [9, 9]], l); p.poly([g[1], g[2], [9, 9]], m); p.poly([g[3], g[4], [9, 9]], s); p.poly([g[4], g[5] ?? g[0], [9, 9]], d); for (const q of g) p.line(9, 9, ...q, s); p.px(g[0][0] + 2, g[0][1] + 2, B5); }
  else if (id === 'peri') { p.line(4, 15, 13, 3, l); for (let i = 0; i < 9; i++) { p.line(5 + i * .9, 13 - i * 1.1, 9 + i * .7, 13 - i * 1.1, i % 3 ? m : W3); p.px(4 + i * .8, 11 - i, s); } }
  else if (id === 'kel') { p.limb(5, 14, 10, 11, 2.6, 2, m); p.limb(10, 11, 13, 3, 2, .6, m); p.line(5, 13, 10, 9, l); p.line(6, 16, 12, 11, d); }
  else if (id === 'zub_goblini') { p.poly([[5, 4], [12, 4], [11, 9], [8, 15], [6, 9]], m); p.line(6, 5, 8, 13, l); p.rect(5, 3, 7, 2, d); }
  else if (id === 'jantar') { p.poly([[4, 9], [7, 4], [12, 5], [14, 10], [10, 15], [5, 13]], m); p.poly([[5, 9], [7, 5], [10, 6], [7, 10]], l); p.line(10, 14, 13, 10, s, 2); p.rect(9, 9, 2, 2, W1); p.px(8, 8, W1); p.px(11, 8, W1); }
  else if (id === 'krystal_many') { p.poly([[9, 1], [12, 6], [11, 15], [7, 15], [6, 6]], m); p.poly([[9, 1], [9, 15], [7, 15], [6, 6]], l); p.poly([[13, 8], [15, 11], [14, 15], [12, 15]], s); p.poly([[3, 10], [5, 12], [5, 15], [3, 15]], s); p.line(9, 2, 9, 14, s); }
  else if (id === 'strep_proklety') { p.poly([[4, 13], [6, 3], [13, 6], [14, 11], [9, 15]], m); p.poly([[6, 3], [13, 6], [8, 8]], l); p.line(8, 8, 9, 14, s); p.line(8, 8, 5, 12, s); p.rect(9, 9, 2, 1, F4); }
  else if (id === 'zvonek_svaty') { p.poly([[6, 5], [12, 5], [13, 11], [15, 14], [3, 14], [5, 11]], m); p.rect(5, 5, 2, 8, l); p.rect(11, 6, 1, 7, s); p.rect(3, 13, 12, 1, s); p.rect(8, 2, 2, 3, d); p.disc(9, 15, 1.4, d); }
  else if (id === 'kolecko') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.rect(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, 2, 2, i < 4 ? s : l); } p.disc(9, 9, 5.4, m); p.disc(9, 9, 3.2, d); p.line(9, 5, 9, 13, m); p.line(5, 9, 13, 9, m); p.disc(9, 9, 1.4, l); }
  else if (id === 'perla') { p.disc(9, 9, 6, s); p.disc(8.5, 8.5, 5, m); p.disc(7.5, 7, 2.6, l); p.px(12, 12, D2); p.px(11, 13, A3); }
  else if (id === 'slza_pece') { p.disc(7, 12, 4.4, s); p.disc(6.5, 11.5, 3, m); p.line(9, 9, 13, 5, m, 2); p.line(13, 5, 12, 1, m); p.px(12, 1, l); p.rect(5, 10, 2, 2, l); p.px(8, 14, d); }
  else if (id === 'mince_mrtveho') { p.disc(9, 9, 6.6, s); p.disc(8.5, 8.5, 5.4, m); p.disc(9, 8, 3, d); p.rect(7, 10, 4, 3, d); p.px(8, 8, l); p.px(10, 8, l); p.px(8, 12, l); p.px(10, 12, l); p.line(4, 6, 6, 4, l); }
  else if (id === 'pecet') { p.poly([[3, 6], [7, 3], [12, 3], [15, 7], [15, 12], [11, 15], [6, 15], [2, 11]], s); p.disc(9, 9, 4.4, m); p.disc(9, 9, 3, d); p.line(9, 6, 9, 12, l); p.line(7, 8, 11, 8, l); p.px(5, 5, l); p.poly([[5, 14], [8, 14], [6, 17]], B4); p.poly([[10, 14], [13, 13], [13, 17]], B4); }
  else if (id === 'oko_draci') { p.disc(9, 9, 6.4, s); p.disc(8.5, 8.5, 5, m); p.poly([[9, 4], [10.5, 9], [9, 14], [7.5, 9]], P1); p.rect(5, 5, 2, 2, l); }
  else { p.poly([[3, 9], [6, 4], [12, 4], [15, 8], [13, 13], [7, 14]], m); p.poly([[4, 9], [6, 5], [11, 5], [8, 9]], l); p.line(6, 13, 13, 12, d, 2); p.disc(12, 7, 2, B4); p.px(12, 7, s); }
  p.outline(P1); icons.set(id, p); return p;
}

// ---- malé ikony hotových kusů, 26 x 26, šikmo hrotem nahoru
const minis = new Map(), M = 26;
export function itemPix({ typ, tvar, dily }) {
  const kind = shapeKey({ typ, tvar }), key = kind + Object.values(dily).join(); let p = minis.get(key); if (p) return p; if (minis.size > 120) minis.clear();
  p = new Pix(M, M); const main = TONE[dily.cepel ?? dily.plat], [d, s, m, l] = main, h = TONE[dily.rukojet ?? dily.podsivka], o = TONE[dily.omotka ?? dily.podsivka];
  const stick = (a, b, c, w = 2) => { p.line(3 + a, 22 - a, 3 + b, 22 - b, c, w); };
  if (kind === 'mec_plamenec') { for (let i = 0; i < 26; i++) { const o = Math.round(Math.sin(i * .75) * 1.2), x = 9 + i * .52, y = 16 - i * .52; p.rect(x + o * .7, y + o * .7, 3, 3, s); p.rect(x + o * .7, y + o * .7, 2, 2, i % 3 ? m : l); } stick(0, 6, o[2], 2); p.line(5, 12, 13, 20, s, 2); }
  else if (kind === 'obourucak_popravci') { p.poly([[8, 14], [19, 3], [23, 7], [12, 18]], m); p.line(8, 14, 19, 3, l, 2); p.line(12, 18, 23, 7, s); p.px(19, 6, P1); p.px(20, 7, P1); stick(0, 6, o[2], 2); p.line(5, 11, 14, 20, s, 2); }
  else if (kind === 'katana_zubata') { p.line(10, 15, 18, 8, m, 2); p.line(18, 8, 22, 2, m, 2); for (const [x, y] of [[10, 12], [13, 9], [16, 6], [18, 3]]) p.rect(x, y, 2, 2, s); p.line(11, 15, 19, 8, l); stick(0, 7, o[2], 2); p.line(7, 13, 12, 18, s, 2); }
  else if (kind === 'dyky_srpove') { for (const f of [0, 1]) { const X = v => f ? 25 - v : v; p.line(X(6), 19, X(15), 13, f ? s : m, 2); p.line(X(15), 13, X(18), 5, f ? s : m, 2); p.line(X(17), 4, X(16), 2, m); p.line(X(7), 17, X(14), 12, l); p.line(X(14), 11, X(17), 5, l); p.line(X(3), 22, X(6), 19, o[2], 2); } }
  else if (kind === 'kopi_trojzubec') { stick(0, 14, h[2], 1); stick(5, 8, o[2], 2); p.line(13, 6, 20, 13, m, 2); p.line(13, 6, 17, 2, l, 2); p.line(17, 9, 23, 3, l, 2); p.line(20, 13, 24, 9, l, 2); }
  else if (kind === 'sekera_dvoubrita') { stick(0, 18, h[2], 2); stick(1, 5, o[2], 2); p.poly([[14, 8], [11, 3], [18, 1], [20, 5]], m); p.poly([[17, 12], [21, 8], [25, 8], [22, 15]], m); p.line(11, 3, 18, 1, l); p.line(25, 8, 22, 15, l); }
  else if (kind === 'kladivo_zobak') { stick(0, 15, h[2], 2); stick(1, 5, o[2], 2); p.poly([[15, 7], [19, 6], [24, 11], [20, 16], [15, 11]], m); p.line(15, 8, 9, 3, l, 2); p.line(16, 6, 10, 3, s); p.line(20, 15, 24, 11, d); }
  else if (kind === 'kosa_valecna') { stick(0, 10, h[2], 1); stick(2, 6, o[2], 2); p.poly([[11, 12], [20, 5], [23, 1], [22, 8], [14, 15]], m); p.line(14, 15, 22, 8, l); }
  else if (typ === 'kosa') { stick(0, 17, h[2], 1); stick(3, 8, o[2], 2); p.line(19, 3, 24, 9, m, 3); p.line(24, 9, 23, 16, m, 2); p.line(23, 16, 18, 21, l); p.line(20, 5, 23, 10, l); }
  else if (typ === 'zbroj') { p.poly([[6, 5], [10, 4], [13, 7], [16, 4], [20, 5], [21, 12], [19, 21], [7, 21], [5, 12]], m); p.poly([[6, 5], [10, 4], [13, 7], [13, 21], [7, 21], [5, 12]], l); p.rect(7, 16, 12, 1, d); p.rect(6, 20, 14, 2, o[2]); p.disc(4, 7, 2.6, s); p.disc(22, 7, 2.6, s); p.line(13, 7, 13, 19, d); if (tvar === 'supiny') for (let y = 9; y < 20; y += 2) for (let x = 7 + (y >> 1 & 1); x < 20; x += 3) p.px(x, y, d); }
  else if (typ === 'helma') { p.disc(13, 11, 8, m); p.rect(5, 11, 16, 9, m); p.rect(6, 7, 5, 12, l); p.rect(18, 9, 3, 11, s); p.rect(7, 11, 13, 2, P1); p.rect(12, 11, 2, 9, s); p.rect(8, 15, 3, 5, P1); p.rect(15, 15, 3, 5, P1); p.rect(5, 20, 16, 2, o[2]); if (dily.latka) p.line(13, 3, 3, 9, TONE[dily.latka][2], 2); if (tvar === 'rohy') for (const q of [-1, 1]) { p.line(13 + q * 8, 9, 13 + q * 11, 6, W5, 2); p.line(13 + q * 11, 6, 13 + q * 11, 2, B4); } }
  else if (typ === 'kopi') { stick(0, 16, h[2], 1); stick(6, 9, o[2], 2); p.poly([[17, 9], [16, 5], [23, 2], [20, 9]], m); p.line(17, 8, 22, 3, l); }
  else if (typ === 'sekera') { stick(0, 17, h[2], 2); stick(1, 5, o[2], 2); p.poly([[12, 5], [17, 3], [24, 8], [23, 14], [18, 12]], m); p.line(18, 3, 24, 9, l); p.line(24, 9, 23, 14, l); }
  else if (typ === 'kladivo') { stick(0, 15, h[2], 2); stick(1, 5, o[2], 2); p.poly([[11, 7], [16, 2], [24, 10], [19, 15]], m); p.line(11, 7, 16, 2, l, 2); p.line(20, 14, 24, 10, d); }
  else if (typ === 'dyky') { for (const f of [0, 1]) { const X = v => f ? 25 - v : v; p.line(X(6), 19, X(17), 6, f ? s : m, 2); p.line(X(6), 18, X(17), 5, l); p.line(X(3), 22, X(6), 19, o[2], 2); p.line(X(4), 17, X(8), 21, d); } }
  else { const w = typ === 'obourucak' ? 4 : typ === 'mec' ? 3 : 2, b = typ === 'katana' ? 7 : 6; if (typ === 'katana') { p.line(10, 15, 18, 8, m, 2); p.line(18, 8, 22, 2, m, 2); p.line(10, 14, 18, 7, l); p.line(18, 7, 22, 2, l); } else { stick(b, 18, m, w); p.line(3 + b, 21 - b, 22, 2, l); if (w > 3) p.line(4 + b, 23 - b, 23, 4, s); } stick(0, b, o[2], 2); const g = w + 1; p.line(3 + b - g, 22 - b - g, 3 + b + g, 22 - b + g, s, 2); p.px(3, 22, l); }
  if (dily.ozdoba && typ !== 'zbroj' && typ !== 'helma') { p.rect(3, 23, 2, 2, TONE[dily.ozdoba][2]); p.px(3, 23, TONE[dily.ozdoba][3]); }
  p.outline(P1); minis.set(key, p); return p;
}
