// Klikův obchod: kdy otevře, co nabízí, že na něm nejde vydělat přeprodejem a že den po smrti zůstane stejný.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/klika.json' with { type: 'json' };
import mesto from '../design/mestecko.json' with { type: 'json' };
import sber from '../design/sber.json' with { type: 'json' };
import { createRun, die, startNextDay } from '../core/src/save.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { measure } from '../ui/src/font.js';
import { RARITIES, MATERIALS, countOf, equipped, itemsOf, priceOf } from '../game/items/bag.js';
import { nameOf, optionsFor, worthCoins } from '../game/items/plan.js';
import { offer } from '../game/gather/trade.js';
import { boxOf, buy, detail, pledgeVars, recallBox, stockOf, takeBox, visibleCoins } from '../game/work/pledges.js';
import { motive } from '../game/work/ambush.js';
import { Pawnshop } from '../game/work/klika.js';

const run = (coins = 0, day = 1) => createRun({ difficulty: 'normal', today: { coins, day } });
const payer = r => n => { r.today.coins += n; };
/** Nejvíc, co za věc hrdina někde dostane. */
const resale = d => d.kus ? worthCoins(d.kus) : d.surovina ? Math.max(...sber.poptavka.co.map((_, day) => offer(d.surovina, 2, day))) * d.n : 0;

test('pod třicet grošů odmítne a řekne kolik, s penězi ukáže zboží', () => {
  const says = r => { const v = { ...pledgeVars(r), grose: r.today.coins }; return mesto.dialogy['mesto.klika'].volby.filter(o => check(o.kdyz, v)).map(o => o.do); };
  assert.equal(says(run(29))[0], 'mesto.klika.zbozi'); assert.equal(says(run(data.od))[0], 'mesto.klika.otevre'); assert.equal(mesto.dialogy['mesto.klika.otevre'].do, '@klika');
  const r = run(0); r.today.flags.klika = true; assert.equal(says(r)[0], '@klika'); for (const q of [run(0), run(99), r]) assert.equal(says(q).length, 3);
  assert.ok(mesto.dialogy['mesto.klika.zbozi'].radky.some(l => l.text.includes('třicet')) && data.od === 30);
});
test('každý den je co koupit, nic nad vzácné a přeprodej nevydělá', () => {
  for (let day = 1; day < 60; day++) {
    const stock = stockOf(run(0, day)); assert.equal(stock.length, 6);
    for (const s of stock) {
      assert.ok(s, `den ${day} má prázdný háček`); const d = detail(s, day); assert.ok(Number.isInteger(d.cena) && d.cena > 0 && d.nazev && d.pribeh); if (s.druh !== 'mesec' && s.druh !== 'schranka') assert.ok(resale(d) < d.cena, `${d.nazev}: ${resale(d)} z ${d.cena}`);
      if (d.kus) assert.ok(RARITIES.findIndex(r => r.id === d.kus.rarita) <= 2, `${d.nazev} je ${d.kus.rarita}`);
    }
  }
  for (const p of [...data.zbrane, ...data.zbroje]) for (const [part, id] of Object.entries(p.dily)) assert.ok(optionsFor(p.typ, part).includes(id), `${p.id}: ${part}`);
});
test('schránka je hazard, v průměru se nevyplatí', () => {
  const list = data.schranka.obsah, all = list.reduce((n, c) => n + c.vaha, 0), gain = list.reduce((n, c) => n + c.vaha * ((c.mince ?? 0) + (c.surovina ? priceOf(c.surovina) * (c.n ?? 1) : 0)), 0) / all;
  assert.ok(gain < data.schranka.cena && gain > data.schranka.cena / 2, `průměr ${gain}`); const seen = new Set(); for (let d = 1; d < 200; d++) seen.add(boxOf(d)); assert.equal(seen.size, list.length);
});
test('koupě: peníze, batoh, oblečení a prázdný háček; kus se nevrátí', () => {
  const r = run(1000), pay = payer(r), at = k => stockOf(r).findIndex(s => s?.druh === k), slot = at('zbran'), { id } = stockOf(r)[slot], price = detail(stockOf(r)[slot], 1).cena;
  assert.ok(buy(r, slot, pay).oblek); assert.equal(r.today.coins, 1000 - price); assert.equal(itemsOf(r).length, 1); assert.ok(equipped(r)); assert.equal(stockOf(r)[slot], null); assert.equal(buy(r, slot, pay), null);
  const s = stockOf(r)[at('surovina')], n = detail(s, 1).n; buy(r, at('surovina'), pay); assert.equal(countOf(r, s.id), n);
  for (let d = 0; d < 80; d++) { startNextDay(r); assert.notEqual(stockOf(r).find(q => q?.druh === 'zbran')?.id, id); }
  const poor = run(3); assert.ok(buy(poor, 0, payer(poor)).chybi > 0); assert.equal(poor.today.coins, 3); assert.equal(itemsOf(poor).length, 0);
});
test('po návratu ze smrti visí totéž a schránku už hrdina zná', () => {
  const r = run(500, 4); r.dayStart.day = 4; const before = structuredClone(stockOf(r)), i = before.findIndex(s => s.druh === 'schranka');
  const { obsah } = buy(r, i, payer(r)); takeBox(r, obsah, payer(r)); assert.equal(recallBox(r), null);
  die(r); assert.deepEqual(stockOf(r), before); assert.equal(recallBox(r), obsah); startNextDay(r); assert.equal(recallBox(r), null);
});
test('dvojité dno schová půlku před lapky', () => {
  const r = run(60); r.today.minutes = 1300; assert.equal(motive(r.today), 'penize'); buy(r, 5, payer(r)); r.today.coins = 60; assert.equal(visibleCoins(r.today), 30); assert.equal(motive(r.today), null);
  startNextDay(r); assert.equal(stockOf(r)[5], null); assert.equal(r.today.flags.dvoji_dno, true);
});
test('krámek jde projít klávesami i myší a schránka se vyplatí jednou', () => {
  const r = run(1000), ui = { screen: 'hud', show() {} }; let gone = 0, worn = 0;
  const s = new Pawnshop({ game: { run: r, save() {} }, ui, story: { applyMods() { worn++; } }, sound() {}, done() { gone++; } }), go = t => { for (let i = 0; i < t * 60; i++) s.update(1 / 60); };
  go(1); for (let i = 0; i < 6; i++) { s.action('interact', true); s.action('interact', false); if (s.opening) { const { coins } = r.today; s.action('interact', true); s.back(); assert.equal(gone, 0); go(5); assert.equal(r.today.coins, coins); assert.equal(s.opening, null); } s.action('right', true); go(.1); }
  assert.ok(worn >= 2 && s.stock.every(q => q === null)); s.action('interact', true); assert.ok(!s.point(5, 200, true)); assert.ok(s.point(52, 70, true)); s.back(); assert.equal(gone, 1);
});
test('texty se vejdou', () => {
  const all = [...data.zbrane, ...data.zbroje, ...data.ozdoby, ...data.suroviny, data.mesec].map(p => p.pribeh).concat(data.schranka.pribehy, data.schranka.obsah.map(o => o.text), Object.values(data.rec).flat());
  for (const t of all) assert.ok(wrap(t, 214).length <= 2, t); for (const o of data.schranka.obsah) assert.ok(measure(data.schranka.vzpominka + o.text) < 460); for (const id of data.ozdoby.map(o => o.id)) assert.ok(MATERIALS[id]);
  for (const p of data.zbrane) assert.ok(nameOf(p).length > 3);
});
