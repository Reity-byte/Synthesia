import { W, H } from './palette.js';
import { Menu } from './menu.js';
import { Wish } from './wish.js';
import { Look } from './look.js';
import { Hud } from './hud.js';
import { Returning } from './returning.js';
import { Dialogue, drawSpeech } from './dialogue.js';
import { Board } from './board.js';
import { Inner, SETTINGS } from './inner.js';
import { MapSheet } from './map.js';
import { Book } from './book.js';
import { Rain } from './rain.js';
/**
 * Rozhraní hry. Stav = to, co vrací game.hud() z ../core, plus volitelné `who`, `tutorial`, `bark` (viz README).
 * Stav jen čte, nikdy ho nemění; o záměrech hráče dává vědět přes emit.
 * ui.show('menu' | 'look' | 'wish' | 'hud' | 'talk' | 'pause' | 'returning' | 'map' | 'book', data)
 * každý snímek: ui.update(dt, state, { confirm: drží se potvrzení? }); ui.draw(ctx, state)
 */
export function createUI({ emit = () => {}, calm = false, settings = {} } = {}) {
  const opts = { calm: calm || !!settings.calm, settings: { ...SETTINGS, calm: +calm, ...settings } }, rain = new Rain();
  let name = 'menu', under = null, img = null, below = null;      // below = co bylo pod pauzou, ze které se otevřela kniha
  // pauza se zavírá sama a vrátí obrazovku pod sebou tak, jak byla
  const send = (e, d) => { if (e === 'ui:bookClose' && below) { name = 'pause'; under = below; below = null; S.pause.enter({ sel: 'book' }); return; } if (e === 'ui:resume' && name === 'pause') { const back = under || 'menu'; under = null; name = back; if (back === 'menu') S.menu.enter(); } emit(e, d); };
  const S = { menu: new Menu(send, opts), wish: new Wish(send, opts), look: new Look(send, opts), hud: new Hud(send, opts), talk: new Dialogue(send, opts), pause: new Inner(send, opts), returning: new Returning(send, opts), map: new MapSheet(send, opts), book: new Book(send, opts) }, board = new Board(send, opts);
  const full = n => n === 'menu' || n === 'wish' || n === 'look';
  return {
    settings: opts.settings, opts, get screen() { return name; }, /** obrazovka pod pauzou */ get under() { return under; },
    show(n, data) { below = n === 'book' && name === 'pause' ? under : null; if (n === 'pause') { if (name !== 'pause') under = name; } else under = null; if (n === 'hud') board.reset(); name = n; S[n].enter(data); },
    /** 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' */
    action(a, state) { S[name].action?.(a, state); },
    /** Souřadnice v logickém rozlišení. Vrací true, když je pod ukazatelem něco k použití. */
    hover(x, y, state) { return S[name].hover?.(x, y, state); },
    wheel(d) { S[name].wheel?.(d); },
    press(x, y, state) { return S[name].press?.(x, y) ?? 'confirm'; },
    update(dt, state, input = {}) { dt = Math.max(0, Math.min(dt, .1)); const was = name; S[name].update(dt, state, input); if (name !== was) S[name].update(0, state, {}); if (name === 'returning') S.hud.update(dt, state); if (name === 'hud') board.update(dt, state.tutorial, input.confirm); if (!opts.calm) rain.update(dt, 1); },
    draw(ctx, state) { img ??= ctx.createImageData(W, H);
      const base = name === 'pause' ? under : name === 'returning' ? 'hud' : name === 'book' ? below : null, layer = n => { S[n].draw(ctx, full(n) ? img : state); if (n === 'hud') { board.draw(ctx); if (state.bark) drawSpeech(ctx, state.bark.who, state.bark.text, [state.bark.x, state.bark.y], { calm: opts.calm }); } };
      if (base) layer(base); layer(name);
      if (!opts.calm && full(name)) rain.draw(ctx); },
  };
}
export { W, H };
