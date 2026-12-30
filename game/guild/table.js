// Stůl se zakázkami: papíry, co na nich leží, a vyřezané figurky lidí. Kdo má jít, toho hrdina postaví k papíru a přitiskne razítko.
import data from '../../design/cech.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { MemberArt } from '../../art/guildfolk.js';
import { DESK, buildDesk, drawFigurine, drawJob, drawSeal } from '../../art/guild.js';
import { wrap } from '../../ui/src/dialogue.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL } from '../../ui/src/palette.js';
import { clock } from './clock.js';
import { inflect } from '../work/place.js';
import { JOBS, deadly, estimate, excuse, guildOf, hoursOf, member, recall, returnOf, send, skill, tableOf } from './rules.js';
import { isHunt } from './hunts.js';
import { first, suited } from './talk.js';

export const mood = 'odpoledne', LAMPS = [{ x: 130, y: 214, r: 150, plain: true }, { x: 350, y: 214, r: 150, plain: true }];
export const OBORY = data.deska, RISK = data.deska.nebezpeci;
const D = data.deska, H = data.hlasky, FIG = [96, 402];
let wood = null;

export class Desk {
  constructor(hall) { this.hall = hall; this.pick = 0; this.who = -1; this.team = []; this.lift = {}; this.press = 0; this.beam = 240; this.arts = {}; this.refresh(); this.hint(); }
  get run() { return this.hall.run; }
  get g() { return guildOf(this.run); }
  refresh() {
    const { g } = this, day = this.run.today.day;
    this.jobs = [...tableOf(this.run).map(job => ({ job })), ...g.venku.filter(trip => !isHunt(trip.job)).map(trip => ({ job: { ...JOBS[trip.job], plat: trip.plat }, trip }))].slice(0, 5);
    this.folk = g.lide.filter(m => !g.venku.some(v => v.lide.includes(m.id))).map(m => m.id); this.pick = Math.min(this.pick, Math.max(0, this.jobs.length - 1)); this.team = this.team.filter(id => this.folk.includes(id)); this.day = day;
  }
  get slot() { return this.jobs[this.pick] ?? null; }
  get members() { return this.team.map(id => member(this.g, id)); }
  /** who: -1 = vybírá se papír, 0… = figurka, poslední = razítko. */
  get sealAt() { return this.folk.length; }
  key(name) {
    if (this.press) return; const d = name === 'left' ? -1 : name === 'right' ? 1 : 0;
    if (d && this.who < 0) return this.choose((this.pick + d + this.jobs.length) % Math.max(1, this.jobs.length));
    if (d) { const n = this.folk.length + (this.team.length ? 1 : 0); this.who = (this.who + d + n) % n; this.hall.sound('ui.move'); return; }
    if (name === 'interact') { if (this.who < 0) this.open(); else if (this.who >= this.sealAt) this.seal(); else this.toggle(this.folk[this.who]); }
    if (name === 'jump') this.seal();
  }
  choose(i) { if (i === this.pick || !this.jobs[i]) return; this.pick = i; this.team = []; this.who = -1; this.hall.sound('ui.page'); this.hint(); }
  /** Co o papíru řekne Vydra nebo hrdinova paměť. */
  hint() {
    const s = this.slot, { hall } = this; hall.said = null; if (!s) return hall.say('vydra', D.prazdny, 4); if (s.trip) return;
    const old = recall(this.run, s.job.id); if (old) hall.say('mysl', D[old.dobre ? 'pamet_dobre' : 'pamet_zle'].replace('{kdo}', old.lide.map(first).join(', ')), 6);
  }
  open() { if (!this.slot || this.slot.trip) return this.hall.sound('ui.deny'); if (!this.folk.length) { this.hall.sound('ui.deny'); return this.hall.say('vydra', this.g.lide.length ? H.vsichni_venku : D.nikdo, 3.4); } this.who = 0; this.hall.sound('ui.open'); }
  toggle(id) {
    const { hall } = this, s = this.slot; if (!s || s.trip) return hall.sound('ui.deny'); const at = this.team.indexOf(id); this.who = this.folk.indexOf(id);
    if (at >= 0) this.team.splice(at, 1); else {
      const why = excuse(this.run, id, s.job); if (why) { hall.sound('ui.deny'); return hall.say(id, suited(H.nejde[why] ?? H.nejde.venku, id), 2.6); }
      if (this.team.length >= (s.job.max ?? 3)) return hall.sound('ui.deny'); this.team.push(id);
    }
    hall.sound('dice.knock', { pitch: at >= 0 ? .8 : 1.1 }); hall.said = null;
    if (this.team.length) { const { members } = this; hall.say('vydra', deadly(members, s.job) ? `${estimate(members, s.job)} ${data.hrob}` : estimate(members, s.job), 9); }
  }
  seal() { if (!this.team.length || this.press || this.slot?.trip) return this.hall.sound('ui.deny'); this.press = .001; }
  back() { if (this.press) return true; if (this.who >= 0) { this.who = -1; this.team = []; this.hall.said = null; this.hall.sound('ui.back'); return true; } return false; }
  update(dt) {
    const to = this.jobs.length ? this.px(this.pick) : 240; this.beam += (to - this.beam) * Math.min(1, dt * 10);
    for (const id of this.folk) { const goal = this.team.includes(id) ? 16 : 0; this.lift[id] = (this.lift[id] ?? 0) + (goal - (this.lift[id] ?? 0)) * Math.min(1, dt * 14); }
    if (!this.press) return; const was = this.press; this.press += dt * 3.2;
    if (was < 1 && this.press >= 1 && this.done?.()) this.hall.sound('ui.seal'); else if (was < 1 && this.press >= 1) { const trip = send(this.run, this.slot.job.id, this.team); this.hall.sound('ui.seal'); if (trip) { const out = [...this.team]; this.hall.sent(out); this.hall.say(out[0], this.hall.one(H.poslani), 2.4); } this.team = []; this.who = -1; this.refresh(); this.hall.save(); this.after ? this.after() : this.pick = Math.max(0, this.jobs.findIndex(j => !j.trip)); }
    if (this.press > 1.8) this.press = 0;
  }
  // --- kde co leží ---
  px(i) { const n = this.jobs.length, gap = Math.min(112, 452 / Math.max(1, n)); return Math.round(240 + (i - (n - 1) / 2) * gap); }
  fx(i) { const n = this.folk.length, gap = Math.min(44, (FIG[1] - FIG[0]) / Math.max(1, n - 1)); return Math.round(248 + (i - (n - 1) / 2) * gap); }
  point(x, y, click) {
    if (this.press) return false;
    const job = this.jobs.findIndex((_, i) => Math.abs(this.px(i) - x) < 44 && y > 14 && y < 112), man = y > 176 && y < 252 ? this.folk.findIndex((_, i) => Math.abs(this.fx(i) - x) < 20) : -1, seal = Math.abs(x - DESK.seal) < 18 && y > 205 && y < 256;
    if (click) { if (job >= 0) this.choose(job); else if (man >= 0) this.toggle(this.folk[man]); else if (seal) this.seal(); } return job >= 0 || man >= 0 || seal;
  }

  paint(easel) {
    wood ??= buildDesk(); easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.depth.fill(1); wood.blit(easel.fb, 0, 0, false, 1, easel.depth); const { t } = this.hall, s = this.slot;
    this.jobs.forEach(({ job, trip }, i) => {
      const x = this.px(i), y = DESK.papers - (i === this.pick ? 6 : 0); drawJob(easel, x, y, { icon: job.obraz, seed: job.id.length * 3 + job.narok * 10 | 0, grim: Boolean(job.spina), out: Boolean(trip) });
      if (i === this.pick) for (let k = -36; k < 37; k++) if ((k + 40) % 9 < 6) easel.put(x + k, y + 97 + Math.round(Math.sin(k * .2)), C.B4, 3);
    });
    this.paintFolk(easel); const f = Math.sin(t * 7) * 2 + Math.sin(t * 13); easel.light({ from: mood, mood, lights: [{ x: this.beam, y: 66, r: 92 + f }, ...LAMPS], shade: [] });
  }
  /** Figurky lidí a razítko, stejné u papírů i u lovecké mapy. */
  paintFolk(easel) {
    const { t } = this.hall, s = this.slot;
    this.folk.forEach((id, i) => {
      const art = this.arts[id] ??= new MemberArt(id), v = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, anim: 'idle', stride: 0, t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; if (!art.pose) art.tick(v, {});
      const on = this.team.includes(id), x = this.fx(i), y = DESK.figures; if (i === this.who) for (let k = -15; k < 16; k++) if ((k + 15) % 7 < 5) easel.put(x + k, y + 10, C.B5, 3);
      drawFigurine(easel, x, y, art.draw(v), { plain: Boolean(excuse(this.run, id, s?.trip ? null : s?.job)), notches: s ? Math.floor(skill(member(this.g, id), s.job.obor)) : 0, lift: Math.round(this.lift[id] ?? 0), on });
    });
    const k = this.press ? Math.sin(Math.min(1, this.press) * Math.PI / 2) : 0; drawSeal(easel, DESK.seal, DESK.figures - 4, k, this.team.length > 0); if (this.who >= this.sealAt) for (let q = -14; q < 15; q++) if ((q + 14) % 7 < 5) easel.put(DESK.seal + q, DESK.figures + 5, C.B5, 3);
  }
  overlay(ctx) {
    const s = this.slot, mid = (text, y, c, shade) => drawText(ctx, text, 240, y, c, { align: 'center', ...(shade === undefined ? {} : { shade }) });
    this.jobs.forEach(({ job, trip }, i) => {
      const x = this.px(i), y = DESK.papers - (i === this.pick ? 6 : 0), ink = trip ? PAL.text[3] : PAL.ink, lines = wrap(job.nazev, 74); lines.forEach((l, k) => drawText(ctx, l, x + 1, y + 38 + k * 11, ink, { align: 'center', shade: null }));
      if (!trip) return drawText(ctx, inflect(job.plat), x + 1, y + 70, PAL.lamp.fire[0], { align: 'center', shade: null });
      drawText(ctx, trip.lide.map(first).join(', ').length > 16 ? `${trip.lide.length} lidi` : trip.lide.map(first).join(', '), x + 1, y + 62, ink, { align: 'center', shade: null }); drawText(ctx, trip.navrat.den > this.run.today.day ? D.rano : D.venku.replace('{cas}', clock(trip.navrat.minuty)), x + 1, y + 74, ink, { align: 'center', shade: null });
    });
    if (s && !s.trip) {
      const { job } = s, hours = this.team.length ? hoursOf(this.members, job) : job.hodin, late = this.team.length && returnOf(this.run, this.members, job).den > this.run.today.day;
      mid([data.obory[job.obor], D.nebezpeci[job.nebezpeci], ...job.spina ? [D.spina] : [], late ? D.rano : `${hours} ${hours === 1 ? 'hodina' : hours < 5 ? 'hodiny' : 'hodin'}`].join(' · '), 131, PAL.hemp[3]); wrap(job.text, 400).forEach((l, i) => mid(l, 144 + i * 12, PAL.text[3]));
    }
    this.overlayFolk(ctx);
  }
  overlayFolk(ctx) {
    const id = this.folk[this.who]; let text = null;
    if (this.who >= 0 && this.who >= this.sealAt) text = D.razitko; else if (id) { const m = member(this.g, id); text = `${first(id)}: ${Object.entries(data.obory).map(([k, n]) => `${n} ${Math.floor(skill(m, k))}`).join(', ')}`; }
    if (text) { const w = measure(text); drawBrush(ctx, 248 - w / 2 - 14, 253, w + 40, 15, PAL.ink, { seed: 5 }); drawText(ctx, text, 248, 257, PAL.text[3], { align: 'center' }); }
  }
}
