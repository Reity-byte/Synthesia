// Magická mapa: Siena ve Zvonici ji prodá, plochý kámen v Kamenném kruhu ji nakreslí za krystal many a jantar. Texty design/magicka-mapa.json.
import data from '../../design/magicka-mapa.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { arm, head, SKIN } from '../../art/scenes/crowd.js';
import { addFolk, face, frame, paintFolk } from '../../art/scenes/townsfolk.js';
import { countOf, takeMaterial } from '../items/bag.js';

const { P1, P2, P3, V2, V3, V4, W1, W2, W3, W4, W5, S2, B1, B2, B3, B4, B5, A2, A3, X1, X2 } = C, { siena: WHO, kamen: STONE } = data, SINK = 3.4;
/** Rituál: papír leží na kameni a rýhy se plní. t běží, dokud mapa není hotová. */
const S = { t: null, glow: 0, clock: 0 };
const has = w => Boolean(w.run.today.flags.papir && !w.run.today.flags.magicka_mapa && Object.entries(data.suroviny).every(([id, n]) => countOf(w.run, id) >= n));

addFolk({
  // Siena: šátek přes vlasy, prsty od inkoustu, na zádech pouzdro s papíry, před sebou desku na popruhu
  siena(p, v) {
    const { x, sh, hip } = frame(p, v, { leg: 14, torso: 13, w: 6, coat: [V2, V3, V4], skirt: 3, boots: [W2, P1], lean: 1 }), r = Math.sin(v.t * 2.2), pen = Math.sin(v.t * 5) * (v.talking ? .3 : 1.6);
    p.poly([[x - 13, sh - 7], [x - 9, sh - 9], [x - 4, hip + 1], [x - 8, hip + 3]], W3); p.line(x - 12, sh - 6, x - 8, hip + 1, W4); p.rect(x - 14, sh - 10, 5, 3, B4); p.rect(x - 12, sh - 12, 2, 3, B5); p.line(x - 5, sh + 1, x + 6, hip - 3, W2);
    p.poly([[x - 4, sh + 5], [x + 5, sh + 5], [x + 6, hip + 7], [x - 4, hip + 7]], W4); p.rect(x - 2, sh + 9, 2, 2, P3); p.rect(x + 2, hip + 1, 2, 3, A2); p.px(x + 1, sh + 7, S2);
    head(p, x + 1, sh - 6, 4.6, SKIN[0], 1, face(v)); p.poly([[x - 5, sh - 6], [x - 4, sh - 12], [x + 3, sh - 13], [x + 6, sh - 9], [x, sh - 9]], S2); p.line(x - 3, sh - 11, x + 3, sh - 11, W5); p.poly([[x - 4, sh - 7], [x - 10, sh - 4 + r], [x - 8, sh - 1 + r], [x - 4, sh - 4]], S2);
    p.poly([[x + 5, hip - 6], [x + 19, hip - 9], [x + 20, hip - 7], [x + 6, hip - 3]], W2); p.poly([[x + 7, hip - 7], [x + 18, hip - 10], [x + 18, hip - 8], [x + 7, hip - 5]], B5); p.line(x + 9, hip - 7, x + 14, hip - 8, P3);
    arm(p, x - 5, sh + 4, x + 6, hip - 3, [V2, V3], SKIN[0], -3); arm(p, x + 6, sh + 4, x + 13 + pen, hip - 11, [V3, V4], SKIN[0], 3); p.line(x + 13 + pen, hip - 9, x + 16 + pen, hip - 16, B5); p.px(x + 13 + pen, hip - 9, P1);
  },
});

const body = {
  dialogy: data.dialogy, jmena: data.jmena, hlasy: { siena: ['vrana', 1.15] }, vyska: { siena: 40 },
  enter(w) {
    S.t = null; S.glow = 0;
    if (w.id === WHO.place) { w.add({ id: 'siena', kind: 'siena', x: WHO.x, facing: -1, text: 'Promluvit' }); w.mark({ id: 'siena', x: WHO.x, label: 'Siena, co kreslí mapy', icon: 'hvezda', known: false }); }
    if (w.id === STONE.place) { w.add({ id: 'kreslici-kamen', kind: 'kreslici-kamen', type: 'spot', x: STONE.x, text: 'Plochý kámen' }); w.mark({ id: 'kamen', x: STONE.x, label: 'Kámen, co kreslí', icon: 'hvezda', known: false }); }
  },
  leave() { S.t = null; },
  use(w, p) { w.talk(p.id === 'siena' ? 'kresba.siena' : 'kresba.kamen'); },
  talkOf: (w, id) => id === 'siena' ? 'kresba.siena' : null,
  vars: w => ({ kresba_ma: has(w) }),
  go(w, id) {
    if (!id?.startsWith('@kresba_')) return false; const { story, run } = w, f = run.today.flags;
    if (id === '@kresba_vi') { w.mark({ id: 'kamen', place: STONE.place, x: STONE.x, label: 'Kámen, co kreslí', icon: 'hvezda' }); w.game.save(); }
    if (id === '@kresba_koupit' && !f.magicka_mapa && f.papir && run.today.coins >= data.cena) { run.today.coins -= data.cena; f.magicka_mapa = true; w.sound('world.coin.spend'); w.sound('hero.blessing'); w.game.save(); story.free(); w.say('hrdina', data.hlasky.koupeno, 2.2); story.later(1.2, () => story.hooks.map?.()); return true; }
    if (id === '@kresba_kamen' && has(w)) { for (const [k, n] of Object.entries(data.suroviny)) takeMaterial(run, k, n); f.magicka_mapa = true; w.game.save(); S.t = 0; story.free(); w.sound('hero.blessing'); w.say('hrdina', data.hlasky.kresli[0], 3); return true; }
    story.free(); return true;
  },
  update(w, dt) {
    if (S.t === null || w.id !== STONE.place) return; S.t += dt; if (S.t < SINK) return; S.t = null;
    w.say('hrdina', data.hlasky.kresli[1], 2.8); w.sound('ui.page'); w.story.hooks.map?.();
  },
  tick(w) { S.clock += 1 / 60; const want = S.t !== null ? 1 : w.run.today.flags.magicka_mapa ? .3 : has(w) ? .65 : .18; S.glow += (want - S.glow) * .04; },
  /** Plochý kámen: rýhy tvoří mapu a svítí tím víc, čím víc toho hrdina nese. */
  paint(easel, w, layer) {
    if (layer !== 'back' || w.id !== STONE.place || !w.visible(STONE.x, 60)) return;
    const y0 = w.ground(STONE.x), put = (x, y, c, d = 1) => easel.put(Math.round(easel.wx(STONE.x + x)), Math.round(y0 + y), c, d), lit = (n, d) => (n * 7 + (S.clock * 6 | 0)) % 23 < S.glow * 23 ? S.glow > .5 && (n + (S.clock * 9 | 0)) % 5 < 2 ? X2 : X1 : d;
    for (const [a, b] of [[-17, -7], [9, 18]]) for (let x = a; x <= b; x++) for (let y = -10; y < 3; y++) put(x, y, x === a ? B1 : x === b ? P2 : (x * 3 + y * 5) % 11 ? B1 : B2);
    for (let x = -27; x <= 27; x++) { const wob = Math.sin(x * .4) * .8; for (let y = -17; y <= -9; y++) { if (Math.abs(x) > 27 - Math.abs(y + 13) * .6) continue; put(x, y + wob, y === -17 ? B4 : y < -14 ? B3 : y === -9 ? P2 : (x * 5 + y * 3) % 13 ? B2 : B1); } }
    for (let i = 0; i < 40; i++) { const x = -21 + i * 1.07; put(x, -15 + Math.sin(i * .5) * 1.2, lit(i, B1)); if (i % 9 < 4) put(-19 + i, -12 + (i % 9) * .5, lit(i + 11, B1)); }
    if (S.t === null) return; const k = Math.min(1, S.t / .5), h = -19 - Math.sin(S.t * 3) * 1.5; for (let x = -11; x <= 11; x++) for (let y = 0; y < 3; y++) put(x * k, h - y + Math.sin(x * .5 + S.t * 5) * .8, y === 2 ? B5 : W5, 2);
    for (let i = 0; i < 34; i++) { const q = (S.t * .7 + i * .137) % 1, a = i * 2.4 + S.t * 2; put(Math.cos(a) * (24 - q * 16), -18 - q * 46 + Math.sin(a) * 3, q < .5 ? X2 : X1, 3); }
  },
  figure(easel, v, w) { if (v.kind !== 'siena') return false; paintFolk(easel, { ...v, hero: w.game.player.x, talking: w.story.ui.screen === 'talk' && v.talking !== false }); return true; },
};
export const kresba = { ...body, id: 'kresba' };
const { dialogy, jmena, hlasy, vyska, vars, go, talkOf, ...there } = body;
/** Totéž pro velké město: slova a konce rozhovorů už zná první záznam. */
export const kresbaVeMeste = { ...there, id: 'kresba_mesto', znacky: 'kresba', mesto: true };
