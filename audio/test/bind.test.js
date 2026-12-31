// Plays the core without a browser and checks that every sound the binding asks for exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX, renderSfx } from '../src/sfx.js';
import { TRACKS } from '../src/music.js';
import { bindGame, uiSound } from '../src/bind.js';

const fakeAudio = () => {
  const calls = [];
  const log = (k) => (...a) => { calls.push([k, ...a]); return { stop() {}, set() {} }; };
  return {
    calls, world: { rain: 0, crowd: 'calm' }, listener: { x: 0 }, ctx: { currentTime: 0 },
    music: { track: null, play: log('music'), setLevel: log('level'), win: log('win'), stop: log('musicStop'), level: 0 },
    ...Object.fromEntries(['play', 'reset', 'setPlace', 'setRain', 'setHealth', 'setMuffle', 'duck', 'die', 'rewind', 'wake', 'final'].map((k) => [k, log(k)])),
  };
};
const check = (audio) => {
  for (const [k, name] of audio.calls) {
    if (k === 'play') assert.ok(SFX[name], `missing sound ${name}`);
    if (k === 'music') assert.ok(TRACKS[name], `missing track ${name}`);
  }
};

test('a fight, a death and a return reach the sounds', async () => {
  const { Game, STEP } = await import('../../core/src/game.js');
  const level = (await import('../../core/levels/arena.js')).default;
  const game = new Game({ level, seed: 3 }), audio = fakeAudio();
  bindGame(audio, { bus: game.bus, game });
  game.newRun('normal');
  const { Input } = await import('../../core/src/input.js');
  const input = new Input();
  const foe = game.enemies.find((e) => e.kind === 'brawler');
  game.player.x = foe.x - 30;
  for (let i = 0; i < 120 * 90 && !audio.calls.some(([k]) => k === 'wake'); i++) {
    if (game.mode === 'play') game.player.hp = Math.min(game.player.hp, 12);
    game.advanceClock(STEP); game.step(input);
  }
  check(audio);
  const kinds = new Set(audio.calls.map(([k]) => k));
  const sounds = new Set(audio.calls.filter(([k]) => k === 'play').map(([, n]) => n));
  for (const k of ['music', 'die', 'rewind', 'wake']) assert.ok(kinds.has(k), `${k} never happened`);
  assert.ok(sounds.has('hero.hurt') && sounds.has('combat.windup'), [...sounds].join());
});

test('every event with a plausible payload maps to existing sounds', () => {
  const handlers = {}, audio = fakeAudio(), foe = { id: 'f', kind: 'zvon', hp: 50, maxHp: 420, awake: true, dead: false, def: {} };
  const bus = { on: (n, f) => { (handlers[n] ??= []).push(f); return () => {}; } };
  const game = { enemies: [foe], player: { x: 0, hp: 20, maxHp: 100 }, camera: { x: 0 }, level: { ambience: 'ulicka' } };
  bindGame(audio, { bus, game });
  const moves = ['light1', 'heavy', 'srdce', 'rozmach', 'retez', 'uder_na_zvon', 'slet', 'beran', 'jab', 'finta'];
  for (const [name, list] of Object.entries(handlers)) for (const move of moves) for (const target of ['hero', 'f']) for (const critical of [true, false]) for (const mode of ['paused', 'play', 'menu'])
    list.forEach((f) => f({ who: 'f', target, move, critical, armored: critical, strength: 0.6, surface: 'mud', kind: 'zvon', cause: 'wall', mode, previous: 'paused', x: 1, y: 1, returnsLeft: 1, amount: 3 }, name));
  assert.ok(audio.calls.some(([k, l]) => k === 'level' && l === 3));
  check(audio);
});

test('creatures, spells and special weapons use their own sounds', () => {
  const setup = (kind, def = {}) => {
    const handlers = {}, audio = fakeAudio(), foe = { id: 'f', kind, hp: 50, maxHp: 100, awake: true, dead: false, def };
    bindGame(audio, { bus: { on: (n, f) => { (handlers[n] ??= []).push(f); return () => {}; } }, game: { enemies: [foe], player: { x: 0, hp: 20, maxHp: 100 }, level: { ambience: 'les' } } });
    const fire = (name, e = {}) => { audio.calls.length = 0; handlers[name].forEach((f) => f({ who: 'f', kind, x: 1, y: 1, ...e }, name)); check(audio); return audio.calls.map(([, n]) => n); };
    return { audio, fire };
  };
  for (const kind of ['goblin', 'prakac', 'saman', 'sliz', 'slizek', 'sliz_jantar', 'rudozrout', 'hejkal', 'svetlonos', 'mura', 'kostlivec', 'havir', 'pavouk', 'golem', 'ork', 'bedlak', 'krtek', 'baba', 'obr', 'kralovna', 'san']) {
    const { fire } = setup(kind);
    for (const [name, e] of [['enemy.alert'], ['telegraph', { move: 'x', kind: 'heavy' }], ['hit', { target: 'f', strength: 0.6 }], ['enemy.died']]) assert.ok(fire(name, e).some((n) => n.startsWith('mon.')), `${kind} ${name}`);
  }
  const people = setup('soudek'); assert.deepEqual(people.fire('enemy.alert'), ['jama']);
  assert.ok(setup('drak', { nestvura: true }).fire('enemy.alert').includes('lov'), 'an unknown creature still gets a fight');
  const calm = setup('goblin'); Object.assign(calm.audio.music, { track: 'lov', level: 3 });
  assert.ok(!calm.fire('enemy.alert').includes('lov'), 'a weaker foe must not calm the music down');
  const { fire } = setup('goblin');
  for (const id of ['jiskra', 'koreny', 'ticho', 'krok']) assert.ok(fire('cast', { spell: id, form: 'tap' }).includes(`kouzlo.${id}`));
  assert.ok(fire('cast', { spell: 'neznam', form: 'full' }).includes('kouzlo.slovo'));
  for (const [name, e] of [['bolt.end', { how: 'hit' }], ['bolt.end', { how: 'wall' }], ['kamen.ton', { n: 3 }], ['reap', { strength: 1 }], ['ward.break'], ['spell.eat'], ['echo.burst'], ['blink'], ['enemy.pile'], ['enemy.rise'], ['burst.warn'], ['burst'], ['enemy.phase']]) assert.ok(fire(name, e).length || name === 'enemy.phase', name);
  for (const move of ['kosa1', 'kosa2', 'kosa3', 'kosaDash', 'kosaAir']) assert.ok(fire('swing', { who: 'hero', move, strength: 0.5 }).includes('blade.swing.kosa'), move);
  assert.ok(!fire('telegraph', { move: 'pul', kind: 'heavy' }).includes('bell.morning'), 'the morning bell belongs to the morning');
});

test('ores, bolts, sigils and guardians have sounds, mines get louder with depth', async () => {
  const { soundOf, PLACES } = await import('../src/engine.js');
  const audio = fakeAudio(), handlers = {}, foe = { id: 'f', kind: 'san', hp: 1, maxHp: 2, awake: true, def: {} };
  bindGame(audio, { bus: { on: (n, f) => { (handlers[n] ??= []).push(f); return () => {}; } }, game: { enemies: [foe], player: { x: 0, hp: 9, maxHp: 9 }, level: { ambience: 'les' } } });
  const fire = (name, e) => { audio.calls.length = 0; handlers[name].forEach((f) => f({ who: 'f', x: 1, y: 1, ...e }, name)); check(audio); return audio.calls; };
  for (const kind of ['zazeh', 'horeni', 'zmrazeni', 'blesk', 'jiskra', 'ozvena', 'uskok', 'vybuch', 'krev', 'hora', 'stit']) assert.equal(fire('ore', { kind }).length, 1, kind);
  for (const kind of ['chlad', 'mech']) assert.equal(fire('ore', { kind }).length, 0, kind);
  for (const kind of ['repa', 'kuzelka', 'kamen', 'balvan', 'mince', 'kahan', 'pavucina', 'vytrus', 'sipka', 'nezname']) assert.equal(fire('throw.land', { kind }).length, 1, kind);
  for (const kind of ['pisk', 'prach', 'repa', 'nezname']) fire('throw', { kind });
  for (const kind of ['koreny', 'kruh', 'zaval', 'rampouch', 'zar', 'houby', 'smola']) assert.equal(fire('sigil.burst', { kind }).length, 1, kind);
  for (const e of [['refuse', { why: 'kniha' }], ['refuse', { why: 'svice' }], ['refuse', { why: 'navrat' }], ['ledger.pay'], ['ledger.empty'], ['candles.lit'], ['candles.out'], ['seal'], ['seal.deny'], ['seal.end'], ['enemy.rewind'], ['enemy.return', { kind: 'ludmila' }], ['hlas.padl']]) assert.ok(fire(...e).length, e[0]);
  for (const kind of ['nedoznely', 'septac', 'uctar', 'bozena', 'vratislav', 'ludmila']) assert.ok(fire('enemy.alert', { kind }).some(([k, n]) => k === 'music' && n === 'kult'), kind);
  assert.ok(!fire('enemy.alert', { kind: 'plamen' }).some(([k]) => k === 'music'));
  assert.ok(fire('enemy.phase', {}).some(([k, l]) => k === 'level' && l === 3));
  for (const mine of ['hlubina', 'koreni', 'sluj']) { let last = 0; for (let n = 1; n <= 10; n++) { const s = soundOf(`${mine}-${n}`); assert.ok(PLACES[s.place] && TRACKS[s.track] && s.level >= last, `${mine}-${n}`); last = s.level; } assert.equal(last, 3); }
});

test('UI events and every wish have a sound', () => {
  const audio = fakeAudio();
  for (const e of ['ui:move', 'ui:confirm', 'ui:back', 'ui:drop', 'ui:newGame', 'ui:continue']) { const n = audio.calls.length; uiSound(audio, e); assert.equal(audio.calls.length, n + 1, e); }
  for (const id of ['jilec', 'klic', 'hrebik', 'gros', 'kostka', 'strep']) { uiSound(audio, 'ui:wish', { id }); assert.equal(audio.calls.at(-1)[1], `wish.${id}`); }
  check(audio);
});

test('gameplay cues are always identical', () => {
  assert.equal(SFX['vrana.whistle'].n, 1); assert.equal(SFX['vrana.whistle'].pitch, 0); assert.ok(SFX['vrana.whistle'].fixed);
});

test('every sound is finite, audible and ends quietly', () => {
  for (const name of Object.keys(SFX)) for (const c of renderSfx(name, 0)) {
    let peak = 0; for (const v of c) { assert.ok(Number.isFinite(v), name); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.5 && peak <= 0.96, `${name} peak ${peak}`);
    assert.ok(Math.abs(c[0]) < 0.05 && (Math.abs(c.at(-1)) < 0.05), `${name} clicks`);
  }
});

test('the listening page names every sound exactly once', async () => {
  const { GROUPS } = await import('../catalog.js');
  const listed = GROUPS.flatMap((g) => g.items.map((i) => i[0])).sort();
  assert.deepEqual(listed, Object.keys(SFX).sort());
});

test('places and tracks only name sounds, loops, rooms and instruments that exist', async () => {
  const { PLACES } = await import('../src/engine.js'), { BEDS } = await import('../src/beds.js'), { INSTRUMENTS } = await import('../src/instruments.js');
  const moods = [0, 0.3, 0.75, 0.9, 1].flatMap((time) => [0, 0.6].map((rain) => ({ time, rain, crowd: null })));
  for (const [id, p] of Object.entries(PLACES)) {
    const loops = [...Object.entries(p.beds), ...(p.spots ?? []).map((s) => [s[0], s[4]])];
    for (const [bed, k] of loops) { assert.ok(BEDS[bed], `${id}: ${bed}`); for (const m of moods) assert.ok(k(m) >= 0 && k(m) <= 1.5, `${id}: ${bed}`); }
    for (const [name, lo, hi, k] of p.scatter) { assert.ok(SFX[name], `${id}: ${name}`); assert.ok(lo < hi); for (const m of moods) assert.ok(k(m) >= 0); }
  }
  for (const id of ['mestecko', 'kovarna', 'herna', 'trziste', 'krcma']) assert.ok(PLACES[id] && TRACKS[id], id);
  for (const [id, t] of Object.entries(TRACKS)) for (const l of t.lanes) assert.ok(INSTRUMENTS[l.inst], `${id}: ${l.inst}`);
});
