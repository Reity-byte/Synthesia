// Lidé z cechu: stejná kostra, pohyb i zbraně jako hrdina, jiná podoba a jeden doplněk, podle kterého je poznáte i zády.
// Červená nit na zápěstí patří jen hrdinovi, tady místo ní zůstane kůže.
import data from '../design/cech.json' with { type: 'json' };
import { C } from './palette.js';
import { Pix } from './pix.js';
import { HeroArt } from './cast.js';
import { OX, OY, POSES } from './rig.js';
import { SKIN, bodyOf, dressed } from './look.js';
import { arm, head } from './scenes/crowd.js';
const { P1, P2, P3, P4, P5, V1, V2, V3, V4, W1, W2, W3, W4, W5, S1, S2, S3, B1, B2, B3, B4, B5, F3, A1, A2, A3 } = C;

/** Tvar bez obrysu přes hotovou postavu; tmavý lem jen směrem ven, aby se nerozbil obličej. */
const EXTRA = {
  vousy(p, x, y) { p.poly([[x + 4, y + 10], [x + 13, y + 10], [x + 12, y + 15], [x + 9, y + 19], [x + 6, y + 16]], S1); p.line(x + 7, y + 12, x + 9, y + 17, W5); p.line(x + 10, y + 12, x + 10, y + 16, S2); p.line(x + 5, y + 16, x + 9, y + 20, P1); p.line(x + 9, y + 20, x + 13, y + 15, P1); p.rect(x + 9, y + 11, 3, 1, P1); },
  vousy_sede(p, x, y) { p.poly([[x + 4, y + 10], [x + 13, y + 10], [x + 11, y + 14], [x + 7, y + 14]], B2); p.line(x + 6, y + 11, x + 9, y + 14, B4); p.rect(x + 9, y + 11, 3, 1, P1); p.line(x + 6, y + 15, x + 12, y + 14, P1); },
  pas(p, x, y, { hx, hy }) { p.rect(hx - 7, hy - 3, 15, 3, W1); p.rect(hx - 7, hy - 3, 15, 1, W3); p.rect(hx + 1, hy - 4, 4, 5, W5); p.rect(hx + 2, hy - 3, 2, 3, W2); },
  kapuce(p, x, y) { p.poly([[x + 1, y + 13], [x - 1, y + 7], [x + 1, y + 1], [x + 6, y - 2], [x + 11, y], [x + 13, y + 4], [x + 9, y + 3], [x + 6, y + 5], [x + 5, y + 12]], V2); p.line(x + 1, y + 2, x + 6, y - 2, V3); p.line(x + 6, y - 2, x + 11, y, V3); p.line(x + 13, y + 5, x + 9, y + 4, V1); p.line(x + 6, y + 6, x + 5, y + 12, V1); p.line(x - 1, y + 2, x - 2, y + 7, P1); p.line(x - 2, y + 7, x, y + 14, P1); p.line(x, y, x + 6, y - 3, P1); p.line(x + 6, y - 3, x + 12, y - 1, P1); },
  sal(p, x, y, { sway }) { p.poly([[x + 2, y + 12], [x + 13, y + 12], [x + 12, y + 16], [x + 3, y + 16]], A2); p.line(x + 3, y + 12, x + 12, y + 12, A3); const e = x - 3 + sway; p.poly([[x + 3, y + 13], [x + 5, y + 16], [e + 2, y + 25], [e - 2, y + 23]], A1); p.line(x + 3, y + 13, e - 1, y + 23, A2); p.line(e - 2, y + 24, e + 2, y + 26, W5); },
  satek(p, x, y) { p.poly([[x + 1, y + 5], [x + 3, y], [x + 8, y - 1], [x + 12, y + 2], [x + 13, y + 5]], W3); p.line(x + 1, y + 5, x + 13, y + 5, W2); p.line(x + 4, y, x + 9, y, W5); p.px(x + 6, y + 2, B5); p.px(x + 10, y + 3, B5); p.px(x + 4, y + 3, B5); p.poly([[x + 1, y + 4], [x - 3, y + 6], [x - 1, y + 8]], W3); p.line(x + 2, y - 1, x + 9, y - 2, P1); },
  pero(p, x, y) { p.line(x + 2, y + 7, x - 4, y - 2, B5); p.line(x + 1, y + 7, x - 4, y, B3); p.line(x - 5, y - 2, x, y + 7, P1); },
  brasna(p, x, y, { hx, hy, sx, sy }) { p.line(sx + 4, sy, hx - 6, hy, W2); p.rect(hx - 10, hy - 1, 9, 8, P1); p.rect(hx - 9, hy, 7, 6, W3); p.rect(hx - 9, hy, 7, 2, W4); p.rect(hx - 8, hy - 3, 5, 3, B4); },
  celenka(p, x, y, { sway }) { p.rect(x + 2, y + 5, 12, 2, W5); p.rect(x + 2, y + 6, 12, 1, W4); p.line(x + 2, y + 6, x - 3 + sway * .6, y + 9, W5); p.line(x + 2, y + 7, x - 1 + sway * .5, y + 12, W4); },
  kozesina(p, x, y, { sx, sy }) { for (let i = -8; i <= 8; i += 2) { const j = Math.abs(i) * .28; p.disc(sx + i, sy + 1 + j, 2.6, i & 2 ? B2 : B3); p.px(sx + i, sy - 1 + j, B4); } p.line(sx - 10, sy + 5, sx - 6, sy + 6, P1); p.line(sx + 5, sy + 6, sx + 10, sy + 5, P1); },
  klobouk(p, x, y) { p.rect(x - 2, y + 3, 18, 2, P3); p.rect(x - 2, y + 3, 18, 1, P5); p.poly([[x + 2, y + 3], [x + 3, y - 4], [x + 11, y - 3], [x + 12, y + 3]], P4); p.line(x + 3, y - 4, x + 10, y - 3, P5); p.rect(x + 2, y + 1, 11, 2, W4); p.line(x + 3, y + 1, x - 2, y - 6, A3); p.line(x + 2, y + 1, x - 3, y - 5, A2); p.line(x - 3, y + 5, x + 16, y + 5, P1); },
  kukla(p, x, y) { p.poly([[x + 1, y + 13], [x + 1, y + 4], [x + 4, y], [x + 10, y], [x + 13, y + 4], [x + 13, y + 6], [x + 5, y + 6], [x + 5, y + 12]], P3); p.line(x + 3, y + 1, x + 9, y, P5); p.poly([[x + 4, y + 10], [x + 14, y + 10], [x + 12, y + 14], [x + 4, y + 14]], P3); p.line(x + 5, y + 10, x + 13, y + 10, P4); },
  zavoj(p, x, y, { sway }) { p.poly([[x + 5, y + 4], [x + 13, y + 4], [x + 11, y], [x + 6, y - 1], [x + 2, y + 1], [x, y + 6], [x - 2 + sway * .5, y + 20], [x + 4 + sway * .3, y + 20], [x + 4, y + 9]], B4); p.line(x + 3, y + 1, x + 10, y, B5); p.line(x + 1, y + 6, x + sway * .4, y + 19, B3); p.line(x + 4, y + 9, x + 4 + sway * .3, y + 19, B2); p.rect(x + 5, y + 4, 9, 1, B2); p.line(x - 1, y + 6, x - 3 + sway * .5, y + 20, P1); },
  rouska(p, x, y) { p.poly([[x + 4, y + 9], [x + 14, y + 9], [x + 12, y + 14], [x + 5, y + 14]], A1); p.line(x + 4, y + 9, x + 13, y + 9, A2); p.line(x + 1, y + 8, x + 4, y + 9, A1); },
};
const BENCH = t => ({ ...POSES.sit(t), hy: -9, hx: -4, lean: 1, f: [6, 0], b: [3, 0], hf: [7, 6], hb: [6, 6] });

export class MemberArt extends HeroArt {
  constructor(id) { super(); const p = this.who = data.lide.find(q => q.id === id); this.look = p.vzhled; this.t = id.length * .7 + p.mzda; }
  reset(x = 0, y = 0) { super.reset(x, y); this.thread = this.thread.slice(0, 1); }
  tick(v, more) { return dressed(this.look, () => super.tick(this.posed(v), more)); }
  /** sit = sedí na lavici nebo na posteli. */
  posed(v) { return v.anim === 'bench' ? { ...v, pose: BENCH(Math.floor(this.t * 6) / 6) } : v; }
  draw(v) { return dressed(this.look, () => this.drawn(v)); }
  drawn(v) {
    const art = super.draw(v), { q, buf, wrist } = art, { leg, torso } = bodyOf(this.look), hx = OX + q.hx, hy = OY + q.hy + leg * q.hy / 11, sx = hx + q.lean, sy = hy - 9 - torso, s = SKIN[this.look.skin];
    const wx = Math.round(wrist[0] + OX + 1) - 1, wy = Math.round(wrist[1] + OY) - 1; buf.px(wx, wy, s[2]); buf.px(wx, wy + 1, s[1]);
    const x = Math.round(sx - 7 + q.hd[0]), y = Math.round(sy - 13 + q.hd[1]), at = { hx: Math.round(hx), hy: Math.round(hy), sx: Math.round(sx), sy: Math.round(sy), sway: Math.round(this.sway + Math.sin(this.t * 1.7) * .8) };
    for (const id of this.who.doplnek) EXTRA[id === 'vousy' && this.who.id === 'ctibor' ? 'vousy_sede' : id](buf, x, y, at);
    return art;
  }
  paint(easel, v) { return dressed(this.look, () => super.paint(easel, this.posed(v))); }
}
/** Zbraň člověka cechu pro kresbu: { druh, vzhled }. */
export const weaponOf = id => { const p = data.lide.find(q => q.id === id); return p.zbran ? { druh: p.zbran, vzhled: { kov: p.kov, rukojet: 'kuze' }, rarita: 'common', aura: null } : null; };

const vydra = new Pix(72, 76);
/** Vydra: stará převoznice. Vlněná čepice, dýmka, vesta s provazem u pasu. Stojí u zdi vesel, chodidla na (36, 66). */
export function drawVydra({ t, talking = false }) {
  const p = vydra; p.clear(); const X = 36, Y = 66, b = Math.sin(t * 1.7) > .3 ? 1 : 0, sh = 40 + b, S = [S1, S2, S3];
  for (const [x, c] of [[X - 4, P2], [X + 3, P3]]) { p.rect(x - 2, Y - 12, 5, 10, c); p.rect(x - 3, Y - 6, 7, 5, W2); p.rect(x - 3, Y - 6, 7, 1, W4); p.rect(x - 3, Y - 1, 9, 2, W1); }
  p.poly([[X - 7, sh], [X + 6, sh], [X + 9, sh + 8], [X + 8, Y - 9], [X - 9, Y - 9], [X - 9, sh + 7]], A1); p.poly([[X - 7, sh], [X - 1, sh], [X - 3, Y - 9], [X - 9, Y - 9], [X - 9, sh + 7]], P3); for (let y = sh + 3; y < Y - 10; y += 3) p.line(X, y, X + 7, y, A2);   // svetr s pruhy
  p.rect(X - 9, Y - 17, 18, 2, W5); p.rect(X - 9, Y - 16, 18, 1, W3); p.disc(X + 5, Y - 14, 2.4, W4); p.line(X + 5, Y - 12, X + 6, Y - 6, W5);
  arm(p, X - 7, sh + 3, X - 4, Y - 14, [P2, P3], S, -2);
  p.disc(X, sh - 6, 6.6, B3); head(p, X + 1.5, sh - 6, 5, S, 1, { blink: t % 3.7 < .13, mouth: talking && Math.floor(t * 9) % 2 ? 'open' : '' }); p.line(X - 6, sh - 5, X - 8, sh + 4, B3); p.line(X - 5, sh - 4, X - 7, sh + 5, B4); p.px(X - 7, sh + 6, W5);   // šedý cop
  p.poly([[X - 6, sh - 8], [X - 5, sh - 14], [X, sh - 16], [X + 6, sh - 13], [X + 7, sh - 8]], V3); p.rect(X - 7, sh - 9, 15, 3, V2); p.rect(X - 7, sh - 9, 15, 1, V4); p.line(X - 3, sh - 14, X - 2, sh - 10, V4); p.disc(X - 1, sh - 16, 1.6, V4);
  const h = talking ? sh + 3 : sh + 1; arm(p, X + 6, sh + 3, X + 12, h, [A1, A2], S, 3); p.line(X + 7, sh - 2, X + 12, h - 2, W2); p.rect(X + 11, h - 5, 4, 4, W1); p.rect(X + 11, h - 5, 4, 1, Math.sin(t * 1.3) > 0 ? F3 : W3);
  p.outline(P1); return { buf: p, ox: X, oy: Y };
}
