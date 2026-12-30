// Tři věci navíc ve velkém městě: zápasy v Jámě (jama), noční obchůzka (hlidka) a sedmý pramen (pramen).
// Texty a ceny jsou v design/mesto-navic.json, zapojují se v game/wilds/systems.js před systém mesto.
import data from '../../design/mesto-navic.json' with { type: 'json' };
import { ENEMIES } from '../../core/data/enemies.js';
import { C } from '../../art/palette.js';
import { paintFolk } from '../../art/scenes/townsfolk.js';
import '../../art/scenes/city/folk.js';
import { CITY } from './places.js';

const { ceny } = data, pick = prefix => Object.fromEntries(Object.entries(data.dialogy).filter(([id]) => id.startsWith(`${prefix}.`)));
const names = ids => Object.fromEntries(ids.map(id => [id, data.jmena[id]]));
const say = (w, id) => { w.run.today.flags.reci_mesto = { id, den: w.day }; };
const pay = (w, n) => { w.run.today.coins += n; w.sound(n < 0 ? 'world.coin.spend' : 'world.coin.gain'); };
const folk = (easel, v, w) => { paintFolk(easel, { ...v, hero: w.game.player.x, talking: w.story.ui.screen === 'talk' && v.talking !== false }); return true; };
const clear = w => { const { game } = w; game.enemies = game.enemies.filter(e => !e.street); game.actors = [game.player, ...game.enemies]; };

// Stavba těla a údery Jíry a Vrány, jiná výdrž a rozvaha. Šaty jsou v art/streetfoes.js.
const body = (base, more) => ({ ...ENEMIES[base], coins: 0, defeat: 'knockout', ...more });
Object.assign(ENEMIES, {
  soudek: body('jira', { name: 'Soudek', hp: 200, poise: 170, think: [.45, .9] }),
  udice: body('vrana', { name: 'Udice', hp: 200, poise: 125, think: [.25, .55], hops: false }),
  mnisek: body('jira', { name: 'Mníšek', hp: 230, poise: 140, walk: 60, run: 112, think: [.2, .45], burst: .35 }),
  lasicka: body('vrana', { name: 'Lasička', hp: 190, poise: 110, think: [.2, .5], burst: .3, hops: false }),
});

/** Soupeř na ulici. Vrací null, když už dnes jednou padl. */
function foe(w, kind, x, range, closed) {
  const e = w.enemy({ id: kind, kind, x, range }); if (!e) return null;
  e.street = true; e.zone.closed = closed; e.zone.lockCamera = closed; e.think = 1; e.fought = true; e.facing = Math.sign(w.game.player.x - x) || -1; return e;
}

// --- Jáma: tři soupeři za večer, jen pěstmi, sázka na sebe ------------------------------------
const J = data.jama, RING = [430, 690], WAIT = 652, BOSS = 408;
const beaten = w => w.today.vyhry ?? 0, open = w => w.minutes >= J.od, rival = w => J.souperi[beaten(w)] ?? null;
const free = w => open(w) && !w.today.zrada && !w.today.lezel && Boolean(rival(w));
export const jama = {
  id: 'jama', mesto: true, dialogy: pick('jama'), jmena: names(['spunt', ...J.souperi]), fight: null,
  hlasy: { spunt: ['cvrcek', 1.05], soudek: ['jira', .8], udice: ['vrana', 1.3], mnisek: ['zvon', 1.3] }, vyska: { spunt: 34, soudek: 46, udice: 40, mnisek: 46 },
  enter(w) {
    this.fight = null; if (w.id !== 'podbrodi') return;
    w.add({ id: 'spunt', kind: 'spunt', x: BOSS, facing: 1, text: 'Promluvit' }); w.mark({ id: 'jama', place: 'podbrodi', x: BOSS, label: 'Jáma', icon: 'hvezda' }); this.stand(w);
  },
  leave(w) { if (this.fight) { this.fight = null; w.story.applyMods(); } },
  /** Další soupeř čeká na druhém konci plácku. */
  stand(w) { for (const k of J.souperi) w.remove(k); const k = free(w) && rival(w); this.waits = k || null; if (k) w.add({ id: k, kind: k, x: WAIT, facing: -1 }); },
  update(w) {
    if (w.id !== 'podbrodi') return; if (!this.fight) { if (free(w) && !this.waits) this.stand(w); return; }
    w.game.heroWeapon = null;                                         // železo zůstalo u Špunta, i kdyby po něm hrdina sáhl
  },
  use(w, p) { if (p.id === 'spunt') w.talk('jama.spunt'); },
  talkOf: (w, id) => id === 'spunt' ? 'jama.spunt' : null,
  vars(w) { return { jama_vecer: open(w), jama_dost: !rival(w), jama_zrada: Boolean(w.today.zrada || w.today.lezel), jama_lze: free(w), jama_podfuk: free(w) && beaten(w) > 0 && !w.today.nabidka, jama_podvedl: Boolean(w.today.slib) }; },
  go(w, id) {
    if (!id.startsWith('@jama_')) return false; const { story } = w;
    if (id === '@jama_lehnu') { w.today.nabidka = w.today.slib = true; this.begin(w, 0); return true; }
    if (id.startsWith('@jama_boj_')) { const n = Number(id.slice(10)); if (!free(w) || w.run.today.coins < n) { story.free(); return true; } pay(w, -n); this.begin(w, n); return true; }
    if (id === '@jama_konec') {
      if (w.today.slib) { w.today.slib = false; w.today.zrada = true; } else if (w.today.vyplata) pay(w, w.today.vyplata);
      delete w.today.vyplata; if (!rival(w)) say(w, 'jama_mistr');
      for (const k of J.souperi) w.remove(k); this.stand(w); w.game.save(); story.free(); return true;
    }
    story.free(); return true;
  },
  begin(w, stake) {
    const { story, game } = w, kind = rival(w); if (this.fight) return; story.free(); w.remove(kind); this.waits = null;
    if (game.player.x < RING[0] + 30) game.player.x = game.player.px = RING[0] + 30;
    if (!foe(w, kind, WAIT, RING, true)) return this.stand(w);
    this.fight = { stake, kind }; game.heroWeapon = null; w.sound('world.gate.shut'); w.say(kind, J.zahajeni[kind], 1.6); game.save();
  },
  won(w, who) {
    if (!this.fight || who !== this.fight.kind) return false; const { story, game } = w, { stake } = this.fight; this.fight = null;
    w.today.vyhry = beaten(w) + 1; w.today.vyplata = stake * 3; story.applyMods(); story.reward(J.xp[who], 2.2); story.settling = true;
    story.later(1.5, () => {
      story.settling = false; if (w.id !== 'podbrodi') return; const at = game.enemies.find(e => e.id === who)?.x ?? WAIT;
      story.hold(); clear(w); w.add({ id: who, kind: who, x: at, facing: Math.sign(game.player.x - at) || -1, anim: 'stagger' }); story.calm(); w.talk('jama.vyhra');
    });
    return true;
  },
  lost(w, by) {
    if (!J.souperi.includes(by) || !this.fight) return null; this.fight = null; const lay = w.today.slib; w.today.slib = false;
    if (lay) { w.today.lezel = true; w.run.today.coins += ceny.podfuk; say(w, 'jama_lezel'); }
    return { talk: lay ? 'jama.lezel' : 'jama.prohra', place: 'podbrodi', x: BOSS - 30 };
  },
  figure(easel, v, w) { return v.kind === 'spunt' && folk(easel, v, w); },
};

// --- noční obchůzka: tři zastávky, na jedné se něco děje ---------------------------------------
const H = data.hlidka, CASES = ['lasicka', 'hrabe', 'kluk'];
/** Která zastávka a co na ní: každou noc jinak, po návratu ze smrti stejně. */
export const nightCase = day => ({ who: CASES[day % 3], stop: 1 + (day >> 1) % 2 });
export const hlidka = {
  id: 'hlidka', mesto: true, dialogy: pick('hlidka'), jmena: names(CASES),
  hlasy: { lasicka: ['vrana', 1.45], kluk: ['cvrcek', 1.5], hrabe: ['zvon', 1.35] }, vyska: { lasicka: 40, kluk: 26, hrabe: 44 },
  enter(w) {
    this.fight = false; const d = w.at('straznice'); if (d) w.add({ id: 'straznice', kind: 'dvere', type: 'spot', x: d.x, text: 'Zaklepat' });
    const c = nightCase(w.day), t = w.today, [place, x] = H.kolo[c.stop]; if (t.krok === c.stop && place === w.id && !t.pripad) w.add({ id: c.who, kind: c.who, x: x + 24, facing: 1 });
  },
  lead(w) { const t = w.today, [place, x, label] = H.kolo[t.krok] ?? ['hradby', CITY.hradby.spots.find(s => s.id === 'straznice').x, 'Zpátky k Brůně']; w.story.wilds.setGoal({ place, x, label }); },
  next(w) { w.today.krok++; this.lead(w); w.game.save(); },
  update(w) {
    const t = w.today, stop = t.krok !== undefined && !t.hotovo && H.kolo[t.krok], p = w.game.player;
    if (!stop || stop[0] !== w.id || this.fight || p.dead || !p.onGround || Math.abs(p.x - stop[1]) > 34 || w.story.barkState) return;
    const c = nightCase(w.day); if (c.stop === t.krok && !t.pripad) return w.talk(`hlidka.${c.who}`);
    w.say('hrdina', H.klid[t.krok], 2.6); this.next(w);
  },
  use(w, p) { if (p.id === 'straznice') w.talk('hlidka.dvere'); },
  vars(w) { const t = w.today, noc = w.minutes >= H.od, jde = t.krok !== undefined && !t.hotovo; return { hlidka_noc: noc, hlidka_volna: noc && t.krok === undefined, hlidka_jde: jde && t.krok < H.kolo.length, hlidka_zpet: jde && t.krok >= H.kolo.length, hlidka_hotovo: Boolean(t.hotovo), hlidka_pripad: t.pripad ?? 'nic' }; },
  /** Případ je vyřízený, postava odejde do tmy a obchůzka pokračuje. */
  close(w, result) {
    const who = nightCase(w.day).who, q = w.prop(who); w.today.pripad = result; w.story.free();
    if (q) Object.assign(q, { goal: q.px + 420, speed: 90, look: 1, rest: 'idle', anim: 'walk', stride: 0, done: () => w.remove(who) }); this.next(w); return true;
  },
  go(w, id) {
    if (!id.startsWith('@hlidka_')) return false; const t = w.today, { story } = w, what = id.slice(8);
    switch (what) {
      case 'beru': if (w.minutes >= H.od && t.krok === undefined) { t.krok = 0; w.sound('world.pickup'); this.lead(w); } w.game.save(); story.free(); return true;
      case 'boj': { const q = w.prop('lasicka'), x = Math.max(60, q?.px ?? w.game.player.x + 60); w.remove('lasicka'); story.free(); this.fight = Boolean(foe(w, 'lasicka', x, [x - 330, x + 330], false)); return true; }
      case 'chycena': w.remove('lasicka'); say(w, 'hlidka_zatcena'); return this.close(w, 'zatcena');
      case 'pustit': return this.close(w, 'pustena');
      case 'podil': pay(w, ceny.podil); return this.close(w, 'podil');
      case 'kluk_pustit': return this.close(w, 'kluk_pusten');
      case 'kluk_dat': if (w.run.today.coins >= ceny.kluk) pay(w, -ceny.kluk); return this.close(w, 'kluk_chleba');
      case 'hrabe_domu': pay(w, ceny.hrabe); say(w, 'hlidka_hrabe'); return this.close(w, 'hrabe');
      case 'vyplata': story.free(); return true;
      default: {                                                        // hlášení u Brůny
        if (!data.dialogy[`hlidka.zprava.${what}`] || t.hotovo || t.krok < H.kolo.length) { story.free(); return true; }
        t.hotovo = true; const n = what === 'lez' ? 0 : ceny.hlidka + (what === 'zatcena' ? ceny.zatcena : 0) + (what === 'kluk_chleba' ? ceny.kluk : 0); if (n) pay(w, n);
        story.reward(what === 'zatcena' ? 70 : 40, 2.2); w.game.save(); w.talk(`hlidka.zprava.${what}`); return true;
      }
    }
  },
  won(w, who) {
    if (who !== 'lasicka') return false; const { story, game } = w; story.settling = true;
    story.later(1.4, () => { story.settling = false; this.fight = false; const at = game.enemies.find(e => e.id === who)?.x ?? game.player.x + 40; story.hold(); clear(w); w.add({ id: who, kind: who, x: at, facing: Math.sign(game.player.x - at) || -1, anim: 'stagger' }); story.calm(); w.talk('hlidka.lasicka.vyhra'); });
    return true;
  },
  lost(w, by) { if (by !== 'lasicka') return null; this.fight = false; w.today.hotovo = true; w.story.wilds.setGoal(null); return { talk: 'hlidka.lasicka.ko', place: 'hradby', x: CITY.hradby.spots.find(s => s.id === 'straznice').x }; },
  figure(easel, v, w) { return (v.kind === 'kluk' || v.kind === 'hrabe') && folk(easel, v, w); },
};

// --- sedmý pramen: kam voda poteče, rozhodne hrdina, a město podle toho vypadá ------------------
const { A2, A3, A4, B1, B2, B3, B4, B5, P1, P2, W4 } = C, KASNA = 800, MRIZ = 330;
const up = w => w.memo.kam === 'nahoru' || w.memo.kam === 'oba', down = w => w.memo.kam !== 'nahoru';
export const pramen = {
  id: 'pramen', mesto: true, dialogy: pick('pramen'), jmena: {}, hlasy: {}, vyska: {}, t: 0,
  enter(w) {
    if (w.id === 'trh') w.add({ id: 'kasna', kind: 'dvere', type: 'spot', x: KASNA, text: 'Kašna' });
    if (w.id === 'podbrodi' && (w.memo.stav ?? 0) >= 2) this.gate(w);
  },
  gate(w) { w.add({ id: 'mriz', kind: 'dvere', type: 'spot', x: MRIZ, text: 'Mříž' }); },
  use(w, p) { w.talk(p.id === 'kasna' ? 'pramen.kasna' : 'pramen.mriz'); },
  vars(w) { const s = w.memo.stav ?? 0; return { pramen: s, pramen_rozb: Boolean(w.memo.rozbocka), pramen_nahore: s === 4 && up(w), pramen_dole: s === 4 && down(w) }; },
  go(w, id) {
    if (!id.startsWith('@pramen_')) return false; const m = w.memo, { story } = w, step = n => { m.stav = Math.max(m.stav ?? 0, n); w.sound('ui.page'); w.game.save(); story.free(); return true; };
    const done = (kam, coins) => { if (m.stav !== 3) { story.free(); return true; } m.stav = 4; m.kam = kam; if (coins) pay(w, coins); w.unmark('mriz'); say(w, `pramen_${kam}`); w.sound('world.spring', MRIZ); story.reward(80, 2.6); w.game.save(); w.talk(`pramen.konec.${kam}`); return true; };
    switch (id) {
      case '@pramen_1': w.mark({ id: 'kapr', place: 'podbrodi', x: 716, label: 'Zeptat se Kapra', icon: 'hvezda' }); return step(1);
      case '@pramen_2': w.unmark('kapr'); this.gate(w); w.mark({ id: 'mriz', place: 'podbrodi', x: MRIZ, label: 'Mříž nad pramenem', icon: 'hvezda' }); w.mark({ id: 'klic', place: 'kovarny', x: 1190, label: 'Klíč má Struska', icon: 'klic' }); return step(2);
      case '@pramen_3': w.unmark('klic'); return step(3);
      case '@pramen_rozbocka': if (m.rozbocka || w.run.today.coins < ceny.rozbocka) { story.free(); return true; } pay(w, -ceny.rozbocka); m.rozbocka = true; w.unmark('klic'); return step(3);
      case '@pramen_nahoru': return done('nahoru', ceny.nahoru);
      case '@pramen_dolu': return done('dolu');
      case '@pramen_oba': if (!m.rozbocka) { story.free(); return true; } return done('oba');
      case '@pramen_pit': {
        const p = w.game.player, whole = m.stav === 4 && (w.id === 'trh' ? up(w) : down(w)); story.free();
        if (w.today.pil) return story.bark('hrdina', data.hlasky.pit_dost, 2.4), true;
        w.today.pil = true; p.hp = Math.min(p.maxHp, p.hp + (whole ? p.maxHp : Math.ceil(p.maxHp * .25))); w.sound('world.drink'); w.say('hrdina', whole ? data.hlasky.pit : data.hlasky.pit_malo, 2.6); w.game.save(); return true;
      }
      default: story.free(); return true;
    }
  },
  tick() { this.t++; },
  paint(easel, w, layer) {
    if (layer !== 'back') return; const put = (x, y, c, d) => easel.put(easel.wx(x), y, c, d), run = this.t * .7 | 0, wet = (i, a = B5) => (i + run) % 7 < 2 ? a : (i + run) % 7 < 4 ? A4 : A3;
    if (w.id === 'trh' && w.memo.stav === 4 && up(w) && w.visible(KASNA, 40)) for (let i = 0; i < 74; i++) { const q = i / 74; for (const s of w.memo.kam === 'oba' ? [1] : [1, 0]) put(KASNA + 1 + s + q * 21, 115 + q * q * 70 + (1 - s), wet(i)); }
    if (w.id !== 'podbrodi' || !w.visible(MRIZ, 40)) return;
    const flow = down(w), x0 = MRIZ - 20;
    for (let y = 168; y < 224; y++) for (let i = 0; i < 40; i++) { const o = i - 20, top = 188 - Math.sqrt(Math.max(0, 400 - o * o)); if (y < top) continue; const edge = y < top + 3 || i < 3 || i > 36; put(x0 + i, y, edge ? (i * 3 + y >> 2) & 1 ? B2 : B1 : flow && Math.abs(o) < 5 ? wet(y + (o & 3), B4) : flow && y > 216 ? (i + run >> 2) % 3 ? A3 : A4 : P2); }
    for (let i = 5; i < 37; i += 6) for (let y = 172; y < 223; y++) if (y > 189 - Math.sqrt(Math.max(0, 400 - (i - 20) ** 2))) { put(x0 + i, y, B3); put(x0 + i + 1, y, P1); }
    for (const y of [190, 208]) for (let i = 3; i < 37; i++) put(x0 + i, y, B3);
    if ((w.memo.stav ?? 0) < 3) for (let y = 0; y < 6; y++) for (let i = 0; i < 5; i++) put(MRIZ - 2 + i, 196 + y, y === 5 ? W4 : B4);
    if (w.memo.stav === 4 && flow) for (let k = 0; k < 6; k++) for (let y = 0; y < 4; y++) for (let i = 0; i < 3; i++) put(x0 + 5 + k * 5 + i, 209 + y, i ? W4 : B5);
  },
};
