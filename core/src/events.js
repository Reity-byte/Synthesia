export class EventBus {
  #handlers = new Map();

  /** Returns a function that removes the listener. Use '*' for every event. */
  on(name, fn) {
    if (!this.#handlers.has(name)) this.#handlers.set(name, new Set());
    this.#handlers.get(name).add(fn);
    return () => this.#handlers.get(name).delete(fn);
  }

  emit(name, payload = {}) {
    for (const key of [name, '*']) {
      for (const fn of this.#handlers.get(key) ?? []) {
        // A broken sound or effect must never stop the simulation.
        try { fn(payload, name); } catch (err) { console.error(`[event ${name}]`, err); }
      }
    }
  }
}
