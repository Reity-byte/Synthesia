// Výkup venku: co hrdina nese, to vyloží na stůl. Výkupčí ke každé hromádce řekne cenu. Žádná obrazovka, jen stůl a dva lidi.
import { C } from '../../art/palette.js';
import { inForm } from '../../art/look.js';
import { MATERIALS, countOf, materials, priceOf, takeMaterial } from '../items/bag.js';
import { inflect } from '../work/place.js';
import { stamp } from './field.js';
import data from '../../design/sber.json' with { type: 'json' };

const BUYS = { rohlena: ['zver', 'kuze', 'kost', 'ozdoba', 'kov'], parez: ['drevo'] }, GAP = 21, MAX = 7;
export const wanted = day => (day * 3 + 1) % data.poptavka.co.length;
export const ORDERS = ['briza', 'jasan', 'dub'];
export const orderOf = day => ORDERS[(day * 2 + 1) % 3];
/** Kolik dá za kus; co se dnes shání, je dražší. */
export const offer = (id, jakost, day) => Math.max(1, Math.round(priceOf(id, jakost) * (id === data.poptavka.co[wanted(day)] ? data.poptavka.nasobek : MATERIALS[id].druh === 'kov' ? data.poptavka.ruda : 1)));       // rudu jen přeprodává kováři
/** Od sedmého kusu téhož za den dává výkupčí míň, ať se nevyplatí vybít celý les. Rudu bere vždycky stejně. */
export const sated = (id, sold) => MATERIALS[id].druh !== 'kov' && sold >= data.poptavka.dost;
export const worth = (id, jakost, day, sold = 0) => sated(id, sold) ? Math.max(1, Math.round(offer(id, jakost, day) * data.poptavka.nad_dost)) : offer(id, jakost, day);
/** Hromádky na stole: každá jakost leží zvlášť. */
export const piles = (run, who) => BUYS[who].flatMap(druh => materials(run, [druh])).flatMap(m => [3, 2, 1].filter(j => m.stack[j - 1]).map(j => ({ id: m.id, jakost: j, n: m.stack[j - 1], nazev: m.nazev })));

export class Trade {
  constructor(field) { this.f = field; this.fly = []; }
  get w() { return this.f.w; }
  get job() { const { job } = this.f; return job?.kind === 'prodej' ? job : null; }
  table(who) { return who === 'rohlena' ? this.w.prop('rohlena').px + 14 : this.w.prop('parez').px + 14; }
  say(text, pile) { const { job, w } = this; w.say(job.who, inForm(pile ? text.replace('{c}', inflect(this.price(pile))) : text), 4); }
  sold(id) { return this.w.today.vykup?.[id] ?? 0; }
  price(pile, more = 0) { return worth(pile.id, pile.jakost, this.w.day, this.sold(pile.id) + more); }
  one(list) { return list[Math.floor(this.f.rnd(0, list.length))]; }
  open(who) {
    const list = piles(this.w.run, who); this.f.job = { kind: 'prodej', who, pick: 0, t: 0 }; this.words = data.obchod[who]; if (!list.length) return this.close(this.words.nic); this.#price();
  }
  close(text = this.words.konec) { this.say(text); this.f.job = null; this.f.game.save(); }
  get list() { return piles(this.w.run, this.job.who); }
  #price() { const p = this.list[this.job.pick], hot = p.id === data.poptavka.co[wanted(this.w.day)]; const words = data.obchod[this.job.who][sated(p.id, this.sold(p.id)) ? 'dost' : hot ? 'shana' : 'nabidka']; this.say(`${p.nazev}${p.jakost === 2 ? '' : p.jakost === 3 ? ', čistá práce' : ', potrhané'}. ${this.one(words)}`.replace(', potrhané', this.job.who === 'rohlena' && !p.id.startsWith('ruda') ? ', potrhané' : ', samá prasklina'), p); }
  input(action, down) {
    const { job } = this; if (!job) return false; if (action === 'pause') return false; if (!down || job.t < .15) return true; const { list } = this;
    if (action === 'left' || action === 'right') { const n = job.pick + (action === 'left' ? -1 : 1); if (n < 0) { this.close(); return true; } if (n < list.length) { job.pick = n; this.f.sound('ui.move'); this.#price(); } return true; }
    if (action === 'light' || action === 'jump') this.#sell(1); else if (action === 'heavy') this.#sell(99); else this.close(); return true;
  }
  #sell(n) {
    const { job, w, f } = this, pile = this.list[job.pick]; n = Math.min(n, pile.n); if (!takeMaterial(w.run, pile.id, n, { jakost: pile.jakost })) return;
    let sum = 0; for (let i = 0; i < n; i++) sum += this.price(pile, i); const before = this.sold(pile.id); w.today.vykup = { ...w.today.vykup, [pile.id]: before + n }; const full = !sated(pile.id, before) && sated(pile.id, before + n);
    w.run.today.coins += sum; this.paid = { amount: sum + (this.paid?.t < .5 ? this.paid.amount : 0), t: 0 }; f.sound('world.coin.gain'); this.fly.push({ id: pile.id, x: this.table(job.who) + 10 + Math.min(job.pick, MAX - 1) * GAP, who: job.who, t: 0 }); f.dirty = .4;
    const { list } = this; if (!list.length) return this.close(this.one(this.words.prodal)); if (job.pick >= list.length || list[job.pick].id !== pile.id || list[job.pick].jakost !== pile.jakost || full) { job.pick = Math.min(job.pick, list.length - 1); this.#price(); } else if (n === 1 && Math.random() < .3) this.say(this.one(this.words.prodal));
  }
  update(dt) {
    if (this.paid && (this.paid.t += dt) > 2.2) this.paid = null;
    for (const q of this.fly) q.t += dt * 2.6; this.fly = this.fly.filter(q => q.t < 1); const { job, f } = this; if (!job) return; job.t += dt; const p = f.hero, x = this.w.prop(job.who).px - 28, d = x - p.x; p.x += Math.sign(d) * Math.min(Math.abs(d), 90 * dt); p.vx = 0; p.facing = 1; if (p.state !== 'free' || f.game.nearestFoe()) f.job = null;
  }
  paint(put) {
    const { job, f } = this;
    if (job) { const x0 = this.table(job.who) + 10, y = this.w.prop(job.who).py - 18, from = Math.max(0, job.pick - MAX + 1); this.list.slice(from, from + MAX).forEach((p, i) => { const on = i + from === job.pick, x = x0 + i * GAP, up = on ? 3 + Math.round(Math.abs(Math.sin(f.t * 4)) * 2) : 0; for (let k = Math.min(3, p.n) - 1; k >= 0; k--) stamp(put, p.id, x + k * 2, y - k * 4 - (k === Math.min(3, p.n) - 1 ? up : 0)); if (on) for (let k = 0; k < p.jakost; k++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(x - p.jakost * 2 + k * 4 + a, y + 3 + b, [C.B2, C.W5, C.F4][p.jakost - 1], 3); }); }
    for (const q of this.fly) { const { px, py } = this.w.prop(q.who) ?? {}; if (px) stamp(put, q.id, q.x + (px - q.x) * q.t, py - 20 - Math.sin(q.t * Math.PI) * 22); }
  }
  get hints() { const { job } = this; if (!job) return null; const p = this.list[job.pick]; return p ? [['A D', 'vybrat'], ['Levé', 'prodat kus'], ['Kolečko, R', `všechno (${p.n})`], ['E', 'sbalit']] : null; }

  // --- zakázka u Pařeza ---
  get order() { const { w } = this, kind = orderOf(w.day), id = data.stromy[kind].drevo; return { kind, id, done: w.today.zakazka === true, have: countOf(w.run, id) }; }
  deliver() {
    const { w, f, order } = this; if (order.done || !takeMaterial(w.run, order.id, data.zakazka.kusu)) return null; let sum = data.zakazka.odmena[order.kind]; sum += priceOf(order.id) * data.zakazka.kusu;
    w.run.today.coins += sum; this.paid = { amount: sum, t: 0 }; w.today.zakazka = true; f.memo.zakazek = (f.memo.zakazek ?? 0) + 1; f.sound('world.coin.gain'); w.story.reward(data.zakazka.xp); const better = f.memo.zakazek === data.zakazka.sekera_po; if (better) f.memo.sekera = 2; w.game.save(); return better ? 'sber.parez.sekera' : 'sber.parez.hotovo';
  }
}
