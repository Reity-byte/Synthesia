// Výdělky ve velkém městě: kdo kde stojí, které dveře co otevřou a jak dopadnou rozhovory. Pravidla jsou v souborech vedle.
import { drawForSale, drawPerson, waresPix } from '../../art/trades-people.js';
import { purse } from '../work/place.js';
import { bookkeeperOf, canEmploy, dailyNeed, employ, letGo, missing, putIn, rounds, takeAll, toBank } from './books.js';
import { Ledger } from './ledger.js';
import { DATA, filled, inflect, wanted } from './common.js';
import { accept, active, exposed, forget, giveBack, isSpooked, offered } from './contracts.js';
import { Cards, cardsRefusal } from './cards.js';
import { Cups, Lead } from './cups.js';
import { Desk } from './desk.js';
import { Floor, floorRefusal } from './floor.js';
import { SITES, appoint, bankDebt, borrow, buySite, canGrow, canTakeOn, candidates, collect, decide, deposit, eventOf, foreclose, growCost, growSite, handsOf, loanFor, managerOf, openWith, owedFor, owned, repay, sellSite, sendAway, setManager, takeOn, till, vault, withdraw } from './land.js';
import { Shadow } from './shadow.js';
import { Shells, apprentice, leadRefusal, palecOf } from './shells.js';
import { Watch } from './watch.js';
import { watchOf, watchRefusal } from './market.js';

const SOUNDS = new Map([[Floor, 'burza'], [Desk, 'opisovna'], [Cards, 'karty'], [Shadow, 'stopovani']]);     // podle čeho zvuk pozná, kde hrdina je
const DOORS = { burza: ['Burza', Floor, floorRefusal], opisovna: ['Opisovna', Desk, null], dum_sedmi: ['Karty v Domě Sedmi', Cards, cardsRefusal] };
const STAFF = { banka: ['truhlova', 'Banka'], pozemky: ['kolik', 'Prodej pozemků'], kout: ['nitka', 'Nitka'] };
/** Kdo nemá dveře: [čtvrť, volné místo, štítek]. */
const STREET = { palec: ['podbrodi', 'clovek-2', 'Skořápky'], jitka: ['trh', 'clovek-4', 'Drábka Jitka'], souckova: ['vahy', 'clovek-4', 'Účetní'] };
const BESIDE = 30, live = filled({}), scenes = new WeakMap(), at = w => scenes.get(w);
const cap = s => s[0].toUpperCase() + s.slice(1);

/** Čísla a slova do rozhovorů podle toho, u kterých dveří se mluví. */
function values(w) {
  const { run } = w, s = at(w) ?? {}, b = vault(run), v = { ulozeno: inflect(b.ulozeno), bdluh: inflect(bankDebt(run)), splatno: b.splatno, pujcka: inflect(loanFor(run)), vratit: inflect(owedFor(loanFor(run))), spravce: s.site ? managerOf(run, s.site)?.jmeno ?? '' : '', sp_a: s.site && managerOf(run, s.site)?.rod === 'ona' ? 'a' : '', zabaveno: s.lost ? SITES[s.lost].nazev : '', zapomenout: inflect(wanted(run) * DATA.zakazky.zapomenout), vratit_nitce: inflect(s.paidBack ?? 0) };
  const u = bookkeeperOf(run); Object.assign(v, { uc_truhla: inflect(u?.truhla ?? 0), uc_chybi: inflect(missing(run)), uc_dluh: inflect(u?.dluh ?? 0), uc_denne: inflect(dailyNeed(run)) });
  const id = active(run) ?? offered(run), t = id && DATA.zakazky.cile[id]; if (t) Object.assign(v, { cil: DATA.jmena[t.kdo], cil_cena: cap(inflect(t.cena)), cil_duvod: t.duvod });
  const site = s.site && SITES[s.site]; if (!site) return v; const own = owned(run)[s.site], kinds = Object.entries(site.druhy);
  Object.assign(v, { zam: site.lidi, misto: site.nazev, mzda: inflect(site.mzda), druh_a: kinds[0][1].nazev, druh_b: kinds[1][1].nazev });
  (s.site && !managerOf(run, s.site) ? candidates(run) : []).forEach((m, i) => { v[`sp_${i}`] = `${m.jmeno}. ${['Skoro nemluví', 'Mluví, když musí', 'Umí to s lidmi'][m.umi.rec < 3 ? 0 : m.umi.rec < 5 ? 1 : 2]}.`; });
  if (own?.druh) { const e = s.event; Object.assign(v, { kasa: inflect(till(run, s.site)), rozsirit: inflect(growCost(s.site)), druh_jiny: kinds.find(([k]) => k !== own.druh)[1].koho, ud_text: e?.text, ud_0: e?.volby[0].text, ud_1: e?.volby[1].text, ud_2: e?.volby[2]?.text, ud_odpoved: s.answer }); } return v;
}
/** Rozhovory čte příběh rovnou z těchto uzlů, proto se čísla doplní těsně před řečí. */
function talk(w, id) { Object.assign(live, filled(values(w))); for (const [k, n] of Object.entries(live)) Object.assign(prace.dialogy[k], n); w.talk(id); return true; }
function openDoor(w, id) {
  const [, Kind, refusal] = DOORS[id], { story } = w, no = refusal?.(w.run); if (no) { w.sound('ui.deny'); return w.say(id === 'burza' ? 'vazka' : 'hlas', no, 3.6); }
  open(w, Kind);
}
function street(w, Kind, no, who) { w.story.free(); if (no) { w.sound('ui.deny'); w.say(who, no, 3.6); } else open(w, Kind); return true; }
function open(w, Kind) {
  const { story } = w; let activity; const ctx = { game: w.game, ui: story.ui, story, sound: story.sound, music: story.music, stage: story.hooks.stage?.(), done: () => activity.done() };
  activity = new Kind(ctx); activity.where ??= SOUNDS.get(Kind); w.open(activity);
}

export const prace = {
  id: 'prace', mesto: true, dialogy: structuredClone(DATA.dialogy), jmena: { ...DATA.jmena, hlas: 'Hlas za dveřmi' },
  hlasy: { vazka: ['vrana', 1.15], truhlova: ['licha', 1.1], kolik: ['pytlik', .9], kanka: ['kvicala', .75], nitka: ['licha', .85], marka: ['cvrcek', 1.1], vit: ['jira', 1.1], bohous: ['jira', .85], trasak: ['cvrcek', .85], kamila: ['kvicala', 1.05], mlcoch: ['zvon', 1.2], vozka: ['jira', .95], smir: ['vrana', .75], berta: ['dura', 1.15], lih: ['kvicala', .95], hata: ['vrana', 1.2], kvido: ['pytlik', 1.05], palec: ['cvrcek', .95], jitka: ['dura', 1], souckova: ['licha', .95], kluk: ['cvrcek', 1.35], zakaznik: ['dav', 1.05], prichozi: ['dav', 1], neznamy: ['dav', .8], hlas: ['dav', .8] },
  vyska: { truhlova: 40, kolik: 40, nitka: 40, marka: 40, vit: 42, bohous: 42, palec: 42, jitka: 40, souckova: 40 },

  /** Každé ráno, ať hrdina spal kdekoli: účetní obejde podniky. Když jí něco chybí, hrdina na to myslí. */
  rano(run, story) { const page = rounds(run), u = bookkeeperOf(run), { slova } = DATA.ucetni; if (page && (u.stoji || missing(run))) story.later(4.5, () => story.bark('hrdina', u.stoji ? slova.stoji : slova.chybi, 3.4)); },
  /** Úkol pro mapu, když mzdy nemá kdo zaplatit. */
  ukoly(w) { const u = w.run && bookkeeperOf(w.run); return u && (u.stoji || missing(w.run)) ? [{ id: 'mzdy', druh: 'ukol', nazev: DATA.ucetni.slova.ukol, text: DATA.ucetni.slova.ukol_text.replace('{kolik}', inflect(missing(w.run) + u.dluh)), place: 'vahy', x: 1680 }] : []; },
  enter(w) {
    rounds(w.run);                                  // po návratu ze smrti se ráno opakuje, obchůzka taky
    const s = { t: 0, sites: [] }; scenes.set(w, s); if (!w.at) return;
    for (const [id, [label]] of Object.entries(DOORS)) { const d = w.at(id); if (d) { w.add({ id, kind: 'dvere', type: 'spot', x: d.x, text: label }); w.mark({ id, x: d.x, label, icon: 'dum', known: false }); } }
    for (const [id, [who, label]] of Object.entries(STAFF)) { const d = w.at(id); if (d) { w.add({ id: who, kind: who, x: d.x + (id === 'kout' ? 0 : BESIDE), text: 'Promluvit', facing: -1 }); w.add({ id, kind: 'dvere', type: 'spot', x: d.x, text: label }); w.mark({ id, x: d.x, label, icon: id === 'kout' ? 'otaznik' : 'dum', known: false }); } }
    for (const [id, [place, spot, label]] of Object.entries(STREET)) { const d = w.id === place && w.at(spot); if (d) { w.add({ id, kind: id, x: d.x, text: 'Promluvit', facing: -1 }); w.mark({ id, x: d.x, label, icon: 'otaznik', known: false }); } }
    for (const id of Object.keys(SITES)) { const d = w.at(id); if (!d) continue; s.sites.push({ id, x: d.x, y: w.ground(d.x) }); w.mark({ id, x: d.x, label: SITES[id].nazev, icon: 'obchod', known: false }); }
    prace.staff(w);
  },
  /** Dveře jsou obsazené vždycky, jinak by je město zavřelo. Kdo podnik vlastní, na toho u nich čeká jeho člověk. */
  staff(w) {
    for (const { id, x } of at(w).sites) { const who = SITES[id].lidi, mine = owned(w.run)[id]; w.remove(id); w.remove(who); w.add({ id, kind: 'dvere', type: 'spot', x, text: mine ? cap(SITES[id].nazev) : 'Na prodej' }); if (mine) w.add({ id: who, kind: who, x: x + BESIDE, text: 'Promluvit', facing: -1, site: id }); }
  },
  leave(w) { scenes.delete(w); },
  update(w, dt) { const s = at(w); if (s?.paid && (s.paid.t += dt) > 2.2) s.paid = null; },
  tick(w) { const s = at(w); if (s) s.t += 1 / 60; },
  use(w, prop) {
    if (prop.id in DOORS) return openDoor(w, prop.id); const s = at(w); s.site = prop.site ?? (prop.id in SITES ? prop.id : null);
    if (prop.id in SITES && !owned(w.run)[prop.id]) return talk(w, 'prace.podnik.volny'); return talk(w, prace.talkOf(w, STAFF[prop.id]?.[0] ?? SITES[prop.id]?.lidi ?? prop.kind));
  },
  talkOf(w, id) {
    const s = at(w), { run } = w; if (!s) return;
    if (id === 'truhlova') { const lost = foreclose(run); if (lost) { s.lost = lost; w.game.save(); return 'prace.truhlova.zabaveno'; } return 'prace.truhlova'; }
    if (id === 'kolik' || id === 'palec' || id === 'jitka' || id === 'souckova') return `prace.${id}`;
    if (id === 'nitka') { const back = exposed(run); if (back !== null) { s.paidBack = back; w.game.save(); return 'prace.provaleno'; } return 'prace.nitka'; }
    const site = Object.keys(SITES).find(k => SITES[k].lidi === id); if (!site) return; s.site = site; return owned(run)[site]?.druh ? 'prace.podnik' : 'prace.podnik.zacatek';
  },
  vars(w) {
    const { run } = w; if (!run) return {}; const s = at(w) ?? {}, mine = owned(run), own = s.site && mine[s.site], w_ = wanted(run), event = own?.druh ? eventOf(run, s.site) : null, coins = run.today.coins;
    return { ulozeno: vault(run).ulozeno, bdluh: bankDebt(run), ma_na_bdluh: coins >= bankDebt(run), ma_stanek: Boolean(mine.stanek), ma_dilna: Boolean(mine.dilna), ma_sklad: Boolean(mine.sklad), neco_ma: Object.keys(mine).length > 0, prvni_podnik: Object.keys(mine).length === 1,
      kasa: own ? till(run, s.site) : 0, ppovest: own?.povest ?? 0, jde_rozsirit: Boolean(own?.druh && canGrow(run, s.site)), udalost: Boolean(event), ud_tri: (s.event?.volby.length ?? 0) > 2,
      sp: own?.druh ? candidates(run).length : 0, ma_spravce: Boolean(s.site && managerOf(run, s.site)), palec_uci: apprentice(run), palec_zna: palecOf(run).celkem > 0, palec_vedl: palecOf(run).vedl > 0, uc_ma: Boolean(bookkeeperOf(run)), uc_lze: canEmploy(run), uc_chybi: missing(run), uc_stoji: Boolean(bookkeeperOf(run)?.stoji), uc_truhla: bookkeeperOf(run)?.truhla ?? 0, uc_dnes: bookkeeperOf(run)?.kniha.at(-1)?.den === run.today.day, uc_banka: Boolean(bookkeeperOf(run)?.banka), uc_kniha: bookkeeperOf(run)?.kniha.length ?? 0,
      zam_on: s.site !== 'stanek', lidi: s.site ? handsOf(run, s.site) : 0, lidi_jde: Boolean(own && canTakeOn(run, s.site)), jitka_zna: watchOf(run).den > 0, kluk_rekl: w.memo?.kluk === 1,
      zak: Boolean(active(run)), zak_volno: Boolean(offered(run)), vecer: run.today.minutes >= DATA.zakazky.od && !isSpooked(run), hledany: w_, ma_na_zapomenuti: coins >= w_ * DATA.zakazky.zapomenout };
  },
  go(w, id) {
    if (!id?.startsWith('@prace_')) return false; const s = at(w), { run, story } = w, before = run.today.coins, k = id.slice(7);
    if (!s) { story.free(); return true; }
    const done = next => { const by = run.today.coins - before; if (by) { s.paid = { amount: by, t: 0 }; w.sound(by > 0 ? 'world.coin.gain' : 'world.coin.spend'); } w.game.save(); if (next) return talk(w, next); story.free(); return true; }, [what, arg] = k.split(/_(.*)/);
    switch (what) {
      case 'uloz': deposit(run, arg === 'vse' ? run.today.coins : 50); return done('prace.truhlova.hotovo');
      case 'vyber': withdraw(run, arg === 'vse' ? Infinity : 50); return done('prace.truhlova.hotovo');
      case 'pujcit': borrow(run); return done('prace.truhlova.hotovo');
      case 'splatit': repay(run); return done('prace.truhlova.hotovo');
      case 'koupit': if (!buySite(run, arg)) return done(); prace.staff(w); w.sound('world.door'); return done('prace.kolik.koupeno');
      case 'prodat': sellSite(run, arg); prace.staff(w); return done('prace.kolik.prodano');
      case 'druh': openWith(run, s.site, Object.keys(SITES[s.site].druhy)[+arg]); return done();
      case 'zmenit': { const own = owned(run)[s.site]; collect(run, s.site); openWith(run, s.site, Object.keys(SITES[s.site].druhy).find(q => q !== own.druh)); return done(); }
      case 'vybrat': collect(run, s.site); return done('prace.podnik');
      case 'rozsirit': growSite(run, s.site); return done('prace.podnik.vetsi');
      case 'udalost': s.event = eventOf(run, s.site); return s.event ? talk(w, 'prace.udalost') : done();
      case 'ud': s.answer = decide(run, s.site, +arg)?.odpoved ?? ''; return done('prace.odpoved');
      case 'spravce': return done(appoint(run, s.site, candidates(run)[+arg]) ? 'prace.spravce.je' : 'prace.podnik');
      case 'odvolat': collect(run, s.site); setManager(run, s.site, null); return done('prace.spravce.konec');
      case 'pribrat': takeOn(run, s.site); return done('prace.podnik.lide');
      case 'propustit': sendAway(run, s.site); return done('prace.podnik.lide');
      case 'uc': switch (arg) {
        case 'najmout': employ(run); return done('prace.souckova.najata');
        case 'vydej': takeAll(run); return done('prace.souckova.vydano');
        case 'banka': toBank(run, true); return done('prace.souckova.banka');
        case 'truhla': toBank(run, false); return done('prace.souckova.truhla');
        case 'konec': letGo(run); return done('prace.souckova.konec');
        case 'kniha': story.free(); open(w, Ledger); return true;
        default: putIn(run, Number(arg)); return done('prace.souckova.dosypano');
      }
      case 'skorapky': return street(w, Cups, new Shells(run).closed ? DATA.skorapky.slova.konec : new Shells(run).poor ? DATA.skorapky.slova.chudy : null, 'palec');
      case 'stul': return street(w, Lead, leadRefusal(run), 'palec');
      case 'hlidat': return street(w, Watch, watchRefusal(run), 'jitka');
      case 'nabidka': return talk(w, offered(run) ? 'prace.nabidka' : 'prace.nitka.nic');
      case 'prijmout': accept(run); return done('prace.prijato');
      case 'vratit': giveBack(run); return done('prace.vracen');
      case 'zapomenout': forget(run); return done('prace.zapomenuto');
      case 'sledovat': story.free(); open(w, Shadow); return true;
      default: return done();
    }
  },

  paint(easel, w, layer) {
    const s = at(w); if (!s || layer !== 'back') return; const put = (x, y, c, d) => easel.put(x - easel.cam, y, c, d);
    for (const { id, x, y } of s.sites) { if (!w.visible(x, 90)) continue; const own = owned(w.run)[id]; if (!own) drawForSale(put, x - 30, y, s.t); else if (own.druh) easel.blit(waresPix(own.druh, own.stupen), x - easel.cam - 100, y - 61, { depth: 1 }); }
  },
  figure(easel, view, w) { const s = at(w); if (!s || !(view.kind in prace.vyska)) return false; easel.figure(drawPerson(view.kind, { t: s.t, talking: w.story.ui.screen === 'talk' && w.story.hooks.stage?.().speaker === view.kind }), view.x, view.y, Math.sign(w.game.player.x - view.x) || view.facing); return true; },
  /** Měšec se ukáže, když se u dveří platí. */
  overlay(w, ctx) { const s = at(w); if (s?.paid) purse(ctx, w.run.today.coins, s.paid, s.t); },
};
