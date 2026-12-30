// Velká huť v Kovárnách: Struska za suroviny a poctivou práci u pece odlije slitinu, z karavan má každý den tři vzácné věci.
import data from '../../design/predmety.json' with { type: 'json' };
import '../../art/scenes/city/folk.js';
import { drawFolk } from '../../art/scenes/townsfolk.js';
import { C } from '../../art/palette.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp, ease } from '../../ui/src/palette.js';
import { glow } from '../work/smithart.js';
import { Place, inflect, purse } from '../work/place.js';
import { TONE, materialPix } from './art.js';
import { MATERIALS, addMaterial, countOf, hasSeen, priceOf, takeMaterial } from './bag.js';
import { ringAround } from './bench.js';
import { statLines, traitsFrom } from './plan.js';
import { CUP, FIRE, FLOOR, MOLD, SHELF, SLOTS, STAND, buildSmelter, drawCup, drawFire, drawMold, drawStream, flameY } from './smelterart.js';

const HUT = data.hut, R = HUT.rec, BAND = .08, NEED = 3, LIMIT = 10, HOLD = ['interact', 'light', 'heavy', 'guard'];
const mix = (day, salt) => { let h = Math.imul(day + 1, 374761393) ^ Math.imul(salt + 1, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
let room = null;

/** Tři věci z dnešní karavany. Záleží jen na dni, takže po smrti jsou na polici tytéž. Koupená je null. */
export function goodsOf(run) {
  const { day } = run.today, pool = [...HUT.zbozi], out = []; while (out.length < HUT.na_den) out.push(pool.splice(mix(day, 20 + out.length) % pool.length, 1)[0]);
  const sold = run.today.hut?.den === day ? run.today.hut.pryc : []; return out.map(id => sold.includes(id) ? null : id);
}
export const goodsPrice = id => Math.ceil(priceOf(id) * HUT.prirazka);
export function buyGoods(run, id, pay) {
  if (!goodsOf(run).includes(id)) return null; const cena = goodsPrice(id); if (run.today.coins < cena) return { chybi: cena - run.today.coins };
  pay(-cena); if (run.today.hut?.den !== run.today.day) run.today.hut = { den: run.today.day, pryc: [] }; run.today.hut.pryc.push(id); addMaterial(run, id); return { id };
}
export const lacking = (run, { z }) => Object.entries(z).filter(([id, n]) => countOf(run, id) < n).map(([id, n]) => ({ id, n: n - countOf(run, id) }));
/** Jakost odlitku: polovinu dělá oheň, polovinu ruka při lití. */
export const gradeOf = (heat, pour) => { const s = (clamp(heat) + clamp(pour)) / 2; return s >= .82 ? 3 : s >= .5 ? 2 : 1; };

export class Smelter extends Place {
  constructor(ctx) {
    super(ctx); room ??= buildSmelter(); this.floor = FLOOR + 6; this.state = 'pick'; this.st = 0; this.heat = .3; this.pick = 0; this.grow = 0; this.level = 0; this.tilt = 0; this.job = null; this.goods = goodsOf(this.run);
    const first = !this.flags.hut; this.flags.hut = true; this.save(); this.later(.5, () => this.say('struska', first ? R.poprve : this.one(R.zpatky), 4));
  }
  get panel() { return this.state === 'pick'; }
  get recipe() { return HUT.slitiny[this.pick]; }
  get ware() { return this.goods[this.pick - HUT.slitiny.length]; }
  heads() { return { struska: [STAND, FLOOR - 58], hrdina: [240, 250] }; }

  press(name, down) {
    if (!down || this.state !== 'pick') return;
    if (name === 'left' || name === 'right') this.choose((this.pick + (name === 'left' ? -1 : 1) + SLOTS.length) % SLOTS.length);
    if (name === 'interact' || name === 'jump') this.use();
  }
  choose(i) { if (i === this.pick) return; this.pick = i; this.grow = 0; this.sound('ui.move'); }
  point(x, y, click) {
    if (this.state !== 'pick') return false; const i = SLOTS.findIndex(s => Math.abs(s - x) < 14 && y > SHELF - 34 && y < SHELF + 8), work = y > 110 && y < 250 && x < 340;
    if (click && !this.over) { if (i >= 0) this.choose(i); else if (work) this.use(); } return i >= 0 || work;
  }
  /** Esc vede vždycky ven. Rozdělanou tavbu dolije Struska, z ukvapené práce je ale kov chatrný. */
  back() { this.sound('ui.back'); if (this.job && !this.job.grade) this.#give(1); this.leave(); return true; }

  use() {
    if (!this.recipe) return this.#buy(); const short = lacking(this.run, this.recipe);
    if (short.length) { this.sound('ui.deny'); return this.say('struska', R.chybi, 2.6); }
    for (const [id, n] of Object.entries(this.recipe.z)) takeMaterial(this.run, id, n);
    this.job = { r: this.recipe, good: 0, since: 0 }; this.#to('heat'); this.heat = .15; this.level = 0; this.spend(HUT.minut); this.save(); this.sound('hut.vsadit'); this.say('struska', R.zar, 3.4);
    for (let i = 0; i < 14; i++) this.add(CUP[0] + this.rnd(-8, 8), CUP[1] - 14, this.rnd(-40, 40), this.rnd(-110, -40), i & 1 ? C.F3 : C.F4, .7);
  }
  #buy() {
    const { ware } = this; if (!ware) { this.sound('ui.deny'); return this.say('struska', R.prodano, 2.4); }
    const got = buyGoods(this.run, ware, n => this.pay(n)); if (got.chybi) { this.sound('ui.deny'); return this.say('struska', R.nema.replace('{c}', inflect(got.chybi)), 3); }
    this.goods = goodsOf(this.run); this.save(); this.say('struska', R.koupil, 2.6);
  }
  #to(state) { this.state = state; this.st = 0; }
  #give(grade) { this.job.grade = grade; addMaterial(this.run, this.job.r.id, this.job.r.da, grade); this.save(); }
  get pumping() { return HOLD.some(a => this.held.has(a)); }

  tick(dt) {
    this.st += dt; this.grow = Math.min(1, this.grow + dt * 5); const { job, st } = this, on = this.pumping && this.free;
    if (this.state === 'heat') {
      this.heat = clamp(this.heat + (on ? .46 : -.3) * dt, .06, 1); if (on && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = .55; this.sound('hut.mech'); }
      const near = Math.abs(this.heat - job.r.zar) < BAND; if (near) job.good += dt; if (near || job.since) job.since += dt;
      if (job.good >= NEED || st >= LIMIT) { job.fire = clamp(1 - (job.since - job.good) / NEED) * clamp(job.good / NEED); this.held.clear(); this.#to('carry'); this.say('struska', job.fire > .7 ? R.dobry_zar : R.spatny_zar, 2.4); }
    } else {
      this.heat += (.3 - this.heat) * Math.min(1, dt * 1.5);
      if (this.state === 'carry' && st > 1.3) { this.held.clear(); this.#to('pour'); this.say('struska', R.lit, 2.6); }
      else if (this.state === 'pour') {
        this.tilt = clamp(this.tilt + (on ? 2.6 : -4) * dt); const was = this.level; if (this.tilt > .55) { this.level += (this.tilt - .4) * .62 * dt; if ((this.drip = (this.drip ?? 0) - dt) <= 0) { this.drip = .4; this.sound('hut.lit'); } }
        if (this.level > 1.14 && was <= 1.14) { this.sound('hut.rozlito'); for (let i = 0; i < 26; i++) this.add(MOLD[0] + this.rnd(-26, 26), MOLD[1] - 22, this.rnd(-90, 90), this.rnd(-120, -30), i & 1 ? C.F3 : C.F4, .8); this.#cast(); }
        else if (!on && this.tilt === 0 && this.level > .8) this.#cast();
      } else if (this.state === 'cool') { this.tilt = clamp(this.tilt - dt * 4); if (st > 1.5) { this.#to('done'); this.sound('hut.hotovo'); this.say('struska', R.hotovo[job.grade - 1], 3.4); } }
      else if (this.state === 'done' && st > 3) { this.job = null; this.level = 0; this.#to('pick'); }
    }
  }
  #cast() { this.#give(gradeOf(this.job.fire, 1 - Math.max(0, Math.abs(this.level - 1) - .03) * 5)); this.#to('cool'); }

  paint(easel) {
    const { t, state, st, job } = this; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = FLOOR; easel.fb.d.set(room.d); easel.depth.fill(1);
    const aim = state === 'pick' ? this.recipe?.zar ?? null : state === 'heat' ? job.r.zar : null; drawFire(easel, this.heat, t, aim);
    SLOTS.forEach((x, i) => {
      const id = i < HUT.slitiny.length ? HUT.slitiny[i].id : this.goods[i - HUT.slitiny.length]; if (!id) return; const pix = materialPix(id); pix.blit(easel.fb, x - (pix.w >> 1), SHELF - pix.h + 2, false, 1, easel.depth);
      if (i === this.pick && state === 'pick') ringAround((X, Y, c) => easel.put(X, Y, c, 3), x, SHELF - 10, 15, 14, C.B5, this.grow, i);
    });
    const moved = state === 'pick' || state === 'heat' ? 0 : state === 'carry' ? ease(clamp(st / 1.1)) : state === 'done' ? 1 - ease(clamp((st - 1.5) / 1.2)) : 1, x = CUP[0] + (MOLD[0] - 24 - CUP[0]) * moved, y = CUP[1] + 12 * moved, hot = state === 'heat' ? clamp(st / 3) * 1.05 : job && state !== 'done' ? 1.05 : 0;
    const metal = state === 'cool' ? glow(1.05 - st * .5) : state === 'done' && job ? TONE[job.r.id].slice(1) : [C.F2, C.F3, C.F4]; drawMold(easel, this.level, metal.length > 2 ? metal : [C.F2, C.F3, C.F4], state === 'pour' || state === 'carry');
    const lip = drawCup(easel, x, y, this.tilt, hot, Boolean(job) && !['cool', 'done'].includes(state)); if (state === 'pour' && this.tilt > .55) drawStream(easel, lip[0] + 1, lip[1], MOLD[1] + 1 - Math.round(Math.min(1.1, this.level) * 18), t);
    if (this.recipe && state === 'pick') this.#ingredients().forEach(({ id, x: X, ok }) => { const pix = materialPix(id); if (ok) pix.blit(easel.fb, X - (pix.w >> 1), MOLD[1] - 40 - (pix.h >> 1), false, 3, easel.depth); else for (let j = 0; j < pix.h; j++) for (let i = 0; i < pix.w; i++) if (pix.d[j * pix.w + i] && (i + j) & 1) easel.put(X - (pix.w >> 1) + i, MOLD[1] - 40 - (pix.h >> 1) + j, C.B2, 3); });
    easel.shadow(STAND, FLOOR + 1, 15, C.P1); easel.figure(drawFolk('struska', { t, x: STAND, y: FLOOR, anim: 'idle', facing: -1, talking: this.said?.who === 'struska', seed: 1 }), STAND, FLOOR + 2, -1); this.paintParts(easel);
    const flick = Math.sin(t * 9) * 2 + Math.sin(t * 15) * 2, lights = [{ x: FIRE, y: FLOOR - 26, r: 92 + this.heat * 80 + flick }, { x: 300, y: SHELF - 14, r: 150, plain: true }, { x: STAND, y: FLOOR - 24, r: 52, plain: true }]; if (hot > .3) lights.push({ x, y: y - 10, r: 34 + hot * 30 }); if (this.level > .1 && state !== 'done') lights.push({ x: MOLD[0], y: MOLD[1] - 8, r: 50 });
    easel.light({ from: 'soumrak', mood: 'soumrak', lights });
  }
  #ingredients() { const list = Object.entries(this.recipe.z); return list.map(([id, n], i) => ({ id, n, have: countOf(this.run, id), ok: countOf(this.run, id) >= n, x: 292 + (i - (list.length - 1) / 2) * 44 })); }
  overlay(ctx) {
    const text = (s, y, c) => drawText(ctx, s, 240, y, c, { align: 'center' }), { state, job } = this;
    if (state === 'done' && job) return text(`${MATERIALS[job.r.id].nazev}, ${job.r.da} ks, ${['chatrná', 'dobrá', 'čistá'][job.grade - 1]} jakost`, 236, PAL.text[3]);
    if (state !== 'pick') return; const id = this.recipe?.id ?? this.ware; if (!id) return text('Prázdné místo. Zítra přijede další karavana.', 236, PAL.text[2]);
    const m = MATERIALS[id], signs = traitsFrom(id); text(m.nazev, 231, PAL.text[3]);
    text([...statLines(m.staty ?? {}).map(s => s.text), ...signs.length ? [`${m.znak === 'cursed' ? 'prokletí' : 'požehnání'}: ${signs.map(s => s.nazev).join(', ')}`] : []].join('   ') || m.popis, 242, PAL.hemp[3]);
    if (this.recipe) for (const { n, have, ok, x } of this.#ingredients()) drawText(ctx, `${Math.min(have, 99)}/${n}`, x, MOLD[1] - 26, ok ? PAL.text[3] : PAL.lamp.fire[1], { align: 'center' });
  }
  /** Co přesně chybí, řekne jménem: bez toho by hráč hádal podle obrázku. */
  get wants() { return this.recipe ? lacking(this.run, this.recipe).map(({ id, n }) => `${MATERIALS[id].nazev.toLowerCase()} ${n} ks`).join(', ') : ''; }
  draw(ctx) {
    this.overlay(ctx); this.speech(ctx); purse(ctx, this.today.coins, this.money, this.t); if (this.ctx.ui.screen !== 'hud' || this.over) return;
    const { state } = this; if (state === 'heat') return this.hints(ctx, [['drž E', 'dmýchat'], ['pusť', 'ať oheň klesne k čáře']]); if (state === 'pour') return this.hints(ctx, [['drž E', 'lít'], ['pusť', 'u čáry']]); if (state !== 'pick') return;
    const wants = this.wants; this.hints(ctx, [['A D', 'vybrat'], ...this.recipe ? wants ? [['chybí', wants]] : [['E', 'tavit']] : this.ware ? [['E', `koupit za ${inflect(goodsPrice(this.ware))}`]] : [], ['Esc', 'odejít']], 257, 466);
  }
}

/** Dveře v Kovárnách. */
export const hut = {
  id: 'hut', mesto: true,
  enter(w) { const d = w.at?.('hut'); if (!d) return; w.add({ id: 'hut', kind: 'dvere', type: 'spot', x: d.x, text: 'Velká huť' }); w.mark({ id: 'hut', x: d.x, label: 'Velká huť', icon: 'dum', known: false }); },
  use(w, prop) {
    if (prop.id !== 'hut') return; const { story } = w; let activity;
    activity = new Smelter({ game: w.game, ui: story.ui, story, sound: story.sound, music: story.music, stage: story.hooks.stage?.(), done: () => activity.done() }); activity.where = 'hut'; w.open(activity); return true;
  },
};
