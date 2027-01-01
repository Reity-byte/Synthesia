// Konec pro Bohatství: kdo hrdinovi dluží, krach na lanech oběma směry a co po něm zůstane. Jádro i příběh jsou skutečné.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP } from '../core/src/game.js';
import { Input } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { alley } from '../game/levels.js';
import { Story } from '../game/story.js';
import { heroMods, nickname } from '../game/growth.js';
import { notesOf } from '../game/endings/bohatstvi.js';
import { Epilogue } from '../game/endings/epilogue.js';
import { HALL } from '../game/endings/krach-show.js';
import { Crash, GROUND, HIGH, LOW, ROPE, trayOf } from '../game/endings/krach.js';
import { DATA, doneCount, stateOf } from '../game/endings/rules.js';
import { Exchange, FIRMS } from '../game/trades/shares.js';
import { vault } from '../game/trades/land.js';
import { measure } from '../ui/src/font.js';
import { inForm } from '../art/look.js';

const data = DATA.gros, R = data.cisla.krach, far = { x: 9000, y: 0 };
function visit() {
  const game = new Game({ level: alley(), storage: memoryStorage(), seed: 5 }), input = new Input(), ui = { screen: 'menu', show(name, info) { this.screen = name; this.talk = name === 'talk' ? info : null; } };
  const story = new Story({ random: () => .05, game, ui, hooks: { fade: fn => fn(), crowd() {}, bucket() {}, anchors() {}, levelUp() {}, end() {}, map() {}, gift() {} } });
  const run = (s, each) => { for (let t = 0; t < s; t += 1 / 60) { let n = Math.round(game.advanceClock(1 / 60) / STEP); while (n-- > 0) game.step(input); story.update(1 / 60); story.wilds.tick(); story.activity?.update(1 / 60); each?.(); } };
  const v = { game, ui, story, run, state: () => stateOf(game.run), has: id => game.props.some(p => p.id === id), end: id => { ui.screen = 'hud'; story.go(id); run(.1); } };
  story.begin('normal'); game.run.keep.wish = 'gros'; story.nextMorning('ohrada'); run(1); Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true });
  return Object.assign(v, {
    open(n = 4) { for (const k of data.kroky.slice(0, n)) v.state().kroky[k.id] = 1; run(8); v.end('@finale_bohatstvi_volno'); return v; },
    hall(n) { v.open(n); story.wilds.go('vahy', 960); run(.5); v.end('@finale_bohatstvi_vejit'); run(1.5); return v; },
    put(side, i) { const l = game.level.ledges.find(q => q.id === `${side}-${i}`), p = game.player; p.x = p.px = (l.x0 + l.x1) / 2; p.y = p.py = l.y - 3; p.vx = 0; p.vy = 80; p.onGround = false; } });
}
/** Dohraje krach za hrdinu: pravidla dostanou rovnou výsledek. */
const settle = (v, jak) => { v.end(`@finale_bohatstvi_${jak}`); const c = HALL.crash; if (jak === 'drzet') { c.t = R.cas - .05; } else c.ropes.slice(0, R.srazit).forEach(r => { r.broken = true; }); v.run(8); };

test('krach: závaží zvedá, podnik táhne dolů a lano má pořád stejnou délku', () => {
  const c = new Crash('drzet', 4, 3), h = c.ropes[2].h; c.step(.5, { i: 2, side: 'zavazi' }, far); assert.ok(c.ropes[2].h > h); assert.ok(c.ropes[1].h < 110 && c.ropes[1].h >= LOW);
  const d = new Crash('srazit', 4, 3), g = d.ropes[2].h; d.step(.5, { i: 2, side: 'podnik' }, far); assert.ok(d.ropes[2].h < g); for (const r of [...c.ropes, ...d.ropes]) { assert.ok(r.h <= HIGH); assert.equal(trayOf(r, 'podnik')[2] + trayOf(r, 'zavazi')[2], 2 * GROUND - ROPE); }
});
test('krach: kdo nic nedělá, prohraje oběma směry, a víc úpisů vydrží déle', () => {
  const idle = (jak, n) => { const c = new Crash(jak, n, 9); while (!c.result) c.step(1 / 60, null, far); return c; };
  const few = idle('drzet', 4), many = idle('drzet', 8); assert.equal(few.result, 'prohra'); assert.equal(many.result, 'prohra'); assert.ok(many.t > few.t + 2, `${few.t} ${many.t}`); assert.equal(few.upisy, 0); assert.equal(idle('srazit', 8).result, 'prohra');
});
test('krach: kdo stojí na jednom laně moc dlouho, tomu ho Rada podrží', () => {
  const c = new Crash('srazit', 4, 9); c.ropes[0].h = c.top; let held = false; for (let t = 0; t < 4 && !held; t += 1 / 60) { c.step(1 / 60, { i: 0, side: 'podnik' }, far); held = c.ropes[0].prop > 0; } assert.ok(held);
});
test('radní začnou dlužit podle toho, co hrdina má', () => {
  const v = visit(), { today } = v.game.run; today.coins = 450; v.run(8); assert.deepEqual(Object.keys(v.state().kroky), ['hotovost']); today.coins = 0; vault(v.game.run).ulozeno = 150; v.run(8); assert.ok(v.state().kroky.banka);
  const x = new Exchange(v.game.run); today.coins = 2000; for (const id of ['nit', 'dul']) for (let i = 0; i < 10; i++) x.up(id); today.coins = 0; v.run(8); assert.ok(v.state().kroky.burza); assert.equal(doneCount(v.game.run), 3);
});
test('půjčka radní přidá úpis jednou, po otevření se počítají i další dlužníci', () => {
  const v = visit().open(4); v.game.run.today.coins = 150; v.story.wilds.go('vahy', 960); v.run(.5); assert.ok(v.has('prevazilova')); assert.equal(notesOf(v.game.run), 4);
  v.end('@finale_bohatstvi_pujcit'); v.end('@finale_bohatstvi_pujcit'); assert.equal(v.game.run.today.coins, 50); assert.equal(notesOf(v.game.run), 5); v.game.run.today.coins = 500; v.end('@finale_bohatstvi_vejit'); v.run(1.5); v.end('@finale_bohatstvi_drzet'); assert.equal(HALL.crash.upisy, 6);
});
test('bez otevřeného finále se do síně nedá', () => { const v = visit(); v.story.wilds.go('sin', 240); v.run(.5); assert.equal(v.game.level.id, 'vahy'); });
test('hrdina jede s plošinou nahoru i dolů a dopad škubne lanem', () => {
  const v = visit().hall(); assert.equal(v.ui.talk.start, 'konec.bohatstvi.pred'); v.end('@finale_bohatstvi_drzet'); const c = HALL.crash, r = c.ropes[3], h = r.h; v.put('zavazi', 3); let apart = 0, rode = 0;
  v.run(.9, () => { const p = v.game.player; if (p.onGround) { rode++; apart = Math.max(apart, Math.abs(p.y - trayOf(r, 'zavazi')[2])); } }); assert.ok(rode > 40, `${rode}`); assert.ok(apart < .6, `${apart}`); assert.ok(r.h > h + 25 || r.h === HIGH);
  c.ropes[3].h = 100; v.put('podnik', 3); v.run(.5); assert.ok(r.h < 85); assert.ok(Math.abs(v.game.player.y - trayOf(r, 'podnik')[2]) < 1);
});
test('balík knih hrdinu shodí, ale nezraní', () => {
  const v = visit().hall(); v.end('@finale_bohatstvi_drzet'); const p = v.game.player, { hp } = p; HALL.crash.stones.push({ x: p.x, y: p.y - 40, warn: 0, v: 200, seed: 1 }); v.run(.2); assert.equal(p.state, 'hurt'); assert.equal(p.hp, hp); v.run(1); assert.equal(p.state, 'free');
});
for (const jak of ['drzet', 'srazit']) test(`prohra „${jak}“ nic nebere a dá se zkusit znovu`, () => {
  const v = visit().hall(), { deaths } = v.game.run, coins = v.game.run.today.coins; v.end(`@finale_bohatstvi_${jak}`); const c = HALL.crash; if (jak === 'drzet') { c.upisy = 0; c.ropes.slice(0, 3).forEach(r => { r.h = LOW; }); } else c.t = R.cas; v.run(6);
  assert.equal(v.game.level.id, 'vahy'); assert.equal(v.ui.talk.start, `konec.bohatstvi.ko_${jak}`); assert.equal(v.state().stav, 'otevreno'); assert.deepEqual([v.game.run.deaths, v.game.run.today.coins], [deaths, coins]);
  v.end('@finale_bohatstvi_vejit'); v.run(1.5); assert.equal(v.ui.talk.start, 'konec.bohatstvi.pred'); v.end('@finale_bohatstvi_ven'); v.run(.5); assert.equal(v.game.level.id, 'vahy');
});
for (const [jak, how] of [['veritel', 'drzet'], ['odpusteno', 'drzet'], ['krach', 'srazit'], ['gros', 'srazit']]) test(`výhra a konec „${jak}“: odměna, burza i hra jde dál`, () => {
  const v = visit().hall(), { run } = v.game, before = heroMods(run), name = nickname(run), coins = run.today.coins; settle(v, how); assert.equal(v.ui.talk?.start, how === 'drzet' ? 'konec.bohatstvi.udrzel' : 'konec.bohatstvi.spadlo');
  v.end(`@finale_bohatstvi_${how === 'drzet' ? 'krach' : 'veritel'}`); assert.equal(v.state().stav, 'otevreno', 'konec z druhé cesty nejde vybrat');
  v.end(`@finale_bohatstvi_${jak}`); v.run(2); const a = v.story.activity; assert.ok(a instanceof Epilogue); assert.equal(v.state().jak, jak); a.next(); a.next(); v.run(3);
  assert.ok(!v.story.activity); assert.equal(v.game.level.id, 'vahy'); assert.ok(v.story.playing && v.has('prevazilova')); const after = heroMods(run); assert.ok(after.maxHp > before.maxHp || (after.damage ?? 0) > (before.damage ?? 0)); assert.equal(nickname(run), jak === 'gros' ? 'Ten s jedním grošem' : name);
  assert.equal(run.today.coins - coins, jak === 'krach' ? data.cisla.vytezek : 0); const otres = new Exchange(run).state.otresy.at(-1); assert.equal(Math.sign(otres.sila), how === 'drzet' ? 1 : -1);
  const now = run.today.coins; v.story.nextMorning('ohrada'); v.run(2); assert.equal(run.today.coins - now, jak === 'veritel' ? v.state().splatka : 0); if (jak === 'veritel') assert.ok(v.state().splatka >= data.cisla.splatka);
});
test('výkřiky v síni se vejdou do bubliny', () => { const { text } = data; for (const l of [text.panika, text.upis, text.krach, text.opora, text.vlny, text.vlny_srazit, Object.values(text.start), [text.zvon, text.pramen]].flat()) assert.ok(measure(inForm(l, 'ona')) < 330, l); });
