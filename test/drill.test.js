// Výcvik: poctivost cvičení, růst přes noc, strop, smrt a texty.
import test from 'node:test';
import assert from 'node:assert/strict';
import vycvik from '../design/vycvik.json' with { type: 'json' };
import { Game } from '../core/src/game.js';
import { die, memoryStorage } from '../core/src/save.js';
import { check, wrap } from '../ui/src/dialogue.js';
import { textPixels } from '../ui/src/font.js';
import { TALK } from '../ui/src/style.js';
import { DEFAULT, current, inForm, wear } from '../art/look.js';
import { POSES, drawHero } from '../art/rig.js';
import { alley } from '../game/levels.js';
import { heroMods } from '../game/growth.js';
import { Story } from '../game/story.js';
import { Hang, Lift, bodyOfRun, gradeOf, grow, roomFor, train } from '../game/work/drill.js';
import { isOpen, openPlace } from '../game/work/index.js';
import { hangPose, liftPose } from '../game/work/trainart.js';

const DT = 1 / 60;
const lift = at => { const l = new Lift(); for (let i = 0; i < 60 * 90 && !l.done; i++) { if (l.state === 'dole') l.hold(true); else if (l.state === 'nahoru' && l.h >= at) l.hold(false); l.update(DT); } assert.ok(l.done); return l.quality; };
const hang = (steer, late = 0) => { const h = new Hang(), past = []; while (!h.done) { past.unshift([h.swing, h.v]); h.update(DT, steer(...past[Math.min(late, past.length - 1)])); } return h; };
const damp = (swing, v) => swing < .12 ? 0 : -Math.sign(v);

test('kláda: u provazu je to nejlepší, moc nízko i moc vysoko nic nedá', () => {
  assert.equal(gradeOf(lift(.98)).kolik, .34); assert.equal(gradeOf(lift(.88)).kolik, .24);
  for (const at of [.1, .6, 1.22, 9]) assert.equal(gradeOf(lift(at)).kolik, 0, `${at}`);
});
test('hrazda: kdo zabírá, vydrží; kdo nedělá nic nebo drží jeden směr, nevyroste', () => {
  assert.equal(gradeOf(hang(damp).quality).kolik, .34); assert.ok(gradeOf(hang(damp, 12).quality).kolik >= .24);
  assert.equal(gradeOf(hang(() => 0).quality).kolik, 0); assert.ok(hang(() => -1).fell); assert.ok(hang((_, v) => Math.sign(v)).fell);
});
test('roste se až ráno, jen do stropu a smrt den dřiny vrátí', () => {
  const run = { deaths: 0, difficulty: 'easy', returnsUsed: 0, knowledge: [], keep: { look: { ...DEFAULT, build: 1 } }, today: { age: 18, level: 1, flags: {} } }; run.dayStart = structuredClone(run.today);
  const weak = heroMods(run); train(run, 'klada', 1); assert.equal(bodyOfRun(run).svaly, 0); die(run); assert.equal(grow(run), null);
  for (let i = 0; i < 12; i++) { train(run, 'klada', 1); train(run, 'hrazda', 1); grow(run); }
  assert.equal(bodyOfRun(run).svaly, 1); assert.equal(bodyOfRun(run).vyska, 2); assert.equal(roomFor(run, 'klada'), 0); assert.equal(grow(run), null);
  assert.ok(heroMods(run).damage > weak.damage && heroMods(run).maxHp === weak.maxHp + 12);
});
test('natrénované tělo je vidět a vejde se do obrázku i při cvičení', () => {
  const pixels = () => { const { d } = drawHero(POSES.idle(0)).buf; return d.reduce((n, c) => n + !!c, 0); };
  wear(DEFAULT); const before = pixels(); let last = before;
  for (const k of [.5, 1, 2]) { wear(DEFAULT, { vyska: k, svaly: k }); const now = pixels(); assert.ok(now > last, `${k}`); last = now; }
  for (const g of [-1, 0, 2]) { wear({ ...DEFAULT, height: Math.min(1, g), build: Math.min(1, g) }, g > 1 ? { vyska: 1, svaly: 1 } : {});
    const poses = [0, .3, .5, .8, 1, 1.25].map(liftPose).concat([[-.98, 0], [-.5, 2], [0, 2.9], [0, -2.9], [.5, -2], [.98, 0]].map(([a, v]) => hangPose(a, v)));
    for (const q of poses) { const { d } = drawHero(q).buf; for (let i = 0; i < 64; i++) assert.ok(!d[i] && !d[i * 64] && !d[i * 64 + 63] && !d[63 * 64 + i], JSON.stringify(q)); } }
  wear(DEFAULT, { vyska: 9 }); assert.equal(current().height, 2); wear(undefined);
});

function yard() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), ui = { screen: 'menu', show(name, info) { this.screen = name; this.info = info; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {} } });
  story.begin('normal'); Object.assign(game.run.today.flags, { stage: 'konec', zvon_porazen: true }); game.run.knowledge.push('jira_porazen');
  story.nextMorning('ohrada'); game.bus.emit('cesta', { prop: 'ohrada' }); return { game, ui, story };
}
test('celý den: kláda, noc, větší hrdina; podruhé za den to nejde', () => {
  const { game, story, ui } = yard(), { run } = game, ctx = { game, ui, story, done() { this.left = true; } };
  assert.ok(isOpen('klada', ctx)); const a = openPlace('klada', ctx);
  for (let i = 0; i < 60 * 90 && !ctx.left; i++) { if (ui.screen === 'talk') { assert.equal(ui.info.start, 'vycvik.klada'); a.talkEnd('@zacit'); } if (a.drill && !a.finished) { if (a.drill.state === 'dole') a.action('light', true); else if (a.drill.h >= .98) a.action('light', false); } a.update(DT); }
  assert.ok(ctx.left); assert.ok(run.today.minutes >= 480); assert.ok(!isOpen('klada', ctx)); assert.ok(isOpen('hrazda', ctx));
  story.nextMorning('ohrada'); assert.equal(bodyOfRun(run).svaly, .34); assert.equal(run.dayStart.vycvik.svaly, .34);
  assert.equal(story.body.svaly, 0); for (let i = 0; i < 150; i++) story.update(DT); assert.equal(story.body.svaly, .34);
  run.today.minutes = 1100; game.bus.emit('cesta', { prop: 'ohrada' }); assert.ok(!isOpen('klada', ctx), 'bez Jíry ne');
});
test('u nářadí se vždycky něco řekne a texty se vejdou', () => {
  for (const id of ['klada', 'hrazda']) for (const vars of [{ kruh_plny: true }, { [`${id}_dnes`]: true, jira_tu: true }, {}]) assert.equal(vycvik.dialogy[`mesto.${id}`].radky.filter(r => check(r.kdyz, vars)).length, 1);
  const lines = Object.values(vycvik.dialogy).flatMap(n => n.radky.map(r => r.text)).concat(Object.values(vycvik.rano).flat(), vycvik.prirustek.flatMap(g => g.slova), Object.values(vycvik.nocni));
  for (const s of lines) for (const form of ['on', 'ona']) { const text = inForm(s, form); assert.ok(!/[{|}]/.test(text), text); assert.ok(wrap(text, TALK.width).length <= 3, text); for (const ch of text) if (ch.trim() && ch !== '?') assert.notDeepEqual(textPixels(ch), textPixels('?'), ch); }
});
test('kdo to vzdá dřív, než začne, o dnešní cvičení nepřijde', () => {
  for (const id of ['klada', 'hrazda']) {
    const { game, story, ui } = yard(), ctx = { game, ui, story, done() { this.left = true; } }; game.run.today.flags[`vycvik_${id}`] = true;
    const a = openPlace(id, ctx); for (let i = 0; i < 60 * 15 && !a.drill; i++) a.update(DT);
    a.update(DT); a.action('interact', true); assert.ok(ctx.left); assert.ok(isOpen(id, ctx)); assert.equal(game.run.today.minutes, 420);
  }
});
