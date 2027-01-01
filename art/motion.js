// Pohyb bojovníků: klíčové pózy, stopa za úderem, záblesk před úderem a rána. Sdílí ho foes.js, challengers.js, monsters.js a bandits.js.
import { C } from './palette.js';
import { blend } from './rig.js';
const { P1, P2, P3, W3, W4, W5, B1, B2, B3, B4, B5, S3, S4, F2, F3, F4 } = C;
const smooth = k => k * k * (3 - 2 * k);

// Animace útoku = řada klíčových póz v každé fázi: [kdy 0..1, póza, náběh].
// Pravidlo čitelnosti: 1. protipohyb, 2. velká silueta, jakou nemá žádný jiný útok, 3. výdrž a záblesk na tom, čím udeří, 4. úder se stopou, 5. dotažení.
const EASE = { snap: k => 1 - (1 - k) ** 4, smooth, in: k => k * k * k, lin: k => k };
export function track(idle, T, v) {
  const at = (keys, from, k) => { let a = from, t0 = 0; for (const [t1, p, e] of keys) { if (k <= t1) return blend(a, p, EASE[e || 'smooth']((k - t0) / (t1 - t0 || 1))); a = p; t0 = t1; } return a; };
  const sEnd = T.s[T.s.length - 1][1], aEnd = T.a[T.a.length - 1][1], k = v.progress || 0;
  return v.phase === 'startup' ? at(T.s, idle, k) : v.phase === 'active' ? at(T.a, sEnd, k) : v.phase === 'recovery' ? at([...T.r, [1, idle]], T.rFrom || aEnd, k) : { ...idle };
}
// Stopa za úderem: kudy končetina letěla. Dozní ještě na začátku zotavení, aby ji oko stihlo.
export function trail(p, posAt, v, r0, span = .55, linger = .22) {
  let a, b, fade = 0; if (v.phase === 'active') { b = v.progress; a = Math.max(0, b - span); } else if (v.phase === 'recovery' && v.progress < linger) { fade = v.progress / linger; b = 1; a = Math.max(0, 1 - span) + fade * span; } else return;
  const tip = posAt(v); let last = null; for (let i = 0; i <= 18; i++) { const c = posAt({ ...v, phase: 'active', progress: a + (b - a) * i / 18 }); if (Math.hypot(c[0] - tip[0], c[1] - tip[1]) < r0 + 2) break; const w = r0 * (i / 18) * (1 - fade * .7); if (last) p.limb(...last, ...c, w, w, i < 6 ? B3 : i < 12 ? B4 : B5); last = c; }
}
// Znamení těsně před úderem: hvězda na tom, čím udeří. Bílá = dá se krýt, oranžová = krýt nejde, uhni nebo skoč. Drží se dat jádra (unblockable a vlna).
export const UNBLOCKABLE = new Set(['objeti', 'srdce', 'uder_na_zvon', 'charge', 'ohen', 'klani', 'kruh', 'valeni', 'krystaly', 'hejkani', 'trojhlas', 'koreny', 'pruvan', 'pulnoc', 'zakotvit', 'ozLom', 'podkop', 'zaval', 'dupnuti', 'rozbeh', 'ozvuk', 'umiracek', 'plamen', 'zar', 'podhoubi', 'ledotres', 'rampouchy', 'smola', 'septani', 'kniha', 'vosk', 'plameny', 'celo', 'ruce', 'hodiny', 'kulisa', 'zhoup', 'hrana', 'zvonrana', 'vyvazit', 'vystehovat', 'brusko']);
export function glint(p, x, y, v, from = .74) {
  if (v.phase !== 'startup' || v.progress < from || v.fx === false) return; const k = (v.progress - from) / (1 - from), n = Math.round((k < .45 ? k / .45 : 1 - (k - .45) * .7) * 11), hot = UNBLOCKABLE.has(v.anim); x = Math.round(x); y = Math.round(y);
  for (let i = -n; i <= n; i++) { const w = Math.abs(i) < n * .35 ? 1 : 0; for (let j = -w; j <= w; j++) { p.px(x + i, y + j, hot ? F2 : B4); p.px(x + j, y + i, hot ? F2 : B4); } } for (let i = -n >> 1; i <= n >> 1; i++) { p.px(x + i, y, hot ? F4 : B5); p.px(x, y + i, hot ? F4 : B5); } p.rect(x - 1, y - 1, 3, 3, B5);
}
// Trhnutí po ráně: póza se na okamžik stočí k bolesti a vrátí se. Rozehraný útok jen škubne, aby zůstal čitelný.
export function flinch(q, hurt, v) {
  const k = (v.flinch || 0) * (v.phase ? .3 : 1); if (!k || v.anim === 'dead' || v.anim === 'stagger') return q;
  const h = { ...hurt }; if (v.behind) { h.x = -h.x; h.lean = -h.lean; } return blend(q, h, k);
}
