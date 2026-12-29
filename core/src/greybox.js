import { VIEW } from './camera.js';
import { TILE } from './level.js';
import { clamp, lerp } from './physics.js';

/* Placeholder look. Floating hands and feet are enough to read every pose; real sprites replace it kind by kind. */
const INK = '#2b2a33', PAPER = '#d9d2c3', HERO = '#2f6f73', FOE = '#8c4a3c', STRAW = '#b9923f';
const TELEGRAPH = { normal: '#fff6d8', heavy: '#ef9a2d', unblockable: '#d8322f' };
const out = t => 1 - (1 - t) ** 3;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

const REST = { lean: 0, dip: 0, hf: [7, -11], hb: [-5, -10], ff: [3.5, 0], fb: [-3.5, 0] };

/** Attack poses: wind-up hand, contact hand, body lean in both, and whether a foot strikes instead. */
const STRIKES = {
  light1: { from: [-3, -14], to: [21, -17], lean: [-0.08, 0.16] },
  light2: { from: [-8, -13], to: [23, -18], lean: [-0.14, 0.24], back: true },
  light3: { from: [-6, -4], to: [27, -14], lean: [0.15, -0.35], foot: true },
  dashLight: { from: [-6, -10], to: [24, -12], lean: [0.3, 0.45] },
  airLight: { from: [-6, -8], to: [20, -9], lean: [0.1, -0.3], foot: true },
  heavy: { from: [-12, -16], to: [28, -16], lean: [-0.25, 0.42], back: true },
  slam: { from: [2, -31], to: [6, -3], lean: [-0.2, 0.4], both: true },
  jab: { from: [-7, -16], to: [23, -18], lean: [-0.12, 0.18] },
  cross: { from: [-10, -14], to: [27, -18], lean: [-0.2, 0.3], back: true },
  haymaker: { from: [-13, -27], to: [29, -14], lean: [-0.38, 0.5], back: true },
  charge: { from: [-4, -8], to: [9, -14], lean: [0.35, 0.6], both: true },
  lopata: { from: [-14, -22], to: [31, -17], lean: [-0.35, 0.45], back: true },
  beran: { from: [-6, -7], to: [-5, -8], lean: [0.55, 0.95], both: true },
  objeti: { from: [2, -26], to: [17, -14], lean: [-0.15, 0.3], both: true },
  klovnuti: { from: [-5, -20], to: [25, -18], lean: [-0.05, 0.3] },
  klovnuti2: { from: [-7, -18], to: [27, -17], lean: [0.05, 0.4], back: true },
  slet: { from: [-8, -22], to: [12, -4], lean: [0.2, 0.8], both: true },
  finta: { from: [-5, -20], to: [29, -5], lean: [-0.05, 0.4], foot: true },
  srdce: { from: [-8, -36], to: [27, -3], lean: [-0.4, 0.6], both: true },
  rozmach: { from: [-16, -7], to: [34, -7], lean: [-0.25, 0.35], back: true },
  kopanec: { from: [-6, -5], to: [20, -11], lean: [0.1, -0.35], foot: true },
  uder_na_zvon: { from: [-4, -38], to: [6, -4], lean: [-0.3, 0.3], both: true },
  retez: { from: [-14, -16], to: [30, -14], lean: [-0.2, 0.15] },
};
const SIZE = { brawler: 1.17, jira: 1.27, vrana: 1.1, zvon: 1.55 };

function pose(v) {
  const p = structuredClone(REST), s = STRIKES[v.anim];
  if (s && v.phase) {
    const k = v.progress;
    const at = v.phase === 'startup' ? 0 : v.phase === 'active' ? out(clamp(k * 3, 0, 1)) : 1 - k * k * (3 - 2 * k);
    const base = v.phase === 'startup' ? mix(REST.hf, s.from, out(k)) : v.phase === 'active' ? s.from : REST.hf;
    const hand = mix(base, s.to, at);
    p.lean = v.phase === 'startup' ? s.lean[0] * out(k) : lerp(v.phase === 'active' ? s.lean[0] : 0, s.lean[1], at);
    if (s.foot) p.ff = [hand[0], hand[1] + 2]; else if (s.back) p.hb = hand; else p.hf = hand;
    if (s.both) p.hb = [hand[0] - 4, hand[1] + 2];
    if (v.phase !== 'startup' && !s.foot) p.ff = [8, 0];
    return p;
  }
  const cycle = v.stride / 52 * Math.PI * 2, breathe = Math.sin(v.t * 3.2);
  switch (v.anim) {
    case 'run': case 'walk': {
      const amp = v.anim === 'run' ? 8 : 5;
      p.ff = [Math.sin(cycle) * amp, -Math.max(0, Math.cos(cycle)) * amp * 0.6];
      p.fb = [-Math.sin(cycle) * amp, -Math.max(0, -Math.cos(cycle)) * amp * 0.6];
      p.hf = [4 - Math.sin(cycle) * 6, -11]; p.hb = [-1 + Math.sin(cycle) * 6, -11];
      p.lean = v.anim === 'run' ? 0.18 : 0.06; p.dip = Math.abs(Math.sin(cycle)) * 1.3;
      break;
    }
    case 'skid': Object.assign(p, { lean: -0.3, ff: [8, 0], fb: [-2, 0], hf: [4, -16], hb: [-9, -14] }); break;
    case 'jump': Object.assign(p, { lean: 0.08, ff: [4, -5], fb: [-4, 0], hf: [7, -17], hb: [-7, -8] }); break;
    case 'fall': Object.assign(p, { ff: [4, -1], fb: [-5, -4], hf: [9, -18], hb: [-9, -18] }); break;
    case 'land': Object.assign(p, { dip: 3, hf: [8, -7], hb: [-7, -7] }); break;
    case 'dodge': case 'airDodge': Object.assign(p, { lean: 0.75, dip: 5, hf: [2, -7], hb: [-8, -6], ff: [2, -1], fb: [-9, -1] }); break;
    case 'charge': {
      const shiver = Math.sin(v.t * 70) * v.charge;
      Object.assign(p, { lean: -0.2 - v.charge * 0.1, dip: 2, hb: [-10 - v.charge * 3 + shiver, -15], hf: [8, -13], ff: [6, 0], fb: [-6, 0] });
      break;
    }
    case 'guard': case 'parry': Object.assign(p, { lean: -0.08, dip: 1.5, hf: [8, -19], hb: [7, -13], ff: [5, 0], fb: [-5, 0] }); break;
    case 'hurt': Object.assign(p, { lean: -0.45, hf: [9, -14], hb: [2, -18], ff: [5, -1] }); break;
    case 'guardBreak': case 'stagger': {
      const sway = Math.sin(v.t * 7);
      Object.assign(p, { lean: sway * 0.16 - 0.08, dip: 3, hf: [5 + sway * 2, -5], hb: [-6 + sway * 2, -5] });
      break;
    }
    default: p.dip = breathe * 0.5; p.hf[1] += breathe * 0.6; p.hb[1] -= breathe * 0.6;
  }
  return p;
}

const dot = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

function figure(ctx, v, colour, size) {
  const p = pose(v);
  ctx.save();
  if (v.anim === 'dead') { ctx.translate(0, -3 * Math.min(1, v.t * 5)); ctx.rotate(-Math.PI / 2 * out(clamp(v.t * 4, 0, 1))); }
  ctx.scale(size, size);
  ctx.fillStyle = v.flash > 0.25 ? '#fff' : INK;
  dot(ctx, p.fb[0], p.fb[1] - 2, 2.6);
  dot(ctx, p.hb[0], p.hb[1] + p.dip, 2.9);
  ctx.save();
  ctx.translate(0, -5 + p.dip * 0.5); ctx.rotate(p.lean);
  ctx.fillStyle = v.flash > 0.25 ? '#fff' : colour;
  ctx.beginPath(); ctx.roundRect(-4.5, -11, 9, 11.5, 3.5); ctx.fill();
  dot(ctx, 0.8, -15 + p.dip * 0.4, 4.7);
  ctx.fillStyle = v.flash > 0.25 ? colour : PAPER;
  ctx.fillRect(2.4, -16.4 + p.dip * 0.4, 1.6, 2.2);
  ctx.restore();
  ctx.fillStyle = v.flash > 0.25 ? '#fff' : INK;
  dot(ctx, p.ff[0], p.ff[1] - 2, 2.6);
  dot(ctx, p.hf[0], p.hf[1] + p.dip, 3.1);
  ctx.restore();
}

function dummy(ctx, v) {
  ctx.save();
  ctx.rotate(v.anim === 'hurt' || v.anim === 'stagger' ? Math.sin(v.t * 26) * 0.22 * Math.exp(-v.t * 4) : 0);
  ctx.fillStyle = INK; ctx.fillRect(-1.5, -14, 3, 14); ctx.fillRect(-11, -20, 22, 2.5);
  ctx.fillStyle = v.flash > 0.25 ? '#fff' : STRAW;
  ctx.beginPath(); ctx.roundRect(-6, -22, 12, 14, 4); ctx.fill();
  dot(ctx, 0, -26, 4.6);
  ctx.restore();
}

export class GreyboxRenderer {
  sprites = new Map([
    ['hero', (ctx, v) => figure(ctx, v, HERO, 1)],
    ['brawler', (ctx, v) => figure(ctx, v, FOE, SIZE.brawler)],
    ['jira', (ctx, v) => figure(ctx, v, '#a06a3a', SIZE.jira)],
    ['vrana', (ctx, v) => figure(ctx, v, '#4b4668', SIZE.vrana)],
    ['zvon', (ctx, v) => figure(ctx, v, '#6e2f33', SIZE.zvon)],
    ['dummy', dummy],
  ]);
  overlays = [];
  placeholderHud = true;
  /** Optional (ctx, frame) pass over the finished world at 1:1 pixels, before it is scaled up. */
  postWorld = null;
  #low = null;
  debug = false;
  #particles = [];
  #time = 0;

  constructor(canvas, game) {
    this.canvas = canvas; this.game = game;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.scale = 1;
    this.#listen(game.bus);
  }

  /** Whole-number backing scale: pixels stay square and the camera can still move by fractions of a pixel. */
  resize(cssWidth, cssHeight, dpr = 1) {
    const fit = Math.min(cssWidth / VIEW.w, cssHeight / VIEW.h);
    this.scale = clamp(Math.ceil(fit * dpr - 0.01), 1, 8);
    this.canvas.width = VIEW.w * this.scale; this.canvas.height = VIEW.h * this.scale;
    this.canvas.style.width = `${VIEW.w * fit}px`; this.canvas.style.height = `${VIEW.h * fit}px`;
  }

  draw(alpha, dt) {
    const { ctx, game, scale } = this;
    this.#time += dt;
    const cam = game.camera.view(alpha);
    const base = { time: this.#time, dt, level: game.level, game };
    const fine = v => Math.round(v * scale) / scale;
    const frame = { ...base, camera: { x: fine(cam.x), y: fine(cam.y) } };
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (this.postWorld) {
      // One spare pixel each way: the world is drawn on whole pixels and the camera's leftover fraction moves the result.
      this.#low ??= Object.assign(document.createElement('canvas'), { width: VIEW.w + 1, height: VIEW.h + 1 })
        .getContext('2d', { alpha: false, willReadFrequently: true });
      const whole = { x: Math.floor(frame.camera.x), y: Math.floor(frame.camera.y) };
      const lowFrame = { ...base, camera: whole };
      this.ctx = this.#low;
      try { this.#world(lowFrame, alpha, dt, Math.round); this.postWorld(this.#low, lowFrame); } finally { this.ctx = ctx; }
      ctx.drawImage(this.#low.canvas, whole.x - frame.camera.x, whole.y - frame.camera.y);
    } else this.#world(frame, alpha, dt, fine);

    const hud = game.hud();
    if (this.placeholderHud) this.#hud(hud, frame);
    for (const overlay of this.overlays) { ctx.save(); overlay(ctx, hud, frame); ctx.restore(); }
  }

  #world(frame, alpha, dt, snap) {
    const { ctx, game } = this;
    this.drawBackground(ctx, frame);

    ctx.save();
    ctx.translate(-frame.camera.x, -frame.camera.y);
    this.#tiles(frame);
    for (const ledge of game.level.ledges) this.drawLedge(ctx, ledge, frame);
    for (const prop of game.props) this.drawProp(ctx, prop, frame);
    for (const actor of [...game.actors].reverse()) this.#actor(actor.view(alpha), frame, snap);
    for (const b of game.bodies) this.drawBody(ctx, b.view(alpha), frame);
    this.#drawParticles(dt);
    if (game.closedZone) this.drawGate(ctx, game.closedZone, frame);
    if (this.debug) this.#hitboxes();
    ctx.restore();
  }

  // --- replaceable parts --------------------------------------------------

  drawBackground(ctx, { camera, level }) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, VIEW.w + 1, VIEW.h + 1);
    const layer = (depth, colour, base, height, width) => {
      ctx.fillStyle = colour;
      const shift = camera.x * depth;
      for (let i = Math.floor(shift / width) - 1; i * width - shift < VIEW.w + width; i++) {
        const h = height * (0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898)));
        ctx.beginPath();
        ctx.moveTo(i * width - shift - width * 0.2, base); ctx.lineTo(i * width - shift + width * 0.5, base - h);
        ctx.lineTo(i * width - shift + width * 1.2, base); ctx.fill();
      }
    };
    const ground = level.height - 32 - camera.y;
    layer(0.15, '#cbc3b3', ground, 130, 150);
    layer(0.35, '#bbb2a2', ground, 70, 84);
  }

  drawTile(ctx, tile, x, y) {
    if (tile.sprite === 'post') { ctx.fillStyle = '#7d6c53'; ctx.fillRect(x + 4, y, 8, TILE); }
    else if (tile.sprite === 'fence') {
      ctx.fillStyle = '#a2967f';
      ctx.fillRect(x + 1, y, 6, TILE); ctx.fillRect(x + 9, y, 6, TILE);
      ctx.fillStyle = '#8b7f69'; ctx.fillRect(x, y + 6, TILE, 3);
    } else if (tile.oneway) {
      if (tile.sprite === 'post-top') { ctx.fillStyle = '#7d6c53'; ctx.fillRect(x + 4, y, 8, TILE); }
      ctx.fillStyle = '#6d5f4b'; ctx.fillRect(x, y, TILE, 5);
      ctx.fillStyle = '#8f7e63'; ctx.fillRect(x, y, TILE, 2);
    } else { ctx.fillStyle = '#57524f'; ctx.fillRect(x, y, TILE, TILE); }
  }

  drawProp(ctx, prop) {
    if (prop.type === 'bed') {
      ctx.fillStyle = STRAW;
      ctx.beginPath(); ctx.ellipse(prop.px, prop.py, 19, 9, 0, Math.PI, 0); ctx.fill();
    } else { ctx.fillStyle = '#7d766a'; ctx.beginPath(); ctx.arc(prop.px, prop.py - 6, 6, 0, 7); ctx.fill(); }
  }

  drawLedge(ctx, ledge) {
    ctx.fillStyle = ledge.bounce ? '#b5594a' : '#8f7e63';
    ctx.fillRect(ledge.x0, ledge.y, ledge.x1 - ledge.x0, 3);
  }

  /** b = body view: thrown things, the ground wave ('vlna'), the bell. x, y = middle of the bottom edge. */
  drawBody(ctx, b) {
    if (b.kind === 'vlna') {
      ctx.fillStyle = TELEGRAPH.heavy;
      ctx.beginPath(); ctx.moveTo(b.x - b.facing * 16, b.y); ctx.quadraticCurveTo(b.x, b.y - 4, b.x + b.facing * 3, b.y - 17);
      ctx.quadraticCurveTo(b.x + b.facing * 10, b.y - 6, b.x + b.facing * 9, b.y); ctx.fill();
    } else if (b.kind === 'bell') {
      if (b.state === 'hanging') { ctx.fillStyle = INK; ctx.fillRect(b.x - 1, b.y - 200, 2, 174); }
      ctx.fillStyle = '#8a7440';
      ctx.beginPath(); ctx.moveTo(b.x - 15, b.y); ctx.quadraticCurveTo(b.x - 9, b.y - 6, b.x - 9, b.y - 18);
      ctx.quadraticCurveTo(b.x, b.y - 34, b.x + 9, b.y - 18); ctx.quadraticCurveTo(b.x + 9, b.y - 6, b.x + 15, b.y); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.x + 3, b.y); ctx.lineTo(b.x + 6, b.y - 8); ctx.lineTo(b.x + 3, b.y - 15); ctx.stroke();
    } else { ctx.fillStyle = '#7b2c4e'; ctx.beginPath(); ctx.arc(b.x, b.y - 5, 5, 0, 7); ctx.fill(); }
  }

  drawGate(ctx, zone, { level }) {
    const floor = level.height - 32;
    ctx.fillStyle = '#5d4f3c';
    for (const x of [zone.left - 5, zone.right]) { ctx.fillRect(x, floor - 62, 5, 62); ctx.fillRect(x - 3, floor - 50, 11, 3); ctx.fillRect(x - 3, floor - 20, 11, 3); }
  }

  // --- internals ----------------------------------------------------------

  #tiles(frame) {
    const { camera, level } = frame;
    const x0 = Math.max(0, Math.floor(camera.x / TILE)), x1 = Math.min(level.cols - 1, Math.floor((camera.x + VIEW.w) / TILE));
    // One row further down, so a shaking camera never shows a gap under the ground.
    const y0 = Math.floor(camera.y / TILE), y1 = Math.floor((camera.y + VIEW.h) / TILE);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const tile = level.tile(x, Math.min(y, level.rows - 1));
      if ((tile.solid || tile.oneway || tile.sprite) && (y < level.rows || tile.solid)) this.drawTile(this.ctx, tile, x * TILE, y * TILE, frame);
    }
  }

  #actor(v, frame, snap) {
    const { ctx } = this, draw = this.sprites.get(v.kind) ?? ((c, view) => figure(c, view, '#777', 1));
    if (v.onGround) {
      ctx.fillStyle = 'rgba(43,42,51,.22)';
      ctx.beginPath(); ctx.ellipse(v.x, v.y + 0.5, 9, 2, 0, 0, 7); ctx.fill();
    }
    const ghosts = v.anim === 'dodge' || v.anim === 'airDodge' ? 3 : 0;
    for (let i = ghosts; i >= 0; i--) {
      ctx.save();
      ctx.globalAlpha = i ? 0.26 - i * 0.06 : v.kind === 'hero' && v.invulnerable && v.anim !== 'hurt' && v.anim !== 'dead'
        ? 0.6 + 0.3 * Math.sin(frame.time * 40) : 1;
      ctx.translate(snap(v.x - v.vx * 0.028 * i), snap(v.y));
      ctx.scale(v.facing * (2 - v.squash), v.squash);
      draw(ctx, v, frame);
      ctx.restore();
    }
    if (v.phase === 'active' && !['charge', 'beran', 'slet'].includes(v.anim) && STRIKES[v.anim]) this.#smear(v);
    if (v.telegraph) this.#telegraph(v);
    if (v.charge > 0) {
      ctx.strokeStyle = v.charge >= 1 ? TELEGRAPH.heavy : INK; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(v.x - v.facing * 12, v.y - 16, 7, -Math.PI / 2, -Math.PI / 2 + v.charge * Math.PI * 2); ctx.stroke();
    }
  }

  #smear(v) {
    const { ctx } = this, to = STRIKES[v.anim].to, size = SIZE[v.kind] ?? 1;
    ctx.save();
    ctx.globalAlpha = 0.75 * (1 - v.progress);
    ctx.translate(v.x, v.y); ctx.scale(v.facing * size, size);
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.ellipse(to[0] * 0.62, to[1], Math.abs(to[0]) * 0.55 + 3, 3.4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  /** Colour plus shape, so the kinds differ without relying on colour alone. */
  #telegraph(v) {
    const { ctx } = this, { kind, progress } = v.telegraph, y = v.y - 34 - 21 * (SIZE[v.kind] ?? 1);
    ctx.fillStyle = ctx.strokeStyle = TELEGRAPH[kind];
    ctx.lineWidth = 2;
    if (kind === 'unblockable') {
      ctx.fillRect(v.x - 1.6, y - 7, 3.2, 8); ctx.fillRect(v.x - 1.6, y + 3, 3.2, 3);
      ctx.beginPath(); ctx.moveTo(v.x - 11, y + 8); ctx.lineTo(v.x, y - 13); ctx.lineTo(v.x + 11, y + 8); ctx.closePath(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(v.x, y, lerp(kind === 'heavy' ? 13 : 9, 2, progress), 0, 7); ctx.stroke();
      if (kind === 'heavy') dot(ctx, v.x, y, 2.5);
    }
  }

  #listen(bus) {
    const dust = (e, n, speed = 40) => {
      for (let i = 0; i < n; i++) this.#particles.push({ x: e.x + (Math.random() - 0.5) * 12, y: e.y - 1,
        vx: (Math.random() - 0.5) * speed * 2, vy: -Math.random() * speed * 0.6, r: 1.5 + Math.random() * 2, life: 0.35, max: 0.35, colour: '#a99f8d' });
    };
    const burst = (e, n, colour, speed) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, v = speed * (0.5 + Math.random() * 0.5);
        this.#particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, line: true, r: 1.4, life: 0.2, max: 0.2, colour });
      }
    };
    bus.on('jump', e => dust(e, 5));
    bus.on('land', e => dust(e, Math.round(3 + e.strength * 6), 60));
    bus.on('dodge', e => { if (!e.air) dust(e, 7, 60); });
    bus.on('slam', e => dust(e, 18, 130));
    bus.on('bounce', e => dust(e, 8, 70));
    bus.on('bell.land', e => dust(e, 22, 150));
    bus.on('step', e => dust(e, 1, 15));
    bus.on('hit', e => burst(e, Math.round(5 + e.strength * 9), e.armored ? '#8d8a92' : '#fffaf0', 150 + e.strength * 130));
    bus.on('block', e => burst(e, 5, '#8d8a92', 120));
    bus.on('parry', e => { burst(e, 16, '#fff', 280); this.#particles.push({ x: e.x, y: e.y, ring: true, vx: 0, vy: 0, r: 4, life: 0.25, max: 0.25, colour: '#fff' }); });
    bus.on('guardBreak', e => burst(e, 14, TELEGRAPH.unblockable, 200));
    bus.on('coins', e => burst(e, 8, '#d9a514', 120));
  }

  #drawParticles(dt) {
    const { ctx } = this;
    this.#particles = this.#particles.filter(p => (p.life -= dt) > 0);
    for (const p of this.#particles) {
      const k = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 4 * dt; p.vy *= 1 - 4 * dt;
      ctx.globalAlpha = Math.min(1, k * 1.6); ctx.fillStyle = ctx.strokeStyle = p.colour; ctx.lineWidth = p.r;
      if (p.ring) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - k) * 28, 0, 7); ctx.stroke(); }
      else if (p.line) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke(); }
      else dot(ctx, p.x, p.y, p.r * k);
    }
    ctx.globalAlpha = 1;
  }

  #hitboxes() {
    const { ctx } = this;
    ctx.lineWidth = 0.75;
    for (const a of this.game.actors) for (const [b, colour] of [[a.hurtbox, '#1c62c4'], [a.hitbox, '#d8322f']]) {
      if (!b) continue;
      ctx.strokeStyle = colour; ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
    }
  }

  #text(text, x, y, size = 9, align = 'left', colour = INK) {
    const { ctx } = this;
    ctx.font = `600 ${size}px "Trebuchet MS", system-ui, sans-serif`;
    ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(text, x, y);
  }
  #line(x, y, w, k, colour, thick = 3) {
    const { ctx } = this;
    ctx.lineCap = 'round'; ctx.lineWidth = thick;
    ctx.strokeStyle = 'rgba(43,42,51,.2)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
    if (k > 0) { ctx.strokeStyle = colour; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * k, y); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }

  /** Bare lines and words until the UI thread's version arrives. */
  #hud(hud, { camera }) {
    const { ctx } = this, mid = VIEW.w / 2;
    const veil = (colour, a) => { ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = colour; ctx.fillRect(0, 0, VIEW.w, VIEW.h); ctx.globalAlpha = 1; };
    if (hud.mode === 'menu') {
      veil(PAPER, 0.86);
      this.#text('Cvičiště za plotem', mid, 92, 24, 'center');
      this.#text('šedá zkouška pohybu a souboje', mid, 108, 9, 'center');
      this.#text('1   Normal: tři návraty, pak konec', mid, 146, 11, 'center');
      this.#text('2   Easy: návraty bez omezení do 30 let', mid, 164, 11, 'center');
      if (hud.hasSave) this.#text('Enter   Pokračovat v uložené hře', mid, 182, 11, 'center', HERO);
      return;
    }
    if (hud.mode === 'wiped') {
      veil(INK, hud.modeT * 2);
      this.#text('Zvon nezvoní.', mid, 124, 22, 'center', PAPER);
      this.#text('Uložená hra je pryč. Enter: začít znovu', mid, 146, 10, 'center', PAPER);
      return;
    }
    if (hud.mode === 'returning') {
      veil(PAPER, 1.5 - hud.modeT);
      ctx.globalAlpha = clamp(1.6 - hud.modeT, 0, 1);
      this.#text(`Den ${hud.day}, zase ráno`, mid, 112, 20, 'center');
      this.#text(hud.returnsLeft === Infinity ? 'návraty bez omezení' : `zbývá návratů: ${hud.returnsLeft}`, mid, 130, 10, 'center');
      ctx.globalAlpha = 1;
      return;
    }
    this.#line(16, 16, 110, hud.hp / hud.maxHp, FOE, 5);
    if (hud.guard < hud.maxGuard) this.#line(16, 23, 70, hud.guard / hud.maxGuard, HERO, 2.5);
    const clock = `${String(Math.floor(hud.minutes / 60)).padStart(2, '0')}:${String(hud.minutes % 60).padStart(2, '0')}`;
    this.#text(`Den ${hud.day}  ${clock}   groše ${hud.coins}   návraty ${hud.returnsLeft === Infinity ? 'bez omezení' : hud.returnsLeft}`, VIEW.w - 14, 19, 9, 'right');
    if (hud.combo > 1) this.#text(`${hud.combo}×`, 16, 48, 18);
    for (const f of hud.foes) {
      if (f.maxHp > 9000) continue;
      const x = f.x - camera.x - 18, y = f.y - camera.y - 49;
      this.#line(x, y, 36, f.hp / f.maxHp, FOE, 2.5);
      this.#line(x, y + 4, 36, f.poise / f.maxPoise, f.staggered ? TELEGRAPH.heavy : INK, 1.2);
    }
    if (hud.prompt) this.#text(`E   ${hud.prompt.text}`, clamp(hud.prompt.x - camera.x, 60, 420), hud.prompt.y - camera.y, 9, 'center');
    if (hud.mode === 'paused') { veil(PAPER, 0.6); this.#text('Pauza', mid, 128, 22, 'center'); this.#text('Esc: zpět do hry', mid, 146, 10, 'center'); }
    if (hud.mode === 'dying') veil(PAPER, hud.modeT - 0.7);
    if (hud.mode === 'knockedOut') veil(INK, hud.modeT - 0.9);
  }
}
