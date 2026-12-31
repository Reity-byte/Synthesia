// Kult Nedoznělých: pravidla čtyř Hlasů, zvonice a konec příběhu.
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../design/kult.json' with { type: 'json' };
import { MATERIALS } from '../game/items/bag.js';
import { textPixels } from '../ui/src/font.js';
import { heroMods } from '../game/growth.js';
import { CULT_ENEMIES, CULT_MOVES } from '../core/data/cult.js';
import { VOICES, scent } from '../game/wilds/kult.js';
import { HALLS, DOORS, BELL } from '../game/wilds/zvonice.js';
import { outside } from './nestvury.test.js';

const heard = v => { const seen = []; for (const n of ['refuse', 'ledger.pay', 'ledger.empty', 'candles.lit', 'candles.out', 'seal', 'seal.deny', 'seal.end', 'enemy.rewind', 'enemy.return', 'hlas.padl', 'burst.warn', 'burst']) v.game.bus.on(n, e => seen.push({ n, ...e })); return seen; };
/** V síni jednoho Hlasu, ostatní už padly. */
function hall(kind) {
  const i = VOICES.indexOf(kind), v = outside('nema'); v.game.run.keep.kult = { hlasy: VOICES.slice(0, i), potkal: true, osud: null }; v.story.wilds.go('kruh'); v.run(.4); v.story.wilds.go('nema', HALLS[i][0] + 60); v.seen = heard(v); v.run(.4); v.e = v.foe(kind); v.p = v.game.player; assert.ok(v.e, kind); return v;
}
const has = (v, n) => v.seen.some(q => q.n === n), calm = v => () => { v.e.think = 9; v.p.hp = v.p.maxHp; };

test('kořist existuje, texty jdou napsat a síně jdou po sobě', () => {
  for (const list of Object.values(data.korist)) for (const [id] of list) assert.ok(MATERIALS[id], id);
  for (const k of Object.keys(CULT_ENEMIES)) { assert.ok(k in data.xp, k); assert.ok(k === 'plamen' || data.korist[k] && data.pokrik[k] && data.jmena[k], k); }
  const unknown = JSON.stringify(textPixels('?')); for (const c of new Set(JSON.stringify([data.jmena, data.pokrik, data.hlasky, data.rada, data.sepot, data.konec, data.dialogy]).replace(/[{}[\]_"\\? @]/g, ''))) assert.notEqual(JSON.stringify(textPixels(c)), unknown, c);
  assert.ok(HALLS.every(([a, b], i) => a < b && DOORS[i] > b && (!i || a > DOORS[i - 1] - 1)) && BELL > DOORS[3]);
  for (const d of Object.values(data.dialogy)) for (const o of [...d.volby ?? [], d]) if (o.do) assert.ok(o.do.startsWith('@') || data.dialogy[o.do], o.do);
});
test('Ambrož: rány do otevřené knihy nebolí a vrátí se, bez dluhu zavrávorá', () => {
  const v = hall('uctar'); v.run(1, calm(v)); v.e.awake = true; v.e.strike('kniha'); v.run(.3, calm(v)); const hp = v.e.hp; v.e.hurtBy(80, 'light1'); assert.equal(v.e.hp, hp); v.e.refuse(80); v.run(2.4, calm(v)); assert.ok(has(v, 'ledger.pay')); assert.equal(v.seen.find(q => q.n === 'ledger.pay').damage, 46);
  v.run(2.5, calm(v)); v.e.strike('kniha'); v.run(2.4, calm(v)); assert.ok(has(v, 'ledger.empty')); assert.equal(v.e.state, 'stagger');
});
test('Božena: tři svíce ji drží, po zhasnutí krvácí a pak zapálí nové', () => {
  const v = hall('bozena'); v.e.awake = true; v.run(.2, calm(v)); const lit = () => v.game.enemies.filter(e => e.kind === 'plamen' && !e.dead); assert.equal(lit().length, 3); const hp = v.e.hp; v.e.hurtBy(50, 'light1'); assert.equal(v.e.hp, hp);
  for (const c of lit()) { assert.ok(c.x > HALLS[1][0] && c.x < HALLS[1][1]); c.hurtBy(99, 'light1'); } v.run(1, calm(v)); assert.ok(has(v, 'candles.out')); assert.equal(v.e.state, 'stagger'); v.e.hurtBy(50, 'light1'); assert.equal(v.e.hp, hp - 50); v.run(13, calm(v)); assert.equal(lit().length, 3);
  for (const c of lit()) c.hurtBy(99, 'light1'); v.run(1, calm(v)); v.kill(v.e); v.run(1); assert.equal(lit().length, 0); assert.ok(v.game.run.keep.kult.hlasy.includes('bozena'));
});
test('Vratislav: chycený hrdina na chvíli zapomene dovednost a pak si vzpomene', () => {
  const v = hall('vratislav'); v.p.seal(1); v.run(.05, calm(v)); assert.equal(v.p.sealed.skill, 'dodge'); v.input.press('dodge'); v.run(.1, calm(v)); assert.notEqual(v.p.state, 'dodge'); assert.ok(has(v, 'seal.deny')); v.input.release('dodge'); v.run(1.2, calm(v)); assert.ok(has(v, 'seal.end'));
  v.input.press('dodge'); v.run(.05, calm(v)); assert.equal(v.p.state, 'dodge'); v.input.release('dodge'); assert.equal(CULT_MOVES.ruce.seal, 4);
});
test('Ludmila: dvakrát se vrátí, pamatuje si způsob smrti a potřetí padne', () => {
  const v = hall('ludmila'); v.run(1.5, calm(v)); v.e.hurtBy(9999, 'heavy'); assert.equal(v.e.state, 'vraceni'); assert.equal(v.e.deathBy, 'tezke'); v.e.hurtBy(9999, 'heavy'); assert.ok(!v.e.dead); v.run(2, calm(v)); assert.ok(has(v, 'enemy.return')); assert.equal(v.e.recall('heavy', {}), .35); assert.equal(v.e.recall('light1', {}), 1);
  v.e.hurtBy(9999, 'light1'); v.run(2, calm(v)); assert.equal(v.e.deathBy, 'lehke'); v.e.hurtBy(9999, 'heavy'); assert.ok(v.e.dead); v.run(1); assert.ok(v.game.run.keep.kult.hlasy.includes('ludmila')); assert.ok(v.game.props.some(p => p.id === 'nemy-zvon'));
});
test('závěs drží, dokud Hlas mluví, a po konci zůstane dar', () => {
  const v = hall('uctar'); v.p.x = DOORS[0] + 40; v.run(.1, calm(v)); assert.ok(v.p.x < DOORS[0]); v.kill(v.e); v.run(.5); v.p.x = DOORS[0] + 40; v.run(.1); assert.ok(v.p.x > DOORS[0]);
  for (const osud of ['rozeznel', 'vzal']) { const w = outside('nema'); w.game.run.keep.kult = { hlasy: [...VOICES], potkal: true, osud: null }; const before = heroMods(w.game.run); w.story.go(osud === 'vzal' ? '@kult_vzit' : '@kult_rozeznit'); assert.equal(w.game.run.keep.kult.osud, osud); const after = heroMods(w.game.run); assert.ok(osud === 'vzal' ? after.damage > before.damage : after.maxHp > before.maxHp); }
});
test('kult hrdinu cítí tím víc, čím víckrát umřel, a po Nedoznělém dozní rána', () => {
  const run = deaths => ({ deaths, today: { level: 6 }, keep: {} }); assert.ok(scent(run(0)) < scent(run(3))); assert.equal(scent(run(50)), data.stopa.strop); assert.equal(scent({ ...run(0), today: { level: 1 } }), 0);
  const v = outside('nema'), seen = heard(v), e = v.foe('nedoznely'); assert.ok(e); v.kill(e); v.run(1.6); assert.ok(seen.some(q => q.n === 'burst.warn') && seen.some(q => q.n === 'burst')); assert.ok(v.game.run.keep.kult.potkal);
});
