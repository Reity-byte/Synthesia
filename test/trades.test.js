// Výdělky ve velkém městě: naslepo se prodělá, kdo se dívá, vydělá, a nikde není díra na peníze.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/velke-vydelky.json' with { type: 'json' };
import { createRun, die, startNextDay } from '../core/src/save.js';
import { inForm } from '../art/look.js';
import { textPixels, measure } from '../ui/src/font.js';
import { wrap } from '../ui/src/dialogue.js';
import { keepOf, memoOf, setWanted, wanted } from '../game/trades/common.js';
import { Exchange, FIRMS, newsOf, priceOf } from '../game/trades/shares.js';
import * as land from '../game/trades/land.js';
import { Shift, bannedOn, refusal, thanks, visitor } from '../game/trades/papers.js';
import { Table, deal, resolve } from '../game/trades/liar.js';
import { accept, active, exposed, finish, forget, offered, TARGETS } from '../game/trades/contracts.js';
import { Cards } from '../game/trades/cards.js';
import { Desk } from '../game/trades/desk.js';
import { Floor } from '../game/trades/floor.js';
import { Shadow } from '../game/trades/shadow.js';
import { Shells, Hustle, apprentice, follow as followPea, leadRefusal, round } from '../game/trades/shells.js';
import { LANES, Market, watchRefusal } from '../game/trades/market.js';
import { Cups, Lead } from '../game/trades/cups.js';
import { Watch } from '../game/trades/watch.js';
import { benchOf, catchUp, found, hire, payWages } from '../game/guild/rules.js';
import * as books from '../game/trades/books.js';
import { Ledger, linesOf } from '../game/trades/ledger.js';
import { HIDES } from '../art/trades-street.js';
import { prace } from '../game/trades/system.js';

const run = (coins = 0, day = 1, seed = 4242) => { const r = createRun({ difficulty: 'normal', today: { coins, day } }); keepOf(r).seed = seed; return r; };
const closeAll = x => { for (const id of FIRMS) while (x.held(id)) x.held(id) > 0 ? x.down(id) : x.up(id); };

test('burza: naslepo se prodělá, s ověřenou zprávou vydělá', () => {
  const play = plan => { let sum = 0; for (let s = 1; s <= 60; s++) { const r = run(500, 1, s * 7919); for (let d = 0; d < 20; d++) { const x = new Exchange(r); closeAll(x); for (const [id, k] of plan(x, r, s * 31 + d)) for (let i = 0; i < 10; i++) k > 0 ? x.up(id) : x.down(id); startNextDay(r); } closeAll(new Exchange(r)); sum += r.today.coins - 500; } return sum / 60 / 20; };
  const blind = play((x, r, k) => [[FIRMS[k % 6], k % 4 < 2 ? 1 : -1]]), wise = play((x, r) => r.today.coins < 60 ? [] : x.news().map((z, i) => [z.firma, x.verify(i) ? z.smer : -z.smer]));
  assert.ok(blind < -3, `naslepo ${blind}`); assert.ok(wise > 4 && wise < 40, `s ověřením ${wise}`);
});
test('burza: koupit a hned prodat nic nevynese, ztráta sázky na pád nepřekročí zálohu', () => {
  const r = run(900), x = new Exchange(r); for (const id of FIRMS) { for (const [a, b] of [['up', 'down'], ['down', 'up']]) { const was = r.today.coins; x[a](id); x[b](id); assert.ok(r.today.coins < was); assert.equal(x.held(id), 0); } }
  for (let i = 0; i < 12; i++) x.down('lod'); assert.equal(x.held('lod'), -10); const kept = r.today.coins; x.state.otresy.push({ firma: 'lod', den: 2, sila: 2 }); startNextDay(r); const y = new Exchange(r); assert.deepEqual(y.settle(), ['lod']); assert.equal(r.today.coins, kept);
  for (let d = 1; d < 200; d++) for (const id of FIRMS) { const p = priceOf(5, id, d); assert.ok(p >= data.burza.podily[id].cena * .45 && p <= data.burza.podily[id].cena * 2.2, `${id} ${d}: ${p}`); }
});
test('burza: den po smrti je stejný a ověřené zprávy si hrdina pamatuje', () => {
  const r = run(100, 4); r.dayStart = structuredClone(r.today); const x = new Exchange(r), price = x.price('dul'); x.verify(0); x.up('lod'); die(r); const y = new Exchange(r);
  assert.equal(y.price('dul'), price); assert.ok(y.known(0) && !y.known(1)); assert.equal(y.held('lod'), 0); assert.equal(r.today.coins, 100); assert.notEqual(newsOf(1, 3)[0].firma, newsOf(1, 3)[1].firma);
});
test('pomluva pohne cenou, nebo za ni přijde pokuta a zákaz', () => {
  let moved = 0, fined = 0;
  for (let s = 1; s < 60; s++) { const r = run(200, 3, s * 101), x = new Exchange(r); x.rumour('nit', -1); assert.ok(x.rumoured); assert.equal(x.caught(), null); startNextDay(r); const y = new Exchange(r), plain = priceOf(y.seed, 'nit', 4), fine = y.caught(); if (fine === null) { moved++; assert.ok(y.price('nit', 4, 0) < plain); } else { fined++; assert.equal(fine, data.burza.pokuta); assert.ok(y.banned); assert.equal(y.price('nit', 4, 0), plain); } }
  assert.ok(moved > 20 && fined > 10, `${moved} / ${fined}`);
});

test('podnik: vrátí se za jeden až tři týdny, koupit a prodat nevydělá, plná kasa nepřibývá', () => {
  for (const [id, site] of Object.entries(land.SITES)) {
    const r = run(site.cena); assert.ok(land.buySite(r, id)); assert.ok(!land.buySite(r, id)); land.sellSite(r, id); assert.ok(r.today.coins < site.cena);
    for (const druh of Object.keys(site.druhy)) { const q = run(site.cena, 1, 77); land.buySite(q, id); land.openWith(q, id, druh); assert.equal(land.till(q, id), 0); let days = 0; while (q.today.coins < site.cena && days < 60) { startNextDay(q); days++; land.collect(q, id); } assert.ok(days >= 7 && days <= 21, `${id} ${druh}: ${days} dní`); }
    const q = run(site.cena); land.buySite(q, id); land.openWith(q, id, Object.keys(site.druhy)[0]); for (let d = 0; d < 20; d++) startNextDay(q); const one = site.druhy[Object.keys(site.druhy)[0]].den; assert.ok(land.till(q, id) < one * 6.5); land.setManager(q, id, 'x'); assert.ok(land.till(q, id) > one * 9);
  }
});
test('rozhodnutí je jedno za den a projeví se na pověsti', () => {
  const r = run(400); land.buySite(r, 'stanek'); land.openWith(r, 'stanek', 'polevka'); assert.equal(land.eventOf(r, 'stanek'), null); startNextDay(r);
  const e = land.eventOf(r, 'stanek'), i = e.volby.findIndex(v => v.povest > 0); assert.ok(i >= 0); land.decide(r, 'stanek', i); assert.equal(land.owned(r).stanek.povest, 1); assert.equal(land.eventOf(r, 'stanek'), null); startNextDay(r); assert.ok(land.eventOf(r, 'stanek'));
  for (const u of data.podniky.udalosti) assert.ok(u.volby.length >= 2 && u.volby.some(v => (v.povest ?? 0) >= 0));
});
test('banka: úschova sedí na groš, dluh roste a po prodlení vezme podnik', () => {
  const r = run(130); land.deposit(r, 100); assert.deepEqual([r.today.coins, land.vault(r).ulozeno], [30, 100]); land.withdraw(r, 500); assert.equal(r.today.coins, 130);
  land.borrow(r); assert.equal(r.today.coins, 230); assert.equal(land.bankDebt(r), 120); land.borrow(r); assert.equal(r.today.coins, 230); land.buySite(r, 'stanek');
  for (let d = 0; d < 7; d++) startNextDay(r); assert.equal(land.bankDebt(r), 126); assert.equal(land.foreclose(r), null); for (let d = 0; d < 4; d++) startNextDay(r); assert.equal(land.foreclose(r), 'stanek'); assert.equal(land.bankDebt(r), 0); assert.ok(!land.owned(r).stanek);
});

test('opisovna: chyba je vždy vidět, správné papíry sedí a pravidla přibývají', () => {
  const kinds = [new Set(), new Set(), new Set(), new Set()];
  for (let level = 0; level < 4; level++) for (let d = 1; d < 80; d++) for (let i = 0; i < 8; i++) {
    const p = visitor(9, d, i, level), wrong = { pecet: p.pecet !== 'zvon', naklad: p.naklad !== p.papir, den: p.do < d, jmeno: p.rika !== p.jmeno, zakazany: level > 2 && p.jmeno === bannedOn(9, d) }, list = Object.keys(wrong).filter(k => wrong[k]);
    assert.deepEqual(list, p.chyba ? [p.chyba] : []); if (p.chyba) kinds[level].add(p.chyba); else assert.equal(p.uplatek, 0);
  }
  assert.deepEqual(kinds.map(k => k.size), [2, 3, 4, 5]);
});
test('opisovna: čistá směna platí, tři chyby končí a úplatky přivedou kontrolu', () => {
  const r = run(0); r.today.minutes = 600; assert.equal(refusal(r), null); const s = new Shift(r); while (!s.done) s.judge(s.now.chyba ? 'odmitnout' : 'pustit'); const end = s.finish(); assert.equal(end.plat, 32); assert.equal(end.konec, 'dobre'); assert.equal(refusal(r), data.opisovna.hotovo); assert.equal(memoOf(r).opisovna.smen, 1);
  const q = run(0); q.today.minutes = 600; refusal(q); const t = new Shift(q); while (!t.done) t.judge(t.now.chyba ? 'pustit' : 'odmitnout'); assert.equal(t.i, 3); assert.equal(t.finish().konec, 'vyhozen');
  let caught = 0; for (let k = 1; k < 60; k++) { const b = run(100, 2, k * 13); b.today.minutes = 600; refusal(b); memoOf(b).opisovna.uplatku = 3; memoOf(b).opisovna.den = 1; if (refusal(b)?.kontrola) { caught++; assert.equal(refusal(b), data.opisovna.zakaz); } } assert.ok(caught > 25 && caught < 50, `${caught}`);
});

test('karty: bez dívání se prodělá, čtení tváře vydělá a nic nestojí víc, než je na stole', () => {
  const night = how => { let sum = 0; for (let s = 1; s <= 300; s++) { const r = run(1000, 1 + s % 3, s * 31337), t = new Table(r); t.sit(); for (let i = 0; i < 13 && !t.closed; i++) { const h = t.deal(); t.play(how(h, data.karty.hraci[t.who])); } sum += r.today.coins - 1000; } return sum / 300; };
  const read = (h, p) => Object.keys(data.karty.ruce).find(k => p[k] === h.gesto);
  assert.ok(night(() => 'dorovnat') < -5); assert.ok(night(() => 'prihodit') < -5); const good = night((h, p) => ({ slaba: h.mine >= 3 ? 'prihodit' : 'dorovnat', silna: h.mine >= 8 || !h.sazi ? 'dorovnat' : 'slozit', stredni: h.mine >= 6 ? 'prihodit' : 'dorovnat' })[read(h, p)]); assert.ok(good > 3 && good < 25, `${good}`);
  for (let i = 0; i < 200; i++) for (const co of ['slozit', 'dorovnat', 'prihodit']) assert.ok(resolve(deal(3, 1, i, 'mlcoch'), co).zisk >= -14);
});
test('karty: gesto si hrdina spojí, až ho uvidí dvakrát, a po smrti zná karty z minula', () => {
  const r = run(500, 2); r.dayStart = structuredClone(r.today); const t = new Table(r), first = t.deal().his; t.play('dorovnat'); for (let i = 0; i < 12 && !t.closed; i++) { t.deal(); t.play('dorovnat'); } assert.ok(Object.keys(t.read).length > 0);
  die(r); const u = new Table(r); u.deal(); assert.equal(u.recall, first); assert.ok(Object.keys(u.read).length > 0);
});

test('zakázky: každá cesta má svou cenu a cíle docházejí', () => {
  const ends = {}; for (const how of ['splnit', 'varovat', 'nahrat', 'udat']) { const r = run(0); assert.equal(accept(r), 'vozka'); assert.equal(active(r), 'vozka'); assert.equal(offered(r), null); ends[how] = finish(r, how).coins; assert.equal(offered(r), null); if (how === 'splnit') { assert.equal(wanted(r), 2); const x = new Exchange(r); startNextDay(r); assert.ok(x.price('vozka', 2, 0) < priceOf(x.seed, 'vozka', 2)); } if (how === 'udat') assert.ok(r.today.flags.dum_nepritel); }
  assert.ok(ends.nahrat > ends.splnit && ends.splnit > ends.udat && ends.udat > ends.varovat);
  const r = run(0); for (let k = 0; k < TARGETS.length; k++) { while (!offered(r)) startNextDay(r); accept(r); finish(r, 'varovat'); } for (let d = 0; d < 20; d++) startNextDay(r); assert.equal(offered(r), null);
  let out = 0; for (let s = 1; s < 60; s++) { const q = run(200, 1, s * 17); accept(q); finish(q, 'nahrat'); assert.equal(exposed(q), null); startNextDay(q); startNextDay(q); if (exposed(q) !== null) out++; } assert.ok(out > 14 && out < 40, `${out}`);
});
test('hledanost časem vyprchá a dá se zaplatit', () => {
  const r = run(60); setWanted(r, 2); assert.equal(wanted(r), 2); startNextDay(r); startNextDay(r); assert.equal(wanted(r), 1); assert.ok(forget(r)); assert.equal(r.today.coins, 60 - data.zakazky.zapomenout); assert.equal(wanted(r), 0);
});

/** Obrazovka bez plátna: jen pravidla a klávesy. */
function room(Kind, r) {
  const talks = [], ui = { screen: 'hud', show(s, d) { ui.screen = s; if (s === 'talk') talks.push(d); } }, seen = { gone: 0 }; let a;
  a = new Kind({ game: { run: r, save() {} }, ui, story: { vars: () => ({}), reward(n) { seen.xp = n; } }, sound() {}, done() { seen.gone++; } });
  const go = (s, each) => { for (let i = 0; i < s * 60 && !seen.gone; i++) { a.update(1 / 60); each?.(); } }, tap = k => { a.action(k, true); a.action(k, false); }, end = id => a.talkEnd(id);
  return { a, ui, talks, seen, go, tap, end };
}
test('burza jde ovládat klávesami i myší a Esc vede ven', () => {
  const r = run(500); r.today.minutes = 600; const q = room(Floor, r); q.go(1); q.tap('jump'); q.tap('jump'); assert.equal(q.a.market.held('nit'), 2); q.tap('right'); q.tap('down'); assert.equal(q.a.market.held('vozka'), -1); assert.ok(q.a.point(326, 100, true)); assert.equal(q.a.id, 'lod');
  q.tap('interact'); assert.equal(q.ui.screen, 'talk'); q.end('@prace_zpravy'); q.end('@prace_overit_0'); assert.ok(q.a.market.known(0)); q.end('@prace_zpravy'); q.end('@prace_zpet'); assert.equal(q.ui.screen, 'hud'); q.a.back(); assert.equal(q.seen.gone, 1);
});
test('opisovna: celá směna od pozdravu po výplatu; kdo nedělá nic, dostane padáka', () => {
  const r = run(0); r.today.minutes = 600; const q = room(Desk, r); q.go(1); assert.equal(q.ui.screen, 'talk'); q.end('@prace_smena'); q.go(60, () => { if (q.a.state === 'judge') q.tap(q.a.v.chyba ? 'left' : 'right'); }); assert.equal(q.seen.gone, 1); assert.equal(r.today.coins, 32); assert.ok(q.seen.xp > 0);
  const lazy = room(Desk, Object.assign(run(0), {})); lazy.a.run.today.minutes = 600; lazy.go(1); lazy.end('@prace_odejit'); assert.equal(lazy.seen.gone, 1);
  const s = run(0); s.today.minutes = 600; const z = room(Desk, s); z.go(1); z.end('@prace_smena'); z.go(90); assert.equal(z.seen.gone, 1); assert.equal(s.today.coins, 0);
});
test('karty: večer jde odehrát a kdo nemá na sázku, vstane', () => {
  const r = run(30); r.today.minutes = 1100; const q = room(Cards, r); q.go(200, () => { q.a.state === 'read' ? q.tap('interact') : q.a.state === 'result' && q.a.st > .6 && q.tap('interact'); }); assert.equal(q.seen.gone, 1); assert.ok(r.today.coins >= 0);
});
/** Kdo sleduje: opatrný drží odstup a při ohlédnutí se schová, hloupý běží. */
function follow(clever, seed) {
  const r = run(0, 1, seed); accept(r); r.today.minutes = 1100 + seed % 60; const q = room(Shadow, r), { a } = q, set = (k, on) => a.held.has(k) !== on && a.action(k, on); let shown = null;
  q.go(110, () => { if (q.ui.screen === 'talk') { shown ??= q.talks.at(-1).start; return; } const gap = a.foe.x - a.hero.x; if (!clever) { set('right', true); return; }
    const danger = a.foe.state === 'wary' || a.foe.state === 'look'; const near = HIDES.reduce((m, h) => Math.abs(h - a.hero.x) < Math.abs(m - a.hero.x) ? h : m), off = near - a.hero.x;
    if (danger && Math.abs(off) < 10) { set('right', false); set('left', false); return set('down', true); } set('down', false);
    if (danger) { set('right', off > 0); return set('left', off < 0); } set('left', false); set('right', gap > 125); });
  return shown;
}
test('sledování: opatrný se dozví pravdu, kdo běží, toho uvidí', () => {
  const good = [], bad = []; for (let s = 1; s <= 8; s++) { good.push(follow(true, s * 7)); bad.push(follow(false, s * 7)); }
  assert.ok(good.filter(x => x === 'prace.volba').length >= 5, good.join()); assert.ok(bad.every(x => x === 'prace.utekl'), bad.join());
});

test('rozhovory vedou někam, písmo je umí a vejdou se', () => {
  const nodes = data.dialogy, all = []; const known = new Set(Object.keys(data.jmena)); known.add('mysl');
  for (const [id, n] of Object.entries(nodes)) { for (const g of [n.do, ...(n.volby ?? []).map(v => v.do)].filter(Boolean)) assert.ok(g[0] === '@' ? g === '@konec' || g.startsWith('@prace_') : nodes[g], `${id}: ${g}`); assert.ok(n.do || n.volby); for (const r of n.radky) { assert.ok(known.has(r.kdo) || r.kdo[0] === '{', r.kdo); all.push(r.text); } if (n.volby) { assert.ok(n.volby.some(v => !v.kdyz), id); for (const v of n.volby) { all.push(v.text); assert.ok(measure(v.text) < 380); } } }
  const walk = o => { if (typeof o === 'string') all.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; for (const k of ['burza', 'podniky', 'opisovna', 'karty', 'zakazky', 'kapsari', 'skorapky', 'ucetni']) walk(data[k]);
  for (const text of all) { for (const ch of inForm(text).replace(/\{\w+\}/g, '')) if (ch.trim() && ch !== '?' && ch !== '_') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${text}: ${ch}`); assert.ok(wrap(text, 214).length <= 4, text); }
});
test('systém: dveře, lidé a podnik ve čtvrti', () => {
  const props = new Map(), r = run(900), talks = [], story = { ui: { screen: 'hud' }, hooks: {}, free() {} }, w = { run: r, story, game: { run: r, save() {}, player: { x: 0 } }, at: id => ({ burza: { x: 100 }, stanek: { x: 300 }, kout: { x: 500 }, banka: { x: 700 }, pozemky: { x: 900 } })[id] ?? null, ground: () => 224, add: p => props.set(p.id, p), remove: id => props.delete(id), mark() {}, talk: id => talks.push(id), say(...a) { talks.push(a); }, sound() {}, visible: () => true };
  prace.enter(w); assert.deepEqual([...props.keys()].sort(), ['banka', 'burza', 'kolik', 'kout', 'nitka', 'pozemky', 'stanek', 'truhlova']); r.today.minutes = 1300; prace.use(w, props.get('burza')); assert.equal(talks.at(-1)[0], 'vazka');
  prace.use(w, props.get('stanek')); assert.equal(talks.at(-1), 'prace.podnik.volny'); assert.ok(prace.go(w, '@prace_koupit_stanek')); assert.equal(r.today.coins, 720); assert.ok(props.has('marka') && props.get('stanek').text !== 'Na prodej');
  prace.use(w, props.get('marka')); assert.equal(talks.at(-1), 'prace.podnik.zacatek'); prace.go(w, '@prace_druh_1'); startNextDay(r); startNextDay(r); prace.use(w, props.get('marka')); assert.equal(talks.at(-1), 'prace.podnik'); assert.ok(prace.vars(w).kasa > 0 && prace.vars(w).udalost); prace.go(w, '@prace_vybrat'); assert.equal(prace.vars(w).kasa, 0);
  prace.go(w, '@prace_udalost'); assert.equal(talks.at(-1), 'prace.udalost'); assert.ok(!JSON.stringify(prace.dialogy['prace.udalost']).includes('undefined')); prace.go(w, '@prace_ud_0'); assert.equal(talks.at(-1), 'prace.odpoved'); assert.ok(!prace.go(w, '@sber_x')); prace.leave(w); assert.ok(prace.go(w, '@prace_vybrat'));
});

test('skořápky: naslepo se prodělá, kdo sleduje hrášek i rukáv, vyhraje a víc než banku si neodnese', () => {
  const day = how => { let sum = 0; for (let s = 1; s <= 200; s++) { const r = run(300, 1, s * 911), g = new Shells(r); for (let i = 0; i < 14 && !g.closed; i++) g.guess(how(g.deal(), i)); assert.ok(r.today.coins <= 300 + data.skorapky.banka); sum += r.today.coins - 300; } return sum / 200; };
  const blind = day((d, i) => i % 3), eyes = day(d => d.trik === null ? followPea(d) : 'rukav'), half = day(d => followPea(d)); assert.ok(blind < -5, `${blind}`); assert.equal(eyes, data.skorapky.banka); assert.ok(half > -10 && half < 30, `${half}`);
  for (let i = 0; i < 300; i++) { const d = round(7, 2, i, i % 4); assert.ok(d.swaps.every(([a, b]) => a !== b)); assert.ok(d.trik === null || d.trik > 0 && d.trik < d.swaps.length); if (i % 4 === 0) assert.equal(d.trik, null); }
  const q = run(200); for (let k = 0; k < 5; k++) { assert.ok(!apprentice(q)); const g = new Shells(q); const d = g.deal(); g.guess(d.trik === null ? followPea(d) : 'rukav'); } assert.ok(apprentice(q));
});
test('šejdíř: chamtivce chytí stráž, kdo nechává vyhrávat, vydělá, a podruhé za den to nejde', () => {
  const night = plan => { const r = run(100, 3), h = new Hustle(r); while (!h.done) h.act(plan(h), false); const end = h.finish(); return { r, h, end }; };
  const greedy = night(() => 'schovat'), wise = night(h => h.i < 3 || h.oci > .85 ? 'nechat' : 'schovat'); assert.ok(greedy.h.caught); assert.equal(wanted(greedy.r), 1); assert.ok(!wise.h.caught); assert.ok(wise.end.plat > greedy.end.plat && wise.end.plat < 60, `${wise.end.plat} / ${greedy.end.plat}`);
  wise.r.today.minutes = 1100; assert.equal(leadRefusal(wise.r), data.skorapky.vest.hotovo); const seen = new Hustle(run(50)); assert.ok(seen.act('schovat', true).videl); assert.equal(seen.kasa, 0); assert.ok(seen.oci >= .5);
});
test('kapsáři: kdo počká na měšec, chytí skoro všechny; kdo ukazuje na každého, skončí', () => {
  const shift = (seed, wait) => { const r = run(0, 2, seed); r.today.minutes = 600; setWanted(r, 1); assert.equal(watchRefusal(r), null); const m = new Market(r); let t = 0, kids = 0, slow = 0; for (; t < 200 && !m.done; t += 1 / 60) { m.step(1 / 60); const q = wait ? m.thief?.thief === 'bezi' ? m.thief : null : m.people[0]; slow = q ? slow + 1 : 0; if (q && slow > 90) { if (m.call(q.x, LANES[q.lane] - 20) === 'kluk') { kids++; m.took(); } slow = 0; } } return { r, m, t, kids, end: m.finish() }; };
  for (const s of [3, 44, 505, 6066]) { const a = shift(s, true); assert.ok(a.t < 190, `${a.t}`); assert.ok(a.m.caught >= 4, `${a.m.caught}`); assert.ok(a.end.plat >= 25 && a.end.plat <= 48); assert.equal(wanted(a.r), 0); assert.equal(watchRefusal(a.r), data.kapsari.hotovo); const b = shift(s, false); assert.equal(b.end.konec, 'vyhozen'); assert.ok(b.end.plat < 10); }
});
test('podniky: co začne jeden den, druhý den pokračuje, a správce z cechu prodává podle řeči', () => {
  const chains = data.podniky.udalosti.flatMap(u => u.volby).map(v => v.dalsi).filter(Boolean); assert.ok(chains.length >= 6); for (const id of chains) assert.ok(data.podniky.navazuje[id]?.volby.length >= 2, id);
  let chained = 0; for (let s = 1; s < 40; s++) { const r = run(900, 1, s * 77); land.buySite(r, 'sklad'); land.openWith(r, 'sklad', 'obili'); let last = null; for (let d = 0; d < 12; d++) { startNextDay(r); const e = land.eventOf(r, 'sklad'); assert.ok(!e.kde || e.kde === 'sklad'); assert.notEqual(e, last); last = e; const i = Math.max(0, e.volby.findIndex(v => v.dalsi)), c = land.decide(r, 'sklad', i); if (c.dalsi) { startNextDay(r); assert.equal(land.eventOf(r, 'sklad'), data.podniky.navazuje[c.dalsi]); land.decide(r, 'sklad', 0); assert.ok(!land.owned(r).sklad.dalsi); chained++; last = null; } } } assert.ok(chained > 20);
  const r = run(2000); land.buySite(r, 'stanek'); land.openWith(r, 'stanek', 'polevka'); assert.deepEqual(land.candidates(r), []); found(r, 'Zkouška'); hire(r, benchOf(r)[0]); const [m] = land.candidates(r); assert.ok(m); assert.ok(land.appoint(r, 'stanek', m)); assert.equal(land.candidates(r).length, 0);
  for (let d = 0; d < 9; d++) { startNextDay(r); r.today.cech.mzdy = 0; } const kept = land.till(r, 'stanek'); assert.ok(land.managerOf(r, 'stanek')); assert.ok(kept > 13 * 7); r.today.cech.lide = []; assert.equal(land.managerOf(r, 'stanek'), null); assert.ok(land.till(r, 'stanek') < kept);
});
test('opisovna: prosba stojí srážku, ale druhý den někdo poděkuje', () => {
  let r, day = 1; for (; day < 60; day++) { r = run(0, day); r.today.minutes = 600; refusal(r); memoOf(r).opisovna.smen = 1; const s = new Shift(r), i = s.people.findIndex(p => p.prosba); if (i < 0) continue; s.i = i; assert.ok(!s.judge('pustit').ok); break; }
  assert.ok(day < 60); assert.equal(thanks(r), 0); startNextDay(r); assert.equal(thanks(r), data.opisovna.vdek); assert.equal(thanks(r), 0);
});
test('nová místa jdou odehrát klávesami a Esc vede ven', () => {
  const r = run(200, 2); r.today.minutes = 1100; const q = room(Cups, r); q.go(150, () => { const { a } = q; if (a.state === 'pick' && a.st > .2) { if (a.hand.trik !== null) q.tap('down'); else { const to = followPea(a.hand); if (a.aim !== to) q.tap(a.aim > to ? 'left' : 'right'); else q.tap('interact'); } } else if (a.state === 'result' && a.st > .7) q.tap('interact'); }); assert.equal(q.seen.gone, 1); assert.equal(r.today.coins, 200 + data.skorapky.banka);
  const l = room(Lead, r); l.go(1); l.end('@prace_stul_start'); l.go(90, () => { const { a } = l; if (a.state !== 'play' || a.st < .3) return; if (a.game.i < 3) l.tap('left'); else if (!a.looking && a.turn < .4) l.tap('right'); }); assert.equal(l.seen.gone, 1); assert.ok(r.today.coins > 200 + data.skorapky.banka);
  const w = run(0, 2); w.today.minutes = 600; const m = room(Watch, w); m.go(200, () => { const { a } = m; if (m.ui.screen === 'talk') return m.end(m.talks.at(-1).start === 'prace.kluk' ? '@prace_kluk_1' : '@prace_dal'); const q_ = a.market.thief; if (q_?.thief === 'bezi' && q_.clock > 1) { a.point(q_.x, LANES[q_.lane] - 20, true); } }); assert.equal(m.seen.gone, 1); assert.equal(memoOf(w).kluk, 1); assert.ok(w.today.coins >= 24);
  for (const Kind of [Cups, Lead, Watch]) { const z = room(Kind, run(50)); z.go(2); z.a.back(); z.go(4); assert.equal(z.seen.gone, 1); }
});

const firm = (coins = 3000, day = 3) => { const r = run(coins, day); land.buySite(r, 'stanek'); land.openWith(r, 'stanek', 'polevka'); land.buySite(r, 'dilna'); land.openWith(r, 'dilna', 'hrnce'); return r; };
const total = r => r.today.coins + (books.bookkeeperOf(r)?.truhla ?? 0) + land.vault(r).ulozeno;
test('účetní: vybere kasy, zaplatí v pořadí lidem, cechu a sobě, a nic se neztratí ani nezdvojí', () => {
  assert.ok(!books.employ(run(500))); const r = firm(); found(r, 'Zkouška'); hire(r, benchOf(r)[0]); land.takeOn(r, 'dilna'); assert.ok(books.employ(r)); assert.ok(!books.employ(r)); assert.equal(books.rounds(r), null); books.putIn(r, 200);
  const purse = r.today.coins; for (let d = 0; d < 6; d++) {
    startNextDay(r); const was = total(r), page = books.rounds(r), take = page.kasy.reduce((n, [, a, b]) => n + a - b, 0); assert.equal(books.rounds(r), null); assert.equal(page.kasy.length, 2); assert.ok(page.kasy[1][2] === 5 && page.cech > 0 && page.ona >= 3);
    assert.equal(total(r), was + take - page.cech - page.ona); assert.equal(r.today.coins, purse); assert.equal(r.today.cech.mzdy, 0); assert.equal(land.till(r, 'stanek'), 0);
  }
  const box = books.bookkeeperOf(r).truhla; assert.equal(books.takeAll(r), box); assert.equal(r.today.coins, purse + box); assert.equal(books.takeAll(r), 0); assert.ok(books.bookkeeperOf(r).kniha.length <= data.ucetni.stran);
});
test('účetní: když peníze nestačí, řekne kolik, po čtyřech dnech zavře knihu a dosypání ji vrátí', () => {
  const r = run(3000, 3); found(r, 'Zkouška'); for (const id of benchOf(r).slice(0, 2)) hire(r, id); books.employ(r); startNextDay(r); assert.ok(books.rounds(r).chybi > 0); assert.equal(books.missing(r), r.today.cech.mzdy);
  for (let d = 0; d < 3; d++) { startNextDay(r); books.rounds(r); } const u = books.bookkeeperOf(r); assert.ok(u.stoji); startNextDay(r); assert.equal(books.rounds(r), null); const was = total(r), owed = u.dluh; catchUp(r); const guild = r.today.cech.mzdy;
  books.putIn(r, 400); assert.ok(!u.stoji && !u.dluh && !r.today.cech.mzdy); assert.equal(total(r), was - guild - owed); startNextDay(r); assert.ok(books.rounds(r).cech > 0);
  payWages(r); const left = u.truhla, purse = r.today.coins; assert.equal(books.letGo(r), left); assert.equal(r.today.coins, purse + left); assert.equal(books.bookkeeperOf(r), null);
});
test('účetní: přebytek nosí do banky, po smrti den dopadne stejně a tržby pomocníků stojí za mzdu', () => {
  const r = firm(); books.employ(r); books.toBank(r, true); for (let d = 0; d < 8; d++) { startNextDay(r); books.rounds(r); } const u = books.bookkeeperOf(r); assert.ok(land.vault(r).ulozeno > 100); assert.ok(u.truhla <= books.dailyNeed(r) * 2);
  startNextDay(r); const a = structuredClone(books.rounds(r)); die(r); assert.deepEqual(books.rounds(r), a);
  for (const [id, site] of Object.entries(land.SITES)) assert.ok(site.druhy[Object.keys(site.druhy)[0]].den * data.podniky.pomocnik > site.mzda + 1, id);
  const q = firm(); assert.ok(land.takeOn(q, 'stanek')); assert.ok(!land.takeOn(q, 'stanek')); land.growSite(q, 'stanek'); assert.ok(land.takeOn(q, 'stanek')); assert.equal(land.handsOf(q, 'stanek'), 2); land.sendAway(q, 'stanek'); assert.equal(land.handsOf(q, 'stanek'), 1);
});
test('účetní: dlouho nehlídaná kasa se vybere celá, ale jen jednou', () => {
  const r = firm(); for (let d = 0; d < 4; d++) startNextDay(r); const waiting = land.till(r, 'stanek'); books.employ(r); startNextDay(r); const [, take] = books.rounds(r).kasy[0]; assert.ok(take > waiting); assert.equal(land.till(r, 'stanek'), 0);
  startNextDay(r); startNextDay(r); startNextDay(r); const n = books.bookkeeperOf(r).kniha.length; books.rounds(r); assert.equal(books.bookkeeperOf(r).kniha.length, n + 3);
});
test('kniha účetní: listuje se klávesami a Esc ji zavře', () => {
  const r = firm(); books.employ(r); for (let d = 0; d < 3; d++) { startNextDay(r); books.rounds(r); } const l = room(Ledger, r); l.go(1); assert.equal(l.a.i, 2); l.tap('left'); assert.equal(l.a.i, 1); l.tap('right'); l.tap('right'); assert.equal(l.a.i, 2);
  assert.ok(linesOf(l.a.page).vlevo.length === 2 && linesOf(l.a.page).vpravo.length === 1); l.a.back(); l.go(1); assert.equal(l.seen.gone, 1);
});
