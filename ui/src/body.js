// Tělo: hrdina stojí ve tmě za víčky a z hrudi mu vede červená nit k uzlům, které si může uvázat.
// Co se dá uvázat, ví hra (s.who.tree z game/tree.js); tady se jen kreslí a vybírá. Uzel se váže podržením.
import { W, H, PAL, clamp, ease, toward, hash, BAYER } from './palette.js';
import { drawText, measure } from './font.js';
import { drawBrush } from './brush.js';
import { wrap } from './dialogue.js';
import { twice } from './look.js';
import { T } from './strings.cs.js';
import { RGB } from '../../art/palette.js';
import { drawHero, POSES, blend, OX, OY } from '../../art/rig.js';
const K = 4, CX = 240, FEET = 226, HOLD = .55, HEART = [CX + 2, 146];
/** Kde nit opouští tělo (part), kudy vede první uzel a kam se řadí další. side = -1 vlevo, 1 vpravo. */
const PLACE = { ramena: { part: [CX - 16, 130], y: 68, side: -1 }, ruce: { part: [CX - 24, 160], y: 122, side: -1 }, nohy: { part: [CX - 8, 206], y: 176, side: -1 }, hlava: { part: [CX + 8, 104], y: 82, side: 1 }, srdce: { part: [CX + 14, 148], y: 152, side: 1 } };
const FIRST = 64, STEP = 46;
export const nodeAt = (branch, i) => { const p = PLACE[branch]; return [CX + p.side * (FIRST + i * STEP), p.y + Math.round(Math.sin((i + 1) * 1.9 + p.y) * 3)]; };
/** Hrdina z palety ve 4× zvětšení, jako obrázek na plátně. Překreslí se jen při změně pózy. */
function portrait(cv, pose) {
  const px = twice(twice(drawHero(pose, {}).buf.d, 64, 64), 128, 128), g = cv.getContext('2d'), img = g.createImageData(256, 256);
  for (let i = 0; i < px.length; i++) if (px[i]) { const c = RGB[px[i]]; img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}
/** Malá postava na stránku „Kdo jsem“ (2×). */
export function drawSmall(ctx, x, feet, t, hot) {
  const { buf } = drawHero(POSES.idle(Math.floor(t * 8) / 8), {}), px = twice(buf.d, 64, 64), left = Math.round(x) - OX * 2, top = feet - OY * 2;
  const at = (i, j) => i >= 0 && j >= 0 && i < 128 && j < 128 ? px[j * 128 + i] : 0, run = (i, j, n, c) => { ctx.fillStyle = c; ctx.fillRect(left + i, top + j, n, 1); };
  if (hot) for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) run(i, j, 1, PAL.cloth[4]);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128;) { const c = px[j * 128 + i]; let n = 1; while (i + n < 128 && px[j * 128 + i + n] === c) n++; if (c) run(i, j, n, `rgb(${RGB[c].join()})`); i += n; }
}
export class Body {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.sel = null; this.t = 0; }
  enter(s) {
    this.t = 0; this.hold = 0; this.wait = true; this.burst = null; this.fresh = {}; this.grown = null; this.key = null; const all = this.nodes(s);
    if (!all.some(n => n.id === this.sel)) this.sel = null; this.sel = (s.who?.tree?.points > 0 ? all.find(n => n.open && !n.mute)?.id : null) ?? this.sel ?? all[0]?.id;
  }
  nodes(s) { return (s?.who?.tree?.branches ?? []).flatMap(b => b.nodes.map((n, i) => { const [x, y] = nodeAt(b.id, i); return { ...n, branch: b.id, mute: b.mute, i, x, y }; })); }
  pick(n) { if (!n || n.id === this.sel) return; this.sel = n.id; this.hold = 0; this.wait = true; this.emit('ui:move'); }
  action(a, s) {
    const all = this.nodes(s), me = all.find(n => n.id === this.sel); if (!me) return;
    const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[a];
    if (a === 'confirm') { if (!me.open || !(s.who.tree.points > 0)) this.emit('ui:deny'); return; }
    if (!d) return; let best = null, low = Infinity;                      // nejbližší uzel tím směrem, do strany se počítá dráž
    for (const n of all) { const x = n.x - me.x, y = n.y - me.y, along = x * d[0] + y * d[1], off = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (along < 8) continue; const far = along + off * 2.5; if (far < low) { low = far; best = n; } }
    this.pick(best);
  }
  hover(x, y, s) { const n = this.nodes(s).find(q => Math.abs(q.x - x) < STEP / 2 && y > q.y - 13 && y < q.y + 22); if (n) this.pick(n); return Boolean(n); }
  /** held = drží se potvrzení. Stisk, který obrazovku otevřel nebo uzel vybral jinde, se nepočítá, dokud se nepustí. */
  update(dt, s, held) {
    this.t += dt; const all = this.nodes(s), me = all.find(n => n.id === this.sel), can = me?.open && s.who.tree.points > 0;
    for (const n of all) this.fresh[n.id] = toward(this.fresh[n.id] ?? 0, n.id === this.sel ? 1 : 0, 12, dt);
    if (!held) this.wait = false;
    if (held && can && !this.wait) { this.hold += dt / HOLD; if (this.hold >= 1) { this.hold = 0; this.wait = true; this.burst = { id: me.id, t: 0 }; this.emit('ui:confirm'); this.emit('ui:grow', { id: me.id }); } }
    else this.hold = Math.max(0, this.hold - dt * 3);
    if (this.burst && (this.burst.t += dt) > 1.1) this.burst = null;
  }
  figure() {
    const t = Math.floor(this.t * 8) / 8, k = this.burst ? clamp(this.burst.t * 7) * clamp((1.1 - this.burst.t) * 4) : this.hold * .6, key = `${t} ${k.toFixed(2)}`;
    this.cv ??= Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    if (key !== this.key) { this.cv.getContext('2d').clearRect(0, 0, 256, 256); portrait(this.cv, k > 0 ? blend(POSES.idle(t), POSES.ready(t), k) : POSES.idle(t)); this.key = key; }
    return this.cv;
  }
  /** Teplo kolem těla: roste s každým uvázaným uzlem. Rastr, žádná průhlednost. */
  #glow(have) {
    const n = Math.min(20, have); if (this.halo?.n === n) return this.halo.cv;
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d'), R = 74 + n * 3;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = 1.75 - Math.hypot((x - CX) / 1.15, y - 158) / R * 1.75 + (BAYER[(y & 3) * 4 + (x & 3)] - .5); if (v > 1) { g.fillStyle = PAL.lid[v > 1.9 && n > 3 ? 1 : 0]; g.fillRect(x, y, 1, 1); } }
    this.halo = { n, cv }; return cv;
  }
  draw(ctx, s) {
    const tree = s.who?.tree; if (!tree) return; const all = this.nodes(s), box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    const calm = this.opts.calm, me = all.find(n => n.id === this.sel), show = ease(this.t / .5);
    ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, W, H); ctx.drawImage(this.#glow(all.filter(n => n.have).length), 0, 0);
    for (let x = -46; x <= 46; x++) { const h = Math.round(Math.sqrt(1 - (x / 47) ** 2) * 5); box(CX + x, FEET + 1 - h + 3, 1, h * 2, PAL.lid[Math.abs(x) < 30 ? 1 : 0]); }
    ctx.drawImage(this.figure(), CX - OX * K, FEET - OY * K);
    // nit: hrudí k části těla a odtud od uzlu k uzlu
    const wave = (i, y) => calm ? 0 : Math.sin(this.t * 1.6 + i / 13 + y) * .8;
    const string = (a, b, kind, bend = 5, part = 1) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))), end = n * part;
      for (let i = 0; i < end; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * bend + wave(i, a[1]) * Math.sin(k * Math.PI);
        if (kind === 'red') { box(x, y, 2, 2, PAL.cloth[i % 6 < 2 ? 1 : 2]); box(x, y, 1, 1, PAL.cloth[i % 6 < 3 ? 4 : 3]); } else if (i % 5 < (kind === 'open' ? 3 : 2)) box(x, y, 1, 1, kind === 'open' ? PAL.hemp[1] : PAL.lid[2]); } };
    for (const b of tree.branches) {
      const mine = all.filter(n => n.branch === b.id), { part, side, y } = PLACE[b.id] ?? {}; if (!part) continue;
      const any = mine[0].have; if (any) { string(HEART, part, 'red', 2, show); if (!calm) { const k = this.t * .7 % 1; box(HEART[0] + (part[0] - HEART[0]) * k, HEART[1] + (part[1] - HEART[1]) * k + Math.sin(k * Math.PI) * 2, 2, 2, PAL.text[3]); } }
      mine.forEach((n, i) => { const from = i ? [mine[i - 1].x, mine[i - 1].y] : part, tying = n.id === this.sel ? this.hold : 0; string(from, [n.x, n.y], n.have ? 'red' : n.open ? 'open' : 'far', 5, n.have ? show : 1); if (tying) string(from, [n.x, n.y], 'red', 5, tying); });
      drawText(ctx, b.name, mine.at(-1).x, mine.at(-1).y - 20, me?.branch === b.id ? PAL.hemp[3] : PAL.hemp[2], { align: 'center' });
    }
    for (const n of all) this.#knot(ctx, box, n, tree.points > 0);
    if (this.burst && !calm) { const n = all.find(q => q.id === this.burst.id), e = this.burst.t; if (n) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + hash(i), r = ease(e / .8) * (14 + hash(i, 2) * 16); if (e < .55 + hash(i, 3) * .4) box(n.x + Math.cos(a) * r, n.y + Math.sin(a) * r * .8 + e * e * 10, 2 - (e > .4), 2 - (e > .4), i % 3 ? PAL.cloth[4] : PAL.spark); } }
    drawText(ctx, T.body.title, 16, 12, PAL.text[3], { k: 2 });
    drawText(ctx, T.body.points(tree.points), W - 16, 12, PAL.text[tree.points ? 3 : 2], { align: 'right' }); drawText(ctx, T.body.next(tree.next), W - 16, 26, PAL.text[1], { align: 'right' });
    if (!me) return;
    const lines = wrap(me.text, 400), note = me.have ? T.body.have : !me.open ? T.body.locked : me.mute ? T.body.mute : null;
    drawText(ctx, note ? `${me.name}: ${note}` : me.name, CX, 234, PAL.hemp[3], { align: 'center' }); lines.slice(0, 1).forEach(l => drawText(ctx, l, CX, 246, PAL.text[3], { align: 'center' }));
    drawText(ctx, T.body.hint[me.open && tree.points > 0 ? 'grow' : 'look'], CX, 259, PAL.text[1], { align: 'center' });
  }
  #knot(ctx, box, n, points) {
    const f = this.fresh[n.id] ?? 0, hot = f > .5, C = n.have ? PAL.cloth : PAL.hemp, x = n.x, y = n.y, r = n.have ? 7 : 5, beat = n.open && points && !this.opts.calm ? Math.sin(this.t * 4 + n.y) > 0 : false;
    if (f > .1) { const w = measure(n.name) + 26; drawBrush(ctx, x - w / 2, y + 9, w, 13, PAL.lid[1], { grow: f, seed: n.i + 3 }); }
    for (let j = -r - 1; j <= r + 1; j++) { const q = Math.round(Math.sqrt(Math.max(0, (r + 1.4) ** 2 - j * j))); box(x - q, y + j, q * 2 + 1, 1, PAL.ink); }
    if (n.have) {                                                            // uvázaný uzel: smyčky přes sebe, volné konce do stran
      for (const d of [-1, 1]) for (let i = 4; i < 11; i++) { const w = i > 8 ? 1 : 2; box(x + d * i, y + Math.round((i - 4) * .35) + 1, 1, w + 1, C[1]); box(x + d * i, y + Math.round((i - 4) * .35) + 1, 1, w - 1 || 1, C[3]); }
      for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) { if ((i / 7.4) ** 2 + (j / 5.4) ** 2 > 1) continue; const band = (i + j * 1.4 + 40) % 5 | 0, over = Math.abs(i - j * .4) < 2.6; box(x + i, y + j, 1, 1, over ? C[(j + 9) % 3 ? 3 : 4] : C[band === 0 ? 1 : j < -2 ? 4 : j < 2 ? 2 : 1]); }
    } else {                                                                 // volné oko: čeká, až jím nit projde
      const c = n.open ? hot || beat ? PAL.hemp[3] : PAL.hemp[2] : PAL.lid[2]; for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; box(x + Math.cos(t) * r, y + Math.sin(t) * r, 2, 2, Math.sin(t) > .3 && n.open ? PAL.hemp[1] : c); }
      if (n.open && this.hold && n.id === this.sel) for (let a = 0; a < 40 * this.hold; a++) { const t = a / 40 * Math.PI * 2 - 1.57; box(x + Math.cos(t) * r, y + Math.sin(t) * r, 2, 2, PAL.cloth[4]); }
    }
    drawText(ctx, n.name, x, y + 12, PAL.text[hot ? 3 : n.have ? 2 : n.open ? 2 : 1], { align: 'center' });
  }
}
