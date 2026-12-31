// Cech ve velkém městě: dům, lavice s lidmi a vývěska. Co smějí ostatní části, popisuje design/cech-rozhrani.md.
import data from '../../design/cech.json' with { type: 'json' };
import { MemberArt } from '../../art/guildfolk.js';
import { inflect } from '../work/place.js';
import { Hall, NAMES, VOICE } from './hall.js';
import { PEOPLE, huntsOf, jobOf, benchOf, boardOf, catchUp, guildOf, hire, takeFromBoard } from './rules.js';
import { benchNodes, first, put } from './talk.js';
import { Ladder, Post } from './post.js';
import { CITY } from '../city/places.js';
import { NODES } from '../wilds/places.js';

export { companion } from './companion.js';
export { raid } from './raid.js';
export { cechy } from './street.js';
export { addFame, assign, crew, guildOf, release } from './rules.js';
export const memberArt = id => new MemberArt(id);
export const memberLine = (run, id, kind) => PEOPLE[id]?.[kind] ?? null;

const seat = id => `cech_ceka_${id}`, B = data.dialogy, START = 'cech.lavice.start', BOARD = 'cech.cedule.papir';
/** Uzly, které se před každým rozhovorem přepíšou podle toho, s kým je. Rozhovor drží odkaz na ně. */
const live = Object.fromEntries(['start', 'umi', 'prijat'].map(k => [`cech.lavice.${k}`, { radky: [] }])); live[BOARD] = { radky: [] };
const load = nodes => { for (const [k, n] of Object.entries(nodes)) { const slot = live[`cech.lavice.${k}`]; if (!slot) continue; delete slot.volby; delete slot.do; Object.assign(slot, { ...n, ...(n.volby ? { volby: n.volby.map(c => ({ ...c, do: c.do in nodes ? `cech.lavice.${c.do}` : c.do })) } : {}) }); } };

export const cech = {
  id: 'cech', mesto: true, dialogy: { ...B, ...live }, jmena: NAMES, hlasy: VOICE, vyska: {}, arts: {},
  enter(w) {
    this.waiting = []; const door = w.at?.('cech'), bench = w.at?.('lavice'), board = w.at?.('cedule'); if (door || bench || board) catchUp(w.run);
    if (door) { w.add({ id: 'cech', kind: 'dvere', type: 'spot', x: door.x, y: door.y, text: guildOf(w.run)?.jmeno ?? data.ukoly.dvere }); w.mark({ id: 'dum', x: door.x, label: guildOf(w.run)?.jmeno ?? 'Dům převozníků', icon: 'dum' }); }
    if (board) w.add({ id: 'cedule', kind: 'cedule', type: 'spot', x: board.x, y: board.y, text: 'Vývěska cechů a lovů' }); if (board) w.mark({ id: 'cedule', x: board.x, label: 'Vývěska cechů a lovů', icon: 'hvezda' });
    if (bench) { w.add({ id: 'lavice', kind: 'lavice', type: 'spot', x: (bench.mista?.[0] ?? bench.x) - 26, y: bench.y, text: 'Podívat se' }); this.sitOf(w, bench); }
  },
  sitOf(w, bench) { const spots = bench.mista ?? [-24, -8, 8, 24].map(d => bench.x + d); benchOf(w.run).slice(0, spots.length).forEach((id, i) => { this.waiting.push(id); w.add({ id: seat(id), kind: id, x: spots[i], y: bench.y, facing: i % 2 ? -1 : 1, anim: 'bench', text: PEOPLE[id].jmeno }); }); },
  use(w, p) {
    if (p.id === 'cech') return this.show(w, Hall);     // done doplní příběh při otevření
    if (p.id === 'lavice') return w.say('hrdina', this.waiting.length ? data.hlasky.lavice : data.hlasky.lavice_prazdna, 2.8);
    if (p.id === 'cedule') return w.talk('cech.cedule.start');
    if (p.id.startsWith('cech_ceka_')) { this.who = p.kind; load(benchNodes(w.run, p.kind)); w.talk(START); }
  },
  /** Činnost přes celou obrazovku: dům, lovecká mapa nebo žebříček. */
  show(w, Kind, now = false) { const a = new Kind({ game: w.game, ui: w.story.ui, story: w.story, sound: (n, o) => w.story.sound(n, o), stage: w.story.hooks.stage?.(), done: () => a.done() }); a.where = 'cech'; w.open(a, now); },
  boardOf(w) {
    const g = guildOf(w.run); if (!g) return w.talk('cech.cedule.nic'); if (g.cedule) return w.talk('cech.cedule.prazdna'); catchUp(w.run);
    Object.assign(live[BOARD], { radky: [{ kdo: 'cedule', text: data.cedule_vyber.text }], volby: [...boardOf(w.run).map(j => ({ text: `${j.nazev}: ${inflect(j.plat)}, ${data.deska.nebezpeci[j.nebezpeci]}.`, do: `@cech_papir_${j.id}` })), { text: data.cedule_vyber.nic, do: '@cech_nic' }] }); w.talk(BOARD);
  },
  go(w, id) {
    const [, what, arg] = id.match(/^@cech_([a-z]+)_?(\w*)$/) ?? []; if (!what) return false; const { story } = w;
    if (what === 'mapa' || what === 'zebricek') { story.free(); this.show(w, what === 'mapa' ? Post : Ladder); return true; }
    if (what === 'papiry') { this.boardOf(w); return true; }
    if (what === 'cesta') { story.wilds.setGoal({ place: 'trh', x: HOUSE.x, label: 'Dům převozníků' }); w.sound('ui.confirm'); story.free(); return true; }
    if (what === 'papir' && takeFromBoard(w.run, arg)) { w.sound('ui.page'); w.game.save(); w.talk('cech.cedule.vzato'); return true; }
    if (what === 'najmi' && hire(w.run, arg)) { w.sound('world.coin.spend'); w.game.save(); load({ prijat: benchNodes(w.run, arg).prijat }); w.talk('cech.lavice.prijat'); w.remove(seat(arg)); this.waiting = this.waiting.filter(q => q !== arg); return true; }
    w.story.free(); return true;
  },
  vars(w) { const g = guildOf(w.run); return { cech_ma: Boolean(g), cech_lidi: g?.lide.length ?? 0, cech_uroven: g?.uroven ?? 0, cech_papir: Boolean(g) && !g.cedule, cech_lov: Boolean(g?.lov) }; },
  /** Úkoly pro magickou mapu. Nic nemění, volá se často i mimo město. */
  ukoly(w) {
    const { run } = w, g = guildOf(run), U = data.ukoly, at = (den, m) => den * 1440 + m; if (!run) return [];
    if (!g) return [{ id: 'zaloz', druh: 'nabidka', nazev: U.zaloz[0], text: U.zaloz[1], place: 'trh', x: HOUSE.x }];
    const out = [{ id: 'mapa', druh: 'nabidka', nazev: U.mapa[0], text: U.mapa[1], place: 'trh', x: HOUSE.x }];
    if (g.lide.length < 1) out.unshift({ id: 'lavice', druh: 'nabidka', nazev: U.lavice[0], text: U.lavice[1], place: 'trh', x: BENCH.x });
    if (!g.cedule) out.push({ id: 'cedule', druh: 'nabidka', nazev: U.cedule[0], text: U.cedule[1], place: 'hradby', x: BOARD_AT.x });
    for (const j of huntsOf(run)) out.push({ id: j.id, druh: 'nabidka', nazev: j.nazev, text: put(U.kde, { kam: NODES[j.misto].name }), place: 'trh', x: HOUSE.x });     // zadává se v domě cechu, nit musí vést tam
    for (const t of g.venku) { const j = jobOf(t.job); if (j) out.push({ id: `vyprava-${t.job}`, druh: 'vyprava', nazev: j.nazev, text: put(U.vyprava, { kdo: t.lide.map(first).join(', ') }), place: j.misto ?? U.kam[j.obor] ?? 'plane', od: at(t.den, t.minuty ?? 480), do: at(t.navrat.den, t.navrat.minuty), lide: t.lide.map(first) }); }
    if (g.lov && g.lov.den === run.today.day) { const j = jobOf(g.lov.job); if (j) out.push({ id: 'lov', druh: 'ukol', nazev: j.nazev, text: put(U.lov, { kdo: g.lov.lide.map(first).join(', ') }), place: j.misto, lide: g.lov.lide.map(first) }); }
    return out;
  },
  tick(w) { for (const id of this.waiting) { const p = w.prop(seat(id)); if (p) this.artOf(id).tick(seated(p), {}); } },
  artOf(id) { return this.arts[id] ??= new MemberArt(id); },
  figure(easel, view, w) { const p = this.waiting.includes(view.kind) && w.prop(seat(view.kind)); if (!p) return false; this.artOf(view.kind).paint(easel, { ...seated(p), y: view.y }); return true; },
  leave() { this.waiting = []; },
};
/** Rovnou do domu cechu, bez zastávky na ulici: tudy se chodí z hrdinova domu. */
export const enterHall = w => cech.show(w, Hall, true);
const spotAt = (place, id) => CITY[place].spots.find(q => q.id === id), HOUSE = spotAt('trh', 'cech'), BENCH = spotAt('trh', 'lavice'), BOARD_AT = spotAt('hradby', 'cedule');
const seated = p => ({ x: p.px, y: p.py, vx: 0, vy: 0, facing: p.facing, anim: 'bench', stride: 0, t: 0, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 });
