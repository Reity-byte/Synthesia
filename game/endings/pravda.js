// Pravda: hrdina složí střep zvonu a jedno ráno nezazvoní. Nahoře ve věži stojí jeho vlastní zapomenutá půlka, která čtyřicet let zvoní a ví, čí dny to stojí.
// Texty, kroky a konce: design/konec-pravda.json. Soupeř: core/data/finales.js, art/kdozvoni.js. Zvon: pravda-bell.js. Věž: art/scenes/rano.js, game/scenes/finales.js.
import data from '../../design/konec-pravda.json' with { type: 'json' };
import { paintFoe } from '../../art/cast.js';
import { ringer } from '../../art/kdozvoni.js';
import { inForm } from '../../art/look.js';
import { TOLL } from '../../art/scenes/city/zvonice.js';
import { drawCord } from '../../art/scenes/rano.js';
import { dress } from '../arena/rules.js';
import { finish } from './finish.js';
import { GreatBell } from './pravda-bell.js';
import { HANG, SHOW, resetShow } from './pravda-show.js';
import { isDone, isOpen, stateOf } from './rules.js';

const { text } = data, CORD = data.finale.x, RING = [240, 720], FOE = 590, WHO = 'kdozvoni';
const S = { fight: false, hush: 0, bell: null, held: false, bound: new WeakSet() };
const fill = (run, s) => inForm(s, run.keep.look?.form), pick = (w, list) => list[Math.floor(w.random() * list.length)];
const him = w => w.game.enemies.find(e => e.kind === WHO);
function shout(w, line, s = 2, force = false) { if (!force && (S.hush > 0 || w.story.barkState)) return; S.hush = 4; w.story.barkState = null; w.say(WHO, fill(w.run, line), s); }

function bind(w) {
  const { game } = w; if (S.bound.has(game)) return; S.bound.add(game);
  const here = fn => e => { if (S.fight && w.id === 'rano') fn(e); };
  game.bus.on('swing', here(e => {
    if (e.move !== 'zvonit') return; const q = him(w); if (S.bell?.swing(Math.sign(HANG.x - (q?.x ?? FOE)) || 1, q?.phase > 2 ? 6 : 4)) { game.camera.shake(.3); shout(w, pick(w, text.zvoneni), 1.5); }
  }));
  game.bus.on('hit', here(e => { if (e.move === 'zvonrana') { w.sound('zvon.slam'); if (e.target !== 'hero') shout(w, pick(w, text.pod), 2, true); } else if (e.target === 'hero') shout(w, pick(w, text.ja), 1.8); }));
  game.bus.on('enemy.phase', here(e => { SHOW.paid = e.phase - 1; SHOW.pulse = 1; w.sound('hero.blessing'); shout(w, text.znovu[e.phase - 2], 2.8, true); }));
}
function hangBell(w) { S.bell = new GreatBell(w.game, b => w.sound('zvon.sweep', b.x)); w.game.bodies.push(S.bell); }
function begin(w) {
  const { game, story } = w; story.free(); w.remove(WHO);
  const e = w.enemy({ id: `${WHO}.finale-${w.day}-${stateOf(w.run).pokusu ?? 0}`, kind: WHO, x: FOE }); if (!e) return;
  e.zone = { id: 'ring', left: RING[0], right: RING[1], top: 0, bottom: 9999, closed: true, lockCamera: true }; e.home = FOE; e.think = 1.2; e.facing = -1;
  dress(e, { mods: game.heroMods, weapon: game.heroWeapon }); S.fight = true; S.hush = 4; w.sound('amb.rope'); game.save();
}
const CENTRE = { x: 480, y: 224, facing: 0, vx: 0, onGround: true }, over = () => { S.fight = S.held = false; S.bell?.rest(); };
/** Sestra Ticho toho rána mluví. Její běžná řeč zůstává za volbou s lístkem. */
function wakeTicho(w) { const q = w.prop('ticho'); if (q && q.system !== 'konec') q.system = 'konec'; }

export const pravda = {
  id: 'pravda', wish: 'strep', data,
  enter(w) {
    over(); S.bell = null; bind(w); ringer(w.run.keep.look); TOLL.silent = isOpen(w.run);
    if (w.id === 'rano') {
      resetShow(); if (!isOpen(w.run)) return w.go('zvonice', CORD - 50);
      hangBell(w); w.add({ id: WHO, kind: WHO, x: FOE, facing: -1 });
      return w.story.later(1.3, () => { if (w.id === 'rano' && !S.fight) w.talk(stateOf(w.run).pokusu ? 'konec.pravda.znovu' : 'konec.pravda.pred'); });
    }
    if (w.id === 'zvonice') this.cord(w);
  },
  /** Šňůra od zvonu visí na zem až toho rána, kdy nezazvonilo. */
  cord(w) { if (!isOpen(w.run) && !isDone(w.run) || w.prop('snura')) return; w.add({ id: 'snura', kind: 'snura', type: 'spot', x: CORD, text: text.snura }); w.mark({ id: 'snura', place: 'zvonice', x: CORD, label: text.snura, icon: 'hvezda' }); },
  leave() { over(); S.bell = null; TOLL.silent = false; },
  update(w, dt) {
    S.hush -= dt; const q = w.prop(WHO); if (q && !S.fight) q.facing = Math.sign(w.game.player.x - q.px) || q.facing;
    if (w.id === 'zvonice') { TOLL.silent = isOpen(w.run); this.cord(w); if (isOpen(w.run)) wakeTicho(w); }
  },
  tick(w) { if (S.held && w.id === 'rano') w.game.gaze = CENTRE; SHOW.t += 1 / 60; if (SHOW.pulse > 0) SHOW.pulse = Math.max(0, SHOW.pulse - 1 / 80); if (SHOW.mark) SHOW.write = Math.min(1, SHOW.write + 1 / 120); },
  use(w, prop) { if (prop.id === 'snura') w.talk(isDone(w.run) ? 'konec.pravda.po' : 'konec.pravda.vstup'); else if (prop.id === 'ticho') w.talk(isOpen(w.run) ? 'konec.pravda.ticho' : 'mesto.ticho'); },
  vars: w => ({ pravda_papir: Boolean(w.memo.papir) }),
  go(w, id) {
    const { story } = w;
    switch (id) {
      case '@finale_pravda_volno': story.free(); break;
      case '@finale_pravda_papir': w.memo.papir = true; w.game.save(); story.free(); break;
      case '@finale_pravda_psat': w.talk('mesto.ticho'); break;
      case '@finale_pravda_nahoru': if (isOpen(w.run)) w.go('rano', 330); else story.free(); break;
      case '@finale_pravda_zacit': if (isOpen(w.run) && w.id === 'rano' && !S.fight) begin(w); else story.free(); break;
      case '@finale_pravda_vratit': case '@finale_pravda_lano': case '@finale_pravda_zapomenout': {
        if (!isOpen(w.run) || w.id !== 'rano') { story.free(); break; }
        const how = id.slice(15); story.hold(); story.ui.show('hud'); story.hold(); Object.assign(SHOW, { mark: how, write: 0, whole: true, pulse: 1 }); w.sound(how === 'zapomenout' ? 'amb.bell' : 'bell.morning'); w.game.camera.shake(.4);
        story.later(3, () => finish(w, how, () => { TOLL.silent = false; w.go('zvonice', CORD - 50); })); break;
      }
      default: return false;
    }
    return true;
  },
  won(w, who) {
    if (w.id !== 'rano' || !String(who).startsWith(WHO)) return false; const { story, game } = w; over(); S.held = true; SHOW.paid = 3; SHOW.pulse = 1; story.settling = true;
    story.later(1.7, () => {
      story.settling = false; if (w.id !== 'rano') return; story.hold(); const at = him(w); game.enemies = game.enemies.filter(e => e.id !== who); game.actors = [game.player, ...game.enemies];
      const x = Math.max(RING[0] + 24, Math.min(RING[1] - 24, at?.x ?? FOE)); w.add({ id: WHO, kind: WHO, x, facing: Math.sign(game.player.x - x) || -1, anim: 'stagger' }); w.talk('konec.pravda.vyhra');
    });
    return true;
  },
  /** Ve věži omráčí i zvon sám, proto nezáleží na tom, kdo ránu dal. */
  lost(w) { if (w.id !== 'rano') return null; over(); const s = stateOf(w.run); s.pokusu = (s.pokusu ?? 0) + 1; return { talk: 'konec.pravda.ko', place: 'zvonice', x: CORD - 50 }; },
  rano(run, story) {
    const s = stateOf(run), line = isOpen(run) ? text.rano : s.jak === 'lano' && run.today.day === s.den + 1 ? text.prvni_rano : null;
    if (line) story.later(2.6, () => story.bark('hrdina', fill(run, line), 3));
  },
  /** Kdo vrátil lidem dny, platí za návraty ze svého. */
  navrat: run => stateOf(run).jak === 'vratit' ? text.navrat : null,
  figure(easel, v) { if (v.kind !== WHO || !v.prop) return false; paintFoe(easel, v); return true; },
  paint(easel, w, layer) { if (w.id === 'zvonice' && layer === 'back' && w.prop('snura') && Math.abs(w.game.camera.x - CORD) < 300) drawCord((x, y, c, d) => easel.put(easel.wx(x), y, c, d ?? 3), CORD, 224, SHOW.t, isOpen(w.run)); },
  lights: w => w.id === 'zvonice' && isOpen(w.run) ? [{ x: CORD, y: 196, r: 46 }] : [],
};
