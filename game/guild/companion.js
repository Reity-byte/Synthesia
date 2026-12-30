// Člověk z cechu po boku hrdiny venku. Bojuje vlastní zbraní, soupeři míří dál na hrdinu; po třech ranách si sedne a den stůně.
// Žije v game.bodies (jádro ho hýbe a počítá mu zásahy), kreslí se jako postava přes stejně pojmenovaný bod světa.
import data from '../../design/cech.json' with { type: 'json' };
import { Actor } from '../../core/src/actor.js';
import { MOVES } from '../../core/data/moves.js';
import { WEAPONS } from '../../core/data/weapons.js';
import { overlap } from '../../core/src/physics.js';
import { MemberArt, weaponOf } from '../../art/guildfolk.js';
import { PEOPLE, guildOf, member, skill } from './rules.js';
import { suited } from './talk.js';

const H = data.hlasky, PROP = 'cech_druh', RUN = 128, WALK = 62, KEEP = 34, SIGHT = 210;

export class Mate extends Actor {
  constructor(game, id, m, { id: prop = PROP, keep = KEEP } = {}) {
    const p = game.player, side = p.x > 40 ? -1 : 1; super(game, { id: prop, kind: id, team: 'hero', x: p.x + side * keep, y: p.y, w: 12, h: 34, hp: 3, poise: 1 });
    this.who = id; this.keep = keep; this.weapon = { ...weaponOf(id), druh: PEOPLE[id].zbran, poskozeni: .34 + skill(m, 'boj') * .07, rychlost: .9, vydrz: .7 }; this.set = WEAPONS[this.weapon.druh]; this.wait = .6; this.lost = 0; this.out = false; this.dodged = new Set(); this.facing = p.facing;
  }
  startAttack(name) { super.startAttack(name); this.attack.weapon = this.weapon; this.rate = this.weapon.rychlost; }
  /** Rozdaná rána smí odrazit i zatlačit, ale člověka cechu nikdo neomráčí. */
  staggerNow() {}
  onResult() {}
  gainMana() {}
  get foe() { let best = null, far = SIGHT; for (const e of this.game.enemies) { const d = Math.abs(e.x - this.x); if (e.awake && !e.dead && !e.def.passive && Math.abs(e.y - this.y) < 50 && d < far) { best = e; far = d; } } return best; }

  update(dt) {
    const { game } = this, p = game.player; this.tickTimers(dt); if (this.out) { this.friction(600, dt); this.physics(dt); return this.setAnim('sit', dt); }
    this.#dodge(); this.wait -= dt;
    if (this.attack) { if (!this.updateAttack(dt)) { const next = this.combo-- > 0 && MOVES[this.attack.move.next] && this.foe ? this.attack.move.next : null; next ? this.startAttack(next) : this.setState('free'); } this.friction(500, dt); this.physics(dt); if (this.attack) return this.setAnim(this.attack.name, dt); }
    const foe = this.foe, goal = foe ? foe.x - Math.sign(foe.x - this.x) * (this.reach + foe.w / 2) : p.x - p.facing * this.keep, d = goal - this.x, near = foe ? 8 : 14;
    if (foe && Math.abs(foe.x - this.x) < this.reach + foe.w / 2 + 8 && this.wait <= 0 && this.onGround) { this.facing = Math.sign(foe.x - this.x) || 1; this.wait = 1.15 + Math.random() * .5; this.combo = Math.random() < .5 ? 1 : 0; this.startAttack(this.set.first); return this.physics(dt); }
    const top = Math.abs(d) > 70 || foe ? RUN * (this.set.run ?? 1) * (Math.abs(d) > 130 ? 1.35 : 1) : WALK; if (Math.abs(d) > near) { this.vx += (Math.sign(d) * top - this.vx) * Math.min(1, dt * 9); this.facing = Math.sign(d); } else { this.friction(700, dt); this.facing = foe ? Math.sign(foe.x - this.x) || this.facing : p.facing; }
    if (this.hitWall && this.onGround && Math.abs(d) > near) { this.vy = -300; this.onGround = false; }
    this.physics(dt); this.#catchUp(dt, p); this.setAnim(!this.onGround ? this.vy < 0 ? 'jump' : 'fall' : Math.abs(this.vx) > 75 ? 'run' : Math.abs(this.vx) > 10 ? 'walk' : 'idle', dt);
  }
  /** Jak daleko zbraň dosáhne. */
  get reach() { const { x, w } = MOVES[this.set.first].box; return (x + w) * .72; }
  /** Když ho hrdina ztratí (komín, útes, dlouhý běh), dojde ho mimo obraz. */
  #catchUp(dt, p) {
    this.lost = Math.abs(p.y - this.y) > 44 || Math.abs(p.x - this.x) > 300 ? this.lost + dt : 0; if (this.y > this.game.level.height + 40) this.lost = 9; if (this.lost < 1.6 || !p.onGround) return;
    this.x = this.px = p.x; this.y = this.py = p.y; this.vx = this.vy = 0; this.lost = 0; this.emit('land', { surface: this.surface, strength: .4 });
  }
  /** Rány soupeřů patří hrdinovi, ale kdo stojí v cestě, chytne taky. */
  #dodge() {
    for (const e of this.game.enemies) {
      const a = e.attack, box = e.hitbox; if (!box || e.team === this.team || this.dodged.has(a) || this.invulnT > 0 || !overlap(box, this.hurtbox)) continue;
      this.dodged.add(a); this.invulnT = .8; this.flash = 1; this.hp--; if (!this.attack) this.takePush(e.facing, [90, 0]); this.hurt?.(this.hp);
    }
  }
}

export const companion = {
  id: 'cech_druh', jmena: {}, hlasy: {}, vyska: Object.fromEntries(data.lide.map(p => [p.id, 42])),
  enter(w) {
    this.mate = null; const g = guildOf(w.run), m = g?.spolu && member(g, g.spolu); if (!m || w.today.sedi || w.id === 'kolbiste') return;            // do kruhu chodí hrdina sám
    const mate = this.mate = new Mate(w.game, m.id, m); this.art = new MemberArt(m.id); w.game.bodies.push(mate); w.add({ id: PROP, kind: m.id, x: mate.x, y: mate.y });
    mate.hurt = hp => { if (hp > 0) return w.say(m.id, H.druh_zasah[Math.floor(w.random() * H.druh_zasah.length)], 1.2); mate.out = true; mate.attack = null; mate.setState('free'); w.today.sedi = true; m.zranen = w.day + 2; m.nalada = Math.max(0, m.nalada - 4); w.say(m.id, H.druh_padl, 2.4); };
    if (!w.memo.rekl) { w.memo.rekl = true; this.greet = 1.4; }
  },
  update(w, dt) {
    const { mate } = this; if (!mate) return; const p = w.prop(PROP); if (p) { p.px = mate.x; p.py = mate.y; p.facing = mate.facing; p.anim = mate.anim; }
    if (this.greet > 0 && (this.greet -= dt) <= 0) w.say(mate.who, suited(PEOPLE[mate.who].venku, mate.who), 2.6);
  },
  tick(w) { const { mate } = this; if (mate && w.game.hitstop <= 0) this.art.tick(this.look(w), {}); },
  look(w) { const { mate } = this, v = mate.view(1); return { ...v, weapon: mate.out ? null : mate.weapon, fight: !mate.out && Boolean(mate.foe), hit: mate.attack?.hits ?? 1, power: 0, flinch: 0, landed: false }; },
  figure(easel, view, w) { const { mate } = this; if (!mate || view.kind !== mate.who) return false; this.art.paint(easel, this.look(w)); return true; },
  /** Jen počítá společná vítězství. Vítězství samo patří tomu, čí soupeř byl. */
  won(w) { const { mate } = this, g = guildOf(w.run), m = mate && !mate.out && g && member(g, mate.who); if (m) { m.spolu++; m.nalada = Math.min(100, m.nalada + 2); m.zkus += .5; m.uspechy.boj = (m.uspechy.boj ?? 0) + 1; } return false; },
  leave() { this.mate = null; },
};
