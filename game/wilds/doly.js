// Život v dolech: koš, který jezdí mezi patry, kam už se hrdina dostal, a cesta dolů, kterou drží strážce.
// Patra samotná počítá depths.js, žíly patří sběru (sber.js), kdo tam číhá, určují nestvůry.
import { C } from '../../art/palette.js';
import { drawBasket } from '../../art/scenes/depths.js';
import { drawText, measure } from '../../ui/src/font.js';
import { drawBrush } from '../../ui/src/brush.js';
import { PAL } from '../../ui/src/palette.js';
import { hints } from '../work/place.js';
import data from '../../design/sber.json' with { type: 'json' };
import { MINES, STATIONS } from './depths.js';

const S = { t: 0, ride: null, top: 0, heard: new WeakSet() };
/** Zastávky koše, kam už to hrdina zná. Přežijí i smrt: kdo cestu našel, ten ji ví. */
export const stops = (run, dul) => run.keep.kose?.[dul] ?? [];
/** Všechny sestupy jdou obě cesty, i do patra, odkud koš teprve pojede. */
function learn(w, { dul, patro }) { const all = w.run.keep.kose ??= {}, list = all[dul] ??= []; if (list.includes(patro)) return false; list.push(patro); list.sort((a, b) => a - b); return true; }
/** O kolik už koš odjel: nahoru veze hrdinu s sebou, dolů se jen propadne okrajem díry. */
const lift = w => { const { ride } = S; return ride?.go ? (ride.list[ride.pick] < w.place.patro ? -1 : 1) * Math.max(0, ride.go - .2) ** 2 * 30 : 0; };

export const doly = {
  id: 'doly',
  enter(w) {
    const { place } = w; if (S.ride?.gone) w.sound('dul.vytah.stop'); S.ride = null; if (!place.dul) return;
    w.story.later(.5, () => { if (w.id === place.id) w.sound('dul.patro'); });
    if (!S.heard.has(w.game.bus)) { S.heard.add(w.game.bus); w.game.bus.on('strazce.padl', e => this.fallen(w, e)); }
    if (!place.kos) return; const fresh = learn(w, place), { x, y } = place.kos; S.top = y - 40; while (S.top > 8 && !w.game.level.solidAt(x, S.top)) S.top -= 4;
    w.add({ id: 'kos', kind: 'kos', x, y, text: 'Nastoupit do koše', anim: 'sit' });
    if (fresh && place.patro > 1) w.story.later(1.8, () => { if (w.id === place.id && w.story.playing) w.say('hrdina', data.hlasky.kos_nove, 3); });
  },
  leave() { if (!S.ride?.gone) S.ride = null; },
  /** Strážce padl: hrdina ví, že cesta je volná. Zápis do run.keep.strazci dělají nestvůry, tady jen pojistka. */
  fallen(w, { dul, patro }) { (w.run.keep.strazci ??= {})[`${dul}-${patro}`] = true; w.game.save(); if (patro < 10) w.story.later(2.6, () => { if (w.story.playing) w.say('hrdina', data.hlasky.odemceno, 2.8); }); },
  use(w, prop) {
    if (prop.id !== 'kos') return; const list = stops(w.run, w.place.dul); if (list.length < 2) return w.say('hrdina', data.hlasky.kos, 2);
    S.ride = { list, pick: list.indexOf(w.place.patro), t: 0, go: 0 }; w.sound('step.wood');
  },
  input(w, action, down) {
    const { ride } = S; if (!ride || action === 'pause') return false; if (!down || ride.t < .15 || ride.go) return true;
    if (action === 'jump' || action === 'down') { const n = ride.pick + (action === 'down' ? 1 : -1); if (ride.list[n]) { ride.pick = n; w.sound('sber.krumpac.tupy'); } return true; }
    if (action === 'light' || action === 'interact') { const to = ride.list[ride.pick]; if (to === w.place.patro) S.ride = null; else { ride.go = .01; w.sound('dul.vytah'); } return true; }
    S.ride = null; return true;
  },
  update(w, dt) {
    const { ride } = S; if (!ride) return; const p = w.game.player, d = w.place.kos.x - p.x; if (p.state !== 'free' || w.game.nearestFoe()) { S.ride = null; return; }
    ride.t += dt; p.x += Math.sign(d) * Math.min(Math.abs(d), 90 * dt); p.vx = 0; if (!ride.go) return;
    ride.go += dt; const up = lift(w); if (up < 0) { p.y = w.place.kos.y + up; p.vy = 0; } if (ride.go > 1.1 && !ride.gone) { ride.gone = true; const id = `${w.place.dul}-${ride.list[ride.pick]}`; w.run.today.minutes = Math.min(1430, w.run.today.minutes + 5); w.go(id, w.story.wilds.stationOf(id)); }
  },
  tick() { S.t += 1 / 60; },
  busy: () => Boolean(S.ride),
  figure: (easel, view) => view.kind === 'kos',
  paint(easel, w, layer) {
    if (layer !== 'front' || !w.place?.kos || !w.visible(w.place.kos.x, 40)) return; const { x, y } = w.place.kos, { ride } = S;
    drawBasket((X, Y, c, d) => easel.put(X - easel.cam, Y, c, d), x, y + Math.min(8, lift(w)), S.top, S.t, Math.sin(S.t * 1.1) * (ride ? 1.6 : .7), stops(w.run, w.place.dul).length > 1);
  },
  lights: w => w.place?.kos ? [{ x: w.place.kos.x, y: w.place.kos.y - 16, r: 34, plain: true }] : [],
  /** Křídou na desce: zastávky pod sebou, jak jdou do hloubky. */
  overlay(w, ctx) {
    const { ride } = S; if (!ride) return; const x = 382; drawBrush(ctx, x - 26, 34, 104, 30 + ride.list.length * 17, PAL.ink, { seed: 11 }); drawText(ctx, MINES[w.place.dul].name, x - 10, 42, PAL.hemp[3], { shade: null });
    ride.list.forEach((n, i) => { const on = i === ride.pick, y = 60 + i * 17, text = `${n}. patro`; drawText(ctx, text, x, y, on ? PAL.hemp[3] : PAL.text[1], { shade: null }); if (on) { ctx.fillStyle = PAL.hemp[3]; for (let k = 0; k < measure(text); k++) ctx.fillRect(x + k, y + 10 + (Math.sin(k * .8) > .3 ? 1 : 0), 1, 1); } if (n === w.place.patro) for (let k = 0; k < 4; k++) { ctx.fillStyle = PAL.text[2]; ctx.fillRect(x - 10 + k, y + 1 + k, 1, 7 - k * 2); } });
    hints(ctx, [['W S', 'patro'], ['Levé, E', 'jet'], ['A D', 'vystoupit']]);
  },
};
export { STATIONS };
