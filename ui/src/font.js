// Tahové písmo. Každý znak je pár tahů, ne obrázek, takže se dá psát tah po tahu,
// i zvětšovat. V měřítku 1 vyjde jako pixelové písmo s výškou 7 px.
// Zápis: dvojice číslic = bod x,y; mezera = nový tah. Účaří je y=6.
import { PAL, dither } from './palette.js';
import { PEN } from './style.js';
const G = {
  a: '12223336 3414051636', b: '0006 0312223335261605', c: '321203051636', d: '3036 3322120305162635',
  e: '043433221203051636', f: '201116 0222', g: '32372808 3322120305162635', h: '0006 0312223336', i: '0206 00', ı: '0206',
  j: '121708 10', k: '0006 321436', l: '000516', m: '0206 03122326 23324346', n: '0206 0312223336',
  o: '120305162635332212', p: '0208 0312223335261605', q: '3238 3322120305162635', r: '0206 031222',
  s: '3212031424352606', t: '101526 0222', u: '0205162635 3236', v: '022642', w: '02051625 2325364542',
  x: '0246 4206', y: '0205162635 32372808', z: '02320636',
  A: '0602204246 0444', B: '0006 003041423303 3344453606', C: '4130100105163645', D: '00062644422000', E: '40000646 0333',
  F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '0020 1016 0626', J: '3035261605',
  K: '0006 0313 401346', L: '000636', M: '0600224046', N: '0600 0145 4046', O: '100105163645413010',
  P: '06003041423303', Q: '100105163645413010 2446', R: '06003041423303 1346', S: '413010010213334445361605',
  T: '0040 2026', U: '000516364540', V: '0004264440', W: '0005162523 25364540', X: '00014546 40410506',
  Y: '0001234140 2326', Z: '004041050646',
  0: '100105162635312010', 1: '011016 0626', 2: '0110203132050636', 3: '011020313223 13233435261605',
  4: '20043444 3036', 5: '3000022233352616 05', 6: '302010010516263534231304', 7: '0030311416',
  8: '100102132332312010 13040516263534 23', 9: '061626353120100102132333',
  '.': '06', ',': '1607', '!': '0004 06', '?': '011020313214 16', ':': '03 06', '–': '0434', '-': '0424',
  '…': '06 26 46', '„': '1607 3627', '“': '0001 2021', '[': '20000626', ']': '00202606', '/': '3006', '%': '4006 0001 4546', '(': '10010516', ')': '00111506', '+': '1315 0424',
  '←': '0444 220426', '→': '0444 224426', '↑': '2026 022042', '↓': '2026 042644', '·': '04',
};
const ACC = { '\u0301': 'acute', '\u030c': 'caron', '\u030a': 'ring' };
const cache = new Map();
function glyph(ch) {
  if (cache.has(ch)) return cache.get(ch);
  let [base, mark] = ch.normalize('NFD'); mark = ACC[mark];
  const src = G[mark && base === 'i' ? 'ı' : base] || (base === ' ' ? '' : G['?']);
  const strokes = src.split(' ').filter(Boolean).map(s => s.match(/../g).map(p => [+p[0], +p[1]]));
  let w = base === ' ' ? 2 : Math.max(...strokes.flat().map(p => p[0]));
  if (mark) {
    if (!w) w = 1;
    const c = w / 2 | 0, up = /[A-Z]/.test(base) ? -3 : -1;
    if (mark === 'caron' && 'dt'.includes(base)) { strokes.push([[w + 2, 0], [w + 2, 1]]); w += 1; }
    else if (mark === 'acute') strokes.push([[c + 1, up], [c, up + 1]]);
    else if (mark === 'ring') strokes.push([[c, up - 1], [c - 1, up], [c, up + 1], [c + 1, up], [c, up - 1]]);
    else strokes.push([[Math.max(c - 1, 0), up], [Math.max(c, 1), up + 1], [Math.max(c + 1, 2), up]]);
  }
  const g = { strokes, w }; cache.set(ch, g); return g;
}
const chars = s => [...s.normalize('NFC')];
export const measure = (s, k = 1) => chars(s).reduce((x, c) => x + (glyph(c).w + 2) * k, 0) - 2 * k;

function walk(pts, step, f) {
  if (pts.length === 1) return f(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)) / step));
    for (let j = i > 1 ? 1 : 0; j <= n; j++) f(a + (c - a) * j / n, b + (d - b) * j / n);
  }
}
// Oblouky (zlomy do 60°) se vyhladí, ostré rohy písmen zůstanou ostré.
function smooth(p) {
  const loop = p.length > 3 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1];
  for (let n = 0; n < 3; n++) {
    const q = loop ? p.slice(0, -1) : p, out = [];
    q.forEach((b, i) => {
      const a = q[i - 1] || (loop && q.at(-1)), c = q[i + 1] || (loop && q[0]); if (!a || !c) return out.push(b);
      const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
      if (cos < .5 || cos > .999) return out.push(b);
      out.push([b[0] - u[0] * .25, b[1] - u[1] * .25], [b[0] + v[0] * .25, b[1] + v[1] * .25]);
    });
    if (loop) out.push(out[0]); p = out;
  }
  return p;
}
/** Ploché pero (sklon a síla ve style.js): svislé tahy silné, šikmé vlasové. */
export function penStrokes(strokes, size) {
  const seen = new Set(), out = [], L = size / 2, c = Math.cos(PEN.angle), s = Math.sin(PEN.angle);
  for (const st of strokes) walk(PEN.smooth ? smooth(st) : st, .4, (x, y) => { for (let t = -L; t <= L; t += .35) for (const o of [0, .6]) {
    const px = Math.round(x + c * t + o), py = Math.round(y + s * t + o), key = px * 4096 + py; if (!seen.has(key)) { seen.add(key); out.push([px, py]); } } });
  return out;
}
/** Rozloží tahy na pixely seřazené v pořadí, v jakém je vede ruka. */
export function rasterStrokes(strokes, r) {
  const seen = new Set(), out = [];
  const put = (px, py) => { const key = px * 4096 + py; if (!seen.has(key)) { seen.add(key); out.push([px, py]); } };
  for (const s of strokes) walk(s, r > .6 ? .5 : 1, (x, y) => {
    if (r > .6 && r < 1) { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(Math.round(x) + i, Math.round(y) + j); return; }
    const R = Math.ceil(r - .5);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      if (i * i + j * j > r * r) continue;
      put(Math.round(x + i), Math.round(y + j));
    }
  });
  return out;
}
const pix = new Map();
/** Pixely textu: [x, y] od levého horního rohu verzálek. Výsledek se pamatuje. */
export function textPixels(s, k = 1) {
  const key = s + '|' + k; if (pix.has(key)) return pix.get(key);
  let x = 0; const strokes = [];
  for (const c of chars(s)) {
    const g = glyph(c);
    for (const st of g.strokes) strokes.push(st.map(([a, b]) => [x + a * k, b * k]));
    x += (g.w + 2) * k;
  }
  const r = k < 3 ? rasterStrokes(k > 1 ? strokes.map(smooth) : strokes, k === 1 ? .4 : .7) : penStrokes(strokes, k * (k > 4 ? PEN.title : PEN.normal));
  if (pix.size > 400) pix.clear();
  pix.set(key, r); return r;
}
/** Obyčejný malý text s tmavým obrysem, čitelný na čemkoli. */
export function drawText(ctx, s, x, y, color, { align = 'left', k = 1, shade = PAL.ink, alpha = 1 } = {}) {
  const w = measure(s, k); x = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x); y = Math.round(y);
  const p = textPixels(s, k); if (alpha <= 0) return;
  if (shade && alpha >= 1) { ctx.fillStyle = shade; for (const [a, b] of p) ctx.fillRect(x + a - 1, y + b - 1, 3, 3); }
  ctx.fillStyle = color; for (const [a, b] of p) if (dither(x + a, y + b, alpha)) ctx.fillRect(x + a, y + b, 1, 1);
}
