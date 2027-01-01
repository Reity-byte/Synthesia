// Složí celou hru do jednoho souboru dist/index.html, který jde otevřít dvojklikem.
// Prohlížeče neotevřou moduly z disku ani cizí Worker, proto je všechno uvnitř stránky.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = path => fileURLToPath(new URL(`../${path}`, import.meta.url));
const WORKER = "new URL('./render.js', import.meta.url), { type: 'module' }";
let replaced = false;
const inlineWorker = { name: 'inline-worker', setup(b) {
  b.onLoad({ filter: /audio[\\/]src[\\/]render\.js$/ }, ({ path }) => {
    const code = readFileSync(path, 'utf8');
    replaced = code.includes(WORKER);
    return { contents: code.replace(WORKER, 'globalThis.renderWorkerUrl'), loader: 'js' };
  });
} };
const options = { bundle: true, write: false, minify: true, charset: 'utf8', format: 'iife', target: 'es2022', loader: { '.json': 'json' }, logLevel: 'warning', define: { 'import.meta.url': '""' } };
const pack = async (extra) => (await build({ ...options, ...extra })).outputFiles[0].text.replaceAll('</script', '<\\/script');

const worker = await pack({ entryPoints: [at('audio/src/render.js')] });
const page = async (main, title) => {
  const game = await pack({ stdin: { contents: `import { start } from './game/${main}.js'; start(document.querySelector('canvas'));`, resolveDir: at('') }, plugins: [inlineWorker] });
  if (!replaced) throw new Error('audio/src/render.js už nespouští Worker stejně, uprav tools/build.mjs');
  const html = readFileSync(at('index.html'), 'utf8').replace(/<script type="module">[\s\S]*?<\/script>/, () => `<script>
globalThis.renderWorkerUrl = URL.createObjectURL(new Blob([${JSON.stringify(worker).replaceAll('</script', '<\\/script')}], { type: 'text/javascript' }));
${game}</script>`);
  return title ? html.replace(/<title>.*?<\/title>/, `<title>${title}</title>`) : html;
};
// node tools/build.mjs zbrane = jen zkušebna zbraní, kolbiste = ukázka, která začíná rovnou v kolbišti
const PARTS = { zbrane: ['trial', 'Zkušebna zbraní'], kolbiste: ['arena/demo', 'Kolbiště'], ucitele: ['teachers/demo', 'Učitelé'], dary: ['gifts/demo', 'Zkušebna darů'], dum: ['home/demo', 'Dům zámečníka'], 'konec-slava': ['endings/demo-slava', 'První jméno'], 'konec-podsveti': ['endings/demo-podsveti', 'Sedmá židle'], 'konec-pravda': ['endings/demo-pravda', 'Kdo zvoní'], 'konec-bohatstvi': ['endings/demo-bohatstvi', 'Krach'], 'konec-panstvi': ['endings/demo-panstvi', 'Místo, které je moje'], 'konec-dilo': ['endings/demo-dilo', 'Poslední hřeb'] };
const part = PARTS[process.argv[2]] ? process.argv[2] : null, html = part ? await page(...PARTS[part]) : await page('main'), out = part ? `dist/${part}.html` : 'dist/index.html';
mkdirSync(at('dist'), { recursive: true });
writeFileSync(at(out), html);
console.log(`${out} ${(html.length / 1024).toFixed(0)} kB`);
