// Ukázka domu: celá hra, která začne před domem na prodej. Cech a dva podniky už hrdina má, peníze na dům taky. Nic se neukládá.
import { memoryStorage } from '../../core/src/save.js';
import { start as play } from '../main.js';
import { found } from '../guild/rules.js';
import { buySite, openWith } from '../trades/land.js';

export function start(canvas) {
  play(canvas, { storage: memoryStorage(), ready({ game, ui, story }) {
    story.begin('easy'); game.run.keep.wish = 'jilec'; game.setMode('play'); story.nextMorning('ohrada');
    const wait = setInterval(() => {
      if (!story.inTown || ui.screen !== 'hud') return; clearInterval(wait); const { run } = game;
      Object.assign(run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); run.today.coins = 1500; run.today.minutes = 660;
      found(run, 'Bez pána'); buySite(run, 'stanek'); openWith(run, 'stanek', 'polevka'); buySite(run, 'dilna'); openWith(run, 'dilna', 'hrnce'); run.today.coins = 500; run.today.day += 2;
      story.wilds.go('zvonice', 1700);
    }, 100);
    globalThis.dum = { game, ui, story };
  } });
}
