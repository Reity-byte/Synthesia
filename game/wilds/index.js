// Venek: chození mezi místy, papírová mapa, cíl a zapojení systémů (lov, těžba, nestvůry...). Pravidla jednotlivých systémů tu nejsou.
import { LAST_MINUTE } from '../../core/src/save.js';
import { parseLevel } from '../../core/src/level.js';
import { Enemy } from '../../core/src/enemy.js';
import { moodAt } from '../../art/scenes/sky.js';
import { TOWN } from '../../art/scenes/town.js';
import texts from '../../design/venek.json' with { type: 'json' };
import mesto from '../../design/velke-mesto.json' with { type: 'json' };
import sberne from '../../design/sber.json' with { type: 'json' };
import { inflect } from '../work/place.js';
import { inForm } from '../../art/look.js';
import { town } from '../levels.js';
import { wildLevel } from './levels.js';
import { HOMELAND, NODES, PLACES, SITES, WICKET, arrival, exitX, wayTo } from './places.js';
import { CITY } from '../city/places.js';
import { SYSTEMS } from './systems.js';
import { questsOf } from '../quests.js';
import { MATERIALS } from '../items/bag.js';
import sber from '../../design/sber.json' with { type: 'json' };

const NEAR_MARK = 90;
const findName = id => (MATERIALS[id]?.nazev ?? sber.zver[id]?.nazev)?.toLowerCase();
const hash = text => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
function seeded(seed) { return () => { let t = seed = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Místa ve městě, kam si jde dát cíl od začátku: hrdina je zná. */
const TOWN_MARKS = texts.mesto.map(([id, x, label, icon]) => ({ id, x: x ?? TOWN[id], label, icon, place: 'mestecko', known: true }));

export class Wilds {
  constructor(story, systems = SYSTEMS) {
    this.story = story; this.systems = systems; this.place = null; this.hero = null; this.fresh = null; this.arrived = 0;
    this.worlds = new Map(systems.map(s => [s, this.#world(s)]));
    story.game.bus.on('stezka', e => this.#door(e.prop));
    story.game.bus.on('venek', e => { const p = this.prop(e.prop), s = p && systems.find(q => q.id === p.system); s?.use?.(this.worlds.get(s), p); });
  }
  get game() { return this.story.game; }
  get run() { return this.story.run; }
  get flags() { return this.run.today.flags; }
  get here() { const { id } = this.game.level; return this.place?.id ?? (id.startsWith('ohrada') ? 'ohrada' : id in NODES ? id : null); }
  prop(id) { return this.game.props.find(p => p.id === id); }

  // --- mapa -----------------------------------------------------------------
  /** Co hrdina ví, přežije smrt. Papír ne: ten mu Kubát ráno dá znovu. */
  get map() { const { keep } = this.run; return keep.mapa ??= { seen: [], marks: {}, goal: null }; }
  get hasPaper() { return Boolean(this.run && this.flags.papir); }
  marks() { return [...TOWN_MARKS, ...Object.values(this.map.marks)]; }
  setGoal(goal) { this.map.goal = goal && { place: goal.place, x: goal.x ?? null, y: goal.y ?? undefined, label: goal.label ?? NODES[goal.place].name, id: goal.id ?? null }; this.game.save(); }
  open(exit) { if (exit.strazce) return Boolean(this.run.keep.strazci?.[exit.strazce]); return exit.id === 'dira' ? Boolean(this.flags.dira) : exit.id !== 'velke-mesto' || Boolean(this.flags.propustka); }
  /** Systémy, které na tomhle místě žijí: do města patří jen ty s mesto: true, vsude: true jde s hrdinou kamkoli. */
  get active() { return this.systems.filter(s => s.vsude || Boolean(s.mesto) === Boolean(this.place?.city)); }
  /** Kam má nit ukazovat tady a teď: { x, y?, here }, nebo null. */
  lead() {
    const goal = this.hasPaper && this.map.goal, { here } = this;
    if (!goal || !here) return null;
    if (goal.place === here) return this.#via({ x: goal.x ?? NODES[here].width / 2, here: true, y: goal.y });
    const e = wayTo(here, goal.place, exit => this.open(exit)); return e && this.#via({ x: exitX(NODES[here], e), y: e.y, side: e.side ?? 0, here: false });
  }
  /** Cíl v jiné chodbě: nejdřív ke komínu, kterým se tam leze. */
  #via(to) {
    const p = this.game.player, { sachty } = this.place ?? {}; if (!sachty?.length || to.y === undefined || Math.abs(to.y - p.y) < 90) return to;
    const k = Math.floor((p.y + 48) / 272) - (to.y < p.y ? 1 : 0), way = sachty.filter(s => (s[2] ?? 0) === k), [a, b] = (way.length ? way : sachty).reduce((m, s) => Math.abs((s[0] + s[1]) / 2 - p.x) < Math.abs((m[0] + m[1]) / 2 - p.x) ? s : m); return { x: (a + b) / 2, y: to.y, here: false };
  }
  /**
   * Podklady pro obrazovku mapy (ui/src/map.js). Papír má dvě strany: líc je krajina, rub velké město. Dolní Brod leží na obou.
   * Patra dolů (dul, patro) nejsou samostatná místa na papíře: visí u svého vchodu jako `patra`.
   */
  sheet(rub = this.place?.id in CITY) {
    const { map, here, run } = this, p = this.game.player, on = id => id === 'mestecko' || rub === (id in CITY), floor = n => n?.patro > 1, door = n => floor(n) ? Object.values(NODES).find(q => q.dul === n.dul && q.patro === 1)?.id : n?.id, seen = id => id in HOMELAND || map.seen.includes(id);
    const t = { ...texts.mapa, ...mesto.mapa }, say = s => inForm(s, run.keep.look?.form), nodes = Object.values(NODES).filter(n => on(n.id) && !floor(n) && !n.hidden), at = n => rub && n.id === 'mestecko' ? mesto.brod : n.map;
    const about = n => ({ id: n.id, name: n.name, seen: seen(n.id), text: texts.popisky[n.id] ?? mesto.popisky[n.id] ?? n.popis ?? '', nebezpeci: n.nebezpeci ?? 0, nalezy: (n.nalezy ?? []).map(findName).filter(Boolean) });
    const places = nodes.filter(n => seen(n.id) || n.exits.some(e => on(e.to) && this.open(e) && seen(e.to))).map(n => ({ ...about(n), map: at(n), biome: n.biome ?? 'mesto', ...(n.dul ? { dul: n.dul, patra: this.#floors(n, seen, about) } : {}) }));
    const ids = new Set(places.map(q => q.id)), paths = [], links = [], start = ids.has(door(NODES[here])) ? here : 'mestecko';
    for (const n of nodes) for (const e of n.exits) { if (!on(e.to) || floor(NODES[e.to])) continue; links.push([at(n), at(NODES[e.to])]); if (ids.has(n.id) && ids.has(e.to) && (seen(n.id) || seen(e.to)) && this.open(e) && !paths.some(q => q.a === e.to && q.b === n.id || q.a === n.id && q.b === e.to)) paths.push({ a: n.id, b: e.to }); }
    const known = map.drawn ?? Object.keys(HOMELAND); map.drawn = [...new Set([...known, ...places.filter(q => q.seen).map(q => q.id)])];
    const other = rub || Boolean(this.flags.propustka) || map.seen.some(id => id in CITY), goal = map.goal && ids.has(door(NODES[map.goal.place])) ? map.goal : null;
    return { here: { place: start, k: start === here ? Math.max(0, Math.min(1, p.x / (NODES[here].width || 1))) : 1 }, goal, rub, flip: other ? rub ? t.lic : t.rub : null, places, paths, links, known, icons: this.icons,
      land: nodes.map(n => ({ id: n.id, map: at(n), biome: n.id === 'ohrada' ? 'louka' : n.biome ?? 'mesto', dul: n.dul })), jmena: Object.fromEntries(Object.values(NODES).map(n => [n.id, n.name])),
      ukoly: this.hasMagicMap ? questsOf(this.story) : null, ted: run.today.day * 1440 + run.today.minutes,
      marks: this.marks().filter(m => ids.has(m.place) && seen(m.place) && !(rub && m.place === 'mestecko')), text: { ...t, prazdno: say(t.prazdno) } };
  }
  /** Patra pod vchodem, která hrdina viděl, a první další, do kterého se odsud dá sejít. */
  #floors(n, seen, about) {
    const all = Object.values(NODES).filter(q => q.dul === n.dul && q.patro > 1).sort((a, b) => a.patro - b.patro), last = all.findLastIndex(q => seen(q.id));
    return seen(n.id) ? all.slice(0, last + 2).map(q => ({ ...about(q), patro: q.patro })) : [];
  }
  /** Papír, na který kreslí kámen nebo Siena: ukazuje i úkoly. */
  get hasMagicMap() { return Boolean(this.hasPaper && this.flags.magicka_mapa); }
  #mark(system, m) {
    const id = `${system.znacky ?? system.id}.${m.id}`, place = m.place ?? this.place?.id, old = this.map.marks[id];
    this.map.marks[id] = { ...m, id, place, icon: typeof m.icon === 'string' ? m.icon : m.id, known: Boolean(old?.known || (m.known ?? true)) };
    if (typeof m.icon === 'function') this.icons.set(m.id, m.icon);
  }
  icons = new Map();

  // --- cesty ----------------------------------------------------------------
  /** Přenese hrdinu na jiné místo. x bez udání = kde ústí cesta odsud. */
  go(id, x) {
    const { story } = this, from = this.here, at = x === undefined ? arrival(id, from) : { x };
    story.hold(); story.sound('world.door');
    story.hooks.fade(() => {
      this.game.loadLevel(id === 'mestecko' ? town({ start: at.x, minutes: this.run.today.minutes }) : wildLevel(id, at));
      if (at.facing) this.game.player.facing = at.facing;
      story.barkState = null; story.applyMods(); this.#where(id, at); story.free(); this.sync(); this.game.save();
    });
  }
  #where(id, at) { if (id in SITES) this.flags.venek = { place: id, x: at.x, y: at.y }; else delete this.flags.venek; }
  /** Pokračování uložené hry venku. Vrací level, nebo null, když hrdina venku nebyl. */
  resumeLevel() { const at = this.flags.venek; return at && at.place in SITES ? wildLevel(at.place, at) : null; }
  #door(id) {
    if (!this.story.playing) return;
    if (id === 'branka') return this.hasPaper ? this.go('plane') : this.story.talk('mesto.kubat.ven');
    if (id === 'velke-mesto') return !this.flags.propustka ? this.story.talk('mesto.kubat') : this.flags.vpusten ? this.go('hradby') : this.story.talk('mesto.kubat.podpis');
    const e = this.place?.exits.find(q => `cesta-${q.id}` === id); if (!e) return;
    if (e.id === 'dira' && this.place.id === 'doupe') this.flags.dira = true;
    if (this.place.patro || SITES[e.to]?.patro) this.story.sound(this.open(e) ? 'dul.zebrik' : 'dul.brana');
    if (!this.open(e)) return this.story.bark('hrdina', e.strazce ? sberne.hlasky.zamceno : texts.hlasky.dira, 2.6);
    this.go(e.to);
  }

  // --- život na místě -------------------------------------------------------
  /** Jádro staví svět znovu při načtení, smrti i omráčení. Pozná se to podle nového hrdiny. */
  sync() {
    const { player, level } = this.game; if (this.hero === player) return;
    if (this.place) for (const s of this.active) s.leave?.(this.worlds.get(s));
    this.hero = player; this.place = level.wild ? SITES[level.place] : null; this.arrived = 0;
    if (!this.place || !this.run) return;
    for (const s of this.active) { const w = this.worlds.get(s); w.reseed(); s.enter?.(w); }
    if (!this.place.hidden && !this.map.seen.includes(this.place.id)) { this.map.seen.push(this.place.id); this.fresh = this.place.id; }
    this.game.save();
  }
  update(dt) {
    const { game, place } = this, { player: p } = game;
    if (!place) return;
    this.arrived += dt; this.#where(place.id, { x: Math.round(p.x), y: place.height ? Math.round(p.y) : undefined });
    if (this.fresh === this.place.id && this.arrived > 1.2 && !game.nearestFoe() && !this.story.hooks.titled?.()) { this.fresh = null; this.story.sound('ui.page'); this.story.hooks.discover?.(place); }
    for (const m of Object.values(this.map.marks)) if (!m.known && m.place === place.id && Math.abs(m.x - p.x) < NEAR_MARK) { m.known = true; this.story.sound('ui.page'); }
    this.#follow(p);
    if (!place.terrain) return this.#edges(p) || this.#tick(dt);
    for (const q of game.props) if (q.goal !== undefined && !q.flying) q.py = game.level.ground(q.px);
    this.#edges(p) || this.#tick(dt);
  }
  #tick(dt) { for (const s of this.active) s.update?.(this.worlds.get(s), dt); }
  /** Cíl splněný: nit uváže uzel a pustí. */
  #follow(p) {
    const goal = this.lead(), whole = this.map.goal && this.map.goal.x === null; if (whole && goal?.here && (!this.place || this.arrived > 1.6) && !this.game.nearestFoe()) { this.story.hooks.knot?.(p.x, p.y); this.story.sound('fate.choose'); return this.setGoal(null); }   // cílem je celé místo: stačí dojít
    if (whole || !goal?.here || Math.abs(goal.x - p.x) > 16 || goal.y !== undefined && Math.abs(goal.y - p.y) > 60) return;
    this.story.hooks.knot?.(goal.x, p.y); this.story.sound('fate.choose'); this.setGoal(null);
  }
  /** Cíl se plní i ve městě a v Ohradě. */
  follow() { if (this.hasPaper) this.#follow(this.game.player); }
  #edges(p) {
    if (p.dead) return false;
    const e = this.place.exits.find(q => q.side && (q.side < 0 ? p.x < 12 && p.vx <= 0 : p.x > this.place.width - 12 && p.vx >= 0) && (q.y === undefined || Math.abs(q.y - p.y) < 60));
    if (!e || this.arrived < .4) return false;
    this.go(e.to); return true;
  }
  /** Stisk klávesy: systém, který vrátí true, si ho nechá a hrdina ho nedostane. */
  input(action, down) { return Boolean(this.place && (this.story.playing || !down) && this.eachHere((s, w) => s.input?.(w, action, down))); }
  /** Kam míří myš ve světě, nebo null. */
  aim = null;
  tick() { if (this.place) for (const s of this.active) s.tick?.(this.worlds.get(s)); }

  // --- rozhovory a souboje --------------------------------------------------
  each(fn) { if (!this.run) return null; for (const s of this.systems) { const r = fn(s, this.worlds.get(s)); if (r) return r; } return null; }
  /** Jako each, ale jen systémy, které žijí tam, kde hrdina je. */
  eachHere(fn) { if (!this.run || !this.place) return null; for (const s of this.active) { const r = fn(s, this.worlds.get(s)); if (r) return r; } return null; }
  /** Kde v patře stojí koš. */
  stationOf(id) { return SITES[id].kos.x; }
  /** Kolik míst venku už je na papíře. Město si Kubát kreslit nenechává. */
  get drawn() { return this.map.seen.filter(id => id in PLACES); }
  vars() {
    const f = this.flags, seen = this.drawn, all = Object.keys(PLACES).length, shown = f.mapa_ukazano ?? 0;
    return Object.assign({ papir: Boolean(f.papir), mapa_n: seen.length, mapa_novych: Math.max(0, seen.length - shown), mapa_cela: seen.length >= all, razitko: Boolean(f.razitko), propustka: f.propustka ?? '', magicka_mapa: Boolean(f.magicka_mapa) }, ...this.systems.map(s => this.run && s.vars?.(this.worlds.get(s)) || {}));
  }
  get #reward() { return Math.max(0, this.drawn.length - (this.flags.mapa_ukazano ?? 0)) * texts.odmena; }
  /** Čísla do textů. */
  numbers() { return Object.assign({ mapa_odmena: inflect(this.#reward) }, ...this.systems.map(s => s.numbers?.(this.worlds.get(s)) ?? {})); }
  talkOf(id) { return this.each((s, w) => s.talkOf?.(w, id)); }
  /** Konec rozhovoru. Vrací true, když patřil sem. */
  end(id) {
    const { story, flags, run } = this;
    if (id === '@venek_papir') { flags.papir = true; this.game.save(); story.free(); story.later(.5, () => story.hooks.map?.()); return true; }
    if (id === '@venek_ukaz') { run.today.coins += this.#reward; flags.mapa_ukazano = this.drawn.length; if (this.vars().mapa_cela) flags.razitko = true; story.sound('world.coin.gain'); this.game.save(); story.free(); return true; }
    return Boolean(this.each((s, w) => s.go?.(w, id)));
  }
  won(who, by) { return Boolean(this.eachHere((s, w) => s.won?.(w, who, by))); }
  /** Hrdina leží venku. Vrací { level, talk }; bez vlastního přání systému ho někdo dovleče k bráně. */
  lost(by) {
    if (!this.place) return null;
    const own = this.eachHere((s, w) => s.lost?.(w, by)) ?? {}, { today } = this.run, id = own.place ?? (this.place.hand ? 'zapesti' : this.place.city ? 'hradby' : 'mestecko'), x = own.x ?? (id === 'hradby' ? CITY.hradby.spots.find(s => s.id === 'straznice').x : null) ?? (id === 'mestecko' ? WICKET - 40 : arrival(id).x);
    today.minutes = Math.min(LAST_MINUTE, today.minutes + 60); this.#where(id, { x });
    return { level: parseLevel(id === 'mestecko' ? town({ start: x, minutes: today.minutes }) : wildLevel(id, { x })), talk: own.talk ?? null };
  }

  // --- co dostane systém ----------------------------------------------------
  #world(system) {
    const wilds = this, { story } = this; let random = seeded(1);
    const box = (root, name) => { const all = root[`venek_${name}`] ??= {}; return all[system.id] ??= {}; };
    return {
      get id() { return wilds.place?.id ?? null; }, get place() { return wilds.place; }, get game() { return story.game; }, get story() { return story; }, get run() { return wilds.run; },
      get day() { return wilds.run.today.day; }, get minutes() { return wilds.run.today.minutes; }, get mood() { return moodAt(wilds.run.today.minutes); },
      reseed() { random = seeded(hash(`${wilds.run.today.day}|${wilds.place?.id}|${system.id}`)); },
      random: () => random(), ground: x => story.game.level.ground(x),
      spots: kind => (wilds.place?.spots ?? []).filter(s => s.kind === kind).map(s => ({ ...s, y: s.y ?? story.game.level.ground(s.x) })),
      at: id => { const s = wilds.place?.spots.find(q => q.id === id); return s ? { ...s, y: s.y ?? story.game.level.ground(s.x) } : null; },
      get pass() { return wilds.flags.propustka ?? null; }, sleep: (place, x) => story.sleepAt(place, x),
      visible: (x, margin = 20) => Math.abs(x - story.game.camera.x) < 240 + margin,
      add({ x, y, text, type = 'npc', ...more }) {
        const p = { facing: 1, anim: 'idle', stride: 0, ...more, type, system: system.id, x, px: x, py: y ?? story.game.level.ground(x), ...(text ? { use: { text, event: more.event ?? 'venek', hold: more.hold } } : {}) };
        story.game.props = [...story.game.props.filter(q => q.id !== p.id), p]; return p;
      },
      remove(id) { story.game.props = story.game.props.filter(p => p.id !== id); },
      prop: id => wilds.prop(id),
      enemy({ id, kind, x, y, range }) {
        const { game } = story; if (game.run.today.defeated.includes(id)) return null;
        const e = new Enemy(game, { id, kind, px: x, py: y ?? game.level.ground(x) }); e.system = system.id;
        if (range) e.zone = { id: `kolem-${id}`, left: range[0], right: range[1], top: 0, bottom: 9999, closed: false, lockCamera: false };
        game.enemies.push(e); game.actors = [game.player, ...game.enemies]; return e;
      },
      /** Dnešek: ráno se smaže. */
      get today() { const f = wilds.flags; if (f.venek_den !== wilds.run.today.day) { f.venek_den = wilds.run.today.day; f.venek_dnes = {}; } return box(f, 'dnes'); },
      get memo() { return box(wilds.flags, 'memo'); },
      get keep() { return box(wilds.run.keep, 'keep'); },
      say: (who, text, seconds = 2.4) => story.bark(who, text, seconds), talk: id => story.talk(id), sound: (name, x) => story.sound(name, x === undefined ? undefined : { x }),
      get aim() { return wilds.aim; }, open: (activity, now) => story.openActivity(activity, now), go: (id, x) => wilds.go(id, x),
      mark: m => wilds.#mark(system, m), unmark: id => { delete wilds.map.marks[`${system.znacky ?? system.id}.${id}`]; },
    };
  }
}
