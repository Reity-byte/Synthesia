// Ukázka konců: celá hra těsně před finále. Nic se neukládá. Klávesy 1 až 3 skáčou: před finále, rovnou do finále, zpátky na začátek cesty.
import { memoryStorage } from '../../core/src/save.js';
import { start as play } from '../main.js';
import { benchOf, found, guildOf, hire } from '../guild/rules.js';
import { addMaterial, countOf } from '../items/bag.js';
import { dataOf, stateOf } from './rules.js';

/** Kde se finále odehrává, když ne rovnou na svém místě ve městě: [místo, x]. */
const STAGE = {
  jilec: ['namesti', 330],
  strep: ['rano', 330],
  klic: ['prah', 440],
  gros: ['sin', 240],
  hrebik: ['vyhen', 330],
};
/** Co hrdina k tomu finále už má mít. */
const OWNED = { klic(run) { (run.today.flags.venek_memo ??= {}).dum = { ma: true, doma: true }; if (!guildOf(run)) { run.today.coins += 400; if (found(run, 'Nezanedbatelní')) for (const id of benchOf(run).slice(0, 2)) hire(run, id.id ?? id); } },
  hrebik(run, n) { if (n < 3) for (const id of ['ruda_hvezdna', 'ruda_srdce', 'kost_zeber']) if (!countOf(run, id)) addMaterial(run, id); } };
const STATE = { 1: 'otevreno', 2: 'otevreno', 3: '' };
export const demo = wish => canvas => play(canvas, { storage: memoryStorage(), ready({ game, ui, story }) {
  story.begin('easy'); game.run.keep.wish = wish; game.setMode('play'); story.nextMorning('ohrada');
  const jump = n => {
    const { run } = game, d = dataOf(run), s = stateOf(run); story.dropActivity(); OWNED[wish]?.(run, n); Object.assign(run.today.flags, { papir: true, propustka: 'zvon', vpusten: true }); run.today.minutes = n === 2 ? 1110 : 960;
    Object.assign(s, { stav: STATE[n], kroky: Object.fromEntries((n === 3 ? d.kroky.slice(0, 2) : d.kroky).map(k => [k.id, run.today.day])), jak: undefined, pokusu: 0 }); run.today.level = Math.max(12, run.today.level ?? 1); story.applyMods(); game.player.hp = game.player.maxHp;
    if (n === 2 && STAGE[wish]) story.wilds.go(...STAGE[wish]); else story.wilds.go(d.finale.place, d.finale.x - 150);
  };
  const wait = setInterval(() => { if (!story.inTown || ui.screen !== 'hud') return; clearInterval(wait); jump(1); }, 100);
  addEventListener('keydown', e => { if (STATE[e.key] !== undefined && ui.screen === 'hud' && !story.activity) jump(Number(e.key)); });
  globalThis.konec = { game, ui, story, jump };
} });
