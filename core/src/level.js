export const TILE = 16;
const EMPTY = Object.freeze({});
const WALL = Object.freeze({ solid: true, surface: 'stone', sprite: null });

/** Validates a level description and returns the runtime level. Throws with a readable message. */
export function parseLevel(def) {
  const fail = msg => { throw new Error(`Level "${def?.id ?? '?'}": ${msg}`); };
  if (!def?.id) fail('missing id');
  if (!def.rows?.length) fail('missing rows');
  const cols = def.rows[0].length;
  const grid = def.rows.map((row, y) => {
    if (row.length !== cols) fail(`row ${y} has ${row.length} tiles, expected ${cols}`);
    return [...row].map((ch, x) => {
      if (ch === '.' || ch === ' ') return EMPTY;
      return def.legend?.[ch] ?? fail(`tile "${ch}" at ${x},${y} is not in the legend`);
    });
  });

  const zones = (def.zones ?? []).map(z => ({ ...z,
    left: z.x * TILE, top: z.y * TILE, right: (z.x + z.w) * TILE, bottom: (z.y + z.h) * TILE }));
  const ids = new Set();
  const entities = (def.entities ?? []).map((e, i) => {
    const id = e.id ?? `${e.type}-${i}`;
    if (ids.has(id)) fail(`duplicate entity id "${id}"`);
    ids.add(id);
    if (e.zone && !zones.some(z => z.id === e.zone)) fail(`entity "${id}" uses unknown zone "${e.zone}"`);
    // Stand on the bottom edge of the given tile, in its horizontal middle.
    return { ...e, id, px: (e.x + 0.5) * TILE, py: (e.y + 1) * TILE };
  });
  if (entities.filter(e => e.type === 'player').length !== 1) fail('needs exactly one player entity');

  // Runs of one-way tiles: where a climber such as Vrána can perch.
  const posts = [];
  grid.forEach((row, y) => row.forEach((tile, x) => {
    if (!tile.oneway) return;
    const last = posts.at(-1);
    if (last && last.y === y * TILE && last.right === x * TILE) last.right += TILE;
    else posts.push({ left: x * TILE, right: (x + 1) * TILE, y: y * TILE });
  }));
  // Surfaces off the 16 px grid, in world pixels, one-way from above.
  const ledges = (def.ledges ?? []).map((l, i) => {
    const id = l.id ?? `ledge-${i}`;
    if (![l.x0, l.x1, l.y].every(Number.isFinite) || l.x0 >= l.x1) fail(`ledge "${id}" needs numbers x0 < x1 and y`);
    if (!l.bounce) posts.push({ left: l.x0, right: l.x1, y: l.y });
    return { ...l, id };
  });
  for (const l of posts) l.x = (l.left + l.right) / 2;

  return {
    posts, ledges,
    id: def.id, name: def.name ?? def.id, background: def.background, ambience: def.ambience,
    cols, rows: grid.length, width: cols * TILE, height: grid.length * TILE, zones, entities,
    tile(cx, cy) {
      if (cx < 0 || cx >= cols) return WALL;
      return grid[cy]?.[cx] ?? EMPTY;
    },
    solidAt(px, py) { return Boolean(this.tile(Math.floor(px / TILE), Math.floor(py / TILE)).solid); },
    zone(id) { return zones.find(z => z.id === id); },
  };
}
