// Opens the one-file page on simulated sound cards of different rates, clicks EVERY button and reports silence or errors.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch();
await Promise.all([44100, 48000, 96000, 192000].map(async (rate) => {
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((sampleRate) => { const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super({ ...o, sampleRate }); } }; }, rate);
  await p.goto(new URL('../zvuky.html', import.meta.url).href);
  await p.waitForFunction(() => window.audio?.ready, null, { timeout: 50000 });
  await p.locator('button.play').first().click();
  const r = await p.evaluate(async () => {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), an = audio.ctx.createAnalyser(), d = new Float32Array(2048); an.fftSize = 2048; audio.nodes.trim.connect(an);
    let m = 0; setInterval(() => { an.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Number.isFinite(v) ? Math.abs(v) : 99); }, 15);
    const silent = [], play = audio.play.bind(audio); let ok = 0; audio.play = (...a) => { const h = play(...a); if (h) ok++; return h; };
    for (const x of document.querySelectorAll('button.play')) { ok = 0; x.click(); await wait(60); if (!ok) silent.push(x.textContent); }
    await wait(1500); const sounds = m, scenes = [];
    for (const x of document.querySelectorAll('.scene button, #moments button')) { m = 0; x.click(); await wait(700); scenes.push(m); if (m < 0.01 && x.textContent !== 'Ticho') silent.push(x.textContent); }
    return { rate: audio.ctx.sampleRate, sounds, loudestScene: Math.max(...scenes), silent, warn: document.getElementById('warn').textContent };
  });
  console.log(JSON.stringify({ ...r, errs }));
}));
await b.close();
