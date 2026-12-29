import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { LOOK, DEFAULT, asLook, randomLook, wear, current, inForm } from '../art/look.js';
import { POSES, drawHero } from '../art/rig.js';
import { T } from '../ui/src/strings.cs.js';
import { measure } from '../ui/src/font.js';
import { balance } from '../ui/src/dialogue.js';
import { nickname } from '../game/growth.js';
import data from '../design/prvni-cast.json' with { type: 'json' };
import { remark } from '../game/remarks.js';

const every = Object.entries(LOOK).flatMap(([k, list]) => list.map(v => ({ ...DEFAULT, [k]: v })));

test('výchozí hrdina vypadá přesně jako před editorem', () => {
  const h = createHash('md5');
  for (const k in POSES) for (let t = 0; t < 1; t += .13) for (const o of [{}, { blink: 1 }, { hurt: 1 }, { smear: 1 }]) {
    const r = drawHero({ ...POSES[k](t), hair: t * 8 - 4, lift: t * 4 }, o); h.update(r.buf.d); h.update(JSON.stringify(r.wrist));
  }
  assert.equal(h.digest('hex'), '95bc43db0fd5690a4ba74bc199e44a68');
});
test('každá podoba se vejde do obrázku ve všech pózách, i když jednou vyroste', () => {
  const big = LOOK.hair.map(hair => ({ ...DEFAULT, hair, height: 2, build: 2 }));
  // těžký úder sahá na okraj už u původního hrdiny, proto se porovnává s ním
  const edge = (look, k, t) => { const { d } = drawHero({ ...POSES[k](t), hair: 5, lift: 5 }, { look }).buf; let n = 0; for (let i = 0; i < 64; i++) n += !!d[i] + !!d[i * 64] + !!d[i * 64 + 63]; return n; };
  for (const k in POSES) for (const t of [0, .3, .7]) { const was = edge(DEFAULT, k, t); for (const look of [...every, ...big]) assert.ok(edge(look, k, t) <= was + 2, `${JSON.stringify(look)} ${k}`); }
});
test('každá volba má český název, který se vejde', () => {
  for (const [k, list] of Object.entries(LOOK)) { assert.ok(measure(T.look.rows[k]) < 54, k); for (const v of list) assert.ok(T.look.values[k][v], `${k} ${v}`); }
});
test('poškozený nebo chybějící vzhled spadne na výchozí', () => {
  assert.deepEqual(asLook(null), DEFAULT); assert.deepEqual(asLook({ hair: 'constructor', height: 99, skin: 'tmava' }), { ...DEFAULT, skin: 'tmava' });
  for (let i = 0; i < 50; i++) { const l = randomLook(); assert.deepEqual(asLook(l), l); }
  const l = { ...DEFAULT, hair: 'cop' }; wear(l); assert.equal(current().hair, 'cop'); wear(undefined); assert.deepEqual(current(), DEFAULT);
});
test('diváci si všímají jen toho, co je jiné', () => { assert.equal(remark(DEFAULT), null); assert.equal(remark(undefined), null); assert.ok(remark({ ...DEFAULT, face: 'paska' })); });
test('oba tvary oslovení: nic nezůstane v závorkách a vejde se', () => {
  const texts = JSON.stringify([data.dialogy, data.tutorial, data.vlohy_v_casti]).match(/"(?:[^"\\]|\\.)*"/g).map(s => JSON.parse(s)).concat(T.wish.ask, T.death.first, T.wish.list.map(w => w.line));
  for (const form of ['on', 'ona']) for (const s of texts) assert.ok(!/[{|}]/.test(inForm(s, form)), s);
  for (const form of ['on', 'ona']) { wear({ ...DEFAULT, form });
    for (const n of Object.values(data.dialogy)) { for (const r of n.radky ?? []) assert.ok(balance(r.text, 214).length <= 3, r.text); for (const c of n.volby ?? []) assert.ok(measure(inForm(c.text)) < 300, c.text); } }
  wear(undefined);
  assert.equal(inForm('Umřel{|a} jsem.', 'ona'), 'Umřela jsem.'); assert.equal(inForm('Umřel{|a} jsem.'), 'Umřel jsem.');
  assert.equal(nickname({ today: { flags: {} }, keep: { look: { form: 'ona' } } }), 'Mokrá'); assert.equal(nickname({ today: { flags: {} }, keep: {} }), 'Mokrej');
});
