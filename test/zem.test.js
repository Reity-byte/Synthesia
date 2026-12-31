// Nic nesmí viset ani být zapadlé ve skále: žíly, stromy, nepřátelé, koše i vchody ve všech místech hry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NODES, SITES } from '../game/wilds/places.js';
import { wildLevel } from '../game/wilds/levels.js';
import { parseLevel } from '../core/src/level.js';
import { ORES, drawTable, drawVein } from '../art/gather.js';

const HALF = { ruda: 32, strazce: 20, kos: 14, cesta: 6 };
const levels = Object.values(SITES).map(p => [p, parseLevel(wildLevel(p.id))]);
test('v dolech má každá věc pod sebou podlahu a kolem sebe volno', () => {
  for (const [p, level] of levels) {
    if (p.terrain) continue; const top = (x, y) => level.solidAt(x, y + 1) || p.ledges.some(l => x >= l.x0 && x <= l.x1 && Math.abs(l.y - y) < 2);
    const things = [...p.spots, ...p.exits.filter(e => !e.side).map(e => ({ ...e, kind: 'cesta' })), ...(p.kos ? [{ ...p.kos, id: 'kos', kind: 'kos' }] : [])];
    for (const s of things) { const w = HALF[s.kind] ?? 8; for (let o = -w; o <= w; o += 4) { assert.ok(top(s.x + o, s.y), `${p.id} ${s.id} visí`); assert.ok(!level.solidAt(s.x + o, s.y - 4), `${p.id} ${s.id} je ve skále`); } }
  }
});
test('věci na kopcích nemají vlastní výšku, stojí podle země; výjimka leží na římse', () => {
  for (const [p] of levels) if (p.terrain) for (const s of [...p.spots, ...p.exits]) if (s.y !== undefined) assert.ok(p.ledges.some(l => s.x >= l.x0 && s.x <= l.x1 && l.y === s.y), `${p.id} ${s.id}`);
  assert.ok(Object.keys(NODES).length > 40);
});
test('žíla i stůl výkupčích dosáhnou ve svahu až k zemi', () => {
  for (const slope of [-.27, 0, .27]) for (const empty of [false, true]) for (const kind of Object.keys(ORES)) {
    const low = {}, floor = x => 200 + (x - 100) * slope; drawVein((x, y) => { low[x] = Math.max(low[x] ?? 0, y); }, kind, 1, 100, 200, { floor, empty });
    for (let x = 72; x <= 128; x++) assert.ok(low[x] >= Math.floor(floor(x)) - 1, `${kind} ${slope} ${x}: ${low[x]} nad ${floor(x)}`);
  }
  const low = {}, floor = x => 200 + (100 - x) * .2; drawTable((x, y) => { low[x] = Math.max(low[x] ?? 0, y); }, 100, 200, 84, floor); for (const x of [107, 175]) assert.ok(low[x] >= floor(x) - 1, `noha ${x}`);
});
