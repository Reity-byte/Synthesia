import test from 'node:test';
import assert from 'node:assert/strict';
import { bookOf } from '../game/book.js';
import { ENEMIES } from '../core/data/enemies.js';
import { MATERIALS } from '../game/items/bag.js';
import { Book } from '../ui/src/book.js';
import { createUI } from '../ui/src/index.js';
import { measure } from '../ui/src/font.js';

const book = bookOf(null), chapter = id => book.chapters.find(c => c.id === id);
test('kniha má u každého hesla text a nikde nezůstalo prázdné místo', () => {
  assert.equal(book.chapters.length, 10);
  for (const c of book.chapters) { assert.equal(new Set(c.entries.map(e => e.id)).size, c.entries.length, c.id); for (const e of c.entries) { assert.ok(e.name && e.body.length, `${c.id}/${e.id}`); assert.doesNotMatch([e.name, ...e.body.flatMap(b => [b.label ?? '', b.text])].join('|'), /undefined|null|NaN|\[object|\{/, `${c.id}/${e.id}`); } }
});
test('nová surovina nebo soupeř se objeví sami, i beze slov', () => {
  assert.equal(chapter('suroviny').entries.length, Object.keys(MATERIALS).length);
  ENEMIES.zkouska = { ...ENEMIES.goblin, name: 'Zkouška', coins: 0 }; try { const e = bookOf(null).chapters.find(c => c.id === 'nepratele').entries.find(q => q.id === 'zkouska'); assert.equal(e.name, 'Zkouška'); assert.ok(e.body.length); } finally { delete ENEMIES.zkouska; }
});
test('text se vejde na stránku a listuje se dokola', () => {
  const said = [], b = new Book((e, d) => said.push(e), { calm: true }); b.enter(book);
  for (let c = 0; c < book.chapters.length; c++) { for (let i = 0; i < b.list.length; i++) { for (const page of b.pages) for (const l of page) for (const [s, dx] of l.parts) { assert.ok(l.y <= 226, b.entry.id); assert.ok(dx + measure(s) <= 192, `${b.entry.id}: ${s}`); } b.action('down'); } b.action('right'); }
  assert.equal(b.c, 0); b.action('back'); b.update(.1); b.update(.2); assert.ok(said.includes('ui:bookClose'));
});
test('kniha otevřená z pauzy vrátí pauzu a pod ní i rozhovor', () => {
  let ui; const out = []; ui = createUI({ calm: true, emit: e => { out.push(e); if (e === 'ui:book') ui.show('book', book); } });
  ui.show('talk', { nodes: { a: { radky: [{ kdo: 'dura', text: 'Ahoj.' }] } }, start: 'a' }); ui.show('pause'); ui.show('book', book); ui.update(.1, {}); ui.action('back'); for (let i = 0; i < 4; i++) ui.update(.1, {});
  assert.equal(ui.screen, 'pause'); assert.equal(ui.under, 'talk'); assert.ok(!out.includes('ui:bookClose'));
});
test('u rudy s účinkem kniha řekne, co umí jako zbraň i jako zbroj', () => {
  for (const [id, m] of Object.entries(MATERIALS).filter(([, q]) => q.efekt)) { const said = chapter('suroviny').entries.find(e => e.id === id).body.map(b => b.text); assert.ok(said.includes(m.efekt.zbran) && said.includes(m.efekt.zbroj), id); }
});
