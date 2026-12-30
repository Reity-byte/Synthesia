// Lov, který vede hrdina: na místě čekají jeho lidé a to, kvůli čemu přišli. Bojuje se doopravdy, lidé jsou stejní druzi jako na cestách (companion.js).
import data from '../../design/lovy.json' with { type: 'json' };
import cech from '../../design/cech.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { MemberArt } from '../../art/guildfolk.js';
import { inflect } from '../work/place.js';
import { Mate } from './companion.js';
import { huntOf, nameOf } from './hunts.js';
import { PEOPLE, endLead, guildOf, member } from './rules.js';
import { put } from './talk.js';

const T = data.celo, H = cech.hlasky, ID = 'cech_lov', PROP = i => `cech_lovec_${i}`;
const now = w => { const q = guildOf(w.run)?.lov; return q && q.den === w.day ? q : null; }, here = w => { const q = now(w); return q?.misto === w.id ? q : null; };
const foes = w => w.game.enemies.filter(e => e.system === ID && !e.dead);

export const raid = {
  id: ID, jmena: {}, hlasy: {}, vyska: {}, mates: [],
  enter(w) {
    this.mates = []; const q = here(w); if (!q) return; const { game } = w, g = guildOf(w.run), job = huntOf(q.job); if (!job) return;
    q.lide.forEach((id, i) => {
      const m = member(g, id); if (!m || q.sedi.includes(id)) return; const mate = new Mate(game, id, m, { id: PROP(i), keep: 34 + i * 20 }); mate.art = new MemberArt(id); this.mates.push(mate); game.bodies.push(mate); w.add({ id: PROP(i), kind: id, x: mate.x, y: mate.y });
      mate.hurt = hp => { if (hp > 0) return w.say(id, H.druh_zasah[Math.floor(w.random() * H.druh_zasah.length)], 1.2); mate.out = true; mate.attack = null; mate.setState('free'); q.sedi.push(id); w.say(id, T.padl_druh, 2.4); };
    });
    const spots = w.spots('nepratele'), at = [...spots].sort((a, b) => Math.abs(b.x - game.player.x) - Math.abs(a.x - game.player.x))[0] ?? { x: w.place.width * .6 }, wide = [Math.max(40, (at.range?.[0] ?? at.x - 300) - 80), Math.min(w.place.width - 40, (at.range?.[1] ?? at.x + 300) + 80)];
    this.spot = at;        // tohle místo dnes patří lovu; ostatní nestvůry přijdou až po nás, uklidí je update
    const tough = 1 + .22 * q.lide.length + Math.max(0, job.narok - 6) * .06;
    for (let i = 0; i < job.kusu; i++) { const n = `${ID}.${job.radek}-${i}`; if (q.padlo.includes(n)) continue; const e = w.enemy({ id: n, kind: job.kind, x: Math.max(wide[0] + 20, Math.min(wide[1] - 20, at.x + (i - (job.kusu - 1) / 2) * 52)), y: at.y, range: wide }); if (!e) continue; e.hp = e.maxHp = Math.round(e.maxHp * tough); if (!i) { e.leader = true; e.hp = e.maxHp = Math.round(e.maxHp * 1.5); e.might = (e.might ?? 1) * 1.15; } }
    game.actors = [game.player, ...game.enemies]; w.mark({ id: 'lov', x: at.x, y: at.y, label: job.nazev, icon: 'lebka' }); if (w.run.keep.mapa) w.story.wilds.setGoal({ place: w.id, x: at.x, y: at.y, label: job.nazev });
    this.greet = this.mates.length ? 1.2 : 0;
  },
  update(w, dt) {
    if (this.spot) { const { game } = w, at = this.spot; this.spot = null; game.enemies = game.enemies.filter(e => e.system === ID || ENEMIES[e.kind]?.warden || Math.abs(e.x - at.x) > 240 || at.y !== undefined && Math.abs(e.y - at.y) > 80); game.actors = [game.player, ...game.enemies]; }
    if (this.over && !now(w)) { this.over = false; } if (!this.mates.length) return;
    this.mates.forEach(m => { const p = w.prop(m.id); if (p) { p.px = m.x; p.py = m.y; p.facing = m.facing; p.anim = m.anim; } });
    if (this.greet > 0 && (this.greet -= dt) <= 0) w.say(this.mates[0].who, T.start[Math.floor(w.random() * T.start.length)], 2.6);
  },
  tick(w) { if (w.game.hitstop <= 0) for (const m of this.mates) m.art.tick(look(m), {}); },
  figure(easel, view) { const m = this.mates.find(q => q.who === view.kind); if (!m) return false; m.art.paint(easel, look(m)); return true; },
  won(w, who) {
    if (!who.startsWith(`${ID}.`)) return false; const q = now(w); if (!q) return true; q.padlo.push(who); const left = foes(w).filter(e => e.id !== who).length, job = huntOf(q.job); w.story.reward(Math.round(6 + (ENEMIES[job.kind].hp ?? 100) / 8), 1.4);
    if (left) { w.game.save(); w.say('mysl', put(T.druhy, { n: left }), 1.4); return true; }
    const r = endLead(w.run, true); w.unmark('lov'); w.story.wilds.setGoal(null); this.over = true; w.sound('world.chime'); w.story.reward(Math.round(20 + job.narok * 9), 2.4);
    if (r.grose) w.sound('world.coin.gain'); const got = r.korist.map(([id, n]) => `${n}x ${nameOf(id)}`).join(', '); w.story.later(1.2, () => w.say('mysl', put(T.hotovo, { grose: `${inflect(r.grose)}.`, korist: got ? ` ${got}.` : '' }), 4.5));
    const m = this.mates.find(q => !q.out); if (m) w.story.later(6, () => { if (w.story.playing) w.say(m.who, PEOPLE[m.who].dobre, 2.8); }); w.game.save(); return true;
  },
  /** Hrdinu někdo srazil, ale nechal žít: lov končí a lidé jdou domů. */
  lost(w, by) { if (!String(by).startsWith(`${ID}.`)) return null; endLead(w.run, false); w.unmark('lov'); w.story.later(1.5, () => w.say('mysl', T.zahnan, 3)); return { place: 'plane' }; },
  leave() { this.mates = []; this.spot = null; },
};
const look = m => ({ ...m.view(1), weapon: m.out ? null : m.weapon, fight: !m.out && Boolean(m.foe), hit: m.attack?.hits ?? 1, power: 0, flinch: 0, landed: false });
