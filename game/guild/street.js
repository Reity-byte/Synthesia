// Cizí cechy ve městě: kdo za ně mluví, kde mají prapor, souboje na ulici a řeči jejich lidí. Pravidla rivals.js, texty design/cechy.json.
import data from '../../design/cechy.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { C } from '../../art/palette.js';
import { paintFoe } from '../../art/cast.js';
import { street } from '../../art/scenes/city/davy.js';
import { bannerPix } from '../../art/rivals.js';
import { inflect } from '../work/place.js';
import { DUEL, HELP, IDS, RIVALS, bond, canDuel, canHelp, hireHelp, ladder, nudge } from './rivals.js';
import { addFame, guildOf } from './rules.js';

const WHO = Object.fromEntries(IDS.map(id => [RIVALS[id].zastup.id, id])), V = data.volby, Z = data.zebricek, called = new Set(), RANGE = 210;
for (const id of IDS) { const z = RIVALS[id].zastup; ENEMIES[z.id] ??= { ...ENEMIES[z.telo], name: z.jmeno, coins: 0, defeat: 'knockout', hp: z.hp, poise: z.poise, think: z.telo === 'jira' ? [.35, .75] : [.25, .55], ...(z.telo === 'vrana' ? { hops: false } : {}) }; }

const say = (who, ...texts) => texts.map(text => ({ kdo: who, text }));
const nodes = Object.fromEntries(IDS.flatMap(id => {
  const r = RIVALS[id], who = r.zastup.id, p = `cechy.${id}`, end = '@cechy_nic', menu = [{ text: V.kdo, do: `${p}.kdo` }, { text: V.jak, do: `@cechy_jak_${id}` }, { text: V.boj, do: `${p}.vyzva`, kdyz: `cechy_boj_${id}` }, { text: V.pomoc.replace('{cena}', inflect(HELP.cena)), do: `@cechy_pomoc_${id}`, kdyz: `cechy_pomoc_${id}` }, { text: V.nic, do: end }];
  return [[p, { radky: say(who, r.uvod), volby: menu }], [`${p}.kdo`, { radky: say(who, ...r.kdo), volby: menu.slice(1) }], [`${p}.jak`, { radky: [], volby: menu.filter((_, i) => i !== 1) }], [`${p}.vyzva`, { radky: say(who, r.vyzva), do: `@cechy_souboj_${id}` }], [`${p}.vyhra`, { radky: say(who, r.vyhra), do: end }], [`${p}.ko`, { radky: say(who, r.ko), do: end }], [`${p}.pomoc`, { radky: say(who, r.pomoc), do: end }]];
}));
/** Žebříček slovy toho, koho se hrdina ptá. */
function standing(run, id) {
  const rows = ladder(run), n = rows.findIndex(r => r.id === id) + 1, my = rows.findIndex(r => r.my) + 1, line = i => Z.radek.replace('{n}', i + 1).replace('{jmeno}', rows[i].jmeno).replace('{t}', rows[i].trida);
  return [[n - 2, n - 1, n].filter(i => rows[i]).map(line).join('. ') + '.', !my ? Z.bez : my < n ? Z.my_nad : Z.my_pod.replace('{n}', my).replace('{m}', n)];
}
const clear = w => { const { game } = w; game.enemies = game.enemies.filter(e => !(e.kind in WHO)); game.actors = [game.player, ...game.enemies]; };

export const cechy = {
  id: 'cechy', mesto: true, dialogy: nodes, jmena: Object.fromEntries(IDS.map(id => [RIVALS[id].zastup.id, RIVALS[id].zastup.jmeno])), hlasy: Object.fromEntries(IDS.flatMap((id, i) => [[RIVALS[id].zastup.id, RIVALS[id].zastup.hlas], [`cech_${id}`, [RIVALS[id].zastup.hlas[0], 1.35 - i * .06]]])), vyska: Object.fromEntries(IDS.map(id => [RIVALS[id].zastup.id, RIVALS[id].zastup.vyska])),
  fight: null, t: 0,
  enter(w) { this.fight = null; this.wait = 6; for (const id of IDS) if (RIVALS[id].sidlo[0] === w.id) { this.stand(w, id); w.mark({ id, x: RIVALS[id].sidlo[1], label: RIVALS[id].jmeno, icon: 'hvezda' }); } },
  leave() { this.fight = this.speaker = null; },
  stand(w, id, x = RIVALS[id].zastup.x) { const z = RIVALS[id].zastup; w.remove(z.id); w.add({ id: z.id, kind: z.id, x, facing: -1, text: 'Promluvit' }); },
  update(w, dt) {
    const p = w.game.player; for (const [who, id] of Object.entries(WHO)) { const q = w.prop(who); if (!q) continue; if (Math.abs(p.x - q.px) < 150) q.facing = Math.sign(p.x - q.px) || q.facing; const key = `${w.day}.${who}`; if (!called.has(key) && Math.abs(p.x - q.px) < 100 && !w.story.barkState && !w.game.nearestFoe()) { called.add(key); w.say(who, RIVALS[id].volani, 3); } }
    this.mumble(w, dt);
  },
  /** Člen cizího cechu si cestou něco řekne; každá věta zazní jednou za den. */
  mumble(w, dt) {
    if (this.speaker && !w.story.barkState) this.speaker = null; if ((this.wait -= dt) > 0 || w.story.barkState || w.game.nearestFoe() || street.id !== w.id) return;
    const p = w.game.player, f = street.folk.find(q => q.kind.startsWith('cech_') && Math.abs(q.x - p.x) < 70); if (!f) return; const id = f.kind.slice(5), n = data.ulice[id]?.findIndex((_, i) => !called.has(`${w.day}.${id}.${i}`)) ?? -1; if (n < 0) return;
    called.add(`${w.day}.${id}.${n}`); this.speaker = f; this.wait = 14; w.say(f.kind, data.ulice[id][n], 3.2);
  },
  voices() { return this.speaker ? { [this.speaker.kind]: [this.speaker.x, 184] } : {}; },
  use(w, p) { if (p.id in WHO) w.talk(`cechy.${WHO[p.id]}`); },
  talkOf: (w, id) => id in WHO ? `cechy.${WHO[id]}` : null,
  vars(w) { return Object.fromEntries(IDS.flatMap(id => [[`cechy_boj_${id}`, canDuel(w.run, id)], [`cechy_pomoc_${id}`, canHelp(w.run, id) && w.run.today.coins >= HELP.cena]])); },
  go(w, name) {
    const [, what, id] = name.match(/^@cechy_([a-z]+)_?(\w*)$/) ?? []; if (!what) return false; const { story } = w;
    if (what === 'jak') { nodes[`cechy.${id}.jak`].radky = say(RIVALS[id].zastup.id, ...standing(w.run, id)); w.talk(`cechy.${id}.jak`); return true; }
    if (what === 'pomoc' && hireHelp(w.run, id)) { w.sound('world.coin.spend'); w.game.save(); w.talk(`cechy.${id}.pomoc`); return true; }
    story.free(); if (what === 'souboj' && canDuel(w.run, id)) this.duel(w, id); return true;
  },
  duel(w, id) {
    const z = RIVALS[id].zastup, x = w.prop(z.id)?.px ?? z.x; w.remove(z.id); bond(w.run, id).boj = w.day; const range = [Math.max(30, x - RANGE), Math.min(w.place.width - 30, x + RANGE)], e = w.enemy({ id: `${z.id}.den-${w.day}`, kind: z.id, x, range }); if (!e) return this.stand(w, id);
    e.zone.closed = e.zone.lockCamera = true; e.think = 1; e.fought = true; e.facing = Math.sign(w.game.player.x - x) || -1; this.fight = { id, who: e.id }; w.game.save();
  },
  won(w, who) {
    if (!this.fight || who !== this.fight.who) return false; const { id } = this.fight, { story, game } = w; story.settling = true; nudge(w.run, id, { posun: -2, vztah: 1 }); addFame(w.run, DUEL.jmeno); if (!guildOf(w.run)) w.run.today.coins += DUEL.grose; story.reward(DUEL.xp + RIVALS[id].zaklad / 4 | 0, 2.2);
    story.later(1.5, () => { story.settling = false; if (this.fight?.who !== who) return; this.fight = null; const at = game.enemies.find(e => e.id === who)?.x; clear(w); this.stand(w, id, at); story.calm(); game.save(); w.talk(`cechy.${id}.vyhra`); }); return true;
  },
  lost(w, by) { const id = WHO[String(by).split('.')[0]]; if (!id) return null; this.fight = null; return { talk: `cechy.${id}.ko`, place: RIVALS[id].sidlo[0], x: RIVALS[id].zastup.x - 40 }; },
  tick() { this.t += 1 / 60; },
  /** Prapor cechu na kůlu za zástupcem. */
  paint(easel, w, layer) { if (layer !== 'back') return; for (const id of IDS) { const [place, x] = RIVALS[id].sidlo; if (place !== w.id || !w.visible(x, 40)) continue; const X = Math.round(easel.wx(x)), y = 224; easel.box(X - 1, y - 74, 3, 74, C.W1, 1); easel.box(X - 1, y - 74, 1, 74, C.W4, 1); easel.box(X - 5, y - 3, 11, 4, C.W1, 1); easel.blit(bannerPix(id, this.t), X - 16, y - 72, { depth: 1 }); } },
  figure(easel, v, w) { if (!(v.kind in WHO)) return false; paintFoe(easel, { ...v, talking: w.story.barkState?.who === v.kind || v.anim === 'talk' || v.talking }); return true; },
};
