// node demo/build.mjs  ->  prototyp.html (jeden soubor, jde otevřít dvojklikem). Potřebuje esbuild.
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const p = f => fileURLToPath(new URL(f, import.meta.url));
const js = execFileSync(process.env.ESBUILD || 'esbuild', [p('main.js'), '--bundle', '--format=esm', '--charset=utf8'], { encoding: 'utf8' });
writeFileSync(p('../prototyp.html'), readFileSync(p('template.html'), 'utf8').replace('/*BUNDLE*/', () => js));
