// Zbraně: jak vypadají v ruce i v menu. Předloha leží vodorovně (hrot vpravo), otáčí se vzorkováním, takže drží tvar v každém úhlu.
// Barvy dílů, aury a jejich síla jsou tabulky: nový materiál = nový řádek.
import { C } from './palette.js';
import { Pix } from './pix.js';
const { P1, P2, P3, P4, P5, S1, S2, S3, V1, V2, V3, V4, V5, V6, W1, W2, W3, W4, W5, S4, B1, B2, B3, B4, B5, F1, F2, F3, F4, A1, A2, A3, A4, D1, D2, R1, R2, R3 } = C;

/** [stín, tělo, světlo, ostří] */
export const METAL = {
  zelezo: [B1, B2, B3, B4], ocel: [A1, A2, A3, A4], med: [W2, W3, W4, W5], stribro: [B2, B3, B4, B5], zlato: [W3, W4, F3, F4],
  cerny: [P2, P3, P4, A2], kostena: [W4, S4, B4, B5],
  kalena: [P3, B1, B2, A4], zvonovina: [W2, W4, W5, F4], damasek: [P3, B1, B3, A4], svecene: [B2, B4, B5, F4], ruzove: [P5, D1, D2, B5], zla: [P1, S1, P5, D1],
  cin: [P3, B2, B3, B4], sirna: [W3, W5, F4, B5], ledova: [A2, A3, A4, B5], solna: [B2, D2, B4, B5], magnet: [P1, P3, B1, B3], rtutova: [P4, B2, B4, B5], blesk: [P3, A1, A3, F4], krevel: [P2, F1, S2, S3], manova: [A1, V4, A3, A4], opal: [P5, D2, A4, B5], sopecna: [P1, W1, F2, F4], mesicni: [P2, P4, A3, B5], draci: [W1, F1, F3, F4], srdce: [S1, D1, S4, B5], olovo: [P2, P4, B2, B3], mechova: [V1, V2, V4, V5], slunecni: [W4, F3, F4, B5],
};
/** [tmavá, základ, světlá] */
export const GRIP = { drevo: [W1, W2, W3], kuze: [W1, W3, W4], tmava: [P2, P3, P4], kost: [B2, B3, B4], uhel: [P1, P2, B1], eben: [P1, P2, P4], borovice: [W3, W5, S4], javor: [S1, S2, S4], zeleznik: [P2, B1, B2] };
/** Omotávka podle suroviny: stejná kůže jako na ponku. [tmavá, základ, světlá] */
export const WRAP = {
  kuze_zajic: [B2, B3, B4], kuze_srnec: [W3, W4, W5], kuze_kanec: [P2, W1, W2], kozesina_vlci: [P2, B1, B2],
  latka_platno: [B3, B4, B5], latka_goblini: [V2, V3, V5], latka_modra: [A1, A2, A3], latka_hedvabi: [W5, F4, B5],
  kuze_jester: [V1, V3, V4], kuze_rejnok: [B1, B2, B5], latka_smutek: [P1, P2, P3], latka_samet: [P3, P4, P5], latka_zlatohlav: [W4, F3, F4],
};
/** Které sloupce předlohy omotávka kryje; zbytek je holé dřevo. */
const WRAPPED = { mec: [4, 9], katana: [1, 11], obourucak: [3, 15], dyky: [1, 5], kopi: [22, 33], sekera: [3, 10], kladivo: [3, 10], kosa: [9, 18] };
export const CLOTHS = { bila: [B3, B4, B5], zelena: [V2, V3, V4], modra: [A1, A2, A3], zluta: [W4, W5, F4], hneda: [W1, W2, W3], seda: [B1, B2, B3], cerna: [P1, P2, P3], fialova: [P4, P5, D1], zlata: [W5, F3, F4] };
export const CHARM = { pirko: [A2, A4], zub: [B3, B5], kamen: [F1, F3], mince: [W4, F4], kolecko: [W3, W5], perla: [B3, B5], sklo: [F2, F4], kalna: [P3, B2], pecet: [S1, S2], rubin: [S1, F2], safir: [A1, A3], smaragd: [V2, V5], topaz: [W5, F4], ametyst: [P5, D1] };
/** Aura od tmavé po žhavou. Rumělka jen v kletbě hrdinovy zbraně, cizí zelená nikde. */
export const AURA = {
  zar: [F1, F2, F3, F4], mraz: [A1, A2, A3, A4], stin: [P3, P4, P5, D1], jed: [V3, V4, V5, V6], usvit: [P5, D1, D2, S4],
  duch: [B1, B2, B4, B5], svata: [W4, W5, F4, B5], kleta: [P1, R1, R2, R3],
};
export const TIER = { epic: 1, legendary: 2, mythical: 3, godly: 4 };
/** Aura zbraně: { ramp, tier }, nebo null pod epic. */
export const auraOf = w => w?.aura && AURA[w.aura] && TIER[w.rarita] ? { ramp: AURA[w.aura], tier: TIER[w.rarita] } : null;

// m stín, M tělo, L světlo, E ostří | g G H rukojeť | x X záštita (kov) | o ozdoba. at = kde ji drží přední ruka, bend = prohnutí
const ART = {
  mec: { at: [6, 4], tip: 38, from: 12, rows: [
    '..........xx............................',
    '..........XX............................',
    '..........Xx............................',
    '.oo.gGHgG.XxLLLLLLLLLLLLLLLLLLLLLLLE....',
    '.oogGHgGHgXXMMMmMMMmMMMMMMMMMMMMMMMMEEE.',
    '.oo.gGgGg.XxmmmmmmmmmmmmmmmmmmmmEEEE....',
    '..........Xx............................',
    '..........Xx............................',
    '..........xx............................'] },
  katana: { at: [8, 3], tip: 44, from: 14, bend: u => -(((u - 2) / 13) ** 2) * .62, rows: [
    '.............x................................',
    '.............X................................',
    'ogGgGgGgGgG.xXmmmmmmmmmmmmmmmmmmmmmmmmmmmm....',
    'oGHgHGgHGgHgxXLMLMMLMLMMLMLMMLMLMMLMLMMLLEE...',
    '.gGgGgGgGgG.xXEEEEEEEEEEEEEEEEEEEEEEEEEEE.....',
    '.............X................................',
    '.............x................................'] },
  obourucak: { at: [11, 6], tip: 57, from: 19, rows: [
    '................xx..........................................',
    '................XX..........................................',
    '................Xx..........................................',
    '................XxLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL..........',
    'oo..............XXLMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMLLL.......',
    'oogGHgGHgGHgGHgGXXMMMmmmmmmmmmmmmmmmmmmmmmmmMMMMMMMMMLLL....',
    'oogHGgHGgHGgHGgHXXMMmLmLmLmLmLmLmLmLmLmLmmmMMMMMMMMMMMEEE...',
    'oogGgGgGgGgGgGgGXXMMMmmmmmmmmmmmmmmmmmmmmmmmMMMMMMMMMEEE....',
    'oo..............XXmMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMEEE.......',
    '................XxEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE..........',
    '................Xx..........................................',
    '................XX..........................................',
    '................xx..........................................'] },
  dyky: { at: [4, 2], tip: 21, from: 8, rows: [
    '.......x...............',
    '.gGgGg.XmmmmmmmmLL.....',
    'oGHGHGgXLMLMLMMMMMLLE..',
    '.gGgGg.XEEEEEEEEEE.....',
    '.......x...............'] },
  kopi: { at: [27, 3], tip: 62, from: 50, rows: [
    '.....................................................mmLL........',
    '...............................................x...mMMMMMLL......',
    'xgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGgGXXmMMMMMMMMMLLEE..',
    'xGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGHHGXXLLLLLLLLLLLLEEE.',
    '...............................................x...EMMMMMEE......',
    '...............................................o.....EEEE........',
    '...............................................o.................'] },
  sekera: { at: [9, 5], tip: 36, from: 24, rows: [
    '..........................mm...........',
    '........................mMMm...........',
    '.........................MMLm..........',
    'oogGgGgGgGgGgGgGgGgGgGgGgXXMMLXx.......',
    'ooGHHGHHGHHGHHGHHGHHGHHGHXXMMLXXx......',
    'oogGgGgGgGgGgGgGgGgGgGgGgXXMMLXx.......',
    '........................mMMMMMLm.......',
    '.......................mMMMMMMMLL......',
    '......................mMMLMMMLMMLL.....',
    '.....................mMMMMLMLMMMMLL....',
    '....................mMMMMMMMMMMMMMLL...',
    '....................EMMMMMMMMMMMMMMEE..',
    '.....................EEEMMMMMMMMMEEE...',
    '........................EEEEEEEEE......'] },
  kladivo: { at: [10, 8], tip: 38, from: 25, rows: [
    '..........................xxxxxxxx.....',
    '.........................LLLLLLLLLL....',
    '.........................MMMMMMMMMM....',
    '.........................mMMMMMMMMm....',
    '..........................MmMMMMmM.....',
    '..........................MMMLLMMM.....',
    '..........................XXXXXXXX.....',
    'oogGgGgGgGgGgGgGgGgGgGgGgGXHXXXXHXx....',
    'ooGHHGHHGHHGHHGHHGHHGHHGHHXXHHHHXXx....',
    'oogGgGgGgGgGgGgGgGgGgGgGgGXHXXXXHXx....',
    '..........................XXXXXXXX.....',
    '..........................MMMLLMMM.....',
    '..........................MmMMMMmM.....',
    '.........................mMMMMMMMMm....',
    '.........................MMMMMMMMMM....',
    '.........................EEEEEEEEEE....',
    '..........................xxxxxxxx.....'] },
};
/** Předloha nakreslená počtem: at(sloupec, řádek) vrátí znak nebo '.'. */
const grid = (w, h, at) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => at(x, y) || '.').join(''));
const over = (rows, at) => rows.map((r, y) => [...r].map((ch, x) => at(x, y, ch) ?? ch).join(''));
const shaft = (x, y, mid, end) => y < mid - 1 || y > mid + 1 || x >= end ? '' : x < 2 ? 'o' : y !== mid ? 'gG'[x % 2] : x % 3 ? 'H' : 'G';
/** Kosa: násada a z jejího konce dolů a zpátky k ruce zahnuté ostří. */
ART.kosa = { at: [14, 2], tip: 52, from: 32, rows: grid(56, 25, (x, y) => {
  const stick = shaft(x, y, 2, 49); if (x >= 46 && x < 52 && y < 6) return x === 46 || x === 51 ? 'x' : 'X'; if (stick) return stick;
  const u = (y - 5) / 19; if (u < 0 || u > 1) return ''; const out = 51.5 - u * u * 23, thick = 6.4 * (1 - u) ** .55, d = out - x; return d < 0 || d > thick ? '' : d < 1.1 ? 'm' : d > thick - 1.5 ? 'E' : d > thick * .55 ? 'L' : 'M';
}) };
/** Druhé tvary téhož druhu. Držení i dosah zůstává, mění se jen to, co hrdina ukoval jinak. */
const VARIANTS = {
  mec_plamenec: { ...ART.mec, bend: u => u > 7 && u < 32 ? Math.sin((u - 7) * .62) * 1.25 : 0 },
  katana_zubata: { ...ART.katana, rows: over(ART.katana.rows, (x, y, ch) => ch === '.' && x > 15 && x < 41 && y === 1 && x % 5 < 2 ? 'm' : ch === '.' && x > 15 && x < 41 && y === 0 && x % 5 === 0 ? 'm' : ch) },
  obourucak_popravci: { ...ART.obourucak, rows: ART.obourucak.rows.map((r, y) => r.slice(0, 18) + Array.from({ length: 42 }, (_, i) => y < 3 || y > 9 || i > 37 ? '.' : (i === 30 || i === 33) && y === 6 ? '.' : i > 35 ? 'E' : y === 3 ? 'L' : y === 9 ? 'E' : y === 6 && i > 2 && i < 25 ? 'm' : y === 5 && i > 2 && i < 25 ? 'L' : 'M').join('')) },
  dyky_srpove: { ...ART.dyky, bend: u => u > 4 ? ((u - 4) / 13) ** 2 * 6 : 0 },
  kopi_trojzubec: { ...ART.kopi, at: [27, 5], rows: grid(65, 11, (x, y) => {
    if (x < 49) return ART.kopi.rows[y - 2]?.[x]; if (x < 52) return y > 0 && y < 10 ? x === 49 ? 'm' : 'X' : '';
    const prong = [[1, 60], [5, 64], [9, 60]].find(([c]) => Math.abs(y - c) < 2); if (!prong) return ''; const [c, end] = prong, d = y - c, barb = x > end - 5; return x > end ? '' : d === 0 ? x > end - 2 ? 'E' : 'L' : barb && x < end - Math.abs(d) ? d < 0 ? 'L' : 'E' : x < end - 4 && d === 1 ? 'm' : ''; }) },
  sekera_dvoubrita: { ...ART.sekera, at: [9, 10], rows: (b => [...b.slice(6).reverse(), '.'.repeat(39), ...b.slice(3, 6), ...b.slice(6)])(ART.sekera.rows) },
  kladivo_zobak: { ...ART.kladivo, rows: ART.kladivo.rows.map((r, y) => y > 6 ? r : r.slice(0, 25) + Array.from({ length: 14 }, (_, i) => { const w = 1 + y * .65, c = 5 - (6 - y) * .5; return Math.abs(i - c) > w ? '.' : i - c < -w + 1.2 ? 'L' : i - c > w - 1.2 ? 'E' : 'M'; }).join('')) },
  kosa_valecna: { ...ART.kosa, at: [14, 6], rows: grid(56, 13, (x, y) => {
    if (x < 32) return shaft(x, y, 6, 32); if (x < 35) return y > 3 && y < 9 ? 'X' : ''; const u = (x - 35) / 20, top = 5 - u * u * 5 + Math.max(0, u - .8) * 4, h = 5.6 * (1 - u) ** .45; const d = y - top; return d < 0 || d > h || u > 1 ? '' : d < 1 ? 'm' : d > h - 1.3 ? 'E' : d > h * .55 ? 'L' : 'M'; }) },
};
const artOf = (druh, vzhled) => VARIANTS[`${druh}_${vzhled?.tvar}`] ?? ART[druh];
export const SHAPED = Object.keys(VARIANTS);
export const KINDS = Object.keys(ART);
/** Odkud kam je čepel, měřeno od ruky k hrotu. */
export const bladeOf = kind => { const a = ART[kind]; return [a.from - a.at[0], a.tip - a.at[0]]; };
const SAYA = { at: [2, 2], bend: u => -(((u - 2) / 15) ** 2) * .62, rows: ['.xx............................', 'xXgggggggggggGGgggggggggggggggx', 'xXGGGGGGGGGGGHHGGGGGGGGGGGGGGGx', '.xx............................'] };

const N = 150, O = 75, buf = new Pix(N, N), back = new Pix(N, N);
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function colors(vzhled, aura, t, hot, druh) {
  const c = WRAP[vzhled?.omotka], span = WRAPPED[druh], base = metalOf(vzhled, aura, t, hot); if (!c || !span) return base;
  const x = ART[druh].at[0]; return (ch, u, v) => { const k = 'gGH'.indexOf(ch), i = Math.floor(u + x + .5); return k >= 0 && i >= span[0] && i <= span[1] ? (i - span[0]) % 3 === 2 ? c[0] : c[Math.max(1, k)] : base(ch, u, v); };
}
function metalOf(vzhled, aura, t, hot) {
  if (vzhled?.kov === 'damasek' && !(aura && (hot > 0 || aura.tier > 2))) { const plain = metalOf({ ...vzhled, kov: 'kalena' }, aura, t, hot), [d, s, m] = METAL.damasek; return (ch, u, v) => ch === 'M' || ch === 'm' ? [d, s, m][Math.round(1 + Math.sin(u * .9 + Math.sin(v * 1.3 + u * .25) * 1.8))] : plain(ch, u, v); }      // vlny vrstvené oceli
  const m = METAL[vzhled?.kov] ?? METAL.zelezo, g = GRIP[vzhled?.rukojet] ?? GRIP.drevo, o = CHARM[vzhled?.ozdoba];
  const map = { m: m[0], M: m[1], L: m[2], E: m[3], x: m[0], X: m[1], g: g[0], G: g[1], H: g[2], o: o ? o[1] : m[0] };
  if (!aura) return (ch, u) => hot && (ch === 'L' || ch === 'M') && Math.abs(u - hot * 60) < 4 ? B5 : map[ch];     // obyčejná čepel jen bleskne
  const [a0, a1, a2, a3] = aura.ramp, burn = hot > 0;
  return (ch, u, v) => {
    if (!'mMLE'.includes(ch)) return map[ch];
    const wave = Math.sin(u * .42 - t * 9 + v * .5);                                  // lesk běží od rukojeti k hrotu
    if (burn) return ch === 'E' || ch === 'L' ? a3 : wave > .1 ? a3 : a2;
    if (ch === 'E') return wave > .3 ? a3 : a2;
    if (ch === 'L') return wave > .55 ? a3 : aura.tier > 1 ? a2 : map.L;
    return aura.tier > 2 && wave > -.2 ? a1 : aura.tier > 1 && wave > .6 ? a1 : ch === 'm' && aura.tier > 3 ? a0 : map[ch];
  };
}
function plot(p, art, x, y, a, len, flip, paint) {
  const co = Math.cos(a), si = Math.sin(a), { rows, at, bend } = art, w = rows[0].length, R = Math.ceil(Math.hypot(w - Math.min(at[0], w), rows.length)) + 4, far = Math.max(R, at[0] + 4), L = Math.abs(len) < .14 ? .14 * (Math.sign(len) || 1) : len;
  for (let j = Math.floor(y - far); j <= y + far; j++) for (let i = Math.floor(x - far); i <= x + far; i++) {
    const dx = i + .5 - x, dy = j + .5 - y, u = (dx * co + dy * si) / L; let v = -dx * si + dy * co;
    if (flip) v = -v;
    const r = Math.floor(v - (bend?.(u) ?? 0) + at[1] + .5), ch = rows[r]?.[Math.floor(u + at[0] + .5)];
    if (ch && ch !== '.') p.px(i, j, paint(ch, u, v));
  }
}
function ribbon(p, x, y, vzhled, t, sway, len = 11) {
  const c = CLOTHS[vzhled?.latka]; if (!c) return;
  let X = x, Y = y;
  for (let i = 0; i < len; i++) {
    const f = i / len, nx = X + sway * .13 * (.4 + f) + Math.sin(t * 7 - i * .8) * .5 * f, ny = Y + 1 - Math.min(.7, Math.abs(sway) * .08);
    p.line(X, Y, nx, ny, i % 5 === 4 ? c[0] : c[1], 2); if (i % 2) p.px(nx, ny, c[2]); X = nx; Y = ny;
  }
}

/**
 * Zbraň do bufferu, ruka je v (ox, oy). s: { a úhel (0 = vpřed, záporný = nahoru), len -1..1 zkrácení vodorovného švihu, flip ostří nahoru,
 * sheath, saya: katana v pochvě a úhel pochvy, t, sway, hot 0..1 = právě seká }
 */
export function drawWeapon(w, { a = 0, len = 1, flip = false, sheath = false, saya = null, hip = [0, 0], t = 0, sway = 0, hot = 0, off = false, only = false } = {}) {
  const p = off ? back : buf, art = artOf(w.druh, w.vzhled), aura = auraOf(w), paint = colors(w.vzhled, aura, t, hot, w.druh); p.clear();
  const pommel = -art.at[0] * (w.druh === 'kopi' ? -.7 : w.druh === 'kosa' ? .2 : 1), px = O + Math.cos(a) * pommel * len, py = O + Math.sin(a) * pommel * len;
  if (!off && !sheath && !only) ribbon(p, px, py, w.vzhled, t, sway, w.druh === 'dyky' ? 7 : 11);
  if (saya !== null) {
    const g = [P1, P2, P3], X = O + hip[0], Y = O + hip[1];
    plot(p, SAYA, X, Y, saya, 1, true, ch => ch === 'x' ? (METAL[w.vzhled?.kov] ?? METAL.zelezo)[1] : ch === 'X' ? (METAL[w.vzhled?.kov] ?? METAL.zelezo)[2] : g['gGH'.indexOf(ch)]);
    if (sheath) { const c = Math.cos(saya), s = Math.sin(saya), G = WRAP[w.vzhled?.omotka] ?? GRIP[w.vzhled?.rukojet] ?? GRIP.drevo; for (let i = 1; i < 12; i++) { p.disc(X - c * i, Y - s * i, 1.3, i & 1 ? G[1] : G[0]); } p.disc(X - c * 1.5, Y - s * 1.5, 2.3, (METAL[w.vzhled?.kov] ?? METAL.zelezo)[1]); }
    if (sheath) ribbon(p, X - Math.cos(saya) * 12, Y - Math.sin(saya) * 12, w.vzhled, t, sway, 8);
  }
  if (!sheath && !only) plot(p, art, O, O, a, len, flip, paint);
  p.outline(aura && aura.tier > 2 && !sheath ? aura.ramp[0] : P1);
  if (sheath && aura && Math.sin(t * 5) > -.3) { const c = Math.cos(saya), s = Math.sin(saya); p.px(O + hip[0] + c, O + hip[1] + s - 1, aura.ramp[3]); p.px(O + hip[0] + c * 2, O + hip[1] + s * 2 - 1, aura.ramp[2]); }   // světlo prosvítá škvírou pochvy
  return { buf: p, ox: O, oy: O };
}

/** Plamínky aury podél čepele. put(x, y, barva) vůči ruce. */
export function drawAura(w, { a = 0, len = 1, t = 0, hot = 0, put }) {
  const aura = auraOf(w); if (!aura) return;
  const [from, to] = bladeOf(w.druh), co = Math.cos(a) * len, si = Math.sin(a), n = Math.round((3 + aura.tier * 4) * (hot ? 2 : 1) * (to - from) / 28);
  for (let i = 0; i < n; i++) {
    const s = t * (1.1 + hash(i) * .9) + hash(i, 3), k = s % 1, turn = Math.floor(s), u = from + (to - from) * hash(i, turn), rise = (5 + aura.tier * 2.5) * (.6 + hash(i, 7) * .7);
    const x = co * u + Math.sin(k * 5 + i) * 1.6, y = si * u - 2 - k * rise, c = aura.ramp[3 - Math.min(3, Math.floor(k * 3.6))];
    put(x, y, c); if (k < .4 + aura.tier * .06) put(x, y + 1, c); if (aura.tier > 2 && k < .3) { put(x + 1, y, c); put(x + 1, y + 1, c); }
  }
  if (aura.tier > 3) for (let i = 0; i < 4; i++) { const f = t * 2.2 + i * 1.571, u = from + (to - from) * (.5 + .5 * Math.sin(f * .7 + i)); put(co * u - si * Math.cos(f) * 7, si * u + co * Math.cos(f) * 7, aura.ramp[3]); }   // jiskry obíhají Godly čepel
}

const icon = new Pix(64, 64);
/** Celá zbraň bez hrdiny, 64 x 64, hrotem vpravo nahoru. Pro batoh a menu. */
export function drawWeaponIcon(druh, vzhled = {}, aura = null, t = 0, rarita = 'epic') {
  const w = { druh, vzhled, aura, rarita }, art = artOf(druh, vzhled), a = -.785, mid = (art.rows[0].length / 2 - art.at[0]); icon.clear();
  const x = 32 - Math.cos(a) * mid, y = 32 - Math.sin(a) * mid, look = auraOf(w), paint = colors(vzhled, look, t, 0, druh);
  if (druh === 'dyky') plot(icon, art, 42, 44, -2.42, 1, true, paint);
  plot(icon, art, druh === 'dyky' ? 22 : x, druh === 'dyky' ? 44 : y, druh === 'dyky' ? -.72 : a, 1, false, paint);
  icon.outline(P1);
  if (look) drawAura(w, { a, t, put: (i, j, c) => { i = Math.round(x + i); j = Math.round(y + j); if (!icon.get(i, j)) icon.px(i, j, c); } });
  return icon;
}

/** Letící řez meče. put(x, y, barva) vůči chodidlům, kouká doprava. */
export function drawCrescent(put, { t, left, power = 0, weapon }) {
  const aura = auraOf(weapon), c = aura ? aura.ramp : [B2, B3, B4, B5], R = 17 + power * 7, fade = Math.min(1, left * 9), cy = -19;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const q = Math.hypot(x, y), inner = Math.hypot(x + 7 + power * 2, y * 1.02); if (q > R || inner < R - .5 || x < -R * .35) continue;
    const d = (R - q) / 7, tear = hash(y, Math.floor(t * 24)); if (tear > fade + .25) continue;
    put(x, cy + y, d < .22 ? c[3] : d < .5 ? c[2] : d < .8 ? c[1] : c[0]);
  }
  for (let i = 0; i < 7; i++) { const y = (hash(i) * 2 - 1) * R * .8, l = 5 + hash(i, 2) * 14; for (let k = 0; k < l; k += 1) if (k % 3) put(-R * .3 - 3 - k - (t * 90 + i * 9) % 8, cy + y, k < l / 2 ? c[2] : c[1]); }
}
/** Kámen vyrážející ze země po úderu kladivem. */
export function drawStone(put, { state, t, index, weapon }) {
  if (state === 'waiting') return;
  const aura = auraOf(weapon), H = 26 + index * 3, up = state === 'rising' ? 1 - (1 - Math.min(1, t / .07)) ** 2 : 1 - Math.max(0, t - .28) / .32, h = H * up, c = [P2, P3, P4, P5];
  for (let j = 0; j < h; j++) {
    const f = (j + H - h) / H, w = (1 - f) * 10 + 1.5 + (hash(j >> 2, index) - .5) * 3, lean = j * .22;
    for (let i = -w; i <= w; i++) { const e = i < -w + 1.4 || i > w - 1.4 || j > h - 2; put(i + lean, -j, e ? P1 : aura && hash(i | 0, j >> 1) > .9 - aura.tier * .03 ? aura.ramp[2] : i < -w * .2 ? c[3] : i < w * .4 ? c[2] : c[1]); }
  }
  if (aura) for (let i = 0; i < 4 + aura.tier * 2; i++) put((hash(i, index) - .5) * 22, -hash(i, 5) * H - t * 40 * hash(i, 9), aura.ramp[1 + i % 3]);
}
