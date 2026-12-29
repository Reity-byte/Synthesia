// Checks that every pitched sample is in tune: finds its fundamental and prints the error in cents.
import { INSTRUMENTS } from '../src/instruments.js';
import { SR, midiHz } from '../src/dsp.js';
const power = (b, s, n, f) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / SR; re += b[s + i] * w * Math.cos(p); im += b[s + i] * w * Math.sin(p); } return re * re + im * im; };
for (const [name, d] of Object.entries(INSTRUMENTS)) {
  if (!d.notes) continue; let worst = 0, at = 0;
  for (const m of d.notes) {
    const r = d.render(m), f = midiHz(m), len = r.data.length, s = r.loop ? Math.round(0.6 * SR) : Math.round(0.01 * SR), n = Math.min(len - s, r.loop ? SR : 0.4 * SR);
    let best = 0, bc = 0; for (let c = -60; c <= 60; c += 3) { let p = 0; for (const h of [1, 2, 3]) p += power(r.data, s, n, f * h * 2 ** (c / 1200)); if (p > best) { best = p; bc = c; } }
    const err = bc + 1200 * Math.log2(r.tune || 1); if (Math.abs(err) > Math.abs(worst)) { worst = err; at = m; }
  }
  console.log(name.padEnd(12), 'worst', worst.toFixed(0), 'cents at', at);
}
