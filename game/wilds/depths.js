// Doly pod krajinou: tři doly po deseti patrech. Patro je obyčejné místo z dlaždic jako štola, jen ho nikdo nekreslil ručně:
// rozvržení se počítá z čísla patra, takže je pokaždé stejné. V 5. a 10. patře je síň strážce.
import data from '../../design/sber.json' with { type: 'json' };

export const FLOORS = 10, BOSS = [5, 10], STATIONS = [1, 3, 6, 8, 10];
/** sachty: [zleva, zprava, z kolikáté chodby dolů]. nad = místo, odkud se do dolu leze, o = o kolik je těžší než Hlubina; map = kde vchod leží na papíru. */
export const MINES = {
  hlubina: { name: 'Hlubina', nad: 'stola', o: 0, ambience: 'stola', map: [600, 410] },
  koreni: { name: 'Kořeny', nad: 'hvozd', o: 2, ambience: 'doupe', map: [180, 100] },
  sluj: { name: 'Mrazivá sluj', nad: 'skaly', o: 4, ambience: 'stola', map: [200, 410] },
};
const T = 16, LEVEL = 17, FLOOR = 14, HOLE = 7;                     // výška patra chodby, řádek podlahy, šířka komínu v dlaždicích
const rng = seed => () => { let t = seed = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = text => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

/** Které suroviny jsou v kterém patře: [[druh žíly, váha], ...]. */
export const oresOf = (dul, patro) => data.hlubiny[dul].filter(([, from, to]) => patro >= from && patro <= to).map(([kind, , , weight]) => [kind, weight]);
const found = (dul, patro) => [...new Set(oresOf(dul, patro).map(([kind]) => data.zily[kind].ruda))];
const danger = h => Math.min(5, 1 + Math.ceil(h / 3));

/** Síň strážce: jedna rovná hala, za ním nejlepší žíly patra. */
function hall(patro) {
  const cols = 72, last = patro === FLOORS;
  return {
    width: cols * T, height: LEVEL * T, sachty: [], ledges: [], hall: true,
    rock: [[0, cols - 1, 0, 1], [0, cols - 1, FLOOR, LEVEL - 1], [0, 1, 0, LEVEL - 1], [cols - 2, cols - 1, 0, LEVEL - 1], [2, 9, 2, 5], [cols - 11, cols - 3, 2, 4]],
    ores: (last ? [860, 950, 1040] : [860, 940]).map(x => ({ x, y: FLOOR * T, rank: 3, best: true })), foes: [],
    boss: { x: 560, y: FLOOR * T, range: [230, 820], rank: 3 }, up: { x: 70, y: FLOOR * T }, down: { x: 1080, y: FLOOR * T },
  };
}
/** Chodby nad sebou spojené komíny s lávkami. Stupně a výklenky vycházejí ze stejného semínka. */
function maze(dul, patro) {
  const r = rng(hash(`${dul}-${patro}`)), int = (a, b) => a + Math.floor(r() * (b - a + 1)), deep = patro > 6 || patro === 4 ? 3 : 2, cols = int(76, 84) + (deep === 2 ? 14 : 0), rows = LEVEL * deep, flip = patro % 2 === 0;
  const rock = [[0, cols - 1, 0, 2], [0, 1, 0, rows - 1], [cols - 2, cols - 1, 0, rows - 1], [0, cols - 1, rows - 3, rows - 1]], ledges = [], ores = [], foes = [], sachty = [], steps = [], holes = [];
  for (let k = 0; k < deep - 1; k++) {                               // komíny se střídají ze strany na stranu, aby se chodbou muselo projít
    const right = (k % 2 === 0) !== flip, main = right ? cols - int(14, 20) : int(8, 13), other = r() > .55 && deep === 2 ? Math.round(cols / 2) + int(-6, 2) : null, list = [main, other].filter(c => c !== null).sort((a, b) => a - b); let at = 0;
    holes.push(list); for (const c of list) { rock.push([at, c - 1, FLOOR + k * LEVEL, FLOOR + 3 + k * LEVEL]); at = c + HOLE; const x0 = c * T, x1 = x0 + HOLE * T, base = (FLOOR + (k + 1) * LEVEL) * T; sachty.push([x0, x1, k]); for (let i = 0; i < 6; i++) { const y = Math.round(base - LEVEL * T * (i + 1) / 6); ledges.push({ id: `lavka-${k}-${c}-${i}`, x0: i & 1 ? x1 - 46 : x0 + 4, x1: i & 1 ? x1 - 4 : x0 + 46, y, surface: 'wood' }); } }
    rock.push([at, cols - 1, FLOOR + k * LEVEL, FLOOR + 3 + k * LEVEL]);
  }
  const start = flip ? cols - 6 : 5, end = (deep % 2 === 1) === flip ? 5 : cols - 6, doors = [[0, start], [deep - 1, end]];
  for (let k = 0; k < deep; k++) {
    const y = (FLOOR + k * LEVEL) * T, shut = c => [...(holes[k] ?? []), ...(holes[k - 1] ?? [])].some(h => c > h - 3 && c < h + HOLE + 2) || doors.some(([l, d]) => l === k && Math.abs(c - d) < 5);
    // volné úseky chodby mezi komíny a dveřmi
    const runs = []; let from = null; for (let c = 3; c <= cols - 3; c++) { const bad = c === cols - 3 || shut(c); if (!bad && from === null) from = c; if (bad && from !== null) { if (c - from > 5) runs.push([from, c - 1]); from = null; } }
    for (const [a, b] of runs) {
      let c = a + 1, flat = a; const spare = [];
      while (c + 6 <= b) {
        const room = b - c, raise = r() < .3 && room > 9 && c > a + 2;
        if (raise) { const w = int(5, 6), h = r() > .55 ? 2 : 1; rock.push([c, c + w - 1, FLOOR + k * LEVEL - h, FLOOR + k * LEVEL - 1]); steps.push([k, c, c + w - 1]); ores.push({ x: (c + w / 2) * T, y: y - h * T, k }); spare.push([flat, c - 1]); flat = c + w; c += w + int(1, 2); }
        else { ores.push({ x: (c + 2.5) * T, y, k }); c += int(6, 8); }
      }
      spare.push([flat, b]); for (const [p, q] of spare) if (q - p > 6) { const n = q - p > 26 ? 2 : 1; for (let i = 0; i < n; i++) foes.push({ x: Math.round((p + (q - p + 1) * (i + .5) / n + .5) * T), y, range: [p * T + 4, (q + 1) * T - 4] }); }
      if (b - a > 12) for (let i = 0; i < 2; i++) { const p = int(a, b - 7); rock.push([p, p + int(4, 8), k * LEVEL + (k ? 1 : 3), k * LEVEL + (k ? int(1, 2) : int(3, 5))]); }   // strop není rovný
    }
  }
  const keep = (list, n) => { const out = [...list]; while (out.length > n) out.splice(Math.floor(r() * out.length), 1); return out; }, h = FLOORS;
  const veins = keep(ores, 12 + Math.min(4, patro >> 1)), mobs = keep(foes, Math.min(8, 4 + Math.ceil(patro / 2)));
  veins.forEach((o, i) => { o.rank = o.k === deep - 1 ? 3 : o.k ? 2 : patro > h / 2 ? 2 : 1; delete o.k; }); mobs.forEach((f, i) => { f.rank = Math.min(3, 1 + (i % 3 === 2 ? 1 : 0) + (f.y > 300 ? 1 : 0)); });
  return { width: cols * T, height: rows * T, rock, ledges, sachty, ores: veins, foes: mobs, steps, up: { x: (start + .5) * T, y: FLOOR * T }, down: { x: (end + .5) * T, y: (FLOOR + (deep - 1) * LEVEL) * T } };
}
function floor(dul, patro) {
  const mine = MINES[dul], id = `${dul}-${patro}`, plan = BOSS.includes(patro) ? hall(patro) : maze(dul, patro), hloubka = patro + mine.o, spots = [];
  const add = (kind, list) => list.forEach((s, i) => spots.push({ id: `${kind}-${i}`, kind, ...s })); add('ruda', plan.ores); add('nepratele', plan.foes); if (plan.boss) add('strazce', [plan.boss]);
  const exits = [{ id: 'nahoru', to: patro === 1 ? mine.nad : `${dul}-${patro - 1}`, ...plan.up, text: patro === 1 ? 'Vylézt ven' : `Nahoru, ${patro - 1}. patro` }];
  if (patro < FLOORS) exits.push({ id: 'dolu', to: `${dul}-${patro + 1}`, ...plan.down, text: `Níž, ${patro + 1}. patro`, ...(plan.boss ? { strazce: id } : {}) });
  return { id, name: `${mine.name}, ${patro}. patro`, dul, patro, hloubka, nad: mine.nad, dark: true, biome: 'dul', ambience: mine.ambience, ...(patro === 1 ? { map: mine.map } : {}), width: plan.width, height: plan.height, hall: plan.hall, sachty: plan.sachty, rock: plan.rock, ledges: plan.ledges, steps: plan.steps ?? [], exits, spots,
    kos: STATIONS.includes(patro) ? { x: plan.up.x + (plan.up.x < plan.width / 2 ? 58 : -58), y: plan.up.y } : null, nalezy: found(dul, patro), nebezpeci: danger(hloubka) };
}
export const DEPTHS = Object.fromEntries(Object.keys(MINES).flatMap(dul => Array.from({ length: FLOORS }, (_, i) => floor(dul, i + 1))).map(p => [p.id, p]));
