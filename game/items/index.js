// Vybavení ve hře: co má hrdina na sobě, se tady promítne do souboje a do kresby. Jediné místo, kde se předměty potkávají s jádrem.
import { SLOTS, equipped, itemsOf, gearStats, heroWeapon } from './bag.js';
import { traitOf } from './plan.js';
import { TONE } from './art.js';
import { Ores } from './ores.js';
import { Satchel } from './satchel.js';

/** Volá se z applyMods: přidá k vlastnostem hrdiny zbroj a připraví zbraň. Poškození zbraně násobí styl zbraně z game.heroWeapon. */
const lerp = (a, b, k) => a + (b - a) * k;
const ores = new WeakMap();
export const oresOf = game => { if (!ores.has(game)) ores.set(game, new Ores(game)); return ores.get(game); };
export function wearGear(game) {
  const { run, heroMods: mods } = game, s = gearStats(run);
  game.heroWeapon = heroWeapon(run);
  mods.maxHp = Math.max(20, mods.maxHp + s.zdravi); mods.guardCut = Math.max(0, Math.min(.95, mods.guardCut + s.kryt));
  const traits = SLOTS.map(slot => traitOf(equipped(run, slot))).filter(Boolean), sum = k => traits.reduce((n, t) => n + (t[k] ?? 0), 0), grave = traits.find(t => t.zranen)?.zranen ?? 1;
  const ore = oresOf(game); ore.wear(mods);
  mods.against = (enemy, m, a) => ore.power(enemy, m, a) * (enemy.def?.nestvura ? s.proti_nestvuram : 1) * lerp(1, grave, Math.max(0, 1 - 1.25 * (game.player?.hp ?? 1) / Math.max(1, game.player?.maxHp ?? 1)));
  mods.drain = s.vysati; mods.bounty = sum('mince'); mods.thanks = sum('uzdrav'); mods.pardon = sum('odrazeni');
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
  return { telo: body && TONE[body.dily.plat], plast: body?.dily.latka ? TONE[body.dily.latka] : null, hlava: head && TONE[head.dily.plat], tvar: { telo: body?.tvar ?? null, hlava: head?.tvar ?? null }, chochol: head?.dily.latka ? TONE[head.dily.latka] : null };
}
/** Vlastnosti, které se projeví až v boji: žízeň, dluh, vděk a odpuštění. */
export function bindGear(game) {
  oresOf(game);
  const heal = n => { const p = game.player; if (n && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + n); }, purse = n => { if (game.run) game.run.today.coins = Math.max(0, game.run.today.coins + n); };
  game.bus.on('hit', e => { const { drain, bounty } = game.heroMods; if (e.target === 'hero') { if (bounty) purse(-1); } else if (drain && e.who === 'hero') heal(e.damage * drain); });
  game.bus.on('enemy.died', e => { const { bounty, thanks } = game.heroMods; heal(thanks); if (bounty) { purse(bounty); game.bus.emit('coins', { who: 'hero', x: e.x, y: e.y, amount: bounty }); } });
  game.bus.on('parry', e => { if (e.target === 'hero') heal(game.heroMods.pardon); });
}
/** Batoh jako činnost přes celou obrazovku. */
export function openSatchel({ game, ui, sound, apply, done, sell }) {
  let over = false; const close = () => { if (!over) { over = true; sound('ui.close'); done(); } }, bag = new Satchel({ run: game.run, sound, save: () => game.save(), onChange: apply, onClose: close, sell }); sound('ui.open');
  let echo = true;                                        // stisk, který batoh otevřel, v něm nesmí nic udělat
  return { satchel: bag, held: new Set(), action: (name, down) => { if (down && !echo && ui.screen === 'hud') bag.action(name); }, update: dt => { echo = false; bag.update(dt); }, paint: e => bag.paint(e), draw: ctx => bag.draw(ctx), back: () => { bag.back(); return true; }, point: (...a) => bag.point(...a), close: () => { over = true; } };
}
