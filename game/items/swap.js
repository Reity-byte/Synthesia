// Výměna zbraně klávesou Q: pěsti a všechny zbraně z batohu dokola. Jméno se na chvíli ukáže u hrdiny.
import { WEAPONS } from '../../core/data/weapons.js';
import { drawText, measure } from '../../ui/src/font.js';
import { drawBrush } from '../../ui/src/brush.js';
import { PAL } from '../../ui/src/palette.js';
import { wearGear } from './index.js';
import { SLOTS, equip, equipped, itemsOf, unequip } from './bag.js';

export class Swap {
  /** apply přepočítá všechny vlastnosti výstroje, ne jen zbraň v ruce. */
  constructor(game, apply = () => wearGear(game)) { this.game = game; this.apply = apply; this.t = 0; this.text = ''; }
  /** Vrátí true, když se zbraň změnila. Uprostřed rány to nejde. */
  next() {
    const { game } = this, { run, player } = game;
    if (game.mode !== 'play' || game.locked || player.state !== 'free') return false;
    const own = itemsOf(run).filter(k => WEAPONS[k.typ]); if (!own.length) return false;
    const i = own.indexOf(equipped(run)), item = own[i + 1] ?? null;
    if (item) equip(run, item.id); else unequip(run, SLOTS[0]);
    this.apply(); game.save();
    this.show(item ? item.jmeno ?? WEAPONS[item.typ].name : 'Holé pěsti'); return true;
  }
  show(text) { this.text = text; this.t = 1.4; }
  update(dt) { this.t = Math.max(0, this.t - dt); }
  /** x, y = místo nad hlavou hrdiny na obrazovce. */
  draw(ctx, [x, y]) {
    if (!this.t) return;
    const w = measure(this.text), left = Math.max(12, Math.min(468 - w, x - w / 2 | 0)), top = y - 16;
    drawBrush(ctx, left - 10, top - 4, w + 24, 15, PAL.ink, { seed: 5, grow: Math.min(1, (1.4 - this.t) * 8, this.t * 5) });
    if (this.t < 1.3 && this.t > .15) drawText(ctx, this.text, left, top, PAL.text[3]);
  }
}
