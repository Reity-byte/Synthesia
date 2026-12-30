// Hromkův ponk: tady si hrdina rozvrhne, co ukuje. Žádné okno s políčky, jen deska, uhel a věci položené na ní.
// Co má, leží na desce doopravdy. Co nemá, je zatím jen nakreslené uhlem.
import { AURA } from '../../art/weapons.js';
import { C } from '../../art/palette.js';
import { inForm } from '../../art/look.js';
import { Pix, bayer, rng } from '../../art/pix.js';
import { drawText, measure } from '../../ui/src/font.js';
import { Lettering } from '../../ui/src/lettering.js';
import { PAL } from '../../ui/src/palette.js';
import { VH, VW } from '../easel.js';
import { BW, drawBig, itemPix, materialPix } from './art.js';
import { effectsIn } from './ores.js';
import { MATERIALS, TYPES, addMaterial, countOf, hasSeen, rarityOf, shapeOf, stackOf } from './bag.js';
import { forecast, kindName, missing, nameOf, needs, optionsFor, planFor, planOf, rarityName, statLines, traitOf, traitsFrom } from './plan.js';

const { P1, P2, P3, W1, W2, W3, W4, W5, B1, B2, B3, B4, B5, F3, F4 } = C;
const LEFT = (480 - BW) / 2, TOP = 46, ROW = 187, STEP = 27, KINDS = Object.keys(TYPES);
export const auraColors = item => item?.aura ? [0, 2, 3].map(i => AURA[item.aura][i]) : null;
export const auraPower = rarity => Math.max(0, ['epic', 'legendary', 'mythical', 'godly'].indexOf(rarity.id)) / 3;
export const rarityColor = r => PAL_OF(r.barva);
const PAL_OF = name => ({ B2: PAL.text[2], V5: PAL.stone[7], A2: PAL.water[5], D1: '#cb8c87', F3: PAL.lamp.fire[2], F4: PAL.lamp.fire[3], B5: PAL.text[3] })[name];

let board = null;
/** Deska: prkna, spáry, spálená kola od kelímků, zářezy. */
export function buildBoard() {
  const p = new Pix(VW, VH), r = rng(77); let y = 0, n = 0;
  while (y < VH) { const h = 34 + r() * 12 | 0, tone = n++ % 2; for (let j = 0; j < h; j++) for (let x = 0; x < VW; x++) { const g = Math.sin((y + j) * 1.9 + Math.sin(x * .013 + n * 2) * 4 + Math.sin(x * .045 + n) * .8); p.px(x, y + j, j === 0 ? W1 : j === 1 ? W4 : g > .86 ? W2 : g < -.93 ? tone ? W4 : W3 : W3); }
    for (let k = 0; k < 2; k++) { const kx = 20 + r() * 440, ky = y + 8 + r() * (h - 16); for (let a = 5; a > 0; a--) for (let i = 0; i < 40; i++) p.px(kx + Math.cos(i / 6.4) * a * 1.9, ky + Math.sin(i / 6.4) * a * .8, a % 2 ? W2 : W3); } y += h; }
  for (const [cx, cy, R] of [[52, 216, 19], [447, 70, 14]]) for (let a = 0; a < 200; a++) { const t = a / 200 * 6.283, k = R + r() * 1.6; if (r() > .22) p.px(cx + Math.cos(t) * k, cy + Math.sin(t) * k * .92, W1); }
  for (let i = 0; i < 26; i++) { const x = r() * VW, Y = r() * VH; p.line(x, Y, x + 4 + r() * 12, Y + r() * 5 - 2, i % 3 ? W2 : W4); }
  // co na ponku zůstalo ležet: uhel, kleště, hřebíky
  p.limb(20, 247, 40, 239, 2.4, 2, P1); p.line(21, 245, 39, 237, P3); for (const [x, Y] of [[446, 242], [456, 236], [451, 250]]) { p.line(x, Y, x + 9, Y + 4, B1); p.rect(x - 1, Y - 1, 3, 3, B2); }
  for (const s of [-1, 1]) { p.line(6, 92 + s * 3, 22, 104 + s * 9, P1, 4); p.line(6, 92 + s * 3, 22, 104 + s * 9, B1, 2); } return p;
}
/** Teplé světlo lucerny: od středu ke krajům deska tmavne po odstínech palety. */
const DARKER = { [W5]: W4, [W4]: W3, [W3]: W2, [W2]: W1, [W1]: P2, [B2]: B1, [B1]: P3, [P3]: P2, [P2]: P1, [P1]: P1 };
export function paintBoard(easel, t, cy = 108) {
  board ??= buildBoard(); const { fin } = easel, flick = Math.sin(t * 7) * .012 + Math.sin(t * 11.3) * .01;
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { let c = board.d[y * VW + x]; const q = Math.hypot((x - 240) / 300, (y - cy) / 190) + flick, dark = q * 3.1 - 1.35 + (bayer[(y & 3) * 4 + (x & 3)] / 16 - .5) * .8; for (let k = 1; k <= dark && k < 5; k++) c = DARKER[c] ?? c; fin[y * VW + x] = c; }
}
export const plot = easel => (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < VW && y < VH) easel.fin[y * VW + x] = c; };
/** Kruh uhlem okolo vybrané věci: nedotažený, vedený rukou. */
export function ringAround(put, cx, cy, rx, ry, c, grow = 1, seed = 0) { const n = Math.ceil((rx + ry) * 4); for (let i = 0; i < n * 1.07 * grow; i++) { const a = i / n * 6.283 - 2.2, k = 1 + i / n * .06 + Math.sin(a * 2 + seed) * .025, x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; put(x, y, c); if (i % 9 < 6) put(x, y + 1, c); } }
export function blitTo(put, pix, x, y, shade = null) { for (let j = 0; j < pix.h; j++) for (let i = 0; i < pix.w; i++) { const c = pix.d[j * pix.w + i]; if (!c) continue; if (!shade) put(x + i, y + j, c); else { const rim = !pix.get(i - 1, j) || !pix.get(i + 1, j) || !pix.get(i, j - 1) || !pix.get(i, j + 1); if (rim || shade === 2 && (i + j) % 3 === 0) put(x + i, y + j, P1); } } }
const lines = (text, width) => { const out = ['']; for (const w of text.split(' ')) { const next = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (measure(next) > width && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; };
export { lines };

export class Bench {
  /** place = kovárna: dává běh hry, peníze, zvuk a zavření. onForge(plan) začne kovat. */
  constructor(place, { onForge, onClose, canForge = () => null }) {
    Object.assign(this, { place, onForge, onClose, canForge, t: 0, part: 0, grow: 0, apart: 0, note: null, hover: null, shown: 0 });
    this.plan = planOf(place.run); this.#title();
  }
  get run() { return this.place.run; }
  get parts() { return ['typ', 'tvar', ...Object.keys(TYPES[this.plan.typ].dily)]; }
  get slot() { return this.parts[this.part]; }
  get options() { return this.slot === 'typ' ? KINDS : this.slot === 'tvar' ? Object.keys(TYPES[this.plan.typ].tvary) : this.#known(optionsFor(this.plan.typ, this.slot)); }
  /** Co hrdina ještě neviděl, z toho jsou na ponku jen dvě nejbližší: tušení, ne seznam. */
  #known(list) { let blind = 2; const pick = this.plan.dily[this.slot]; return list.filter(id => !id || id === pick || hasSeen(this.run, id) || blind-- > 0); }
  get choice() { return this.slot === 'typ' ? this.plan.typ : this.slot === 'tvar' ? this.plan.tvar ?? 'zaklad' : this.plan.dily[this.slot]; }
  #title() { const s = nameOf(this.plan); if (s !== this.named) { this.named = s; this.title = Lettering.text(s, 240, 12, 2, 'center'); this.written = 0; } }
  #changed() { this.run.keep.navrh = { typ: this.plan.typ, tvar: this.plan.tvar ?? null, dily: { ...this.plan.dily } }; this.note = null; this.#title(); this.grow = 0; }
  #tell(text) { this.note = { text: inForm(text), t: 0 }; }

  pick(id) {
    if (id === this.choice) return;
    if (this.slot === 'typ') { this.plan = planFor(id, this.plan); this.apart = 0; } else if (this.slot === 'tvar') { this.plan.tvar = id === 'zaklad' ? null : id; this.apart = 0; } else this.plan.dily[this.slot] = id;
    this.place.sound('kov.vyber'); this.#changed();
  }
  move(d) { const n = this.parts.length; this.part = (this.part + d + n) % n; this.grow = 0; this.note = null; this.place.sound('ui.move'); }
  action(name) {
    const list = this.options, i = list.indexOf(this.choice);
    if (name === 'left' || name === 'right') this.pick(list[(i + (name === 'left' ? -1 : 1) + list.length) % list.length]);
    else if (name === 'jump') this.move(-1); else if (name === 'down') this.move(1);
    else if (name === 'guard') this.buy(); else if (name === 'interact') this.forge();
  }
  /** Základní materiál má Hromek na skladě. Koupí jen to, co do návrhu chybí. */
  buy() {
    const id = this.choice, price = MATERIALS[id]?.hromek; if (this.slot === 'typ' || this.slot === 'tvar' || !price) return this.#tell(id ? 'Tohle Hromek neprodává.' : 'Není co kupovat.');
    if (countOf(this.run, id) >= needs(this.plan)[id]) return this.#tell('Toho už máš dost.');
    if (this.run.today.coins < price) { this.place.sound('ui.deny'); return this.#tell('Na to nemáš.'); }
    this.place.pay(-price); addMaterial(this.run, id); this.place.save();
  }
  forge() {
    const lack = missing(this.run, this.plan), why = this.canForge();
    if (lack.length) { this.place.sound('ui.deny'); const m = lack[0], known = hasSeen(this.run, m.id); this.#changed(); return this.#tell(`Návrh si pamatuješ. Chybí ${known ? MATERIALS[m.id].nazev.toLowerCase() : 'něco, co jsi ještě neviděl{|a}'}: ${m.mam} z ${m.treba}.`); }
    if (why) return this.#tell(why);
    this.#changed(); this.onForge(this.plan);
  }
  back() { this.onClose(); }

  // --- myš: ukázat na díl nebo na věc v řadě ---
  #at(x, y) {
    if (Math.abs(y - ROW) < 15) { const n = this.options.length, i = Math.round((x - this.#x(0)) / STEP); if (i >= 0 && i < n) return { option: this.options[i] }; }
    for (const [part, [bx, by, w, h]] of Object.entries(this.boxes ?? {}).reverse()) if (x > LEFT + bx - 4 && x < LEFT + bx + w + 4 && y > TOP + by - 5 && y < TOP + by + h + 5) return { part };
    if (y < 34 && Math.abs(x - 240) < 120) return { part: 'typ' }; return null;
  }
  point(x, y, click) { const at = this.#at(x, y); this.hover = at; if (click && at) if (at.part) { this.part = this.parts.indexOf(at.part); this.grow = 0; } else this.pick(at.option); return Boolean(at); }
  #x(i) { const n = this.options.length; return n * STEP > 440 ? 240 + (i - this.options.indexOf(this.choice)) * STEP : 240 + (i - (n - 1) / 2) * STEP; }

  update(dt) { this.t += dt; this.grow = Math.min(1, this.grow + dt * 5); this.apart += (1 - this.apart) * Math.min(1, dt * 7); this.written = Math.min(1, this.written + dt * 5); if (this.note) this.note.t += dt; }
  has(id) { return countOf(this.run, id) >= (needs(this.plan)[id] ?? 1); }

  paint(easel) {
    paintBoard(easel, this.t); const put = plot(easel);
    this.boxes = drawBig((x, y, c) => put(LEFT + x, TOP + y, c), this.plan, { own: part => this.has(this.plan.dily[part]), apart: this.apart, t: this.t });
    const box = this.boxes[this.slot === 'tvar' ? this.plan.dily.plat ? 'plat' : 'cepel' : this.slot]; if (box) { const [x, y, w, h] = box; ringAround(put, LEFT + x + w / 2, TOP + y + h / 2, w / 2 + 9, h / 2 + 8, B5, this.grow, this.part); }
    this.options.forEach((id, i) => {
      const x = Math.round(this.#x(i)); if (x < 14 || x > 466) return; const on = id === this.choice, y = ROW - (on ? 2 : 0);
      if (this.slot === 'typ') blitTo(put, itemPix({ typ: id, dily: id === this.plan.typ ? this.plan.dily : planFor(id, this.plan).dily }), x - 13, y - 13);
      else if (this.slot === 'tvar') blitTo(put, itemPix({ ...this.plan, tvar: id }), x - 13, y - 13);
      else if (id === null) { for (let k = -5; k <= 5; k++) { put(x + k, y + k, P1); put(x + k, y - k, P1); } }
      else if (!hasSeen(this.run, id)) blitTo(put, materialPix(id), x - 9, y - 9, 2);
      else blitTo(put, materialPix(id), x - 9, y - 9, countOf(this.run, id) ? null : 1);
      if (on) ringAround(put, x, y, 14, 14, B5, this.grow, i);
    });
  }
  draw(ctx) {
    const { plan, slot, run } = this, text = (s, x, y, c, o) => drawText(ctx, s, x, y, c, o);
    this.title.draw(ctx, { write: this.written });
    const [low, high] = forecast(plan), lead = 'Slušná ruka: ', mid = '   Mistrovská ruka: ', a = rarityName(low, plan).toLowerCase(), b = rarityName(high, plan).toLowerCase(), w = measure(lead + a + mid + b); let x = 240 - w / 2;
    for (const [s, c] of [[lead, PAL.text[2]], [a, rarityColor(low)], [mid, PAL.text[2]], [b, rarityColor(high)]]) { text(s, x, 33, c); x += measure(s) + 2; }
    const name = slot === 'typ' ? 'Co to bude' : slot === 'tvar' ? 'Jaký tvar' : TYPES[plan.typ].dily[slot].nazev; text(name, 240, ROW - 27, PAL.hemp[3], { align: 'center' });
    this.options.forEach((id, i) => { if (slot === 'typ' || slot === 'tvar' || !id) return; const X = this.#x(i), n = countOf(run, id); if (n && X > 14 && X < 466) text(String(n), X + 11, ROW + 5, id === this.choice ? PAL.text[3] : PAL.text[2], { align: 'right' }); });
    const id = this.choice, seen = slot === 'typ' || slot === 'tvar' || !id || hasSeen(run, id); let head, body, extra = [], deed = '';
    if (slot === 'typ') { head = TYPES[id].nazev; body = TYPES[id].popis; }
    else if (slot === 'tvar') { const s = shapeOf(plan); head = s.nazev; body = s.popis; extra = statLines(s.staty ?? {}); }
    else if (!id) { head = 'Nic'; body = 'Obejde se to i bez toho.'; }
    else { const m = MATERIALS[id], need = needs(plan)[id], have = countOf(run, id); head = seen ? `${m.nazev}: chce to ${need}, máš ${have}` : `Něco, co jsi ještě neviděl{|a}. Chce to ${need}.`; body = seen ? m.popis : 'Hromek o tom jednou mluvil.'; if (have < need) body += ` Hledej: ${m.kde}.`;
      if (seen) { extra = TYPES[plan.typ].misto === 'zbran' ? statLines(m.staty ?? {}) : []; if (m.znak) extra = [{ text: `${m.znak === 'cursed' ? 'prokletí' : 'požehnání'}: ${traitsFrom(id).map(q => q.nazev).join(', ').replace(/, ([^,]*)$/, ' nebo $1')}`, good: m.znak === 'holy' }]; if (m.efekt) deed = `${m.efekt.nazev}: ${TYPES[plan.typ].misto === 'zbran' ? m.efekt.zbran : m.efekt.zbroj}`; } }
    text(inForm(head), 240, 212, PAL.text[3], { align: 'center' });
    const say = this.note && this.note.t < 4 ? this.note.text : inForm(body); text(say, 240, 225, this.note && this.note.t < 4 ? PAL.hemp[3] : PAL.text[2], { align: 'center' });
    if (deed) text(inForm(deed), 240, 236, PAL.lamp.fire[2], { align: 'center' });
    if (extra.length) text(extra.map(e => e.text).join(', '), 240, deed ? 246 : 238, PAL.stone[7], { align: 'center' });
    const buy = slot !== 'typ' && slot !== 'tvar' && MATERIALS[id]?.hromek && !this.has(id) ? `   F koupit za ${MATERIALS[id].hromek}` : '';
    text(`↑ ↓ díl   ← → z čeho${buy}   E ${missing(run, plan).length ? 'zapamatovat' : 'kovat'}   Esc zpět`, 240, 256, PAL.text[2], { align: 'center' });
  }
}

/** Hotový kus poprvé na světle: otřes, vyskočí jméno a rarita. */
export class Reveal {
  constructor(place, item, done) {
    Object.assign(this, { place, item, done, t: 0, rang: false }); const r = this.rarity = rarityOf(item), trait = traitOf(item);
    this.title = Lettering.text(item.jmeno, 240, 14, 3, 'center'); this.kind = kindName(r, item);
    this.lines = [statLines(item.staty).map(s => s.text).join('   '), ...trait ? [`${trait.nazev}. ${inForm(trait.text)}`] : [], ...effectsIn(item).map(e => `${e.nazev}. ${inForm(e.text)}`)];
  }
  update(dt) { this.t += dt; if (this.t > .55 && !this.rang) { this.rang = true; this.place.sound(`kov.odhaleni.${this.item.znak === 'cursed' ? 'proklete' : this.item.znak === 'holy' ? 'svate' : ['mythical', 'godly'].includes(this.rarity.id) ? 'bozske' : this.rarity.aura || this.rarity.id === 'rare' ? 'vzacne' : 'bezne'}`); } }
  action(name) { if (this.t < 1.2) return; if (name === 'interact' || name === 'light') this.done(true); else if (name === 'down' || name === 'guard') this.done(false); }
  back() { if (this.t > 1.2) this.done(false); }
  point(x, y, click) { return this.t > 1.2; }
  paint(easel) {
    paintBoard(easel, this.t); const put = plot(easel), aura = this.rang ? auraColors(this.item) : null;
    if (this.rang) { const R = (this.t - .55) * 420; if (R < 460) for (let a = 0; a < 500; a++) if ((a * 7) % 5 < 3) put(240 + Math.cos(a) * R, 116 + Math.sin(a) * R * .6, a % 2 ? F4 : F3); }
    drawBig((x, y, c) => put(LEFT + x, TOP + 14 + y, c), this.item, { t: this.t, aura, power: auraPower(this.rarity) });
  }
  draw(ctx) {
    if (!this.rang) return; const t = this.t - .55; this.title.draw(ctx, { write: t / .4 });
    drawText(ctx, this.kind, 240, 44, rarityColor(this.rarity), { align: 'center', k: 2 });
    this.lines.flatMap(l => lines(l, 430)).forEach((l, i, all) => { if (t > .4 + i * .15) drawText(ctx, l, 240, 194 + i * (all.length > 4 ? 11 : 14), i ? PAL.hemp[3] : PAL.text[3], { align: 'center' }); });
    if (this.t > 1.2) drawText(ctx, 'E vzít si   S do batohu', 240, 254, PAL.text[2], { align: 'center' });
  }
}
