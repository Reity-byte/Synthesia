// Rozhovor bez okna: řeč visí u mluvčího na tahu štětcem, odpovědi stoupají od hrdiny.
import { W, PAL, clamp, toward } from './palette.js';
import { drawText, measure } from './font.js';
import { drawBrush } from './brush.js';
import { drawRing } from './ring.js';
import { TALK } from './style.js';
import { T } from './strings.cs.js';
import { inForm } from '../../art/look.js';
// jak kdo mluví: rychlost, velikost, třes
const VOICE = { zvon: { speed: .5, k: 2 }, dav: { speed: 1.6, k: 2 }, cvrcek: { speed: 1.5, shake: 1 }, vrana: { speed: 1.4 }, jira: { speed: .8 }, mysl: { speed: .8, thought: true } };
const MEMORY = /^\[Vzpomínka\]\s*/;
export function wrap(s, width, k = 1) { const out = []; let line = ''; for (const w of inForm(s).split(' ')) { const t = line ? line + ' ' + w : w; if (line && measure(t, k) > width) { out.push(line); line = w; } else line = t; } return [...out, line]; }

/** Zalomí tak, aby řádky byly podobně dlouhé a nezůstalo osamocené slovo. */
export function balance(s, width, k = 1) { const n = wrap(s, width, k).length; let w = width; while (n > 1 && wrap(s, w - 6, k).length === n && w > 40) w -= 6; return wrap(s, w, k); }

/** Podmínky z design/*.json: `navraty>0`, `prani==klic`, `a&&b`, `!a`. Žádný eval. */
export function check(expr, vars) {
  return !expr || expr.split('||').some(o => o.split('&&').every(p => { p = p.trim(); const m = p.match(/^([\w.]+)\s*(==|!=|>=|<=|>|<)\s*([\w.]+)$/);
    if (!m) return p[0] === '!' ? !vars[p.slice(1)] : !!vars[p];
    const a = vars[m[1]] ?? 0, b = isNaN(m[3]) ? m[3] === 'true' ? true : m[3] === 'false' ? false : m[3] : +m[3];
    return { '==': a === b, '!=': a !== b, '>': a > b, '<': a < b, '>=': a >= b, '<=': a <= b }[m[2]]; }));
}

/** Jedna replika. Použije ji i okřiknutí během hry (state.bark). at = bod nad hlavou mluvčího. */
export function drawSpeech(ctx, who, text, [ax, ay], { shown = Infinity, t = 1, seed = 1, calm = false } = {}) {
  const v = VOICE[who] || {}, k = v.k || 1, lh = TALK.line * k, lines = balance(text, TALK.width * (k > 1 ? 1.3 : 1), k), w = Math.max(...lines.map(l => measure(l, k))), h = lines.length * lh;
  const x = clamp(ax - w / 2, 18, W - 18 - w), y = Math.max(20, ay - 20 - h), grow = clamp(t / .18);
  if (!v.thought) { lines.forEach((l, i) => drawBrush(ctx, x - 13 - (i % 2) * 4, y + i * lh - 5 * k, measure(l, k) + 46 + (i % 2) * 6, lh + 5, PAL.ink, { grow, seed: seed + i * 3 }));
    for (let i = 0; i < 3; i++) { const q = i / 3, r = 5 - i * 1.5; ctx.fillStyle = PAL.ink; const px = clamp(ax, x + 6, x + w - 6), X = px + (ax - px) * q, Y = y + h + 1 + (ay - y - h - 4) * q; ctx.fillRect(X - r / 2 | 0, Y | 0, r | 0 || 1, Math.max(2, r - 1) | 0); } }
  else { ctx.save(); ctx.globalAlpha = .7; lines.forEach((l, i) => drawBrush(ctx, x - 9, y + i * lh - 3, measure(l, k) + 30, lh, PAL.ink, { grow, seed: seed + i * 3 })); ctx.restore(); }       // myšlenka má jen závoj, ale na cihlách se musí dát přečíst
  if (v.thought) for (let i = 0; i < 3; i++) { ctx.fillStyle = PAL.thoughts; ctx.fillRect(ax + i * 2 - 2 | 0, ay - 4 - i * 6 | 0, 1 + i, 1 + i); }
  if (T.names[who]) drawText(ctx, T.names[who], x, y - 12 - (k > 1 ? 5 : 0), PAL.hemp[3]);
  const tremble = v.shake && !calm ? Math.round(Math.sin(t * 38)) * .5 : 0; let left = shown;
  lines.forEach((l, i) => { if (left > 0) drawText(ctx, l.slice(0, left), x + tremble, y + i * lh + 1, v.thought ? PAL.thoughts : PAL.text[3], { k, shade: v.thought ? PAL.ink : null }); left -= l.length + 1; });
  return { x, y, w, h };
}

export class Dialogue {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.nodes = {}; this.vars = {}; this.at = {}; }
  /** { nodes: dialogy z JSON, start: id, vars: hodnoty pro podmínky, at: { kdo: [x, y] nad hlavou } } */
  enter({ nodes, start, vars = {}, at = {} }) { this.nodes = nodes; this.vars = vars; this.at = at; this.t = 0; this.over = false; this.goto(start); }
  goto(id) { const n = this.nodes[id]; if (!n || id[0] === '@') { this.over = true; return this.emit('ui:talkEnd', { go: id }); }
    this.id = id; this.node = n; this.lines = (n.radky || []).filter(r => check(r.kdyz, this.vars)).map(r => ({ ...r, text: inForm(r.text) })); this.options = (n.volby || []).filter(c => check(c.kdyz, this.vars)).map(c => ({ ...c, text: inForm(c.text) })).map(c => ({ ...c, memory: MEMORY.test(c.text), label: c.text.replace(MEMORY, ''), fresh: 0 }));
    if (n.efekt) this.emit('ui:effect', { effect: n.efekt, id }); this.i = -1; this.sel = 0; this.next(); }
  next() { this.i++; this.n = 0; this.lt = 0; this.ct = 0; if (this.i < this.lines.length) return; if (this.options.length) { this.i = this.lines.length - 1; this.n = 999; } else this.goto(this.node.do ?? '@konec'); }
  get line() { return this.lines[this.i]; }
  get full() { return this.n >= (this.line?.text.length ?? 0); }
  get choosing() { return this.options.length > 0 && this.i >= this.lines.length - 1 && this.full; }
  action(a) {
    if (this.over) return; if (a === 'back') return this.emit('ui:pause');
    if (this.choosing) { const d = { up: -1, down: 1 }[a], n = this.options.length; if (d) { this.sel = (this.sel + d + n) % n; this.emit('ui:move'); }
      if (a === 'confirm' && this.ct > .25) { const c = this.options[this.sel]; this.emit('ui:confirm'); this.emit('ui:choice', { from: this.id, text: c.text, go: c.do, set: c.nastav ?? null }); if (c.nastav) { const m = c.nastav.match(/^(\w+)=(\w+)$/); if (m) this.vars[m[1]] = m[2] === 'true' ? true : m[2]; } this.goto(c.do); }
    } else if (a === 'confirm') { if (!this.full) this.n = 999; else this.next(); }
  }
  spot(i) { const [hx] = this.at.hrdina || [W / 2], w = Math.max(...this.options.map(c => measure(c.label))) + 20; return [clamp(hx - w / 2, 24, W - 30 - w), 262 - (this.options.length - i) * 17]; }
  hover(x, y) { if (!this.choosing) return true; const i = this.options.findIndex((c, j) => { const [a, b] = this.spot(j); return x > a - 14 && x < a + measure(c.label) + 40 && y >= b - 5 && y < b + 12; }); if (i >= 0 && i !== this.sel) { this.sel = i; this.emit('ui:move'); } return i >= 0; }
  update(dt) { if (this.over || !this.line) return; this.t += dt; this.lt += dt; const was = this.n | 0; this.n += dt * TALK.speed * (VOICE[this.line.kdo]?.speed ?? 1);
    if ((this.n | 0) > was && !this.full && was % 2 === 0 && /\p{L}/u.test(this.line.text[was] || '')) this.emit('ui:say', { who: this.line.kdo });
    if (this.choosing) this.ct += dt; this.options.forEach((c, i) => c.fresh = toward(c.fresh, i === this.sel ? 1 : 0, 14, dt)); }
  draw(ctx) {
    if (this.over || !this.line) return; const calm = this.opts.calm, { kdo, text } = this.line, at = this.at[kdo === 'mysl' ? 'hrdina' : kdo] || [W / 2, 110];
    const b = drawSpeech(ctx, kdo, text, at, { shown: this.n | 0, t: this.lt, seed: this.i * 7 + text.length, calm });
    if (this.full && !this.choosing) { const o = calm ? 0 : Math.sin(this.t * 6) > 0 ? 1 : 0; ctx.fillStyle = PAL.hemp[3]; for (let i = 0; i < 3; i++) ctx.fillRect(b.x + b.w + 5 + i, b.y + b.h - 6 + i + o, 5 - i * 2, 1); }
    if (this.choosing) this.options.forEach((c, i) => { const a = clamp((this.ct - i * .07) / .16); if (!a) return; const [x, y] = this.spot(i), X = x + c.fresh * 8, w = measure(c.label), up = Math.round((1 - a) * 8);
      drawBrush(ctx, X - 12, y - 4 + up, w + 48, 15, c.fresh > .5 ? c.memory ? PAL.magic[0] : PAL.cloth[1] : PAL.ink, { grow: a, seed: i + 4 });
      if (c.memory) drawRing(ctx, X - 4, y + 4 + up, 5, c.fresh > .5 ? 0 : 1, { small: true });
      drawText(ctx, c.label, X + (c.memory ? 6 : 0), y + up, c.memory && c.fresh <= .5 ? PAL.magic[1] : PAL.text[c.fresh > .5 ? 3 : 2], { shade: null, alpha: a }); });
  }
}
