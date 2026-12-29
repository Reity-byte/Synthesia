// Hrdina podle stavu z jádra (core view). Vrací { buf, ox, oy, wrist }, stejně jako drawFoe.
import { C } from './palette.js';
import { POSES, blend, drawHero, OX, OY } from './rig.js';
import { layDown } from './foes.js';
const out = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3, smooth = k => k * k * (3 - 2 * k), q12 = v => Math.floor((v % 1 + 1) % 1 * 12) / 12;
const P = POSES, HITS = { // nápřah, zásah
  light1: [P.windup, P.hit], light2: [P.hook0, P.cross], light3: [P.hook0, P.hook1], dashLight: [P.hook0, P.heavy1], airLight: [P.up, P.air], heavy: [() => P.heavy0(0), P.heavy1], slam: [P.slam0, P.slam1],
};
export function heroPose(v) {
  const t = v.t || 0, k = v.progress || 0, run = (v.stride || 0) / 45, h = HITS[v.anim];
  if (h && v.phase) {
    const wind = h[0](), hit = h[1](), rest = v.onGround === false ? P.down() : P.recover();
    return v.phase === 'startup' ? blend(P.recover(), wind, out(k * 2)) : v.phase === 'active' ? blend(wind, hit, out(k * 3.5)) : k < .4 ? blend(hit, rest, smooth(k / .4)) : blend(rest, v.onGround === false ? rest : P.idle(t), smooth((k - .4) / .6));
  }
  switch (v.anim) {
    case 'sit': return P.sit(t); case 'warm': return P.warm(t);
    case 'walk': return P.walk(q12((v.stride || 0) / 21.4)); case 'run': return P.run(q12(run));
    case 'skid': return P.skid(); case 'jump': return P.up(); case 'fall': return P.down(); case 'land': return P.land();
    case 'dodge': case 'airDodge': return P.dodge(k);
    case 'charge': return P.heavy0(Math.sin(t * 60) * (v.charge ?? .6)); case 'guard': return P.guard(); case 'parry': return P.parry();
    case 'hurt': return P.hurt(); case 'guardBreak': case 'stagger': return P.dizzy(t);
    case 'dead': return P.hurt();
  }
  return P.idle(Math.floor(t * 8) / 8);
}
export function drawHeroView(v) {
  const hit = HITS[v.anim] && v.phase === 'active' && v.progress < .6 && v.smear !== false && ['light1', 'heavy', 'dashLight'].includes(v.anim);
  const d = drawHero(heroPose(v), { blink: (v.t || 0) % 3.4 < .12 && v.anim === 'idle', smear: hit ? 1 : 0 }), r = { buf: d.buf, ox: OX, oy: OY, wrist: d.wrist };
  return v.anim === 'dead' && (v.t || 0) > .16 ? { ...layDown(r), wrist: d.wrist } : r;
}
// Bílé bliknutí po zásahu: všechno kromě obrysu
export function whiten(d) { const b = d.buf.d; for (let i = 0; i < b.length; i++) if (b[i] && b[i] !== C.P1) b[i] = C.B5; return d; }
