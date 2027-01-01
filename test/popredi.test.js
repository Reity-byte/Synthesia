// Nic nesmí hrdinovi překážet: pulty, kašny a lavice stojí za chodníkem a v ulicích se kreslí před lidmi, ne přes ně.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Pix } from '../art/pix.js';
import { C } from '../art/palette.js';
import { recede } from '../art/scenes/paint.js';

test('pult se posune od chodníku a nechá pod sebou stín', () => {
  const p = new Pix(20, 240); p.rect(5, 210, 8, 14, C.W3); recede(p, 224);
  assert.equal(p.get(6, 207), C.W3); assert.equal(p.get(6, 220), C.W3);
  assert.equal(p.get(6, 221), C.P1); assert.equal(p.get(6, 223), C.P2);
  assert.equal(p.get(2, 223), 0, 'vedle pultu stín není');
});

test('ve městě se pulty kreslí dřív než chodci a hrdina', () => {
  for (const [file, near] of [['city', 'stalls?.blit('], ['town', 'near.blit(']]) {
    const s = readFileSync(new URL(`../game/scenes/${file}.js`, import.meta.url), 'utf8'), at = s.indexOf(near);
    assert.ok(at > 0 && at < s.indexOf('paintWalker(easel') && at < s.lastIndexOf('people?.()'), file);
  }
});
