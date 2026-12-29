// Stáhne nové verze dílů ze sdílené složky projektu: node tools/pull.mjs [core art ui audio design]
// Díly se v repozitáři neupravují. Co je potřeba navíc, patří do game/.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SOURCE = process.env.ISEKAI_SRC ?? '/mnt/project-files/isekai/';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PARTS = ['core', 'art', 'ui', 'audio', 'design'];
const wanted = process.argv.slice(2);
const unknown = wanted.filter(part => !PARTS.includes(part));
if (unknown.length) throw new Error(`Neznámý díl: ${unknown.join(', ')}. Na výběr: ${PARTS.join(', ')}`);

for (const part of wanted.length ? wanted : PARTS) {
  if (!existsSync(`${SOURCE}/${part}`)) throw new Error(`Chybí ${SOURCE}/${part}`);
  rmSync(`${ROOT}${part}`, { recursive: true, force: true });
  cpSync(`${SOURCE}/${part}`, `${ROOT}${part}`, { recursive: true, filter: from => !/(prototyp|zvuky)\.html$|node_modules|art\/(nahledy?|pruzkum|kontrola)(\/|$)/.test(from) });
  console.log(`${part}: hotovo`);
}
