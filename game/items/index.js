// Vybavení ve hře: co má hrdina na sobě, se tady promítne do souboje a do kresby. Jediné místo, kde se předměty potkávají s jádrem.
import { equipped, itemsOf, gearStats, heroWeapon } from './bag.js';
import { TONE } from './art.js';
import { Satchel } from './satchel.js';

/** Volá se z applyMods: přidá k vlastnostem hrdiny zbroj a připraví zbraň. Poškození zbraně násobí styl zbraně z game.heroWeapon. */
export function wearGear(game) {
  const { run, heroMods: mods } = game, s = gearStats(run);
  game.heroWeapon = heroWeapon(run);
  mods.maxHp = Math.max(20, mods.maxHp + s.zdravi); mods.guardCut = Math.max(0, Math.min(.95, mods.guardCut + s.kryt));
  mods.against = enemy => enemy.def?.nestvura ? s.proti_nestvuram : 1; mods.drain = s.vysati;
}
/** Zbroj na postavě: { telo: [tma, stín, plocha, světlo], hlava, chochol } nebo null. */
let last = { key: '', armor: null };
export function armorOf(run) {
  const n = run?.today.batoh?.nosi; if (!n?.telo && !n?.hlava) return null;
  const key = `${n.telo} ${n.hlava} ${itemsOf(run).length}`; if (key === last.key && last.run === run) return last.armor;
  last = { key, run, armor: armor(run) }; return last.armor;
}
function armor(run) {
  const body = equipped(run, 'telo'), head = equipped(run, 'hlava'); if (!body && !head) return null;
  return { telo: body && TONE[body.dily.plat], plast: body?.dily.latka ? TONE[body.dily.latka] : null, hlava: head && TONE[head.dily.plat], chochol: head?.dily.latka ? TONE[head.dily.latka] : null };
}
/** Žízeň: část zásahu se vrátí hrdinovi. */
export function bindGear(game) {
  game.bus.on('hit', e => { const p = game.player, { drain } = game.heroMods; if (!drain || e.who !== 'hero' || e.target === 'hero' || p.hp <= 0) return; p.hp = Math.min(p.maxHp, p.hp + e.damage * drain); });
}
/** Batoh jako činnost přes celou obrazovku. */
export function openSatchel({ game, ui, sound, apply, done, sell }) {
  let over = false; const close = () => { if (!over) { over = true; sound('ui.close'); done(); } }, bag = new Satchel({ run: game.run, sound, save: () => game.save(), onChange: apply, onClose: close, sell }); sound('ui.open');
  let echo = true;                                        // stisk, který batoh otevřel, v něm nesmí nic udělat
  return { satchel: bag, held: new Set(), action: (name, down) => { if (down && !echo && ui.screen === 'hud') bag.action(name); }, update: dt => { echo = false; bag.update(dt); }, paint: e => bag.paint(e), draw: ctx => bag.draw(ctx), back: () => { bag.back(); return true; }, point: (...a) => bag.point(...a), close: () => { over = true; } };
}
