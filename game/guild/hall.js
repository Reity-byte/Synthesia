// Cechovní dům zevnitř: chodí se po něm, lidé tu bydlí, vracejí se z cest a chtějí mluvit. Pravidla jsou v rules.js, texty v design/cech.json.
import data from '../../design/cech.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { HeroArt } from '../../art/cast.js';
import { HALL, buildHall, buildHallFront, drawGear, drawOar } from '../../art/guild.js';
import { MemberArt, drawVydra } from '../../art/guildfolk.js';
import { drawWalker } from '../../art/scenes/townsfolk.js';
import { drawBrush } from '../../ui/src/brush.js';
import { balance } from '../../ui/src/dialogue.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp } from '../../ui/src/palette.js';
import { T } from '../../ui/src/strings.cs.js';
import { Place, inflect } from '../work/place.js';
import { Desk } from './table.js';
import { Atlas } from './atlas.js';
import { VOICE } from './voice.js';
import { GEAR, PEOPLE, jobOf, buyGear, catchUp, dismiss, eventOf, found, fulfil, guildOf, isAway, isHurt, member, payDebt, payWages, settleEvent } from './rules.js';
import { eventNodes, first, memberNodes, reportText, vydraNodes, vydraVars } from './talk.js';

export const NAMES = { ...data.jmena, ...Object.fromEntries(data.lide.map(p => [p.id, p.jmeno])) };
export { VOICE };
Object.assign(T.names, NAMES);
const { F2, F3, F4, B4, P2 } = C, G = HALL.ground, REACH = 22, MAPA = data.mapa, SPEED = 96, WALK = 52, VW = 480, H = data.hlasky;
let room = null, front = null;

export class Hall extends Place {
  constructor(ctx) {
    super(ctx); room ??= buildHall(); front ??= buildHallFront(); this.floor = G;
    this.hero = { x: HALL.door + 12, vx: 0, facing: 1, stride: 0 }; this.art = new HeroArt(); this.cam = 0; this.desk = null; this.folk = new Map(); this.guest = null; this.event = null; this.news = []; this.note = null; this.idle = 6;
    const before = new Set(this.g?.venku.flatMap(t => t.lide) ?? []); this.catchUp(); this.settle(); for (const [id, a] of this.folk) if (before.has(id)) { a.x = HALL.door - 6 - this.R() * 10; } else a.x = a.goal;
    this.wait = 1;
  }
  get g() { return guildOf(this.run); }
  /** Myš platí jen u stolu. */
  get panel() { return Boolean(this.desk); }
  vars() { return { ...this.ctx.story.vars?.(), ...super.vars(), ...vydraVars(this.run) }; }
  say(who, text, seconds = 2.6) { super.say(who, text, seconds); }
  sound(name, options) { const v = name.startsWith('talk.') && VOICE[name.slice(5)]; if (name === 'talk.mysl' || name === 'talk.hrdina') return; super.sound(v ? `talk.${v[0]}` : name, v ? { pitch: v[1], ...options } : options); }

  // --- kdo je doma ---
  catchUp() { const list = catchUp(this.run); this.news.push(...list); if (this.g) this.g.zpravy = []; }
  /** Srovná lidi v domě s tím, kdo tu má být. Kdo přišel, vejde dveřmi, kdo odešel, dveřmi zmizí. */
  settle() {
    const { g } = this; if (!g) return; let hurt = 0, n = 0; const day = this.today.day;
    for (const m of g.lide) {
      const sick = isHurt(m, day), home = sick ? HALL.sick[hurt++ % 3] : HALL.homes[n % HALL.homes.length]; n++; if (isAway(g, m.id) || g.spolu === m.id || m.pujcen) { const a = this.folk.get(m.id); if (a) { a.goal = HALL.door; a.leaves = true; } continue; }
      const a = this.folk.get(m.id) ?? { id: m.id, x: HALL.door, vx: 0, facing: 1, stride: 0, art: new MemberArt(m.id) }; Object.assign(a, { goal: home, sick, leaves: false }); this.folk.set(m.id, a);
    }
    for (const [id, a] of this.folk) if (!member(g, id)) { a.goal = HALL.door; a.leaves = true; }
  }
  sent() { this.settle(); }
  /** Nit povede hrdinu tam, kde se sejde s lidmi. */
  goal(job) { this.ctx.story.wilds?.setGoal({ place: job.misto, x: null, label: job.nazev }); }
  get quiet() { return H.vsichni_venku; }

  // --- řeč ---
  heads() {
    const at = { hrdina: this.desk ? [240, 200] : [clamp(this.hero.x - this.cam, 14, 466), G - 40], vydra: this.desk ? [430, 214] : [clamp(HALL.keeper - this.cam, 20, 460), G - 52] }; at.mysl = at.hrdina;
    this.desk?.folk.forEach((id, i) => { at[id] = [this.desk.fx(i), 202]; }); for (const [id, a] of this.folk) at[id] ??= [clamp(a.x - this.cam, 14, 466), G - 46];
    if (this.guest) at[this.guest.id] = [clamp(this.guest.x - this.cam, 14, 466), G - 46]; return at;
  }
  show(nodes, start = 'start') { this.held.clear(); this.said = null; this.note = null; this.ctx.ui.show('talk', { nodes, start, vars: this.vars(), at: this.heads() }); }
  vydra() {
    if (this.g) { if (this.said?.who !== 'vydra' && this.R() < .3 && !this.g.mzdy) this.say('vydra', this.one(H.vydra), 3); return this.show(vydraNodes(this.run), 'cech.vydra.rec'); }
    const seen = this.flags.cech_videl; this.flags.cech_videl = true; this.show(vydraNodes(this.run), seen ? 'cech.vydra.jak' : 'cech.vydra.poprve');
  }
  go(id) {
    const [, what, arg] = id.match(/^@cech_([a-z]+)_?(\w*)$/) ?? [], { run } = this;
    switch (what) {
      case 'zaloz': if (found(run, data.jmena_cechu[arg], this.flags.cech_jak === 'dluh')) { this.sound('ui.seal'); this.money = null; this.save(); return this.show(vydraNodes(run), 'cech.vydra.zalozeno'); } return this.sound('ui.deny');
      case 'vyplata': { const n = payWages(run); if (n) { this.paid(-n); this.say('vydra', H.vyplaceno); } break; }
      case 'dluh': { const n = payDebt(run); if (n) { this.paid(-n); this.say('vydra', H.splaceno); } break; }
      case 'cekat': return this.waitForThem();
      case 'splni': { const had = this.today.coins; if (fulfil(run, arg)) { if (had !== this.today.coins) this.paid(this.today.coins - had); this.sound('fate.choose'); this.save(); return this.show(memberNodes(run, arg), 'splneno'); } break; }
      case 'ven': this.g.spolu = arg; this.settle(); this.sound('ui.confirm'); break;
      case 'doma': this.g.spolu = null; this.settle(); break;
      case 'pryc': dismiss(run, arg); this.settle(); this.sound('world.door'); break;
      case 'volba': { const e = this.event, had = this.today.coins, { odesel } = settleEvent(run, e, +arg); this.event = null; if (this.guest) this.guest.goal = HALL.door; if (had !== this.today.coins) this.paid(this.today.coins - had); if (odesel) this.news.push({ druh: 'odchod', lide: [odesel] }); this.settle(); break; }
    }
    this.save();
  }
  /** Peníze už pravidla odečetla, tady se jen ukážou. */
  paid(amount) { this.money = { amount, t: 0 }; this.sound(amount > 0 ? 'world.coin.gain' : 'world.coin.spend'); }
  waitForThem() {
    const next = this.g.venku.filter(t => t.navrat.den === this.today.day).sort((a, b) => a.navrat.minuty - b.navrat.minuty)[0]; if (!next) return;
    this.say('vydra', H.ceka, 2.2); this.later(2.2, () => { this.today.minutes = Math.max(this.today.minutes, next.navrat.minuty); this.catchUp(); this.settle(); this.sound('world.door'); this.wait = 1.2; this.save(); });
  }
  /** Zprávy po jedné: kdo se vrátil a s čím, pak případně událost dne. */
  tell() {
    const z = this.news.shift();
    if (!z) { if (!this.event && !this.guest && this.g) { const e = eventOf(this.run); if (e) this.start(e); } return; }
    this.wait = 1; if (z.druh === 'povyseni') return this.show(vydraNodes(this.run), 'cech.vydra.povyseni');
    const text = reportText(this.run, z), good = z.druh === 'predbehli' || z.vysledek === 'skvele' || z.vysledek === 'dobre';
    this.note = { text, t: 0, left: 3.6 + text.length }; this.sound(good ? 'world.chime' : z.padl ? 'bell.cracked' : 'ui.page'); if (z.grose) this.paid(z.grose);
    if (z.druh === 'vyprava') { if (good) this.ctx.story.reward?.(Math.round(4 + (jobOf(z.job).plat || 20) / 5)); const who = z.lide.find(id => id !== z.padl && this.folk.has(id)); if (who) this.later(.9, () => this.say(who, good ? PEOPLE[who].dobre : PEOPLE[who].zle, 3)); }
    this.wait = this.note.left + .3; this.save();
  }
  start(e) {
    this.event = e; const nodes = eventNodes(this.run, e), guest = data.udalosti[e.id].radky.map(r => r.kdo).find(k => ['zenska', 'kluk', 'bily', 'pevec'].includes(k));
    const open = () => { this.show(nodes); }; if (!guest) return this.later(.4, open);
    this.sound('world.door'); this.guest = { id: guest, x: HALL.door, goal: clamp(this.hero.x - 34, HALL.door + 40, 560), facing: 1, stride: 0, vx: 0, open };
  }

  // --- ovládání ---
  press(name, down) { if (!down) return; if (this.desk) return this.desk.key(name); if (name === 'interact') this.busy ? this.skip() : this.spot?.use(); }
  /** Host jde ke stolu nebo čeká zpráva: nic jiného teď nezačínat. */
  get busy() { return Boolean(this.event); }
  skip() { if (this.note) this.note.left = Math.min(this.note.left, .2); }
  point(x, y, click) { return Boolean(this.desk?.point(x, y, click)); }
  /** Esc složí, co leží na stole. Jinak otevře nabídku jako na ulici, ven se chodí dveřmi. */
  back() { if (!this.free || !this.desk) return false; if (!this.desk.back()) { this.desk = null; this.said = null; this.sound('ui.back'); } return true; }
  sitDown(Kind = Desk) { if (!this.g) { this.sound('ui.deny'); return this.say('vydra', H.bez_cechu, 3); } this.said = this.note = null; this.held.clear(); this.desk = new Kind(this); this.sound('ui.page'); }
  buy(id) { const { cena } = GEAR[id]; if (!buyGear(this.run, id)) { this.sound('ui.deny'); return this.say('vydra', H.nema, 2.8); } this.paid(-cena); this.sound('ui.seal'); this.say('vydra', H.koupeno, 2.8); this.save(); for (let i = 0; i < 26; i++) this.add(HALL.gear[id] - this.cam + this.rnd(-22, 22), id === 'prapor' || id === 'zvonek' ? 110 : G - 30 + this.rnd(-20, 20), this.rnd(-30, 30), this.rnd(-50, 0), i & 1 ? B4 : C.B3, .8, 120); }
  get spot() {
    const { x } = this.hero, { g } = this, list = [{ at: HALL.door, y: 122, text: 'Ven', use: () => this.leave() }, { at: HALL.table, y: G - 40, text: 'Zakázky', use: () => this.sitDown() }, { at: HALL.map, y: 62, text: MAPA.nazev, more: this.g ? MAPA.popis : null, use: () => this.sitDown(Atlas) }, { at: HALL.keeper, y: G - 60, text: 'Vydra', use: () => this.vydra() }];
    if (g) { for (const a of this.folk.values()) if (!a.leaves) list.push({ at: a.x, y: G - 54, text: first(a.id), use: () => { a.facing = Math.sign(this.hero.x - a.x) || 1; this.show(memberNodes(this.run, a.id)); } }); for (const [id, q] of Object.entries(GEAR)) if (!g.vybaveni.includes(id)) list.push({ at: HALL.gear[id], y: id === 'prapor' || id === 'zvonek' ? 74 : G - 62, text: `${q.nazev}, ${inflect(q.cena)}`, more: q.popis, gear: id, far: 3, use: () => this.buy(id) }); }
    return list.map(s => ({ ...s, d: Math.abs(s.at - x) + (s.far ?? 0) })).filter(s => s.d < REACH).sort((a, b) => a.d - b.d)[0] ?? null;
  }

  tick(dt) {
    const { hero } = this, dir = this.free && !this.desk ? (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0) : 0;
    hero.vx += (dir * SPEED - hero.vx) * Math.min(1, dt * 14); if (Math.abs(hero.vx) < 3) hero.vx = 0; hero.x = clamp(hero.x + hero.vx * dt, 26, HALL.w - 22); if (dir) hero.facing = dir;
    const was = Math.floor(hero.stride / 11); hero.stride += Math.abs(hero.vx * dt); if (Math.floor(hero.stride / 11) !== was && hero.vx) this.sound('step.wood', { gain: .5 });
    this.art.tick(this.view(hero), {}); this.cam += (clamp(hero.x - 240, 0, HALL.w - VW) - this.cam) * (this.t < .1 ? 1 : Math.min(1, dt * 6));
    for (const [id, a] of this.folk) { this.#walk(a, dt); a.art.tick(this.view(a, a.sick && !a.vx ? 'bench' : null), {}); if (a.leaves && Math.abs(a.x - HALL.door) < 4) this.folk.delete(id); }
    const u = this.guest; if (u) { this.#walk(u, dt); if (!u.vx && u.open && this.free && !this.desk) { const { open } = u; u.open = null; hero.facing = Math.sign(u.x - hero.x) || -1; open(); } if (!u.open && u.goal === HALL.door && Math.abs(u.x - HALL.door) < 4) { this.guest = null; this.sound('world.door'); } }
    if (this.note) { this.note.t += dt; if ((this.note.left -= dt) <= 0) this.note = null; }
    this.desk?.update(dt); if (this.R() > .9) this.add(HALL.hearth - this.cam + this.rnd(-14, 14), 206, this.rnd(-6, 6), this.rnd(-40, -16), F3, .7, -20);
    if (!this.free || this.desk || this.event) return;
    if ((this.wait -= dt) <= 0 && !this.said && !this.note) { this.wait = 1; this.tell(); }
    if ((this.idle -= dt) <= 0 && !this.said && !this.note) { this.idle = 9 + this.R() * 6; const near = [...this.folk.values()].filter(a => !a.leaves && !a.sick && Math.abs(a.x - hero.x) < 150); if (near.length) { const a = this.one(near); this.say(a.id, PEOPLE[a.id].doma, 2.4); } else if (this.g && Math.abs(HALL.keeper - hero.x) < 160) this.say('vydra', this.one(H.vydra), 3); }
  }
  #walk(a, dt) { const d = a.goal - a.x; a.vx = Math.abs(d) < 2 ? 0 : Math.sign(d) * WALK; a.x += clamp(a.vx * dt, -Math.abs(d), Math.abs(d)); a.stride += Math.abs(a.vx * dt); if (a.vx) a.facing = Math.sign(a.vx); else if (Math.abs(this.hero.x - a.x) < 70 && !a.sick) a.facing = Math.sign(this.hero.x - a.x) || a.facing; }
  view(h, pose = null) { const move = Math.abs(h.vx) > 8; return { x: h.x, y: pose ? G - 2 : G, vx: h.vx, vy: 0, facing: h.facing, anim: move ? 'walk' : pose ?? 'idle', stride: h.stride, t: this.t + (h.id?.length ?? 0), onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; }

  // --- kresba ---
  paint(easel) {
    if (this.desk) return this.desk.paint(easel); const { t, hero, g } = this, cam = easel.cam = Math.round(this.cam), h = HALL.hearth - cam; easel.drop = 0; easel.rise = 0; easel.ground = G; easel.depth.fill(1); easel.fb.d.fill(C.P1);
    room.blit(easel.fb, -cam, 0, false, 1, easel.depth); const names = g ? [...g.lide.map(m => m.id), ...g.padli] : []; HALL.oars.forEach((x, i) => { const id = names[i]; drawOar(easel, x, { broken: g?.padli.includes(id), old: !id, i: (id?.length ?? 0) + i }); });
    for (let i = 0; i < 34; i++) { const n = Math.sin(t * 7 + i * 1.7) + Math.sin(t * 11 + i * .8), k = (8 + n * 3) * Math.sin((i + .5) / 34 * Math.PI) + 1; for (let j = 0; j < k; j++) easel.put(h - 17 + i, 211 - j, j < k * .4 ? F4 : j < k * .72 ? F3 : F2, 3); }
    const near = this.free && this.spot; for (const id in HALL.gear) if (g) drawGear(easel, id, t, Boolean(g?.vybaveni.includes(id)), near?.gear === id);
    if (g?.vybaveni.includes('kotel')) for (let i = 0; i < 5; i++) { const k = (t * .35 + i * .2) % 1; easel.put(h - 6 + i * 3 + Math.sin(k * 9) * 2, 176 - k * 16, B4, 3); } this.paintParts(easel, true);
    easel.shadow(HALL.keeper, G + 1, 10, P2); const talking = this.said?.who === 'vydra' || this.ctx.stage?.speaker === 'vydra'; easel.figure(drawVydra({ t, talking }), HALL.keeper, G, Math.sign(hero.x - HALL.keeper) || -1);
    for (const a of this.folk.values()) { easel.shadow(a.x, G + 1, 9, P2); a.art.paint(easel, this.view(a, a.sick && !a.vx ? 'bench' : null)); }
    if (this.guest) this.paintGuest(easel, this.guest); front.blit(easel.fb, -cam, 0, false, 1, easel.depth);
    easel.shadow(hero.x, G + 1, 10, P2); this.art.paint(easel, this.view(hero)); this.paintParts(easel);
    const flick = Math.sin(t * 11) + Math.sin(t * 17) > .4 ? 3 : 0, dark = this.mood === 'noc' || this.mood === 'soumrak', lights = [{ x: h, y: 196, r: 92 + flick }, ...HALL.lamps.map(([x, y]) => ({ x: x - cam, y: y + 8, r: 108 })), { x: hero.x - cam, y: G - 16, r: 36, plain: true }];
    for (const [x, y] of HALL.lamps) { const X = x - cam, s = Math.round(Math.sin(t * 1.1 + x)); easel.seg(X, 36, X + s, y, C.B1, 3); easel.box(X - 4 + s, y, 9, 2, C.B2, 3); easel.box(X - 3 + s, y + 2, 7, 7, F3, 3); easel.box(X - 1 + s, y + 3, 3, 4, F4, 3); easel.box(X - 4 + s, y + 9, 9, 2, C.B1, 3); }
    if (!dark) lights.push({ x: HALL.window - cam, y: 116, r: 64, plain: true }); easel.light({ from: 'soumrak', mood: 'soumrak', lights, shade: [[0, 0, 481, 26]] });
  }
  paintGuest(easel, u) { easel.shadow(u.x, G + 1, 9, P2); easel.figure(drawGuest(u.id, { ...this.view(u), talking: this.ctx.stage?.speaker === u.id }), u.x, G, u.facing); }
  overlay(ctx) {
    if (this.desk) return this.desk.overlay(ctx);
    if (this.note) { const rows = this.note.text.flatMap(s => balance(s, 330)), a = clamp(this.note.t / .2); rows.forEach((s, i) => { const w = measure(s); drawBrush(ctx, 240 - w / 2 - 14 - i % 2 * 5, 40 + i * 14, w + 44, 17, PAL.ink, { grow: a, seed: i + 2 }); drawText(ctx, s, 240, 45 + i * 14, PAL.text[3], { align: 'center', alpha: a }); }); }
    const s = this.free && !this.said && !this.event && this.spot; if (!s) return; const X = s.at - this.cam, w = measure('E') + 8 + measure(s.text), x = clamp(X - w / 2, 14, 464 - w) | 0, y = s.y - 6 + Math.sin(this.t * 3) | 0;
    drawBrush(ctx, x - 10, y - 4, w + 30, 15, PAL.ink, { seed: 3 }); drawText(ctx, 'E', x, y, PAL.cloth.at(-1)); drawText(ctx, s.text, x + measure('E') + 8, y, PAL.text[3]);
    if (s.more) { const v = measure(s.more), q = clamp(X - v / 2, 14, 462 - v) | 0; drawBrush(ctx, q - 10, y + 11, v + 30, 15, PAL.ink, { seed: 7 }); drawText(ctx, s.more, q, y + 15, PAL.text[2]); }
  }
}
const GUEST = { zenska: ['kosik', 3], kluk: ['nosic', 7], bily: ['kapuce', 2], pevec: ['hul', 5] };
function drawGuest(id, v) { const [kind, seed] = GUEST[id], a = drawWalker({ ...v, kind, seed }); a.buf.outline(C.P1); return a; }
