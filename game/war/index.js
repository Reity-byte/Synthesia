// Válka na východě: bojiště (systém valka) a město Dlaň (systém dlan). Pravidla jsou v rules.js, texty a čísla v design/valka.json,
// vojáci v core/data/war.js a art/soldiers.js, kresby v art/scenes/dlan/ a game/scenes/battlefield.js.
import data from '../../design/valka.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { LAST_MINUTE } from '../../core/src/save.js';
import { paintFolk } from '../../art/scenes/townsfolk.js';
import { paintBell, paintCarried, paintCrate, paintWounded } from '../../art/scenes/dlan/folk.js';
import { addMaterial } from '../items/bag.js';
import { inflect } from '../work/place.js';
import { battleWon, canEnd, cratePrice, endWar, knows, learnReason, N, pay, REASONS, rent, SIDES, suffix, other, warOf, waveOf } from './rules.js';
import { WAR } from '../scenes/battlefield.js';
import { EAST } from './places.js';

const H = data.hlasky, FRONT = [820, 1980], LINDEN = 1400, TENT = 2596, CAMP = { modra: ['siska', 430], seda: ['mour', 2330] };
/** Kdo kde ve městě stojí: [čtvrť, x, kam se dívá]. */
export const PEOPLE = { hrazna: ['zapesti', 584, 1], kyselo: ['zapesti', 662, -1], matej: ['prsty', 1290, -1] };
/** Kdo mluví za dveřmi. */
const DOORS = { lazaret: 'lazaret', nocleh: 'cara', radnice: 'belka', kram: 'dvojak', archiv: 'vrba', vyhled: 'vyhled' };
const OUTSIDE = { cara: ['dlan', 420], belka: ['dlan', 1024], dvojak: ['dlan', 1586], vrba: ['prsty', 500] };       // majitelé stojí před svými dveřmi
const FOLK = new Set([...Object.keys(PEOPLE), ...Object.keys(OUTSIDE), 'jalovec']);
const S = { fight: null, wait: 0, carry: null, gift: 0 };
const coins = (w, n) => { w.run.today.coins += n; w.sound(n < 0 ? 'world.coin.spend' : 'world.coin.gain'); };
const spend = (w, n) => { if (w.run.today.coins < n) return false; coins(w, -n); return true; };
const talkAbout = (w, id) => { w.run.today.flags.reci_mesto = { id, den: w.day }; };
const goal = (w, place, x, label) => w.story.wilds.setGoal({ place, x, label });
const clear = w => { const { game } = w; game.enemies = game.enemies.filter(e => !e.war); game.actors = [game.player, ...game.enemies]; };
const pass = (w, minutes) => { w.run.today.minutes = Math.min(LAST_MINUTE, w.run.today.minutes + minutes); };
const good = w => w.run.today.prace?.dobrych ?? 0;

function foe(w, kind, x, id) {
  const e = w.enemy({ id: `${kind}.valka-${warOf(w.run).dnes.pokus ?? 0}-${id}`, kind, x, range: FRONT }); if (!e) return null;
  const m = w.game.heroMods, up = r => 1 + Math.min(.8, Math.max(0, r - 1) * .5);           // kdo přijde silný, potká zkušenější vojáky
  e.hp = e.maxHp = Math.round(e.maxHp * up((m.damage ?? 1) * (w.game.heroWeapon?.poskozeni ?? 1) / 1.4)); e.might = up((m.maxHp ?? 100) / 140);
  e.war = true; e.think = .8; e.fought = true; e.facing = Math.sign(w.game.player.x - x) || -1; return e;
}
/** Další vlna vyleze z příkopu té druhé strany. */
function wave(w) {
  const v = warOf(w.run), p = w.game.player, duel = S.fight === 'souboj', n = v.dnes.vlna, kinds = duel ? [['prapor_s'], ['prapor_m']][n] : waveOf(v, w.day, n);
  const from = duel ? n ? -1 : 1 : v.dnes.smlouva === 'modra' ? 1 : -1, near = Math.max(FRONT[0] + 30, Math.min(FRONT[1] - 30, p.x + from * 250));
  kinds.forEach((kind, i) => foe(w, kind, Math.max(FRONT[0] + 20, Math.min(FRONT[1] - 20, near + from * i * 60)), `${S.fight}-${n}-${i}`));
  if (!duel) w.say(CAMP[v.dnes.smlouva][0], H.vlna[n], 1.8);
}
function begin(w, kind) {
  const { game, story } = w, v = warOf(w.run); clear(w); game.enemies = []; game.actors = [game.player]; S.fight = kind; S.wait = kind === 'souboj' ? 1 : .6; v.dnes.vlna = 0; v.dnes.pokus = (v.dnes.pokus ?? 0) + 1;
  for (const id of ['hrazna', 'kyselo']) w.remove(id); story.free(); w.sound('world.gate.open'); goal(w, 'bojiste', kind === 'souboj' ? LINDEN + 1 : v.dnes.smlouva === 'modra' ? 1000 : 1800, data.mapa_ukoly.bitva[0]);
}
function finish(w) {
  const v = warOf(w.run), duel = S.fight === 'souboj', { story } = w; S.fight = null; story.settling = true;
  story.later(1.5, () => { story.settling = false; if (w.id !== 'bojiste') return; story.hold(); clear(w); story.calm(); if (duel) return w.talk('valka.souboj.vyhra'); w.talk('valka.boj.vyhra'); });
  if (duel) v.souboj = true;
}
/** Kdo stojí u lípy, když je rychtářka svolala. */
function assemble(w) { if (warOf(w.run).svolano) { w.add({ id: 'hrazna', kind: 'hrazna', x: LINDEN - 52, facing: 1, text: 'Promluvit' }); w.add({ id: 'kyselo', kind: 'kyselo', x: LINDEN + 56, facing: -1, text: 'Promluvit' }); } }
/** Ranění leží každý den jinde; koho už hrdina donesl, ten tu není. */
function layWounded(w) {
  const all = w.spots('raneny'), pick = []; while (pick.length < 3) pick.push(all.splice(Math.floor(w.random() * all.length), 1)[0]);
  const v = warOf(w.run); if (!v.konec) for (const s of pick) if (!v.dnes.raneni.includes(s.id)) w.add({ id: s.id, kind: 'raneny', side: s.id.slice(-1) & 1 ? 'seda' : 'modra', x: s.x, text: 'Zvednout' });
}
/** Zběhové ve dne, v noci ti, co sbírají poslední dny. Odměnu za ně dává systém nestvůr. */
function strangers(w) {
  const v = warOf(w.run), night = w.mood === 'noc', cult = ['nedoznely', 'septac'].filter(k => ENEMIES[k]);
  w.spots('nepratele').forEach((s, i) => {
    if (w.random() > (v.konec ? .35 : .7)) return; const kind = night ? cult.length ? cult[i % cult.length] : 'kostlivec' : i ? 'kusnik' : 'cepnik';
    const e = w.enemy({ id: `${kind}.bojiste-${i}`, kind, x: s.x, range: s.range }); if (e && night && cult.length && !S.said) { S.said = w.day; w.story.later(2, () => { if (w.id === 'bojiste' && !w.story.barkState) w.say('sepot', H.sepot[w.day % 2], 3); }); }
  });
}
const marks = w => { for (const [id, [place, x, label, icon]] of Object.entries(data.znacky)) w.mark({ id, place, x, label, icon, known: false }); };

function vars(w) {
  const v = warOf(w.run), k = knows(w.run), d = v.dnes, first = id => !k[`zna_${id}`];
  return { valka_konec: v.konec, valka_den: Boolean(v.den || k.den), valka_fronta: v.fronta, valka_smlouva: d.smlouva ?? '', valka_hotovo: Boolean(d.hotovo), valka_bedna: Boolean(v.bedna), valka_kseft: v.kseft, valka_kseft_dnes: Boolean(d.kseft),
    valka_ranenych: d.raneni.length, valka_nosil: v.nosil, valka_duvodu: k.duvody.length, valka_matej: Boolean(k.matej), valka_lipu_znam: Boolean(k.lipa), valka_hlidku_znam: k.hlidka === w.day, valka_listina: v.listina ?? '', valka_svolano: Boolean(v.svolano), valka_najem: rent(w.run),
    valka_poprve: first('hrazna'), valka_poprve_k: first('kyselo'), valka_poprve_b: first('belka'), valka_poprve_t: first('matej'), kult_n: w.run.keep.kult?.hlasy?.length ?? 0, valka_byl: Boolean(k.byl_pole) };
}
function numbers(w) {
  const v = warOf(w.run), k = knows(w.run), side = v.dnes.smlouva;
  return { valka_plat: inflect(side ? pay(v, side) : Math.max(...SIDES.map(s => pay(v, s)))), cena_modra: inflect(cratePrice(v, 'modra')), cena_seda: inflect(cratePrice(v, 'seda')), nosne: inflect(N.nosne), valka_duvodu: k.duvody.length };
}
/** Úkoly na magické mapě. */
function ukoly(w) {
  const v = warOf(w.run), k = knows(w.run), d = v.dnes, T = data.mapa_ukoly, out = [], n = numbers(w), side = d.smlouva;
  const q = (id, druh, place, x) => out.push({ id, druh, nazev: T[id][0], text: T[id][1].replace(/\{(\w+)\}/g, (_, key) => n[key] ?? ''), place, x });
  if (v.konec) return out; if (!w.run.keep.mapa?.seen?.some(id => id in EAST)) return out;
  if (side && !d.hotovo) q('smlouva', 'ukol', 'bojiste', CAMP[side][1]); else if (!d.hotovo) q('bitva', 'nabidka', 'zapesti', 620);
  if (v.bedna) q('bedna', 'ukol', 'bojiste', CAMP[v.fronta > 0 ? 'seda' : 'modra'][1]); else if (!d.kseft) q('kseft', 'nabidka', 'dlan', 1640);
  if (d.raneni.length < 3) q('raneni', 'nabidka', 'bojiste', TENT);
  if (v.svolano) q('sraz', 'ukol', 'bojiste', LINDEN); else if (v.listina === 'mam') q('rychta', 'ukol', 'dlan', 1080); else if (!v.listina) {
    if (k.matej) q('lipa', 'ukol', 'bojiste', LINDEN); else if (v.den || k.den) q('matej', 'ukol', 'prsty', 1290); else if (k.duvody.length >= REASONS) q('archiv', 'ukol', 'prsty', 560); else if (k.duvody.length) q('duvody', 'ukol', 'zapesti', 620);
  }
  return out;
}

function go(w, id) {
  if (!id?.startsWith('@valka_')) return false;
  const { story, run } = w, v = warOf(run), d = v.dnes, k = knows(run), p = w.game.player, what = id.slice(7);
  const done = (say, s = 2.8) => { w.game.save(); story.free(); if (say) story.later(.4, () => w.say('hrdina', say, s)); return true; };
  if (what.startsWith('duvod_')) { const n = learnReason(run, what.slice(6)); return done(n && n <= REASONS && !v.den ? H.duvod[n - 1] : null, 3); }
  if (what.startsWith('smlouva_')) { if (!v.konec && !d.smlouva && !d.hotovo) { d.smlouva = what.slice(8); w.sound('ui.page'); if (w.id !== 'bojiste') goal(w, 'bojiste', CAMP[d.smlouva][1], data.jmena[CAMP[d.smlouva][0]]); } return done(w.id === 'bojiste' ? null : H.smlouva); }
  if (what.startsWith('prodat_') && what !== 'prodat_listinu') { const side = what.slice(7); if (!v.bedna || v.konec) return done(); coins(w, cratePrice(v, side) + N.zaloha); v.bedna = false; v.kseft++; story.reward(N.xp.bedna, 2); return done(H.prodano); }
  if (what.startsWith('konec_')) {
    const how = what.slice(6); if (canEnd(run, how, good(w)) || how === 'slava' && !v.souboj) return done();
    endWar(run, how); WAR.on = false; clear(w); S.fight = null; w.sound('world.chime'); story.reward(N.xp.konec, 3); talkAbout(w, `valka_${how}`); if (how === 'dilo') addMaterial(run, 'ruda_zelezo', 8, 3); if (how === 'pravda') k.svedek = true;
    w.game.save(); if (data.dialogy[`valka.konec.${how}`]) w.talk(`valka.konec.${how}`); else story.free(); return true;
  }
  switch (what) {
    case 'boj': if (d.smlouva && !d.hotovo && !v.konec) { begin(w, 'bitva'); w.game.save(); return true; } return done();
    case 'souboj': if (canEnd(run, 'slava')) return done(); begin(w, 'souboj'); return true;
    case 'vyplata': {
      if (d.hotovo || !d.smlouva) return done(); const side = d.smlouva; coins(w, pay(v, side)); story.reward(N.xp.bitva, 2.4); const won = battleWon(v); talkAbout(w, `valka_bitva_${side}`); w.game.save();
      if (won) { w.talk(`valka.vitez.${won}`); return true; } return done();
    }
    case 'nosit': { const q = w.game.props.find(r => r.kind === 'raneny'); if (q && w.id === 'bojiste') goal(w, 'bojiste', q.px, 'Raněný'); return done(); }
    case 'zvednout': { const q = w.prop(S.near); if (q) { w.remove(q.id); S.carry = { id: q.id, side: q.side }; goal(w, 'bojiste', TENT, 'Lazaret'); w.sound('world.pickup'); } return done(H.nesu, 2.4); }
    case 'vstat': return done();
    case 'bedna': if (!v.konec && !v.bedna && !d.kseft && spend(w, N.zaloha)) { v.bedna = d.kseft = true; goal(w, 'bojiste', CAMP[v.fronta > 0 ? 'seda' : 'modra'][1], 'Zákop, kde maj hlad'); return done(H.bedna); } return done();
    case 'hlidka_podil': coins(w, -Math.min(run.today.coins, Math.round(N.bedna * .2))); return patrolGone(w, done);
    case 'hlidka_uplatek': return spend(w, N.uplatek) ? patrolGone(w, done) : done();
    case 'hlidka_znam': return patrolGone(w, done);
    case 'hlidka_boj': { const q = w.prop('hlidka'), x = q?.px ?? p.x + 60, kind = q?.kind ?? 'zved_m'; w.remove('hlidka'); w.game.save(); story.free(); foe(w, kind, x, 'hlidka'); return true; }
    case 'do_archivu': goal(w, 'prsty', 560, 'Archiv'); return done();
    case 'den': v.den = k.den = true; story.reward(N.xp.den, 2.4); w.sound('hero.hint'); return done();
    case 'matej': k.matej = true; goal(w, 'bojiste', LINDEN, 'Lípa'); return done();
    case 'kopat': if (v.listina || v.konec) return done(); pass(w, 40); w.sound('world.pickup'); story.free(); w.say('hrdina', H.kopu, 2); story.hold(); story.later(2.1, () => { if (w.id === 'bojiste') w.talk('valka.lipa.nalez'); else story.free(); }); return true;
    case 'listina': if (!v.listina) { v.listina = 'mam'; v.den = k.den = k.lipa = k.matej = true; story.reward(N.xp.listina, 2.6); goal(w, 'dlan', 1080, 'Radnice'); } return done();
    case 'svolat': if (v.listina === 'mam' && !v.konec) { v.svolano = true; goal(w, 'bojiste', LINDEN, 'Lípa'); } return done();
    case 'prodat_listinu': if (v.listina !== 'mam' || !v.svolano) return done(); v.listina = 'prodana'; v.svolano = false; coins(w, N.listina); talkAbout(w, 'valka_prodano'); w.game.save(); w.talk('valka.prodano'); return true;
    case 'dozneni': for (const q of ['hrazna', 'kyselo']) w.remove(q); for (const q of w.game.props.filter(r => r.kind === 'raneny')) w.remove(q.id); return done(v.konec === 'dilo' ? H.zvon : null);
    case 'najem': { const n = rent(run); if (!n) return done(H.najem_nic); v.najem = w.day; coins(w, n); return done(H.najem); }
    case 'spat': if (!spend(w, N.nocleh)) return done(); w.sleep('dlan', 470); return true;
    case 'lecit': if (v.nosil < 3 && !spend(w, N.lecba)) return done(); p.hp = p.maxHp; pass(w, 15); w.sound('world.trough'); return done(H.lecba);
    case 'vyhled': { const { map } = story.wilds; pass(w, 15); for (const place of Object.keys(EAST)) if (!map.seen.includes(place)) map.seen.push(place); w.sound('ui.page'); return done(H.vyhled); }
    default: story.free(); return true;
  }
}
/** Hlídka si nechá co chtěla a zmizí v trávě. */
function patrolGone(w, done) { const q = w.prop('hlidka'); knows(w.run).hlidka = w.day; if (q) Object.assign(q, { goal: q.px + 420 * (q.facing > 0 ? -1 : 1), speed: 130, look: 1, rest: 'idle', anim: 'run', stride: 0, done: () => w.remove('hlidka') }); return done(H.hlidka_pryc, 2.4); }
const folk = (easel, v, w) => { paintFolk(easel, { ...v, hero: w.game.player.x, talking: w.story.ui.screen === 'talk' && v.talking !== false }); return true; };
function talkOf(w, id) { return id in PEOPLE || id in OUTSIDE || ['siska', 'mour', 'jalovec'].includes(id) ? `valka.${id}` : null; }
function speak(w, id) { w.talk(`valka.${id}`); knows(w.run)[`zna_${id}`] = true; }

export const valka = {
  id: 'valka', dialogy: data.dialogy, jmena: data.jmena, vars, numbers, ukoly, go, talkOf,
  hlasy: { hrazna: ['vrana', .95], kyselo: ['zvon', 1.25], siska: ['jira', 1.2], mour: ['jira', .85], jalovec: ['dura', .9], raneny: ['cvrcek', .9], zved: ['vrana', 1.3], belka: ['dura', 1.2], cara: ['vrana', 1.1], dvojak: ['cvrcek', 1.2], vrba: ['kvicala', 1.05], matej: ['jira', 1.35], sepot: ['kvicala', 1.4] },
  vyska: { hrazna: 44, kyselo: 46, siska: 46, mour: 46, jalovec: 42, raneny: 16, belka: 42, cara: 42, dvojak: 40, vrba: 44, matej: 38, zakopnik_m: 46, zakopnik_s: 46, zved_m: 40, zved_s: 40, prapor_m: 52, prapor_s: 52 },
  enter(w) {
    Object.assign(S, { fight: null, carry: null, near: null }); if (S.said !== w.day) S.said = 0; if (w.id !== 'bojiste') return; const v = warOf(w.run), k = knows(w.run); WAR.on = !v.konec; marks(w);
    for (const [id, x] of Object.values(CAMP)) w.add({ id, kind: id, x, facing: id === 'siska' ? 1 : -1, text: 'Promluvit' });
    w.add({ id: 'jalovec', kind: 'jalovec', x: TENT - 74, facing: -1, text: 'Promluvit' }); w.add({ id: 'lipa', kind: 'lipa', type: 'spot', x: LINDEN, text: 'Stará lípa' });
    w.mark({ id: 'lipa', x: LINDEN, label: 'Stará lípa', icon: 'strom', known: false }); assemble(w); layWounded(w); S.patrol = Boolean(v.bedna) && !v.dnes.hlidka && w.random() < .7; strangers(w);
    if (!k.byl_pole) { k.byl_pole = true; w.story.later(1.8, () => w.say('hrdina', H.prvni_pole, 3.6)); }
  },
  leave(w) { if (S.fight) { const v = warOf(w.run); v.dnes.vlna = 0; w.story.calm(); if (!w.game.player.dead) w.story.later(1.2, () => w.say('hrdina', H.utek, 2.6)); } Object.assign(S, { fight: null, carry: null }); },
  update(w, dt) {
    if (w.id !== 'bojiste') return; const p = w.game.player, v = warOf(w.run);
    if (S.fight && S.wait > 0 && (S.wait -= dt) <= 0) wave(w);
    if (S.carry && Math.abs(p.x - TENT) < 46 && p.onGround && p.y > 200) return this.deliver(w, v);
    if (S.patrol && v.bedna && !S.fight && p.onGround && Math.abs(p.x - LINDEN) < 200 && !w.game.nearestFoe() && !w.story.barkState) {
      S.patrol = false; v.dnes.hlidka = true; const dir = p.facing || 1; w.add({ id: 'hlidka', kind: `zved_${suffix(other(p.x < LINDEN ? 'seda' : 'modra'))}`, x: p.x + dir * 58, facing: -dir }); w.talk('valka.hlidka');
    }
  },
  deliver(w, v) {
    const { carry } = S; S.carry = null; v.dnes.raneni.push(carry.id); v.nosil++; coins(w, N.nosne); w.story.reward(N.xp.raneny, 1.8); w.say('jalovec', H.donesen[Math.min(2, v.dnes.raneni.length - 1)], 2.2);
    const q = w.game.props.find(r => r.kind === 'raneny'); if (q) goal(w, 'bojiste', q.px, 'Raněný'); else w.story.wilds.setGoal(null); w.game.save();
  },
  /** S člověkem na zádech se nedá bít ani uskakovat. */
  input(w, action, down) { if (!S.carry || !['light', 'heavy', 'guard', 'dodge', 'magic'].includes(action)) return false; if (down && action !== 'guard' && !w.story.barkState) w.say('hrdina', H.ruce, 1.4); return true; },
  use(w, q) {
    if (q.kind === 'raneny') { if (S.carry) return w.say('hrdina', H.ruce, 1.4); S.near = q.id; return w.talk('valka.raneny'); }
    if (q.id === 'lipa' || q.id === 'hrazna' || q.id === 'kyselo') return warOf(w.run).svolano ? w.talk('valka.lipa.sraz') : w.talk('valka.lipa');
    if (S.carry && q.id === 'jalovec') return this.deliver(w, warOf(w.run)); if (!S.fight) speak(w, q.id);
  },
  won(w, who) {
    const [kind, rest] = String(who).split('.'); if (!rest?.startsWith('valka-')) return false; const type = kind.split('_')[0], v = warOf(w.run); w.story.reward(N.xp[type], 1.6);
    if (!S.fight || rest.endsWith('hlidka')) { w.game.save(); return true; }
    if (w.game.enemies.some(e => e.war && !e.dead && e.id !== who)) return true;
    v.dnes.vlna++; if (v.dnes.vlna >= (S.fight === 'souboj' ? 2 : 3)) finish(w); else S.wait = 1.8; return true;
  },
  lost(w, by) {
    if (!String(by).includes('.valka-')) return null; const v = warOf(w.run); if (S.fight === 'bitva') v.dnes.hotovo = true;
    if (String(by).endsWith('hlidka') && v.bedna) { v.bedna = false; w.story.later(4, () => w.say('hrdina', H.bedna_ztracena, 2.8)); } S.fight = null; return { talk: 'valka.sraz', place: 'zapesti', x: 1290 };
  },
  voices(w) {
    const p = w.game.player, at = w.prop(S.near), q = w.prop('hlidka'), out = { sepot: [p.x + 70, p.y - 50] };
    if (at) out.raneny = [at.px, at.py - 14]; if (q) out.zved = [q.px, q.py - 40]; return out;
  },
  held(easel, view, w) { if (S.carry) paintCarried(easel, view, S.carry.side); else if (warOf(w.run).bedna) paintCrate(easel, view); },
  figure(easel, v, w) { if (v.kind === 'raneny') { paintWounded(easel, v, v.prop?.side); return true; } return FOLK.has(v.kind) && folk(easel, v, w); },
};
export const dlan = {
  id: 'dlan', mesto: true, jmena: {}, hlasy: {}, vyska: {},
  enter(w) {
    if (!w.place?.hand) return; const k = knows(w.run), v = warOf(w.run); marks(w);
    for (const [id, [place, x, facing]] of Object.entries(PEOPLE)) if (place === w.id && !(v.svolano && id !== 'matej')) w.add({ id, kind: id, x, facing, text: 'Promluvit' });
    for (const [id, [place, x]] of Object.entries(OUTSIDE)) if (place === w.id) w.add({ id, kind: id, x, facing: 1, text: 'Promluvit' });
    for (const q of w.spots('dvere')) w.add({ id: q.id, kind: 'dvere', type: 'spot', x: q.x, text: data.dvere[q.id] });
    if (!k.byl_dlan) { k.byl_dlan = true; w.story.later(1.8, () => w.say('hrdina', H.prvni_dlan, 3)); }
  },
  use(w, q) { speak(w, DOORS[q.id] ?? q.id); },
  held(easel, view, w) { if (w.place?.hand && warOf(w.run).bedna) paintCrate(easel, view); },
  paint(easel, w, layer) { if (layer === 'back' && w.id === 'dlan' && warOf(w.run).konec === 'dilo') paintBell(easel, 1210, w.game.player.x); },
  figure(easel, v, w) { return FOLK.has(v.kind) && folk(easel, v, w); },
  voices(w) { return { sepot: [w.game.player.x + 70, 160] }; },
};
