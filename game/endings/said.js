// Řeči na ulici cestou k finále a po něm. Každá platí jen tomu, kdo si to přání vylovil. Čte je game/city/index.js.
import { DATA } from './rules.js';
export const SAID = Object.entries(DATA).flatMap(([wish, d]) => (d.slyset ?? []).map(q => ({ ...q, kdyz: (q.kdyz ?? '').split('||').map(o => `prani==${wish}${o ? `&&${o}` : ''}`).join('||') })));
