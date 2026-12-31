// Vlastní dům na konci Zvonice: koupě od Slávky, vchod, noc ve své posteli a dveře, které vedou, kam patří klíč.
import data from '../../design/dum.json' with { type: 'json' };
import { drawMark, drawSlavka } from '../../art/dum.js';
import { CITY } from '../city/places.js';
import { enterHall } from '../guild/index.js';
import { heldKeys } from './keys.js';
import { Home } from './room.js';

const DOOR = { place: 'zvonice', x: CITY.zvonice.spots.find(s => s.id === 'dum').x }, ASIDE = 34, N = data.napisy;
/** Smrt vrátí koupi na ráno jako každou jinou. */
const isOwned = run => Boolean(run?.today.flags.venek_memo?.dum?.ma);
const back = k => `domu-${k.id}`;

export const dum = {
  id: 'dum', mesto: true, dialogy: data.dialogy, jmena: data.jmena, hlasy: { slavka: ['vrana', .8] }, vyska: { slavka: 40 },
  t: 0, arriving: null, waking: false,

  enter(w) {
    const { arriving, waking } = this; this.arriving = null; this.waking = false; this.marks = [];
    if (w.id === DOOR.place) this.front(w); this.refresh(w);
    if (!arriving && !waking) return;
    w.story.dropActivity();                                      // pokoj, ze kterého se odešlo
    if (waking) { if (!w.story.growing) this.show(w, 'postel', true); return; }      // kdo přes noc vyrostl, protáhne se venku, aby to bylo vidět
    if (arriving === 'dum') this.show(w, 'dvere', true); else if (arriving === 'cech') enterHall(w);
  },
  /** Vchod: dokud dům není hrdinův, sedí před ním Slávka. */
  front(w) {
    const mine = isOwned(w.run); w.remove('slavka');
    w.add({ id: 'dum', kind: 'dvere', type: 'spot', x: DOOR.x, text: mine ? N.vejit : N.prodej }); w.mark({ id: 'dum', x: DOOR.x, label: mine ? N.muj : N.prodej, icon: 'dum', known: mine });
    if (!mine) w.add({ id: 'slavka', kind: 'slavka', x: DOOR.x + 30, facing: -1, text: 'Promluvit' });
  },
  /** Znamení vedle dveří toho, co hrdina má: objeví se, i když věc koupí až tady. */
  refresh(w) {
    const now = isOwned(w.run) ? heldKeys(w.run).filter(k => k.place === w.id) : [];
    for (const k of this.marks) if (!now.includes(k)) w.remove(back(k));
    for (const k of now) if (!this.marks.includes(k)) w.add({ id: back(k), kind: 'domu', type: 'spot', x: k.x - ASIDE, text: N.vejit });
    this.marks = now;
  },
  update(w) { this.refresh(w); },
  tick() { this.t += 1 / 60; },
  use(w, p) {
    if (p.kind === 'domu') return this.travel(w, 'dum', DOOR);
    if (p.id === 'dum' && isOwned(w.run)) return this.show(w, 'ven'); w.talk('dum.slavka');
  },
  talkOf: (w, id) => id === 'slavka' ? 'dum.slavka' : undefined,
  vars: w => ({ dum_ma: isOwned(w.run) }),
  go(w, id) {
    if (!id.startsWith('@dum_')) return false; const { today } = w.run;
    if (id === '@dum_koupit' && !isOwned(w.run) && today.coins >= data.cena) { today.coins -= data.cena; w.memo.ma = true; w.sound('world.coin.spend'); w.sound('world.chime'); this.front(w); w.game.save(); w.talk('dum.slavka.koupeno'); return true; }
    w.story.free(); if (id === '@dum_vejit' && isOwned(w.run)) this.show(w, 'ven'); return true;
  },
  /** from = kudy hrdina do pokoje přišel: 'ven', 'dvere' plné dírek, nebo 'postel'. */
  show(w, from, now) {
    const { story } = w, a = new Home({ game: w.game, ui: story.ui, story, sound: story.sound, music: story.music, stage: story.hooks.stage?.(), done: () => a.done(), from, first: !w.memo.doma,
      travel: k => this.travel(w, k.id, k), sleep: () => { this.waking = true; w.sleep(DOOR.place, DOOR.x); } });
    w.memo.doma = true; a.where = 'dum'; story.openActivity(a, now);
  },
  travel(w, id, { place, x }) { const { today } = w.run; this.arriving = id; today.minutes = Math.min(1430, today.minutes + data.minut); w.go(place, x); },

  ukoly(w) { return w.run && !isOwned(w.run) && w.run.today.coins >= data.cena ? [{ id: 'koupit', druh: 'nabidka', nazev: data.ukol[0], text: data.ukol[1], ...DOOR }] : []; },
  paint(easel, w, layer) { if (layer === 'back') for (const k of this.marks) if (w.visible(k.x - ASIDE)) drawMark(easel, k.x - ASIDE, w.ground(k.x) - 34, this.t); },
  lights(w) { return this.marks.map(k => ({ x: k.x - ASIDE, y: w.ground(k.x) - 34, r: 15, plain: true })); },
  figure(easel, v, w) { if (v.kind !== 'slavka') return false; easel.figure(drawSlavka({ ...v, talking: w.story.ui.screen === 'talk' && w.story.hooks.stage?.().speaker === 'slavka' }), v.x, v.y, Math.sign(w.game.player.x - v.x) || -1); return true; },
};
