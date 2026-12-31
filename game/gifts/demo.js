// Zkušebna darů: celá hra, kde si o dar jde říct kdykoli. Nic se neukládá.
import { memoryStorage } from '../../core/src/save.js';
import { bagOf, equip } from '../items/bag.js';
import { make } from '../items/plan.js';
import { start as play } from '../main.js';
import { MAX, giftsOf, stateOf } from './index.js';

const HELP = '1 říct si o dar, 2 odložit dary, 3 o pět úrovní víc, 4 meč nebo pěsti, 5 louka plná soupeřů.';
export function start(canvas) {
  play(canvas, { storage: memoryStorage(), ready({ game, ui, story }) {
    const keep = () => game.run.keep, say = (text, s = 3) => story.bark('mysl', text, s);
    const sword = () => { const bag = bagOf(game.run), had = bag.nosi.zbran; bag.kusy = []; bag.nosi = {}; if (!had) equip(game.run, make(game.run, { typ: 'mec', dily: { cepel: 'ruda_modra', rukojet: 'drevo_dub', omotka: 'kuze_srnec' } }, .75, 3).id); story.applyMods(); };
    const calm = () => { const s = stateOf(game.run); s.uroven = Math.max(s.uroven, 7 + 5 * Math.max(0, Math.floor((game.run.today.level - 7) / 5))); };      // co už měla úroveň probudit, se neozve
    story.begin('easy'); keep().wish = 'jilec'; keep().magie = 'jiskra'; keep().gift = 'tezka_ruka'; keep().dary = undefined; game.run.today.level = 7; game.run.today.coins = 500; calm(); game.run.knowledge.push('vloha_naznak', 'vloha_jmeno'); game.setMode('play');
    Object.assign(game.run.today.flags, { papir: true, propustka: 'zvon', vpusten: true, stage: 'mesto' }); story.nextMorning('ohrada');
    const wait = setInterval(() => { if (!story.inTown || ui.screen !== 'hud') return; clearInterval(wait); story.wilds.go('plane'); setTimeout(() => say(HELP, 9), 2500); }, 100);
    const DO = {
      1() { if (giftsOf(game.run).length >= MAX) return say('Víc než pět jich neuneseš. 2 je odloží.'); stateOf(game.run).prosby = 1; story.talk('dary.prosba'); },
      2() { const s = stateOf(game.run); s.dalsi = []; s.krok = 0; story.applyMods(); say('Zůstala jen Těžká ruka.'); },
      3() { game.run.today.level += 5; story.applyMods(); game.player.hp = game.player.maxHp; say('O pět úrovní výš.', 1); },
      4() { sword(); },
      5() { story.wilds.go(story.wilds.place?.id === 'plane' ? 'les' : 'plane'); },
    };
    addEventListener('keydown', e => { const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code)?.[1]; if (digit && !e.repeat && !e.ctrlKey && !e.metaKey && ui.screen === 'hud' && game.mode === 'play' && !story.activity) DO[digit](); });
    globalThis.dary = { game, ui, story, DO };
  } });
}
