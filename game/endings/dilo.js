// Dílo: hvězda, srdce hory a kost obra se ve staré výhni skovají v jeden hřeb. Zbrojmistr Brus v něm vidí oštěp a přijde si pro něj.
// Texty, kroky a konce: design/konec-dilo.json. Kování: dilo-forge.js. Soupeř: core/data/finales.js, art/brus.js. Místo: art/scenes/vyhen.js.
import data from '../../design/konec-dilo.json' with { type: 'json' };
import { MOVES } from '../../core/data/moves.js';
import { styleOf } from '../../core/src/enemy.js';
import { C } from '../../art/palette.js';
import { paintFoe } from '../../art/cast.js';
import { POSES } from '../../art/rig.js';
import { ANVIL, CRACK, HEARTH, drawArch, drawRing, nailOnAnvil } from '../../art/scenes/vyhen.js';
import { dress } from '../arena/rules.js';
import { addItem, addMaterial, countOf, equip, itemsOf, takeMaterial } from '../items/bag.js';
import { drawHot, hotShape } from '../items/hotiron.js';
import { finished, optionsFor, planFor } from '../items/plan.js';
import { hints, inflect } from '../work/place.js';
import { G as SMITH_G, buildAnvil, drawHammer, drawKovar, glow } from '../work/smithart.js';
import { Masterwork, STAGES, gradeAt, recharge } from './dilo-forge.js';
import { SHOW, resetShow } from './dilo-show.js';
import { finish } from './finish.js';
import { doneCount, isDone, isOpen, stateOf } from './rules.js';

const { text, cisla } = data, ARCH = data.finale.x, HIM = ARCH - 58, RING = [240, 720], FOE = 320, G = 224, TOP = G - (SMITH_G - 195), HIT = ANVIL - 6, MASTER = ANVIL + 44;
const MINE = { hvezda: 'ruda_hvezdna', srdce: 'ruda_srdce', kost: 'kost_zeber' }, FINE = ['epic', 'legendary', 'mythical', 'godly'];
const S = { fight: false, held: false, work: null, parts: [], him: null, bound: new WeakSet(), tap: 9, swing: null, busy: 0, walk: null, seen: '' };
const END = { piece: { heating: false, tapped: true } }; let anvil = null;
const pick = (w, list) => list[Math.floor(w.random() * list.length)], foe = w => w.game.enemies.find(e => e.kind === 'brus' && !e.dead);
const missing = run => ['kost', 'srdce', 'hvezda'].filter(k => countOf(run, MINE[k]) < 1);
const rnd = (a, b) => a + Math.random() * (b - a);
function spark(x, y, n, wide = 1) { for (let i = 0; i < n && S.parts.length < 160; i++) S.parts.push({ x: x + rnd(-3, 3), y, vx: rnd(-2.2, 2.2) * wide, vy: rnd(-2.6, -.3), c: [C.F4, C.F3, C.B5][i % 3], life: rnd(12, 40) }); }
const shout = (w, who, line, s = 1.8) => { w.story.barkState = null; w.say(who, line, s); };

// --- kování ---
function startWork(w) {
  const { run } = w, s = stateOf(run); w.story.free(); if (s.ukuto || !isOpen(run)) return; if (missing(run).length) return w.talk('konec.dilo.chybi');
  w.game.player.hp = Math.max(1, w.game.player.hp); S.work = new Masterwork({ um: run.today.stats?.um ?? 1 }); S.swing = null; S.tap = 9; S.age = 0; SHOW.ohen = .4; w.say('kovar', text.faze.hvezda[0], 2.6);
}
function stopWork(w) { S.work = null; S.swing = null; SHOW.ohen = 0; w.game.gaze = null; }
function hit(w, heavy) {
  const m = S.work, at = m.index, out = m.strike(heavy); if (!out) return; S.swing = { t: 0, heavy }; const clean = out.result === 'perfect' || out.result === 'good';
  w.sound(clean ? heavy ? 'work.hammer.heavy' : 'work.hammer' : out.result === 'hard' || out.result === 'soft' ? 'work.hammer.dull' : 'work.hammer.bad', ANVIL);
  spark(HIT, TOP - 4, out.result === 'perfect' ? 22 : out.result === 'good' ? 13 : 4, heavy ? 1.3 : 1); if (heavy) w.game.camera.shake(.25);
  if (!clean) shout(w, 'kovar', text.vady[out.result], 1.4); S.last = at;
}
function forged(w) {
  const { run } = w, s = stateOf(run); s.kvalita = Math.round(S.work.quality * 100) / 100; s.ukuto = true; for (const id of Object.values(MINE)) takeMaterial(run, id, 1);
  stopWork(w); SHOW.kde = 'kovadlina'; SHOW.zar = 1; run.today.minutes = Math.min(1380, run.today.minutes + 120); w.sound('bell.cracked'); w.game.save(); spark(ANVIL, TOP - 6, 40, 1.6);
  w.story.hold(); w.story.ui.show('hud'); w.story.hold(); shout(w, 'kovar', text.kvalita[gradeAt(s.kvalita)], 3);
  w.story.later(3.2, () => { if (w.id !== 'vyhen') return; w.add({ id: 'brus', kind: 'brus', x: 210, facing: 1, anim: 'walk' }); S.walk = { to: FOE, then: () => w.talk('konec.dilo.brus') }; });
}

// --- boj ---
function bind(w) {
  const { game } = w; if (S.bound.has(game)) return; S.bound.add(game); const here = fn => e => { if (S.fight && w.id === 'vyhen') fn(e, foe(w)); };
  game.bus.on('swing', here((e, him) => {
    if (e.who !== 'hero') { if (him && e.move === 'uchop') grab(w, him); return; }
    const p = game.player; if (styleOf(e.move, MOVES[e.move]) !== 'tezke' || Math.abs(p.x - ANVIL) > 46 || p.y < G - 30 || (ANVIL - p.x) * p.facing < -18) return;
    if (SHOW.kde === 'kovadlina') ring(w, him);
  }));
  game.bus.on('hit', here((e, him) => { if (e.target !== 'hero' && him?.attack?.name === 'uchop' && him.attack.phase === 'startup') { him.staggerNow('uchop', 1.9); shout(w, 'brus', pick(w, text.preruseno)); } }));
  game.bus.on('telegraph', here(e => { if (e.move === 'uchop') shout(w, 'brus', pick(w, text.uchop), 1.5); }));
  game.bus.on('enemy.phase', here((e, him) => { if (him) him.think = 1.2; shout(w, 'brus', text.akty[e.phase - 1], 2.8); }));
}
/** Těžký úder do žhavého hřebu: dílo zazpívá a Brus to neunese. */
function ring(w, him) {
  if (SHOW.zar < 1) { spark(ANVIL, TOP - 6, 4); w.sound('work.hammer.dull', ANVIL); return; }
  SHOW.zar = 0; SHOW.zpev = 0; spark(ANVIL, TOP - 6, 34, 1.8); w.sound('work.hammer.heavy', ANVIL); w.sound('zvon.wave', ANVIL); w.game.camera.shake(.6);
  if (!him || Math.abs(him.x - ANVIL) > cisla.dosah) return; him.hurtBy(Math.round(him.maxHp * cisla.zpev), 'dilo'); if (!him.dead) { him.staggerNow('dilo', 1.5); shout(w, 'kovar', pick(w, text.zpev), 1.4); }
}
/** Kleště dosáhly na kovadlinu: Brus má na chvíli svůj oštěp. */
function grab(w, him) { if (SHOW.kde !== 'kovadlina') return; SHOW.kde = 'brus'; S.grip = cisla.drzi; him.might = S.base * cisla.sila; w.sound('katana.draw'); shout(w, 'brus', pick(w, text.drzi), 1.8); }
function letGo(w, him) { SHOW.kde = 'let'; SHOW.let = 0; SHOW.odkud = him.x; SHOW.zar = .35; him.might = S.base; w.sound('ruda.zazeh', him.x); }
function begin(w) {
  const { game, story } = w, s = stateOf(w.run); story.free(); if (!s.ukuto) return; w.remove('brus'); S.walk = null;
  const e = w.enemy({ id: `brus.finale-${w.day}-${s.pokusu ?? 0}`, kind: 'brus', x: FOE }); if (!e) return;
  e.zone = { id: 'ring', left: RING[0], right: RING[1], top: 0, bottom: 9999, closed: true, lockCamera: true }; e.home = FOE; e.think = 1.3; e.facing = 1; e.cooldowns.set('uchop', 9);
  dress(e, { mods: game.heroMods, weapon: game.heroWeapon }); if (s.dluh) { e.might = (e.might ?? 1) * 1.1; e.queued = 'uchop'; } S.base = e.might ?? 1;
  S.fight = true; SHOW.kde = 'kovadlina'; SHOW.zar = .5; story.hooks.crowd('klid'); w.sound('world.gate.shut'); w.say('brus', text.akty[0], 2.6); game.save();
}
const over = () => { S.fight = S.held = false; S.walk = null; };
function close(w, how) {
  const { story, run } = w; if (isDone(run) || !stateOf(run).ukuto) return story.free(); story.hold(); story.ui.show('hud'); story.hold(); S.held = true; SHOW.write = 0; w.remove('brus'); S.end = how; S.beats = 0;
  SHOW.kde = { drzi: 'zed', sto: 'hrebiky', hrot: 'ruka' }[how];
  story.later(4, () => {
    if (how === 'hrot') { const plan = planFor('kopi'), best = part => optionsFor('kopi', part).filter(Boolean).at(-1); Object.assign(plan.dily, { cepel: 'ruda_srdce', rukojet: best('rukojet') }); const it = addItem(run, { ...finished(plan, Math.max(.8, stateOf(run).kvalita ?? 0), { day: run.today.day }), jmeno: 'Poslední hřeb', rarita: 'godly' }); equip(run, it.id); }
    finish(w, how, () => w.go('kovarny', ARCH - 40));
  });
}

export const dilo = {
  id: 'dilo', wish: 'hrebik', data,
  /** Krok se zapíše, jakmile má věc v batohu. Co pak prodá, musí sehnat znovu. */
  facts: w => ({ ...Object.fromEntries(Object.entries(MINE).map(([k, id]) => [`dilo_${k}`, countOf(w.run, id) > 0])), dilo_kus: itemsOf(w.run).some(k => FINE.includes(k.rarita)) }),
  enter(w) {
    over(); S.work = null; S.parts = []; bind(w); const { run } = w, s = stateOf(run);
    if (w.id === 'vyhen') {
      resetShow(); if (!isOpen(run) && !isDone(run)) return w.go('kovarny', ARCH); w.game.gaze = null;
      w.add({ id: 'kovar', kind: 'kovar', x: MASTER, facing: -1, text: text.kovar }); if (isDone(run)) { SHOW.kde = { drzi: 'zed', sto: 'nikde', hrot: 'nikde' }[s.jak]; SHOW.write = 1; return; }
      if (!s.ukuto) { if (!s.pozdrav) w.story.later(1, () => { if (w.id === 'vyhen' && !s.pozdrav) { s.pozdrav = true; w.talk('konec.dilo.pred'); } }); return; }
      SHOW.kde = 'kovadlina'; SHOW.zar = .5; w.add({ id: 'brus', kind: 'brus', x: FOE, facing: 1 }); return w.story.later(1.1, () => { if (w.id === 'vyhen' && !S.fight && w.prop('brus')) w.talk(s.pokusu ? 'konec.dilo.znovu' : 'konec.dilo.brus'); });
    }
    if (w.id !== 'kovarny') return;
    w.add({ id: 'vyhen', kind: 'vyhen', type: 'spot', x: ARCH, text: text.vyhen }); w.mark({ id: 'vyhen', place: 'kovarny', x: ARCH, label: text.vyhen, icon: 'hvezda', known: false });
    if (doneCount(run) >= cisla.od && !(isOpen(run) && s.ukuto)) w.add({ id: 'brus', kind: 'brus', x: HIM, facing: -1, anim: 'idle', text: text.brus });
  },
  leave(w) { over(); S.work = null; w.game.gaze = null; },
  update(w, dt) {
    const { game } = w, p = game.player, him = w.prop('brus');
    if (w.id === 'kovarny') { if (him) him.facing = Math.sign(p.x - him.px) || him.facing; else if (doneCount(w.run) >= cisla.od && Math.abs(p.x - HIM) > 300 && !(isOpen(w.run) && stateOf(w.run).ukuto)) this.enter(w); return; }
    if (w.id !== 'vyhen') return;
    if (S.work && w.story.playing) this.forge(w, dt);
    if (S.fight) { const e = foe(w);
      if (SHOW.kde === 'kovadlina') { const was = SHOW.zar; SHOW.zar = Math.min(1, SHOW.zar + dt / recharge(stateOf(w.run).kvalita ?? 0)); if (was < 1 && SHOW.zar >= 1) { w.sound('world.chime', ANVIL); spark(ANVIL, TOP - 6, 12); } }
      if (SHOW.kde === 'brus' && e) { S.grip -= dt; if (e.state === 'stagger') { letGo(w, e); shout(w, 'brus', pick(w, text.pustil)); } else if (S.grip <= 0 && !e.attack) { letGo(w, e); e.staggerNow('dilo', 1.4); shout(w, 'brus', pick(w, text.pustil)); } } }
  },
  forge(w, dt) {
    const m = S.work, p = w.game.player, before = m.stage, goal = m.piece.heating ? HEARTH + 36 : ANVIL - 40, d = goal - p.x; S.age += dt;
    p.x += Math.sign(d) * Math.min(Math.abs(d), (S.age < .8 ? 110 : 190) * dt); p.vx = 0; S.ready = Math.abs(goal - p.x) < 3; p.facing = S.ready || m.piece.heating ? m.piece.heating ? -1 : 1 : Math.sign(d) || 1;
    if (S.age < .5 && !S.ready) return; const e = m.update(dt), { stage } = m;
    if (e === 'tap') { S.tap = 0; w.sound(m.piece.part.heavy ? 'work.tap.heavy' : 'work.tap', HIT); spark(HIT, TOP - 5, 4); }
    if (e === 'cold') shout(w, 'kovar', text.vady.cold, 1.6);
    if (e === 'burn') { if (!S.burning) { shout(w, 'kovar', text.vady.burn, 1.3); w.sound('work.burn', HEARTH); } S.burning = true; } else if (!m.piece.heating) S.burning = false;
    if (e === 'hotovo') { shout(w, 'kovar', text.faze[before.id][1], 1.8); w.sound('hero.blessing'); spark(ANVIL, TOP - 6, 24, 1.4); }
    if (e === 'dalsi') { if (m.done) return forged(w); shout(w, 'kovar', text.faze[stage.id][0], 2.6); w.sound('work.bellows', HEARTH); }
  },
  tick(w) {
    for (const q of S.parts) { q.x += q.vx; q.y += q.vy; q.vy += .09; q.life--; if (q.y > G && q.vy > 0) { q.y = G; q.vy *= -.3; } } S.parts = S.parts.filter(q => q.life > 0);
    if (w.id !== 'vyhen') { SHOW.t += 1 / 60; return; }
    SHOW.t += 1 / 60; SHOW.zpev += 1 / 60; S.tap += 1 / 60; if (S.swing && (S.swing.t += 1 / 60) > .3) S.swing = null; if (S.work || S.held) w.game.gaze = { x: S.end === 'drzi' && S.held ? 540 : 470, y: G, facing: 0, vx: 0, onGround: true };
    SHOW.ohen += ((S.work?.piece.heating ? 1 : S.work ? .45 : .25) - SHOW.ohen) * .05;
    if (SHOW.kde === 'let' && (SHOW.let += 1 / 36) >= 1) { SHOW.kde = 'kovadlina'; w.sound('work.hammer.bad', ANVIL); spark(ANVIL, TOP - 6, 14); }
    if (S.walk) { const him = w.prop('brus'); if (him) { him.anim = 'walk'; him.px = him.x = Math.min(S.walk.to, him.px + 1.05); him.stride = (him.stride ?? 0) + 1.05; if (him.px >= S.walk.to) { const { then } = S.walk; S.walk = null; him.anim = 'idle'; then(); } } }
    if (S.held && S.end && SHOW.write < 1) this.finale(w);
  },
  /** Poslední kování po boji: hrdina dojde na místo a čtyřmi ranami rozhodne. */
  finale(w) {
    const p = w.game.player, drzi = S.end === 'drzi', goal = drzi ? CRACK.x - 62 : ANVIL - 40, d = goal - p.x; p.vx = 0;
    if (Math.abs(d) > 2) { p.x += Math.sign(d) * Math.min(Math.abs(d), 2.6); p.facing = Math.sign(d); return; }
    p.facing = 1; SHOW.write = Math.min(1, SHOW.write + 1 / 110); const n = Math.floor(SHOW.write * 4 + .15); if (n <= S.beats) return; S.beats = n;
    if (S.end === 'hrot') return w.sound('world.chime'); S.swing = { t: 0, heavy: true }; w.sound('work.hammer.heavy', p.x); w.game.camera.shake(.5); spark(drzi ? CRACK.x - 14 : ANVIL, drzi ? CRACK.y : TOP - 5, 18);
  },
  input(w, action, down) {
    const m = S.work; if (!m || w.id !== 'vyhen' || action === 'pause') return false; if (action === 'guard') { if (down && !m.wait && !m.done) w.sound('work.bellows', HEARTH); m.hold(down); return down; } if (!down) return false;
    if (action === 'interact') { stopWork(w); return true; } if ((action === 'light' || action === 'heavy') && S.ready && !m.piece.heating) hit(w, action === 'heavy'); return true;
  },
  pose(w, v) {
    const m = S.work ?? (S.held && S.end && SHOW.write > 0 ? END : null); if (!m || w.id !== 'vyhen' || S.work && !S.ready && !m.piece.heating) return null; const o = more => ({ ...POSES.recover(), ...more });
    if (m === END && S.end === 'hrot') return o({ hy: -12, hx: 0, lean: -1, f: [6, 0], b: [-6, 0], hf: [7, -13], hb: [-2, -12], hd: [0, -2], hem: 1, out: 1 });
    if (m.piece.heating) return o({ hy: -9, hx: 1, lean: 5, f: [7, 0], b: [-5, 0], hf: [12, 4], hb: [9, 6], hd: [2, 1], hem: 0, out: 1 });
    if (S.swing && S.swing.t < .17) return o({ hy: -8, hx: 3, lean: 6, f: [8, 0], b: [-8, 0], hf: [12, -6], hb: [5, -2], hd: [3, 2], hem: -4, out: 1 });
    return m.piece.tapped ? o({ hy: -12, hx: -2, lean: -3, f: [8, 0], b: [-7, 0], hf: [-7, -13], hb: [-3, -11], hd: [0, -1], hem: 2, out: 1 }) : o({ hy: -11, hx: -1, lean: -1, f: [6, 0], b: [-6, 0], hf: [-4, -10], hb: [6, 5], hd: [0, 0], hem: 1, out: 1 });
  },
  held(easel, view, w, art) {
    if (w.id !== 'vyhen') return; const a = art.draw(view), at = a.wrist, x = easel.wx(view.x) + at[0] * view.facing, y = view.y + at[1];
    if (S.work && (S.ready || S.work.piece.heating)) { if (S.work.piece.heating) { const c = glow(S.work.piece.heat); easel.seg(x, y, x - 15, y - 4, C.B2, 4); easel.seg(x, y + 1, x - 15, y - 3, C.B1, 4); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) easel.put(x - 24 + i, y - 7 + j, c[Math.min(2, j)], 3); } else { const struck = S.swing && S.swing.t < .17; drawHammer(easel, x, y, struck ? -.25 : S.work.piece.tapped ? 2.3 : 1.5, view.facing, S.work.piece.part?.heavy ? 1.6 : 1); } }
    if (S.held && S.end && S.end !== 'hrot' && SHOW.write > 0) drawHammer(easel, x, y, S.swing && S.swing.t < .17 ? -.1 : 2.3, view.facing, 1.6);
    if (SHOW.kde === 'ruka' && S.held && SHOW.write > 0) nailOnAnvil((X, Y, c) => easel.put(X, Y, c, 3), x - 36, y - 12, glow(1.05 - SHOW.write * .5));
  },
  use(w, prop) {
    const { run } = w, s = stateOf(run);
    if (prop.id === 'vyhen') w.talk(isDone(run) ? 'konec.dilo.vstup' : !isOpen(run) ? 'konec.dilo.vyhen' : !s.ukuto && missing(run).length ? 'konec.dilo.chybi' : 'konec.dilo.vstup');
    else if (prop.id === 'brus' || prop.id === 'kovar') { const to = this.talkOf(w, prop.id); if (to) w.talk(to); }
  },
  talkOf(w, id) {
    if (id === 'brus' && w.id === 'kovarny') return isDone(w.run) ? 'konec.dilo.brus.po' : 'konec.dilo.brus.ulice';
    if (id === 'kovar' && w.id === 'vyhen') return isDone(w.run) ? 'konec.dilo.kovar_po' : stateOf(w.run).ukuto ? undefined : missing(w.run).length ? 'konec.dilo.chybi' : 'konec.dilo.kovat';
  },
  vars: w => { const s = stateOf(w.run); return { ...dilo.facts(w), dilo_chybi: missing(w.run)[0] ?? '', dilo_dluh: Boolean(s.dluh), dilo_ukuto: Boolean(s.ukuto), dilo_zna: Boolean(w.memo.zna) }; },
  go(w, id) {
    const { story, run } = w, s = stateOf(run); if (w.id === 'kovarny' && w.prop('brus') && id !== '@finale_dilo_vejit' && Math.abs(w.game.player.x - HIM) < 60) w.memo.zna = true;
    switch (id) {
      case '@finale_dilo_volno': story.free(); break;
      case '@finale_dilo_vejit': if (isOpen(run) || isDone(run)) w.go('vyhen', 330); else story.free(); break;
      case '@finale_dilo_kovat': startWork(w); break;
      case '@finale_dilo_zacit': begin(w); break;
      case '@finale_dilo_dluh': case '@finale_dilo_koupit': {
        story.free(); const k = missing(run)[0]; if (!k) break; if (id === '@finale_dilo_dluh') { if (s.dluh) break; s.dluh = true; } else { if (run.today.coins < cisla.cena[k]) break; run.today.coins -= cisla.cena[k]; w.sound('world.coin.spend'); }
        addMaterial(run, MINE[k], 1); w.sound('world.pickup'); w.game.save(); break;
      }
      case '@finale_dilo_drzi': case '@finale_dilo_sto': case '@finale_dilo_hrot': close(w, id.slice(13)); break;
      default: return false;
    }
    return true;
  },
  won(w, who) {
    if (w.id !== 'vyhen' || !String(who).startsWith('brus')) return false; const { story, game } = w; if (SHOW.kde === 'brus') { SHOW.kde = 'let'; SHOW.let = 0; SHOW.odkud = game.enemies.find(e => e.id === who)?.x ?? FOE; } over(); S.held = true; S.end = null; SHOW.zar = 1; story.settling = true;
    story.later(1.7, () => {
      story.settling = false; if (w.id !== 'vyhen') return; story.hold(); const at = game.enemies.find(e => e.id === who); game.enemies = game.enemies.filter(e => e.id !== who); game.actors = [game.player, ...game.enemies];
      const x = Math.max(RING[0] + 24, Math.min(RING[1] - 24, at?.x ?? FOE)); w.add({ id: 'brus', kind: 'brus', x, facing: Math.sign(game.player.x - x) || 1, anim: 'stagger' }); w.talk('konec.dilo.vyhra');
    });
    return true;
  },
  lost(w, by) { if (w.id !== 'vyhen' || !String(by).startsWith('brus')) return null; over(); const s = stateOf(w.run); s.pokusu = (s.pokusu ?? 0) + 1; return { talk: 'konec.dilo.ko', place: 'kovarny', x: ARCH - 40 }; },
  /** Za hřebík v každém domě něco ráno leží na prahu. */
  rano(run, story) { if (stateOf(run).jak !== 'sto') return; run.today.coins += cisla.hrebiky; story.later(3, () => story.bark('hrdina', text.hrebiky.replace('{n}', inflect(cisla.hrebiky)), 2.8)); },
  busy: w => w.id === 'vyhen' && Boolean(S.work),
  overlay(w, ctx) { if (w.id === 'vyhen' && S.work && w.story.playing) hints(ctx, [['levé', 'lehká'], ['R', 'těžká, kde je velká boule'], ['drž F', 'do ohně'], ['E', 'odejít']], 256, 466); },
  lights(w) {
    if (w.id === 'kovarny') return isOpen(w.run) ? [{ x: ARCH, y: G - 18, r: 54 + Math.sin(SHOW.t * 7) * 2 }] : []; if (w.id !== 'vyhen') return [];
    const e = foe(w); return [...SHOW.kde === 'kovadlina' ? [{ x: ANVIL, y: TOP - 4, r: 26 + SHOW.zar * 34 }] : SHOW.kde === 'brus' && e ? [{ x: e.x, y: e.y - 30, r: 58 }] : SHOW.kde === 'zed' ? [{ x: CRACK.x, y: CRACK.y, r: 60 }] : [], ...SHOW.zpev < .6 ? [{ x: ANVIL, y: TOP, r: 90 + SHOW.zpev * 200 }] : [], ...w.game.enemies.filter(q => q.attack?.name === 'jiskreni' || q.attack?.name === 'brusko').map(q => ({ x: q.x + q.facing * 30, y: q.y - 16, r: 50 }))];
  },
  figure(easel, v) { if (v.kind === 'kovar' && v.prop) return true; if (v.kind !== 'brus') return false; paintFoe(easel, { ...v, nail: SHOW.kde === 'brus' && !v.prop ? glow(1)[1] : 0 }); return true; },
  paint(easel, w, layer) {
    const put = (x, y, c, d) => easel.put(easel.wx(x), y, c, d ?? 3), raw = (x, y, c) => easel.put(easel.wx(x), y, c, 3);
    if (w.id === 'kovarny') { if (layer === 'back' && Math.abs(w.game.camera.x - ARCH) < 330) drawArch((x, y, c, d) => easel.put(easel.wx(x), y, c, d ?? 1), ARCH, G, { t: SHOW.t, hot: isOpen(w.run) || isDone(w.run), jak: stateOf(w.run).jak ?? '' }); return; }
    if (w.id !== 'vyhen') return;
    if (layer === 'front') { for (const q of S.parts) put(q.x, q.y, q.life < 8 ? C.F2 : q.c); drawRing(raw, SHOW.zpev, ANVIL, TOP - 6, cisla.dosah); return; }
    const m = S.work, busy = m && !m.done, x = m ? HIT + 27 : MASTER, tap = Math.max(0, 1 - S.tap * 6), k = drawKovar({ t: SHOW.t, lift: busy ? m.piece.lift : 0, tap, heavy: Boolean(busy && m.piece.part?.heavy), aim: busy ? [27, -24] : [16, -14], tongs: busy && !m.piece.heating ? [16, -20] : null, talk: w.story.talking && w.game.locked, blink: SHOW.t % 3.4 < .12 });
    easel.figure(k, x, G, -1); if (busy) drawHammer(easel, easel.wx(x) - k.hand[0], G + k.hand[1], k.angle, -1, m.piece.part?.heavy ? 1.3 : .7);
    anvil ??= buildAnvil(); easel.blit(anvil, easel.wx(ANVIL) - 40, G - 39, { depth: 4 });
    if (m && !m.piece.heating) { const parts = m.parts, W = hotShape('hreb').w, to = HIT - (m.index + .5) * W / parts.length; S.iron = S.iron === undefined ? to : S.iron + (to - S.iron) * .22; drawHot(easel, { parts }, 'hreb', easel.wx(S.iron), TOP, glow(m.wait ? 1 : m.piece.heat)); }
    else if (SHOW.kde === 'kovadlina' || S.held && SHOW.write === 0 && ['zed', 'hrebiky', 'ruka'].includes(SHOW.kde)) nailOnAnvil((X, Y, c) => easel.put(X, Y, c, 3), easel.wx(ANVIL - 36), TOP - 12, glow(.32 + SHOW.zar * .6), SHOW.zpev < .5 ? Math.sin(SHOW.zpev * 90) * (1 - SHOW.zpev * 2) * 2 : 0);
    else if (SHOW.kde === 'let') { const u = SHOW.let; nailOnAnvil((X, Y, c) => easel.put(X, Y, c, 3), easel.wx(SHOW.odkud + (ANVIL - SHOW.odkud) * u - 36), TOP - 12 - Math.sin(u * Math.PI) * 60 - (1 - u) * 10, glow(.9)); }
  },
};
export const DILO = { S, STAGES, MINE, startWork };
