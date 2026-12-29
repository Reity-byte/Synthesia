// Hlavní menu: malované nápisy na zdi. Výběr = kde visí lucerna.
import { W, H, toward, clamp, PAL } from './palette.js';
import { Stone } from './surface.js';
import { Lettering, circle } from './lettering.js';
import { drawText, measure } from './font.js';
import { MENU as M, SIZE } from './style.js';
import { T } from './strings.cs.js';
function drawLamp(ctx, { x, y, swing = 0 }, t) {
  const F = PAL.lamp.fire, dot = (i, j, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i - swing * (j + 8) / 8), Math.round(y + j), w, h); };
  for (let j = -16; j < -8; j++) dot(j & 1 ? 0 : -.6, j, 1, 1, PAL.lamp.rim); // řetízek
  dot(-3, -9, 7, 1, PAL.ink); dot(-2, -8, 5, 1, PAL.lamp.rim); dot(-4, -7, 9, 1, PAL.lamp.rim); dot(-5, -6, 11, 1, PAL.ink);
  for (let j = -5; j < 6; j++) { const w = j < -3 || j > 4 ? 3 : 4; dot(-w - 1, j, w * 2 + 3, 1, PAL.ink); dot(-w, j, w * 2 + 1, 1, F[1]); dot(-w, j, 1, 1, PAL.lamp.frame); dot(w, j, 1, 1, PAL.lamp.frame); }
  const f = Math.sin(t * 9) > .2 ? 1 : 0; dot(-2, -2 - f, 5, 6 + f, F[2]); dot(-1, 0 - f, 3, 4 + f, F[3]);
  dot(-4, 6, 9, 1, PAL.lamp.rim); dot(-5, 7, 11, 1, PAL.ink);
}
export class Menu {
  constructor(emit, opts) { this.emit = emit; this.opts = opts; this.wall = new Stone({ ...M.wall, ramp: PAL.wall }); this.light = { x: 40, y: -30, r: M.light.radius, power: 0 }; this.enter(); }
  enter() { this.t = 0; this.page = 'root'; this.leaving = null; this.title = Lettering.text(T.title, M.title.x, M.title.y, SIZE.title); this.build(); }
  build(state = {}) {
    this.pt = 0; this.sel = 0; this.saved = !!state.hasSave;
    if (this.page === 'root') {
      const names = [...(this.saved ? ['continue'] : []), 'new', 'settings'];
      this.items = names.map((id, i) => ({ id, c: Lettering.text(T.menu[id], M.items.x, M.items.y + i * M.items.gap, SIZE.item), fresh: 0 }));
      this.items.forEach(o => { o.lamp = [M.items.x - 22, o.c.y + 8]; o.hit = [M.items.x - 16, o.c.y - 6, o.c.w + 34, M.items.gap]; });
      this.sub = this.saved ? T.day(state.day) : '';
    } else {
      this.ask = Lettering.text(T.difficulty.ask, 240, 34, SIZE.heading, 'center');
      const col = (id, cx, marks) => ({ id, cx, cy: 128, fresh: 0, marks, c: Lettering.text(T.difficulty[id][0], cx, 152, SIZE.item, 'center'), lamp: [cx, 77], hit: [cx - 100, 74, 200, 150] });
      const run = Array.from({ length: 12 }, (_, i) => Lettering.strokes(circle(14), 282 + i * 20, 114, 3)); // řetěz kroužků, který zeď nepojme
      this.items = [col('normal', 128, [0, 1, 2].map(i => Lettering.strokes(circle(15), 90 + i * 38, 114, 3))), col('easy', 352, run)];
    }
  }
  go(page, state) { this.leaving = { t: 0, then: () => { this.page = page; this.build(state); } }; }
  hover(x, y, state) { if (this.leaving) return; const i = this.items.findIndex(({ hit: [a, b, w, h] }) => x >= a && x < a + w && y >= b && y < b + h); if (i >= 0 && i !== this.sel) { this.sel = i; this.emit('ui:move'); } return i >= 0; }
  action(a, state) {
    if (this.leaving) return;
    if (this.pt < .5 && a === 'confirm') { this.pt = 3; return; }
    const d = { up: -1, left: -1, down: 1, right: 1 }[a];
    if (d) { const n = clamp(this.sel + d, 0, this.items.length - 1); if (n !== this.sel) { this.sel = n; this.emit('ui:move'); } }
    if (a === 'back' && this.page === 'difficulty') { this.emit('ui:back'); this.go('root', state); }
    if (a === 'confirm') { const { id } = this.items[this.sel]; this.emit('ui:confirm');
      if (id === 'new') this.go('difficulty', state);
      else if (id === 'settings') this.leaving = { t: 0, then: () => this.emit('ui:settings') };
      else if (id === 'continue') this.leaving = { t: 0, then: () => this.emit('ui:continue') };
      else this.leaving = { t: 0, then: () => this.emit('ui:newGame', { difficulty: id }) }; }
  }
  update(dt, state) {
    this.t += dt; this.pt += dt;
    if (!!state.hasSave !== this.saved && this.page === 'root' && !this.leaving) this.build(state);
    if (this.leaving) { this.leaving.t += dt / .7; if (this.leaving.t >= 1) { const f = this.leaving.then; this.leaving = null; f(); } }
    const o = this.items[this.sel], L = this.light, sway = this.opts.calm ? 0 : 1;
    const px = L.x; L.x = toward(L.x, o.lamp[0], 8, dt); L.y = toward(L.y, o.lamp[1], 8, dt); L.swing = toward(L.swing || 0, clamp((L.x - px) / dt / 60, -3, 3) * sway + Math.sin(this.t * 1.6) * .6 * sway, 5, dt || .001);
    L.power = toward(L.power, M.light.power + sway * (Math.sin(this.t * 11) * .025 + Math.sin(this.t * 6.3) * .03), 3, dt);
    this.items.forEach((it, i) => it.fresh = toward(it.fresh, i === this.sel ? 1 : 0, 9, dt));
  }
  draw(ctx, img) {
    const L = this.light, root = this.page === 'root', wash = this.leaving ? this.leaving.t : 0;
    this.wall.render(img, [{ ...L, x: L.x + 14 }, { x: 300, y: -30, r: 260, power: .5 }], M.light.ambient); ctx.putImageData(img, 0, 0);
    if (root) this.title.draw(ctx, { write: this.t / 1.5, fresh: 1, wash });
    else this.ask.draw(ctx, { write: this.pt / .8, fresh: 1, wash });
    this.items.forEach((it, i) => {
      const at = root ? this.pt - (this.t < 3 ? 1 : .1) - i * .2 : this.pt - .4 - i * .25;
      it.c.draw(ctx, { write: at / .5, fresh: it.fresh, wash });
      it.marks?.forEach((m, j) => m.draw(ctx, { write: (at - j * .09) / .14, fresh: it.fresh * clamp(1.2 - (it.id === 'easy' ? j * .08 : 0)), wash }));
      if (!root && at > .4) { const c = it.fresh > .5 ? PAL.text[3] : PAL.text[2], a = clamp((at - .4) * 3) * (1 - wash), D = T.difficulty[it.id];
        drawText(ctx, D[1], it.cx, 180, it.fresh > .5 ? PAL.hemp[3] : PAL.text[1], { align: 'center', alpha: a });
        drawText(ctx, D[2], it.cx, 197, c, { align: 'center', alpha: a }); drawText(ctx, D[3], it.cx, 210, c, { align: 'center', alpha: a }); }
    });
    drawLamp(ctx, L, this.opts.calm ? 0 : this.t);
    if (root && this.sub && this.pt > 1.6 && !wash) drawText(ctx, this.sub, M.items.x + 14 + this.items[0].c.w, this.items[0].c.y + 13, PAL.text[2]);
    if (this.pt > 1.2 && !wash) drawText(ctx, root ? T.hint.pick : T.hint.side, root ? M.items.x : 240, 250, PAL.text[1], { align: root ? 'left' : 'center' });
  }
}
