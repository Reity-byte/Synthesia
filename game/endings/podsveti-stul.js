// Poslední partie s Domem Sedmi u stolu: ovládání, kresba a řeč. Pravidla jsou v partie.js, texty v design/konec-podsveti.json.
import data from '../../design/konec-podsveti.json' with { type: 'json' };
import { CANDLE, LANTERNS, LORDS, SEVENTH, buildSeventh, drawCandle, drawHisCup, drawLantern, drawLord, drawPawn, drawRehor } from '../../art/sedmy-stul.js';
import { drawBrush } from '../../ui/src/brush.js';
import { drawText, measure } from '../../ui/src/font.js';
import { PAL, clamp, ease } from '../../ui/src/palette.js';
import { drawCup, drawDie } from '../work/denart.js';
import { Place } from '../work/place.js';
import { FLY, Match, NEED, SEVEN } from './partie.js';

const { text } = data, PEOPLE = Object.keys(text.lide).filter(id => id !== 'hrdina'), HIS = [300, 192], CUP = [342, 236], SHOW = 2.6;
let room = null;
const dieAt = i => [120 + i * 27, 233 + (i % 2) * 3], mineAt = i => [22 + i * 25, 222 + (i % 2) * 7], hisAt = i => [458 - i * 25, 222 + (i % 2) * 7], midAt = (i, n) => [240 + (i - (n - 1) / 2) * 40, 226];

export class SeventhTable extends Place {
  /** ready = kdo hrdinovi pomůže od začátku, again = už tu seděl, won(jak) a lost() = jak partie dopadla */
  constructor(ctx, { ready = [], again = false, known = {}, random, won, lost }) {
    super(ctx); room ??= buildSeventh(); this.where = 'karty'; this.won = won; this.lost = lost; this.known = known; this.table = { podezreni: 0 }; this.pick = 0; this.calling = false; this.st = 0; this.rects = []; this.face = 0; this.lean = 0; this.hop = 0; this.begun = false; this.places = new Map();
    this.match = new Match({ people: PEOPLE, ready, r: random ?? Math.random, tell: (name, q) => this.#hear(name, q) });
    this.later(.9, () => this.talk(again ? 'konec.podsveti.znovu' : 'konec.podsveti.uvod'));
  }
  get panel() { return true; }
  heads() { return { rehor: [420, 62], hrdina: [240, 250], mysl: [240, 250], ...Object.fromEntries(PEOPLE.map(id => [id, this.#spot(id).map((v, k) => k ? v - 42 : clamp(v, 40, 440))])) }; }
  vars() { return { ...this.ctx.story.vars(), ks_pomoc: this.match.helpers.length > 0 }; }
  talk(start) { this.held.clear(); this.said = null; this.ctx.ui.show('talk', { nodes: data.dialogy, start, vars: this.vars(), at: this.heads() }); }
  line(list) { this.say('rehor', this.one(list), 2.4); }
  go(id) {
    if (id === '@finale_podsveti_zacit') { this.begun = true; return this.#choose(); }
    if (id === '@finale_podsveti_odejit') { this.lost?.(); return this.leave(); }
    if (id?.startsWith('@finale_podsveti_konec_')) { this.over = true; return this.won?.(id.slice(23)); }
    this.leave();
  }
  back() { if (this.calling) { this.calling = false; return true; } this.sound('ui.back'); this.leave(); return true; }
  #choose() { this.st = 0; this.pick = 0; this.calling = false; this.say('rehor', this.match.last ? text.posledni : this.one(text.vyber), 2.4); }
  #hear(name, q) {
    const s = { hod: 'dice.throw', dopad: 'dice.knock', otoceni: 'dice.coin', laskavost: 'hero.hint', naplano: 'ui.deny' }[name]; if (s) this.sound(s); this.st = name === 'konec' || name === 'kolo' ? 0 : this.st;
    if (name === 'otoceni') this.hop = 1; if (name === 'kolo') this.sound('dice.shake');
    if (name === 'saha') this.sound('dice.knock', { gain: .35, pitch: .6 }); if (name === 'ceka') this.line(text.ceka); if (name === 'naplano') this.line(text.naplano);
    if (name === 'laskavost') this.say(q.id, text.lide[q.id].rec, 1.8);
    if (name === 'konec') { const mine = q.who === 'ja'; this.face = mine ? -1 : 1; this.lean = 1; this.calling = false; this.table.podezreni = this.match.score.on >= NEED - 1 || this.match.last ? 1 : 0; if (q.how === 'ruka') { this.sound('combat.parry'); this.say('rehor', text.chyceny, 2.4); } else if (q.how === 'chycen') { this.sound('combat.block'); this.say('rehor', text.chytil, 2.4); } else this.sound('dice.table'); this.later(1.2, () => { this.sound(mine ? 'world.coin.gain' : 'dice.lose'); if (q.how !== 'ruka' && q.how !== 'chycen' && q.kdo !== 'hrdina') this.line(mine ? text.vyhral : text.prohral); }); }
  }
  /** Kdo odkryl kolo a na výsledek se díval dost dlouho, jde dál. */
  #next() { const { match } = this; if (match.state !== 'odkryti' || this.st < 1.3) return; match.next_(); this.face = 0; this.said = null; if (match.state === 'volba') return this.#choose(); this.spend(data.cisla.minut); this.save(); this.talk(match.winner === 'ja' ? 'konec.podsveti.vyhra' : 'konec.podsveti.prohra'); }
  /** Co teď která klávesa dělá: [písmeno, popis, úkon]. Totéž jde naklikat. */
  get moves() {
    const m = this.match; if (!this.begun || !this.free) return [];
    if (m.state === 'volba') return m.last ? [['E', 'hrát o sebe', 'vybrat']] : [['A D', 'vybrat', 'dal'], ['E', 'hrát', 'vybrat']];
    if (m.state === 'odkryti') return this.st > 1.3 ? [['E', 'dál', 'dal_kolo']] : [];
    if (m.state !== 'hra') return []; if (this.calling) return [['A D', 'vybrat', 'dal'], ['E', 'zavolat', 'zavolat'], ['S', 'zpět', 'zpet']];
    return [['A', 'ukaž ruce!', 'ukaz'], ['W', 'překlopit', 'otocit', m.mine.length > 0], ['S', 'laskavost', 'volat', m.helpers.length > 0], ['E', 'hodit', 'hodit', m.sum < SEVEN], ['D', 'stačí', 'stat', m.mine.length > 0]].filter(r => r[3] !== false);
  }
  act(what) {
    const m = this.match, list = this.calling ? m.helpers : m.left;
    switch (what) {
      case 'vybrat': if (this.st > .25) m.start(m.left[this.pick]?.id); return;
      case 'dal': case 'zpatky': if (list.length) { this.pick = (this.pick + (what === 'dal' ? 1 : list.length - 1)) % list.length; this.sound('ui.move'); } return;
      case 'dal_kolo': return this.#next();
      case 'ukaz': m.accuse(); return; case 'otocit': m.turn(); return; case 'hodit': m.throw(); return; case 'stat': m.stand(); return;
      case 'volat': if (m.helpers.length) { this.calling = true; this.pick = 0; this.sound('ui.move'); } else this.sound('ui.deny'); return;
      case 'zavolat': { const p = list[this.pick]; this.calling = false; if (p && !m.help(p.id)) this.sound('ui.deny'); return; }
      case 'zpet': this.calling = false;
    }
  }
  /** Myš jde přes point(), proto se „light“ z klikání tady nebere. */
  press(name, down) {
    if (!down || !this.begun) return; const m = this.match, choosing = m.state === 'volba' || this.calling;
    if (name === 'left') return this.act(choosing ? 'zpatky' : 'ukaz'); if (name === 'right') return this.act(choosing ? 'dal' : m.state === 'hra' ? 'stat' : '');
    if (m.state === 'odkryti') return name === 'interact' || name === 'jump' ? this.#next() : undefined;
    if (name === 'interact') return this.act(this.calling ? 'zavolat' : m.state === 'volba' ? 'vybrat' : 'hodit'); if (m.state !== 'hra') return;
    if (name === 'jump') this.act('otocit'); if (name === 'down') this.act(this.calling ? 'zpet' : 'volat');
  }
  point(x, y, click) {
    if (!this.free || !this.begun) return false; const m = this.match, near = ([a, b], w = 13, h = 40) => Math.abs(x - a) < w && y < b + 5 && y > b - h, button = this.rects.find(q => x > q.x && x < q.x + q.w && y > 250);
    if (button) { if (click) this.act(button.what); return true; }
    if (m.state === 'odkryti') { if (click) this.#next(); return true; }
    if (m.state === 'volba') { const i = m.left.findIndex(p => near(this.#spot(p.id), 21)); if (i < 0) { if (click && m.last) this.act('vybrat'); return m.last; } this.pick = i; if (click) this.act('vybrat'); return true; }
    if (m.state !== 'hra') return false;
    const h = m.helpers.find(p => near(this.#spot(p.id))); if (h) { if (click) { this.calling = false; if (!m.help(h.id)) this.sound('ui.deny'); } return true; }
    if (m.mine.length && near([dieAt(m.mine.length - 1)[0], dieAt(m.mine.length - 1)[1] + 12], 14, 30)) { if (click) m.turn(); return true; }
    if (near([CUP[0] + 8, CUP[1] + 26], 30, 52)) { if (click) m.throw(); return true; }
    if (y < 164 && Math.abs(x - 240) < 70) { if (click) m.accuse(); return true; } return false;
  }
  tick(dt) {
    this.st += dt; const m = this.match; if (this.free && this.begun) { if (!this.calling) m.step(dt); const g = m.state === 'hra' ? m.tellNow : null; if (g && m.t > 2.2) this.known[g] = true; }
    this.hop = Math.max(0, this.hop - dt * 5); this.lean += ((m.state === 'odkryti' ? 1 : m.state === 'hra' ? .4 : 0) - this.lean) * Math.min(1, dt * 3);
    for (const id of [...PEOPLE, 'hrdina']) { const to = this.#spot(id), at = this.places.get(id) ?? [...to], k = Math.min(1, dt * 5); at[0] += (to[0] - at[0]) * k; at[1] += (to[1] - at[1]) * k; this.places.set(id, at); }
  }
  /** Kam figurka patří: k hrdinovi, ke starci, do hry, nebo ještě do řady. */
  #spot(id) {
    const m = this.match, playing = m.kdo === id && (m.state === 'hra' || m.state === 'odkryti' && this.st < 1.2); if (playing) return [240, 202];
    if (id === 'hrdina') return m.last && m.state === 'volba' ? [240, 226] : [240, 330]; const p = m.people.find(q => q.id === id), row = p.drzi ? m.of(p.drzi) : m.left;
    if (p.drzi) return (p.drzi === 'ja' ? mineAt : hisAt)(row.indexOf(p)); return m.state === 'volba' ? midAt(row.indexOf(p), row.length) : [400 + row.indexOf(p) * 14, 196 + (row.indexOf(p) % 2) * 3];
  }

  paint(easel) {
    const { t, st, match: m } = this; easel.cam = 0; easel.drop = 0; easel.rise = 0; easel.ground = 270; easel.fb.d.set(room.d); easel.depth.fill(1); const shown = m.state === 'odkryti' || m.state === 'konec', { look, hand } = m;
    for (const q of LORDS) drawLord(easel, q, { t, lean: this.lean });
    const open = shown && m.result ? ease(clamp((st - .25) / .4)) : m.seen && m.state === 'hra' ? .35 : 0;
    easel.figure(drawRehor({ t, eyes: m.state === 'hra' ? look.to : 'ruce', turn: m.state === 'hra' ? clamp(look.turn / m.temper.otoci) : .6, gesto: m.state === 'hra' ? m.tellNow : null, hand: hand?.kind ?? null, k: hand ? clamp(hand.t / hand.len) : 0, talk: this.said?.who === 'rehor' ? this.said.t < this.said.text.length / 18 : this.ctx.ui.screen === 'talk' && this.ctx.stage?.speaker === 'rehor', mood: this.face }), 240, 176, 1);
    LANTERNS.forEach((l, i) => drawLantern(easel, l, true, t)); drawLantern(easel, SEVENTH, m.winner === 'ja', t, true);
    const fire = drawCandle(easel, CANDLE, m.state === 'hra' ? 1 - clamp(m.wait / m.temper.trpelivost) : 1, t);
    if (m.dice && m.state !== 'volba') { if (open > 0) m.dice.forEach((n, i) => drawDie(easel, HIS[0] - 12 + i * 21 - (m.dice.length - 2) * 8, HIS[1], n)); drawHisCup(easel, HIS[0], HIS[1] + 10, open); }
    for (const id of [...PEOPLE, 'hrdina']) { const [x, y] = this.places.get(id) ?? this.#spot(id); if (y > 300) continue; const list = this.calling ? m.helpers : m.state === 'volba' ? m.left : [], chosen = list[this.pick]?.id === id || id === 'hrdina' && m.last && m.state === 'volba', p = m.people.find(q => q.id === id); drawPawn(easel, id, x, y, { t, lift: chosen ? 5 + Math.sin(t * 5) * 1.5 : 0, active: chosen || Boolean(m.state === 'hra' && m.helpers.includes(p)), spent: Boolean(p?.pouzil && p.drzi === 'ja') || p?.drzi === 'on' }); }
    if (m.mine && m.state !== 'volba') m.mine.forEach((n, i) => { const [x, y] = dieAt(i), last = i === m.mine.length - 1; drawDie(easel, x, y - (last ? Math.sin(this.hop * Math.PI) * 9 : 0), n, last && this.hop ? this.hop : 0); });
    if (m.fly > 0) { const k = 1 - m.fly / FLY, [x, y] = dieAt(m.mine.length); drawDie(easel, CUP[0] + (x - CUP[0]) * ease(k), y - Math.abs(Math.sin(k * Math.PI * 2.5)) * 26 * (1 - k), 1 + Math.floor(t * 17) % 6, (t * 5) % 1); }
    easel.t0 = t; if (m.state === 'hra') drawCup(easel, CUP[0], CUP[1], m.fly > FLY * .5 ? 1 : 0, false);
    const f = Math.sin(t * 9) * 2; easel.light({ from: 'soumrak', mood: 'soumrak', lights: [{ x: CANDLE[0], y: fire, r: 120 + f }, { x: 240, y: 226, r: 150, plain: true }, { x: 240, y: 110, r: 92, plain: true }, { x: HIS[0], y: HIS[1], r: 70, plain: true }, ...LANTERNS.map(([x, y]) => ({ x, y, r: 42 + f })), ...(m.winner === 'ja' ? [{ x: SEVENTH[0], y: SEVENTH[1], r: 130 + f }] : [])] });
  }

  overlay(ctx) {
    const m = this.match, { st } = this; if (!this.begun || this.ctx.ui.screen !== 'hud') return;
    const put = (rows, x, y) => { const w = Math.max(...rows.map(([s]) => measure(s))) + 28; drawBrush(ctx, Math.round(x - w / 2), y - 5, w, rows.length * 12 + 6, PAL.ink, { seed: 5 }); rows.forEach(([s, c], i) => drawText(ctx, s, x, y + i * 12, c, { align: 'center' })); };
    const about = id => { const q = text.lide[id]; return q; };
    if (m.state === 'volba') { const id = m.last ? 'hrdina' : m.left[this.pick]?.id, q = about(id), p = m.people.find(x => x.id === id); put([[q.nazev, PAL.text[3]], [q.dluh, PAL.text[2]], ...(q.umi ? [[p.pouzil ? 'Laskavost už padla.' : `Umí: ${q.umi}.`, PAL.thoughts]] : [])], 240, 138); }
    if (this.calling) { const p = m.helpers[this.pick]; if (p) put([[text.lide[p.id].nazev, PAL.text[3]], [`${text.lide[p.id].umi}.`, PAL.thoughts]], 240, 138); }
    if (m.state === 'hra') {
      const g = m.tellNow, over = m.sum > SEVEN; if (m.mine.length) { drawBrush(ctx, 176, 250 - 42 - 2, over ? 108 : 52, 14, PAL.ink, { seed: 2 }); drawText(ctx, over ? `${m.sum}, moc! Překlop!` : `Máš ${m.sum}`, 186, 209, over ? PAL.lamp.fire[2] : PAL.text[3]); }
      if (!this.calling) { const rows = []; if (g) rows.push([text.posunky[g], PAL.text[2]], ...(this.known[g] ? [[text.vyznam[g], PAL.thoughts]] : [])); if (m.seen) rows.push([`Pod kelímkem ${m.his}.`, PAL.text[3]]); if (rows.length) put(rows, 404, 120); if (m.k < 2) put([[m.watching ? 'Dívá se ti na ruce.' : look2(m), m.watching ? PAL.text[3] : PAL.lamp.fire[2]]], 82, 120); }
    }
    if (m.state === 'odkryti' && st > .55) { const q = m.result, say = q.how === 'odkryto' ? [text.vysledek.odkryto.replace('{mine}', q.mine).replace('{his}', q.his), ...(q.mine === q.his ? [text.vysledek.rovnost] : [])] : [text.vysledek[q.how]]; put([...say.map(s => [s, PAL.text[2]]), [`${text.lide[q.kdo].nazev}: ${q.kdo === 'hrdina' ? q.who === 'ja' ? 'jdeš domů' : 'zůstáváš' : q.who === 'ja' ? 'jde s tebou' : 'zůstává v knize'}`, q.who === 'ja' ? PAL.lamp.fire[2] : PAL.text[3]]], 240, 138); }
  }
  draw(ctx) {
    this.overlay(ctx); const rows = this.moves; this.rects = []; if (rows.length) { let x = 466 - rows.reduce((n, [k, s]) => n + measure(k) + measure(s) + 24, -14); for (const [k, s, what] of rows) { const w = measure(k) + 6 + measure(s); this.rects.push({ x: x - 6, w: w + 14, what }); x += w + 18; } this.hints(ctx, rows, 258, 466); }
    this.speech(ctx);
  }
}
const look2 = m => m.hand ? 'Něco dělá.' : m.look.to === 'ruce' ? 'Otáčí se!' : 'Teď se nedívá.';
