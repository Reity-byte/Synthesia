// Renders everything in Node: timing, NaN check, length, peak, loudness, brightness.
import { SFX, renderSfx } from '../src/sfx.js';
import { INSTRUMENTS } from '../src/instruments.js';
import { SR, Svf } from '../src/dsp.js';
export function stats(b) {
  let bad = 0, pk = 0; for (const v of b) { if (!Number.isFinite(v)) bad++; pk = Math.max(pk, Math.abs(v)); }
  const hp = new Svf(); hp.set(120, 0.7); // ear is weak in the lows
  const w = Math.round(0.05 * SR); let loud = 0, acc = 0, n = 0, zc = 0, hf = 0, tot = 0, prev = 0, end = 0;
  for (let i = 0; i < b.length; i++) { const y = hp.run(b[i], 'hp'); acc += y * y; if (++n === w) { loud = Math.max(loud, acc / w); acc = 0; n = 0; } hf += (b[i] - prev) ** 2; tot += b[i] ** 2; prev = b[i]; if (Math.abs(b[i]) > 0.01) end = i; }
  loud = Math.max(loud, acc / w);
  return { bad, pk, db: 10 * Math.log10(loud + 1e-12), cent: Math.sqrt(hf / tot) * SR / (2 * Math.PI), end: end / SR, len: b.length / SR };
}
let t0 = performance.now(), total = 0;
for (const [name, d] of Object.entries(SFX)) {
  const t = performance.now(); let s; for (let v = 0; v < d.n; v++) for (const c of renderSfx(name, v)) { const q = stats(c); s = s && !q.bad ? s : q; total += c.length; }
  const ms = performance.now() - t;
  console.log(name.padEnd(22), `bad=${s.bad} loud=${(s.db + 20 * Math.log10(d.gain)).toFixed(1)}dB bright=${s.cent.toFixed(0)}Hz end=${s.end.toFixed(2)}/${s.len.toFixed(2)} ${ms.toFixed(0)}ms`);
}
import('../src/beds.js').then(({BEDS})=>{for(const [n,d] of Object.entries(BEDS)){const t=performance.now();const q=stats(d.render()[0]);console.log('bed',n,q.bad,(q.db+20*Math.log10(d.gain)).toFixed(1),q.cent.toFixed(0),(performance.now()-t).toFixed(0)+'ms')}});
console.log('SFX', (performance.now() - t0).toFixed(0), 'ms', (total * 4 / 1e6).toFixed(1), 'MB');
for (const [name, d] of Object.entries(INSTRUMENTS)) {
  const t = performance.now(); let q; const k = d.notes || [...Array(d.hits).keys()]; let sz = 0;
  for (const m of k) { const r = d.render(m); q = stats(r.data); sz += r.data.length; if (q.bad) console.log('NaN', name, m); }
  console.log(name.padEnd(14), k.length, `loud=${q.db.toFixed(1)} bright=${q.cent.toFixed(0)} ${(performance.now() - t).toFixed(0)}ms ${(sz * 4 / 1e6).toFixed(1)}MB`);
}
console.log('ALL', (performance.now() - t0).toFixed(0), 'ms');
