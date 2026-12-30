// Ukázka učitelů: celá hra, klávesy 1 až 6 přenesou k učiteli s jeho zbraní v ruce, 7 střídá jeho zbraně, 8 naučí všechno. Nic se neukládá.
import data from '../../design/ucitele.json' with { type: 'json' };
import { memoryStorage } from '../../core/src/save.js';
import { SCHOOLS } from '../../core/data/schools.js';
import { bagOf, equip } from '../items/bag.js';
import { make } from '../items/plan.js';
import { start as play } from '../main.js';
import { LESSONS, learn } from './skills.js';

const WHO = data.ucitele, ORDER = ['valcha', 'jilek', 'sidlo', 'beta', 'andela', 'ladicka'];

export function start(canvas) {
  play(canvas, { storage: memoryStorage(), ready({ game, ui, story }) {
    let at = 0, turn = 0;
    const flags = () => game.run.today.flags;
    const arm = () => {
      const { styly } = WHO[ORDER[at]], style = styly[turn % styly.length] ?? 'mec', bag = bagOf(game.run); bag.kusy = []; bag.nosi = {};
      if (style !== 'pesti') equip(game.run, make(game.run, { typ: style, dily: { cepel: 'ruda_modra', rukojet: 'drevo_dub', omotka: 'kuze_srnec' } }, .75, 3).id);
      story.applyMods(); return style;
    };
    const visit = i => { at = i; turn = 0; arm(); const t = WHO[ORDER[i]]; game.run.today.minutes = 640; story.wilds.go(t.misto, t.x - 70); setTimeout(() => { game.player.hp = game.player.maxHp; }, 900); };
    story.begin('easy'); game.run.keep.wish = 'jilec'; game.run.keep.magie = 'jiskra'; game.run.today.coins = 2000; game.setMode('play');
    game.run.keep.ucitele = { cvik: Object.fromEntries(Object.keys(SCHOOLS).map(s => [s, 200])) };
    Object.assign(flags(), { papir: true, propustka: 'zvon', vpusten: true, stage: 'ctvrt' });
    story.nextMorning('ohrada');
    const wait = setInterval(() => { if (!story.inTown || ui.screen !== 'hud') return; clearInterval(wait); visit(0); setTimeout(() => story.bark('mysl', '1 až 6 učitel, 7 jiná zbraň, 8 umět všechno.', 6), 4200); }, 100);
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || ui.screen !== 'hud' || game.mode !== 'play') return;
      const digit = +(/^(?:Digit|Numpad)([1-8])$/.exec(e.code)?.[1] ?? 0); if (!digit) return;
      if (digit <= 6) visit(digit - 1);
      else if (digit === 7) { turn++; story.bark('mysl', `V ruce: ${arm()}.`, 2); }
      else { for (const s in SCHOOLS) for (const l of LESSONS) learn(game.run, s, l); story.applyMods(); story.bark('mysl', 'Ruce už umějí všechno.', 3); }
    });
    globalThis.ucitele = { game, ui, story, visit };
  } });
}
