// Mapa: Kubátův papír, na který hrdina kreslí, co viděl. Nová místa se na něj nakreslí tah po tahu, cestu k cíli prošije červená nit.
// data = game/wilds Wilds.sheet(): { here: { place, k }, goal, places, paths, marks, icons, text }. Vydává ui:goal { goal | null } a ui:mapClose, u ohnutého rohu ui:mapFlip.
import { W, H, PAL, clamp, ease, toward, hash, BAYER } from './palette.js';
import { drawText, measure } from './font.js';
import { drawBrush } from './brush.js';
import { noise } from './surface.js';
import { HEX, C } from '../../art/palette.js';
const { P2, P3, P4, V3, V4, V5, V6, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, A1, A2, A3, D1, D2, S2, F2, R1, R2, R3 } = C;
const X = x => Math.round(34 + (x - 36) * 1.16), Y = y => Math.round((y - 74) * 1.12 + 42), K = 1.4;
const arc = (x, y, rx, ry, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const pine = (x, y, h) => [[[x, y + 2], [x, y - h]], [[x - h * .3, y - h * .1], [x, y - h * .5], [x + h * .3, y - h * .1]], [[x - h * .24, y - h * .4], [x, y - h * .8], [x + h * .24, y - h * .4]]];
const menhir = (x, y, w, h) => [[[x - w, y], [x - w + 1, y - h], [x + w - 1, y - h - 1], [x + w, y]]];
const PI = Math.PI;
/** Kresby míst: tahy perem kolem bodu [0, 0] a pod nimi barevné skvrny [barva, x, y, rx, ry]. */
const ART = {
  ohrada: { wash: [[W5, 0, 0, 17, 9]], ink: [arc(0, 2, 17, 7, 0, PI * 2, 20), ...[-16, -11, -5, 1, 7, 12, 16].map(x => [[x, 2 + Math.sqrt(Math.max(0, 1 - (x / 17) ** 2)) * 7], [x, -7 + Math.sqrt(Math.max(0, 1 - (x / 17) ** 2)) * 7]]), [[4, -4], [4, -15], [11, -12], [4, -9]]] },
  mestecko: { wash: [[D2, -4, -4, 24, 11], [A3, 8, 9, 14, 3]], ink: [[[-26, 6], [-26, -6], [-20, -13], [-14, -6], [-14, 6]], [[-14, -3], [-14, -10], [-7, -18], [0, -10], [0, 6]], [[0, -5], [6, -11], [12, -5], [12, 5]], [[-9, 6], [-9, -1], [-5, -1], [-5, 6]], [[-22, -1], [-18, -1]], [[4, 0], [8, 0]], [[20, 6], [20, -18], [27, -18], [27, 6]], [[18, -18], [18, -22], [21, -22], [21, -19], [25, -19], [25, -22], [29, -22], [29, -18]], arc(6, 11, 9, 6, PI, PI * 2, 8), [[-14, 11], [-4, 11]], [[16, 11], [28, 11]]] },
  plane: { wash: [[V6, 0, 4, 30, 9], [W5, -17, 2, 6, 4]], ink: [[[-30, 9], [-14, 5], [4, 0], [18, 4], [32, 8]], [[1, 0], [3, -15], [11, -15], [13, 1]], [[3, -15], [7, -20], [11, -15]], [[7, -14], [19, -23]], [[7, -14], [-4, -23]], [[7, -14], [-3, -5]], [[7, -14], [16, -6]], arc(-18, 6, 6, 8, PI, PI * 2, 8), [[-26, 0], [-26, -4]], [[23, 1], [24, -3]], [[27, 3], [28, -1]]] },
  les: { wash: [[V5, 0, -4, 29, 13]], ink: [...pine(-22, 6, 20), ...pine(-9, 9, 26), ...pine(5, 5, 30), ...pine(17, 9, 23), ...pine(28, 5, 17), [[-3, 9], [0, 11], [6, 10], [12, 12]]] },
  hvozd: { wash: [[V4, 0, -4, 30, 14], [V3, 4, 0, 20, 8]], ink: [...pine(-26, 7, 28), ...pine(-16, 4, 34), ...pine(-5, 9, 30), ...pine(6, 4, 38), ...pine(16, 9, 30), ...pine(26, 5, 26), [[-10, 11], [-4, 13], [6, 12]]] },
  kruh: { wash: [[V6, 0, 4, 24, 8], [B3, 0, -4, 17, 6]], ink: [...menhir(-19, 4, 4, 12), ...menhir(-9, 7, 3, 14), ...menhir(3, 7, 3, 14), [[-13, -8], [-13, -12], [7, -12], [7, -8]], ...menhir(16, 5, 4, 19), arc(-1, 9, 24, 4, .2, PI - .2, 10)] },
  skaly: { wash: [[B2, -4, -4, 24, 12], [B3, 12, 2, 12, 7]], ink: [[[-28, 9], [-20, -8], [-15, -3], [-7, -21], [0, -6], [5, -14], [12, 1], [18, -5], [27, 9]], [[-7, -21], [-5, -10], [-9, -3], [-6, 6]], [[5, -14], [6, -5], [3, 2]], [[-20, -8], [-19, 0]], [[14, 9], [18, 2], [22, 9]], [[18, 1], [20, -7], [17, -13], [21, -19]]] },
  stola: { wash: [[B2, 0, -3, 22, 11], [P3, 0, 3, 7, 8]], ink: [[[-26, 10], [-20, -4], [-9, -14], [3, -17], [14, -11], [22, 0], [27, 10]], [[-9, 10], [-9, -5], [9, -5], [9, 10]], [[-11, -5], [-11, -8], [11, -8], [11, -5]], [[-4, 10], [-2, 3]], [[4, 10], [2, 3]], [[-6, 8], [6, 8]], [[-4, 5], [4, 5]], [[14, -1], [22, -9]], arc(20, -7, 6, 6, -2.4, -.1, 6)] },
  doupe: { wash: [[W3, 0, -2, 20, 11]], ink: [arc(0, -3, 15, 13, PI * .8, PI * 2.2, 18), [[-12, 5], [-10, 11], [10, 11], [12, 5]], arc(-6, -2, 3.4, 4, 0, PI * 2, 8), arc(6, -2, 3.4, 4, 0, PI * 2, 8), [[0, 2], [-2, 6], [2, 6]], [[-5, 11], [-5, 8]], [[0, 11], [0, 8]], [[5, 11], [5, 8]], [[-17, 8], [-25, 1]], [[17, 8], [25, 1]]] },
};
Object.assign(ART, {
  hradby: { wash: [[B2, -4, -2, 26, 11], [A3, 17, -14, 5, 4]], ink: [[[-28, 9], [-28, -12], [-23, -12], [-23, -9], [-19, -9], [-19, -12], [-14, -12], [-14, -9], [-10, -9], [-10, -12], [-5, -12], [-5, 9]], arc(-16, 3, 5, 7, PI, PI * 2, 8), [[-21, 3], [-21, 9]], [[-11, 3], [-11, 9]], [[-5, -5], [10, -5], [10, 9]], [[0, -5], [0, -8], [4, -8], [4, -5]], [[14, 9], [14, -19], [23, -16], [14, -12]], [[-28, 9], [27, 9]]] },
  trh: { wash: [[W5, -14, -3, 13, 9], [V5, 14, -2, 12, 9], [A3, 0, 6, 9, 3]], ink: [[[-27, 8], [-27, -6], [-7, -6], [-7, 8]], [[-29, -6], [-25, -14], [-9, -14], [-5, -6]], [[-22, -14], [-23, -6]], [[-16, -14], [-16, -6]], [[-10, -14], [-10, -6]], arc(0, 6, 9, 3, 0, PI * 2, 14), [[0, 5], [0, -7]], arc(-3, -3, 3, 4, PI, PI * 2, 6), arc(3, -3, 3, 4, PI, PI * 2, 6), [[8, 8], [8, -8], [26, -8], [26, 8]], [[6, -8], [17, -19], [28, -8]], [[15, 8], [15, 0], [20, 0], [20, 8]]] },
  kovarny: { wash: [[S2, 4, 2, 13, 7], [B2, -10, -2, 14, 10]], ink: [[[-26, 9], [-26, -4], [-14, -10], [-14, 9]], [[-22, -7], [-22, -21], [-17, -21], [-17, -9]], [[-10, 9], [-10, -6], [18, -6], [18, 9]], [[-4, -6], [-4, -18], [1, -18], [1, -6]], [[8, -6], [8, -22], [14, -22], [14, -6]], arc(4, 9, 7, 9, PI, PI * 2, 9), arc(-14, -24, 5, 3, PI * .7, PI * 2, 8), arc(17, -25, 6, 3, PI * .7, PI * 2, 8), [[22, 9], [22, 2], [28, 2], [28, 9]]] },
  vahy: { wash: [[W5, 0, -2, 26, 11]], ink: [[[-26, 9], [26, 9]], [[-23, 6], [23, 6]], ...[-19, -11, 11, 19].map(x => [[x, 6], [x, -7]]), [[-25, -7], [25, -7]], [[-25, -7], [0, -21], [25, -7]], [[0, 6], [0, -12]], [[-8, -9], [8, -12]], arc(-8, -3, 4, 3, 0, PI, 6), arc(8, -6, 4, 3, 0, PI, 6), [[-8, -9], [-12, -3]], [[-8, -9], [-4, -3]], [[8, -12], [4, -6]], [[8, -12], [12, -6]]] },
  zvonice: { wash: [[B3, 0, -8, 9, 17], [V5, -18, 4, 9, 6]], ink: [[[-7, 10], [-6, -14], [6, -14], [7, 10]], [[-9, -14], [0, -27], [9, -14], [-9, -14]], arc(0, -5, 4, 5, PI, PI * 2, 8), [[-4, -5], [-5, 0], [5, 0], [4, -5]], [[0, 0], [0, 3]], ...pine(-20, 9, 20), ...pine(-13, 10, 14), [[9, 10], [9, 1], [27, 1], [27, 10]], arc(14, 7, 3, 4, PI, PI * 2, 6), arc(22, 7, 3, 4, PI, PI * 2, 6)] },
  podbrodi: { wash: [[A2, 0, 7, 28, 4], [P3, 0, -3, 24, 8]], ink: [[[-28, -13], [28, -13]], [[-28, -9], [28, -9]], arc(-15, 4, 10, 12, PI, PI * 2, 10), arc(12, 4, 10, 12, PI, PI * 2, 10), [[-25, 4], [-25, 9]], [[-5, 4], [-5, 9]], [[2, 4], [2, 9]], [[22, 4], [22, 9]], [[-22, 6], [-16, 7], [-10, 6]], [[5, 7], [11, 6], [18, 7]], arc(12, 4, 6, 3, 0, PI, 6), [[6, 4], [18, 4]], [[-15, -8], [-15, -4], [-17, -1], [-13, -1], [-15, -4]]] },
  kolbiste: { wash: [[W5, 0, -2, 25, 10]], ink: [arc(0, -8, 25, 6, 0, PI * 2, 22), arc(0, -8, 15, 3, 0, PI * 2, 16), [[-25, -8], [-25, 5]], [[25, -8], [25, 5]], arc(0, 5, 25, 6, 0, PI, 16), ...[-18, -9, 0, 9, 18].map(x => arc(x, 5, 3, 5, PI, PI * 2, 6)), [[-6, -12], [6, -22]], [[6, -12], [-6, -22]]] },
});
const ICON = { // 11 × 11, znak = barva
  dum: ['.....i.....', '....iri....', '...irrri...', '..irrrrri..', '.irrrrrrri.', '..iwwwwwi..', '..iwwiiwi..', '..iwwiiwi..', '..iiiiiii..'],
  obchod: ['...iiiii...', '..i.....i..', '.iiiiiiiii.', '.iowowowoi.', '.iowowowoi.', '..iiiiiii..', '..iwwwwwi..', '..iwwwwwi..', '..iiiiiii..'],
  strom: ['....iii....', '..iigggii..', '.iggggGGgi.', '.igggGGGgi.', '..iggGGgi..', '...iiiii...', '.....i.....', '.....i.....', '....iii....'],
  ruda: ['....iii....', '..iibbbii..', '.ibbabbbbi.', '.ibaaabBBi.', 'ibbbabbBBBi', 'ibbbbbabBBi', 'ibbbbbbBBBi', '.iiiiiiiii.'],
  zver: ['.i.i...i.i.', '.i.i...i.i.', '..iii.iii..', '....iii....', '...iwwwi...', '..iwiwiwi..', '...iwwwi...', '....iwi....', '.....i.....'],
  tabor: ['....i.i....', '.....i.....', '....ioi....', '...iooRi...', '...ioiRi...', '..iooiiRi..', '..ioiiiRi..', '.iooiiiRRi.', '.iiiiiiiii.'],
  lebka: ['...iiiii...', '..iwwwwwi..', '.iwwwwwwwi.', '.iwiiwiiwi.', '.iwiiwiiwi.', '..iwwiwwi..', '...iwwwi...', '...iwiwi...', '....i.i....'],
  hvezda: ['.....i.....', '....iyi....', '....iyi....', '.iiiyyyiii.', '..iyyyyyi..', '...iyyyi...', '..iyyiyyi..', '..iyi.iyi..', '..ii...ii..'],
  ohen: ['.....i.....', '....ii.....', '....iyi.i..', '...iyyiii..', '..iyyoyyi..', '..iyoooyi..', '..iyooooi..', '...iooii...', '.iii...iii.'],
  otaznik: ['...iiii....', '..i....i...', '.......i...', '.....ii....', '....i......', '....i......', '...........', '....i......'],
};
const INK = { i: P2, r: S2, w: B5, o: W4, R: W3, g: V4, G: V3, b: B2, B: B1, a: A2, y: W5 };

export class MapSheet {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.drawn = new Map(); this.wash = null; }
  enter(data) {
    this.data = data; this.t = 0; this.shut = 0; this.sew = 0; this.stamp = 0;
    const at = Object.fromEntries(data.places.map(p => [p.id, [X(p.map[0]), Y(p.map[1])]])); this.at = at;
    this.items = data.places.map(p => ({ type: 'place', p, x: at[p.id][0], y: at[p.id][1] - 4, r: 25 }));
    for (const p of data.places) { const list = data.marks.filter(m => m.place === p.id).sort((a, b) => a.x - b.x), per = 6; list.forEach((m, i) => { const row = i / per | 0, n = Math.min(per, list.length - row * per); this.items.push({ type: 'mark', m, p, x: clamp(at[p.id][0] + (i % per - (n - 1) / 2) * 13, 14, W - 14), y: at[p.id][1] + 27 + row * 12, r: 7 }); }); }
    if (data.flip) this.items.push({ type: 'flip', p: { id: '@rub', seen: true, name: data.flip, text: '' }, x: W - 34, y: 246, r: 16 });
    this.lift = this.items.map(() => 0); const g = data.goal, on = g && this.items.findIndex(q => this.#is(q, g));
    this.sel = on > -1 && g ? on : Math.max(0, this.items.findIndex(q => q.p.id === data.here.place)); this.shownText = -1;
    for (const p of data.places) if (p.seen && !this.drawn.has(p.id)) this.drawn.set(p.id, data.known?.includes(p.id) || this.opts.calm ? 1 : -.35 * (1 + [...this.drawn.values()].filter(v => v < 0).length));
    this.sound = false;
  }
  #is(q, g) { return q.type === 'mark' ? g.id === q.m.id : !g.id && g.place === q.p.id; }
  get #goal() { return this.data.goal; }
  leave() { if (!this.shut) { this.shut = .001; this.emit('ui:back'); } }
  action(a) {
    if (this.shut) return; if (a === 'back') return this.leave();
    if (a === 'confirm') { if (this.t < .25) return; const q = this.items[this.sel], g = this.#goal; if (q.type === 'flip') { this.emit('ui:confirm'); return this.emit('ui:mapFlip', { rub: !this.data.rub }); } if (g && this.#is(q, g)) this.data.goal = null; else this.data.goal = q.type === 'mark' ? { place: q.p.id, x: q.m.x, y: q.m.y, id: q.m.id, label: q.m.label } : { place: q.p.id, id: null, label: q.p.name }; this.sew = 0; this.stamp = 1; this.emit('ui:confirm'); return this.emit('ui:goal', { goal: this.data.goal }); }
    const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[a]; if (!d) return; const o = this.items[this.sel]; let best = -1, score = 1e9;
    this.items.forEach((q, i) => { const x = q.x - o.x, y = q.y - o.y, along = x * d[0] + y * d[1], side = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (i === this.sel || along < 3) return; const s = along + side * 2.1 + (side > along * 1.6 ? 60 : 0); if (s < score) { score = s; best = i; } }); if (best > -1) this.pick(best);
  }
  pick(i) { if (i !== this.sel) { this.sel = i; this.emit('ui:move'); } }
  hover(x, y) { let best = -1, bd = 1e9; this.items.forEach((q, i) => { const d = Math.hypot(q.x - x, q.y - y); if (d < q.r + 3 && d < bd) { bd = d; best = i; } }); if (best > -1) this.pick(best); return best > -1; }
  press() { return 'confirm'; }
  update(dt) {
    this.t += dt; this.sew += dt; this.stamp = Math.max(0, this.stamp - dt * 4); this.lift = this.lift.map((f, i) => toward(f, i === this.sel ? 1 : 0, 14, dt));
    if (this.shut) { this.shut += dt; if (this.shut > .22) { this.shut = 0; this.emit('ui:mapClose'); } return; }
    if (this.t > .3) for (const [id, v] of this.drawn) if (v < 1) { if (v <= 0 && v + dt > 0) this.emit('ui:drop'); this.drawn.set(id, Math.min(1, v + dt * .62)); }
  }
  /** Papír se spočítá jednou: vlákna, sklady, skvrna od čaje, otrhaný kraj. */
  #paper() {
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d');
    for (let y = 0; y < H; y++) { const l = 7 + noise(3, y / 9, 5) * 5 + hash(y, 3) * 2, r = W - 7 - noise(8, y / 11, 6) * 5 - hash(y, 4) * 2; for (let x = 0; x < W; x++) {
      const t = 5 + noise(x / 14, 2, 7) * 4 + hash(x, 5) * 1.5, b = H - 5 - noise(x / 12, 4, 8) * 5 - hash(x, 6) * 1.5; if (x < l || x > r || y < t || y > b) { g.fillStyle = PAL.ink; g.fillRect(x, y, 1, 1); continue; }
      const edge = Math.min(x - l, r - x, y - t, b - y), fold = [160, 320].some(f => Math.abs(x - f - noise(1, y / 40, f) * 3) < 1) || Math.abs(y - 135 - noise(x / 50, 1, 3) * 3) < 1, crease = [160, 320].some(f => x - f > 1 && x - f < 9) || y - 135 > 1 && y - 135 < 7, n = noise(x / 46, y / 34, 11) + (noise(x / 9, y / 3, 12) - .5) * .25, tea = Math.abs(Math.hypot((x - 428) / 1.05, y - 214) - 24 - noise(x / 8, y / 8, 2) * 2), by = BAYER[(y & 3) * 4 + (x & 3)];
      const c = edge < 1.5 ? W4 : fold ? B3 : tea < 1.3 && noise(x / 10, y / 10, 9) > .35 ? W5 : edge < 7 && by > edge / 7 ? D2 : n > .72 && by < (n - .72) * 4 ? B5 : crease && by < .3 ? B3 : n < .3 && by < (.3 - n) * 3 ? D2 : B4; g.fillStyle = HEX[c]; g.fillRect(x, y, 1, 1); } }
    return cv;
  }
  draw(ctx) {
    const k = this.shut ? 1 - ease(this.shut / .22) : this.opts.calm ? 1 : ease(this.t / .28), { data, at } = this, px = (x, y, c) => { ctx.fillStyle = HEX[c]; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    this.sheet ??= this.#paper(); ctx.save(); ctx.translate(0, Math.round((1 - k) * H));
    ctx.fillStyle = PAL.ink; if (k < 1) ctx.fillRect(0, -3, W, 3); if (data.rub) { ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(this.sheet, 0, 0); ctx.restore(); } else ctx.drawImage(this.sheet, 0, 0);
    this.#rose(px); // cesty: vyšlapané tečky, k neznámému jen začnou
    const way = p => { const [ax, ay] = at[p.a], [bx, by] = at[p.b], n = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / n, ny = (bx - ax) / n, bend = (hash(ax, by) - .5) * 26; return q => [ax + (bx - ax) * q + nx * Math.sin(q * PI) * bend, ay + 6 + (by - ay) * q + ny * Math.sin(q * PI) * bend]; };
    const long = p => Math.hypot(at[p.b][0] - at[p.a][0], at[p.b][1] - at[p.a][1]);
    for (const p of data.paths) { const f = way(p), n = long(p), both = data.places.find(q => q.id === p.a).seen && data.places.find(q => q.id === p.b).seen, first = data.places.find(q => q.id === p.a).seen; for (let i = 32; i < n - 32; i += 5) { const q = i / n, faint = !both && (first ? q > .62 : q < .38); if (faint) continue; const [x, y] = f(q); px(x, y, W2); px(x + 1, y, W2); if (both) px(x, y + 1, W4); } }
    for (const { p } of this.items.filter(q => q.type === 'place')) this.#place(ctx, px, p, ...at[p.id]);
    this.#route(px, way, long);
    this.items.forEach((q, i) => { if (q.type === 'mark') this.#icon(px, q, this.lift[i]); if (q.type === 'flip') this.#corner(px, this.lift[i]); });
    this.#here(px, ctx);
    this.items.forEach((q, i) => { const f = this.lift[i]; if (f < .05) return; const w = (q.type === 'place' ? 38 : 8) * f, y = q.y + (q.type === 'place' ? 22 : 7); for (let s = 0; s < 2; s++) for (let j = -w; j <= w; j++) px(q.x + j, y + s * 2 + Math.sin(j * .16 + i + s * 2) * .9 + j * .03, s && Math.abs(j) > w * .7 ? B4 : W2); });
    this.#caption(ctx); ctx.restore();
  }
  /** Ohnutý roh: tudy se papír otočí na druhou stranu. */
  #corner(px, f) { const n = Math.round(26 + f * 9), x0 = W - 10, y0 = H - 9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x0 - i, Y = y0 - j; if (i + j < n) px(X, Y, i + j < 3 ? P2 : P3); } for (let j = 0; j <= n; j++) for (let i = n - j; i <= n && i + j <= n * 1.62; i++) { const e = i + j - n; px(x0 - i, y0 - j, e < 1 ? W2 : (i === n || j === n) ? W3 : e < 4 ? B5 : (i * 3 + j) % 11 ? D2 : W5); } }
  /** Růžice, jak ji hrdina odkoukal z lodi, a pár čar větru v prázdnu. */
  #rose(px) {
    const x = 46, y = 48; for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 - PI / 2, r = k % 2 ? 7 : k ? 13 : 18; for (let i = 3; i < r; i++) { px(x + Math.cos(a) * i, y + Math.sin(a) * i, W1); if (!(k % 2) && i < r * .6) px(x + Math.cos(a) * i + Math.sin(a), y + Math.sin(a) * i - Math.cos(a), W3); } } for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; if (i % 5) px(x + Math.cos(a) * 9, y + Math.sin(a) * 9, W3); }
    for (const [a, b, n] of [[120, 36, 34], [146, 43, 22], [222, 190, 30], [246, 197, 18], [352, 24, 26]]) for (let i = 0; i < n; i++) px(a + i, b + Math.sin(i / n * PI * 2) * 2, i > n - 5 ? B3 : B2);
  }
  #place(ctx, px, p, x, y) {
    const v = this.drawn.get(p.id) ?? 0;
    if (!p.seen) { for (let i = 0; i < 46; i += 1) { const a = i / 46 * PI * 2; if (i % 4 < 2) px(x + Math.cos(a) * 17, y - 3 + Math.sin(a) * 11, B2); } this.#glyph(px, ICON.otaznik, x - 4, y - 8, 1, { i: B1 }); return; }
    if (v <= 0) return; const { ink, wash } = this.#art(p.id);
    const wet = clamp((v - .55) / .45); wash.forEach(([c, wx, wy, rx, ry], n) => { for (let j = -ry - 2; j <= ry + 2; j++) for (let i = -rx - 3; i <= rx + 3; i++) { const e = (i / rx) ** 2 + (j / ry) ** 2 + (noise((x + i) / 7, (y + j) / 5, n + 20) - .5) * .8; if (e < wet && !(e > .7 && BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] > .55)) px(x + wx + i, y + wy + j, c); } });
    const total = ink.length, done = clamp(v / .8) * total; ink.forEach((line, n) => { let left = clamp(done - n), all = 0; for (let i = 1; i < line.length; i++) all += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); left *= all;
      for (let i = 1; i < line.length && left > 0; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay) || 1, m = Math.min(d, left); for (let q = 0; q <= m; q += .5) { const X = x + ax + (bx - ax) * q / d, Y = y + ay + (by - ay) * q / d; px(X, Y, P2); if (hash(n * 7 + i, q * .3 | 0) > .72) px(X + 1, Y, P3); } left -= d; } });
  }
  /** Kresba místa ve skutečné velikosti na papíře. */
  #art(id) { return (this.cache ??= {})[id] ??= { wash: ART[id].wash.map(([c, ...n]) => [c, ...n.map(v => Math.round(v * K))]), ink: ART[id].ink.map(l => l.map(([a, b]) => [a * K, b * K])) }; }
  #glyph(px, rows, x, y, f, map = INK) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (map[r[i]]) px(x + i, y + j, map[r[i]]); }); }
  #icon(px, q, f) { const y = q.y - 5 - Math.round(f * 2), own = this.data.icons?.get(q.m.icon) ?? this.data.icons?.get(q.m.id); if (!q.m.known) return this.#glyph(px, ICON.otaznik, q.x - 5, y); if (own) own((i, j, c) => px(q.x + i, y + 5 + j, c)); else this.#glyph(px, ICON[q.m.icon] ?? ICON.hvezda, q.x - 5, y); }
  /** Nit prošije papír od hrdiny k cíli. */
  #route(px, way, long) {
    const { goal, route = {}, here } = this.data; if (!goal) return; const ids = route[goal.place] ?? [], end = this.items.find(q => this.#is(q, goal)) ?? this.items.find(q => q.p.id === goal.place), pts = [], [hx, hy] = this.#spot();
    pts.push([hx, hy]); for (let i = 1; i < ids.length; i++) { const p = this.data.paths.find(q => q.a === ids[i - 1] && q.b === ids[i] || q.b === ids[i - 1] && q.a === ids[i]); if (!p) continue; const f = way(p), n = long(p) / 6 | 0; for (let j = 1; j < n; j++) pts.push(f(p.a === ids[i - 1] ? j / n : 1 - j / n)); } pts.push([end.x, end.y + (end.type === 'place' ? 6 : 0)]);
    let run = this.opts.calm ? 1e9 : this.sew * 340, s = 0; for (let i = 1; i < pts.length && run > 0; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.hypot(c - a, d - b) || 1; for (let q = 0; q < n && run > 0; q++, s++, run--) { const x = a + (c - a) * q / n, y = b + (d - b) * q / n; if (s % 8 < 6) { px(x, y + 1, W4); px(x, y, R2); if (s % 8 === 2) px(x, y - 1, R3); } } }
    if (run > 0) { const x = end.x, y = end.y - (end.type === 'place' ? 33 : 10); for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; px(x + e * (4 - Math.cos(a) * 4), y - Math.sin(a) * 2.4, i % 5 ? R2 : R3); } px(x, y, R1); px(x - 1, y + 1, R2); px(x + 1, y + 1, R2); px(x - 2, y + 3, R2); px(x + 2, y + 3, R2); px(x, y + 1, R1); }
  }
  #spot() { const { place, k } = this.data.here, [x, y] = this.at[place]; return [x + (k - .5) * 56, y + 13]; }
  #here(px) { const [x, y] = this.#spot(), b = this.opts.calm ? 0 : Math.abs(Math.sin(this.t * 3)) * 2; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = i * i + j * j; if (d < 12) px(x + i, y - 5 - b + j, d > 7 ? P2 : i + j < -1 ? R3 : R2); } for (let j = 0; j < 4 + b; j++) px(x, y - 1 - b + j, P2); px(x - 1, y + 3, W3); px(x + 1, y + 3, W3); }
  #caption(ctx) {
    const q = this.items[this.sel], { text, here } = this.data, on = this.#goal && this.#is(q, this.#goal), name = q.type === 'mark' ? q.m.known ? q.m.label : '?' : q.p.seen ? q.p.name : '? ? ?', line = q.type === 'mark' ? q.p.name : q.p.id === here.place && q.p.seen ? `${text.kde} ${q.p.text}` : q.p.seen ? q.p.text : text.prazdno;
    const w = measure(name, 2); drawText(ctx, name, 24, 226, HEX[P2], { k: 2, shade: null }); if (on) for (let i = 0; i < w; i++) if (i % 8 < 6) { ctx.fillStyle = HEX[R2]; ctx.fillRect(24 + i, 243, 1, 1); }
    drawText(ctx, line, 34 + w, 233, HEX[W2], { shade: null }); drawText(ctx, q.type === 'flip' ? text.otoc : on ? text.zrus : text.napoveda, 24, 249, HEX[B1], { shade: null });
  }
}
