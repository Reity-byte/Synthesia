// Život velkého města: obyvatelé čtvrtí, setník, který čte propustky, nocleh, převoz, věž a řeči na ulici.
// Je v seznamu systémů poslední: dveře, ke kterým se nikdo jiný nepřihlásil, zavře a dá jim jednu větu.
import data from '../../design/velke-mesto.json' with { type: 'json' };
import more from '../../design/mesto-navic.json' with { type: 'json' };
import valka from '../../design/valka.json' with { type: 'json' };
import { paintFolk } from '../../art/scenes/townsfolk.js';
import '../../art/scenes/city/folk.js';
import { check } from '../../ui/src/dialogue.js';
import { nickname } from '../growth.js';
import { SAID as KONCE } from '../endings/said.js';
import { CITY } from './places.js';

const { ceny, hlasky } = data, SAID = [...data.slyset, ...more.slyset, ...valka.slyset, ...KONCE];
/** Kdo kde stojí: [čtvrť, x, kam se dívá, co dělá]. */
export const PEOPLE = { bruna: ['hradby', 296, -1], havlova: ['trh', 396, 1], struska: ['kovarny', 1190, -1], pavouk: ['vahy', 850, -1], ticho: ['zvonice', 1108, -1], kapr: ['podbrodi', 716, -1] };
const MINE = new Set(['hostinec', 'vez']), BOAT = 1420;          // kde Kapr vysadí v Dolním Brodě
const state = new WeakMap(), of = w => { if (!state.has(w)) state.set(w, { heard: new Set(), day: 0, queue: null, wait: 1.5, voices: {}, t: 0 }); return state.get(w); };
const letter = w => w.memo.dopis ?? 0;                            // 0 nic, 1 nese, 2 předán, 3 vyřízen

function talkOf(w, id) { return id in PEOPLE ? `mesto.${id}` : null; }

/** Jedna věc zaslechnutá cestou; každá zazní jednou za den a jen dokud hrdina stojí poblízku. */
function overhear(w, dt) {
  const s = of(w), { story } = w, p = w.game.player;
  if (s.queue) {
    if (Math.abs(p.x - s.at) > 260) { s.queue = null; s.wait = 3; if (story.barkState?.city) story.barkState = null; return; }
    if (story.barkState || (s.pause -= dt) > 0) return;
    const line = s.queue.shift(); if (!line) { s.queue = null; s.wait = 5; return; }
    s.voices[line.kdo] = [s.at + (line.kdo === 'mestanka' ? 26 : line.kdo === 'mestan' ? -22 : s.queue.length & 1 ? 30 : -30), 184];
    w.say(line.kdo, line.text, line.s); story.barkState.city = true; s.pause = line.s + .25; return;
  }
  if ((s.wait -= dt) > 0 || story.barkState) return;
  const vars = story.vars(), one = SAID.find(q => q.misto === w.id && !s.heard.has(q.id) && Math.abs(q.x - p.x) < 80 && check(q.kdyz, vars)); if (!one) return;
  const fill = t => t.replace('{prezdivka}', nickname(w.run)); s.heard.add(one.id); s.at = one.x; s.pause = 0; s.queue = one.radky.map(r => ({ ...r, text: fill(r.text) }));
}

export const mesto = {
  id: 'mesto', mesto: true, dialogy: data.dialogy, jmena: data.jmena,
  hlasy: { bruna: ['jira', 1.25], havlova: ['vrana', 1.05], struska: ['jira', .95], pavouk: ['cvrcek', 1.25], ticho: ['hrdina', 1.5], kapr: ['zvon', 1.2], mestan: ['dura', 1.1], mestanka: ['vrana', 1.2], straz: ['jira', 1.1], zebrak: ['cvrcek', .8] },
  vyska: { bruna: 42, havlova: 44, struska: 40, pavouk: 44, ticho: 40, kapr: 40 },

  enter(w) {
    const s = of(w); s.queue = null; s.wait = 2; s.voices = {}; if (s.day !== w.day) { s.day = w.day; s.heard.clear(); }
    for (const [id, [place, x, facing]] of Object.entries(PEOPLE)) if (place === w.id) w.add({ id, kind: id, x, facing, text: 'Promluvit' });
    if (w.id === 'trh') w.add({ id: 'hostinec', kind: 'dvere', type: 'spot', x: w.at('hostinec').x, text: 'Hostinec U Sedmi' });
    if (w.id === 'zvonice') w.add({ id: 'vez', kind: 'dvere', type: 'spot', x: w.at('vez').x, text: 'Vylézt na věž' });
    for (const d of w.spots('dvere')) if (!MINE.has(d.id) && !w.prop(d.id)) w.add({ id: d.id, kind: 'zavreno', type: 'spot', x: d.x, text: data.dvere[d.id][0] });
    for (const [id, [place, label, icon]] of Object.entries(data.znacky)) w.mark({ id, place, x: place === 'hradby' ? PEOPLE.bruna[1] : id === 'prevoz' ? PEOPLE.kapr[1] : CITY[place].spots.find(q => q.id === id).x, label, icon });
    if (!w.memo.poprve && w.id === 'hradby') { w.memo.poprve = true; w.story.later(1.6, () => w.say('hrdina', hlasky.poprve, 3)); }
  },
  leave(w) { const s = of(w); s.queue = null; },
  update(w, dt) {
    const s = of(w), p = w.game.player; s.t += dt;
    if (w.id === 'hradby' && w.pass === 'padelek' && !w.memo.provereno && !p.dead && p.onGround && Math.abs(p.x - PEOPLE.bruna[1]) < 84) return w.talk('mesto.bruna.padelek');
    overhear(w, dt);
  },
  use(w, prop) {
    if (prop.id in PEOPLE) return w.talk(`mesto.${prop.id}`);
    if (prop.id === 'hostinec') return w.talk('mesto.havlova');
    if (prop.id === 'vez') return w.talk('mesto.vez');
    w.sound('ui.deny'); w.say('hrdina', data.dvere[prop.id][1], 2.8);
  },
  talkOf,
  vars(w) {
    const { today, keep } = w.run, rec = today.flags.reci_mesto;
    return { kusu: today.prace?.dobrych ?? 0, dopis: letter(w), dluzis: Boolean(w.memo.dluh), bruna_zna: Boolean(w.memo.zna_bruna), hostinec_znam: today.flags.spal === 'ctvrt' && today.flags.spal_kde?.place === 'trh', ticho_zna: letter(w) > 1, zena: keep.look?.form === 'ona', rec: rec && today.day - rec.den <= 1 ? rec.id : '' };
  },
  go(w, id) {
    if (!id.startsWith('@mesto_')) return false;
    const { story, memo } = w, { today } = w.run, f = today.flags, pay = n => { today.coins -= n; w.sound('world.coin.spend'); }, free = () => { w.game.save(); story.free(); return true; };
    if (id.startsWith('@mesto_podpis_')) { const who = id.slice(14); if (who === 'padelek') { if (today.coins < ceny.padelek) return free(); pay(ceny.padelek); } f.propustka = who; w.sound('ui.page'); return free(); }
    switch (id) {
      case '@mesto_brana': f.vpusten = true; w.sound('world.gate.open'); w.go('hradby'); return true;
      case '@mesto_bruna_dluh': memo.provereno = memo.dluh = memo.zna_bruna = true; return free();
      case '@mesto_bruna_uplatek': if (today.coins >= ceny.uplatek) { pay(ceny.uplatek); memo.provereno = memo.zna_bruna = true; } return free();
      case '@mesto_bruna_ven': story.later(1.4, () => w.say('hrdina', hlasky.vyveden, 3)); w.go('mestecko'); return true;
      case '@mesto_dopis': memo.dopis = 1; memo.zna_bruna = true; w.sound('world.pickup'); w.mark({ id: 'dopis', place: 'zvonice', x: PEOPLE.ticho[1], label: 'Dopis pro Sestru Ticho', icon: 'hvezda' }); story.later(.5, () => w.say('hrdina', hlasky.dopis, 2.6)); return free();
      case '@mesto_dopis_predan': memo.dopis = 2; w.unmark('dopis'); w.sound('ui.page'); return free();
      case '@mesto_dopis_hotovo': memo.dopis = 3; if (memo.dluh) memo.dluh = false; else { today.coins += ceny.dopis; w.sound('world.coin.gain'); } return free();
      case '@mesto_spat': if (today.coins < ceny.nocleh) return free(); pay(ceny.nocleh); w.sleep('trh', CITY.trh.spots.find(q => q.id === 'hostinec').x); return true;
      case '@mesto_prevoz': if (!story.vars().pramen_dole) { if (today.coins < ceny.prevoz) return free(); pay(ceny.prevoz); } today.minutes = Math.min(1430, today.minutes + 20); w.go('mestecko', BOAT); return true;
      case '@mesto_vez': { const { map } = story.wilds; today.minutes = Math.min(1430, today.minutes + 20); for (const place of Object.keys(CITY)) if (place !== 'kolbiste' && !map.seen.includes(place)) map.seen.push(place); w.sound('ui.page'); story.later(.4, () => w.say('hrdina', w.mood === 'noc' ? hlasky.vez_noc : hlasky.z_veze, 3)); return free(); }
      default: return free();
    }
  },
  figure(easel, v, w) { if (!(v.kind in PEOPLE)) return false; paintFolk(easel, { ...v, hero: w.game.player.x, talking: w.story.ui.screen === 'talk' && v.talking !== false }); return true; },
  /** Kde na ulici zní hlasy, které nepatří žádné postavě. */
  voices(w) { return of(w).voices; },
};
