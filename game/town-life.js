// Život města z pohledu příběhu: kdo je kdy na ulici, co kdo řekne a co hrdina cestou zaslechne. Texty jsou v design/mestecko.json.
import { FOLK } from '../art/scenes/town.js';
import { moodAt } from '../art/scenes/sky.js';
import { citizen, isAbout } from './levels.js';
import { parseLevel } from '../core/src/level.js';
import { check } from '../ui/src/dialogue.js';
import { SYSTEMS } from './wilds/systems.js';
import { nickname } from './growth.js';
import { pledgeVars } from './work/pledges.js';

const MINE = new Set(SYSTEMS.flatMap(s => Object.keys(s.dialogy ?? {})));
const values = run => ({ prezdivka: nickname(run), navraty: run.deaths, grose: run.today.coins });
const put = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
/** Doplní do rozhovorů přezdívku a čísla. */
export function fill(nodes, run, more) {
  const v = { ...values(run), ...more };
  return Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, /^(mesto|lapka|vyzva)\./.test(id) || MINE.has(id) ? { ...n, radky: n.radky.map(r => ({ ...r, text: put(r.text, v) })), ...(n.volby ? { volby: n.volby.map(o => ({ ...o, text: put(o.text, v) })) } : {}) } : n]));
}
const partOfDay = minutes => ({ noc: 'noc', soumrak: 'vecer' })[moodAt(minutes)] ?? 'den';
/** Každý třetí den dopoledne prší. Den se opakuje stejně, proto o počasí rozhoduje jen číslo dne. */
export const rainAt = (day, minutes) => day % 3 === 0 && minutes < 760 ? 1 : 0;

export class TownLife {
  constructor(story, data) { this.story = story; this.data = data; this.reset(); }
  reset() { this.heard = new Set(); this.queue = null; this.wait = 1.2; this.kids = false; this.places = {}; this.clock = 0; }

  vars() {
    const { today } = this.story.run, f = today.flags;
    return { den: today.day, osud: f.zvon_osud ?? '', cas: partOfDay(today.minutes), deti: this.kids, povest: f.povest, runda: f.runda, stary: f.stary, ...pledgeVars(this.story.run) };
  }
  talkOf(id) { return `mesto.${id}`; }
  board() { return `mesto.vyveska.${(this.story.run.today.day + 1) % 3}`; }
  touched(id) { this.story.hooks.townTouch?.(id); }

  update(dt) {
    const { story } = this, { game } = story, { today } = game.run, { x, y } = game.player;
    if ((this.clock -= dt) <= 0) { this.clock = 1; this.#shifts(today.minutes); }
    if (this.queue) return this.#speak(dt);
    if ((this.wait -= dt) > 0 || story.barkState) return;
    const vars = story.vars(), near = this.data.slyset.find(s => !this.heard.has(s.id) && check(s.kdyz, vars) && (s.id === 'deti' || Math.abs(s.x - x) < (s.blizko ?? 80)) && (s.id !== 'strecha' || y < 180));
    if (!near) return;
    this.heard.add(near.id); this.queue = near.radky.map(r => ({ ...r, text: put(r.text, values(game.run)) })); this.places = near.kde ?? {};
    this.at = near.id === 'deti' ? null : near.x; this.pause = 0;
  }
  #speak(dt) {
    const { story } = this;
    if (this.at !== null && Math.abs(story.game.player.x - this.at) > 260) { this.queue = null; this.wait = 2; if (story.barkState?.town) story.barkState = null; return; } // odešel, neposlouchá
    if (story.barkState || (this.pause -= dt) > 0) return;
    const line = this.queue.shift();
    if (!line) { this.queue = null; this.wait = 4; return; }
    story.bark(line.kdo, line.text, line.s); story.barkState.town = true; this.pause = line.s + .25;
  }
  /** Trh končí za soumraku, muzikant přichází odpoledne. Nikdo se neobjeví ani nezmizí před očima. */
  #shifts(minutes) {
    const { game } = this.story;
    for (const f of FOLK) {
      const here = game.props.some(p => p.id === f.id), due = isAbout(f, minutes);
      if (here === due || Math.abs(f.x - game.player.x) < 330) continue;
      if (due) game.props.push(...parseLevel({ ...EMPTY, entities: [...EMPTY.entities, citizen(f)] }).entities.filter(e => e.id === f.id));
      else game.props = game.props.filter(p => p.id !== f.id);
    }
  }
}
const EMPTY = { id: 'prazdno', rows: ['.'], entities: [{ type: 'player', x: 0, y: 0 }] };
