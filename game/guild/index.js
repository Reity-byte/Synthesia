// Cech ve velkém městě: dům, lavice s lidmi a vývěska. Co smějí ostatní části, popisuje design/cech-rozhrani.md.
import data from '../../design/cech.json' with { type: 'json' };
import { MemberArt } from '../../art/guildfolk.js';
import { inflect } from '../work/place.js';
import { Hall, NAMES, VOICE } from './hall.js';
import { PEOPLE, benchOf, boardOf, catchUp, guildOf, hire, takeFromBoard } from './rules.js';
import { benchNodes } from './talk.js';

export { companion } from './companion.js';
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
    if (door) { w.add({ id: 'cech', kind: 'dvere', type: 'spot', x: door.x, y: door.y, text: guildOf(w.run)?.jmeno ?? 'Dům převozníků' }); w.mark({ id: 'dum', x: door.x, label: guildOf(w.run)?.jmeno ?? 'Dům převozníků', icon: 'dum' }); }
    if (board) w.add({ id: 'cedule', kind: 'cedule', type: 'spot', x: board.x, y: board.y, text: 'Vývěska žoldnéřů' });
    if (bench) { w.add({ id: 'lavice', kind: 'lavice', type: 'spot', x: (bench.mista?.[0] ?? bench.x) - 26, y: bench.y, text: 'Podívat se' }); this.sitOf(w, bench); }
  },
  sitOf(w, bench) { const spots = bench.mista ?? [-24, -8, 8, 24].map(d => bench.x + d); benchOf(w.run).slice(0, spots.length).forEach((id, i) => { this.waiting.push(id); w.add({ id: seat(id), kind: id, x: spots[i], y: bench.y, facing: i % 2 ? -1 : 1, anim: 'bench', text: PEOPLE[id].jmeno }); }); },
  use(w, p) {
    if (p.id === 'cech') { const hall = new Hall({ game: w.game, ui: w.story.ui, story: w.story, sound: (n, o) => w.story.sound(n, o), stage: w.story.hooks.stage?.(), done: () => hall.done() }); hall.where = 'cech'; return w.open(hall); }     // done doplní příběh při otevření
    if (p.id === 'lavice') return w.say('hrdina', this.waiting.length ? data.hlasky.lavice : data.hlasky.lavice_prazdna, 2.8);
    if (p.id === 'cedule') return this.boardOf(w);
    if (p.id.startsWith('cech_ceka_')) { this.who = p.kind; load(benchNodes(w.run, p.kind)); w.talk(START); }
  },
  boardOf(w) {
    const g = guildOf(w.run); if (!g) return w.talk('cech.cedule.nic'); if (g.cedule) return w.talk('cech.cedule.prazdna'); catchUp(w.run);
    Object.assign(live[BOARD], { radky: [{ kdo: 'cedule', text: data.cedule_vyber.text }], volby: [...boardOf(w.run).map(j => ({ text: `${j.nazev}: ${inflect(j.plat)}, ${data.deska.nebezpeci[j.nebezpeci]}.`, do: `@cech_papir_${j.id}` })), { text: data.cedule_vyber.nic, do: '@cech_nic' }] }); w.talk(BOARD);
  },
  go(w, id) {
    const [, what, arg] = id.match(/^@cech_([a-z]+)_?(\w*)$/) ?? []; if (!what) return false;
    if (what === 'papir' && takeFromBoard(w.run, arg)) { w.sound('ui.page'); w.game.save(); w.talk('cech.cedule.vzato'); return true; }
    if (what === 'najmi' && hire(w.run, arg)) { w.sound('world.coin.spend'); w.game.save(); load({ prijat: benchNodes(w.run, arg).prijat }); w.talk('cech.lavice.prijat'); w.remove(seat(arg)); this.waiting = this.waiting.filter(q => q !== arg); return true; }
    w.story.free(); return true;
  },
  vars(w) { const g = guildOf(w.run); return { cech_ma: Boolean(g), cech_lidi: g?.lide.length ?? 0, cech_uroven: g?.uroven ?? 0 }; },
  tick(w) { for (const id of this.waiting) { const p = w.prop(seat(id)); if (p) this.artOf(id).tick(seated(p), {}); } },
  artOf(id) { return this.arts[id] ??= new MemberArt(id); },
  figure(easel, view, w) { const p = this.waiting.includes(view.kind) && w.prop(seat(view.kind)); if (!p) return false; this.artOf(view.kind).paint(easel, { ...seated(p), y: view.y }); return true; },
  leave() { this.waiting = []; },
};
const seated = p => ({ x: p.px, y: p.py, vx: 0, vy: 0, facing: p.facing, anim: 'bench', stride: 0, t: 0, onGround: true, phase: null, progress: 0, squash: 1, flash: 0, charge: 0, flinch: 0 });
