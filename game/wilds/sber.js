// Sběr venku: lov, těžba a dřevorubectví. Zapojuje pravidla z game/gather/ do světa, popis v design/venek-rozhrani.md.
import { drawHuntCamp, drawTable, drawWoodCamp } from '../../art/gather.js';
import { paintFolk } from '../../art/scenes/townsfolk.js';
import { windAt } from '../../art/wind.js';
import data from '../../design/sber.json' with { type: 'json' };
import { Field } from '../gather/field.js';
import { Hunt } from '../gather/hunt.js';
import { Labour } from '../gather/labour.js';
import { ORDERS, Trade, piles, wanted } from '../gather/trade.js';

const fields = new WeakMap(), at = w => fields.get(w), PEOPLE = { rohlena: ['plane', 'obchod', 'Rohlena, výkup'], parez: ['les', 'tabor', 'Pařez, dřevorubec'] };

export const sber = {
  id: 'sber', dialogy: data.dialogy, jmena: data.jmena, hlasy: { rohlena: ['vrana', .82], parez: ['cvrcek', .72] }, vyska: { rohlena: 40, parez: 42 },

  enter(w) {
    const f = new Field(w); f.hunt = new Hunt(f); f.labour = new Labour(f); f.trade = new Trade(f); fields.set(w, f);
    for (const [id, [place, kind, label]] of Object.entries(PEOPLE)) {
      if (w.id !== place) continue; const spot = w.spots(kind).find(s => !s.who || s.who === 'drevorubci'); f.camp = { id, x: spot.x + (id === 'parez' ? -40 : 22), y: spot.y };
      w.add({ id, kind: id, x: f.camp.x, text: 'Promluvit', facing: -1 }); w.mark({ id, x: spot.x, label, icon: kind });
    }
  },
  leave(w) { const f = at(w); if (!f) return; if (w.run && f.mine === `${w.run.deaths}`) { f.gather(); f.hunt.leave(); } w.game.heroMods.pace = 1; fields.delete(w); },        // smrt nic nedosbírá
  update(w, dt) { const f = at(w); if (!f) return; f.update(dt); f.labour.update(dt); f.trade.update(dt); f.hunt.update(dt); },
  tick(w) { at(w)?.tick(); },
  input(w, action, down) {
    const f = at(w); if (!f) return false; if (f.job) return f.job.kind === 'prodej' ? f.trade.input(action, down) : f.labour.input(action, down); return f.hunt.input(action, down);
  },
  use(w, prop) {
    const f = at(w); if (prop.kind in PEOPLE) return w.talk(sber.talkOf(w, prop.kind)); if (prop.kind === 'mrsina') return f.hunt.use(prop); f.hunt.sneak = false; f.labour.use(prop);
  },
  talkOf(w, id) { if (id === 'rohlena') return w.memo.luk ? 'sber.rohlena.rec' : 'sber.rohlena.poprve'; if (id === 'parez') return w.memo.sekera ? 'sber.parez.rec' : 'sber.parez.poprve'; },
  vars(w) {
    const { run } = w; if (!run) return {}; const day = run.today.day, order = new Trade({ w }).order, shani = wanted(day);
    return { sber_neseno: piles(run, 'rohlena').length > 0, sber_drevo: piles(run, 'parez').length > 0, sber_malo_sipu: (w.memo.sipy ?? 0) < data.luk.sipu, sber_shani: shani === 4 ? 0 : shani, sber_zakazka: order.done ? 9 : ORDERS.indexOf(order.kind), sber_splni: !order.done && order.have >= data.zakazka.kusu };
  },
  go(w, id) {
    if (!id.startsWith('@sber_')) return false; const f = at(w), { memo, story } = w, done = () => { w.game.save(); story.free(); return true; };
    if (id === '@sber_luk') { memo.luk = true; memo.sipy = data.luk.sipu; w.sound('world.pickup'); }
    if (id === '@sber_sipy') { memo.sipy = data.luk.sipu; w.sound('world.pickup'); }
    if (id === '@sber_sekera') { memo.sekera = 1; w.sound('world.pickup'); }
    if (id === '@sber_zakazka') { const next = f.trade.deliver(); if (next) { w.talk(next); return true; } }
    done(); if (id.startsWith('@sber_prodej_')) f?.trade.open(id.slice(13)); return true;
  },
  won(w, who) { return Boolean(at(w)?.hunt.won(who)); },
  lost(w, by) { if (String(by).startsWith('kanec-')) return { talk: 'sber.rohlena.nasla', place: 'plane', x: 440 }; },

  pose(w, view) { const f = at(w); return f && !f.hero.dead && !['hurt', 'dodge', 'dead'].includes(view.anim) ? f.labour.pose(view) ?? f.hunt.pose(view) : undefined; },
  held(easel, view, w, heroArt) { const f = at(w); if (!f) return; f.labour.held(easel, view, heroArt); f.hunt.held(easel, view, heroArt); },
  paint(easel, w, layer) {
    const f = at(w); if (!f) return; const put = (x, y, c, d) => easel.put(x - easel.cam, y, c, d), front = layer === 'front', { camp } = f;
    if (!front && camp && w.visible(camp.x, 190)) camp.id === 'rohlena' ? drawHuntCamp(put, camp.x + 14, camp.y, f.t, windAt(f.t, camp.x)) : drawWoodCamp(put, camp.x - 150, w.ground(camp.x - 130), f.t);
    f.labour.paint(put, front); f.hunt.paint(put, front, easel);
    if (!front) { if (camp && w.visible(camp.x, 190)) { drawTable(put, camp.x + 14, camp.y); f.trade.paint(put); } f.paint(put); } else f.paintFront(put);
  },
  figure(easel, view, w) {
    const f = at(w); if (!f) return false; if (view.kind in PEOPLE) { paintFolk(easel, { ...view, hero: f.hero.x, talking: w.story.ui.screen === 'talk' || f.trade.job?.who === view.kind }); return true; }
    return f.hunt.figure(easel, view) || f.labour.figure(easel, view);
  },
  lights(w) { const f = at(w); return f ? [...f.labour.lights(), ...(f.camp?.id === 'parez' && ['soumrak', 'noc'].includes(w.mood) ? [{ x: f.camp.x - 76, y: f.camp.y - 12, r: 60 }] : [])] : []; },
  /** Nápověda dole na obrazovce: [[klávesa, co dělá]] nebo null. */
  hints(w) { const f = at(w); return f ? f.labour.hints ?? f.trade.hints ?? f.hunt.hints : null; },
  /** Pro zkoušky a ladění. */
  field: at,
};
