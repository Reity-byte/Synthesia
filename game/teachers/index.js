// Učitelé boje a magie: kdo kde stojí, co učí, lekce na ulici a zkušební zápas. Texty a čísla design/ucitele.json, údery core/data/schools.js,
// soupeři core/data/teachers.js, kresba art/teachers.js. Lekce: učitel se na chvíli změní v terč, počítá správné údery, a pak zase stojí na svém.
import data from '../../design/ucitele.json' with { type: 'json' };
import { SCHOOLS } from '../../core/data/schools.js';
import { C } from '../../art/palette.js';
import { paintFoe } from '../../art/cast.js';
import { outfit } from '../arena/rules.js';
import { knowsSpell, learnSpell, SPELL_IDS } from '../magic.js';
import { LESSONS, TONES, TRIAL, learn, learnedOf, nextLesson } from './skills.js';

const { ucitele: WHO, ceny, cvik, styly } = data, kindOf = who => String(who).split('.')[0], FRONT = 3;
const teacherOf = style => Object.keys(WHO).find(k => WHO[k].styly.includes(style));
/** Probíhající lekce, nebo prázdno. */
const S = { kind: null, style: null, lesson: null, foe: null, count: 0, need: 0, last: null, quiet: 0, spar: false, fun: false, over: false };
const bound = new WeakSet(), called = new Set();
const keep = w => w.run.keep.ucitele ??= {}, today = w => w.run.today.flags.ucitele ??= {};
const hits = (w, style) => keep(w).cvik?.[style] ?? 0, short = (w, style, lesson) => Math.max(0, cvik[lesson] - hits(w, style));
const paid = (w, key) => Boolean(today(w).placeno?.[key]);

/** Lekce mají všechny stejný tvar, liší se jen slovy. */
const lessons = Object.fromEntries(Object.entries(data.lekce).flatMap(([style, list]) => LESSONS.map(l => [`ucitele.${style}.${l}`, {
  radky: list[l].slice(1).map((text, i) => ({ kdo: teacherOf(style), text: i ? text : `${list[l][0]}. ${text}` })),
  volby: [{ text: `Zaplatit ${ceny[l]} grošů.`, do: '@ucitele_lekce', kdyz: `!uc_placeno&&grose>=${ceny[l]}` }, { text: 'Jdeme na to.', do: '@ucitele_lekce', kdyz: 'uc_placeno' }, { text: 'Tolik u sebe nemám.', do: '@konec', kdyz: `!uc_placeno&&grose<${ceny[l]}` }, { text: 'Jindy.', do: '@konec' }],
}])));

function stand(w) {
  for (const [id, t] of Object.entries(WHO)) { if (t.misto !== w.id) continue; w.remove(id); w.add({ id, kind: id, x: t.x, facing: -1, text: 'Promluvit' }); }
}
function clear(w) {
  TRIAL.style = TRIAL.lesson = null;
  if (S.foe) { const { game } = w; game.enemies = game.enemies.filter(e => e !== S.foe); game.actors = [game.player, ...game.enemies]; }
  Object.assign(S, { kind: null, style: null, lesson: null, foe: null, count: 0, last: null, spar: false, fun: false, over: false });
}
function end(w) { const at = S.foe?.x, { kind } = S; clear(w); w.story.applyMods(); stand(w); const p = w.prop(kind); if (p && at !== undefined) p.px = at; }

function begin(w, kind, style, lesson, fun = false) {
  const { game, story } = w, t = WHO[kind], spar = lesson === 'mistr', from = w.prop(kind)?.px ?? t.x, m = today(w); m.n = (m.n ?? 0) + 1;
  clear(w); story.free(); w.remove(kind);
  const e = w.enemy({ id: `${kind}.lekce-${w.day}-${m.n}`, kind, x: from }); if (!e) return stand(w);
  e.home = from; e.facing = Math.sign(game.player.x - from) || -1;
  Object.assign(S, { kind, style, lesson, foe: e, count: 0, need: spar ? 1 : SPELL_IDS.includes(lesson) ? 2 : data.opakovat, quiet: 0, spar, fun });
  if (spar) {
    const { tough, might } = outfit({ mods: game.heroMods, weapon: game.heroWeapon });
    e.zone = { id: 'lekce', left: t.kruh[0], right: t.kruh[1], top: 0, bottom: 9999, closed: true, lockCamera: false }; e.hp = e.maxHp = Math.round(e.maxHp * tough); e.might = might * (e.def.strict ?? 1); e.warning = { extra: .15, attacks: 3 };
  } else { e.def = { ...e.def, passive: true }; e.hp = e.maxHp = 200; w.say(kind, data.navod[lesson], 6); }
  if (SCHOOLS[style]) Object.assign(TRIAL, { style, lesson });
  story.applyMods(); game.save();
}
/** Správné provedení. Třetí stačí. */
function good(w) {
  if (S.over) return; S.count++; S.quiet = 0; w.sound('ui.page');
  if (S.count < S.need) return w.say(S.kind, data.pocitani[S.count - 1 + (3 - S.need)], 1.8);
  S.over = true; const { kind, style, lesson } = S;
  w.story.later(.8, () => { if (S.kind !== kind || S.lesson !== lesson) return; if (SCHOOLS[style]) learn(w.run, style, lesson); end(w); w.story.reward(data.xp[lesson] ?? data.xp.kouzlo, 2); w.game.save(); w.sound('hero.blessing'); w.talk(`ucitele.${kind}.umis`); });
}
function bind(w) {
  const { game } = w; if (bound.has(game)) return; bound.add(game);
  game.bus.on('hit', e => {
    if (e.who !== 'hero' || !game.run) return;
    const { style } = game.player, foe = game.enemies.find(q => q.id === e.target);
    if (S.foe && foe === S.foe && !S.spar) { const a = game.player.attack; if (e.move === SCHOOLS[S.style]?.[S.lesson] && a !== S.last) { S.last = a; good(w); } }
    else if (foe && !foe.def.passive) { const c = keep(w).cvik ??= {}; c[style] = (c[style] ?? 0) + 1; }
  });
  game.bus.on('cast', e => { if (e.who === 'hero' && S.foe && e.spell === S.lesson) good(w); });
}

function talkTo(w, id) {
  const k = keep(w).potkal ??= {}, t = today(w).potkal ??= {}, known = k[id]; if (t[id]) return next(w, id);
  k[id] = t[id] = true; w.game.save(); w.talk(`ucitele.${id}.${known && w.run.deaths ? 'vzpominka' : 'poprve'}`);
}
const rest = w => [...SPELL_IDS.filter(id => id !== 'jiskra' && !knowsSpell(w.run, id)), ...TONES.filter(t => !learnedOf(w.run, 'magie').includes(t))];
/** Co učitel nabídne tomu, co má hrdina zrovna v ruce. */
function next(w, id) {
  S.asked = id;
  if (id === 'ladicka') {
    if (!w.run.keep.magie) { w.mark({ id: 'kruh', place: 'kruh', x: 800, label: 'Kameny, co zvoní', icon: 'hvezda' }); return w.talk('ucitele.ladicka.nic'); }
    return w.talk(rest(w).length ? 'ucitele.ladicka' : 'ucitele.ladicka.hotovo');
  }
  const { style } = w.game.player, lesson = nextLesson(w.run, style);
  if (!WHO[id].styly.includes(style)) { const other = teacherOf(style); if (other) signpost(w, other, true); return w.talk(`ucitele.${id}.jina`); }
  if (!lesson) return w.talk(`ucitele.${id}.hotovo`);
  return w.talk(short(w, style, lesson) && !paid(w, `${style}.${lesson}`) ? `ucitele.${id}.cvik` : `ucitele.${style}.${lesson}`);
}
const signpost = (w, id, known) => w.mark({ id, place: WHO[id].misto, x: WHO[id].x, label: WHO[id].znacka, icon: 'hvezda', known });
function pay(w, price) { if (w.run.today.coins < price) return false; w.run.today.coins -= price; w.sound('world.coin.spend'); return true; }

export const ucitele = {
  id: 'ucitele',
  dialogy: { ...data.dialogy, ...lessons }, jmena: data.jmena,
  hlasy: { valcha: ['vrana', .85], jilek: ['kvicala', .9], sidlo: ['cvrcek', 1.2], beta: ['jira', 1.2], andela: ['vrana', .95], ladicka: ['hrdina', 1.4] },
  vyska: { valcha: 40, jilek: 48, sidlo: 38, beta: 44, andela: 48, ladicka: 46 },

  enter(w) { bind(w); clear(w); w.story.applyMods(); stand(w); for (const [id, t] of Object.entries(WHO)) if (t.misto === w.id) signpost(w, id, false); },
  leave(w) { const on = S.kind; clear(w); if (on) w.story.applyMods(); },
  update(w, dt) {
    const p = w.game.player;
    for (const [id, t] of Object.entries(WHO)) {
      const q = t.misto === w.id && w.prop(id); if (!q) continue;
      if (Math.abs(p.x - q.px) < 160) q.facing = Math.sign(p.x - q.px) || q.facing;
      const key = `${w.day}.${id}`; if (!called.has(key) && !today(w).potkal?.[id] && Math.abs(p.x - q.px) < 110 && !w.story.barkState && !w.game.nearestFoe()) { called.add(key); w.say(id, data.volani[id], 3); }
    }
    if (!S.foe || S.spar || S.over) return;
    const [a, b] = WHO[S.kind].kruh; if (p.x < a - 70 || p.x > b + 70) { const { kind } = S; end(w); return w.say(kind, data.odesel, 2.8); }
    S.foe.facing = Math.sign(p.x - S.foe.x) || S.foe.facing;
    if (SPELL_IDS.includes(S.lesson) && p.state !== 'cast') p.mana = Math.max(p.mana, 1.5);                 // při lekci nit nedojde
    if ((S.quiet += dt) > 7 && !w.story.barkState) { S.quiet = 0; w.say(S.kind, SCHOOLS[S.style] && p.style !== S.style ? data.jina_ruka : data.navod[S.lesson], 4.5); }
  },
  use(w, prop) { if (!(prop.id in WHO)) return; w.game.player.facing = Math.sign(prop.px - w.game.player.x) || 1; talkTo(w, prop.id); },
  vars(w) {
    if (!w.game.player) return {};
    const { style } = w.game.player, left = new Set(w.run.keep.magie ? rest(w) : []);
    return { uc_placeno: paid(w, `${style}.${nextLesson(w.run, style)}`), ...Object.fromEntries([...SPELL_IDS, ...TONES].map(id => [`uc_${id}`, left.has(id)])) };
  },
  numbers(w) { if (!w.run) return {}; const { style } = w.game.player, lesson = nextLesson(w.run, style); return { uc_kdo: styly[style]?.[1] ?? '', uc_chybi: lesson ? short(w, style, lesson) : 0 }; },
  go(w, id) {
    if (!id?.startsWith('@ucitele_')) return false;
    const { asked } = S, { style } = w.game.player, free = () => { w.story.free(); return true; };
    if (!asked && id !== '@ucitele_dal') return free();
    if (id === '@ucitele_dal') { const at = Object.keys(WHO).find(k => w.prop(k) && Math.abs(w.prop(k).px - w.game.player.x) < 60); if (!at) return free(); next(w, at); return true; }
    if (id === '@ucitele_zapas') { begin(w, asked, style, 'mistr', true); return true; }
    if (id === '@ucitele_lekce') {
      const lesson = nextLesson(w.run, style), key = `${style}.${lesson}`; if (!lesson || teacherOf(style) !== asked) return free();
      if (!paid(w, key)) { if (!pay(w, ceny[lesson])) return free(); (today(w).placeno ??= {})[key] = true; }
      begin(w, asked, style, lesson); return true;
    }
    if (id.startsWith('@ucitele_magie_')) {
      const what = id.slice(15); if (!rest(w).includes(what) || !pay(w, ceny[what])) return free();
      if (TONES.includes(what)) { learn(w.run, 'magie', what); w.story.applyMods(); w.game.player.mana = w.game.heroMods.magic.max; w.sound('hero.blessing'); w.game.save(); w.story.later(.4, () => w.say('mysl', data.magie[what], 3.4)); return free(); }
      learnSpell(w.run, what); begin(w, 'ladicka', 'magie', what); w.game.player.mana = w.game.heroMods.magic.max; w.sound('hero.blessing'); return true;
    }
    return free();
  },
  won(w, who) {
    if (!S.spar || who !== S.foe?.id) return false;
    const { story } = w, { kind, style, fun } = S; S.over = true; story.settling = true; w.sound('fate.choose');
    if (!fun) learn(w.run, style, 'mistr');
    const m = today(w), xp = fun ? m.radost === w.day ? 0 : 20 : data.xp.mistr; if (fun) m.radost = w.day; w.game.save();
    story.later(1.6, () => { story.settling = false; if (S.kind !== kind) return; end(w); if (xp) story.reward(xp, 2); w.game.save(); w.talk(`ucitele.${kind}.${fun ? 'hotovo' : 'mistr'}`); });
    return true;
  },
  /** Prohra v zápase jen omráčí a lekce zůstane zaplacená. */
  lost(w, by) { const kind = kindOf(by); if (!(kind in WHO)) return null; const t = WHO[kind]; clear(w); return { talk: `ucitele.${kind}.ko`, place: t.misto, x: t.x - 40 }; },

  figure(easel, v, w) {
    if (!(v.kind in WHO)) return false;
    const on = S.kind === v.kind && !v.prop, armed = on && S.style in SCHOOLS;
    paintFoe(easel, { ...v, mirror: armed ? { druh: S.style === 'pesti' ? null : S.style } : null, talking: w.story.barkState?.who === v.kind || v.anim === 'talk' || v.talking }); return true;
  },
  /** Kolikrát to už sedlo: háčky křídou na zemi pod učitelem. */
  paint(easel, w, layer) {
    if (layer !== 'front' || !S.foe || S.spar) return;
    for (let i = 0; i < S.need; i++) { const x = easel.wx(S.foe.x) + (i - (S.need - 1) / 2) * 11, y = S.foe.y + 9, done = i < S.count; for (const [a, b] of [[-3, 0], [-2, 1], [-1, 2], [0, 1], [1, 0], [2, -1], [3, -2]]) { easel.put(x + a, y + b + 1, C.P1, FRONT); easel.put(x + a, y + b, done ? C.F4 : C.B1, FRONT); if (done) easel.put(x + a, y + b - 1, C.F3, FRONT); } }
  },
};
const { dialogy, jmena, hlasy, vyska, vars, numbers, go, ...body } = ucitele;
/** Totéž pro čtvrti velkého města: slova už zná první záznam. */
export const uciteleVeMeste = { ...body, id: 'ucitele_mesto', znacky: 'ucitele', mesto: true };
