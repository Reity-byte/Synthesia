// Chování zvěře, čistá pravidla bez kreslení. Zvíře slyší, vidí a cítí. Kdo jde v přikrčení, po větru od něj a z houští, dojde na dostřel.
import data from '../../design/sber.json' with { type: 'json' };

export const KINDS = data.zver;
/** Jak daleko je hrdina slyšet: stojí, plíží se, běží. */
export const NOISE = { still: 10, sneak: 40, run: 165, crash: 210 };
const CALM = .16, WARY = .34;                              // jak rychle se uklidní, od kdy zvedne hlavu
const near = (d, reach) => d >= reach ? 0 : 1 - d / reach;

/**
 * Jak moc zvíře o hrdinovi ví za vteřinu, 0 a víc.
 * hero = { x, y, vx, sneak, hidden, loud }; wind = windAt() v místě zvířete, kladný fouká doprava.
 * V poryvu je hůř slyšet, ale pach nese dál. Vítr nese pach od hrdiny ke zvířeti, jen když mezi nimi fouká tím směrem.
 */
export function notice(beast, hero, wind) {
  const { spec } = beast, dx = beast.x - hero.x, d = Math.hypot(dx, (beast.y - hero.y) * .7), gust = Math.min(1, Math.abs(wind));
  const noise = hero.loud ? NOISE.crash : hero.sneak || Math.abs(hero.vx) < 8 ? Math.abs(hero.vx) < 8 ? NOISE.still : NOISE.sneak : NOISE.run;
  const heard = near(d, noise * spec.sluch * (1 - gust * .45)) * 5.5;
  const looking = Math.sign(hero.x - beast.x) === beast.facing, seen = near(d, spec.zrak * (looking ? 1 : .22) * (hero.hidden ? .16 : hero.sneak ? .55 : 1)) * (looking ? 1.7 : .7);
  const smelled = Math.sign(dx) === Math.sign(wind) ? near(d, (40 + 150 * gust) * spec.cich) * 1.1 : 0;
  return heard + seen + smelled;
}

export class Beast {
  /** ground(x) = výška země; random = náhoda dne, aby se den opakoval stejně */
  constructor(kind, { id = kind, x, range = [x - 200, x + 200], ground = () => 224, random = Math.random }) {
    Object.assign(this, { kind, id, spec: KINDS[kind], x, home: x, range, ground, random, y: ground(x) });
    this.state = 'pase'; this.alert = 0; this.hp = this.spec.zivot; this.facing = random() > .5 ? 1 : -1; this.stride = 0; this.t = random() * 9; this.seed = Math.floor(random() * 90);
    this.goal = null; this.wait = 1 + random() * 3; this.vx = 0; this.vy = 0; this.lift = 0; this.wounded = false; this.gone = false; this.calmFor = 0; this.zig = 0; this.spots = [];
  }
  get alive() { return !['mrtvy', 'pryc'].includes(this.state); }
  /** Zvíře, které o hrdinovi neví: zásah je vždycky čistý. */
  get unaware() { return this.alert < WARY && ['pase', 'lezi'].includes(this.state); }
  get box() { const { w, h } = this.spec, y = this.y - this.lift; return { left: this.x - w / 2, right: this.x + w / 2, top: y - h, bottom: y }; }
  get anim() {
    if (this.state === 'mrtvy') return 'dead'; if (this.state === 'leti') return 'fly'; if (this.state === 'utika') return 'run';
    if (this.state === 'hlida') return 'alert'; return Math.abs(this.vx) > 1 ? 'walk' : 'idle';
  }

  /** Vrací, co se stalo: 'zpozornel' | 'utekl' | 'vzletl' | 'zuri' | 'pryc' | null */
  update(dt, hero, wind = 0) {
    this.t += dt; if (!this.alive) { this.#fall(dt); return null; }
    if (this.state === 'utika') return this.#run(dt, hero); if (this.state === 'leti') return this.#fly(dt);
    const n = notice(this, hero, wind), was = this.alert;
    this.alert = Math.max(0, Math.min(1, n > .05 ? was + n * dt : was - CALM * dt));
    if (this.alert >= 1) return this.scare(hero.x);
    if (this.alert >= WARY) {                                            // ztuhne a kouká, odkud to jde
      const first = this.state !== 'hlida'; this.state = 'hlida'; this.vx = 0; this.goal = null; this.calmFor = 0;
      if (this.alert > .6) this.facing = Math.sign(hero.x - this.x) || this.facing; return first ? 'zpozornel' : null;
    }
    if (this.state === 'hlida') { if ((this.calmFor += dt) < 1.4) return null; this.state = 'pase'; this.wait = 2; }
    this.#stroll(dt); return null;
  }
  #stroll(dt) {
    if (this.goal === null) { this.vx = 0; if ((this.wait -= dt) > 0) return; const [a, b] = this.range, step = 24 + this.random() * 70; this.goal = Math.max(a, Math.min(b, this.x + (this.random() > .5 ? step : -step))); }
    const d = this.goal - this.x, speed = this.spec.krok * (this.wounded ? .6 : 1);
    if (Math.abs(d) < 2) { this.goal = null; this.wait = 1.5 + this.random() * 4; this.vx = 0; return; }
    this.facing = Math.sign(d); this.#move(this.facing * speed, dt);
  }
  #move(vx, dt) { this.vx = vx; this.x += vx * dt; this.stride += Math.abs(vx * dt); this.y = this.ground(this.x); }
  /** Vyplaší se. Kanec místo útěku zaútočí, bažant vzlétne. */
  scare(from) {
    this.alert = 1; const away = Math.sign(this.x - from) || 1;
    if (this.kind === 'kanec') { this.facing = -away; return 'zuri'; }
    this.facing = away; this.goal = null;
    if (this.kind === 'bazant') { this.state = 'leti'; this.vx = away * (95 + this.random() * 40); this.vy = 150; return 'vzletl'; }
    this.state = 'utika'; this.ran = 0; return 'utekl';
  }
  #run(dt, hero) {
    const { spec } = this, tired = this.wounded ? Math.max(.34, .8 - this.ran / 700) : 1;
    if (this.kind === 'zajic') { this.zig -= dt; if (this.zig <= 0) { this.zig = .5 + this.random() * .6; if (this.ran > 60 && this.random() > .55 && Math.abs(this.x - hero.x) > 90) this.facing *= -1; } if (Math.abs(this.x - hero.x) < 50) this.facing = Math.sign(this.x - hero.x) || this.facing; }
    const speed = spec.beh * tired; this.#move(this.facing * speed, dt); this.ran += speed * dt;
    if (this.wounded && this.spots.length < 40 && this.ran - (this.spots.at(-1)?.ran ?? -40) > 34) this.spots.push({ x: this.x, y: this.y, ran: this.ran });   // zlámaná tráva, po které se dá jít
    const far = Math.abs(this.x - hero.x), [a, b] = this.range;
    if (this.wounded && this.ran > 420 && far > 60) { this.state = 'pase'; this.alert = .2; this.vx = 0; this.wait = 6; return null; }    // dál nemůže, zastaví a lapá po dechu
    if (!this.wounded && (this.x < a - 60 || this.x > b + 60) && far > 300) { this.state = 'pryc'; this.gone = true; return 'pryc'; }
    return null;
  }
  #fly(dt) {
    this.vy = Math.max(-8, this.vy - 150 * dt); this.lift += this.vy * dt; this.x += this.vx * dt; this.vx *= 1 + .5 * dt; this.stride += Math.abs(this.vx * dt); this.y = this.ground(this.x);
    this.flown = (this.flown ?? 0) + dt; if (this.flown > 5) { this.state = 'pryc'; this.gone = true; return 'pryc'; } return null;
  }
  #fall(dt) { if (this.lift > 0) { this.vy -= 700 * dt; this.lift = Math.max(0, this.lift + this.vy * dt); this.x += this.vx * dt * .5; this.y = this.ground(this.x); if (!this.lift) this.vx = 0; } }

  /**
   * Zásah. where = 0 (zadek) až 1 (hlava) ve směru zvířete, power = 0..1 jak moc byl luk natažený.
   * Vrací { dead, clean }: čistá rána kůži nepotrhá.
   */
  hit({ where = .7, power = 1, from = this.x, blunt = false }) {
    if (!this.alive) return null;
    const heart = where > .5 && where < .92, small = this.spec.zivot === 1, still = this.unaware, clean = !blunt && power > .55 && (small ? still || this.state === 'leti' : heart);
    this.hp -= small || clean && (still || heart && power > .85) ? 9 : heart ? 2 : 1;
    this.marks = (this.marks ?? 0) + 1; if (!clean) this.torn = true;
    if (this.hp > 0) { this.wounded = true; const what = this.scare(from); return { dead: false, clean, what }; }
    this.quality = this.torn ? this.marks > 2 || blunt ? 1 : 2 : this.marks > 1 ? 2 : 3;
    this.state = 'mrtvy'; this.vx = this.lift ? this.vx : 0; this.vy = 0; this.alert = 0; return { dead: true, clean };
  }
}
/** Kořist podle jakosti: potrhaná kůže je jen jedna, čistě složené zvíře dá všechno. */
export function lootOf(kind, quality) {
  return KINDS[kind].korist.map(([id, n]) => ({ id, n: id.startsWith('kuze') && quality === 1 ? 1 : n, jakost: ['paroh', 'paroh_bily', 'kel', 'maso'].includes(id) ? Math.max(2, quality) : quality }));
}
