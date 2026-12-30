// Turns names into samples, in background workers when the browser has them.
import { SFX, renderSfx } from './sfx.js';
import { INSTRUMENTS } from './instruments.js';
import { BEDS } from './beds.js';

/** job: { kind: 'sfx' | 'inst' | 'bed', name, key } → { channels, loop?, tune? } */
export function renderJob({ kind, name, key }) {
  if (kind === 'sfx') return { channels: renderSfx(name, key) };
  if (kind === 'bed') return { channels: BEDS[name].render(), loop: true };
  const r = INSTRUMENTS[name].render(key);
  return { channels: [r.data.slice()], loop: r.loop, tune: r.tune };
}

export function jobsFor({ sfx = [], beds = [], instruments = [] }) {
  const jobs = [];
  for (const name of sfx) for (let v = 0; v < SFX[name].n; v++) jobs.push({ kind: 'sfx', name, key: v });
  for (const name of beds) jobs.push({ kind: 'bed', name, key: 0 });
  for (const name of instruments) {
    const d = INSTRUMENTS[name];
    for (const key of d.notes || Array.from({ length: d.hits }, (_, i) => i)) jobs.push({ kind: 'inst', name, key });
  }
  return jobs;
}

const isWorker = typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope;
if (isWorker) {
  globalThis.onmessage = ({ data }) => {
    const out = renderJob(data.job);
    postMessage({ id: data.id, out }, out.channels.map((c) => c.buffer));
  };
  postMessage({ ready: true });
}

export class RenderPool {
  constructor(useWorkers) {
    this.workers = null;
    if (!useWorkers || typeof Worker === 'undefined') return;
    try {
      const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
      this.workers = Array.from({ length: n }, () => new Worker(new URL('./render.js', import.meta.url), { type: 'module' }));
    } catch { this.workers = null; }
  }

  /** Renders the jobs and hands each result to `done`. `rank(job)` is asked again before every job (lowest first), so what is wanted now can overtake. */
  async run(jobs, done, rank = () => 0) {
    const queue = [...jobs];
    queue.take = () => {
      let best = 0, low = Infinity;
      for (let i = 0; i < queue.length && low > 0; i++) { const r = rank(queue[i]); if (r < low) { low = r; best = i; } }
      return queue.splice(best, 1)[0];
    };
    if (this.workers) {
      await Promise.all(this.workers.map((w) => this.#drive(w, queue, done)));
    }
    // No workers, or some failed: finish here in short slices so the game keeps drawing.
    let t = performance.now();
    while (queue.length) {
      const job = queue.take();
      done(job, renderJob(job));
      if (performance.now() - t > 8) { await new Promise((r) => setTimeout(r)); t = performance.now(); }
    }
  }

  #drive(worker, queue, done) {
    return new Promise((resolve) => {
      let job = null, alive = worker.ready || false;
      const next = () => {
        job = queue.take();
        if (job) worker.postMessage({ id: 0, job }); else resolve();
      };
      const fail = () => { if (job) queue.unshift(job); job = null; clearTimeout(timer); worker.terminate(); this.workers = this.workers.filter((w) => w !== worker); resolve(); };
      const timer = setTimeout(() => { if (!alive) fail(); }, 4000); // blocked by a policy: some browsers stay silent
      worker.onerror = (e) => { e.preventDefault?.(); fail(); };
      worker.onmessage = ({ data }) => {
        if (data.ready) { alive = worker.ready = true; next(); return; }
        const finished = job;
        next();
        done(finished, data.out);
      };
      if (alive) next();
    });
  }
}
