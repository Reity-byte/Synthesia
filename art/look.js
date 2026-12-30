// Vzhled hrdiny: co se dá zvolit v editoru a jak se to promítne do kresby. Texty jsou v ui/src/strings.cs.js.
// Vzhled = { form, hair, hairColor, skin, face, eyes, cloth, height, build }. Výchozí je původní hrdina, pixel po pixelu.
import { C } from './palette.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, V5, W1, W2, W3, W4, W5, S1, S2, S3, S4, B1, B2, B3, B4, B5, A1, A2, A3 } = C;

// Hlavy se kreslí 15 px široké, obličej je vždy na stejném místě (oči ve sloupcích 7 a 11).
// H h w vlasy světlé, tmavé, pramen | S s d kůže světlá, stín, tma | e oko, i spodek oka
const FACE = [
  '...............', '...............',
  '.....sSSSS.....',
  '...sSSSSSSSS...',
  '..sSSSSSSSSSS..',
  '..sSSSSSSSSSS..',
  '..ssSSSSSSSSS..',
  '..ssSSSSSSSSS..',
  '..sssSSeSSSeS..',
  '..ssdsSiSSSiS..',
  '...sdsSSSSSSs..',
  '....sssSSSs....',
  '......sss......'];
/** Vrch hlavy (. = prosvítá FACE) a volné prameny za krkem: [x, y, dx, dy, tloušťka, barva]. dx vlaje, dy padá. */
export const HAIR = {
  rozcuch: { top: [
    '.....H..hh.....', '..h.hHHhhhh.h..', '..hhHHwwhhhhh..', '.hhHHwwhhhhhhh.', 'hhhHhwwhhhhhhh.', '.hhhhwhhhhshhh.', 'hhhhhwhhhSshsh.',
    '.hhhhhhsSSsSSh.', '.hhhhsSeSSSeS..', '..hhssSiSSSiS..', '...hhsSSSSSSs..', '....hssSSSs....', '......sss......'], tail: 'volne' },
  kratke: { top: [
    '...............', '....hHHhhhh....', '..hhHHwhhhhhh..', '.hhHHwwhhhhhhh.', '.hhHhwhhhhhhhh.', '.hhhhwhhhhhhhh.', '.hhhhhhhhhh.hh.', '.hhhhhh..h...h.', '..hhhd.........', '...hd..........'] },
  podholene: { top: [
    '......HHhhhh...', '...hHHHwwhhhhh.', '..hHHHwwhhhhhhh', '..hHHwwhhhhhhhh', '..hhHwhhhhhhhhh', '..dddddhh..hhh.', '..ddddd.....hh.', '..dddd......h..', '..dddd.........', '...d...........'] },
  jezek: { top: [
    '.h...H...h.....', '.hh.hHh.hh..h..', 'h.hhHHhhhhhhh..', 'hhhHHwwhhhhhh.h', '.hhHwwhhhhhhhh.', 'hhhhwhhhhhhhhh.', '.hhhhhhhhhhhhh.', 'hhhhhhh.hh..hh.', '.hhhhh..h......', '..hhhd.........', '..h............'], up: 2 },
  cop: { top: [
    '...............', '....hHHhhhh....', '..hhHHHhhhhhh..', '.hhHHwwhhhhhhh.', '.hhHwwhhhhhhhh.', '.hhhwhhhhhhhhh.', '.hhhhhhhhh..hh.', '.hhhhhhh.....h.', '..hhhh.......h.', '..hhhd.........', '...hd..........'], tail: 'cop' },
  dlouhe: { top: [
    '.....hhhh......', '...hHHHhhhhh...', '..hHHHwwhhhhh..', '.hhHHwwhhhhhhh.', '.hhHwwhhhhhhhh.', '.hhhwhhhhhhhhh.', '.hhhwhhhhh.hhh.', '.hhhwhhhh...hh.', '.hhhwhh......h.', '.hhhwh.......h.', '.hhhhh.........', '.hhhhh.........', '.hhhh..........'], tail: 'dlouhe' },
  drdol: { top: [
    '...............', '....hHHhhhh....', '..hhHHHhhhhhh..', '.hhHHwwhhhhhhh.', '.hhHwwhhhhhhhh.', '.hhhwhhhhhhhhh.', '.hhhhhhhh....h.', '.hhhhhh........', '..hhhd.........', '...hd..........'], bun: true },
  hole: { top: [] },
};
export const HAIR_COLOR = { // stín, světlo, pramen
  svestka: [P3, P4, B4], uhel: [P2, P3, B3], kastan: [W2, W3, W5], rez: [S1, S2, S4], slama: [W4, W5, B5], popel: [B1, B2, B5], snih: [B3, B4, B5], modra: [A1, A2, B4],
};
export const SKIN = { // tma, stín, světlo
  svetla: [S2, S3, S4], osmahla: [S1, S2, S3], olivova: [W2, W3, W4], medena: [W2, W3, S2], tmava: [W1, W2, W3],
};
export const EYES = { tmave: P1, modre: A2, zelene: V3, jantar: W3, sede: B1 };
export const CLOTH = { // stín, látka, lem, záplata, její nit
  pytlovina: [B2, B3, B4, W3, W4], bridlice: [V1, V2, V3, B2, B3], mech: [V2, V3, V4, W3, W4], modrina: [P3, A1, A2, B2, B3], hlina: [W2, W3, W4, V3, V4], svestka: [P3, P4, P5, W4, W5],
};
export const FACES = ['cista', 'rasy', 'pihy', 'jizva', 'strniste', 'vousy', 'paska'];

/** Vousy, jizvy a podobně, přes hotovou hlavu. x, y = levý horní roh hlavy. */
export function drawFace(b, id, x, y, { skin: [dark, mid], hair: [h0, h1] }) {
  const p = (c, ...at) => { for (const [i, j] of at) b.px(x + i, y + j, c); };
  switch (id) {
    case 'rasy': return p(P1, [6, 7], [12, 7]);
    case 'pihy': return p(mid, [5, 9], [6, 10], [9, 9], [11, 10]);
    case 'jizva': return p(dark, [8, 7], [6, 9], [6, 10], [5, 11]);
    case 'strniste': return p(dark, [5, 10], [7, 11], [9, 11], [6, 12], [8, 12], [11, 10]);
    case 'vousy': p(h0, [4, 9], [4, 10], [5, 10], [5, 11], [6, 11], [6, 12], [7, 12], [8, 12], [7, 13], [8, 13], [11, 10], [10, 11], [9, 12]); return p(h1, [7, 10], [8, 10], [9, 10], [10, 10], [7, 11], [9, 11]);
    case 'paska': for (let i = 2; i < 13; i++) b.px(x + i, y + 8 - Math.round((i - 2) * .3), P1); return p(P1, [10, 7], [11, 7], [12, 7], [11, 8], [12, 8], [11, 9], [12, 9], [10, 8]);
  }
}
/** Kyrys přes hadr. s = ramena, h = boky. */
export function drawPlate(b, [d, s, m, l], [sx, sy], [hx, hy], bw, tvar) {
  const w = 5 + bw * .8; b.poly([[sx - w, sy], [sx + w, sy], [sx + w, sy + 4], [hx + w - .5, hy], [hx - w + 1, hy], [sx - w, sy + 4]], m); b.poly([[sx - w, sy], [sx - 1, sy], [hx - 1, hy], [hx - w + 1, hy], [sx - w, sy + 4]], s);
  b.line(sx + 1, sy + 1, sx + w - 1, sy + 1, l); b.line(sx + 2, sy + 1, hx + 1, hy - 1, l); b.line(hx - w + 1, hy - 1, hx + w - 1, hy - 1, d); b.line(hx - w + 2, hy - 4, hx + w - 1, hy - 4, d);
  if (tvar === 'supiny') for (let y = Math.round(sy) + 3; y < hy - 1; y++) for (let x = Math.ceil(hx - w + 2); x < hx + w - 1; x++) if ((y & 1) === 0) b.px(x, y, (x + (y >> 1 & 1) * 2) % 3 === 0 ? d : x > hx ? l : m); else if (x > hx) b.px(x, y, m);      // řady šupin místo hladkého plátu
  b.disc(sx - w, sy + 1, 2.4, s); b.disc(sx + w, sy + 1, 2.6, m); b.px(sx + w, sy, l); b.px(sx + w + 1, sy, l); b.px(sx - w - 1, sy, m);
}
/** Přilba s otevřeným obličejem. x, y = levý horní roh hlavy. */
export function drawHelm(b, [d, s, m, l], plume, x, y, sw = 0, tvar = null) {
  if (plume) for (let i = 0; i < 12; i++) { const X = x + 7 - i, Y = y - 2 + i * i * .07 + Math.sin(i * .5) * .6 + Math.abs(sw) * i * .02; b.rect(X + sw * i * .05, Y, 2, 3 - i * .12, i % 3 ? plume[2] : plume[1]); b.px(X + sw * i * .05, Y, plume[3]); }
  b.stamp(['.....mmmmm.....', '...smmllmmmm...', '..ssmllmmmmmm..', '.sssmlmmmmmmmm.', '.sssmlmmmmmmmm.', '.sssmmmmmmmmmm.', '.dddddddddddddd', '.sssm....m.....', '.sssm....m.....', '.sssm..........', '..ssm..........', '...ds..........'], x, y - 1, { d, s, m, l });
  if (tvar === 'rohy') { b.limb(x + 3, y + 3, x - 1, y + 1, 1.8, 1.4, W5); b.limb(x - 1, y + 1, x - 2, y - 5, 1.4, .6, B3); b.limb(x + 11, y + 2, x + 14, y, 1.8, 1.4, B3); b.limb(x + 14, y, x + 14, y - 6, 1.4, .6, B4); b.px(x + 14, y - 7, B5); b.px(x - 2, y - 6, B4); }
}
/** Volné vlasy za krkem. sw = vlání do strany, up = nadzvednutí při pádu. */
export function drawTail(b, kind, [x, y], sw, up, [h0, h1, w]) {
  if (kind === 'volne') {
    b.limb(x + 3, y + 6, x - .5 + sw * .55, y + 12 - up, 1.7, .7, h0); b.limb(x + 4, y + 5, x + .5 + sw * .7, y + 9.5 - up * 1.2, 1.2, .6, h1); b.line(x + 3, y + 8, x + 1 + sw * .5, y + 12 - up, w);
  } else if (kind === 'cop') {
    const m = [x - 1 + sw * .4, y + 11 - up * .8], e = [x + sw * 1.05, y + 18 - up * 1.5];
    b.limb(x + 2, y + 5, ...m, 1.8, 2.1, h0); b.limb(...m, ...e, 2.1, .8, h0); b.line(x + 1, y + 6, ...m, h1); b.line(m[0], m[1], (m[0] + e[0]) / 2, (m[1] + e[1]) / 2, w);
  } else if (kind === 'dlouhe') {
    const e = [x + 1 + sw * .9, y + 21 - up * 1.4];
    b.limb(x + 4, y + 8, x + 2.5 + sw * .4, y + 15 - up * .7, 2.8, 2.8, h0); b.limb(x + 2.5 + sw * .4, y + 15 - up * .7, ...e, 2.8, 1, h0); b.line(x + 3, y + 9, e[0], e[1] - 2, h1); b.line(x + 5, y + 10, x + 3 + sw * .6, y + 18 - up, w);
  }
}
export const headOf = id => HEADS[id];
const HEADS = Object.fromEntries(Object.entries(HAIR).map(([id, { top, up = 0 }]) => { // vlasy položené na obličej, jednou provždy
  const rows = Math.max(FACE.length + up, top.length), out = [];
  for (let j = 0; j < rows; j++) { const f = FACE[j - up] ?? '', t = top[j] ?? ''; out.push([...'x'.repeat(15)].map((_, i) => t[i] && t[i] !== '.' ? t[i] : id === 'rozcuch' ? '.' : f[i] ?? '.').join('')); }
  return [id, { rows: out, up }];
}));

export const LOOK = { form: ['on', 'ona'], hair: Object.keys(HAIR), hairColor: Object.keys(HAIR_COLOR), skin: Object.keys(SKIN), face: FACES, eyes: Object.keys(EYES), cloth: Object.keys(CLOTH), height: [-1, 0, 1], build: [-1, 0, 1] };
export const DEFAULT = Object.freeze({ form: 'on', hair: 'rozcuch', hairColor: 'svestka', skin: 'osmahla', face: 'cista', eyes: 'tmave', cloth: 'pytlovina', height: 0, build: 0 });

/** Z uložené hry může přijít cokoli: co neznáme, nahradí výchozí. */
export function asLook(v) {
  const look = { ...DEFAULT };
  for (const k in LOOK) if (LOOK[k].includes(v?.[k])) look[k] = v[k];
  return look;
}
export const randomLook = (rnd = Math.random) => Object.fromEntries(Object.entries(LOOK).map(([k, list]) => [k, list[Math.floor(rnd() * list.length)]]));

/** Míry těla v pixelech. height a build jsou plynulá čísla (editor nabízí -1..1), takže je výcvik může časem posouvat, asi do 2. */
export const bodyOf = ({ height, build }) => ({ leg: height * 1.5, torso: height, arm: height * .5, wide: build, thick: build * .35 });

export const PEAK = 2;                                      // výš už kresba nesahá
let worn = DEFAULT, from = null, grown = '', clad = null;
/** Obleče hrdinu všude, kde se kreslí. Volá se klidně každý snímek. Druhé číslo je, co k vybrané podobě přidal výcvik. */
export function wear(look, { vyska = 0, svaly = 0 } = {}, armor = null) {
  const key = `${vyska} ${svaly}`; if (look === from && key === grown && armor === clad) return;
  from = look; grown = key; clad = armor; worn = asLook(look);
  if (vyska || svaly) worn = { ...worn, height: Math.min(PEAK, worn.height + vyska), build: Math.min(PEAK, worn.build + svaly), muscle: svaly };
  if (armor) worn = { ...worn, armor };                     // zbroj: { telo, plast, hlava, chochol }, každé čtyři tóny nebo null
}
export const current = () => worn;
/** Něco nakreslí v cizí podobě: lidé cechu mají stejnou kostru i zbraně jako hrdina. Podoba hrdiny se vždycky vrátí. */
export function dressed(look, fn) { const mine = worn; worn = look; try { return fn(); } finally { worn = mine; } }

/** Tvar podle hrdiny: 'Umřel{|a} jsem.', '{Mokrej|Mokrá}'. Vlevo on, vpravo ona. Text bez závorek vrátí beze změny. */
export const inForm = (text, form = worn.form) => text.replace(/\{([^{|}]*)\|([^{|}]*)\}/g, form === 'ona' ? '$2' : '$1');
