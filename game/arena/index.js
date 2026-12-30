// Kolbiště ve městě: soupeři se učí z toho, co hrdina dělá. Písař to zapisuje (core/src/study.js), tabule to ukazuje, bojovníci to čtou.
// Pravidla bez kreslení jsou v rules.js, texty a čísla v design/arena.json, bojovníci v core/data/arena.js a art/arena*.js, scéna v game/scenes/kolbiste.js.
import data from '../../design/arena.json' with { type: 'json' };
import { Study, fadeBook } from '../../core/src/study.js';
import { LAST_MINUTE } from '../../core/src/save.js';
import { ENEMIES } from '../../core/data/enemies.js';
import { crowdWave } from '../../art/scenes/crowd.js';
import { drawPulpitBack, drawPulpitFront } from '../../art/scenes/kolbiste.js';
import { FOLK_KINDS, drawFolk } from '../../art/scenes/townsfolk.js';
import { paintFoe } from '../../art/cast.js';
import '../../art/arenafolk.js';
import { MATERIALS, addMaterial } from '../items/bag.js';
import { KOLBISTE, SHOW, resetShow } from './show.js';
import { LADDER, dress, prizeOf, turnOf } from './rules.js';

const { desk, pulpit, ring, ground } = KOLBISTE, OURS = new Set(LADDER), kindOf = who => String(who).split('.')[0];
const S = { list: [], fight: false, calm: 0, talking: 0, bound: new WeakSet() };
const pick = (w, list) => list[Math.floor(w.random() * list.length)];

/** Zápisky: patří do dne, takže návrat po smrti je vrátí na ráno. Hrdina si pamatuje víc než oni. */
function bookOf(w) {
  const m = w.memo; m.kniha ??= { zna: {}, stupen: {} }; m.den ??= w.day;
  while (m.den < w.day) { fadeBook(m.kniha, data.zapominani); m.den++; }
  return m.kniha;
}
const known = w => { const { zna, stupen } = w.memo.kniha ?? {}; return Object.keys(zna ?? {}).filter(h => stupen[h]).sort((a, b) => zna[b] - zna[a]); };
const wins = w => w.memo.vyhry ?? 0;
/** Kdo dnes ještě nastoupí, nebo null. */
const next = w => (w.today.vyhry ?? 0) < data.vyher_denne && w.minutes < data.do ? turnOf(wins(w)) : null;

function stand(w) {
  w.remove('kanka'); w.add({ id: 'kanka', kind: 'kanka', x: desk.x, facing: 1, text: 'Promluvit' });
  for (const k of LADDER) w.remove(k);
  const on = next(w); if (on) w.add({ id: on.kind, kind: on.kind, x: KOLBISTE.foe, facing: -1, text: 'Vyzvat' });
  (w.today.porazeni ?? []).forEach((kind, i) => { if (kind !== on?.kind) w.add({ id: kind, kind, x: 800 + i * 62, facing: -1, text: 'Promluvit', beaten: true }); });
}
function stopStudy(w) { w.game.study?.stop(); w.game.study = null; }
function begin(w) {
  const { story, game } = w, { kind, kolo } = turnOf(wins(w)), from = w.prop(kind)?.px ?? KOLBISTE.foe;
  story.free(); w.remove(kind); w.remove('kanka'); w.add({ id: 'kanka', kind: 'kanka', x: pulpit.x, y: pulpit.y, facing: -1, anim: 'pise' });
  const e = w.enemy({ id: `${kind}.kolbiste-${wins(w)}`, kind, x: from }); if (!e) return stand(w);
  e.zone = { id: 'ring', left: ring[0], right: ring[1], top: 0, bottom: 9999, closed: true, lockCamera: true }; e.home = from; e.think = 1; e.facing = Math.sign(game.player.x - from) || -1;
  dress(e, { mods: game.heroMods, weapon: game.heroWeapon }, kolo);
  stopStudy(w); game.study = new Study(game, bookOf(w), ENEMIES[kind].learns); S.fight = true; S.calm = 0;
  mood(w, 'napeti'); w.sound('world.gate.shut'); game.save();
}
function mood(w, m) { SHOW.crowd = m; w.story.hooks.crowd(m); }
function over(w) { S.fight = false; stopStudy(w); }
/** Písař v kazatelně řekne, co si právě napsal. Silnější zápis přeruší slabší. */
function note(w, text, seconds, loud = false) { if (!S.fight || !loud && (w.story.barkState || S.talking > 0)) return; S.talking = 3; w.say('kanka', text, seconds); }

function bind(w) {
  const { game } = w; if (S.bound.has(game)) return; S.bound.add(game);
  const here = fn => e => { if (S.fight && w.id === 'kolbiste') fn(e); };
  game.bus.on('study.learn', here(({ habit, level }) => { SHOW.fresh[habit] = 0; SHOW.scribe = 1.4; SHOW.pages = .001; note(w, data.zapsal[habit][level - 1], 2.2, level > 1); w.sound(level > 1 ? 'ui.seal' : 'ui.page', pulpit.x); }));
  game.bus.on('study.forget', here(({ habit, level }) => { if (!level) { SHOW.fresh[habit] = 0; note(w, pick(w, data.skrtl), 1.8); } }));
  game.bus.on('plate.break', here(({ left, kind }) => { crowdWave(SHOW.waves, game.player.x, SHOW.t, 1); if (!left) w.say(kind, data.zbroj[kind], 1.5); }));
  game.bus.on('hit', here(e => { if (!e.armored || e.critical) crowdWave(SHOW.waves, e.x, SHOW.t, Math.min(1, .35 + (e.strength ?? .3))); }));
  game.bus.on('parry', here(e => crowdWave(SHOW.waves, e.x, SHOW.t, .7)));
}

export const arena = {
  id: 'arena', mesto: true,
  dialogy: data.dialogy, jmena: data.jmena,
  hlasy: { kanka: ['licha', 1.15], verej: ['kovar', 1.1], cvik: ['kout', 1.2], kotva: ['zvon', 1.15], ozvena: ['hrdina', 1.25] },
  vyska: { kanka: 38, verej: 46, cvik: 52, kotva: 54, ozvena: 44 },

  enter(w) {
    over(w); resetShow(); bind(w);
    if (w.id === 'hradby') { const d = w.at('arena'); if (d) w.add({ id: 'arena', kind: 'dvere', type: 'spot', x: d.x, text: 'Do Kolbiště' }); w.mark({ id: 'kolbiste', x: d?.x ?? 1020, label: 'Kolbiště', icon: 'hvezda', known: false }); return; }
    if (w.id !== 'kolbiste') return;
    SHOW.book = bookOf(w); stand(w);
  },
  leave(w) { over(w); SHOW.book = null; mood(w, 'klid'); },
  update(w, dt) {
    if (w.id !== 'kolbiste') return;
    S.talking = Math.max(0, S.talking - dt);
    const p = w.game.player, k = w.prop('kanka');
    if (k && !S.fight) k.facing = Math.sign(p.x - k.px) || k.facing;
    if (!S.fight) for (const kind of LADDER) { const q = w.prop(kind); if (q) q.facing = Math.sign(p.x - q.px) || q.facing; }
    if (!w.keep.byl && !S.fight && p.onGround && Math.abs(p.x - desk.x) < 56) { w.keep.byl = w.run.deaths + 1; w.memo.znam = true; w.game.save(); w.talk('arena.kanka.poprve'); }
  },
  tick() {
    SHOW.t += 1 / 60; SHOW.scribe = Math.max(0, SHOW.scribe - 1 / 60);
    if (SHOW.pages) SHOW.pages = SHOW.pages >= 1 ? 0 : Math.min(1, SHOW.pages + 1 / 24);
    for (const h in SHOW.fresh) if ((SHOW.fresh[h] += 1 / 54) >= 1) delete SHOW.fresh[h];
  },

  use(w, prop) {
    if (prop.id === 'arena') return w.go('kolbiste');
    const start = this.talkOf(w, prop.id); if (!start) return;
    w.game.player.facing = Math.sign(prop.px - w.game.player.x) || 1; if (start[0] === '!') w.say(prop.kind, start.slice(1), 2.4); else w.talk(start);
  },
  talkOf(w, id) {
    if (w.id !== 'kolbiste') return;
    if (id === 'kanka') { if (!w.memo.znam) { w.memo.znam = true; return w.keep.byl ? 'arena.kanka.vzpominka' : 'arena.kanka.poprve'; } return next(w) ? 'arena.kanka' : 'arena.kanka.dost'; }
    if (!OURS.has(id)) return;
    return w.prop(id)?.beaten ? `!${data.po[id]}` : `arena.${id}.${w.keep.potkal?.[id] ? 'znovu' : 'pred'}`;
  },
  vars(w) { return { arena_vi: known(w).length, arena_ma: w.run.today.coins >= data.kanka, arena_dalsi: S.list.length > 0, arena_mistr: Boolean(w.keep.mistr) }; },
  go(w, id) {
    if (!id?.startsWith('@arena_')) return false;
    switch (id) {
      case '@arena_vstup': w.go('kolbiste'); return true;
      case '@arena_boj': (w.keep.potkal ??= {})[turnOf(wins(w)).kind] = true; begin(w); return true;
      case '@arena_kniha': S.list = known(w); return this.go(w, '@arena_dalsi');
      case '@arena_dalsi': { const h = S.list.shift(); w.talk(h ? `arena.zvyk.${h}` : 'arena.kniha.prazdna'); return true; }
      case '@arena_kdo': { const on = next(w); w.talk(on ? `arena.kdo.${on.kind}` : 'arena.kanka.dost'); return true; }
      case '@arena_kanka': {
        const [h] = known(w); if (!h || w.run.today.coins < data.kanka) { w.story.free(); return true; }
        w.run.today.coins -= data.kanka; w.memo.kniha.zna[h] = 0; delete w.memo.kniha.stupen[h]; SHOW.fresh[h] = 0; w.sound('world.coin.spend'); w.sound('ui.page'); w.game.save(); w.talk('arena.kanka.rozlito'); return true;
      }
      case '@arena_vyhra': {
        mood(w, 'klid'); stand(w); w.story.free(); w.story.calm();
        if (w.memo.vyhlasit) { delete w.memo.vyhlasit; w.keep.mistr = true; addMaterial(w.run, 'ruda_hvezdna', 1, 3); w.run.today.flags.reci_mesto = { id: 'kolbiste', den: w.day }; w.game.save(); w.sound('world.pickup'); w.talk('arena.mistr'); w.story.later(1, () => w.say('mysl', MATERIALS.ruda_hvezdna.nazev, 2.4)); }
        else w.game.save();
        return true;
      }
    }
    return false;
  },

  won(w, who) {
    const kind = kindOf(who); if (!OURS.has(kind) || w.id !== 'kolbiste') return false;
    const { story, game, run } = w, { kolo } = turnOf(wins(w)); over(w); mood(w, 'jasot'); crowdWave(SHOW.waves, game.player.x, SHOW.t, 1);
    run.today.coins += prizeOf(kind, kolo) - ENEMIES[kind].coins; story.reward(Math.round(data.xp[kind] * (1 + .25 * kolo)), 2.2);
    w.memo.vyhry = wins(w) + 1; w.today.vyhry = (w.today.vyhry ?? 0) + 1; (w.today.porazeni ??= []).push(kind); if (w.memo.vyhry === LADDER.length) w.memo.vyhlasit = true;
    run.today.minutes = Math.min(LAST_MINUTE, run.today.minutes + data.zapas_minut); game.save();
    story.settling = true;                                              // než poražený promluví, nikdo jiný nemluví
    story.later(1.6, () => {
      story.settling = false; if (w.id !== 'kolbiste') return; story.hold();
      const at = game.enemies.find(e => e.id === who), form = at?.phase; game.enemies = game.enemies.filter(e => e.id !== who); game.actors = [game.player, ...game.enemies];
      const x = Math.max(ring[0] + 20, Math.min(ring[1] - 20, at?.x ?? KOLBISTE.foe)); w.add({ id: kind, kind, x, facing: Math.sign(game.player.x - x) || -1, anim: 'stagger', form, bare: true }); w.talk(`arena.${kind}.vyhra`);
    });
    return true;
  },
  /** Prohra: hrdina se probere u stolu, zápisky zůstanou. */
  lost(w, by) {
    const kind = kindOf(by); if (!OURS.has(kind) || w.id !== 'kolbiste') return null;
    over(w); return { talk: `arena.${kind}.ko`, place: 'kolbiste', x: desk.x + 40 };
  },

  figure(easel, v, w) {
    if (v.kind === 'kanka' && FOLK_KINDS.has('kanka')) {
      const up = v.y < ground - 40, d = drawFolk('kanka', { ...v, anim: up && SHOW.scribe <= 0 ? 'idle' : v.anim, talking: v.anim === 'talk' }); easel.figure(d, v.x, v.y, v.facing);
      if (up) drawPulpitFront((x, y, c) => easel.put(easel.wx(x), y, c), pulpit.x, pulpit.y, SHOW.pages); return true;
    }
    if (!v.prop || !OURS.has(v.kind)) return false;
    paintFoe(easel, { ...v, pieces: v.prop.bare || v.prop.beaten ? 0 : 3, mirror: w.game.heroWeapon }); return true;      // stojí a čeká, nebo oddychuje bez zbroje
  },
  paint(easel, w, layer) {
    if (w.id !== 'kolbiste' || layer !== 'back') return;
    const put = (x, y, c) => easel.put(easel.wx(x), y, c); drawPulpitBack(put, pulpit.x, pulpit.y); if (!S.fight) drawPulpitFront(put, pulpit.x, pulpit.y);
  },
};
