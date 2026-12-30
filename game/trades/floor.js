// Burza u Vah: šest lan, na každém jeden podnik. Nahoru přivázat, dolů odvázat nebo vsadit na pád.
import { LANES, LOW, TOP, buildHall, drawLane } from '../../art/trades-hall.js';
import { drawWalker } from '../../art/scenes/townsfolk.js';
import { C } from '../../art/palette.js';
import { drawText } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { inflect } from '../work/place.js';
import { DATA, wanted } from './common.js';
import { Room } from './room.js';
import { Exchange, FIRMS, partOf } from './shares.js';

const RULES = DATA.burza, DAYS = 9, BROKER = 446;
let hall = null;

/** Proč se dovnitř nedostane, nebo null. */
export const floorRefusal = run => { const { minutes } = run.today; return wanted(run) >= 2 ? RULES.slova.hledany : minutes < RULES.otevreno[0] || minutes >= RULES.otevreno[1] ? RULES.slova.zavreno : new Exchange(run).banned ? RULES.slova.zakaz : null; };

export class Floor extends Room {
  constructor(ctx) {
    super(ctx); hall ??= buildHall(); this.market = new Exchange(this.run); this.pick = 0; this.jolt = FIRMS.map(() => 0); this.part = partOf(this.today.minutes);
    this.y = FIRMS.map(id => this.height(id, this.market.price(id)));
    const fallen = this.market.settle(), fine = this.market.caught(); this.fine = fine; this.save();
    this.later(.5, () => fine !== null ? this.talk('prace.pomluva.odhaleno') : this.say('vazka', fallen.length ? RULES.slova.vypadl : this.any(RULES.slova.vitej), 3.4));
  }
  get panel() { return true; }
  get id() { return FIRMS[this.pick]; }
  heads() { return { vazka: [BROKER - 8, 160], hrdina: [240, 250], mysl: [240, 250] }; }
  /** Dvojnásobek obvyklé ceny visí pod trámem, polovina u podlahy. */
  height(id, price) { return clamp(118 - Math.log2(price / RULES.podily[id].cena) * 56, TOP + 18, LOW); }
  values() {
    const [a, b] = this.market.news(), seen = i => this.market.known(i) ? this.market.news()[i].pravda ? ' (Je to pravda.)' : ' (Je to lež.)' : '';
    return { vazka_rec: this.any(RULES.slova.vitej), zprava_1: a.text + seen(0), zprava_2: b.text + seen(1), over_0: this.market.known(0), over_1: this.market.known(1), pomluvil: this.market.rumoured, firma: RULES.podily[this.id].nazev, overeno: this.told ?? '', pokuta: inflect(this.fine ?? 0) };
  }
  choose(i) { if (i === this.pick) return; this.pick = i; this.sound('ui.move'); }
  press(name, down) {
    if (!down) return;
    if (name === 'left' || name === 'right') this.choose((this.pick + (name === 'left' ? 5 : 1)) % 6);
    if (name === 'jump') this.trade('up'); if (name === 'down') this.trade('down');
    if (name === 'interact') this.talk('prace.vazka');
  }
  trade(way) {
    const { slova } = RULES, res = this.market[way](this.id);
    if (res.chyba) { this.sound('ui.deny'); return this.say('vazka', slova[res.chyba], 2.2); }
    this.money = { amount: res.coins + (this.money?.t < .5 ? this.money.amount : 0), t: 0 }; this.jolt[this.pick] = 1; this.sound('amb.scale'); this.sound(res.coins > 0 ? 'world.coin.gain' : 'world.coin.spend', { gain: .7 }); this.save();
    if (!this.said) this.say('vazka', this.any(slova[res.co === 'zrusil' ? 'prodal' : res.co]), 1.6);
  }
  point(x, y, click) {
    const i = LANES.findIndex(l => Math.abs(l - x) < 30 && y > 30 && y < 250), broker = Math.abs(x - BROKER) < 22 && y > 150;
    if (click && this.free) { if (broker) this.talk('prace.vazka'); else if (i >= 0) this.choose(i); } return i >= 0 || broker;
  }
  back() { this.sound('ui.back'); this.leave(); return true; }
  go(id) {
    const m = this.market;
    if (id === '@prace_odejit') return this.leave();
    if (id === '@prace_zpravy') return this.talk('prace.zpravy');
    if (id === '@prace_pomluva') return this.talk('prace.pomluva');
    if (id?.startsWith('@prace_overit_')) { const true_ = m.verify(+id.at(-1)); this.told = true_ ? 'Ptala jsem se dvou lidí. Je to pravda.' : 'Pustil to někdo schválně. Je to lež.'; this.sound('world.coin.spend'); this.save(); return this.talk('prace.overeno'); }
    if (id?.startsWith('@prace_pomluva_')) { m.rumour(this.id, id.endsWith('1') ? 1 : -1); this.sound('world.coin.spend'); this.save(); return this.talk('prace.pomluva.sla'); }
  }
  tick(dt) { FIRMS.forEach((id, i) => { this.y[i] += (this.height(id, this.market.price(id)) - this.y[i]) * Math.min(1, dt * 2.5); this.jolt[i] = Math.max(0, this.jolt[i] - dt * 2.4); }); }

  paint(easel) {
    const { t } = this, { day } = this.today; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(hall.d); easel.depth.fill(1);
    FIRMS.forEach((id, i) => {
      const from = Math.max(1, day - DAYS), history = Array.from({ length: day - from }, (_, k) => this.height(id, this.market.price(id, from + k, 0))); history.push(this.height(id, this.market.price(id)));
      drawLane(easel, i, id, { y: Math.round(this.y[i]), t, history, n: this.market.held(id), on: i === this.pick, jolt: this.jolt[i] });
    });
    easel.shadow(BROKER, 247, 12, C.P2); const a = drawWalker({ kind: 'kosik', seed: 9, t, anim: 'idle', stride: 0, talking: this.speaks('vazka') }); a.buf.outline(C.P1); easel.figure(a, BROKER, 246, -1);
    const mood = this.today.minutes > 1020 ? 'soumrak' : 'odpoledne'; easel.light({ from: mood, mood, lights: [{ x: LANES[this.pick], y: this.y[this.pick], r: 58, plain: true }, { x: BROKER, y: 210, r: 60, plain: true }] });
  }
  overlay(ctx) {
    const m = this.market, id = this.id, f = RULES.podily[id], n = m.held(id);
    FIRMS.forEach((k, i) => drawText(ctx, String(m.price(k)), LANES[i], this.y[i] - 27, i === this.pick ? PAL.text[3] : PAL.hemp[3], { align: 'center' }));
    drawText(ctx, `${f.nazev}, ${f.co}`, 240, 222, PAL.text[3], { align: 'center' });
    const gain = m.worth(id) - m.paid(id);
    drawText(ctx, n ? `${n > 0 ? 'Držíš' : 'Na pád sázíš'} ${Math.abs(n)}, ${gain >= 0 ? 'zisk' : 'ztráta'} ${inflect(Math.abs(gain))}` : `Koupíš za ${m.ask(id)}, prodáš za ${m.bid(id)}`, 240, 234, n ? gain >= 0 ? PAL.lamp.fire[2] : PAL.text[2] : PAL.hemp[3], { align: 'center' });
  }
  draw(ctx) { super.draw(ctx); if (this.free) { const n = this.market.held(this.id); this.hints(ctx, [['A D', 'lano'], ['W', n < 0 ? 'zrušit sázku' : 'koupit'], ['S', n > 0 ? 'prodat' : 'vsadit na pád'], ['E', 'Vážka'], ['Esc', 'odejít']], 254, 466); } }
}
