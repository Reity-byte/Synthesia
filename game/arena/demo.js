// Ukázka kolbiště: celá hra, jen začíná rovnou uvnitř, s výstrojí v batohu a s klávesami na výběr soupeře. Nic se neukládá.
import { memoryStorage } from '../../core/src/save.js';
import { bagOf, equip } from '../items/bag.js';
import { make } from '../items/plan.js';
import { start as play } from '../main.js';
import { LADDER } from './rules.js';

const blade = (typ, cepel, ozdoba) => ({ typ, dily: { cepel, rukojet: 'drevo_dub', omotka: 'kuze_srnec', ...(ozdoba && { ozdoba }) } }), armour = (plat, podsivka) => ['zbroj', 'helma'].map(typ => ({ typ, dily: { plat, podsivka } }));
/** Čím je hrdina vybavený: [popis, zbraně, zbroj, kvalita]. */
const SETS = [
  ['Pěsti a holá kůže.', [], [], 0],
  ['Slušná výstroj: meč, dýky a modrá zbroj.', [blade('mec', 'ruda_modra', 'jantar'), blade('dyky', 'ruda_modra')], armour('ruda_modra', 'kuze_kanec'), .75],
  ['Nejlepší výstroj: hvězdná katana, kladivo a zbroj.', [blade('katana', 'ruda_hvezdna', 'krystal_many'), blade('kladivo', 'ruda_hvezdna', 'jantar')], armour('ruda_hvezdna', 'kozesina_vlci'), .95],
];

export function start(canvas) {
  play(canvas, { storage: memoryStorage(), ready({ game, ui, story }) {
    let set = 1, foe = 0, first = true;
    const flags = () => game.run.today.flags, box = name => (flags()[`venek_${name}`] ??= {}).arena ??= {};
    const dressUp = () => { const [text, weapons, armor, q] = SETS[set], bag = bagOf(game.run); bag.kusy = []; bag.nosi = {}; for (const plan of [...weapons.toReversed(), ...armor]) equip(game.run, make(game.run, plan, q, 3).id); return text; };
    const enter = text => {
      const memo = box('memo'), today = box('dnes'); memo.vyhry = foe; memo.znam = true; today.vyhry = 0; today.porazeni = []; game.run.today.minutes = 640; game.run.today.defeated = []; delete memo.vyhlasit;
      story.wilds.go('kolbiste'); setTimeout(() => { game.player.hp = game.player.maxHp; }, 900); setTimeout(() => story.bark('mysl', text, 5), first ? 4200 : 1200); first = false;
    };
    story.begin('easy'); game.run.keep.wish = 'jilec'; game.run.keep.magie = 'jiskra'; game.run.today.coins = 150; game.setMode('play');
    Object.assign(flags(), { papir: true, propustka: 'zvon', vpusten: true, stage: 'ctvrt' });
    story.nextMorning('ohrada');
    const wait = setInterval(() => { if (!story.inTown || ui.screen !== 'hud') return; clearInterval(wait); dressUp(); enter('1 až 4 soupeř, G výstroj. Písař ti ukáže, co o tobě ví.'); }, 100);
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || ui.screen !== 'hud' || game.mode !== 'play') return;
      const digit = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (digit) { foe = +digit[1] - 1; enter(`Na řadě: ${story.wilds.systems.find(s => s.id === 'arena').jmena[LADDER[foe]]}.`); }
      if (e.code === 'KeyG') { set = (set + 1) % SETS.length; enter(dressUp()); }
    });
    globalThis.kolbiste = { game, ui, story };
  } });
}
