// Puts the listening page and all modules into one HTML file with plain inline scripts.
// Some app windows refuse a page's extra module files; this version needs none.
// node tools/single.mjs out.html
import { readFileSync, writeFileSync } from 'node:fs';
const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(at(p), 'utf8');
const imports = (code) => code
  .replace(/^import \{([^}]+)\} from '\.\/(?:src\/)?([\w]+)\.js';$/gm, (_, names, mod) => `const {${names.replace(/ as /g, ': ')}} = M.${mod};`);
const wrap = (name, code) => {
  const out = new Set();
  let body = imports(code)
    .replace(/^export (?=(?:const|function|class) (\w+))/gm, (_, n) => { out.add(n); return ''; })
    .replace(/^export \{([^}]+)\};?$/gm, (_, list) => { list.split(',').forEach((n) => n.trim() && out.add(n.trim())); return ''; })
    .replace("new URL('./render.js', import.meta.url), { type: 'module' }", 'globalThis.renderWorkerUrl');
  if (/^(import|export) /m.test(body) || body.includes('import.meta')) throw new Error(`unhandled import or export in ${name}`);
  return `// ---- ${name}.js ----\nM.${name} = (() => {\n${body}\nreturn { ${[...out].join(', ')} };\n})();\n`;
};
const lib = ['dsp', 'instruments', 'sfx', 'beds', 'render'].map((n) => wrap(n, read(`src/${n}.js`))).join('\n');
const rest = ['music', 'engine', 'bind', 'index'].map((n) => wrap(n, read(`src/${n}.js`))).join('\n') + wrap('catalog', read('catalog.js'));
const html = read('index.html').replace(/<script type="module">([\s\S]*?)<\/script>/, (_, page) => `<script id="lib">
globalThis.M = {};
${lib}</script>
<script>
globalThis.renderWorkerUrl = URL.createObjectURL(new Blob([document.getElementById('lib').textContent], { type: 'text/javascript' }));
${rest}
{${imports(page)}}
</script>`);
if (/type="module"|from '\.\//.test(html)) throw new Error('a module is left');
writeFileSync(process.argv[2], html);
console.log(process.argv[2], (html.length / 1024).toFixed(0), 'KB');
