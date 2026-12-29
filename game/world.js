// Jádro s drobnostmi, které patří jen k této části.
import { Game } from '../core/src/game.js';

export class World extends Game {
  /** Kolem cvičného panáka se dá projít. Stojí u vrat a hrdina by přes něj musel skákat. */
  separate() {
    const { enemies } = this;
    this.enemies = enemies.filter(e => !e.def.passive);
    super.separate();
    this.enemies = enemies;
  }

  /** Provazy drží i soupeře: odhozený se od nich odrazí, místo aby proletěl ven. */
  keepInside() {
    super.keepInside();
    for (const e of this.enemies) {
      const z = e.zone;
      if (!z?.closed) continue;
      const x = Math.max(z.left + e.w / 2, Math.min(z.right - e.w / 2, e.x));
      if (x !== e.x) { e.x = x; e.vx *= -.4; }
    }
  }
}
