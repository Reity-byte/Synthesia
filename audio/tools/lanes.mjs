// Loudness of every music lane on its own, and of the main sounds against the music. Runs tracks side by side.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srv = createServer(async (q, r) => { try { const b = await readFile(join(root, q.url)); r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(b); } catch { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><p>x'); } }).listen(0);
const browser = await chromium.launch();
await Promise.all((process.argv[2]?.split(',') ?? ['ulicka', 'ohrada', 'zvon']).map(async (track) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('[error]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/`);
  console.log(track + '\n' + await page.evaluate(async (track) => {
    const { AudioEngine } = await import('/src/engine.js'); const { TRACKS } = await import('/src/music.js');
    const SR = 44100, lanes = TRACKS[track].lanes, rows = []; let store;
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i], ctx = new OfflineAudioContext(2, SR * 10, SR), a = new AudioEngine({ context: ctx });
      if (store) { a.samples = store.samples; a.zones = store.zones; } else { await a.load({ tracks: [track] }); store = a; }
      TRACKS[track].lanes = [{ ...lane, every: undefined }]; const rise = TRACKS[track].rise; TRACKS[track].rise = null;
      a.music.play(track, { level: lane.on[0] });
      for (let t = 0.02; t < 9.9; t += 0.05) ctx.suspend(t).then(() => { a.tick(); ctx.resume(); });
      const b = (await ctx.startRendering()).getChannelData(0); TRACKS[track].rise = rise;
      let hp = 0, prev = 0, best = 0, acc = 0, all = 0; const w = SR * 0.1; // 120 Hz high-pass, loudest 100 ms
      for (let k = 0; k < b.length; k++) { hp = 0.983 * (hp + b[k] - prev); prev = b[k]; acc += hp * hp; all += hp * hp; if (k % w === w - 1) { best = Math.max(best, acc / w); acc = 0; } }
      const db = (v) => (10 * Math.log10(v + 1e-9)).toFixed(1);
      rows.push(`  ${lane.inst.padEnd(12)} on ${lane.on.join('')}  mean ${db(all / b.length)}  max ${db(best)}`);
    }
    return rows.join('\n');
  }, track));
}));
await browser.close(); srv.close();
