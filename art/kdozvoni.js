// Kdo zvoní: hrdinova vlastní podoba po čtyřiceti letech u lana. Stejná kostra i tvář, bílé neostříhané vlasy, kabát ze zvonice.
// Zbraň je konec zvonového lana: vlněný úchop s pruhy a železný hák, který drží srdce zvonu.
import { C } from './palette.js';
import { Pix } from './pix.js';
import { asLook, dressed } from './look.js';
import { track, trail, glint } from './motion.js';
import { drawHero, POSES, TAU, OX as HX, OY as HY } from './rig.js';
import { heroPose } from './heroview.js';
const { P1, P2, W2, W3, W4, W5, B1, B2, B4, B5, A1, A2, F3 } = C;
const OX = 200, OY = 236, buf = new Pix(420, 252);
let worn = asLook();
/** Převezme podobu hrdiny, jen zestárlou. */
export const ringer = look => { worn = { ...asLook(look), hair: 'dlouhe', hairColor: 'snih', cloth: 'bridlice', armor: null }; };

const base = POSES.ready(0);
// navíc: tip = konec lana od chodidel, sag = prověšení, up = 1 lano vede vzhůru ke zvonu, by = zvednutí celého těla
const Q = o => ({ ...base, out: 1, tip: [20, -3], sag: 6, up: 0, by: 0, ...o });
const T = {
  svih: { // konec lana visí daleko za zády, tělo zkroucené, druhá ruka míří na hrdinu
    s: [[.45, Q({ hx: -3, hy: -9, lean: -4, f: [9, 0], b: [-8, 0], hf: [-9, -4], hb: [9, -2], tip: [-38, -14], sag: 5 }), 'snap'], [1, Q({ hx: -5, hy: -8, lean: -6, f: [10, 0], b: [-10, 0], hf: [-10, -5], hb: [10, -3], tip: [-50, -28], sag: 3, hem: 3 })]],
    a: [[1, Q({ hx: 5, hy: -8, lean: 7, f: [14, 0], b: [-11, 0], hf: [11, -1], hb: [-7, 3], tip: [76, -25], sag: -3, hem: -5 }), 'lin']],
    r: [[.5, Q({ hx: 4, hy: -8, lean: 5, f: [12, 0], b: [-9, 0], hf: [9, 3], hb: [-4, 4], tip: [52, -3], sag: 8 })]] },
  uzel: { // točí hákem nad hlavou, pak ho pustí shora dolů
    s: [[.3, Q({ hy: -8, lean: -2, f: [8, 0], b: [-8, 0], hf: [0, -11], hb: [-4, -8], tip: [-24, -52], sag: 0 }), 'snap'], [.55, Q({ hy: -10, lean: -3, f: [8, 0], b: [-8, 0], hf: [0, -11], hb: [-4, -9], tip: [26, -66], sag: 0 })], [1, Q({ hx: -3, hy: -11, lean: -6, f: [10, -4], b: [-9, 0], hf: [-3, -11], hb: [-6, -9], tip: [-16, -84], sag: 0, hem: 3 })]],
    a: [[.5, Q({ hx: 2, hy: -10, lean: 4, f: [12, 0], b: [-9, 0], hf: [8, -8], hb: [5, -8], tip: [46, -58], sag: -4 }), 'lin'], [1, Q({ hx: 5, hy: -6, lean: 9, f: [14, 0], b: [-11, 0], hf: [10, 4], hb: [8, 3], tip: [50, -5], sag: -6, hem: -5 }), 'lin']],
    r: [[.6, Q({ hx: 4, hy: -6, lean: 8, f: [13, 0], b: [-10, 0], hf: [9, 6], hb: [7, 6], hd: [2, 3], tip: [48, -4], sag: 4 })]] },
  nahoz: { // dřep a hák vyletí kolmo vzhůru
    s: [[1, Q({ hy: -4, lean: 5, f: [9, 0], b: [-9, 0], hf: [3, 9], hb: [-5, 7], hd: [1, -1], tip: [-14, -4], sag: 3 }), 'snap']],
    a: [[1, Q({ hy: -13, lean: -1, f: [4, -3], b: [-4, 0], hf: [3, -11], hb: [-7, 4], hd: [0, -2], tip: [6, -84], sag: 0 }), 'lin']], r: [[.5, Q({ hy: -10, hf: [6, -4], tip: [24, -30], sag: 8 })]] },
  zvonit: { // natáhne se po laně až na špičky a pak se na něj celou vahou pověsí
    s: [[.3, Q({ hy: -12, lean: 0, f: [4, 0], b: [-4, 0], hf: [3, -11], hb: [1, -7], hd: [1, -2], tip: [4, -150], sag: 0, up: 1 }), 'snap'], [1, Q({ hy: -14, lean: -1, f: [3, -4], b: [-3, -3], hf: [3, -11], hb: [1, -9], hd: [1, -3], tip: [4, -160], sag: 0, up: 1 })]],
    a: [[1, Q({ hx: -2, hy: -3, lean: -3, f: [9, 0], b: [-7, 0], hf: [8, 2], hb: [6, 5], hd: [0, 1], tip: [7, -160], sag: 0, up: 1, hem: 4 }), 'in']], r: [[.5, Q({ hy: -6, lean: -1, f: [7, 0], b: [-7, 0], hf: [7, -4], hb: [5, 0], tip: [6, -160], sag: 0, up: 1 })]] },
  smycka: { // roztočí smyčku u kotníků, skoro klečí
    s: [[.4, Q({ hx: -3, hy: -6, lean: 2, f: [10, 0], b: [-11, 0], hf: [-8, 7], hb: [9, 2], tip: [-34, -5], sag: 2 }), 'snap'], [1, Q({ hx: -6, hy: -5, lean: 1, f: [11, 0], b: [-15, 0], hf: [-10, 5], hb: [10, 1], hd: [1, 1], tip: [-56, -6], sag: 2, hem: 3 })]],
    a: [[.55, Q({ hx: 4, hy: -5, lean: 9, f: [14, 0], b: [-12, 0], hf: [11, 6], hb: [-5, 4], tip: [164, -6], sag: 2, hem: -5 }), 'lin'], [1, Q({ hx: 4, hy: -5, lean: 9, f: [14, 0], b: [-12, 0], hf: [11, 6], hb: [-5, 4], tip: [166, -6], sag: 2, hem: -5 })]],
    r: [[.15, Q({ hx: 1, hy: -7, lean: 3, f: [12, 0], b: [-11, 0], hf: [6, 4], tip: [130, -5], sag: 1 })], [.65, Q({ hx: -3, hy: -8, lean: -4, f: [10, 0], b: [-10, 0], hf: [-4, 2], tip: [30, -4], sag: 5 })]] },
  zhoup: { // chytí se lana, odběhne dozadu a přiletí nohama napřed
    s: [[.35, Q({ hx: -4, hy: -10, lean: -3, f: [4, 0], b: [-10, 0], hf: [7, -10], hb: [5, -8], tip: [34, -150], sag: 0, up: 1 }), 'snap'], [1, Q({ hx: -10, hy: -9, lean: 4, f: [-4, -4], b: [-18, 0], hf: [8, -9], hb: [6, -7], hd: [2, 0], tip: [60, -158], sag: 0, up: 1, by: -3 })]],
    a: [[1, Q({ hx: 0, hy: -14, lean: -9, f: [15, -15], b: [12, -10], hf: [5, -10], hb: [3, -8], hd: [1, 1], tip: [-20, -165], sag: 0, up: 1, by: -9, hem: -6 }), 'snap']],
    r: [[.5, Q({ hy: -5, lean: 5, f: [10, 0], b: [-9, 0], hf: [7, 8], hb: [-6, 6], tip: [26, -3], sag: 5 })]] },
  hrana: { // zvedne srdce zvonu oběma rukama nad hlavu a zabodne ho do prken
    s: [[.35, Q({ hy: -7, lean: 4, f: [8, 0], b: [-8, 0], hf: [7, 5], hb: [5, 6], tip: [14, -8], sag: 0 }), 'snap'], [1, Q({ hy: -15, lean: -4, f: [7, -5], b: [-5, -4], hf: [-1, -11], hb: [-3, -10], hd: [0, -2], tip: [-4, -58], sag: 0, by: -6, hem: 2 })]],
    a: [[1, Q({ hy: -4, lean: 8, f: [11, 0], b: [-11, 0], hf: [5, 9], hb: [2, 9], hd: [2, 3], tip: [15, -3], sag: 0, hem: -4 }), 'snap']], r: [[.6, Q({ hy: -4, lean: 8, f: [11, 0], b: [-11, 0], hf: [5, 9], hb: [2, 9], hd: [2, 4], tip: [15, -3], sag: 0 })]] },
};
function pose(v) {
  const swing = Math.sin((v.t || 0) * 2.2);
  if (T[v.anim] && v.phase) { const q = track(Q({}), T[v.anim], v); if (v.anim === 'uzel' && v.phase === 'startup' && v.progress < .55) { const a = (v.t || 0) * 15; q.tip = [Math.cos(a) * 26, -60 + Math.sin(a) * 7]; } return q; }
  const talk = v.anim === 'talk', p = heroPose({ ...v, anim: talk ? 'idle' : v.anim, fight: !v.prop, progress: v.progress });
  const fly = Math.max(-16, Math.min(16, Math.abs(v.vx || 0) * .09)), down = v.anim === 'stagger' || v.anim === 'dead' || v.anim === 'hurt';
  return { ...Q({}), ...p, tip: down ? [16, -2] : v.prop ? [13 + swing, -2] : [19 - fly * 2 + swing * 2, -4 - fly * .2], sag: down ? 2 : 6, up: 0, by: 0 };
}
/** Úchop: tlustá vlna s pruhy, jako mívá lano, za které se zvoní. */
function sally(p, x, y, dx, dy, n = 15) { for (let i = 0; i < n; i++) { const r = Math.min(2.8, 1.4 + Math.min(i, n - 1 - i) * .6), X = x + dx * i, Y = y + dy * i, c = (i >> 1) % 3; p.disc(X, Y, r, c === 0 ? A2 : c === 1 ? B5 : B4); } }
function line(p, x0, y0, x1, y1, sag) { // lano: dva prameny přes sebe
  const n = Math.max(4, Math.hypot(x1 - x0, y1 - y0) | 0), at = k => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag];
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); p.disc(x, Math.min(OY - 1, y), 2.1, P1); } for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), Y = Math.min(OY - 1, y); p.disc(x, Y, 1.1, (i >> 1) % 3 ? W4 : W2); if ((i >> 1) % 3 === 1) p.px(x, Y - 1, W5); }
}
function hook(p, x, y, a) { // železný hák se srdcem zvonu
  y = Math.min(OY - 4, y); p.disc(x, y, 5.2, P1); p.disc(x, y, 4.2, B1); p.disc(x - .6, y - .8, 2.9, B2); p.px(x - 2, y - 2, B5); p.px(x - 1, y - 2, B4); const X = x + Math.cos(a) * 6, Y = Math.min(OY - 2, y + Math.sin(a) * 6); p.disc(X, Y, 2.3, P1); p.disc(X, Y, 1.3, B2);
}
export function drawKdoZvoni(v) {
  const q = pose(v), p = buf; p.clear(); const d = dressed(worn, () => drawHero(q, { look: worn, blink: (v.t || 0) % 4.1 < .12 })), by = Math.round(q.by), startup = v.phase === 'startup';
  const hand = [OX + d.wrist[0], OY + d.wrist[1] + by], rear = [OX + d.wrist2[0], OY + d.wrist2[1] + by], tip = [OX + q.tip[0], OY + q.tip[1]], behind = q.tip[0] < -6 && !q.up;
  if (q.up) { const k = (hand[1] - 2) / Math.max(1, hand[1] - tip[1]); tip[0] = hand[0] + (tip[0] - hand[0]) * k; tip[1] = 2; } // lano vede až k trámu
  const rope = () => {
    const a = Math.atan2(tip[1] - hand[1], tip[0] - hand[0]), c = Math.cos(a), s = Math.sin(a);
    line(p, ...hand, ...tip, q.sag);
    if (q.up) { for (let i = -2; i < 17; i++) p.disc(hand[0] + c * i, hand[1] + s * i, 3.4, P1); sally(p, hand[0] - c * 1, hand[1] - s, c, s, 17); return; }
    const L = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]); if (L > 24) { for (let i = 5; i < 20; i++) p.disc(tip[0] - c * i, Math.min(OY - 2, tip[1] - s * i), 3.3, P1); sally(p, tip[0] - c * 19, Math.min(OY - 3, tip[1] - s * 19), c, s, 14); } hook(p, ...tip, a);
  };
  // smyčky lana přes rameno
  if (behind) rope();
  d.buf.blit(p, OX - HX, OY - HY + by);
  for (let i = 0; i < 3; i++) { p.line(rear[0] - 3 + i, rear[1] + 1, rear[0] - 4 + i * 2, rear[1] + 7, i & 1 ? W3 : W4); } p.disc(...rear, 1.5, W3);
  if (!behind) rope();
  p.disc(...hand, 2.4, P1); p.disc(...hand, 1.5, W5);
  if (v.phase && !q.up) trail(p, u => { const z = pose(u); return [OX + z.tip[0], OY + z.tip[1]]; }, v, v.anim === 'svih' || v.anim === 'smycka' ? 6 : 9, .8);
  if (startup) glint(p, ...(q.up ? [hand[0], hand[1] - 6] : tip), v);
  return { buf: p, ox: OX, oy: OY };
}
