export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'light', 'heavy', 'guard', 'dodge', 'magic', 'interact', 'pause'];

/** Physical keys (event.code), so QWERTZ and QWERTY behave the same. */
export const KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down', ArrowDown: 'down', KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
  KeyR: 'heavy', KeyF: 'guard',
  KeyJ: 'light', KeyX: 'light', KeyK: 'heavy', KeyC: 'magic', KeyL: 'guard', KeyV: 'guard', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyI: 'dodge',
  KeyE: 'interact', Enter: 'interact', Escape: 'pause', KeyP: 'pause',
  // Later E also heals during a fight (Lucas); Game.usable() is null then, so the two never clash.
};
/** event.button -> action: left, middle (wheel), right. */
export const MOUSE = { 0: 'light', 1: 'heavy', 2: 'guard' };
const BUTTON_BIT = { 0: 1, 1: 4, 2: 2 };       // the same buttons in event.buttons
const PAD = { 0: 'jump', 1: 'dodge', 2: 'light', 3: 'heavy', 4: 'guard', 5: 'guard', 6: 'magic', 7: 'dodge', 9: 'pause',
  12: 'interact', 13: 'down', 14: 'left', 15: 'right' };

export class Input {
  captured = false;          // true while a menu owns the input
  filter = null;             // (action, down) => true: the game rules took this press, the hero never sees it
  #taken = new Set();
  #time = 0;
  #sources = new Map();      // action -> set of physical buttons holding it
  #pressedAt = new Map();    // action -> time of an unconsumed press
  #listeners = new Set();

  on(fn) { this.#listeners.add(fn); return () => this.#listeners.delete(fn); }

  press(action, source = 'code') {
    const held = this.#sources.get(action) ?? new Set();
    if (held.has(source)) return;
    held.add(source);
    this.#sources.set(action, held);
    if (!this.captured && this.filter?.(action, true)) this.#taken.add(action);
    else if (!this.captured) this.#pressedAt.set(action, this.#time);
    for (const fn of this.#listeners) fn(action, true);
  }

  release(action, source = 'code') {
    if (!this.#sources.get(action)?.delete(source)) return;
    if (!this.#sources.get(action).size && this.#taken.delete(action)) this.filter?.(action, false);
    for (const fn of this.#listeners) fn(action, false);
  }

  releaseAll() {
    for (const [action, held] of this.#sources) for (const source of [...held]) this.release(action, source);
    this.clearBuffer();
  }

  /** Not called during hitstop, so a press made during a freeze is still fresh afterwards. */
  tick(dt) { this.#time += dt; }
  held(action) { return !this.captured && !this.#taken.has(action) && (this.#sources.get(action)?.size ?? 0) > 0; }
  buffered(action, window = 0.15) {
    return this.#pressedAt.has(action) && this.#time - this.#pressedAt.get(action) <= window;
  }
  /** Seconds since an unconsumed press. */
  waited(action) { return this.#time - (this.#pressedAt.get(action) ?? this.#time); }
  consume(action, window) {
    if (!this.buffered(action, window)) return false;
    this.#pressedAt.delete(action);
    return true;
  }
  clearBuffer() { this.#pressedAt.clear(); }
  get axis() { return (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0); }
}

/** Connects DOM devices to an Input. Returns { pollGamepad, dispose }. */
export function bindDevices(input, canvas) {
  const abort = new AbortController();
  const opts = { signal: abort.signal };
  addEventListener('keydown', e => {
    const action = KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) input.press(action, e.code);
  }, opts);
  addEventListener('keyup', e => { if (KEYS[e.code]) input.release(KEYS[e.code], e.code); }, opts);
  // Mouse events, not pointer events: those report no second button while the first one is held.
  canvas.addEventListener('mousedown', e => {
    if (!MOUSE[e.button]) return;
    if (e.button === 1) e.preventDefault();     // the wheel would start autoscroll
    input.press(MOUSE[e.button], `mouse${e.button}`);
  }, opts);
  addEventListener('mouseup', e => { if (MOUSE[e.button]) input.release(MOUSE[e.button], `mouse${e.button}`); }, opts);
  // A button let go outside the window sends no mouseup; the next move shows it is up.
  addEventListener('mousemove', e => {
    for (const [button, action] of Object.entries(MOUSE)) if (!(e.buttons & BUTTON_BIT[button])) input.release(action, `mouse${button}`);
  }, opts);
  canvas.addEventListener('contextmenu', e => e.preventDefault(), opts);
  // Without this a key released in another window would stay "held" forever.
  addEventListener('blur', () => input.releaseAll(), opts);

  const set = (on, action, source) => on ? input.press(action, source) : input.release(action, source);
  function pollGamepad() {
    let pads = [];
    try { pads = navigator.getGamepads?.() ?? []; } catch { /* blocked in some embedded frames */ }
    for (const pad of pads) {
      if (!pad || pad.mapping !== 'standard') continue;
      for (const [i, action] of Object.entries(PAD)) set(pad.buttons[i]?.pressed, action, `pad${pad.index}b${i}`);
      set(pad.axes[0] < -0.35, 'left', `pad${pad.index}ax-`);
      set(pad.axes[0] > 0.35, 'right', `pad${pad.index}ax+`);
      set(pad.axes[1] > 0.6, 'down', `pad${pad.index}ay+`);
    }
  }
  return { pollGamepad, dispose: () => abort.abort() };
}
