import { Game, STEP } from './game.js';
import { GreyboxRenderer } from './greybox.js';
import { Input, bindDevices } from './input.js';
import { browserStorage } from './save.js';

const MAX_FRAME = 0.05;      // after a stall the game slows down instead of jumping ahead

export function startGame({ canvas, level, storage = browserStorage(), seed = Date.now() | 0 }) {
  const game = new Game({ level, storage, seed });
  const renderer = new GreyboxRenderer(canvas, game);
  const input = new Input();
  const devices = bindDevices(input, canvas);
  const abort = new AbortController(), opts = { signal: abort.signal };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) game.settings.shake = 0.2;

  const fit = () => {
    const box = canvas.parentElement.getBoundingClientRect();
    if (box.width && box.height) renderer.resize(box.width, box.height, devicePixelRatio);
  };
  const observer = new ResizeObserver(fit);
  observer.observe(canvas.parentElement);
  fit();

  // A key pressed in a menu must not turn into a punch once play starts.
  game.bus.on('mode', () => input.clearBuffer());
  input.on((action, down) => {
    if (!down || action !== 'pause') return;
    if (game.mode === 'play') game.pause(); else game.resume();
  });
  addEventListener('blur', () => game.pause(), opts);
  addEventListener('pagehide', () => game.save(), opts);

  let last = performance.now(), pending = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, (now - last) / 1000), MAX_FRAME);
    last = now;
    devices.pollGamepad();
    pending += game.advanceClock(dt);
    while (pending >= STEP) { pending -= STEP; game.step(input); }
    renderer.draw(pending / STEP, dt);
  }
  raf = requestAnimationFrame(frame);

  return { game, renderer, input, bus: game.bus,
    stop() { cancelAnimationFrame(raf); observer.disconnect(); devices.dispose(); abort.abort(); } };
}
