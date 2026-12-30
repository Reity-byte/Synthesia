// Lovecká mapa: hráč vybere místo, co z něj chce (surovinu nebo nestvůru), postaví figurky a pošle je. Na nestvůru může jít v čele sám.
// Otevírá se z cechovního domu i z vývěsky na Hradbách. Pravidla drží hunts.js a rules.js.
import { C } from '../../art/palette.js';
import { HeroArt } from '../../art/cast.js';
import { DESK, buildDesk, drawFigurine } from '../../art/guild.js';
import { TOKENS, buildAtlas, drawClaw, drawPawn, drawThread, drawToken, homeSpot, spot } from '../../art/atlas.js';
import { pinPix } from '../../art/rivals.js';
import { inForm } from '../../art/look.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL } from '../../ui/src/palette.js';
import { inflect } from '../work/place.js';
import CIZI from '../../design/cechy.json' with { type: 'json' };
import { clock } from './clock.js';
import { TEXT, describe, gradeOf, isShut, siteOf, sites, stuffAt } from './hunts.js';
import { hoursOf, huntNow, huntsOf, lead, recall, returnOf } from './rules.js';
import { Desk, LAMPS, OBORY, RISK, mood } from './table.js';
import { first, put } from './talk.js';

const D = TEXT.deska, HERO = 74, minutes = (den, m) => den * 1440 + m;
let hide = null;
const land = () => { if (hide) return hide; const all = sites(), order = [...all].sort((a, b) => a.cesta - b.cesta), pos = s => spot(s.map); return hide = buildAtlas(all.map(s => { const near = order.filter(q => q.cesta < s.cesta).sort((a, b) => Math.hypot(a.map[0] - s.map[0], a.map[1] - s.map[1]) - Math.hypot(b.map[0] - s.map[0], b.map[1] - s.map[1]))[0]; return { map: s.map, biome: s.biome, from: near ? pos(near) : homeSpot }; })); };

export class Atlas extends Desk {
  constructor(hall) { super(hall); this.heroArt = new HeroArt(); }
  /** level: 0 vybírá se místo, 1 cíl, 2 lidé. */
  refresh() {
    super.refresh(); this.level ??= 0; this.places = sites(); this.today = huntsOf(this.run); const hot = this.today[0]?.bod; this.site ??= Math.max(0, this.places.findIndex(s => s.id === hot)); this.goals(); if (this.self === undefined) this.self = false;
  }
  goals() { const s = this.places[this.site]; this.jobs = [...this.today.filter(j => j.bod === s.id), ...stuffAt(s).filter(j => !isShut(j, this.run.keep.strazci)).map(j => huntNow(this.run, j.id) ?? { ...j, hotovo: true })].map(job => ({ job, trip: job.hotovo ? {} : null })); this.pick = Math.min(this.pick, Math.max(0, this.jobs.length - 1)); }
  get trips() { return this.g.venku.filter(t => siteOf(t.job.split(':')[1] ?? '')); }
  get canLead() { return this.slot?.job.druh === 'nestvura' && !this.slot.trip; }
  get row() { return [...this.canLead ? ['hrdina'] : [], ...this.folk, ...this.team.length ? ['razitko'] : []]; }
  get at() { return this.onHero ? 'hrdina' : this.who < 0 ? null : this.folk[this.who] ?? 'razitko'; }
  set at(v) { this.onHero = v === 'hrdina'; this.who = v === null || this.onHero ? -1 : v === 'razitko' ? this.sealAt : this.folk.indexOf(v); }
  key(name) {
    if (this.press) return; const d = name === 'left' ? -1 : name === 'right' ? 1 : 0;
    if (d && !this.level) return this.goTo((this.site + d + this.places.length) % this.places.length);
    if (d && this.level === 1) return this.choose((this.pick + d + this.jobs.length) % Math.max(1, this.jobs.length));
    if (d) { const { row } = this; this.at = row[(row.indexOf(this.at) + d + row.length) % row.length]; return this.hall.sound('ui.move'); }
    if (name === 'jump') return this.seal(); if (name !== 'interact') return;
    if (!this.level) { if (!this.slot) return this.hall.sound('ui.deny'); this.level = 1; this.hall.sound('ui.open'); this.hint(); } else if (this.level === 1) this.open(); else if (this.at === 'razitko') this.seal(); else if (this.at === 'hrdina') this.lead(); else this.toggle(this.at);
  }
  clear() { this.team = []; this.self = false; this.at = null; }
  goTo(i) { if (i === this.site) return; this.site = i; this.pick = 0; this.level = 0; this.clear(); this.goals(); this.hall.sound('ui.page'); this.hall.said = null; }
  choose(i) { if (i === this.pick || !this.jobs[i]) return; this.pick = i; this.level = 1; this.clear(); this.hall.sound('ui.move'); this.hint(); }
  hint() {
    const { hall } = this, s = this.slot; hall.said = null; if (!this.level || !s) return; if (s.trip) return hall.say('mysl', D.hotovo, 3); const old = recall(this.run, s.job.id);
    if (old) return super.hint(); if (!this.run.keep.mapa?.seen.includes(s.job.misto)) hall.say('mysl', inForm(D.neznam), 3);
  }
  open() { const { hall } = this; if (!this.slot || this.slot.trip) return hall.sound('ui.deny'); if (!this.folk.length) { hall.sound('ui.deny'); return hall.say('vydra', this.g.lide.length ? hall.quiet : D.nemaji, 3.4); } this.level = 2; this.at = this.folk[0]; hall.sound('ui.open'); }
  toggle(id) { const { job } = this.slot ?? {}; if (!job || this.slot.trip) return this.hall.sound('ui.deny'); if (!this.team.includes(id) && this.team.length >= (this.self ? 3 : job.max)) { this.hall.sound('ui.deny'); return this.hall.say('vydra', D.vejde, 2.6); } this.level = 2; this.onHero = false; super.toggle(id); }
  /** Hrdina postaví na mapu sám sebe. */
  lead() { const { hall } = this; if (!this.canLead) return hall.sound('ui.deny'); if (this.g.lov || this.g.spolu) { hall.sound('ui.deny'); return hall.say('mysl', D.celo_doma, 3); } this.level = 2; this.self = !this.self; this.team = this.team.slice(0, 3); this.at = 'hrdina'; hall.said = null; hall.sound('dice.knock', { pitch: .7 }); if (this.self) hall.say('mysl', inForm(D.celo), 3); }
  back() { if (this.press) return true; if (!this.level) return false; this.level--; this.clear(); this.hall.said = null; this.hall.sound('ui.back'); return true; }
  /** Razítko dopadlo: buď odejdou sami, nebo se sejdou s hrdinou na místě. */
  done() {
    const { hall } = this, { job } = this.slot, q = this.self && lead(this.run, job.id, this.team); if (!this.self) return false;
    if (q) { hall.sent([...this.team]); hall.goal(job); hall.say('mysl', D.celo_ven, 5); } this.after(); return true;
  }
  after() { this.level = 0; this.clear(); this.refresh(); this.hall.save(); }

  // --- kde co leží ---
  gx(i) { const n = this.jobs.length, gap = Math.min(36, 420 / Math.max(1, n)); return Math.round(240 + (i - (n - 1) / 2) * gap); }
  px() { return spot(this.places[this.site].map)[0]; }
  fx(i) { const n = this.folk.length, gap = Math.min(44, 270 / Math.max(1, n - 1)); return Math.round(268 + (i - (n - 1) / 2) * gap); }
  point(x, y, click) {
    if (this.press) return false; const site = this.places.findIndex(s => { const [a, b] = spot(s.map); return Math.abs(a - x) < 17 && Math.abs(b - 2 - y) < 13; }), goal = y > TOKENS - 20 && y < TOKENS + 17 ? this.jobs.findIndex((_, i) => Math.abs(this.gx(i) - x) < 16) : -1;
    const man = y > 184 && y < 252 ? this.folk.findIndex((_, i) => Math.abs(this.fx(i) - x) < 20) : -1, hero = this.canLead && y > 184 && y < 252 && Math.abs(x - HERO) < 18, seal = Math.abs(x - DESK.seal) < 18 && y > 205 && y < 256;
    if (click) { if (site >= 0) this.goTo(site); else if (goal >= 0) { this.level = Math.max(1, this.level); this.choose(goal); } else if (hero) this.lead(); else if (man >= 0) this.toggle(this.folk[man]); else if (seal) this.seal(); } return site >= 0 || goal >= 0 || man >= 0 || hero || seal;
  }

  paint(easel) {
    wood ??= buildDesk(); easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.depth.fill(1); wood.blit(easel.fb, 0, 0, false, 1, easel.depth); land().blit(easel.fb, 0, 0, false, 1, easel.depth); const { t } = this.hall, here = this.places[this.site], now = minutes(this.run.today.day, this.run.today.minutes);
    drawThread(easel, spot(here.map), t); for (const id of new Set(this.today.map(j => j.bod))) drawClaw(easel, spot(this.places.find(s => s.id === id).map), t);
    for (const q of this.trips) { const a = minutes(q.den, q.minuty ?? 480), b = minutes(q.navrat.den, q.navrat.minuty); drawPawn(easel, spot(siteOf(q.job.split(':')[1]).map), Math.max(.06, Math.min(.94, (now - a) / Math.max(1, b - a)))); }
    this.jobs.forEach(({ job, trip }, i) => drawToken(easel, this.gx(i), TOKENS, { material: job.surovina, picture: job.obraz, on: i === this.pick && this.level > 0, plain: Boolean(trip), pin: job.zabrano ? pinPix(job.zabrano) : null }));
    if (this.canLead) {
      const v = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, anim: 'idle', stride: 0, t, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 }; if (!this.heroArt.pose) this.heroArt.tick(v, {});
      if (this.onHero) for (let k = -15; k < 16; k++) if ((k + 15) % 7 < 5) easel.put(HERO + k, DESK.figures + 10, C.B5, 3); drawFigurine(easel, HERO, DESK.figures, this.heroArt.draw(v), { plain: !this.self, lift: this.self ? 12 : 0, on: this.self });
    }
    this.paintFolk(easel); const f = Math.sin(t * 7) * 2 + Math.sin(t * 13); easel.light({ from: mood, mood, lights: [{ x: this.beam, y: 60, r: 104 + f }, { x: 240, y: 70, r: 210, plain: true }, ...LAMPS], shade: [] });
  }
  overlay(ctx) {
    const here = this.places[this.site], s = this.slot, mid = (text, y, c) => drawText(ctx, text, 240, y, c, { align: 'center' }), [x, y] = spot(here.map), w = measure(here.jmeno), nx = Math.max(24, Math.min(452 - w, x - w / 2)) | 0, ny = y + 12 > 104 ? y - 30 : y + 12;
    drawBrush(ctx, nx - 12, ny - 4, w + 36, 16, PAL.ink, { seed: this.site + 2 }); drawText(ctx, here.jmeno, nx, ny, PAL.text[3]);
    this.jobs.forEach(({ job, trip }, i) => { const g = gradeOf(job.narok); if (!trip) drawText(ctx, g, this.gx(i) + 9, TOKENS + 4 - (i === this.pick && this.level ? 4 : 0), 'SA'.includes(g) ? PAL.lamp.fire[2] : PAL.text[3], { align: 'center' }); });
    if (!s) return mid(D.prazdno, 158, PAL.text[2]); const { job } = s, going = this.trips.find(q => q.job === job.id), floor = here.mista.length > 1 && here.mista.find(p => p.id === job.misto)?.patro;
    const late = this.team.length && returnOf(this.run, this.members, job).den > this.run.today.day, hours = this.team.length ? hoursOf(this.members, job) : job.hodin;
    mid([describe(job), ...floor && job.radek !== 'patro' ? [put(D.patro, { n: floor })] : [], put(D.trida, { t: gradeOf(job.narok) }), RISK[job.nebezpeci], ...job.plat ? [inflect(job.plat)] : [], ...this.self ? [] : [late ? OBORY.rano : `${hours} ${hours === 1 ? 'hodina' : hours < 5 ? 'hodiny' : 'hodin'}`]].join(' · '), 158, PAL.hemp[3]);
    if (this.hall.said?.who !== 'mysl') mid(going ? put(D.venku, { kdo: going.lide.map(first).join(', '), kdy: going.navrat.den > this.run.today.day ? OBORY.rano : OBORY.venku.replace('{cas}', clock(going.navrat.minuty)) }) : s.trip ? D.hotovo : job.zabrano ? put(D.zabrano, { kdo: CIZI.cechy[job.zabrano].jmeno }) : job.pomoc ? put(D.pomoc, { kdo: CIZI.cechy[job.pomoc].jmeno }) : inForm(job.text), 171, PAL.text[3]);
    if (this.onHero) { const text = inForm(D.celo), q = measure(text); drawBrush(ctx, HERO - 14, 253, q + 40, 15, PAL.ink, { seed: 5 }); drawText(ctx, text, HERO, 257, PAL.text[3]); } else this.overlayFolk(ctx);
  }
}
let wood = null;
