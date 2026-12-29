// Prototyp: falešný stav hry a ovládání. Do hry nepatří, soubor src/ na něm nezávisí.
import { createUI, W, H } from '../src/index.js';
import { createYard } from './yard.js';
import data from '../../design/prvni-cast.json' with { type: 'json' };
const yard = createYard();
const cv = document.getElementById('game'), ctx = cv.getContext('2d'), $ = s => document.querySelector(s);
// stejný tvar jako game.hud() v ../../core
const fresh = () => ({ hasSave: false, difficulty: 'normal', returnsLeft: 3, day: 1, hp: 100, maxHp: 100, guard: 100, maxGuard: 100, foes: [], tutorial: null, bark: null,
  who: { name: 'Mokrej', level: 3, xp: 74, xpNext: 232, age: 18, coins: 16, wish: null, points: 1, stats: { sila: 4, telo: 3, hbitost: 5, um: 1, jazyk: 2 },
    gifts: [{ stage: 2, name: 'Tvrdá kost', effect: 'Kryt zastaví 80 % rány místo 70 %.', hint: 'Ta rána měla bolet víc.' }, { stage: 1, hint: 'Nohy se hnuly dřív než hlava.' }, { stage: 0 }], blessing: null } });
const KEYS_OF = [['left', 'right', 'jump'], ['light'], ['dodge'], ['guard'], ['heavy']], GATE = { hrdina: [218, 172], dura: [286, 152] };
const step = i => ({ step: i, steps: 5, keys: KEYS_OF[i], hold: i === 4, task: data.tutorial[i].ukol }), bark = text => { state.bark = text ? { who: 'dura', text, x: 360, y: 152 } : null; clearTimeout(barkT); if (text) barkT = setTimeout(() => state.bark = null, 2200); };
let cast = 'fight', barkT = 0;
const FOES = [{ id: 'jira', name: 'Jíra Špalek', maxHp: 140 }, { id: 'vrana', name: 'Vrána', maxHp: 170 }, { id: 'zvon', name: 'Vavřinec Zvon', maxHp: 420, boss: true }];
let state = fresh(), foeN = 0, bright = true, rest = 0, shake = 0, deaths = 0, later = 0;
const foe = () => state.foes[0], nextFoe = i => { foeN = i % 3; state.foes = [{ ...FOES[foeN], hp: FOES[foeN].maxHp }]; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const show = (n, d) => { clearTimeout(later); ui.show(n, d); sync(); };
const go = {
  talk(memory = deaths > 0) { cast = 'gate'; show('talk', { nodes: data.dialogy, start: 'brana.dura', at: GATE, vars: { navraty: memory ? 1 : 0, prani: state.who.wish || 'klic', jira_porazen: true, vrana_vyresena: true } }); },
  tutorial(i = 0) { cast = 'tutorial'; state.foes = []; bark(null); state.tutorial = step(i); show('hud'); },
  pause() { if (['menu', 'wish', 'returning'].includes(ui.screen)) go.hud(); if (ui.screen !== 'pause') ui.show('pause'); sync(); }, who() { if (['menu', 'wish', 'returning'].includes(ui.screen)) go.hud(); state.who.wish ??= 'klic'; ui.show('pause', { page: 'who' }); sync(); },
  hud() { cast = 'fight'; state.tutorial = null; bark(null); state.hp = state.hp || 100; if (!foe()?.hp) nextFoe(foeN); show('hud'); }, menu() { show('menu'); }, wish() { show('wish'); } };
let saved = {}; try { saved = JSON.parse(localStorage.getItem('isekai-ui') || '{}'); } catch { /* bez uložení */ }
const ui = createUI({ calm, settings: saved, emit(e, d) {
  if (e === 'ui:newGame') { state = fresh(); deaths = foeN = 0; state.difficulty = d.difficulty; if (d.difficulty === 'easy') state.returnsLeft = Infinity; go.wish(); }
  if (e === 'ui:wish') { state.hasSave = true; state.who.wish = d.id; go.talk(); }
  if (e === 'ui:talkEnd') d.go === '@tutorial' ? go.tutorial() : (foeN = d.go === '@predscena_zvon' ? 2 : 0, nextFoe(foeN), go.hud());
  if (e === 'ui:skipTutorial') { foeN = 0; go.hud(); }
  if (e === 'ui:pause') go.pause(); if (e === 'ui:resume') sync(); if (e === 'ui:quit') go.menu(); if (e === 'ui:settings') { ui.show('pause', { page: 'settings' }); sync(); }
  if (e === 'ui:spend') { state.who.points--; state.who.stats[d.stat]++; }
  if (e === 'ui:setting') try { localStorage.setItem('isekai-ui', JSON.stringify(ui.settings)); } catch { /* bez uložení */ }
  if (e === 'ui:continue') go.hud();
  if (e === 'ui:returned') { foeN = 0; nextFoe(0); show('hud'); }
  if (e === 'ui:gameOver') { state = fresh(); deaths = foeN = 0; show('menu'); }
} });
const inFight = () => ui.screen === 'hud' && !state.tutorial;
function land() { if (!inFight() || !state.hp) return; state.hp = Math.max(0, state.hp - (foe()?.boss ? 24 : 14)); yard.hurt(); if (!ui.opts.calm) shake = .18 * ui.settings.shake;
  if (!state.hp) later = setTimeout(() => foe()?.boss ? act.die() : state.hp = state.maxHp, 900); } // první dva bijí do dechu: prohra návrat nestojí
const act = {
  hurt() { if (!inFight() || !state.hp || !yard.attack(land)) return; },
  guard() { if (!inFight()) return; rest = 1.2; yard.attack(() => { if (!inFight()) return; if (state.guard < 1) return land(); yard.guard(); state.guard = Math.max(0, state.guard - 34); }); },
  strike() { const f = foe(); if (!inFight() || !f?.hp) return; yard.strike(); f.hp = Math.max(0, f.hp - 14 - Math.random() * 10); if (!f.hp) later = setTimeout(() => nextFoe(foeN + 1), 1300); },
  heal() { if (inFight()) state.hp = Math.min(state.maxHp, state.hp + 30); },
  foe() { if (inFight()) nextFoe(foeN + 1); },
  memory() { go.talk(true); },
  done() { const t = state.tutorial; if (!t || ui.screen !== 'hud') return; yard.strike(); bark(data.tutorial[t.step].pochvala); if (t.step < 4) state.tutorial = step(t.step + 1); else { state.tutorial = { ...t, step: 5 }; later = setTimeout(() => { foeN = 0; go.hud(); }, 1800); } },
  nudge() { const t = state.tutorial; if (t && t.step < 5) bark(data.tutorial[t.step].pobidka); },
  light() { bright = !bright; },
  die() { if (!inFight()) return; const over = state.returnsLeft === 0; if (!over) state.returnsLeft--; state.hp = 0; show('returning', { returnsLeft: state.returnsLeft, over, first: !deaths++ });
    if (!over) later = setTimeout(() => { state.hp = state.maxHp; state.guard = state.maxGuard; }, 1500); },
};
function sync() { const n = ui.screen, on = n === 'returning' ? 'hud' : n === 'hud' && state.tutorial ? 'tutorial' : n === 'pause' && ui.under === 'menu' ? 'menu' : n; document.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === on)); document.querySelectorAll('[data-for]').forEach(d => d.hidden = d.dataset.for !== on); }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { go[b.dataset.go](); cv.focus({ preventScroll: true }); } if (b.dataset.act) act[b.dataset.act](); });
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'confirm', Space: 'confirm', KeyE: 'confirm', Escape: 'back', Backspace: 'back' };
const ACT = { KeyJ: 'strike', KeyK: 'hurt', KeyI: 'guard', KeyL: 'heal', KeyO: 'foe', KeyP: 'die' }, TUT = { KeyJ: 'done', KeyK: 'nudge' }, input = { confirm: false };
addEventListener('keydown', e => { if (e.target.closest?.('button') && /Enter|Space/.test(e.code)) return; const k = KEYS[e.code];
  if (k) { e.preventDefault(); if (e.repeat && k === 'confirm') return; if (k === 'confirm') input.confirm = true; ui.action(k, state); } else if (ACT[e.code] && !e.repeat && !e.ctrlKey && !e.metaKey) act[(state.tutorial && TUT[e.code]) || ACT[e.code]](); });
addEventListener('keyup', e => { if (KEYS[e.code] === 'confirm') input.confirm = false; }); addEventListener('blur', () => input.confirm = false);
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
cv.addEventListener('pointermove', e => cv.style.cursor = ui.hover(...at(e), state) ? 'pointer' : 'default');
cv.addEventListener('pointerdown', e => { const p = at(e), on = ui.hover(...p, state); if (!on && ui.screen !== 'returning') return; const a = ui.press(...p); if (a === 'confirm') input.confirm = true; ui.action(a, state); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => input.confirm = false);
let last = performance.now();
function frame(now) { const dt = Math.max(0, Math.min((now - last) / 1000, .1)); last = now; const still = ui.screen === 'pause'; rest -= dt; shake -= dt; if (rest < 0) state.guard = Math.min(state.maxGuard, state.guard + 34 * dt);
  ui.update(dt, state, input); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!['menu', 'wish'].includes(ui.screen) && !(still && ui.under === 'menu')) { ctx.save(); if (shake > 0) ctx.translate(Math.round(Math.random() * 4 - 2), Math.round(Math.random() * 2 - 1)); yard.draw(ctx, still ? 0 : dt, { cast, talking: ui.screen === 'talk' ? 'dura' : state.bark?.who, foe: foe(), down: !state.hp, night: !bright }); ctx.restore(); }
  ui.draw(ctx, state); requestAnimationFrame(frame); }
if (location.hash === '#kaluz') go.wish(); if (location.hash === '#souboj') go.hud(); if (location.hash === '#rozhovor') go.talk(true); if (location.hash === '#vycvik') go.tutorial(); if (location.hash === '#kdo') go.who();
sync(); requestAnimationFrame(frame);
window.__proto = { ui, act, get state() { return state; } };
