import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, die, startNextDay } from '../core/src/save.js';
import { heroMods, whoState, xpFor } from '../game/growth.js';
import { BRANCHES, canGrow, grow, grownOf, treePoints } from '../game/tree.js';
import { known, merge } from '../game/bonuses.js';
import { measure } from '../ui/src/font.js';
import { nodeAt } from '../ui/src/body.js';
import { Inner } from '../ui/src/inner.js';
import { SPELLS } from '../core/data/spells.js';

const hero = (level = 1) => { const run = createRun({ difficulty: 'normal' }); run.keep.gift = 'tezka_ruka'; run.today.level = level; run.dayStart.level = level; return run; };
const all = BRANCHES.flatMap(v => v.uzly);

test('zkušenosti: do třicáté úrovně stejné rozestupy, od ní každý o něco větší', () => {
  for (let n = 1; n < 100; n++) assert.ok(xpFor(n + 1) >= xpFor(n), `${n}`);
  for (let n = 12; n <= 30; n++) assert.equal(xpFor(n), 1600);
  for (let n = 30; n < 60; n++) assert.ok(xpFor(n + 1) - xpFor(n) > (n > 30 ? xpFor(n) - xpFor(n - 1) : 0));
  const old = n => 40 * n ** 1.6; for (let n = 1; n <= 30; n++) assert.ok(xpFor(n) <= old(n) * .81, `${n} je kratší než dřív`);
});
test('uzel přijde každou pátou úroveň, i uložené hře se dopočítá', () => {
  for (const [level, n] of [[1, 0], [4, 0], [5, 1], [9, 1], [10, 2], [30, 6]]) assert.equal(treePoints(hero(level)), n);
});
test('ve větvi se váže popořadě a jen za volný uzel', () => {
  const run = hero(10); assert.equal(grow(run, 'dvojsek'), false); assert.ok(grow(run, 'klouby')); assert.equal(grow(run, 'klouby'), false);
  assert.ok(grow(run, 'dvojsek')); assert.equal(treePoints(run), 0); assert.equal(canGrow(run, 'beh'), false); assert.equal(grow(run, 'nesmysl'), false);
  assert.equal(heroMods(run).doubleCut, .5); assert.equal(heroMods(hero(10)).doubleCut, 0);
});
test('smrt vrátí strom na ráno, spánek ho uloží', () => {
  const run = hero(10); grow(run, 'beh'); die(run); assert.deepEqual(grownOf(run), []);
  grow(run, 'beh'); startNextDay(run); die(run); assert.deepEqual(grownOf(run), ['beh']);
});
test('všechny bonusy existují a celý strom hrdinu opravdu zesílí', () => {
  for (const u of all) for (const key of Object.keys(u.bonus)) assert.ok(known(key), `${u.id}: ${key}`);
  assert.equal(new Set(all.map(u => u.id)).size, all.length); assert.throws(() => merge({}, { preklep: 1 }));
  const run = hero(100), weak = heroMods(run); run.keep.magie = 'jiskra'; const plain = heroMods(run); for (const u of all) assert.ok(grow(run, u.id), u.id);
  const m = heroMods(run); assert.ok(m.run > 1.3 && m.dashLength > 1.5 && m.damage > weak.damage && m.heavy > weak.heavy && m.maxHp === weak.maxHp + 130 && m.guardCut <= .95);
  assert.equal(m.magic.max, plain.magic.max + 4); assert.ok(m.magic.max >= SPELLS.jiskra.full.cost); assert.equal(weak.magic, null);
});
test('texty se vejdou na obrazovku a uzly se nepřekrývají', () => {
  for (const u of all) { assert.ok(measure(u.text) <= 400, `${u.id}: ${measure(u.text)}`); assert.ok(measure(u.nazev) <= 46, u.id); }
  const spots = BRANCHES.flatMap(v => v.uzly.map((u, i) => nodeAt(v.id, i))); for (const [x, y] of spots) assert.ok(x > 22 && x < 458 && y > 40 && y < 210);
});
test('postavou se dá projít klávesami: otevřít, najít uzel, podržet a uvázat, vrátit se', () => {
  const run = hero(5), said = []; let state; const see = () => state = { who: whoState(run) }; see();
  const q = new Inner((e, d) => { said.push(e); if (e === 'ui:grow') { grow(run, d.id); see(); } }, { calm: true, settings: {} }); q.enter({ page: 'who' });
  q.action('left', state); assert.ok(q.isBody(state)); q.action('confirm', state); assert.equal(q.page, 'tree');
  const hold = (n, held) => { for (let i = 0; i < n; i++) q.update(1 / 60, state, { confirm: held }); };
  hold(60, true); assert.equal(grownOf(run).length, 0, 'stisk, který postavu otevřel, nic neuváže');
  hold(3, false); const seen = new Set([q.body.sel]); for (const a of ['left', 'left', 'left', 'down', 'down', 'right', 'right', 'right', 'right', 'right', 'up', 'left', 'left']) { q.action(a, state); seen.add(q.body.sel); } assert.ok(seen.size > 9, `prošlo ${seen.size}`);
  q.body.sel = 'beh'; hold(3, false); hold(10, true); assert.equal(grownOf(run).length, 0); hold(40, true); assert.deepEqual(grownOf(run), ['beh']); hold(3, false);
  q.action('back', state); assert.equal(q.page, 'who'); assert.ok(q.isBody(state));
});
test('druhý sek je vidět po každém rychlém i těžkém úderu', async () => {
  const { drawSecondCut } = await import('../art/cast.js'), { WEAPONS } = await import('../core/data/weapons.js'), { MOVES } = await import('../core/data/moves.js');
  const chain = w => { const out = [w.dash, w.air]; for (let n = w.first; n; n = MOVES[n].next) out.push(n); return out; }, blank = [];
  for (const [druh, w] of [[null, { first: 'light1', dash: 'dashLight', air: 'airLight' }], ...Object.entries(WEAPONS)]) for (const anim of chain(w)) {
    let n = 0; const weapon = druh && { druh, rarita: 'common', aura: null };
    drawSecondCut({ drop: 0, wx: x => x, put: () => n++ }, { shown: { anim, weapon, hit: 1, phase: 'active', progress: .5 }, x: 0, y: 0, facing: 1, age: .02, weapon }); if (!n) blank.push(anim);
  }
  assert.deepEqual(blank, []);
});
