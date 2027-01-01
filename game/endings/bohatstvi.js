// Bohatství: radní dluží hrdinovi, město uvěří, že mu došly peníze, a burza se začne trhat. Finále je skákání po lanech v síni burzy:
// podniky buď udržet ve vzduchu do zvonu, nebo je stáhnout na zem. Pravidla: krach.js, texty a čísla: design/konec-bohatstvi.json.
import data from '../../design/konec-bohatstvi.json' with { type: 'json' };
import { crowdWave } from '../../art/scenes/crowd.js';
import { drawDebts, drawNotes, drawRadni } from '../../art/radni.js';
import { inForm } from '../../art/look.js';
import { factsOf } from '../aims.js';
import { nickname } from '../growth.js';
import { Exchange, FIRMS } from '../trades/shares.js';
import { inflect } from '../work/place.js';
import { finish } from './finish.js';
import { HALL, resetHall } from './krach-show.js';
import { Crash, trayOf } from './krach.js';
import { advance, doneCount, isDone, isOpen, stateOf } from './rules.js';

const { text, cisla } = data, HER = data.finale.x, EVENING = 1080, SIDES = ['podnik', 'zavazi'];
const S = { fight: false, was: null, slam: 0, shout: 0, bound: new WeakSet() };
const pick = (w, list) => list[Math.floor(w.random() * list.length)], fill = (w, s) => inForm(s, w.run.keep.look?.form).replace('{prezdivka}', nickname(w.run));
const shares = run => { const x = new Exchange(run); return FIRMS.reduce((n, id) => n + (x.held(id) > 0 ? x.worth(id) : 0), 0); };
const facts = w => ({ b_podily: shares(w.run), b_grose: w.run.today.coins });
/** Kolik úpisů má hrdina v ruce: jeden za radního, jeden navíc za půjčku. */
export const notesOf = run => doneCount(run) + (stateOf(run).pujceno ? 1 : 0);
/** Kdo začne dlužit až po otevření finále, počítá se taky. */
const count = w => { if (isOpen(w.run)) while (advance(w.run, { ...factsOf(w.run, w.story.vars()), ...facts(w) })); };
const shock = (run, sila) => { const x = new Exchange(run); for (const id of FIRMS) x.shock(id, sila); };
const shout = (w, who, line, s = 2, force = false) => { if (!force && (S.shout > 0 || w.story.barkState)) return; S.shout = 3; w.story.barkState = null; w.say(who, fill(w, line), s); };
const mood = (w, m) => { if (HALL.crowd === m) return; HALL.crowd = m; w.story.hooks.crowd(m); };

/** Na čem hrdina stojí: { i, side }, nebo null. */
function footing(p) {
  if (!p.onGround) return null;
  for (const r of HALL.crash.ropes) for (const side of SIDES) { const [a, b, y] = trayOf(r, side); if (p.x + p.w / 2 > a && p.x - p.w / 2 < b && Math.abs(p.y - y) < 2.5) return { i: r.i, side }; }
  return null;
}
/** Plošiny jádra jedou s lany a hrdina s nimi. */
function carry(w, on) {
  const p = w.game.player;
  for (const r of HALL.crash.ropes) for (const side of SIDES) { const l = w.game.level.ledges.find(q => q.id === `${side}-${r.i}`), y = trayOf(r, side)[2]; if (!l) continue; if (on && on.i === r.i && on.side === side) { if (y > 999) { p.onGround = false; p.vy = 0; } else { p.py += y - p.y; p.y = y; } } l.y = y; }
}
function begin(w, jak) {
  const { story, game } = w; story.free(); count(w); HALL.crash = new Crash(jak, notesOf(w.run), w.day * 31 + (stateOf(w.run).pokusu ?? 0) * 7 + 5); S.fight = true; S.was = null; S.slam = 0; S.shout = 0;
  HALL.crowd = ''; mood(w, 'napeti'); w.sound('world.gate.shut'); w.sound('crowd.ooh'); story.music.level?.(4); carry(w, null); shout(w, 'vazka', text.start[jak], 2.6, true); game.save();
}
const dust = (x, y, n) => { for (let i = 0; i < n && HALL.dust.length < 140; i++) HALL.dust.push({ x: x + (Math.random() - .5) * 30, y, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2.2, life: 16 + Math.random() * 22, c: i % 4 }); };
function happened(w, e) {
  const { game } = w, r = HALL.crash.ropes[e.i], hold = HALL.crash.jak === 'drzet';
  switch (e.co) {
    case 'vlna': w.sound('crowd.stomp'); crowdWave(HALL.waves, 480, HALL.t, 1); return shout(w, 'vazka', (hold ? text.vlny : text.vlny_srazit)[e.wave], 2.6, true);
    case 'panika': w.sound('amb.rope', r.x); return shout(w, 'dav', pick(w, text.panika), 1.9);
    case 'opora': w.sound('world.coin.spend', r.x); return shout(w, 'dav', pick(w, text.opora), 1.9);
    case 'klid': w.sound('world.chime', r.x); return;
    case 'upis': w.sound('ui.page'); w.sound('bell.cracked', r.x); game.camera.shake(.35); for (let i = 0; i < 16; i++) HALL.ash.push({ x: r.x - 15 + (Math.random() - .5) * 20, y: 182, vx: (Math.random() - .5) * .8, vy: -.4 - Math.random(), life: 50 + Math.random() * 40 }); return shout(w, 'vazka', pick(w, text.upis), 2, true);
    case 'pramen': w.sound('amb.rope', r.x); w.sound('combat.fence', r.x); game.camera.shake(.3); return shout(w, 'vazka', text.pramen, 1.8);
    case 'krach': w.sound('bell.fall', r.x); game.camera.shake(.8); dust(r.x - 15, 222, 34); crowdWave(HALL.waves, r.x + 240, HALL.t, 1); return shout(w, 'dav', pick(w, text.krach), 1.9, true);
    case 'dopad': w.sound('combat.dummy', e.x); return dust(e.x, 223, 8);
    case 'zasah': { const p = game.player; if (p.invulnT > 0 || p.dead) return; p.setState('hurt', .42); p.vx = (p.x < e.x ? -1 : 1) * 120; p.vy = -110; p.onGround = false; p.dropT = .2; p.flash = 1; w.sound('hero.hurt'); return game.camera.shake(.3); }
    case 'konec': return ended(w, e.result);
  }
}
function ended(w, result) {
  const { story, game } = w, { jak } = HALL.crash, s = stateOf(w.run), won = result === 'vyhra'; S.fight = false; game.player.focus = null;
  w.sound('bell.morning'); mood(w, won ? 'jasot' : 'nuda'); crowdWave(HALL.waves, 480, HALL.t, 1); if (jak === 'drzet' === won) shout(w, 'vazka', text.zvon, 2.2, true);
  if (won && jak === 'srazit') HALL.crash.ropes.filter(r => !r.broken).forEach((r, k) => story.later(.5 + k * .5, () => { if (w.id !== 'sin') return; r.broken = true; carry(w, footing(game.player)); happened(w, { co: 'krach', i: r.i }); }));      // co zbylo, spadne samo
  if (won) return story.later(2.8, () => { if (w.id === 'sin') w.talk(jak === 'drzet' ? 'konec.bohatstvi.udrzel' : 'konec.bohatstvi.spadlo'); });
  s.pokusu = (s.pokusu ?? 0) + 1; s.rec = `konec.bohatstvi.ko_${jak}`; game.save(); story.later(2.4, () => { if (w.id === 'sin') w.go('vahy', HER - 60); });
}
const DEED = {
  veritel: run => { stateOf(run).splatka = Math.max(1, HALL.crash?.upisy ?? 1) * cisla.splatka; },
  odpusteno() {}, krach: run => { run.today.coins += cisla.vytezek; }, gros() {},
};

export const bohatstvi = {
  id: 'bohatstvi', wish: 'gros', data, facts, S,
  enter(w) {
    S.fight = false; const s = stateOf(w.run);
    if (!S.bound.has(w.game)) { S.bound.add(w.game); w.game.bus.on('slam', () => { S.slam = .2; }); }
    if (w.id === 'sin') {
      resetHall(); if (!isOpen(w.run)) return w.go('vahy', HER - 60); carry(w, null); w.story.hooks.crowd('napeti'); w.add({ id: 'vazka', kind: 'vazka', x: 30, facing: 1 }); w.add({ id: 'prevazilova', kind: 'prevazilova', x: 446, facing: -1 });
      return w.story.later(1.1, () => { if (w.id === 'sin' && !S.fight) w.talk('konec.bohatstvi.pred'); });
    }
    if (w.id !== 'vahy') return; count(w);
    if (doneCount(w.run) >= cisla.od || isOpen(w.run) || isDone(w.run)) { w.add({ id: 'prevazilova', kind: 'prevazilova', x: HER, facing: -1, text: text.radni }); w.mark({ id: 'prevazilova', place: 'vahy', x: HER, label: data.jmena.prevazilova, icon: 'otaznik', known: false }); }
    if (s.rec) { const id = s.rec; delete s.rec; w.story.later(.9, () => { if (w.id === 'vahy') w.talk(id); }); }
  },
  leave() { S.fight = false; HALL.crowd = 'klid'; },
  update(w, dt) {
    S.shout -= dt; S.slam -= dt; const { player: p } = w.game;
    if (w.id === 'vahy') { const her = w.prop('prevazilova'); if (her) her.facing = Math.sign(p.x - her.px) || her.facing; else if (doneCount(w.run) >= cisla.od && Math.abs(p.x - HER) > 300) this.enter(w); return; }
    if (w.id !== 'sin' || !S.fight) return; w.story.waking.reset(); const { crash } = HALL, on = footing(p);      // dary počkají, až krach skončí
    if (on && (!S.was || S.was.i !== on.i || S.was.side !== on.side)) { crash.kick(on, S.slam > 0); w.sound('amb.scale', p.x); } S.was = on;
    crash.step(dt, on, p); carry(w, on); for (const e of crash.events.splice(0)) happened(w, e);
  },
  tick(w) {
    S.w = w;
    HALL.t += 1 / 60; if (w.id !== 'sin') return;
    for (const list of [HALL.dust, HALL.ash]) for (let i = list.length; i--;) { const q = list[i]; q.x += q.vx; q.y += q.vy; if (list === HALL.dust) q.vy += .08; if (--q.life < 0) list.splice(i, 1); }
  },
  use(w, prop) { if (prop.id === 'prevazilova') w.talk(this.talkOf(w, 'prevazilova')); },
  talkOf: (w, id) => id === 'prevazilova' && w.id === 'vahy' ? isDone(w.run) ? 'konec.bohatstvi.po' : 'konec.bohatstvi.radni' : undefined,
  vars: w => ({ boh_zna: Boolean(w.memo.zna), boh_pujceno: Boolean(stateOf(w.run).pujceno), boh_pokus: (stateOf(w.run).pokusu ?? 0) > 0 }),
  go(w, id) {
    const s = stateOf(w.run), { story, run } = w, what = id.slice('@finale_bohatstvi_'.length); if (w.prop('prevazilova') && w.id === 'vahy') w.memo.zna = true;
    switch (what) {
      case 'volno': story.free(); break;
      case 'pujcit': if (s.pujceno || run.today.coins < cisla.pujcka) { story.free(); break; } s.pujceno = true; run.today.coins -= cisla.pujcka; w.sound('world.coin.spend'); w.game.save(); w.talk('konec.bohatstvi.pujceno'); break;
      case 'vejit': if (!isOpen(run)) { story.free(); break; } run.today.minutes = Math.max(run.today.minutes, EVENING); w.go('sin', 240); break;
      case 'ven': w.go('vahy', HER - 60); break;
      case 'drzet': case 'srazit': if (w.id !== 'sin' || S.fight || HALL.crash.result) { story.free(); break; } begin(w, what); break;
      case 'veritel': case 'odpusteno': case 'krach': case 'gros':
        if (w.id !== 'sin' || HALL.crash.result !== 'vyhra' || (HALL.crash.jak === 'drzet') !== (what === 'veritel' || what === 'odpusteno')) { story.free(); break; }
        story.free(); story.hold(); DEED[what](run); shock(run, cisla.otres[what]); w.sound(what === 'veritel' || what === 'odpusteno' ? 'ui.seal' : 'world.coin.gain'); story.later(.9, () => finish(w, what, () => w.go('vahy', HER - 60))); break;
      default: return false;
    }
    return true;
  },
  rano(run, story) { const s = stateOf(run); if (s.jak !== 'veritel') return; run.today.coins += s.splatka; story.later(3, () => story.bark('hrdina', text.splatka.replace('{n}', inflect(s.splatka)), 2.8)); },
  figure(easel, v) { if (v.kind !== 'prevazilova' && !(v.kind === 'vazka' && v.prop?.system === 'konec')) return false; drawRadni(easel, v, S.w?.story.hooks.stage?.()?.speaker === v.kind, S.w?.game.player.x ?? v.x); return true; },
  paint(easel, w, layer) { if (w.id === 'vahy' && layer === 'back' && w.visible(714, 60)) { const s = stateOf(w.run); drawDebts((x, y, c) => easel.put(easel.wx(x), y, c, 3), isDone(w.run) ? s.jak === 'veritel' ? Math.max(1, s.splatka / cisla.splatka) : 0 : notesOf(w.run), HALL.t, s.jak); } },
  overlay(w, ctx) { if (w.id === 'sin' && S.fight) drawNotes(ctx, HALL.crash, HALL.t); },
};
