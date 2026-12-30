import { TILE } from './level.js';

const MAX_STEP = 7;        // px; less than half a tile, so nothing can tunnel through
const CORNER_NUDGE = 5;    // px a jumper is slid sideways instead of bumping its head on a corner

const span = (from, to) => [Math.floor(from / TILE), Math.ceil(to / TILE) - 1];

export function overlapsSolid(level, x, y, w, h) {
  const [x0, x1] = span(x - w / 2, x + w / 2);
  const [y0, y1] = span(y - h, y);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (level.tile(cx, cy).solid) return true;
  return false;
}

/** The highest thing under the feet: { surface, top, oneway, ledge }, or null. One-way things count only from above. */
function floorUnder(level, body, fromY, toY) {
  let best = tileUnder(level, body, fromY, toY);
  if (body.dropT > 0) return best;
  const left = body.x - body.w / 2, right = body.x + body.w / 2;
  for (const l of level.ledges) {
    if (fromY > l.y + 0.001 || toY < l.y || right <= l.x0 || left >= l.x1 || best && best.top <= l.y) continue;
    best = { surface: l.surface, top: l.y, oneway: true, ledge: l };
  }
  return best;
}

function tileUnder(level, body, fromY, toY) {
  const cy = Math.floor(toY / TILE);
  const top = cy * TILE;
  if (fromY > top + 0.001) return null;
  const [x0, x1] = span(body.x - body.w / 2, body.x + body.w / 2);
  let found = null;
  for (let cx = x0; cx <= x1; cx++) {
    const tile = level.tile(cx, cy);
    if (tile.solid) return { surface: tile.surface, top, oneway: false };
    if (tile.oneway && !(body.dropT > 0)) found = { surface: tile.surface, top, oneway: true };
  }
  return found;
}

function stepX(level, body, dx) {
  const next = body.x + dx;
  if (!overlapsSolid(level, next, body.y, body.w, body.h)) { body.x = next; return; }
  const half = body.w / 2;
  body.x = dx > 0
    ? Math.floor((next + half) / TILE) * TILE - half
    : Math.ceil((next - half) / TILE) * TILE + half;
  body.hitWall = Math.sign(dx);
  body.vx = 0;
}

function stepY(level, body, dy) {
  const next = body.y + dy;
  if (dy >= 0) {
    const floor = floorUnder(level, body, body.y, next);
    if (floor) {
      body.y = floor.top; body.vy = 0;
      if (floor.ledge?.bounce) { body.vy = -floor.ledge.bounce; body.bounced = floor.ledge; return; }
      body.onGround = true; body.surface = floor.surface ?? 'dirt'; body.onOneway = floor.oneway;
    } else body.y = next;
    return;
  }
  if (!overlapsSolid(level, body.x, next, body.w, body.h)) { body.y = next; return; }
  for (let n = 1; n <= CORNER_NUDGE; n++) for (const side of [-n, n]) {
    if (!overlapsSolid(level, body.x + side, next, body.w, body.h)) { body.x += side; body.y = next; return; }
  }
  body.y = Math.ceil((next - body.h) / TILE) * TILE + body.h;
  body.vy = 0;
}

const SNAP = 6;            // px; a walker going downhill keeps its feet on the slope
/** Hills are solid from above: they lift whoever walks into them and carry whoever walks down. */
function onHills(level, body, wasGrounded) {
  const g = level.ground(body.x);
  if (body.y < g && !(wasGrounded && !body.onGround && body.vy >= 0 && g - body.y <= SNAP)) return;
  body.y = g;
  if (body.vy < 0) return;
  body.vy = 0; body.onGround = true; body.surface = level.terrainSurface; body.onOneway = false;
}

/** Moves a body { x, y (feet), w, h, vx, vy } and sets onGround, surface, onOneway, hitWall, bounced. */
export function moveBody(level, body, dt) {
  const wasGrounded = body.onGround;
  body.onGround = false;
  body.hitWall = 0;
  body.bounced = null;
  body.dropT = Math.max(0, (body.dropT ?? 0) - dt);
  const dx = body.vx * dt, dy = body.vy * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MAX_STEP));
  for (let i = 0; i < steps; i++) {
    if (dx && !body.hitWall) stepX(level, body, dx / steps);
    if (!body.onGround && !body.bounced) stepY(level, body, dy / steps);
    if (level.heights && !body.bounced) onHills(level, body, wasGrounded);
  }
}

export const approach = (v, target, amount) => v < target ? Math.min(v + amount, target) : Math.max(v - amount, target);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
