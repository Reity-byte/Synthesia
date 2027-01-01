// Simulované souboje na kolbišti: node tools/arena-sim.mjs [počet]. Měří obtížnost, ne zábavu.
// Hráč = reakce + chybovost + styl. Zkušenější čte záblesk těsně před úderem, začátečník jede podle zvyku na rytmus.
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { Study } from '../core/src/study.js';
import { dress } from '../game/arena/rules.js';

const rows = Array.from({ length: 17 }, (_, y) => (y > 13 ? 'd' : '.').repeat(60));
export const pit = kind => ({ id: 'jama', rows, legend: { d: { solid: true, surface: 'dirt' } }, zones: [{ id: 'ring', x: 15, y: 0, w: 30, h: 17, closed: true, lockCamera: true }],
  entities: [{ type: 'player', x: 24, y: 13 }, { type: 'enemy', kind, id: kind, x: 34, y: 13, zone: 'ring' }] });
export const PLAYERS = { zacatecnik: { react: .34, miss: .42, jitter: .10, reads: .15 }, prumerny: { react: .27, miss: .22, jitter: .06, reads: .5 }, dobry: { react: .22, miss: .10, jitter: .035, reads: .85 }, zkuseny: { react: .18, miss: .04, jitter: .02, reads: 1 } };
/** Čím se brání a čím útočí; stridavy pokaždé jinak. */
export const STYLES = { stridavy: null, uskoky: ['dodge', 'light'], odrazeni: ['parry', 'light'], kryt: ['block', 'light'], tezke: ['dodge', 'heavy'], mackani: ['none', 'light'] };

export function fight({ kind, player = 'prumerny', style = 'stridavy', seed = 1, hp = 150, damage = 1.24, weapon = null, guardCut = .7, book = null, kolo = 0, limit = 150, setup = null }) {
  const game = new Game({ level: pit(kind), seed }), input = new Input(), me = PLAYERS[player]; game.newRun('normal');
  Object.assign(game.heroMods, { maxHp: hp, damage, guardCut }); game.heroWeapon = weapon;
  const p = game.player, e = game.enemies[0]; p.maxHp = p.hp = hp; dress(e, { mods: game.heroMods, weapon }, kolo); setup?.(game, e);
  game.study = book ? new Study(game, book, e.def.learns) : null;
  let s = seed * 7919; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, N = () => (R() + R() + R() - 1.5) / 1.5;
  let ended = null, plan = null, seen = null, next = 0, t = 0; const hits = {}; const held = new Set();
  game.bus.on('player.knockedOut', () => { ended = 'lost'; }); game.bus.on('player.died', () => { ended = 'lost'; }); game.bus.on('enemy.died', () => { ended = 'won'; });
  game.bus.on('hit', ev => { if (ev.target === 'hero') hits[ev.move] = (hits[ev.move] ?? 0) + 1; });
  const press = (k, on) => { if (on === held.has(k)) return; on ? (held.add(k), input.press(k)) : (held.delete(k), input.release(k)); }, tap = k => { press(k, false); press(k, true); plan2.push([t + .05, () => press(k, false)]); }; let plan2 = [];
  const pick = () => STYLES[style] ?? [['dodge', 'parry', 'block', 'dodge'][R() * 4 | 0], R() < .3 ? 'heavy' : 'light'];
  while (!ended && t < limit) {
    t += STEP; game.advanceClock(STEP); game.step(input);
    plan2 = plan2.filter(([at, fn]) => at > t || (fn(), false));
    if (game.hitstop > 0 || p.dead) continue;
    const a = e.attack, dx = e.x - p.x, dir = Math.sign(dx) || 1, gap = Math.abs(dx) - (e.w + p.w) / 2, key = a && `${a.name}${a.hits}${a.phase === 'startup'}`;
    // --- obrana ---
    if (a && a.phase === 'startup' && seen !== a && a.t > .02 || a && a.phase === 'startup' && seen === a && plan?.n !== a.hits && a.hits > 1) {
      const m = a.move, whole = a.hits > 1 ? m.again : e.phaseLength, base = a.hits > 1 ? m.again : m.startup; seen = a;
      let how = pick()[0]; if (m.unblockable && how !== 'none') how = 'dodge'; if (R() < me.miss) how = R() < .5 ? 'none' : 'late';
      const lead = { dodge: .07, parry: .08, block: .25, none: 0, late: -.1 }[how], at = (R() < me.reads ? whole : base) - lead + N() * me.jitter * 1.6;
      plan = { n: a.hits, how, at: Math.max(at, Math.min(me.react, whole)), a, wave: m.wave };
    }
    if (plan && (plan.a !== a || a.phase === 'recovery')) { if (plan.how === 'block') press('guard', false); if (plan.wave && a === plan.a && !plan.jumped) { plan.jumped = true; tap('jump'); } if (plan.a !== a) plan = null; }
    if (plan && a?.phase === 'startup' && a.t >= plan.at && !plan.done || plan && a?.phase === 'active' && !plan.done && plan.at > a.t) {
      if (a.phase === 'active') { plan.done = true; }
      else { plan.done = true; const reach = a.move.box.x + a.move.box.w + (a.move.run ?? 0) * a.move.active + (a.move.lunge ? 40 : 0) + 24;
        if (plan.how === 'dodge' && gap < reach) { press('left', false); press('right', false); press(dir > 0 ? 'right' : 'left', true); tap('dodge'); next = t + .28; }
        if (plan.how === 'parry' || plan.how === 'block') { press('left', false); press('right', false); p.state === 'free' && (p.facing = dir); press('guard', true); if (plan.how === 'parry') plan2.push([t + .2, () => press('guard', false)]); else plan2.push([t + .7, () => press('guard', false)]); }
        if (plan.how === 'late') { tap('dodge'); } } }
    const shot = game.bodies.find(b => b.team === 'foe' && b.attack && Math.abs(b.x - p.x) < 46 && !b.minded);
    if (shot) { shot.minded = true; if (R() > me.miss) { if (shot.kind === 'vlna') tap('jump'); else if (R() < .5) tap('dodge'); else { p.facing = Math.sign(shot.x - p.x); press('guard', true); plan2.push([t + .2, () => press('guard', false)]); } } }
    // --- útok ---
    const waiting = a && a.phase !== 'recovery' && style !== 'mackani' && plan && plan.how !== 'none';
    if (held.has('guard') || p.state === 'dodge' || waiting) continue;
    const reach = weapon ? 30 : 18;
    press('left', dir < 0 && gap > reach); press('right', dir > 0 && gap > reach);
    if (gap <= reach + 8 && t >= next) { if (p.state === 'free') p.facing = dir;
      if (pick()[1] === 'heavy' && !held.has('heavy') && p.state === 'free') { press('heavy', true); const long = e.state === 'stagger' || R() < .5 ? .62 : .14; plan2.push([t + long, () => press('heavy', false)]); next = t + long + .35; }
      else { tap('light'); next = t + .11 + R() * .05; } }
  }
  game.study?.stop();
  return { won: ended === 'won', hp: p.hp / hp, t, hits, book };
}
export function series(o, n = 40) {
  const r = Array.from({ length: n }, (_, i) => fight({ ...o, seed: i * 31 + 7, book: o.book === undefined ? {} : o.book && structuredClone(o.book) })), w = r.filter(q => q.won), avg = f => w.length ? w.reduce((a, q) => a + f(q), 0) / w.length : 0;
  const hits = {}; for (const q of r) for (const k in q.hits) hits[k] = (hits[k] ?? 0) + q.hits[k] / n;
  return { win: Math.round(w.length / n * 100), left: Math.round(avg(q => q.hp) * 100), t: Math.round(avg(q => q.t)), hits };
}
export const GEAR = {
  pesti: { hp: 150, damage: 1.24 },
  vzacny: { hp: 175, damage: 1.28, guardCut: .74, weapon: { druh: 'mec', poskozeni: 1.22, rychlost: 1.04, vydrz: 1.05, aura: null, vzhled: {} } },
  legendarni: { hp: 215, damage: 1.4, guardCut: .8, weapon: { druh: 'katana', poskozeni: 1.58, rychlost: 1.08, vydrz: 1.1, aura: null, vzhled: {} } },
};
if (process.argv[1]?.endsWith('arena-sim.mjs')) {
  const n = +process.argv[2] || 30, cell = r => `${String(r.win).padStart(3)} % (${String(r.left).padStart(2)} %, ${r.t} s)`.padEnd(19);
  for (const kind of process.argv[3] ? [process.argv[3]] : ['verej', 'cvik', 'kotva', 'ozvena']) {
    console.log(`\n== ${kind}`);
    for (const g in GEAR) console.log(g.padEnd(11), 'střídavě  ', Object.keys(PLAYERS).map(player => cell(series({ kind, player, ...GEAR[g] }, n))).join(' '));
    for (const st in STYLES) console.log('vzacny     ', st.padEnd(9), 'neučí se', cell(series({ kind, style: st, player: 'dobry', ...GEAR.vzacny, book: null }, n)), 'učí se', cell(series({ kind, style: st, player: 'dobry', ...GEAR.vzacny }, n)), 'zná ho', cell(series({ kind, style: st, player: 'dobry', ...GEAR.vzacny, book: known(st) }, n)));
  }
}
/** Kniha po několika zápasech stejným stylem. */
function known(style) { let book = {}; for (let i = 0; i < 4; i++) book = fight({ kind: 'cvik', style, player: 'dobry', ...GEAR.vzacny, seed: i + 1, book }).book; return book; }
