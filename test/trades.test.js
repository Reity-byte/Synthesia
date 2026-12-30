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
import { Shift, refusal, visitor } from '../game/trades/papers.js';
import { Table, deal, resolve } from '../game/trades/liar.js';
import { accept, active, exposed, finish, forget, offered } from '../game/trades/contracts.js';
import { Cards } from '../game/trades/cards.js';
import { Desk } from '../game/trades/desk.js';
import { Floor } from '../game/trades/floor.js';
import { Shadow } from '../game/trades/shadow.js';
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
  const kinds = [new Set(), new Set(), new Set()];
  for (let level = 0; level < 3; level++) for (let d = 1; d < 80; d++) for (let i = 0; i < 8; i++) {
    const p = visitor(9, d, i, level), wrong = { pecet: p.pecet !== 'zvon', naklad: p.naklad !== p.papir, den: p.do < d, jmeno: p.rika !== p.jmeno }, list = Object.keys(wrong).filter(k => wrong[k]);
    assert.deepEqual(list, p.chyba ? [p.chyba] : []); if (p.chyba) kinds[level].add(p.chyba); else assert.equal(p.uplatek, 0);
  }
  assert.deepEqual(kinds.map(k => k.size), [2, 3, 4]);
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
  const r = run(0); for (let k = 0; k < 3; k++) { while (!offered(r)) startNextDay(r); accept(r); finish(r, 'varovat'); } for (let d = 0; d < 20; d++) startNextDay(r); assert.equal(offered(r), null);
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
  const walk = o => { if (typeof o === 'string') all.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; for (const k of ['burza', 'podniky', 'opisovna', 'karty', 'zakazky']) walk(data[k]);
  for (const text of all) { for (const ch of inForm(text).replace(/\{\w+\}/g, '')) if (ch.trim() && ch !== '?' && ch !== '_') assert.notDeepEqual(textPixels(ch), textPixels('?'), `${text}: ${ch}`); assert.ok(wrap(text, 214).length <= 4, text); }
});
test('systém: dveře, lidé a podnik ve čtvrti', () => {
  const props = new Map(), r = run(900), talks = [], story = { ui: { screen: 'hud' }, hooks: {}, free() {} }, w = { run: r, story, game: { run: r, save() {}, player: { x: 0 } }, at: id => ({ burza: { x: 100 }, stanek: { x: 300 }, kout: { x: 500 }, banka: { x: 700 }, pozemky: { x: 900 } })[id] ?? null, ground: () => 224, add: p => props.set(p.id, p), remove: id => props.delete(id), mark() {}, talk: id => talks.push(id), say(...a) { talks.push(a); }, sound() {}, visible: () => true };
  prace.enter(w); assert.deepEqual([...props.keys()].sort(), ['banka', 'burza', 'kolik', 'kout', 'nitka', 'pozemky', 'stanek', 'truhlova']); r.today.minutes = 1300; prace.use(w, props.get('burza')); assert.equal(talks.at(-1)[0], 'vazka');
  prace.use(w, props.get('stanek')); assert.equal(talks.at(-1), 'prace.podnik.volny'); assert.ok(prace.go(w, '@prace_koupit_stanek')); assert.equal(r.today.coins, 720); assert.ok(props.has('marka') && props.get('stanek').text !== 'Na prodej');
  prace.use(w, props.get('marka')); assert.equal(talks.at(-1), 'prace.podnik.zacatek'); prace.go(w, '@prace_druh_1'); startNextDay(r); startNextDay(r); prace.use(w, props.get('marka')); assert.equal(talks.at(-1), 'prace.podnik'); assert.ok(prace.vars(w).kasa > 0 && prace.vars(w).udalost); prace.go(w, '@prace_vybrat'); assert.equal(prace.vars(w).kasa, 0);
  prace.go(w, '@prace_udalost'); assert.equal(talks.at(-1), 'prace.udalost'); assert.ok(!JSON.stringify(prace.dialogy['prace.udalost']).includes('undefined')); prace.go(w, '@prace_ud_0'); assert.equal(talks.at(-1), 'prace.odpoved'); assert.ok(!prace.go(w, '@sber_x')); prace.leave(w); assert.ok(prace.go(w, '@prace_vybrat'));
});
