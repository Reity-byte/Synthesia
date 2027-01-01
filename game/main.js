// Spojí jádro, grafiku, rozhraní, zvuk a příběh do jedné hry. Žádná pravidla tu nejsou.
import { C } from '../art/palette.js';
import { wear } from '../art/look.js';
import { Game, STEP } from '../core/src/game.js';
import { Input, bindDevices } from '../core/src/input.js';
import { browserStorage } from '../core/src/save.js';
import { createUI } from '../ui/src/index.js';
import { SETTINGS } from '../ui/src/inner.js';
import { drawSpeech } from '../ui/src/dialogue.js';
import { drawText, measure } from '../ui/src/font.js';
import { drawBrush } from '../ui/src/brush.js';
import { T } from '../ui/src/strings.cs.js';
import { PAL } from '../ui/src/palette.js';
import { createAudio, bindGame, uiSound, soundOf, SFX } from '../audio/src/index.js';
import { Easel, Screen } from './easel.js';
import { alley } from './levels.js';
import { Overlay } from './overlay.js';
import { armorOf } from './items/index.js';
import { rainAt } from './town-life.js';
import { SYSTEMS } from './wilds/systems.js';
import { CITY } from './city/places.js';
import { Swap } from './items/swap.js';
import { Stage } from './stage.js';
import { Story } from './story.js';
import { grow, treePoints } from './tree.js';
import { whoState } from './growth.js';
import { bookOf } from './book.js';
import { DEPTHS } from './wilds/depths.js';
import { aimsOf } from './aims.js';
import { hints, purse } from './work/place.js';
import mesto from '../design/mestecko.json' with { type: 'json' };
import vyzvy from '../design/vyzvy.json' with { type: 'json' };

const MAX_FRAME = .05, SETTINGS_KEY = 'isekai.settings', LOOK_KEY = 'isekai.look';
const UI_KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', NumpadEnter: 'confirm', Space: 'confirm', KeyE: 'confirm', Escape: 'back', KeyP: 'back', Backspace: 'back' };
const UI_PAD = { interact: 'up', down: 'down', left: 'left', right: 'right', jump: 'confirm', dodge: 'back', pause: 'back' };
const CROWD = { klid: 'calm', napeti: 'calm', jasot: 'hot', nuda: 'angry' };
const SOUND_OF = { ulicka: ['ulicka', 'ulicka', null], ohrada: ['ohrada', 'ohrada', 'calm'], mestecko: ['mestecko', 'mestecko', null],
  ...Object.fromEntries(['plane', 'les', 'kruh', 'skaly', 'stola', 'doupe', ...Object.keys(CITY)].map(id => [id, [id, id, null]])), bojiste: ['plane', 'skaly', null], namesti: ['trh', 'kolbiste', null], rano: ['zvonice', 'zvonice', null], sin: ['burza', 'kolbiste', null], prah: ['zvonice', 'kolbiste', null], zapesti: ['hradby', 'hradby', null], dlan: ['trh', 'trh', null], prsty: ['zvonice', 'zvonice', null], vyhen: ['kovarny', 'kolbiste', null],
  ...Object.fromEntries(['hvozd', 'nema', ...Object.keys(DEPTHS)].map(id => { const { place, track, level } = soundOf(id); return [id, [place, track, null, level]]; })) };     // čím hlouběji, tím víc hraje
/** Čím mluví lidé z města: [zvuk, výška]. */
const VOICES = { vorar: ['jira', 1.08], jiskra: ['vrana', 1.3], rytir: ['zvon', 1.3], klin: ['jira', .8], sojka: ['vrana', 1.25], zejdlik: ['dura', .95], brblal: ['cvrcek', .7], stary: ['kvicala', .85], kapuce: ['vrana', .7], host: ['dav', .9], okno: ['dav', 1.1], mechova: ['jira', .92], sudy: ['cvrcek', .8], matlova: ['dura', 1.12], kubat: ['jira', 1.15], tuhyk: ['vrana', 1.1], repka: ['dura', 1.3], klika: ['vrana', .8], ondrej: ['kvicala', .8] };
Object.assign(T.names, mesto.jmena, vyzvy.jmena, ...SYSTEMS.map(s => s.jmena ?? {})); Object.assign(VOICES, ...SYSTEMS.map(s => s.hlasy ?? {}));
/** Místa pod širým nebem, kde je slyšet déšť. */
const OPEN_AIR = new Set(['mestecko', 'plane', 'les', 'hvozd', 'kruh', 'skaly', 'hradby', 'trh', 'kovarny', 'vahy', 'zvonice', 'bojiste', 'zapesti', 'dlan', 'prsty', 'namesti', 'rano', 'prah']);
const VOLUME = { music: .8, sfx: 1, amb: 1 };

/** how: storage = kam se ukládá, ready = co udělat po spuštění (ukázky jednotlivých částí). */
export function start(canvas, how = {}) {
  const storage = how.storage ?? browserStorage(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved = {}; try { saved = JSON.parse(storage.getItem(SETTINGS_KEY)) ?? {}; } catch { /* poškozené nastavení: platí výchozí */ }
  const game = new Game({ level: alley(), storage, seed: Date.now() | 0 });
  const input = new Input(), devices = bindDevices(input, canvas.parentElement);
  const screen = new Screen(canvas), stage = new Stage({ game, easel: new Easel(), screen }), overlay = new Overlay();
  // Zvuk nesmí nikdy zastavit hru: když selže, hraje se potichu.
  let audio = null, speaker = null;
  const quietly = fn => { if (audio) try { return fn(audio); } catch (err) { if (!quietly.told) console.error('[zvuk]', err); quietly.told = true; } return null; };
  try { audio = createAudio(); bindGame(audio, { bus: game.bus, game, rewindSeconds: 3.4 }); } catch (err) { console.error('[zvuk] hra poběží potichu', err); audio = null; }
  const sound = (name, options) => {
    const who = name.startsWith('talk.') && !SFX[name] && VOICES[name.slice(5)];     // místnosti volají hlas jménem člověka
    return quietly(a => who ? a.play(`talk.${who[0]}`, { ...options, pitch: who[1] }) : a.play(name, options));
  };
  const ui = createUI({ calm, settings: saved, emit });
  stage.noise = (name, options) => { if (game.mode === 'play' && !story.activity) sound(name, options); };
  const story = new Story({ game, ui, sound,
    music: { level: n => quietly(a => a.music.setLevel(n, 'bar')), boss: () => quietly(a => { a.music.play('zvon', { level: 0 }); a.setCrowd('hush'); }) },
    hooks: {
      fade: fn => overlay.fade(fn), bucket: () => stage.scenes.alley.bucket(), anchors: into => stage.anchors(into),
      crowd: mood => { if (stage.crowd === mood) return; stage.crowd = mood; quietly(a => a.setCrowd(game.enemies.some(e => e.kind === 'zvon') && mood !== 'jasot' ? 'hush' : CROWD[mood])); },
      stage: () => stage, place: () => place(),
      townTouch: id => { if (id === 'studna') stage.scene.draw(); },
      levelUp: (level, gift) => overlay.levelUp(level, gift, () => { sound('hero.levelup'); if (gift && level <= 3) sound('hero.hint', { delay: 1.2 }); }, game.run.today.points, treePoints(game.run)),
      gift: (title, lines, great) => overlay.gift(title, lines, () => sound(great ? 'hero.blessing' : 'hero.hint')),
      end: data => overlay.end(data),
      map: () => openMap(), titled: () => Boolean(overlay.level), discover: spot => stage.thread.found(spot), knot: (x, y) => stage.thread.knot(x, y),
    } });

  stage.wilds = story.wilds;
  input.filter = (action, down) => story.wilds.input(action, down);

  // --- události rozhraní ----------------------------------------------------

  function setting(key, value) {
    if (key === 'sfx') quietly(a => a.setVolume('ui', value / SETTINGS.sfx)); // menu, hovory a zvon patří pod Zvuky
    if (VOLUME[key]) quietly(a => a.setVolume(key, VOLUME[key] * value / SETTINGS[key]));
    if (key === 'shake') game.settings.shake = value * (ui.settings.calm ? .2 : 1);
    if (key === 'calm') setting('shake', ui.settings.shake);
  }
  function place() {                                     // zvuk místa; při smrti si ho řídí napojení zvuku samo
    const stageName = game.run?.today.flags.stage, id = stage.inWild ? game.level.place : stage.inAlley ? 'ulicka' : stage.inTown ? 'mestecko' : 'ohrada', [where, track, crowd, depth = 0] = SOUND_OF[id];
    stage.crowd = 'klid';
    quietly(a => {
      a.setPlace(where); a.setRain(OPEN_AIR.has(id) ? townRain() : id !== 'ulicka' ? 0 : stageName ? .7 : 1); a.setCrowd(crowd);
      a.music.play(track, { level: stageName === 'tutorial' ? 1 : depth });
    });
  }
  const townRain = () => { const { day, minutes } = game.run.today; return rainAt(day, minutes) * .6; };
  /** Zvuk města i krajiny: kde hrdina je, prší-li, bojuje-li se a kdo po něm jde. Co se nezměnilo, na to zvuk sám nesáhne. */
  function townSound() {
    const street = stage.inWild ? game.level.place : stage.inTown ? 'mestecko' : null;
    if (!street || !game.run || game.mode !== 'play') return;
    const { activity, ambush } = story, foe = game.enemies.find(e => e.fought && !e.dead)?.kind;
    quietly(a => a.town({ street, inside: activity?.where, x: game.player.x, rain: OPEN_AIR.has(street) ? townRain() : 0, fight: stage.inWild && (fought > 0 || Boolean(game.nearestFoe())), suspicion: activity?.table?.podezreni,
      ambush: stage.inWild ? null : { rec: 'talk', boj: foe ?? 'talk', konec: 'won' }[ambush?.state] ?? null }));
  }
  function toMenu() {
    story.dropActivity();
    if (game.mode === 'play' || game.mode === 'paused') game.toMenu(); else game.setMode('menu');
    overlay.clear(); ui.show('menu');
  }
  function emit(event, data) {
    quietly(a => uiSound(a, event, data));
    switch (event) {
      case 'ui:newGame': { let look; try { look = JSON.parse(storage.getItem(LOOK_KEY)); } catch { /* začne se od výchozí podoby */ } return ui.show('look', { difficulty: data.difficulty, look }); }
      case 'ui:look': try { storage.setItem(LOOK_KEY, JSON.stringify(data.look)); } catch { /* bez uložení */ } overlay.clear(); return story.begin(data.difficulty, data.look);
      case 'ui:lookBack': return ui.show('menu');
      case 'ui:continue': overlay.clear(); story.resume(); return place();
      case 'ui:wish': return story.wished(data.id);
      case 'ui:talkEnd': return story.activity?.talkEnd ? story.activity.talkEnd(data.go) : story.go(data.go);
      case 'ui:choice': return story.activity?.choice ? story.activity.choice(data) : story.chose(data);
      case 'ui:effect': story.warned = true; return;
      case 'ui:skipTutorial': return story.skipTutorial();
      case 'ui:say': speaker = data.who; if (speaker !== 'mysl') { const [voice, pitch] = VOICES[speaker] ?? [speaker, 1]; sound(`talk.${voice}`, { pitch }); } return;
      case 'ui:pause': return pause();
      case 'ui:resume': return game.resume();
      case 'ui:bag': game.resume(); ui.show('hud'); return story.openBag();
      case 'ui:quit': return toMenu();
      case 'ui:book': return ui.show('book', bookOf(game.run));
      case 'ui:bookClose': ui.show('hud'); return game.resume();
      case 'ui:mapFlip': return ui.show('map', story.wilds.sheet(data.rub));
      case 'ui:mapClose': ui.show('hud'); return game.resume();
      case 'ui:goal': story.wilds.setGoal(data.goal); return;
      case 'ui:settings': return ui.show('pause', { page: 'settings' });
      case 'ui:setting': setting(data.key, data.value); try { storage.setItem(SETTINGS_KEY, JSON.stringify(ui.settings)); } catch { /* bez uložení */ } return;
      case 'ui:grow': if (grow(game.run, data.id)) { story.applyMods(); sound('hero.blessing'); game.save(); } return;
      case 'ui:spend': return spend(data.stat);
      case 'ui:returned': return story.returned();
      case 'ui:gameOver': game.loadLevel(alley()); return toMenu();
    }
  }
  function spend(stat) {
    const { today } = game.run;
    if (!(today.points > 0)) return;
    today.points--; (today.stats ??= {})[stat] = (today.stats[stat] ?? 1) + 1;
    story.applyMods(); game.save();
  }
  function openMap() {
    if (game.mode !== 'play' || overlay.busy || ui.screen !== 'hud' || story.activity || !story.wilds.hasPaper || game.nearestFoe() || game.locked) return;
    game.pause(); ui.show('map', story.wilds.sheet());
  }
  function openBook() {
    if (game.mode !== 'play' || overlay.busy || ui.screen !== 'hud' || story.activity || game.nearestFoe() || game.locked) return;
    game.pause(); ui.show('book', bookOf(game.run));
  }
  function pause() {
    if (game.mode !== 'play' || overlay.busy) return;
    story.activity?.held?.clear(); game.pause(); ui.show('pause');     // puštění během pauzy by se k činnosti nedostalo
  }

  // --- ovládání --------------------------------------------------------------

  const state = { }, held = new Set();
  let rolled = 0, padPolling = false, pointer = null, mouse = null;
  const act = action => {
    if (overlay.ending) { if (action === 'confirm' && overlay.ready) { overlay.clear(); story.nextMorning('ohrada'); } return; }
    if (action === 'back' && ui.screen === 'hud' && !overlay.busy && story.activity?.back?.()) return;     // Esc nejdřív zavře to, co je rozložené. V místnosti, po které se chodí, otevře nabídku: ven vedou dveře
    if (ui.screen !== 'hud' || action === 'back') ui.action(action, state);
  };
  // Zachytává se dřív než v jádru: klávesa patří tomu, co bylo na obrazovce při stisku.
  addEventListener('keydown', e => {
    const action = UI_KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (action === 'confirm' && (ui.screen !== 'hud' || e.code === 'Enter')) held.add(e.code);
    if (!e.repeat || action !== 'confirm' && action !== 'back') act(action);
  }, true);
  const swap = new Swap(game, () => story.applyMods());
  addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ui.screen === 'hud' && !overlay.busy && !story.activity && swap.next()) sound('katana.sheath'); });
  addEventListener('keydown', e => { if ((e.code === 'KeyQ' || e.code === 'Tab') && ui.screen === 'map' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); ui.action('list', state); } });
  addEventListener('keydown', e => { if (e.code !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; ui.screen === 'map' ? act('back') : openMap(); });
  addEventListener('keydown', e => { if (e.code !== 'KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; ui.screen === 'book' ? act('back') : openBook(); });
  addEventListener('keydown', e => { if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || overlay.busy || overlay.ending || ui.screen !== 'hud') return; story.activity?.satchel ? story.activity.back() : story.openBag(); });
  addEventListener('keyup', e => held.delete(e.code), true);
  input.on((action, down) => { if (story.activity && ui.screen === 'hud' && !overlay.busy && action !== 'pause') story.activity.action?.(action, down); });
  input.on((action, down) => { if (!padPolling || !UI_PAD[action]) return; if (UI_PAD[action] === 'confirm') down && ui.screen !== 'hud' ? held.add('pad') : held.delete('pad'); if (down) act(UI_PAD[action]); });
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * 480 / r.width, (e.clientY - r.top) * 270 / r.height]; };
  canvas.addEventListener('pointermove', e => { mouse = at(e); const hands = ui.screen === 'hud' && story.activity?.back && (story.activity.panel || story.activity.satchel); pointer = hands ? story.activity.point(...mouse) : ui.screen === 'hud' ? null : ui.hover(...at(e), state); canvas.style.cursor = ui.screen === 'hud' && !overlay.ending && !hands ? 'none' : pointer ? 'pointer' : 'default'; });
  canvas.addEventListener('pointerdown', e => {
    canvas.focus();
    if (overlay.ending) return act('confirm');
    if (ui.screen === 'hud' && !e.button && !overlay.busy) story.activity?.point?.(...at(e), true);
    if (ui.screen === 'hud' || e.button) return;
    const p = at(e);
    if (!ui.hover(...p, state) && ui.screen !== 'returning') return;
    const action = ui.press(...p, state);
    if (action === 'confirm') held.add('mouse');
    act(action);
  }, true);
  canvas.addEventListener('wheel', e => { if (ui.screen === 'book' && Math.abs(e.deltaY) > 3) { e.preventDefault(); if (e.timeStamp - rolled > 45) { rolled = e.timeStamp; ui.wheel(e.deltaY); } } }, { passive: false });
  addEventListener('pointerup', () => held.delete('mouse'));
  addEventListener('blur', () => { held.clear(); if (ui.screen === 'hud' || ui.screen === 'talk') pause(); });
  addEventListener('pagehide', () => game.save());
  game.bus.on('mode', () => input.clearBuffer());
  let fought = 0;                                        // venku se po boji vrací hudba místa
  const settle = dt => { if (!stage.inWild) fought = 0; else if (game.nearestFoe()) fought = 6; else if (fought > 0 && (fought -= dt) <= 0) place(); };
  game.bus.on('level.loaded', () => { if (game.mode === 'play') place(); });
  for (const key of Object.keys(VOLUME)) setting(key, ui.settings[key]);
  setting('shake', ui.settings.shake);

  const fit = () => { const box = canvas.parentElement.getBoundingClientRect(); if (box.width && box.height) screen.resize(box.width, box.height, devicePixelRatio); };
  new ResizeObserver(fit).observe(canvas.parentElement); fit();

  // --- snímek ----------------------------------------------------------------

  function refresh() {                                   // jeden objekt, aby ho UI mohlo číst mezi snímky
    const hud = game.hud();
    wear(game.run?.keep.look, story.body, armorOf(game.run));
    Object.assign(state, hud, { foes: hud.foes.filter(f => f.id !== 'starosta'), who: game.run ? whoState(game.run) : null, bag: ui.under === 'hud' && story.bagFree, aims: ui.screen === 'pause' && game.run ? aimsOf(game.run, story.vars()) : null, tutorial: story.tutorial?.state ?? null, bark: null });
    stage.calm = Boolean(ui.settings.calm); stage.sitting = story.sitting; stage.tutorial = story.tutorial;
    stage.effects.force = Math.min(1, game.settings.shake);
    stage.activity = story.activity; stage.danger = stage.inTown && story.ambush.busy; stage.voices = story.life.places; story.life.kids = stage.inTown && stage.scene.S.voices.kids > 0;
    stage.speaker = ui.screen === 'talk' ? speaker : null;
    if (ui.screen !== 'talk' && ui.screen !== 'pause') speaker = null;
    if (ui.screen !== 'pause' && speaker !== 'hrdina' && speaker !== 'mysl') game.camera.focus = speaker && !story.activity ? stage.faraway(speaker) : null;      // když odpovídá hrdina, záběr počká
    story.wilds.aim = mouse && { x: mouse[0] + stage.easel.cam, y: mouse[1] + (stage.top ?? 0) };
    if (story.anchors) stage.anchors(story.anchors);
    const b = story.barkState;
    if (b) { const [x, y] = stage.anchors({})[b.who] ?? [240, 110]; state.bark = { who: b.who, text: b.text, x, y }; }
  }
  /** Peníze venku: měšec se ukáže, když v něm přibylo nebo ubylo, a celou dobu, kdy se mluví. */
  const money = { run: null, coins: 0, amount: 0, t: 9, clock: 0 };
  function count(dt) {
    const run = game.run, now = run?.today.coins ?? 0; money.t += dt; money.clock += dt;
    if (run !== money.run || story.activity || !['play', 'paused'].includes(game.mode)) return Object.assign(money, { run, coins: now, t: 9 });
    if (now !== money.coins) Object.assign(money, { amount: now - money.coins + (money.t < .6 ? money.amount : 0), coins: now, t: 0 });
  }
  function drawPurse(ctx) {
    const talk = ui.screen === 'talk' && game.run?.today.flags.stage === 'mesto' && !story.sitting, show = ui.screen === 'hud' && money.t < 3.2;
    if (purse.drawn) { purse.drawn = false; money.t = 9; return; }       // ve sněmu, u výkupu a u dveří se platí z jiného měšce
    if (story.activity || !talk && !show) return;
    ctx.save(); ctx.translate(0, talk ? -226 : -194); purse(ctx, money.coins, money.t < 2.2 ? { amount: money.amount, t: money.t } : null, money.clock); ctx.restore(); purse.drawn = false;
  }
  let drag = null;
  const noises = () => quietly(a => {
    const d = game.mode === 'play' ? stage.drag : null;
    if (d && !drag) drag = a.loop('drag', { x: d.x });
    if (d) drag.set({ pan: Math.max(-.85, Math.min(.85, (d.x - game.player.x) / 320)) });
    if (!d && drag) { drag.stop(); drag = null; }
    a.setTime(Math.max(0, Math.min(1, ((game.run?.today.minutes ?? 420) - 420) / 855)));
  });
  game.bus.on('bell.fall', () => sound('bell.fall'));
  game.bus.on('swing', e => { if (e.move === 'uder_na_zvon') sound('zvon.wave', { x: e.x, delay: .1 }); });
  game.bus.on('throw.land', e => {
    if (e.kind === 'kuzelka') return stage.effects.spray(e.x, e.y - stage.easel.drop, 6, C.W5, 1.5);
    stage.effects.spray(e.x, e.y - stage.easel.drop, 9, C.P4, 1.8); });

  let last = performance.now(), pending = 0;
  /** Chyba v simulaci by se opakovala každý krok a svět by stál. Místo toho se pokračuje od posledního uložení. */
  let recovered = -Infinity;
  function recover(err) {
    pending = 0;
    if (performance.now() - recovered < 3000) return;
    recovered = performance.now(); console.error('[hra] pokračuje se od uložení', err);
    if (game.mode === 'play' && game.run) { game.pendingLevel = null; story.resume(); place(); }
  }
  function tick(dt) {
    padPolling = true; devices.pollGamepad(); padPolling = false;
    input.captured = ui.screen !== 'hud' || overlay.busy || Boolean(story.activity);
    pending += game.advanceClock(dt);
    try { while (pending >= STEP) { pending -= STEP; game.step(input); } } catch (err) { recover(err); }
    swap.update(dt); story.update(dt); overlay.update(dt, ui.screen === 'hud' && (overlay.level?.t > 0 || !stage.thread.title));     // jméno místa a nová úroveň přes sebe nesmí
    if (game.mode !== 'paused') { story.activity?.update?.(dt); stage.update(dt); }
    refresh();
    ui.update(dt, state, { confirm: ui.screen === 'hud' ? held.has('Enter') : held.size > 0 });
    noises(); townSound(); settle(dt); count(dt);
  }
  function draw() {
    const covered = ui.screen === 'menu' || ui.screen === 'look' || ui.screen === 'wish' || ui.under === 'menu';
    if (!covered) stage.draw(pending / STEP, overlay.veil);
    screen.overlay(ctx => {
      if (story.activity) { story.activity.draw?.(ctx, state); if (ui.screen !== 'hud') ui.draw(ctx, state); else if (state.bark) drawSpeech(ctx, state.bark.who, state.bark.text, [state.bark.x, state.bark.y]); }
      else if (!overlay.ending) { ui.draw(ctx, state); if (ui.screen === 'hud' && state.prompt && !overlay.busy && !story.wilds.eachHere((q, w) => q.busy?.(w))) prompt(ctx, state.prompt); if (ui.screen === 'hud') swap.draw(ctx, stage.anchors({}).hrdina); if (ui.screen === 'hud' && !overlay.busy) story.wilds.eachHere((q, w) => { q.overlay?.(w, ctx); }); }
      if (!overlay.busy) { drawPurse(ctx); if (story.firstSteps && ui.screen === 'hud') hints(ctx, [['A D', 'chodit'], ['mezerník', 'skočit']], 250, 300); }
      overlay.draw(ctx);
    });
  }
  function prompt(ctx, { text, x, y }) {
    const px = Math.round(x - stage.easel.cam), py = Math.round(y - stage.easel.drop - stage.top - 14 + Math.sin(stage.t * 3)), key = T.keys.interact, w = measure(key) + 8 + measure(text), left = Math.max(12, Math.min(468 - w, px - w / 2 | 0));
    drawBrush(ctx, left - 10, py - 4, w + 30, 15, PAL.ink, { seed: 3 });
    drawText(ctx, key, left, py, PAL.cloth.at(-1)); drawText(ctx, text, left + measure(key) + 8, py, PAL.text[3]);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, (now - last) / 1000), MAX_FRAME);
    last = now;
    tick(dt); draw();
  }
  refresh();
  requestAnimationFrame(frame);
  how.ready?.({ game, ui, story, stage, input });
  if (location.hash === '#ladit') globalThis.hra = { sber: SYSTEMS.find(s => s.id === 'sber'), game, ui, story, stage, overlay, input, audio, tick, state };
}
