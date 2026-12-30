// Hrdina se zbraní: postoj, nošení a vlastní animace každého úderu. Kostru těla kreslí rig.js, zbraň weapons.js.
//
// Póza navíc drží: wa úhel zbraně (0 vpřed, -1.57 nahoru, 3.14 dozadu) | wl -1..1 zkrácení při vodorovném švihu (záporné = míří za záda)
//   grip vzdálenost druhé ruky po rukojeti dozadu, 0 = volná | wb úhel druhé dýky | in 1 = katana v pochvě | sa úhel pochvy | low = těžký předklon
import { POSES as P, blend } from './rig.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
const BASE = { hx: 0, hy: -9, lean: 2, f: [6, 0], b: [-6, 0], hf: [9, 3], hb: [-3, 5], hd: [1, 1], hem: 0, out: 1, wide: 0, wa: -.6, wl: 1, grip: 0, wb: 0, in: 0, sa: 2.95, hidden: 0 };
const w = o => ({ ...BASE, ...o });
/** Póza odjinud (scéna, rozhovor): zbraň se schová, čísla ale zůstanou úplná. */
export const unarmed = q => ({ ...BASE, ...q, hidden: 1 });

/** Jak se která zbraň nosí: idle v klidu, ready v boji, run při běhu, air ve skoku, guard kryt, dodge úskok. Doplňuje pózu těla. */
const HOLD = {
  mec:       { idle: { hf: [4, 8], wa: 2.35, out: 1 }, ready: { hf: [10, 3], hb: [-4, 4], wa: -.75 }, run: { wa: 2.75 }, air: { wa: -.35 }, guard: { hf: [10, -2], hb: [5, 0], wa: -1.35 }, dodge: { wa: 2.95 } },
  katana:    { idle: { in: 1, sa: 2.75 }, ready: { hf: [3, 9], hb: [-3, 8], in: 1, sa: 2.9, hy: -8, lean: 4 }, run: { in: 1, sa: 2.95 }, air: { in: 1, sa: 2.8 }, guard: { hf: [9, -3], wa: -1.75, grip: 5 }, dodge: { in: 1, sa: 3.05 } },
  obourucak: { idle: { hf: [5, 3], hb: [2, 8], wa: -2.45, out: 1 }, ready: { hf: [2, 6], wa: -2.75, grip: 7, lean: 3 }, run: { hf: [4, 3], wa: -2.7, grip: 6 }, air: { hf: [6, 1], wa: -2.3, grip: 6 }, guard: { hf: [9, 2], wa: -1.5, grip: 7 }, dodge: { hf: [3, 5], wa: 3.0, grip: 6 } },
  dyky:      { idle: { hf: [5, 8], wa: 2.5, wb: 2.6, out: 1 }, ready: { hf: [11, 1], hb: [7, 4], wa: -.5, wb: -.1, hy: -8, lean: 4 }, run: { wa: 2.9, wb: 3.0 }, air: { wa: .5, wb: 2.6 }, guard: { hf: [10, -3], hb: [9, 0], wa: -1.9, wb: -1.1 }, dodge: { wa: 2.9, wb: 3.0 } },
  kopi:      { idle: { hf: [8, 2], wa: -1.5, out: 1 }, ready: { hf: [9, 5], wa: -.14, grip: 13 }, run: { hf: [4, 6], wa: -.22, grip: 12 }, air: { hf: [7, 3], wa: .3, grip: 11 }, guard: { hf: [10, 1], wa: -1.15, grip: 9 }, dodge: { hf: [5, 6], wa: .02, grip: 12 } },
  sekera:    { idle: { hf: [5, 4], wa: -2.2, out: 1 }, ready: { hf: [8, 4], wa: -1.05, grip: 6 }, run: { wa: 2.7 }, air: { hf: [6, -2], wa: -1.6 }, guard: { hf: [10, 0], wa: -1.5, grip: 6 }, dodge: { wa: 2.95 } },
  kladivo:   { idle: { hf: [6, 3], wa: -2.35, out: 1 }, ready: { hf: [4, 5], wa: -2.5, grip: 7, lean: 3 }, run: { hf: [4, 3], wa: -2.6, grip: 6 }, air: { hf: [5, 0], wa: -2.1, grip: 6 }, guard: { hf: [9, 1], wa: -1.55, grip: 7 }, dodge: { hf: [3, 5], wa: 3.0, grip: 6 } },
  kosa:      { idle: { hf: [6, 3], wa: -2.05, out: 1 }, ready: { hf: [6, 5], wa: -2.45, grip: 8, lean: 3 }, run: { hf: [4, 3], wa: -2.65, grip: 7 }, air: { hf: [6, 0], wa: -2.2, grip: 7 }, guard: { hf: [10, 1], wa: -1.5, grip: 8 }, dodge: { hf: [3, 5], wa: 3.0, grip: 7 } },
};

// Společné tvary těla, ze kterých se úder skládá
const coil = o => w({ hy: -8, hx: -1, lean: -3, f: [6, 0], b: [-7, 0], hem: 3, hd: [0, 1], ...o });          // stažení před ranou
const hit = o => w({ hy: -8, hx: 3, lean: 6, f: [10, 0], b: [-9, 0], hem: -5, hd: [3, 1], ...o });          // rána celým tělem
const deep = o => w({ hy: -6, hx: 4, lean: 9, f: [14, 0], b: [-11, 0], hem: -8, wide: 1, hd: [4, 2], ...o }); // hluboký výpad
const airy = o => w({ hy: -14, hx: 1, lean: 3, f: [6, -6], b: [-6, -4], hem: -3, wide: 1, hd: [2, 1], ...o });
const tall = o => w({ hy: -12, lean: -2, f: [4, 0], b: [-5, 0], hem: 1, hd: [0, -1], ...o });

/*
 * s nápřah, a úder, r dotažení: seznam [kdy 0..1, póza]; do první pózy se přechází z předchozího postoje.
 * trail = stopa: d přímka [x0, y0, x1, y1, tloušťka], nebo c střed, r poloměr, y zploštění, a [odkud, kam], w tloušťka. still = zůstane, kde vznikla, long = drží celý úder
 */
const drop = (kind, pointed) => pointed
  ? { s: [[.5, airy({ hy: -15, hf: [4, -10], wa: 1.5, grip: kind === 'dyky' ? 0 : 6, hb: [0, -9], wb: 1.6 })]], a: [[.3, w({ hy: -5, hx: 2, lean: 7, f: [8, 0], b: [-7, 0], hf: [8, 3], hb: [4, 4], wa: 1.35, wb: 1.7, grip: kind === 'dyky' ? 0 : 5, hd: [3, 4], hem: -2, wide: 4 })]], trail: { d: [8, -54, 11, -2, 7] } }
  : { s: [[.5, airy({ hy: -15, lean: -3, hf: [-1, -12], wa: -2.4, grip: 7, hd: [0, 0] })]], a: [[.3, w({ hy: -5, hx: 3, lean: 9, f: [10, 0], b: [-8, 0], hf: [12, 8], wa: .28, grip: 7, hd: [4, 4], hem: -2, wide: 4 })]], trail: { c: [4, -22], r: kind === 'obourucak' || kind === 'kosa' ? 48 : 34, y: 1, a: [-2.3, .6], w: 13 } };

const A = {
  // --- Meč: čisté velké oblouky, záda rovná
  mec1: { s: [[.7, coil({ hf: [-5, -9], hb: [5, 2], wa: -2.3 })]], a: [[.45, hit({ hf: [13, 5], hb: [-6, 2], wa: .55 })]], trail: { c: [3, -20], r: 33, y: 1, a: [-2.3, .6], w: 8 } },
  mec2: { s: [[.7, coil({ lean: 5, hf: [7, 9], hb: [-5, 4], wa: 1.05 })]], a: [[.45, hit({ hy: -11, lean: 1, hf: [8, -10], hb: [-7, 4], wa: -1.7, hd: [2, -1] })]], trail: { c: [3, -19], r: 33, y: 1, a: [1.0, -1.75], w: 8 } },
  mec3: { s: [[.6, coil({ hx: -3, lean: -4, hf: [-8, 2], hb: [10, 0], wa: -.03 })]], a: [[.3, deep({ hf: [17, 0], hb: [-9, 3], wa: .02 })]], trail: { d: [-6, -15, 56, -15, 7] } },
  mecOdveta: { s: [[.5, w({ hy: -10, lean: 1, hf: [6, -8], hb: [4, 4], wa: -2.8 })]], a: [[.35, deep({ hf: [16, 2], hb: [-9, 1], wa: .3 })]], trail: { c: [4, -19], r: 40, y: .8, a: [-2.9, .4], w: 12 } },
  mecDash: { s: [[.5, coil({ lean: 6, hf: [-6, 5], hb: [8, 2], wa: .1, wl: -1 })]], a: [[.35, deep({ hf: [16, 3], hb: [-10, 0], wa: .05 })]], trail: { c: [2, -15], r: 44, y: .3, a: [2.8, -.15], w: 9 } },
  mecAir: { s: [[.6, airy({ hf: [-3, -11], wa: -2.3 })]], a: [[.5, airy({ lean: 5, hf: [11, 7], hb: [-8, -2], wa: 1.15 })]], trail: { c: [2, -19], r: 34, y: 1, a: [-2.3, 1.2], w: 8 } },
  mecHeavy: { charge: tall({ hf: [-2, -12], wa: -1.95, grip: 5, lean: -4, f: [7, 0], b: [-6, 0] }),
    s: [[.8, coil({ hf: [-5, -11], wa: -2.75, grip: 5, lean: -6 })]], a: [[.35, deep({ hf: [14, 7], wa: .5, grip: 5 })]], r: [[.35, deep({ hf: [14, 7], wa: .5, grip: 5 })]], trail: { c: [4, -21], r: 42, y: 1, a: [-2.5, .75], w: 15 } },
  mecSlam: drop('mec'),

  // --- Katana: všechno vychází z pochvy a zase se do ní vrací
  katana1: { s: [[.6, coil({ hy: -7, lean: 7, hf: [1, 8], hb: [-4, 8], in: 1, sa: 3.05 })]], a: [[.35, deep({ hy: -7, hf: [16, 0], hb: [-6, 7], wa: -.12, flip: 1 })]], trail: { c: [2, -18], r: 45, y: .28, a: [2.6, -.35], w: 6 } },
  katana2: { s: [[.6, hit({ lean: 7, hf: [9, 9], hb: [-5, 7], wa: .95 })]], a: [[.45, hit({ hy: -11, lean: 1, hf: [6, -11], hb: [-6, 6], wa: -2.0, hd: [2, -1] })]], trail: { c: [4, -19], r: 38, y: 1, a: [1.0, -2.0], w: 6 } },
  katana3: { s: [[.6, tall({ hf: [0, -12], wa: -2.3, grip: 5 })]], a: [[.45, hit({ hf: [12, 7], wa: .6, grip: 5 })]], trail: { c: [4, -20], r: 38, y: 1, a: [-2.3, .65], w: 6 } },
  katana4: { s: [[.35, coil({ hy: -6, hx: -3, lean: 9, hf: [0, 8], hb: [-4, 7], in: 1, sa: 3.15, f: [10, 0], b: [-10, 0], hd: [3, 3] })], [1, coil({ hy: -5, hx: -4, lean: 10, hf: [0, 8], hb: [-4, 7], in: 1, sa: 3.2, f: [11, 0], b: [-11, 0], hd: [3, 3] })]],
    a: [[.25, deep({ hy: -6, hx: 7, hf: [17, -3], hb: [-7, 6], wa: -.05 })]], r: [[.35, deep({ hy: -7, hx: 6, hf: [16, 1], hb: [-6, 6], wa: .35 })], [.75, w({ hf: [3, 8], hb: [-3, 7], in: 1, sa: 2.9 })]], trail: { d: [-26, -20, 64, -17, 6] } },
  katanaDash: { s: [[.5, coil({ hy: -6, lean: 9, hf: [1, 7], hb: [-4, 7], in: 1, sa: 3.15 })]], a: [[.3, deep({ hf: [17, 0], hb: [-7, 6], wa: 0 })]], trail: { d: [-32, -18, 56, -17, 6] } },
  katanaAir: { s: [[.6, airy({ hf: [-2, -11], wa: -2.4, grip: 5 })]], a: [[.5, airy({ lean: 6, hf: [10, 8], wa: 1.35, grip: 5 })]], trail: { c: [3, -19], r: 38, y: 1, a: [-2.6, 1.5], w: 6 } },
  katanaHeavy: { charge: w({ hy: -5, hx: -3, lean: 10, f: [12, 0], b: [-11, 0], hf: [0, 8], hb: [-4, 7], in: 1, sa: 3.22, hd: [4, 4], hem: 2, wide: 1 }),
    s: [[.9, w({ hy: -4, hx: 1, lean: 13, f: [12, 0], b: [-13, 0], hf: [0, 7], hb: [-4, 7], in: 1, sa: 3.35, hd: [5, 5], hem: -4, wide: 1 })]],
    a: [[.12, deep({ hy: -6, hx: 5, lean: 7, hf: [17, -4], hb: [-7, 6], wa: -.35 })], [1, deep({ hy: -6, hx: 5, lean: 7, hf: [16, -6], hb: [-7, 6], wa: -.6 })]],
    r: [[.12, tall({ hf: [7, 2], hb: [-4, 6], wa: -2.6, lean: 1, f: [6, 0], b: [-6, 0] })], [.55, tall({ hf: [2, 7], hb: [-4, 7], in: 1, sa: 2.75, f: [6, 0], b: [-6, 0], hd: [1, 1] })]], trail: { c: [2, -19], r: 47, y: .55, a: [2.5, -.9], w: 9, still: true } },
  katanaSlam: drop('katana'),

  // --- Obouručák: tělo se veze za čepelí
  obourucak1: { s: [[.55, coil({ hy: -7, hx: -3, lean: -5, hf: [-8, 5], wa: .06, wl: -1, grip: 8, wide: 1 })], [1, coil({ hy: -6, hx: -4, lean: -6, hf: [-10, 5], wa: .06, wl: -1, grip: 8, wide: 1 })]],
    a: [[.55, deep({ hf: [15, 4], wa: .02, wl: 1, grip: 8, wide: 3 })]], r: [[.4, deep({ hf: [13, 6], wa: .3, grip: 8, wide: 2 })]], trail: { c: [3, -16], r: 54, y: .27, a: [3.1, -.12], w: 15 } },
  obourucak2: { s: [[.5, tall({ hf: [-2, -11], wa: -1.9, grip: 8, lean: -5, f: [6, 0], b: [-7, 0] })], [1, tall({ hf: [-5, -12], wa: -2.7, grip: 8, lean: -7, f: [6, 0], b: [-7, 0], hd: [-1, -1] })]],
    a: [[.5, deep({ hy: -5, hf: [14, 8], wa: .24, grip: 8, wide: 2 })]], r: [[.5, deep({ hy: -5, hf: [14, 8], wa: .24, grip: 8 })]], trail: { c: [5, -22], r: 52, y: 1, a: [-2.6, .5], w: 17 } },
  obourucakDash: { s: [[.7, coil({ hx: -3, lean: 4, hf: [-6, 3], wa: -.03, grip: 8 })]], a: [[.35, deep({ hf: [16, 1], wa: .02, grip: 8 })]], trail: { d: [-14, -16, 70, -16, 13] } },
  obourucakAir: { s: [[.7, airy({ lean: -4, hf: [-4, -11], wa: -2.6, grip: 8 })]], a: [[.55, airy({ lean: 8, hf: [11, 8], wa: 1.2, grip: 8, wide: 2 })]], trail: { c: [3, -20], r: 50, y: 1, a: [-2.7, 1.2], w: 14 } },
  obourucakHeavy: { charge: w({ hy: -6, hx: -3, lean: -4, f: [9, 0], b: [-8, 0], hf: [-7, 2], wa: -2.9, grip: 8, hd: [0, 1], hem: 4, wide: 1 }),
    s: [[.22, w({ hy: -4, lean: 6, f: [8, 0], b: [-9, 0], hf: [-5, 2], wa: -3.0, grip: 8, hd: [2, 3], hem: 3, wide: 2 })], [.5, airy({ hy: -16, lean: -7, f: [8, -9], b: [-5, -4], hf: [-4, -13], wa: -2.75, grip: 8, hem: 4, wide: 3, hd: [-1, -1] })], [1, airy({ hy: -15, lean: -8, f: [9, -8], b: [-4, -6], hf: [-5, -13], wa: -2.95, grip: 8, hem: 5, wide: 4, hd: [-1, -1] })]],
    a: [[.3, deep({ hy: -3, hx: 5, lean: 12, f: [14, 0], b: [-12, 0], hf: [14, 8], wa: .16, grip: 8, wide: 5, hd: [5, 5] })]], r: [[.55, deep({ hy: -3, hx: 5, lean: 12, f: [14, 0], b: [-12, 0], hf: [14, 8], wa: .16, grip: 8, wide: 2, hd: [5, 5] })]], trail: { c: [6, -24], r: 56, y: 1, a: [-2.9, .45], w: 22 } },
  obourucakSlam: drop('obourucak'),

  // --- Dýky: ruce se střídají, tělo se kroutí
  dyky1: { s: [[.6, coil({ lean: 3, hf: [0, 2], hb: [9, 1], wa: 0, wb: -.3 })]], a: [[.4, hit({ hf: [16, -1], hb: [-1, 3], wa: -.05, wb: .4 })]], trail: { d: [2, -18, 38, -19, 4] } },
  dyky2: { s: [[.6, hit({ hf: [4, 2], hb: [-2, 1], wa: -.4, wb: 0 })]], a: [[.4, hit({ hx: 4, lean: 7, hf: [-2, 3], hb: [17, 0], wa: .5, wb: 0 })]], trail: { d: [2, -20, 39, -18, 4] } },
  dyky3: { s: [[.6, hit({ hf: [-3, -6], hb: [8, 3], wa: -2.0, wb: -.2 })]], a: [[.45, hit({ hf: [14, 5], hb: [-3, 2], wa: .8, wb: .3 })]], trail: { c: [6, -18], r: 24, y: .9, a: [-1.9, .8], w: 5 } },
  dyky4: { s: [[.6, hit({ hy: -6, lean: 8, hf: [6, 8], hb: [8, 9], wa: 1.0, wb: 1.2 })]], a: [[.45, hit({ hy: -13, lean: 1, hf: [10, -10], hb: [8, -8], wa: -1.2, wb: -.9, hd: [2, -1] })]], trail: { c: [6, -19], r: 25, y: 1, a: [1.1, -1.5], w: 6 } },
  dyky5: { s: [[.7, coil({ hy: -6, lean: 1, hf: [-6, -7], hb: [-7, -4], wa: -2.4, wb: -2.7, wide: 1 })]], a: [[.4, deep({ hf: [15, 4], hb: [15, -5], wa: .6, wb: -.6 })]], trail: { c: [5, -18], r: 30, y: .8, a: [-2.0, .9], w: 7, twin: { c: [5, -18], r: 30, y: .8, a: [2.0, -.9], w: 7 } } },
  dykyDash: { s: [[.5, coil({ hy: -5, lean: 9, hf: [-5, 4], hb: [-8, 3], wa: 2.7, wb: 2.9 })]], a: [[.35, deep({ hf: [15, 1], hb: [12, 5], wa: -.2, wb: .3 })]], trail: { d: [-26, -16, 40, -16, 6] } },
  dykyAir: { s: [[.5, airy({ hf: [-2, -8], hb: [-5, -7], wa: -2.2, wb: -2.5 })]], a: [[.5, airy({ lean: 6, hf: [12, 6], hb: [9, 8], wa: .9, wb: 1.2 })]], trail: { c: [4, -18], r: 26, y: 1, a: [-2.1, 1.3], w: 6 } },
  dykyHeavy: { charge: w({ hy: -5, hx: -2, lean: 7, f: [9, 0], b: [-10, 0], hf: [2, 5], hb: [-6, 6], wa: 2.8, wb: 2.6, hd: [3, 3], hem: 2 }),
    s: [[.9, w({ hy: -3, lean: 11, f: [8, 0], b: [-10, 0], hf: [2, 6], hb: [-4, 6], wa: 2.9, wb: 2.9, hd: [4, 5], hem: -6 })]], again: true, a: null, trail: null },
  dykySlam: drop('dyky', true),

  // --- Kopí: obě ruce na násadě, tělo drží linii
  kopi1: { s: [[.7, coil({ hx: -2, lean: -2, hf: [1, 3], wa: -.05, grip: 13 })]], a: [[.35, hit({ hf: [17, 1], wa: -.02, grip: 14 })]], trail: { d: [10, -17, 68, -18, 5] } },
  kopi2: { s: [[.7, coil({ hx: -2, lean: 0, hf: [0, 4], wa: -.2, grip: 13 })]], a: [[.35, deep({ hf: [17, -3], wa: -.14, grip: 14 })]], trail: { d: [10, -17, 68, -26, 5] } },
  kopi3: { s: [[.7, coil({ hx: -2, lean: -4, hf: [-6, 4], wa: .06, wl: -.9, grip: 10, wide: 1 })]], a: [[.5, hit({ hf: [15, 3], wa: .05, wl: 1, grip: 10, wide: 2 })]], trail: { c: [2, -15], r: 58, y: .24, a: [3.0, -.1], w: 9 } },
  kopiDash: { s: [[.6, coil({ hx: -2, lean: 6, hf: [2, 5], wa: 0, grip: 13 })]], a: [[.3, deep({ hf: [17, 1], wa: 0, grip: 14 })]], trail: { d: [-24, -15, 72, -15, 7] } },
  kopiAir: { s: [[.6, airy({ hf: [1, -6], wa: .35, grip: 12 })]], a: [[.4, airy({ lean: 6, hf: [14, 3], wa: .52, grip: 13 })]], trail: { d: [4, -24, 52, 4, 6] } },
  kopiHeavy: { charge: w({ hy: -5, hx: -2, lean: 6, f: [9, 0], b: [-9, 0], hf: [8, 1], wa: 1.32, wl: .62, grip: 8, hd: [2, 3], hem: 2 }),
    s: [[.12, w({ hy: -4, lean: 7, f: [6, 0], b: [-8, 0], hf: [8, 0], wa: 1.45, wl: .6, grip: 8, hd: [2, 3] })], [.4, airy({ hy: -15, lean: 1, f: [4, 1], b: [-5, 3], hf: [7, 4], wa: 1.5, grip: 9, hem: 1 })], [.75, airy({ hy: -16, lean: -5, f: [8, -9], b: [-2, -8], hf: [-1, -11], wa: .75, grip: 12, hd: [1, 1], hem: 3, wide: 2 })], [1, airy({ hy: -16, lean: -7, f: [9, -10], b: [-1, -9], hf: [-4, -11], wa: .95, grip: 12, hd: [1, 2], hem: 3, wide: 3 })]],
    a: [[.06, airy({ hy: -13, hx: 0, lean: 9, f: [-7, -5], b: [-12, -7], hf: [12, 5], wa: 1.0, grip: 13, hd: [4, 3], hem: -5, wide: 0 })]],
    r: [[.12, w({ hy: -4, hx: 1, lean: 8, f: [9, 0], b: [-9, 0], hf: [12, 1], wa: .92, wl: .8, grip: 12, hd: [4, 5], wide: 4 })], [.55, w({ hy: -5, hx: 1, lean: 8, f: [9, 0], b: [-9, 0], hf: [12, 1], wa: .92, wl: .8, grip: 12, hd: [4, 4], wide: 1 })]], trail: { d: [-34, -76, 26, 0, 10], long: true } },
  kopiSlam: drop('kopi', true),

  // --- Sekera: hrubá síla, rány z ramen
  sekera1: { s: [[.7, coil({ lean: -5, hf: [-6, -9], hb: [7, 1], wa: -2.4 })]], a: [[.5, hit({ lean: 9, hf: [13, 7], hb: [-8, 2], wa: .7 })]], trail: { c: [4, -20], r: 32, y: 1, a: [-2.2, .8], w: 11 } },
  sekera2: { s: [[.7, coil({ hx: -2, hf: [-9, 5], hb: [6, 3], wa: .05, wl: -1, wide: 1 })]], a: [[.5, hit({ hf: [14, 3], hb: [-9, 1], wa: .03, wl: 1, wide: 2 })]], trail: { c: [2, -16], r: 40, y: .32, a: [3.1, -.2], w: 11 } },
  sekera3: { s: [[.6, tall({ hf: [-3, -12], wa: -2.6, grip: 7, lean: -6 })]], a: [[.45, deep({ hy: -5, hf: [13, 8], wa: .35, grip: 7, wide: 2 })]], r: [[.4, deep({ hy: -5, hf: [13, 8], wa: .35, grip: 7 })]], trail: { c: [5, -22], r: 37, y: 1, a: [-2.6, .7], w: 14 } },
  sekeraDash: { s: [[.5, coil({ lean: 6, hf: [-8, 4], hb: [6, 3], wa: .05, wl: -1 })]], a: [[.4, deep({ hf: [15, 2], hb: [-10, 0], wa: -.1, wl: 1 })]], trail: { c: [2, -16], r: 42, y: .35, a: [3.1, -.35], w: 12 } },
  sekeraAir: { s: [[.6, airy({ lean: -3, hf: [-4, -11], wa: -2.6, grip: 6 })]], a: [[.55, airy({ lean: 8, hf: [10, 9], wa: 1.5, grip: 6 })]], trail: { c: [2, -19], r: 35, y: 1, a: [-2.9, 1.6], w: 11 } },
  sekeraHeavy: { charge: w({ hy: -7, hx: -2, lean: -3, f: [8, 0], b: [-8, 0], hf: [-8, 4], wa: .02, wl: -1, grip: 7, hd: [0, 1], hem: 5, wide: 1 }),
    s: [[.9, w({ hy: -6, hx: -3, lean: -5, f: [8, 0], b: [-9, 0], hf: [-10, 4], wa: .02, wl: -1, grip: 7, hd: [-1, 2], hem: 6, wide: 2 })]], again: true, a: null, trail: { c: [0, -16], r: 40, y: .3, a: [3.14, -3.0], w: 11 } },
  sekeraSlam: drop('sekera'),

  // --- Kladivo: hlava táhne hrdinu za sebou
  kladivo1: { s: [[.55, coil({ hx: -3, lean: -5, hf: [-8, 5], wa: .05, wl: -1, grip: 8, wide: 1 })], [1, coil({ hx: -4, lean: -7, hf: [-10, 5], wa: .05, wl: -1, grip: 8, wide: 1 })]], a: [[.55, deep({ hf: [14, 3], wa: -.05, wl: 1, grip: 8, wide: 3 })]], r: [[.45, deep({ hf: [12, 5], wa: .2, grip: 8, lean: 11 })]], trail: { c: [2, -16], r: 40, y: .32, a: [3.1, -.2], w: 16 } },
  kladivo2: { s: [[.45, tall({ hf: [-2, -11], wa: -2.1, grip: 8, lean: -5 })], [1, tall({ hf: [-5, -12], wa: -2.9, grip: 8, lean: -8, hd: [-1, -1] })]], a: [[.5, deep({ hy: -4, hf: [13, 7], wa: .3, grip: 8, wide: 3 })]], r: [[.55, deep({ hy: -4, hf: [13, 7], wa: .3, grip: 8 })]], trail: { c: [5, -22], r: 36, y: 1, a: [-2.8, .6], w: 18 } },
  kladivoDash: { s: [[.7, coil({ lean: 5, hf: [-7, 6], wa: .1, wl: -1, grip: 8 })]], a: [[.45, deep({ hf: [15, 0], wa: -.25, wl: 1, grip: 8 })]], trail: { c: [2, -15], r: 42, y: .4, a: [3.1, -.45], w: 15 } },
  kladivoAir: { s: [[.7, airy({ lean: -5, hf: [-4, -11], wa: -2.7, grip: 8 })]], a: [[.55, airy({ lean: 9, hf: [10, 9], wa: 1.2, grip: 8, wide: 2 })]], trail: { c: [3, -20], r: 36, y: 1, a: [-2.7, 1.25], w: 15 } },
  kladivoHeavy: { charge: w({ hy: -8, hx: -2, lean: -7, f: [8, 0], b: [-7, 0], hf: [-4, -11], wa: -2.55, grip: 8, hd: [-1, 0], hem: 4, wide: 1 }),
    s: [[.45, tall({ hy: -14, hf: [-2, -13], wa: -1.75, grip: 8, lean: -5, f: [6, -2], b: [-5, 0] })], [1, tall({ hy: -14, hf: [-6, -13], wa: -3.0, grip: 8, lean: -10, f: [9, -4], b: [-6, 0], hd: [-2, -1], hem: 5, wide: 2 })]],
    a: [[.35, deep({ hy: -2, hx: 5, lean: 13, f: [13, 0], b: [-13, 0], hf: [13, 7], wa: .24, grip: 8, wide: 5, hd: [5, 6] })]], r: [[.6, deep({ hy: -2, hx: 5, lean: 13, f: [13, 0], b: [-13, 0], hf: [13, 7], wa: .24, grip: 8, wide: 2, hd: [5, 6] })]], trail: { c: [6, -23], r: 40, y: 1, a: [-3.0, .6], w: 24 } },
  kladivoSlam: drop('kladivo'),
  // --- Kosa: těžiště daleko od rukou, tělo se otáčí s ní
  kosa1: { s: [[.55, coil({ hx: -2, lean: -3, hf: [-7, 4], wa: .04, wl: -1, grip: 9, wide: 1 })], [1, coil({ hx: -3, lean: -5, hf: [-9, 4], wa: .04, wl: -1, grip: 9, wide: 1 })]], a: [[.55, deep({ hy: -7, hf: [15, 4], wa: .05, wl: 1, grip: 9, wide: 2 })]], r: [[.4, hit({ hf: [12, 6], wa: .35, grip: 9 })]], trail: { c: [3, -14], r: 56, y: .24, a: [3.1, -.15], w: 9 } },
  kosa2: { s: [[.7, hit({ lean: 8, hf: [6, 9], wa: .9, grip: 9 })]], a: [[.5, tall({ hf: [6, -10], wa: -1.75, grip: 9, hd: [1, -1], wide: 2 })]], r: [[.4, tall({ hf: [4, -10], wa: -2.0, grip: 9 })]], trail: { c: [3, -18], r: 50, y: 1, a: [.9, -1.8], w: 9 } },
  kosa3: { s: [[.4, coil({ hx: -2, lean: -2, hf: [-6, 0], wa: -.1, wl: -1, grip: 9, wide: 1 })], [1, coil({ hy: -5, hx: -4, lean: -7, hf: [-11, 3], wa: .02, wl: -1, grip: 9, wide: 2, hd: [-1, 2] })]], a: [[.35, deep({ hf: [15, 2], wa: .02, wl: 1, grip: 9, wide: 4 })], [1, w({ hy: -7, lean: 1, f: [9, 0], b: [-9, 0], hf: [-8, 3], wa: .06, wl: -1, grip: 9, wide: 4, hem: 6 })]], r: [[.4, w({ hy: -7, lean: 1, f: [9, 0], b: [-9, 0], hf: [-8, 3], wa: .06, wl: -1, grip: 9, wide: 1 })]], trail: { c: [2, -16], r: 58, y: .3, a: [3.1, -2.7], w: 12 } },
  kosaDash: { s: [[.5, coil({ lean: 6, hf: [-7, 5], wa: .15, wl: -1, grip: 9 })]], a: [[.35, deep({ hf: [16, 3], wa: .1, wl: 1, grip: 9 })]], trail: { c: [2, -12], r: 58, y: .26, a: [3.0, -.3], w: 10 } },
  kosaAir: { s: [[.6, airy({ lean: -4, hf: [-4, -11], wa: -2.6, grip: 8 })]], a: [[.55, airy({ lean: 8, hf: [11, 8], wa: 1.3, grip: 8, wide: 2 })]], trail: { c: [3, -19], r: 48, y: 1, a: [-2.8, 1.4], w: 10 } },
  kosaHeavy: { charge: w({ hy: -7, hx: -3, lean: -5, f: [10, 0], b: [-9, 0], hf: [-8, -6], wa: -2.75, grip: 9, hd: [0, 1], hem: 4, wide: 1 }),
    s: [[.8, w({ hy: -6, hx: -4, lean: -8, f: [11, 0], b: [-10, 0], hf: [-9, -9], wa: -2.9, grip: 9, hd: [-1, 0], hem: 6, wide: 2 })]], reap: true, a: null, r: [[.45, deep({ hy: -6, hf: [-7, 3], lean: 0, wa: .05, wl: -1, grip: 9, wide: 3 })]], trail: { d: [0, -8, 96, -10, 9] } },
  kosaSlam: drop('kosa'),

  // --- Naučené od učitelů (core/data/schools.js). blows = [nápřah, zásah] každé rány, trails = stopa každé rány
  mecKonec: { s: [[.7, coil({ hf: [-6, -10], hb: [6, 2], wa: -2.4, lean: -5 })]], a: null,
    blows: [[coil({ hf: [-6, -10], wa: -2.4 }), deep({ hf: [14, 8], hb: [-9, 0], wa: .75 })], [hit({ hy: -6, lean: 9, hf: [-4, 9], hb: [7, 3], wa: 2.3 }), deep({ hy: -9, lean: 5, hf: [16, -8], hb: [-10, 3], wa: -.75, wide: 2 })]],
    trails: [{ c: [6, -21], r: 36, y: 1, a: [-2.3, .85], w: 10 }, { c: [6, -21], r: 38, y: 1, a: [2.3, -.85], w: 13 }] },
  mecUskok: { s: [[.6, coil({ hy: -6, lean: 7, hf: [-9, 4], hb: [6, 4], wa: .05, wl: -1 })]], a: [[.45, w({ hy: -7, hx: 2, lean: 2, f: [9, 0], b: [-9, 0], hf: [15, 1], hb: [-9, -1], wa: .02, wl: 1, hem: -8, wide: 4 })], [1, w({ hy: -7, lean: -1, f: [9, 0], b: [-9, 0], hf: [-12, 3], hb: [8, 0], wa: .02, wl: -1, hem: 7, wide: 4 })]],
    trail: { c: [0, -16], r: 40, y: .28, a: [3.14, -3.0], w: 9 } },
  katanaKonec: { s: [[1, coil({ hy: -5, hx: -4, lean: 10, hf: [0, 8], hb: [-4, 7], in: 1, sa: 3.2, f: [11, 0], b: [-11, 0], hd: [3, 3] })]], a: null, r: [[.35, deep({ hy: -7, hx: 6, hf: [16, 1], hb: [-6, 6], wa: .3 })], [.75, w({ hf: [3, 8], hb: [-3, 7], in: 1, sa: 2.9 })]],
    blows: [[coil({ hy: -6, lean: 9, hf: [0, 8], hb: [-4, 7], wa: 2.2 }), deep({ hf: [15, -7], hb: [-6, 6], wa: -.8 })], [hit({ hf: [4, -11], hb: [-6, 6], wa: -2.2 }), deep({ hf: [14, 7], hb: [-6, 6], wa: .7 })], [coil({ lean: 8, hf: [-5, 3], hb: [5, 4], wa: .03, wl: -1 }), deep({ hy: -6, hx: 7, hf: [18, -2], hb: [-9, 5], wa: 0, wide: 2 })]],
    trails: [{ c: [6, -19], r: 36, y: 1, a: [1.6, -.9], w: 5 }, { c: [6, -20], r: 36, y: 1, a: [-1.9, .8], w: 5 }, { d: [-20, -18, 66, -18, 7] }] },
  katanaUskok: { s: [[.5, coil({ hy: -3, lean: 11, hf: [1, 8], hb: [-4, 8], in: 1, sa: 3.2, f: [12, 0], b: [-12, 0], hd: [4, 4] })]], a: [[.35, deep({ hy: -3, hx: 6, lean: 12, hf: [17, 7], hb: [-8, 5], wa: .06, f: [16, 0], b: [-13, 0], hd: [5, 4] })]], r: [[.4, deep({ hy: -4, hx: 5, lean: 10, hf: [15, 5], wa: -.4 })]], trail: { d: [-34, -7, 60, -7, 6] } },
  obourucakKonec: { s: [[.5, coil({ hy: -7, hx: -4, lean: -6, hf: [-9, 1], wa: -.12, wl: -1, grip: 8, wide: 2 })], [1, coil({ hy: -5, hx: -5, lean: -9, hf: [-11, 1], wa: -.12, wl: -1, grip: 8, wide: 2, hd: [-2, 2] })]], a: [[.45, deep({ hy: -5, hx: 7, hf: [16, 0], wa: -.08, wl: 1, grip: 8, wide: 5 })]], r: [[.5, deep({ hy: -6, hf: [14, -2], wa: -.4, grip: 8, wide: 2 })]], trail: { c: [4, -20], r: 55, y: .22, a: [3.1, -.2], w: 22 } },
  obourucakUskok: { s: [[1, coil({ hy: -5, lean: 11, hf: [-6, 8], wa: 2.9, grip: 8, wide: 1, hd: [3, 3] })]], a: [[.5, tall({ hy: -13, hx: 4, hf: [9, -11], wa: -1.35, grip: 8, wide: 4, hd: [1, -2] })]], r: [[.45, tall({ hf: [5, -11], wa: -1.7, grip: 8 })]], trail: { c: [5, -20], r: 52, y: 1, a: [2.6, -1.4], w: 18 } },
  dykyKonec: { s: [[.8, coil({ hy: -6, lean: 4, hf: [3, -10], hb: [-1, -8], wa: -1.9, wb: 1.9, wide: 2 })]], a: [[.4, deep({ hf: [16, 3], hb: [16, -3], wa: .5, wb: -.5 })]], r: [[.6, airy({ hy: -13, lean: -6, f: [10, -5], b: [2, -7], hf: [9, -2], hb: [5, 0], wa: -.6, wb: -.2, hem: 7 })]],
    trail: { c: [8, -18], r: 27, y: 1, a: [-1.7, .55], w: 7, twin: { c: [8, -18], r: 27, y: 1, a: [1.7, -.55], w: 7 } } },
  dykyUskok: { s: [[1, coil({ hy: -4, lean: 10, hf: [-6, 4], hb: [-8, 3], wa: 2.7, wb: 2.9 })]], a: null,
    blows: [[coil({ lean: 9, hf: [-4, 5], hb: [2, 4], wa: 2.6, wb: 1.4 }), deep({ hf: [16, -5], hb: [-3, 3], wa: -.6, wb: 1.8 })], [hit({ hf: [8, -6], hb: [-4, 4], wa: -1.4, wb: 2.4 }), deep({ hf: [-2, 4], hb: [17, 0], wa: 1.6, wb: 0 })], [hit({ hf: [-2, -9], hb: [-4, -8], wa: -2.2, wb: -2.3 }), deep({ hf: [15, 6], hb: [13, 8], wa: .8, wb: 1 })]],
    trails: [{ c: [6, -17], r: 26, y: 1, a: [1.2, -.9], w: 5 }, { d: [0, -18, 42, -18, 5] }, { c: [6, -19], r: 28, y: 1, a: [-1.8, .95], w: 6 }] },
  kopiKonec: { s: [[1, coil({ hy: -5, hx: -3, lean: 4, hf: [-5, 8], wa: .16, wl: -.9, grip: 10, wide: 1, hd: [2, 3] })]], a: [[.45, deep({ hy: -3, hf: [15, 9], wa: .1, wl: 1, grip: 10, wide: 3, hd: [4, 4] })]], r: [[.4, deep({ hy: -4, hf: [13, 7], wa: -.1, grip: 11 })]], trail: { c: [2, -5], r: 60, y: .12, a: [3.0, -.05], w: 9 } },
  kopiUskok: { s: [[1, coil({ hx: -3, lean: 9, hf: [-3, 5], wa: -.02, grip: 13, f: [12, 0], b: [-12, 0] })]], a: [[.25, deep({ hx: 8, lean: 11, hf: [18, 0], wa: -.02, grip: 14, f: [17, 0], b: [-14, 0] })]], trail: { d: [-40, -17, 80, -17, 8] } },
  sekeraKonec: { s: [[.7, tall({ hf: [-1, -12], wa: -2.4, grip: 6, lean: -4 })]], a: [[.35, deep({ hf: [17, 3], wa: .35, grip: 6 })], [1, coil({ hy: -5, hx: -5, lean: -8, f: [12, 0], b: [-8, 0], hf: [1, 3], wa: .15, grip: 6, hd: [-1, 2] })]], r: [[.4, coil({ hx: -3, lean: -5, hf: [-3, 2], wa: -.4, grip: 6 })]], trail: { c: [6, -20], r: 38, y: 1, a: [-2.3, .5], w: 11 } },
  sekeraUskok: { s: [[1, tall({ hy: -14, hf: [-4, -13], wa: -2.8, grip: 7, lean: 2, f: [9, -4], b: [-9, 0], hem: -4 })]], a: [[.4, deep({ hy: -4, hx: 6, lean: 12, hf: [14, 9], wa: .5, grip: 7, wide: 3 })]], r: [[.4, deep({ hy: -4, hx: 5, lean: 11, hf: [13, 9], wa: .5, grip: 7 })]], trail: { c: [7, -23], r: 40, y: 1, a: [-2.7, .75], w: 15 } },
  kladivoKonec: { s: [[1, coil({ hy: -4, hx: -3, lean: 8, hf: [-7, 9], wa: 2.7, grip: 8, wide: 1, hd: [2, 4] })]], a: [[.5, tall({ hy: -14, hx: 5, lean: -4, hf: [9, -13], wa: -1.3, grip: 8, wide: 4, hd: [1, -3] })]], r: [[.5, tall({ hf: [4, -13], wa: -1.9, grip: 8, lean: -6 })]], trail: { c: [5, -22], r: 42, y: 1, a: [2.5, -1.4], w: 19 } },
  kladivoUskok: { s: [[1, coil({ hy: -5, lean: 11, hf: [-8, 7], wa: .1, wl: -1, grip: 8 })]], a: [[.45, deep({ hy: -4, hx: 6, hf: [15, 7], wa: .12, wl: 1, grip: 8, wide: 3 })]], r: [[.5, deep({ hy: -5, hf: [13, 5], wa: -.3, grip: 8 })]], trail: { c: [2, -8], r: 43, y: .2, a: [3.1, -.1], w: 14 } },
  kosaKonec: { s: [[1, coil({ hy: -4, hx: -3, lean: 5, hf: [-10, 7], wa: .12, wl: -1, grip: 9, wide: 2, hd: [1, 3] })]], a: [[.4, deep({ hy: -4, hf: [15, 7], wa: .12, wl: 1, grip: 9, wide: 5 })], [1, w({ hy: -9, lean: -3, f: [9, 0], b: [-9, 0], hf: [-9, -2], wa: -.35, wl: -1, grip: 9, wide: 5, hem: 8 })]], r: [[.45, tall({ hf: [-3, -8], wa: -2.3, grip: 9 })]], trail: { c: [0, -9], r: 58, y: .18, a: [3.14, -3.0], w: 12 } },
  kosaUskok: { s: [[1, coil({ hy: -5, lean: 9, hf: [6, 2], wa: -.5, grip: 9 })]], a: [[.3, deep({ hf: [18, 3], wa: .08, wl: 1, grip: 9, wide: 2 })], [1, coil({ hy: -5, hx: -5, lean: -8, f: [12, 0], b: [-9, 0], hf: [-3, 3], wa: .1, wl: 1, grip: 9, hd: [-1, 2] })]], trail: { d: [76, -14, 6, -12, 9] } },
};
export const ARM_MOVES = A;
/** Údery z několika ran nemají jednu pózu zásahu, každá rána má svou. */
const many = m => Boolean(m.again || m.reap || m.blows);

const FLURRY = [['hf', 1, 0], ['hb', -4, 0], ['hf', 5, .3], ['hb', 0, -.3]];
/** Údery z několika ran: každá rána má vlastní pózu podle pořadí. */
function repeated(v, phase, k) {
  const n = (v.hit ?? 1) - 1, { blows } = A[v.anim];
  if (blows) { const [wind, strike] = blows[n % blows.length]; return phase === 'active' ? blend(wind, strike, out(k * 3)) : blend(blows[(n + blows.length - 1) % blows.length][1], wind, out(k * 1.6)); }
  if (v.anim === 'kosaHeavy') { // hod ostří vpřed, škubnutí zpátky, otočka přes všechny, které přitáhla
    const cast = deep({ hy: -5, hx: 6, lean: 10, hf: [17, 3], wa: .12, wl: 1, grip: 9, wide: 3 }), yank = coil({ hy: -5, hx: -5, lean: -9, hf: [-3, 2], wa: .22, wl: 1, grip: 9, wide: 1, f: [12, 0], b: [-9, 0], hd: [-1, 2] }), wide = deep({ hy: -6, hf: [15, 2], wa: .02, wl: 1, grip: 9, wide: 5 }), past = w({ hy: -6, lean: 0, f: [10, 0], b: [-10, 0], hf: [-7, 3], wa: .05, wl: -1, grip: 9, wide: 4, hem: 8 });
    return n === 0 ? cast : phase === 'active' ? k < .5 ? blend(yank, wide, out(k * 2)) : blend(wide, past, smooth(k * 2 - 1)) : blend(cast, yank, out(k * 1.6));
  }
  if (v.anim === 'dykyHeavy') {
    const [hand, y, tilt] = FLURRY[n % 4], front = hand === 'hf', other = front ? 'hb' : 'hf', go = phase === 'active' ? 1 : 0, lean = 6 + (n & 1) * 3;
    return go ? deep({ lean, [hand]: [17, y], [other]: [0, 2], wa: front ? tilt : .5, wb: front ? .5 : tilt }) : hit({ lean, [hand]: [2, y + 2], [other]: [13, 0], wa: 0, wb: 0 });
  }
  const at = PI + (phase === 'active' ? .12 + k * .88 : k * .12) * TAU, c = Math.cos(at), s = Math.sin(at);           // otočka: ruka i sekera obíhají tělo
  return w({ hy: -7, hx: c, lean: 2 + c * 2, f: [8, 0], b: [-8, 0], hf: [c * 12, 4 + s * 2], wa: s * .1, wl: Math.abs(c) < .2 ? .2 * (c < 0 ? -1 : 1) : c, grip: 7, hem: -s * 7, wide: 4, hd: [c * 2, 1] });
}

const track = (list, k, from, sharp) => { // průchod seznamem póz
  let last = from, t0 = 0;
  for (const [t, q] of list) { if (k <= t) { const u = t > t0 ? (k - t0) / (t - t0) : 1; return last ? blend(last, q, sharp ? out(u) : smooth(u)) : q; } last = q; t0 = t; }
  return last;
};
const hold = (kind, name, body) => ({ ...BASE, ...body, out: 1, ...HOLD[kind][name] });
const twelfth = v => Math.floor((v % 1 + 1) % 1 * 12) / 12;

/** Postoj mezi údery. */
function stance(v, kind) {
  const t = v.t || 0, k = v.progress || 0;
  switch (v.anim) {
    case 'sit': return { ...hold(kind, 'idle', P.sit(t)), hidden: 1 };
    case 'walk': { const s = P.walk(twelfth((v.stride || 0) / 21.4)); return hold(kind, v.fight ? 'ready' : 'idle', { ...s, hy: s.hy + (v.fight ? 1 : 0) }); }
    case 'run': { const s = P.run(twelfth((v.stride || 0) / 45)), q = hold(kind, 'run', s), pump = Math.sin((v.stride || 0) / 45 * TAU); q.wa += pump * (q.grip ? .06 : .16); if (kind === 'katana') { q.hf = [2, 8]; q.hb = [-3 + pump, 7]; } return q; }
    case 'skid': return hold(kind, 'ready', P.skid());
    case 'jump': return hold(kind, 'air', P.up());
    case 'fall': return hold(kind, 'air', P.down());
    case 'land': return hold(kind, v.fight ? 'ready' : 'idle', P.land());
    case 'dodge': case 'airDodge': return hold(kind, 'dodge', P.dodge(k));
    case 'guard': return hold(kind, 'guard', P.guard());
    case 'parry': { const q = hold(kind, 'guard', P.parry()); q.hf = [q.hf[0] + 3, q.hf[1] - 4]; q.wa += .3; return q; }
    case 'hurt': return { ...hold(kind, 'air', P.hurt()), in: 0, grip: 0 };
    case 'guardBreak': case 'stagger': return { ...hold(kind, 'idle', P.dizzy(t)), in: kind === 'katana' ? 1 : 0 };
    case 'dead': return { ...hold(kind, 'idle', P.hurt()), hidden: 1 };
  }
  if (!v.fight) { const s = P.idle(Math.floor(t * 8) / 8); return hold(kind, 'idle', kind === 'katana' ? { ...s, hf: [3, 8] } : s); }
  const s = P.ready(Math.floor(t * 12) / 12), q = hold(kind, 'ready', s); q.hy = (HOLD[kind].ready.hy ?? s.hy) + (Math.sin(t * 5.2) > 0 ? .8 : 0); q.wa += Math.sin(t * 2.6) * .05; return q;
}

/** Póza hrdiny se zbraní podle stavu z jádra. */
export function armPose(v) {
  const kind = v.weapon.druh, m = A[v.anim], k = v.progress || 0;
  if (v.anim === 'charge') { const q = A[`${kind}Heavy`].charge, c = v.charge ?? 0, j = c >= 1 ? Math.sin((v.t || 0) * 70) * .7 : 0; return { ...blend(stance({ ...v, anim: 'idle', fight: true }, kind), q, out(.35 + c)), hx: q.hx * Math.min(1, .4 + c) + j }; }
  if (!m || !v.phase) return stance(v, kind);
  const fight = { ...v, anim: v.onGround === false ? 'fall' : 'idle', fight: true };
  if (many(m) && (v.phase === 'active' || v.phase === 'startup' && (v.hit ?? 1) > 1)) return repeated(v, v.phase, k);
  if (v.phase === 'startup') { // skoky trvají, dokud je hrdina ve vzduchu
    const u = v.anim === 'obourucakHeavy' ? (v.leapt ? .3 + Math.min(.7, clamp((v.vy + 290) / 580, 0, 1) * .7) : k * .22) : k;
    return track(m.s, u, m.charge ?? null, true);
  }
  const last = many(m) ? repeated(v, 'active', 1) : m.s.at(-1)[1];
  if (v.phase === 'active') return track(m.a, k, last, true);
  const from = many(m) ? last : m.a.at(-1)[1], tail = m.r ?? [], end = tail.at(-1)?.[0] ?? .3, settle = tail.at(-1)?.[1] ?? from;
  return k <= end ? track(tail.length ? tail : [[.3, from]], k, from) : blend(settle, stance(fight, kind), smooth((k - end) / (1 - end)));
}
/** Póza dotyku pro zásahovou pauzu. */
export const armContact = v => { const m = A[v.anim]; return !m ? null : many(m) ? repeated(v, 'active', v.anim !== 'dykyHeavy' && !m.blows ? .5 : 1) : m.a[0][1]; };
/** Stopa úderu; několikaranné mají pro každou ránu jinou. */
export const armTrail = v => A[v.anim]?.trails ? A[v.anim].trails[((v.hit ?? 1) - 1) % A[v.anim].trails.length] : v.anim === 'dykyHeavy' ? { d: [[2, -19, 42, -21, 5], [2, -23, 42, -24, 5], [0, -12, 42, -19, 5], [0, -25, 42, -18, 5]][((v.hit ?? 1) - 1) % 4] } : v.anim === 'kosaHeavy' && (v.hit ?? 1) > 1 ? { c: [2, -15], r: 58, y: .3, a: [3.1, -2.7], w: 15 } : A[v.anim]?.trail ?? null;
export const heldBehind = q => q.wl < 0 || Math.abs(q.wa) > 2;
