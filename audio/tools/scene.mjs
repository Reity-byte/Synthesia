// Renders a whole playthrough offline in Chromium and measures the mix.
// node tools/scene.mjs [outDir]     three independent parts rendered side by side
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = createServer(async (q, r) => { try { const b = await readFile(join(root, q.url === '/' ? 'blank.html' : q.url)); r.writeHead(200, { 'content-type': types[extname(q.url)] || 'text/html' }); r.end(b); } catch { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><p>x'); } }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch();
const PARTS = { ulicka: [0, 44], ohrada: [44, 132], zvon: [132, 225] };
await Promise.all(Object.entries(PARTS).map(async ([part, range]) => {
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text())); page.on('pageerror', (e) => console.log('[error]', e.message));
await page.goto(url);
const res = await page.evaluate(async ([from, to]) => {
  const { AudioEngine } = await import('/src/engine.js');
  const SR = 44100, script = [
    [0, 'alley', (a) => { a.setPlace('ulicka'); a.setRain(1); a.music.play('ulicka'); }],
    [24, 'choice', (a) => a.music.setLevel(1, 'bar')],
    [34, 'alley danger', (a) => a.music.setLevel(2)],
    [44, 'yard calm', (a) => { a.setPlace('ohrada'); a.setRain(0.1); a.setCrowd('calm'); a.music.play('ohrada'); }],
    [64, 'tutorial', (a) => a.music.setLevel(1, 'bar')],
    [74, 'jira', (a) => { a.setCrowd('hot'); a.music.setLevel(2); }],
    [94, 'jira+hits', (a) => { for (let i = 0; i < 24; i++) a.play(['combat.hit.light', 'combat.swing.light', 'combat.hit.heavy', 'combat.block', 'combat.parry', 'enemy.hurt'][i % 6], { delay: i * 0.33, pan: 0.2 }); }],
    [104, 'vrana', (a) => a.music.setLevel(3)],
    [122, 'win', (a) => { a.music.win(); a.play('crowd.cheer'); }],
    [132, 'boss prelude', (a) => { a.setCrowd('hush'); a.setTime(0.8); a.music.play('zvon', { level: 0 }); a.d = a.loop('drag'); }],
    [142, 'boss 1', (a) => { a.d.stop(); a.music.setLevel(1); }],
    [158, 'boss 2', (a) => a.music.setLevel(2)],
    [180, 'boss 3', (a) => a.music.setLevel(3)],
    [192, 'boss 3+hits', (a) => { for (let i = 0; i < 20; i++) a.play(['zvon.lift', 'zvon.slam', 'combat.hit.heavy', 'combat.hit.crit', 'zvon.sweep'][i % 5], { delay: i * 0.4 }); }],
    [201, 'die', (a) => a.die()], [203, 'rewind', (a) => a.rewind({ returnsLeft: 2 })], [207, 'wake', (a) => a.wake()], 
  ].filter((x) => x[0] >= from && x[0] < to).map(([t, ...x]) => [t - from, ...x]);
  const total = to - from, ctx = new OfflineAudioContext(2, SR * total, SR);
  const a = new AudioEngine({ context: ctx, workers: true });
  const t0 = performance.now(); await a.load({ tracks: [['ulicka', 0], ['ohrada', 44], ['zvon', 132]].filter((x) => x[1] === from).map((x) => x[0]) }); const loadMs = performance.now() - t0;
  let maxVoices = 0;
  for (let t = 0.02; t < total - 0.1; t += 0.05) {
    const due = script.filter((s) => s[0] <= t && !s.done); due.forEach((s) => { s.done = true; });
    ctx.suspend(t).then(() => { due.forEach((s) => s[2](a)); a.tick(); maxVoices = Math.max(maxVoices, a.voices.size); ctx.resume(); });
  }
  const t1 = performance.now(); const out = await ctx.startRendering(); const ms = performance.now() - t1;
  const L = out.getChannelData(0), R = out.getChannelData(1), rows = [];
  script.forEach(([s, name], i) => {
    const e = script[i + 1]?.[0] ?? total; let sum = 0, pk = 0, diff = 0, bad = 0, sil = 0, w = 0, wn = 0;
    for (let k = s * SR; k < e * SR; k++) { const l = L[k], r = R[k]; if (!isFinite(l + r)) bad++; sum += (l * l + r * r) / 2; diff += (l - r) ** 2 / 2; pk = Math.max(pk, Math.abs(l), Math.abs(r)); }
    rows.push(`${name.padEnd(14)} ${s}s rms=${(10 * Math.log10(sum / ((e - s) * SR))).toFixed(1)}dB peak=${pk.toFixed(2)} side=${(10 * Math.log10(diff / sum / 2 + 1e-9)).toFixed(0)}dB bad=${bad}`);
  });
  const i16 = new Int16Array(L.length * 2); for (let k = 0; k < L.length; k++) { i16[2 * k] = Math.max(-1, Math.min(1, L[k])) * 32767; i16[2 * k + 1] = Math.max(-1, Math.min(1, R[k])) * 32767; }
  let s = ''; const u8 = new Uint8Array(i16.buffer); for (let k = 0; k < u8.length; k += 32768) s += String.fromCharCode(...u8.subarray(k, k + 32768));
  return { rows, loadMs, ms, maxVoices, workers: a.pool.workers?.length, pcm: btoa(s) };
}, range);
console.log(res.rows.join('\n'), { loadMs: Math.round(res.loadMs), workers: res.workers, renderMs: Math.round(res.ms), maxVoices: res.maxVoices });
if (process.argv[2]) { const pcm = Buffer.from(res.pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); await writeFile(`${process.argv[2]}/${part}.wav`, Buffer.concat([h, pcm])); }
}));
await browser.close(); srv.close();
