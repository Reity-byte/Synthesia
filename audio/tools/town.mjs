// Renders every place of the town offline and measures it, then checks that town() leads from one to the next.
// node tools/town.mjs [sampleRate] [groups 0-5 of the wilds and the big city, for example 0,1,2]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), rate = Number(process.argv[2] ?? 48000);
const srv = createServer(async (q, r) => { try { const b = await readFile(join(root, q.url)); r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(b); } catch { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html>'); } }).listen(0);
const D = 0.2, E = 0.8, N = 0.99; // day, evening, night
const PARTS = [
  [['gate, day', D, { x: 100 }], ['market street', D, { x: 870 }], ['forge outside', D, { x: 1216 }], ['river, day', D, { x: 1440 }], ['rain by day', D, { x: 500, rain: 0.6 }]],
  [['street, evening', E, { x: 500 }], ['tavern door', E, { x: 1860 }], ['tavern, full', E, { inside: 'krcma' }], ['tavern, quiet', D, { inside: 'krcma' }], ['night street', N, { x: 1700 }]],
  [['smithy', D, { inside: 'kovarna' }], ['smithy, rain', D, { inside: 'kovarna', rain: 0.6 }], ['house of seven', E, { inside: 'herna', suspicion: 0.1 }], ['house watches', E, { inside: 'herna', suspicion: 0.8 }], ['market stall', D, { inside: 'trziste' }]],
  [['night bridge', N, { x: 1440 }], ['they talk', N, { x: 1440, ambush: 'talk' }], ['Klin', N, { x: 1440, ambush: 'klin' }], ['Sojka', N, { x: 1440, ambush: 'sojka' }], ['won', N, { x: 1440, ambush: 'won' }], ['after', N, { x: 1440 }]],
];
const at = (street, time, o = {}) => [`${street} ${time === D ? 'day' : 'night'}${o.inside ? ' ' + o.inside : ''}`, time, { street, x: 600, ...o }];
const both = (...ids) => ids.flatMap((id) => [at(id, D), at(id, N)]);
const FAR = [both('plane', 'les', 'kruh'), [...both('skaly'), at('stola', D), at('doupe', D), at('kolbiste', D)], both('hradby', 'trh', 'kovarny'), both('vahy', 'zvonice', 'podbrodi'),
  ['burza', 'opisovna', 'karty', 'cech', 'hut'].map((inside) => at('trh', D, { inside })), ['stopovani', 'skorapky', 'kapsari', 'klika'].map((inside) => at('trh', D, { inside }))];
const only = process.argv[3]?.split(',').map(Number), CHOSEN = process.argv[3] ? FAR.filter((_, i) => only.includes(i)) : PARTS; // third argument: groups of the wilds and the big city, 0 to 5
const browser = await chromium.launch();
await Promise.all(CHOSEN.map(async (part) => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('[error]', e.message)); page.on('console', (m) => console.log('[page]', m.text()));
  await page.goto(`http://localhost:${srv.address().port}/`);
  console.log((await page.evaluate(async ([part, SR]) => {
    const { AudioEngine } = await import('/src/engine.js');
    const LEN = 13, total = LEN * part.length, ctx = new OfflineAudioContext(2, SR * total, SR), a = new AudioEngine({ context: ctx }), seen = [], plays = part.map(() => new Set());
    await a.load(); a.setTime(part[0][1]); a.setPlace('mestecko', 0.1);
    const play = a.play.bind(a); let i = 0; a.play = (n, o) => { const h = play(n, o); if (h) plays[i].add(n); return h; };
    for (let t = 0.02; t < total - 0.05; t += 0.05) ctx.suspend(t).then(() => { i = Math.min(part.length - 1, Math.floor(t / LEN)); a.setTime(part[i][1]); a.town(part[i][2]); a.tick(); seen[i] = `${a.world.place}/${a.music.track}:${a.music.now.changes.at(-1)?.level ?? a.music.now.level}`; ctx.resume(); });
    const out = await ctx.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1);
    return part.map(([name], k) => { let sum = 0, pk = 0, bad = 0; for (let n = (k * LEN + 2) * SR; n < (k + 1) * LEN * SR; n++) { if (!isFinite(L[n] + R[n])) bad++; sum += (L[n] ** 2 + R[n] ** 2) / 2; pk = Math.max(pk, Math.abs(L[n]), Math.abs(R[n])); }
      return `${name.padEnd(16)} rms ${(10 * Math.log10(sum / ((LEN - 2) * SR))).toFixed(1)}  peak ${pk.toFixed(2)}  bad ${bad}  ${seen[k]}  ${[...plays[k]].join(' ')}`; });
  }, [part, rate])).join('\n'));
}));
await browser.close(); srv.close();
