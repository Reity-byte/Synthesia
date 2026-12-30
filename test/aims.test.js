import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { aimsOf } from '../game/aims.js';
import { town } from '../game/levels.js';
import { Inner } from '../ui/src/inner.js';
import { measure, textPixels } from '../ui/src/font.js';
import { T } from '../ui/src/strings.cs.js';

const run = (flags = {}, today = {}, keep = {}) => ({ deaths: 0, knowledge: [], keep, today: { day: 2, minutes: 600, coins: 5, ...today, flags } });
const texts = (r, vars) => aimsOf(r, vars).map(a => a.text).join('\n');

test('v každé části příběhu má hrdina aspoň jeden úmysl', () => {
  for (const stage of [undefined, 'cesta', 'tutorial', 'jira', 'koryto', 'vrana', 'zvon', 'osud', 'mesto']) assert.ok(aimsOf(run({ stage }), {}).length, String(stage));
});
test('bez podpisu vidí všechny cesty k němu a kolik mu chybí', () => {
  const said = texts(run({ stage: 'mesto', papir: true }), { papir: true, propustka: '', osud: 'spojenec', kusu: 1, mapa_n: 2 });
  for (const part of ['od Zvona', '1 ze 3', '2 ze 6', 'od Kliky']) assert.ok(said.includes(part), part);
  assert.ok(!texts(run({ stage: 'mesto', papir: true }), { papir: true, propustka: '', osud: 'okraden' }).includes('od Zvona'));
});
test('úmysly se vejdou na řádek a písmo je umí', () => {
  const rows = JSON.parse(readFileSync(new URL('../design/co-dal.json', import.meta.url))).radky, unknown = JSON.stringify(textPixels('?'));
  for (const r of rows) { assert.ok(measure(r.text) < 420, r.text); for (const c of r.text.replace(/[{}_ ?]/g, '')) assert.notEqual(JSON.stringify(textPixels(c)), unknown, c); }
});
test('do kovárny a herny vedou dveře, s lidmi před nimi se dá mluvit', () => {
  const things = town({ minutes: 600 }).entities, of = id => things.find(e => e.id === id);
  for (const [door, who] of [['kovarna', 'mechova'], ['herna', 'sudy']]) { assert.equal(of(door).use.event, 'misto'); assert.equal(of(who).use.event, 'mluv'); assert.ok(Math.abs(of(door).x - of(who).x) * 16 > 22); }
});
test('batoh v pauze uprostřed rozhovoru jen odmítne, hrdina nezůstane stát', () => {
  const sent = [], inner = new Inner(e => sent.push(e), { settings: {}, calm: true }); inner.sel = T.pause.items.findIndex(([id]) => id === 'bag');
  inner.action('confirm', { bag: false }); assert.deepEqual(sent, ['ui:deny']);
  inner.action('confirm', { bag: true }); assert.ok(sent.includes('ui:bag'));
});
