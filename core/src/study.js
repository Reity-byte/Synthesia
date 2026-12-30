/**
 * What the arena knows about the way the hero fights. Every habit is a number from 0 to 1: it grows when the hero does
 * the thing and shrinks when they do something else of the same sort. Whoever keeps changing stays unreadable.
 * The book is a plain object, so it can live in the save: { zna: { mackani: 0.4 }, stupen: { mackani: 1 } }.
 */
export const HABITS = { mackani: 'utok', tezke: 'utok', vzduch: 'utok', kouzla: 'utok', kryt: 'obrana', odraz: 'obrana', uskok: 'obrana', odstup: 'obrana' };
export const SEES = 0.35, KNOWS = 0.65;
const GROW = 0.062, FADE = 0.042, FORGET = 0.12, NEAR = 90, FAR = 165;

export class Study {
  constructor(game, book = {}, rate = 1) {
    this.game = game; this.rate = rate; this.book = book;
    book.zna ??= {}; book.stupen ??= {};
    this.last = {}; this.time = 0;
    const on = (name, fn) => game.bus.on(name, fn), hero = e => e.who === 'hero';
    this.off = [
      on('swing', e => hero(e) && this.note(this.kindOf(e.move), 0.35)),
      on('hit', e => { if (e.target !== 'hero' && !this.isFoe(e.who)) this.note(this.kindOf(e.move), 1, 0.2); }),
      on('cast', e => hero(e) && this.note('kouzla', e.form === 'full' ? 2.4 : 1.4)),
      on('jump', e => hero(e) && this.gap() < NEAR && this.note('vzduch', 0.5)),
      on('dodge', e => hero(e) && this.gap() < NEAR && this.note('uskok', 0.7)),
      on('perfectDodge', () => this.note('uskok', 1.4)),
      on('block', e => e.target === 'hero' && this.note('kryt', 1.8)),
      on('parry', e => e.target === 'hero' && this.note('odraz', 2.2)),
    ];
  }
  stop() { for (const off of this.off) off(); this.off = []; }
  isFoe(id) { return this.game.enemies.some(e => e.id === id); }
  gap() { const p = this.game.player; return Math.min(...this.game.enemies.filter(e => !e.dead).map(e => Math.abs(e.x - p.x)), Infinity); }
  kindOf(move) {
    const { arms } = this.game.player;
    if (move?.startsWith('jiskra')) return null;                       // the cast itself has already been noted
    if (move === arms.heavy || /(Konec|Uskok)$/.test(move)) return 'tezke';
    return move === arms.air || move === arms.slam ? 'vzduch' : 'mackani';
  }
  of(habit) { return this.book.zna[habit] ?? 0; }
  /** 0 = nothing, 1 = they have noticed, 2 = they know it by heart. */
  level(habit) { return this.book.stupen[habit] ?? 0; }

  /** pause: the same habit counts at most once in so many seconds (attacks with several blows). */
  note(habit, weight = 1, pause = 0) {
    if (!habit || this.time - (this.last[habit] ?? -9) < pause) return;
    if (pause) this.last[habit] = this.time;
    const { zna } = this.book, w = weight * this.rate;
    zna[habit] = this.of(habit) + (1 - this.of(habit)) * Math.min(0.5, GROW * w);
    for (const other in zna) if (other !== habit && HABITS[other] === HABITS[habit]) zna[other] *= 1 - Math.min(0.5, FADE * w);
    for (const h in zna) this.weigh(h);
  }
  weigh(habit) {
    const v = this.of(habit), was = this.level(habit);
    const now = v >= KNOWS ? 2 : v >= SEES ? Math.max(1, was === 2 && v > KNOWS - FORGET ? 2 : 1) : was && v > SEES - FORGET ? 1 : 0;
    if (now === was) return;
    this.book.stupen[habit] = now;
    const { x, y } = this.game.player;
    this.game.bus.emit(now > was ? 'study.learn' : 'study.forget', { habit, level: now, x, y });
  }
  update(dt) {
    this.time += dt;
    if (this.game.locked || !this.game.enemies.some(e => e.awake && !e.dead)) return;
    const d = this.gap(); if (d > FAR && d < Infinity) this.note('odstup', dt * 1.5);
  }
}
/** Overnight part of what they know is forgotten. */
export function fadeBook(book, keep = 0.75) {
  for (const h in book.zna ?? {}) { book.zna[h] *= keep; book.stupen[h] = book.zna[h] >= KNOWS ? 2 : book.zna[h] >= SEES ? 1 : 0; }
  return book;
}

/* What a fighter does with that knowledge. */

/** How likely it is to use what it knows, 0 when it knows too little. */
export const trust = (enemy, habit) => { const k = enemy.def.learns ? enemy.game.study?.of(habit) ?? 0 : 0; return k < SEES ? 0 : Math.min(0.88, 0.25 + k * 0.7); };

/** How much a habit helps against the hero: 0 until it is noticed, 1 when it is known perfectly. */
export const familiar = (enemy, habit) => enemy.def.learns ? Math.max(0, ((enemy.game.study?.of(habit) ?? 0) - SEES) / (1 - SEES)) : 0;

/** Weight of an attack: what goes against the hero's habits comes more often. */
export function weightOf(enemy, a) {
  if (!a.against) return a.weight;
  const k = Math.max(...[a.against].flat().map(h => enemy.game.study?.of(h) ?? 0));
  return a.weight * (1 + 2.5 * k);
}
/** Is the attack possible at all for this hero, with what is known now? */
export function allows(enemy, a) {
  const { game } = enemy;
  if (a.known && !(Math.max(...[a.against].flat().map(h => game.study?.of(h) ?? 0)) >= a.known)) return false;
  if (a.when === 'air' && game.player.onGround) return false;
  return !a.style || a.style.includes(game.heroWeapon?.druh ?? 'pesti');
}

const REACTION = 0.1, REST = 1.1;
/** One look at the hero in every step of a free fighter. Rolls the dice once for each thing the hero does, never faster than a human would react. */
export function answer(enemy, gap, dt) {
  const { game, def } = enemy, p = game.player, { answers = {}, cover } = def;
  if (!def.learns || !enemy.onGround) return false;
  enemy.answerCd = Math.max(0, (enemy.answerCd ?? 0) - dt);
  if (enemy.plan) {
    if ((enemy.plan.t -= dt) > 0) return false;
    const { act } = enemy.plan; enemy.plan = null; return act();
  }
  if (enemy.answerCd > 0) return false;
  const facing = p.facing === Math.sign(enemy.x - p.x), sees = (what, habit, act) => {
    if (enemy.noticed === what) return; enemy.noticed = what;
    if (game.random() < trust(enemy, habit)) enemy.plan = { t: REACTION, act: () => { enemy.answerCd = REST; return act(); } };
  };
  const strike = name => { const free = name && game.mayAttack(enemy); if (free) enemy.strike(name); return Boolean(free); };
  const raise = () => { enemy.coverT = cover.time; enemy.blocked = 0; return true; };
  const bolt = game.bodies.find(b => b.team === 'hero' && b.attack && (b.x - enemy.x) * b.facing < 0 && Math.abs(b.x - enemy.x) < 130);
  if (bolt && cover) sees(bolt, 'kouzla', raise);
  else if (p.state === 'charge' && gap < 90) { if (p.stateT > 0.12) sees('charge', 'tezke', () => strike(answers.charge) || raise()); }
  else if (p.attack?.name === p.arms.heavy) enemy.noticed = p.attack;
  else if (!p.onGround && p.y < enemy.y - 18 && gap < 24) sees('air', 'vzduch', () => !p.onGround && strike(answers.air));
  else if (p.attack && p.onGround && facing && gap < 44 && cover) sees(p.attack, 'mackani', raise);
  else if (p.state === 'free' && p.onGround) enemy.noticed = null;
  return false;
}
