// Panství: místo, které je moje. Rada vah si pro dům na konci Zvonice přijde s plombami, žebříkem a stěhováky a hrdina brání vlastní dveře.
// Texty, kroky a konce: design/konec-panstvi.json. Soupeři: core/data/rada.js, art/rada.js. Ulice: art/scenes/prah.js.
import data from '../../design/konec-panstvi.json' with { type: 'json' };
import { DOOR, LADDER, drawLadder, drawLetter, drawOpenDoor, drawPlate, drawSeals, drawTable } from '../../art/scenes/prah.js';
import { WEAPONS } from '../../core/data/weapons.js';
import { MemberArt } from '../../art/guildfolk.js';
import { paintFoe } from '../../art/cast.js';
import { inForm } from '../../art/look.js';
import { dress } from '../arena/rules.js';
import { Mate } from '../guild/companion.js';
import { PEOPLE, excuse, guildOf } from '../guild/rules.js';
import { heldKeys } from '../home/keys.js';
import { handsOf, owned } from '../trades/land.js';
import { inflect } from '../work/place.js';
import { finish } from './finish.js';
import { isDone, isOpen, stateOf } from './rules.js';

const { text, cisla } = data, HOME = 1790, HIM = data.finale.x, LETTER = HOME + 20, EVENING = 1110, RING = [200, 760], ASIDE = RING[1] + 12, CENTRE = { x: DOOR, y: 224, facing: 0, vx: 0, onGround: true };
/** Kdo přijde v které vlně: [kdo, kde se objeví, za jak dlouho, leze přes zábradlí?]. Dohromady osm mužů. */
export const WAVES = [
  [['zrizenec', 216, 0], ['zrizenec', 744, 1.2]],
  [['meric', 222, 0], ['zrizenec', 744, .8], ['zrizenec', LADDER, 5, true]],
  [['stehovak', 740, 0], ['zrizenec', 216, 2], ['meric', LADDER, 6, true]],
];
const REST = 6, OWN = 12, SOUP = .2;   // oddech mezi vlnami; jak často jde ke dveřím sám radní; kolik zdraví vrátí Slávčina polévka
const S = { on: false, wave: -1, rest: 0, queue: [], seals: 0, fresh: 9, ladder: 0, wantLadder: false, own: 0, mates: [], t: 0, bark: 0, bound: new WeakSet(), held: false, kind: 0 };
/** Stav obrany pro testy a ladění. */
export const DEFENCE = S;
const pick = (w, list) => list[Math.floor(w.random() * list.length)], form = (w, s) => inForm(s, w.run.keep.look?.form);
const mine = (w, e) => e && !e.dead && String(e.id).startsWith('rada.'), alive = w => w.game.enemies.filter(e => mine(w, e));
const say = (w, who, line, s = 2) => { w.story.barkState = null; w.say(who, form(w, line), s); };
/** Kolik lidí pro hrdinu pracuje: cech a pomocníci v podnicích. */
export const peopleOf = run => (guildOf(run)?.lide.length ?? 0) + Object.keys(owned(run)).reduce((n, id) => n + handsOf(run, id), 0);

function bind(w) {
  const { game } = w; if (S.bound.has(game)) return; S.bound.add(game);
  const here = fn => e => { if (S.on && w.id === 'prah') fn(e); }, foe = id => game.enemies.find(e => e.id === id);
  game.bus.on('hit', here(e => {
    const t = foe(e.target); if (!mine(w, t) || t.attack?.name !== 'plomba' || t.attack.phase !== 'startup') return;
    t.staggerNow('plomba', 1.2); if (S.bark <= 0) { S.bark = 5; say(w, t.kind, pick(w, text.preruseno), 1.6); }
  }));
  game.bus.on('swing', here(e => { if (e.move === 'plomba' && mine(w, foe(e.who))) seal(w, foe(e.who)); }));
  game.bus.on('enemy.phase', here(e => {
    const him = foe(e.who); if (him?.kind !== 'olovnice') return; say(w, 'olovnice', text.faze[e.phase - 2], 2.8);
    if (e.phase === 2) { S.queue = [['zrizenec', 216, .6], ['zrizenec', 744, 1.6]]; w.sound('world.gate.open'); } else S.own = 3;
  }));
}
function seal(w, by) {
  S.seals++; S.fresh = 0; w.sound('world.gate.shut', DOOR); w.game.camera.shake(.35); if (by.kind === 'olovnice') { by.errand = null; S.own = OWN; }
  if (S.seals >= cisla.plomb) return lose(w);
  if (S.seals === cisla.plomb - 1) say(w, 'slavka', text.posledni, 2.4); else if (S.bark <= 0) { S.bark = 4; say(w, by.kind, pick(w, text.plomba), 1.6); }
}
/** Pátá plomba: dům je pro dnešek jejich, hrdina zůstal stát. */
function lose(w) {
  over(); w.game.enemies = w.game.enemies.filter(e => !String(e.id).startsWith('rada.')); w.game.actors = [w.game.player, ...w.game.enemies]; w.game.bodies = w.game.bodies.filter(b => b.team !== 'foe');
  const s = stateOf(w.run); s.pokusu = (s.pokusu ?? 0) + 1; w.story.hold(); S.held = true; w.story.later(1.1, () => { if (w.id === 'prah') w.talk('konec.panstvi.zapeceteno'); });
}
function over() { S.on = false; S.queue = []; S.wantLadder = false; S.held = false; }
function send(w, [kind, x]) {
  const e = w.enemy({ id: `rada.${w.day}-${stateOf(w.run).pokusu ?? 0}.${S.wave}.${S.kind++}`, kind, x }); if (!e) return null;
  e.zone = { id: 'ring', left: RING[0], right: RING[1], top: 0, bottom: 9999, closed: true, lockCamera: true }; e.home = x; e.awake = true; e.think = 1; e.facing = Math.sign(DOOR - x) || 1;
  dress(e, { mods: w.game.heroMods, weapon: w.game.heroWeapon }); if (kind === 'zrizenec') e.errand = { x: DOOR + (S.kind & 1 ? -15 : 15), move: 'plomba' };
  if (x === LADDER) { e.y = e.py = w.ground(x) - 46; e.vy = -90; e.onGround = false; }
  return e;
}
function next(w, wave) {
  S.wave = wave; stateOf(w.run).vlna = wave; w.remove('plomby'); S.queue = WAVES[wave].map(q => [...q]); S.wantLadder = false; w.sound('world.gate.open'); say(w, 'olovnice', text.vlny[wave], 2.6); w.game.save();
}
function rest(w) {
  S.rest = REST; S.wantLadder = false; w.sound('world.chime'); const p = w.game.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * SOUP);
  if (!S.seals) { w.story.later(1.2, () => S.on && say(w, 'slavka', text.polevka, 2.2)); return; }
  const friend = S.mates.find(m => !m.out), n = Math.min(S.seals, friend ? 1 : 2);
  w.story.later(1.4, () => { if (!S.on || !S.seals) return; S.seals = Math.max(0, S.seals - n); w.sound('amb.shutter', DOOR); say(w, friend?.who ?? 'slavka', pick(w, text.pomoc), 2.2); });
}
function boss(w) {
  S.wave = WAVES.length; stateOf(w.run).vlna = S.wave; w.remove('olovnice'); w.story.free(); S.on = true; S.queue = []; S.own = 1e9; const e = send(w, ['olovnice', RING[1] - 30]); if (e) { e.think = 1.2; e.facing = -1; } w.sound('world.gate.shut'); w.game.save();
}
function begin(w) {
  const { vlna = 0 } = stateOf(w.run); w.story.free(); S.on = true; S.seals = 0; S.fresh = 9; S.kind = 0; S.rest = 0; crew(w); vlna >= WAVES.length ? boss(w) : next(w, vlna);
}
/** Dva lidé z cechu, kteří mají dnes čas. Toho, kdo chodí po boku, přivádí cech sám. */
function crew(w) {
  const g = guildOf(w.run); if (S.mates.length || !g) return;
  for (const m of g.lide.filter(m => m.id !== g.spolu && PEOPLE[m.id].zbran in WEAPONS && !excuse(w.run, m.id)).slice(0, g.spolu ? 1 : 2)) {
    const i = S.mates.length, mate = new Mate(w.game, m.id, m, { id: `prah_${i}`, keep: 40 + i * 26 }); mate.art = new MemberArt(m.id); S.mates.push(mate); w.game.bodies.push(mate); w.add({ id: mate.id, kind: m.id, x: mate.x, y: mate.y });
    mate.hurt = hp => { if (hp <= 0) { mate.out = true; mate.attack = null; mate.setState('free'); } };      // doma se nestůně: sedne si a fandí
  }
}
const look = m => ({ ...m.view(1), weapon: m.out ? null : m.weapon, fight: !m.out && Boolean(m.foe), hit: m.attack?.hits ?? 1, power: 0, flinch: 0, landed: false });

export const panstvi = {
  id: 'panstvi', wish: 'klic', data,
  facts: w => ({ klicu: heldKeys(w.run).length, lidi_mych: peopleOf(w.run) }),
  enter(w) {
    over(); bind(w); S.mates = []; S.seals = 0; S.ladder = 0;
    if (w.id === 'prah') {
      if (!isOpen(w.run)) return w.go('zvonice', HOME - 60);
      w.add({ id: 'olovnice', kind: 'olovnice', x: ASIDE, facing: -1 }); w.add({ id: 'slavka', kind: 'slavka', x: 536, facing: -1 }); if (w.story.vars().dopis === 3) w.add({ id: 'ticho', kind: 'ticho', x: 424, facing: 1 });
      return w.story.later(1.1, () => { if (w.id === 'prah' && !S.on) w.talk(stateOf(w.run).pokusu ? 'konec.panstvi.znovu' : 'konec.panstvi.pred'); });
    }
    if (w.id === 'zvonice') this.street(w);
  },
  /** Konec Zvonice před finále a po něm. */
  street(w) {
    const { jak } = stateOf(w.run); for (const id of ['olovnice', 'list', 'deska', 'stul']) w.remove(id);
    if (isOpen(w.run)) { w.add({ id: 'list', kind: 'list', type: 'spot', x: LETTER, text: text.list }); w.mark({ id: 'list', place: 'zvonice', x: HIM, label: data.nazev, icon: 'hvezda', known: false }); }
    if (isOpen(w.run) || jak === 'soused') w.add({ id: 'olovnice', kind: 'olovnice', x: HIM, facing: -1, text: text.radni });
    if (jak === 'klic') w.add({ id: 'deska', kind: 'deska', type: 'spot', x: HIM, text: 'Přečíst ceduli' });
    if (jak === 'dokoran') w.add({ id: 'stul', kind: 'stul', type: 'spot', x: HIM, text: 'Stůl' });
  },
  leave() { over(); S.mates = []; },
  update(w, dt) {
    const him = w.prop('olovnice'), { game } = w, p = game.player; if (him) him.facing = Math.sign(p.x - him.px) || him.facing;
    if (w.id === 'zvonice') { if (isOpen(w.run) && !w.prop('list')) this.street(w); return; }
    if (w.id !== 'prah') return;
    for (const m of S.mates) { const q = w.prop(m.id); if (q) { q.px = m.x; q.py = m.y; q.facing = m.facing; q.anim = m.anim; } }
    S.bark -= dt; if (!S.on || game.locked) return;
    p.x = Math.max(RING[0] + 8, Math.min(RING[1] - 8, p.x));          // i v oddechu: od vlastních dveří se neodchází
    for (const q of S.queue) { q[2] -= dt; if (q[3] && q[2] < 2.4 && !S.wantLadder) { S.wantLadder = true; w.sound('dul.zebrik', LADDER); say(w, 'slavka', text.zebrik, 2); } if (q[2] <= 0) send(w, q); } S.queue = S.queue.filter(q => q[2] > 0);
    const chief = alive(w).find(e => e.kind === 'olovnice'); if (chief?.phase === 3 && !chief.errand && (S.own -= dt) <= 0) chief.errand = { x: DOOR + 9, move: 'plomba' };
    if (S.rest > 0) {
      const torn = w.prop('plomby'); if (S.seals && !torn) w.add({ id: 'plomby', kind: 'plomby', type: 'spot', x: DOOR, text: text.strhnout, hold: .4 }); else if (!S.seals && torn) w.remove('plomby');
      if ((S.rest -= dt) <= 0) { if (S.wave + 1 < WAVES.length) next(w, S.wave + 1); else { S.on = false; w.remove('plomby'); w.talk('konec.panstvi.nastup'); } }
    }
  },
  tick(w) {
    S.t += 1 / 60; S.fresh += 1 / 60; S.ladder = Math.max(0, Math.min(1, S.ladder + (S.wantLadder ? 1 : -1) / 50)); if (S.held && w.id === 'prah') w.game.gaze = CENTRE;
    if (w.game.hitstop <= 0) for (const m of S.mates) m.art.tick(look(m), {});
  },
  use(w, prop) {
    if (prop.id === 'plomby') { if (S.seals) { S.seals--; S.fresh = 9; w.sound('amb.shutter', DOOR); } return; }
    const to = { list: 'konec.panstvi.list', deska: 'konec.panstvi.deska', stul: 'konec.panstvi.stul', olovnice: this.talkOf(w, 'olovnice') }[prop.id]; if (to) w.talk(to);
  },
  talkOf: (w, id) => id === 'olovnice' && w.id === 'zvonice' ? isDone(w.run) ? 'konec.panstvi.po' : 'konec.panstvi.radni' : undefined,
  vars: w => ({ panstvi_zna: Boolean(w.memo.zna) }),
  go(w, id) {
    const { story } = w; if (/_(volno|boj)$/.test(id) && w.id === 'zvonice' && w.prop('olovnice') && Math.abs(w.game.player.x - HIM) < 40) w.memo.zna = true;
    switch (id) {
      case '@finale_panstvi_volno': story.free(); break;
      case '@finale_panstvi_boj': if (!isOpen(w.run)) { story.free(); break; } w.run.today.minutes = Math.max(w.run.today.minutes, EVENING); w.go('prah', DOOR - 40); break;
      case '@finale_panstvi_zacit': begin(w); break;
      case '@finale_panstvi_radni': boss(w); break;
      case '@finale_panstvi_ven': w.go('zvonice', HOME - 60); break;
      case '@finale_panstvi_klic': case '@finale_panstvi_soused': case '@finale_panstvi_dokoran':
        story.hold(); story.ui.show('hud'); S.seals = 0; w.sound('bell.cracked'); story.later(1.8, () => finish(w, id.slice('@finale_panstvi_'.length), () => w.go('zvonice', HOME - 46))); break;
      default: return false;
    }
    return true;
  },
  won(w, who) {
    if (w.id !== 'prah' || !String(who).startsWith('rada.')) return false; const { game, story } = w, e = game.enemies.find(q => q.id === who);
    if (e?.kind !== 'olovnice') { if (S.on && S.wave < WAVES.length && !S.queue.length && !alive(w).length) rest(w); return true; }
    over(); S.held = true; story.settling = true;
    for (const q of alive(w)) { q.errand = null; q.hp = 0; }                                  // zbylí zřízenci to vzdali s ním
    game.enemies = game.enemies.filter(q => q.kind === 'olovnice' || q.hp > 0); game.actors = [game.player, ...game.enemies];
    story.later(1.7, () => {
      story.settling = false; if (w.id !== 'prah') return; story.hold(); game.enemies = game.enemies.filter(q => !String(q.id).startsWith('rada.')); game.actors = [game.player, ...game.enemies];
      const x = Math.max(RING[0] + 24, Math.min(RING[1] - 24, e.x)); w.add({ id: 'olovnice', kind: 'olovnice', x, facing: Math.sign(game.player.x - x) || -1, anim: 'stagger' }); w.talk('konec.panstvi.vyhra');
    });
    return true;
  },
  lost(w, by) { if (w.id !== 'prah' || !String(by).startsWith('rada.')) return null; over(); const s = stateOf(w.run); s.pokusu = (s.pokusu ?? 0) + 1; return { talk: 'konec.panstvi.ko', place: 'zvonice', x: HOME - 60 }; },
  rano(run, story) {
    const { jak } = stateOf(run), n = jak === 'klic' ? cisla.najem_klic : jak === 'soused' ? cisla.najem_soused : 0; if (!n) return;
    run.today.coins += n; story.later(3, () => story.bark('hrdina', text[`prijem_${jak}`].replace('{n}', inflect(n)), 2.8));
  },
  figure(easel, v) {
    if (v.kind === 'olovnice' && v.prop) { paintFoe(easel, v); return true; }
    const m = S.mates.find(q => q.who === v.kind); if (!m) return false; m.art.paint(easel, look(m)); return true;
  },
  lights(w) { return w.id === 'zvonice' && stateOf(w.run).jak === 'dokoran' && w.minutes >= EVENING ? [{ x: HOME, y: 200, r: 46 }] : []; },
  paint(easel, w, layer) {
    if (layer !== 'back') return; const put = (x, y, c, d) => easel.put(easel.wx(x), y, c, d ?? 3), at = x => Math.abs(w.game.camera.x - x) < 330;
    if (w.id === 'prah') { drawLadder(put, LADDER, 224, S.ladder); drawSeals(put, DOOR, 224, S.seals, S.t, S.fresh); return; }
    if (w.id !== 'zvonice' || !at(HIM)) return; const { jak } = stateOf(w.run);
    if (isOpen(w.run)) drawLetter(put, HOME - 2, 224); if (jak === 'klic') drawPlate(put, HIM, 224); if (jak === 'dokoran') { drawOpenDoor(put, HOME, 224); drawTable(put, HIM, 224); }
  },
};
