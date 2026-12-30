import { AudioEngine, soundOf } from './engine.js';
import { SFX, SURFACES } from './sfx.js';
import { TRACKS } from './music.js';
import { bindGame, uiSound } from './bind.js';

export { AudioEngine, SFX, SURFACES, TRACKS, bindGame, soundOf, uiSound };

/** Creates the engine, starts rendering in the background and wakes on the first key or click. */
export function createAudio({ onProgress, ...options } = {}) {
  const audio = new AudioEngine(options);
  audio.unlockOn();
  audio.loading = audio.load({ onProgress }).catch((err) => console.error('[audio] load failed', err));
  return audio;
}
