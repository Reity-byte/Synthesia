// Sláva: sedm čtvrtí se dozví, kdo hrdina je, a na Velkém trhu ho mezitím hraje někdo jiný. Finále je souboj na jevišti o Kámen prvního jména.
// Texty, kroky a konce: design/konec-slava.json. Soupeř: core/data/finales.js, art/povest.js. Jeviště: art/scenes/jeviste.js, game/scenes/finales.js.
import data from '../../design/konec-slava.json' with { type: 'json' };
import { crowdWave } from '../../art/scenes/crowd.js';
import { drawNameStone, drawPoster } from '../../art/scenes/jeviste.js';
import { paintFoe } from '../../art/cast.js';
import { inForm } from '../../art/look.js';
import { dress } from '../arena/rules.js';
import { nickname } from '../growth.js';
import { inflect } from '../work/place.js';
import { finish } from './finish.js';
import { doneCount, isDone, isOpen, stateOf } from './rules.js';
import { SHOW, resetShow } from './slava-show.js';

const { text, cisla } = data, STONE = data.finale.x, HIM = STONE + 46, EVENING = 1110, RING = [240, 720], FOE = 590;
const S = { fight: false, last: '', rest: 0, acts: 0, bound: new WeakSet(), shout: 0 };
const pick = (w, list) => list[Math.floor(w.random() * list.length)], fill = (w, s) => inForm(s, w.run.keep.look?.form).replace('{prezdivka}', nickname(w.run));
/** Jak dav mění Pověstovu sílu: s davem za zády bije víc, bez něj míň. */
export const mightOf = favour => 1 - favour * .2;
/** O kolik se dav přikloní k hrdinovi za jeho ránu. Pořád dokola totéž ho nudí. */
export const worth = (move, last, critical) => (critical ? .05 : .018) * (move === last ? .4 : 1);

function sway(w, by) {
  const f = SHOW.favour = Math.max(-1, Math.min(1, SHOW.favour + by)), e = w.game.enemies.find(q => q.kind === 'povest'); if (e) e.might = S.base * mightOf(f);
  const mood = Math.abs(by) >= .2 ? 'jasot' : f > -.15 && f < .15 ? 'napeti' : SHOW.crowd; if (Math.abs(by) >= .2) S.cheer = 1.6; if (mood !== SHOW.crowd) { SHOW.crowd = mood; w.story.hooks.crowd(mood); }
  if (Math.abs(by) >= .2 && S.shout <= 0 && !w.story.barkState) { S.shout = 5; w.say('dav', fill(w, pick(w, by > 0 ? text.dav_hrdina : text.dav_povest)), 1.8); }
}
function bind(w) {
  const { game } = w; if (S.bound.has(game)) return; S.bound.add(game);
  const here = fn => e => { if (S.fight && w.id === 'namesti') fn(e, game.enemies.find(q => q.kind === 'povest')); };
  game.bus.on('hit', here((e, him) => {
    crowdWave(SHOW.waves, e.x, SHOW.t, Math.min(1, .35 + (e.strength ?? .3)));
    if (e.target === 'hero') { S.last = ''; return sway(w, -.11); }
    if (him?.attack?.move.bow && him.attack.phase === 'startup' && !him.dead) { him.staggerNow('bow', 1.9); w.story.barkState = null; w.say('povest', pick(w, text.preruseno), 1.8); return sway(w, .32); }
    sway(w, worth(e.move, S.last, e.critical)); S.last = e.move;
  }));
  game.bus.on('parry', here(() => sway(w, .12))); game.bus.on('perfectDodge', here(() => sway(w, .07)));
  game.bus.on('telegraph', here(e => { if (e.move === 'potlesk') { w.story.barkState = null; w.say('povest', pick(w, text.uklona), 1.6); } }));
  game.bus.on('swing', here(e => { if (e.move === 'potlesk') sway(w, -.34); }));
  game.bus.on('enemy.phase', here((e, him) => { SHOW.next = e.phase; SHOW.open = false; if (him) him.think = 1.5; w.story.barkState = null; w.say('povest', text.akty[e.phase - 1], 2.8); w.sound('world.gate.open'); }));
}
function begin(w) {
  const { game, story } = w; story.free(); w.remove('povest');
  const e = w.enemy({ id: `povest.finale-${w.day}-${stateOf(w.run).pokusu ?? 0}`, kind: 'povest', x: FOE }); if (!e) return;
  e.zone = { id: 'ring', left: RING[0], right: RING[1], top: 0, bottom: 9999, closed: true, lockCamera: true }; e.home = FOE; e.think = 1.4; e.facing = -1;
  dress(e, { mods: game.heroMods, weapon: game.heroWeapon }); S.base = e.might; S.fight = true; S.last = ''; SHOW.favour = stateOf(w.run).prodano ? -.45 : -.25; sway(w, 0);
  SHOW.crowd = 'napeti'; story.hooks.crowd('napeti'); w.sound('world.gate.shut'); w.say('povest', text.akty[0], 2.6); game.save();
}
const over = () => { S.fight = S.held = false; }, CENTRE = { x: 480, y: 224, facing: 0, vx: 0, onGround: true };

export const slava = {
  id: 'slava', wish: 'jilec', data,
  enter(w) {
    over(); bind(w);
    if (w.id === 'namesti') { resetShow(); if (!isOpen(w.run)) return w.go('trh', STONE); w.add({ id: 'povest', kind: 'povest', x: FOE, facing: -1 }); return w.story.later(1.1, () => { if (w.id === 'namesti' && !S.fight) w.talk(stateOf(w.run).pokusu ? 'konec.slava.znovu' : 'konec.slava.pred'); }); }
    if (w.id !== 'trh') return;
    w.add({ id: 'kamen', kind: 'kamen', type: 'spot', x: STONE, text: text.kamen }); w.mark({ id: 'kamen', place: 'trh', x: STONE, label: 'Kámen prvního jména', icon: 'hvezda', known: false });
    if (doneCount(w.run) >= cisla.od || isOpen(w.run) || isDone(w.run)) w.add({ id: 'povest', kind: 'povest', x: HIM, facing: -1, anim: 'talk', text: text.povest });
  },
  leave() { over(); SHOW.crowd = 'klid'; },
  update(w, dt) {
    S.shout -= dt; if (S.cheer > 0 && (S.cheer -= dt) <= 0 && S.fight) { SHOW.crowd = 'napeti'; w.story.hooks.crowd('napeti'); }
    const him = w.prop('povest'); if (him && !S.fight) him.facing = Math.sign(w.game.player.x - him.px) || him.facing;
    if (w.id === 'trh' && !him && doneCount(w.run) >= cisla.od && Math.abs(w.game.player.x - HIM) > 300) this.enter(w);
  },
  tick(w) {
    if (S.held && w.id === 'namesti') w.game.gaze = CENTRE;      // po výhře obraz zůstane na kameni, i když kruh už nikoho nedrží
    SHOW.t += 1 / 60; SHOW.shown += (SHOW.favour - SHOW.shown) * .06; if (SHOW.mark) SHOW.write = Math.min(1, SHOW.write + 1 / 110);
    SHOW.curtain = Math.max(0, Math.min(1, SHOW.curtain + (SHOW.open ? -1 : 1) / 38)); if (!SHOW.open && SHOW.curtain >= 1) { SHOW.act = SHOW.next; SHOW.open = true; }
  },
  use(w, prop) { if (prop.id === 'kamen') w.talk('konec.slava.kamen'); else if (prop.id === 'povest') w.talk(this.talkOf(w, 'povest')); },
  talkOf: (w, id) => id === 'povest' && w.id === 'trh' ? isDone(w.run) ? 'konec.slava.po' : 'konec.slava.povest' : undefined,
  vars: w => ({ slava_zna: Boolean(w.memo.zna), slava_prodano: Boolean(stateOf(w.run).prodano) }),
  go(w, id) {
    const s = stateOf(w.run), { story } = w; if (id.startsWith('@finale_slava') && w.prop('povest')) w.memo.zna = true;
    switch (id) {
      case '@finale_slava_volno': story.free(); break;
      case '@finale_slava_prodat': if (s.prodano) { story.free(); break; } s.prodano = true; w.run.today.coins += cisla.prodej; w.sound('world.coin.gain'); w.game.save(); w.talk('konec.slava.prodano'); break;
      case '@finale_slava_boj': if (!isOpen(w.run)) { story.free(); break; } w.run.today.minutes = Math.max(w.run.today.minutes, EVENING); w.go('namesti', 330); break;
      case '@finale_slava_zacit': begin(w); break;
      case '@finale_slava_jmeno': case '@finale_slava_spolu': case '@finale_slava_prazdny': {
        const how = id.slice(14); story.hold(); story.ui.show('hud'); story.hold(); SHOW.mark = how; SHOW.favour = 1; SHOW.crowd = 'jasot'; SHOW.write = 0; w.sound('bell.cracked'); crowdWave(SHOW.waves, 480, SHOW.t, 1);
        story.later(2.6, () => finish(w, how, () => w.go('trh', STONE - 60))); break;
      }
      default: return false;
    }
    return true;
  },
  won(w, who) {
    if (w.id !== 'namesti' || !String(who).startsWith('povest')) return false; const { story, game } = w; over(); S.held = true; SHOW.favour = 1; SHOW.crowd = 'jasot'; story.hooks.crowd('jasot'); crowdWave(SHOW.waves, game.player.x, SHOW.t, 1); story.settling = true;
    story.later(1.7, () => {
      story.settling = false; if (w.id !== 'namesti') return; story.hold(); const at = game.enemies.find(e => e.id === who); game.enemies = game.enemies.filter(e => e.id !== who); game.actors = [game.player, ...game.enemies];
      const x = Math.max(RING[0] + 24, Math.min(RING[1] - 24, at?.x ?? FOE)); w.add({ id: 'povest', kind: 'povest', x, facing: Math.sign(game.player.x - x) || -1, anim: 'stagger' }); SHOW.crowd = 'klid'; story.hooks.crowd('klid'); w.talk('konec.slava.vyhra');
    });
    return true;
  },
  lost(w, by) { if (w.id !== 'namesti' || !String(by).startsWith('povest')) return null; over(); const s = stateOf(w.run); s.pokusu = (s.pokusu ?? 0) + 1; return { talk: 'konec.slava.ko', place: 'trh', x: STONE - 60 }; },
  /** Podíl z představení, když Pověst vypráví pravdu. */
  rano(run, story) { if (stateOf(run).jak !== 'spolu') return; run.today.coins += cisla.predstaveni; story.later(3, () => story.bark('hrdina', text.prijem.replace('{n}', inflect(cisla.predstaveni)), 2.8)); },
  figure(easel, v) { if (v.kind !== 'povest' || !v.prop) return false; paintFoe(easel, v); return true; },
  paint(easel, w, layer) {
    if (w.id !== 'trh' || layer !== 'back' || Math.abs(w.game.camera.x - STONE) > 330) return;
    const s = stateOf(w.run), put = (x, y, c, d) => easel.put(easel.wx(x), y, c, d ?? 3); drawNameStone(put, STONE, 224, { mark: s.jak ?? '', t: SHOW.t, glow: s.jak ? .4 : 0 });
    if (w.prop('povest')) drawPoster(put, HIM + 36, 224, s.jak === 'spolu' ? 1 : 0);
  },
};
