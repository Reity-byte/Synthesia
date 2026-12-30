// Zkušebna zbraní: Ohrada, slaměný panák, volitelný soupeř a všechny zbraně a aury na klávesách. Není součást příběhu.
import { AURA, METAL, drawWeaponIcon } from '../art/weapons.js';
import { WEAPONS } from '../core/data/weapons.js';
import { Game, STEP } from '../core/src/game.js';
import { Input, bindDevices } from '../core/src/input.js';
import { memoryStorage } from '../core/src/save.js';
import { createAudio, bindGame } from '../audio/src/index.js';
import { drawText, measure } from '../ui/src/font.js';
import { drawBrush } from '../ui/src/brush.js';
import { PAL } from '../ui/src/palette.js';
import { HEX } from '../art/palette.js';
import { Easel, Screen } from './easel.js';
import { yard } from './levels.js';
import { Stage } from './stage.js';

const KINDS = [null, ...Object.keys(WEAPONS)], RARITY = ['common', 'epic', 'legendary', 'mythical', 'godly'], AURAS = Object.keys(AURA), METALS = Object.keys(METAL);
const RARITY_CS = { common: 'obyčejná', epic: 'epic', legendary: 'legendary', mythical: 'mythical', godly: 'godly' };
const AURA_CS = { zar: 'žár', mraz: 'mráz', stin: 'stín', jed: 'jed', usvit: 'úsvit', duch: 'duch', svata: 'svatá', kleta: 'kletá' };
const FOES = [null, 'jira', 'vrana', 'rytir', 'jiskra', 'zvon'];
const HOW = {
  null: ['Pěsti', 'Tak, jak je znáš.'],
  mec: ['Meč', 'Těžký úder pošle letící řez. Po přesném krytu přijde odveta.'],
  katana: ['Katana', 'Těžký: bleskem k soupeři, sek a zpátky. Nabitá projde skrz všechny.'],
  obourucak: ['Obouruční meč', 'Rozmach tě nikdo nezastaví. Těžký: skok a gilotina.'],
  dyky: ['Dýky', 'Do zad bolí víc. Těžký: zmizíš a bodáš soupeři ze zad.'],
  kopi: ['Kopí', 'Nejvíc bolí hrot. Těžký: výskok o kopí a střemhlavý pád.'],
  sekera: ['Sekera', 'Každý zásah v řadě přidá. Těžký: kolotoč, chodí se s ním.'],
  kosa: ['Kosa', 'Sklízí zraněné. Těžký: zahákne všechny před tebou, přitáhne a přejede.'],
  kladivo: ['Kladivo', 'Láme výdrž i štíty. Těžký: ze země vyrazí kameny.'],
};

export function start(canvas, at = {}) {
  const game = new Game({ level: yard({}), storage: memoryStorage(), seed: 5 }), input = new Input(), devices = bindDevices(input, canvas.parentElement);
  game.newRun('easy');
  const screen = new Screen(canvas), easel = new Easel(), stage = new Stage({ game, easel, screen });
  let audio = null; try { audio = createAudio(); bindGame(audio, { bus: game.bus, game }); audio.setPlace('ohrada'); audio.setRain(0); } catch { /* potichu */ }
  const s = { kind: 2, rarity: 1, aura: 1, metal: 1, foe: 0, help: true, ...at };
  const arm = () => { const druh = KINDS[s.kind], rarita = RARITY[s.rarity]; game.heroWeapon = druh && { druh, rarita, poskozeni: 1, rychlost: 1, vydrz: 1, aura: s.rarity ? AURAS[s.aura] : null, vzhled: { kov: METALS[s.metal], rukojet: ['drevo', 'tmava', 'kost'][s.metal % 3], latka: [null, 'modra', 'bila', 'zluta', 'zelena'][s.metal % 5], ozdoba: ['zub', 'mince', 'kamen', 'pirko'][s.metal % 4] } }; };
  const fight = () => { const kind = FOES[s.foe], x = game.player.x; game.loadLevel({ ...yard({}), entities: [...yard({}).entities.filter(e => e.id !== 'starosta'), kind ? { type: 'enemy', kind, id: `f${s.foe}`, x: 34, y: 13, zone: 'ring' } : { type: 'enemy', kind: 'dummy', id: 'starosta', x: 26, y: 13 }] }); game.run.today.defeated = []; game.player.x = game.player.px = Math.min(x, 380); game.player.hp = game.player.maxHp; if (audio) audio.music.play('ohrada', { level: kind ? 2 : 0 }); };
  const step = (key, list) => { s[key] = (s[key] + 1) % list.length; };
  const KEYS = { KeyQ: () => step('kind', KINDS), KeyT: () => step('rarity', RARITY), KeyG: () => { step('aura', AURAS); s.rarity ||= 1; }, KeyB: () => step('metal', METALS), KeyN: () => { step('foe', FOES); fight(); }, KeyH: () => { s.help = !s.help; } };
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const digit = /^(?:Digit|Numpad)([0-8])$/.exec(e.code); if (digit) s.kind = +digit[1]; else KEYS[e.code]?.();
    if (digit || KEYS[e.code]) arm();
  });
  arm(); fight(); game.player.x = game.player.px = 330;
  game.bus.on('player.knockedOut', () => setTimeout(() => { game.setMode('play'); fight(); }, 1900));
  game.bus.on('player.died', () => { game.setMode('knockedOut'); setTimeout(() => { game.setMode('play'); fight(); }, 1800); });
  game.bus.on('enemy.died', () => setTimeout(() => { if (FOES[s.foe]) fight(); }, 2400));
  const fit = () => { const box = canvas.parentElement.getBoundingClientRect(); if (box.width && box.height) screen.resize(box.width, box.height, devicePixelRatio); };
  new ResizeObserver(fit).observe(canvas.parentElement); fit();
  let last = performance.now(), pending = 0;
  const tick = dt => {
    devices.pollGamepad(); pending += game.advanceClock(dt); game.run.today.minutes = 640;
    while (pending >= STEP) { pending -= STEP; game.step(input); }
    if (KINDS[s.kind] && game.player.state === 'free' && !FOES[s.foe] && game.player.hp < game.player.maxHp) game.player.hp = game.player.maxHp;
    stage.crowd = FOES[s.foe] ? 'napeti' : 'klid'; stage.update(dt);
  };
  const line = (ctx, text, x, y, color = PAL.text[3]) => { drawBrush(ctx, x - 9, y - 4, measure(text) + 26, 14, PAL.ink, { seed: y }); drawText(ctx, text, x, y, color); };
  const draw = () => {
    stage.draw(pending / STEP);
    screen.overlay(ctx => {
      const druh = KINDS[s.kind], w = game.heroWeapon, [name, how] = HOW[druh];
      if (w) { const pic = drawWeaponIcon(druh, w.vzhled, w.aura, stage.t, w.rarita); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = pic.get(x, y); if (c) { ctx.fillStyle = HEX[c]; ctx.fillRect(8 + x, 2 + y, 1, 1); } } }
      line(ctx, `${name}${w ? `, ${RARITY_CS[w.rarita]}${w.aura ? `, aura ${AURA_CS[w.aura]}` : ''}` : ''}`, 80, 14); line(ctx, how, 80, 31, PAL.cloth.at(-1));
      const foe = game.enemies.find(e => !e.def.passive && !e.dead);
      if (foe) line(ctx, `${foe.def.name} ${Math.ceil(foe.hp)}   Ty ${Math.ceil(game.player.hp)}`, 80, 48);
      if (s.help) { line(ctx, 'Q nebo 1 až 8 zbraň, 0 pěsti   T vzácnost   G aura   B kov   N soupeř   H skrýt', 14, 238); line(ctx, 'Levé tlačítko úder, kolečko nebo R těžký (podrž), pravé nebo F kryt, Shift úskok', 14, 254); }
    });
  };
  const frame = now => { requestAnimationFrame(frame); const dt = Math.min(Math.max(0, (now - last) / 1000), .05); last = now; if (!globalThis.zkouska.stop) { tick(dt); draw(); } };
  globalThis.zkouska = { game, stage, input, s, arm, fight, tick, draw, stop: false };
  requestAnimationFrame(frame);
}
