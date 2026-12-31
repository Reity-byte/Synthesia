// Zásahy, prach a jiskry. Tvar říká, co se stalo: klín = rána, svislá čára = kryt, prstenec = odražení, kříž = plný zásah.
// Jiskry a tvary jdou do vrstvy RAW (nesvítí se, v šeru nezhasnou), prach zůstává ve světle světa.
// Efekty si zároveň pamatují, koho rána zasáhla: touch(view) mu přidá bliknutí, třes, trhnutí a vlání.
import { C } from './palette.js';
import { auraOf } from './weapons.js';
import { PLATES } from './arena.js';
const { P1, P4, B1, B2, B3, B4, B5, W2, W3, W4, W5, F2, F3, F4, A2, A3, R2, R3, S3, S4, V4, A4, X1, X2 } = C;
const RAW = 3, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HEAD = { valcha: 40, jilek: 46, sidlo: 38, beta: 44, andela: 46, ladicka: 44, verej: 48, cvik: 52, kotva: 54, ozvena: 44, goblin: 34, prakac: 32, svetlonos: 44, cepnik: 46, kusnik: 44, sliz: 26, sliz_jantar: 26, slizek: 16, saman: 40, mura: 34, kostlivec: 42, rudozrout: 42, netopyr: 30, mimik: 32, havir: 46, pavouk: 28, golem: 52, ork: 52, bedlak: 32, krtek: 52, zvonik: 78, san: 56, baba: 62, obr: 70, kralovna: 58, nedoznely: 42, septac: 44, plamen: 30, uctar: 50, bozena: 58, vratislav: 50, ludmila: 46, hejkal: 72, vorar: 42, jiskra: 40, rytir: 46, klin: 44, sojka: 38, soudek: 42, mnisek: 42, udice: 36, lasicka: 38, cechy_rafa: 42, cechy_radim: 44, cechy_vesna: 36, cechy_kalina: 38, cechy_livie: 38, jira: 42, vrana: 36, zvon: 64, dummy: 48, starosta: 48 };
const HEAVY = new Set(['pestiKonec', 'pestiUskok', 'pestiOdveta', 'light3', 'heavy', 'slam', 'lopata', 'beran', 'srdce', 'rozmach', 'slet', 'haymaker', 'charge', 'uder_na_zvon', 'podmet', 'preskok', 'ohen', 'sek', 'stit', 'klani', 'vir', 'kotoul', 'lucerna', 'cep', 'placnuti', 'chramst', 'valeni', 'drapanec', 'hejkani', 'koreny', 'kruh', 'krystaly', 'jiskraPlna', 'ticho', 'krok', 'vybuch', 'klapnuti', 'krumpac', 'seskok', 'pest', 'dupnuti', 'balvan', 'rozcesti', 'smerovka', 'rozbeh', 'podkop', 'zaval', 'odbiti', 'ozvuk', 'umiracek', 'tesaky', 'ocas', 'plamen', 'zar', 'kloboucnice', 'podhoubi', 'ledopest', 'ledotres', 'rampouchy', 'zezlo', 'dosednuti', 'smola', 'zablesk', 'hul', 'strmhlav', 'vypad', 'klepadlo', 'prirazit', 'pruvan', 'pul', 'pulnoc', 'zakotvit', 'kyl', 'virnik', 'ozBlesk', 'ozSkok', 'ozLom', 'poklona', 'dozneni', 'septani', 'pocitadlo', 'kniha', 'zhasinadlo', 'vosk', 'plameny', 'celo', 'ruce', 'predevcirem', 'hodiny']);
const SPINS = new Set(['retez', 'vir', 'hvezda', 'ohen', 'kotoul', 'valeni', 'hejkani', 'rozbeh', 'plamen', 'pruvan', 'petlice', 'pulnoc', 'kyvadlo', 'virnik', 'vlec', 'ozKolo', 'ozBlesk', 'celo', 'kniha']);   // točí se nebo trvá: průběh se po zásahu nepřeskakuje

export class Effects {
  constructor(bus, easel) {
    this.easel = easel; easel.fx = this;           // postavy si sem chodí pro reakci na ránu
    this.force = 1;                                // 0..1 podle nastavení třesu a Klidného pohybu
    this.bits = []; this.marks = []; this.later = []; this.seen = new Map(); this.shake = 0; this.wet = false; this.clock = 0;
    const at = e => [e.x, e.y - easel.drop];
    const dust = (e, n, pow = 1) => { const [x, y] = at(e); for (let i = 0; i < n; i++) this.puff(x + rnd(-6, 6), y, rnd(-1, 1) * pow, -rnd(.1, .6) * pow, rnd(1, 2.4)); };
    /** Kam rána letí: od útočníka k zasaženému. */
    const way = e => { const a = this.seen.get(e.who), b = this.seen.get(e.target); return a ? Math.sign((b?.x ?? e.x) - a.x) || a.facing || 1 : e.dir ?? 1; };
    const react = (id, r) => { const s = this.seen.get(id); if (s) s.hit = { t: 0, white: true, power: .5, dir: 1, flinch: 1, ...r }; };

    const touching = e => { const a = this.seen.get(e.who); if (a) { a.landed = 8; const d = (this.seen.get(e.target)?.x ?? e.x) - a.x; a.reach = Math.abs(d); a.rear = d * a.facing < 0; } };   // útočník se v pauze opravdu dotýká

    bus.on('jump', e => { dust(e, 4); const v = this.seen.get(e.who); for (const d of [-1, 1]) this.puff(e.x + d * 4, e.y - easel.drop, d * 1.1 - (v?.vx ?? 0) / 200, -.1, 2); });
    bus.on('land', e => { const n = 2 + e.strength * 5 | 0; for (let i = 0; i < n; i++) for (const d of [-1, 1]) this.puff(e.x + d * rnd(3, 8), e.y - easel.drop, d * rnd(.5, 1.6) * (.6 + e.strength), -rnd(0, .4), rnd(1.4, 2.8)); });
    bus.on('step', e => { if (e.surface !== 'stone') dust(e, 1, .4); else if (this.wet) this.add(e.x, e.y - easel.drop, rnd(-.6, .6), -rnd(.6, 1.2), A3, 12, .1); });
    bus.on('dodge', e => { if (!e.air) dust(e, 6, 1.3); });
    bus.on('slam', e => { const [x0, y] = at(e), big = /^(obourucak|kladivo)Heavy/.test(e.move), x = x0 + (this.seen.get(e.who)?.facing ?? 1) * (big ? 34 : 0); this.ridge(x, y, big ? 15 : 9, big ? 4 : 3); this.mark('crack', x, y, 0, big ? 30 : 13, B5, B4, big ? 11 : 7); if (big) for (let i = 0; i < 16; i++) this.add(x, y - 2, rnd(-2.4, 2.4), -rnd(1.4, 4.6), i % 3 ? W3 : W5, rnd(26, 50), .17, i % 3 ? 1 : 2); });
    bus.on('plate.break', e => {                    // kus zbroje odletí a zazvoní o zem
      const [x, y] = at(e), c = PLATES[e.kind] ?? [B1, B2, B4, B5], Y = y - (HEAD[e.kind] ?? 44) * (e.left === 1 ? .85 : .6);
      this.mark('plate', x, Y, 1, 22, c[3], c[1], 9); this.mark('plate', x, Y, -1, 22, c[3], c[1], 9);
      for (let i = 0; i < 9; i++) this.add(x + rnd(-6, 6), Y + rnd(-5, 5), rnd(-2.6, 2.6), -rnd(1.6, 4.4), c[i % 4], rnd(50, 90), .17, i < 4 ? 4 : 2);
      for (let i = 0; i < 6; i++) this.spark(x, Y, rnd(-3, 3), -rnd(.6, 3), i & 1 ? B5 : F4, rnd(10, 18), .12);
    });
    bus.on('hit', e => {
      const [x, y] = at(e), dir = way(e), s = e.strength, onHero = e.target === 'hero' || this.seen.get(e.target)?.team === 'hero', heavy = HEAVY.has(e.move) || s > .75;
      touching(e);
      react(e.target, { power: s, dir, flinch: e.armored ? .25 : 1, white: !e.armored });
      if (e.armored) {                             // pancíř: rána se svezla zpátky
        this.mark('plate', x, y, dir, 9 + s * 5, B3, B2, 7);
        for (let i = 0; i < 5; i++) this.spark(x, y, -dir * rnd(1.4, 3.4), rnd(-1.3, .3), i & 1 ? B3 : W5, rnd(7, 13));
        return;
      }
      if (e.weapon && !onHero) return this.#cut(e, x, y, dir, s);
      const edge = onHero ? F2 : F4;
      if (e.critical) { this.mark('cross', x, y, dir, 21 + s * 10, B5, F3, 10); for (let i = 0; i < 9 + s * 6; i++) this.spark(x, y, dir * rnd(-.6, 2.6), -rnd(1.6, 4.2), i % 3 ? F4 : B5, rnd(14, 24), .16); }
      else if (heavy) { this.mark('fan', x, y, dir, 19 + s * 13, B5, edge, 9); for (let i = 0; i < 7 + s * 5; i++) this.spark(x, y, dir * rnd(1.6, 4.6), rnd(-1.8, .8), i % 3 ? edge : B5, rnd(9, 17)); this.kick(e.target, dir, 5); }
      else { this.mark('wedge', x, y, dir, 14 + s * 9, B5, edge, 7); for (let i = 0; i < 4; i++) this.spark(x, y, dir * rnd(1.4, 3.6), rnd(-1.4, .6), i & 1 ? edge : B5, rnd(7, 12)); }
      if (onHero) for (let i = 0; i < 3 + s * 5; i++) this.add(x, y, dir * rnd(.3, 2.2), -rnd(.4, 2.4), i & 1 ? R3 : R2, rnd(26, 44), .07, 1, 'lint');   // utržená vlákna, ne krev
    });
    bus.on('block', e => { touching(e); const [x, y] = at(e), dir = way(e), hx = this.seen.get(e.target)?.x ?? x; react(e.target, { power: .15, dir, flinch: 0, white: false }); this.mark('bar', hx - dir * 9, y, dir, 10, B5, B3, 7); for (let i = 0; i < 5; i++) this.spark(hx - dir * 9, y + rnd(-6, 6), -dir * rnd(.6, 2), rnd(-1.6, .4), i & 1 ? B4 : B3, rnd(6, 12)); this.kick(e.target, dir, 3); });
    bus.on('parry', e => { const [x, y] = at(e), dir = way(e); react(e.who, { power: .8, dir: -dir, flinch: 1 }); this.mark('ring', x, y, -dir, 30, B5, F4, 14); this.mark('glare', x, y, -dir, 26, B5, B4, 7); for (let i = 0; i < 12; i++) this.spark(x, y, -dir * rnd(.6, 4.4), rnd(-3, 1.2), i % 3 ? B5 : F4, rnd(10, 20)); });
    bus.on('perfectDodge', e => { const s = this.seen.get(e.target); if (s) s.perfect = 22; });
    bus.on('guardBreak', e => { touching(e); const [x, y] = at(e), dir = way(e); react(e.target, { power: 1, dir, flinch: 0 }); this.mark('fan', x, y, dir, 24, B5, F2, 11); this.mark('bar', x, y, dir, 15, F2, W5, 9); for (let i = 0; i < 14; i++) this.spark(x, y, rnd(-2.6, 2.6), -rnd(.4, 3.6), i & 1 ? F2 : W5, rnd(14, 26), .16); });
    bus.on('stagger', e => { if (e.cause !== 'wall') return; const y = e.y - easel.drop, s = this.seen.get(e.who), x = e.x + (s?.facing ?? 1) * 14; react(e.who, { power: 1, dir: -(s?.facing ?? 1), white: false }); this.mark('cross', x, y - 20, 1, 20, B5, W5, 9); for (let i = 0; i < 12; i++) this.add(x, y - rnd(6, 30), -(s?.facing ?? 1) * rnd(.4, 3), -rnd(.6, 3), i % 3 ? W4 : W2, rnd(22, 40), .14, 2); this.ridge(x, y, 5, 2.4); });
    bus.on('enemy.died', e => { const [x, y] = at(e); this.mark('cross', x, y - 20, 1, 34, B5, F4, 13); this.mark('ring', x, y - 20, 1, 38, B4, W5, 15); });
    // magie: jediné místo, kde smí svítit cizí zelená
    bus.on('cast.full', e => { const s = this.seen.get(e.who); if (s) this.mark('ring', s.x, s.y - 18, 1, 20, B5, X2, 10); });
    bus.on('cast', e => { const s = this.seen.get(e.who); if (!s) return; const big = e.form === 'full', x = s.x + s.facing * 15, y = s.y - 17; this.mark(big ? 'ring' : 'glare', x, y, s.facing, big ? 30 : 13, B5, X2, big ? 13 : 6); for (let i = 0; i < (big ? 18 : 6); i++) this.spark(x, y, -s.facing * rnd(.2, 2.6), rnd(-1.8, 1.2), i & 1 ? X2 : X1, rnd(10, 22)); });
    bus.on('bolt.end', e => { const y = e.y - easel.drop; this.mark('ring', e.x, y, 1, e.kind.endsWith('Plna') ? 26 : 13, X2, X1, 9); this.spray(e.x, y, 9, X2, 1.7); });
    bus.on('sigil.burst', e => { const [x, y] = at(e); if (e.kind === 'koreny') return this.ridge(x, y, 7, 2.4); for (let i = 0; i < 14; i++) this.spark(x + rnd(-20, 20), y, rnd(-.5, .5), -rnd(2, 5), i & 1 ? X2 : B5, rnd(12, 24), .1); });
    bus.on('ward.break', e => { const [x, y] = at(e); this.mark('ring', x, y - 14, 1, 34, B5, X2, 12); this.spray(x, y - 14, 16, X2, 2.4); });
    bus.on('spell.eat', e => { const y = e.y - easel.drop; this.mark('ring', e.x, y, 1, 10, X2, X1, 7); this.spray(e.x, y, 7, X1, 1.1); });
    bus.on('echo.burst', e => { const [x, y] = at(e); this.spray(x, y - 14, 18, X2, 2.6); });
    // rudy: co umí kov v čepeli a ve zbroji. Oheň stoupá, mráz padá, blesk láme čáru, výbuch trhá zem
    bus.on('ore', e => {
      const [x, y] = at(e), s = this.seen.get(e.who), h = (HEAD[s?.kind] ?? 40) * .5, up = () => y - rnd(4, h * 1.7);
      if (s && (e.kind === 'horeni' || e.kind === 'zazeh')) s.fire = 36; if (s && (e.kind === 'chlad' || e.kind === 'zmrazeni')) s.cold = 26;
      if (e.kind === 'horeni') for (let i = 0; i < 5; i++) this.add(x + rnd(-8, 8), up(), rnd(-.3, .3), -rnd(.5, 1.4), [F4, F3, F2][i % 3], rnd(12, 24), -.02, i % 2 + 1, 'ember');
      else if (e.kind === 'zazeh') for (let i = 0; i < 9; i++) this.add(x + rnd(-9, 9), up(), rnd(-1, 1), -rnd(.8, 2.4), [F4, F3, F2][i % 3], rnd(14, 26), -.01, i % 2 + 1, 'ember');
      else if (e.kind === 'chlad') for (let i = 0; i < 2; i++) this.add(x + rnd(-10, 10), up(), rnd(-.2, .2), rnd(.1, .4), i ? B5 : A4, rnd(18, 30), .005, 1, 'ember');
      else if (e.kind === 'zmrazeni') for (let i = 0; i < 9; i++) { const a = i * .7; this.spark(x + Math.cos(a) * 13, y - h + Math.sin(a) * h, -Math.cos(a) * .7, -Math.sin(a) * .7, i & 1 ? B5 : A3, rnd(9, 15), 0); }
      else if (e.kind === 'blesk') { this.mark('bolt', x, y - h, 1, 0, B5, A3, 10, { from: e.from, fromY: e.fromY - easel.drop - 18 }); for (let i = 0; i < 8; i++) this.spark(x, y - h, rnd(-3, 3), rnd(-3, 1), i & 1 ? A4 : B5, rnd(8, 15)); react(e.who, { power: .5, dir: Math.sign(x - e.from) || 1 }); }
      else if (e.kind === 'jiskra') for (let i = 0; i < 6; i++) this.spark(x, y - h, rnd(-2.4, 2.4), rnd(-2.4, .6), i & 1 ? A4 : B5, rnd(7, 12));
      else if (e.kind === 'ozvena') { this.mark('ring', x, y, 1, 17, B5, B4, 9); this.later.push({ t: 5, do: () => this.mark('ring', x, y, 1, 26, B4, B3, 10) }); }
      else if (e.kind === 'uskok') this.mark('glare', x, y, 1, 24, B5, B4, 7);
      else if (e.kind === 'vybuch') { this.mark('ring', x, y - 14, 1, 52, F4, F2, 13); this.ridge(x, y, 12, 3.4); for (let i = 0; i < 20; i++) this.add(x + rnd(-10, 10), y - rnd(4, 24), rnd(-3.6, 3.6), -rnd(1, 4.6), [F4, F3, F2][i % 3], rnd(20, 42), .15, i % 3 ? 2 : 3); }
      else if (e.kind === 'krev' || e.kind === 'mech') for (let i = 0; i < (e.kind === 'mech' ? 2 : 8); i++) this.add(x + rnd(-9, 9), y - rnd(2, 26), rnd(-.2, .2), -rnd(.4, 1), e.kind === 'mech' ? V4 : i & 1 ? S3 : F2, rnd(18, 32), -.004, e.kind === 'mech' ? 1 : 2, 'ember');
      else if (e.kind === 'hora') this.mark('ring', x, y - 14, 1, 24, S4, S3, 12);
      else if (e.kind === 'stit') { this.mark('ring', x, y - 14, 1, 30, S4, S3, 16); this.mark('bar', x, y - 14, 1, 18, S4, S3, 12); }
    });
    bus.on('burst', e => { const [x, y] = at(e); this.ridge(x, y, 11, 3.2); for (let i = 0; i < 18; i++) this.add(x + rnd(-14, 14), y - rnd(4, 18), rnd(-3, 3), -rnd(1.4, 5), i % 3 ? F3 : F4, rnd(26, 50), .17, i % 3 ? 2 : 3); });
    bus.on('blink', e => { const y = (e.y ?? 0) - easel.drop; for (const x of [e.from, e.to]) { this.mark('ring', x, y - 18, 1, 18, X2, X1, 10); this.spray(x, y - 18, 10, X2, 1.6); } });
    bus.on('enemy.rise', e => { const [x, y] = at(e); this.ridge(x, y, 6, 2); });
    bus.on('magic.empty', e => { const s = this.seen.get(e.who); if (s) this.spray(s.x + s.facing * 10, s.y - 16, 4, X1, .7); });
    bus.on('charge.full', e => { const s = this.seen.get(e.who); if (s) this.mark('ring', s.x - s.facing * 9, s.y - 19, 1, 13, B5, R3, 9); });
    bus.on('stone', e => { const [x, y] = at(e); this.ridge(x, y, 4, 1.8); for (let i = 0; i < 8; i++) this.add(x + rnd(-8, 8), y - 2, rnd(-1.4, 1.4), -rnd(1.6, 4.4), i % 3 ? W3 : W5, rnd(24, 44), .17, i % 3 ? 1 : 2); });
    bus.on('flash', e => { const y = e.y - easel.drop, d = Math.sign(e.to - e.from) || 1; for (let i = 0; i < 6; i++) this.puff(e.from + d * rnd(-4, 8), y, -d * rnd(.3, 1.6), -rnd(0, .5), rnd(1.4, 2.8)); if (!e.back) for (let i = 0; i < 4; i++) this.puff(e.to + d * rnd(-2, 6), y, d * rnd(.4, 1.8), -rnd(0, .5), rnd(1.2, 2.2)); });
    bus.on('reap', e => { const s = this.seen.get(e.who); if (!s) return; const f = s.facing; for (const id of e.targets) { const q = this.seen.get(id); if (!q) continue; const far = Math.abs(q.x - s.x); for (let i = 0; i < 7; i++) this.puff(q.x + f * rnd(-4, 6), q.y, f * rnd(.2, .9), -rnd(.1, .5), rnd(1.4, 2.8)); for (let i = 0; i < far; i += 5) this.spark(s.x + f * i, s.y - 9 + rnd(-2, 2), -f * rnd(1, 2.6), -rnd(0, .5), i % 2 ? B5 : W5, rnd(6, 12)); } });
    bus.on('swing', e => this.#swing(e));
    bus.on('coins', e => { const [x, y] = at(e); for (let i = 0; i < Math.min(9, e.amount); i++) this.add(x, y - 12, rnd(-1, 1), rnd(-3, -1.6), i % 3 ? F3 : F4, 50, .14, 2); });
  }
  /** Zásah zbraní: čepel nechá řez, hrot bod, sekera štěpiny, kladivo prstenec. Od epické výš v barvě aury. */
  #cut(e, x, y, dir, s) {
    const aura = auraOf(e.weapon), [, a1, a2, a3] = aura?.ramp ?? [0, W5, F4, B5], { druh } = e.weapon, big = HEAVY.has(e.move) || /Heavy|Slam|Odveta|Konec|Uskok/.test(e.move) || s > .75, r = 17 + s * 14 + (aura ? aura.tier * 2 : 0);
    const sparks = (n, pow, up = 1.4) => { for (let i = 0; i < n + (aura ? aura.tier * 2 : 0); i++) this.spark(x, y, dir * rnd(.6, pow), rnd(-up, .7), [a3, a2, a1][i % 3], rnd(8, 16)); };
    if (e.critical) this.mark('cross', x, y, dir, r + 4, a3, a2, 10);
    if (druh === 'kladivo') { this.mark('fan', x, y, dir, r + 6, a3, a2, 10); this.mark('ring', x, y, dir, 14 + s * 22, a3, a1, 11); sparks(9, 5, 3); this.kick(e.target, dir, 8); }
    else if (druh === 'kopi') { this.mark('wedge', x, y, dir, r * 1.35, a3, a2, 8); if (e.special) this.mark('ring', x, y, dir, 11, a3, a2, 8); sparks(4, 5, .8); }
    else {
      const tilt = { 1: .7, 2: -.75, 3: .55, 4: -.05, 5: .8 }[e.move.at(-1)] ?? (/Heavy|Konec/.test(e.move) ? -.35 : /Slam|Air/.test(e.move) ? 1.1 : .1), fat = { dyky: 2, katana: 2.4, mec: 3, sekera: 4.6, obourucak: 5, kosa: 3.6 }[druh] ?? 3;
      this.mark('slash', x, y, dir, r * (druh === 'katana' ? 1.5 : druh === 'dyky' ? .85 : 1.2), a3, a2, druh === 'katana' && big ? 13 : 9, { tilt: druh === 'dyky' ? rnd(-1, 1) : tilt, fat });
      if (druh === 'dyky' && e.special) this.mark('slash', x, y, dir, r * .8, a3, a1, 8, { tilt: rnd(-1.4, 1.4), fat: 1.6 });
      if (druh === 'sekera') for (let i = 0; i < 6; i++) this.add(x, y, dir * rnd(.4, 2.8), -rnd(.8, 3), i % 2 ? a2 : W4, rnd(18, 32), .15, 2);
      sparks(big ? 9 : 4, big ? 5 : 3.6);
    }
    if (big) this.kick(e.target, dir, 5);
    if (aura && (big || aura.tier > 2)) for (let i = 0; i < 4 + aura.tier * 3; i++) this.add(x + rnd(-9, 9), y + rnd(-9, 12), rnd(-.4, .4), -rnd(.4, 1.7), [a1, a2, a3][i % 3], rnd(18, 38), -.01, i % 4 ? 1 : 2, 'ember');
  }
  /** Rána, která zasáhne i svět: hlína, jiskry o zem, vlna prachu. */
  #swing(e) {
    const s = this.seen.get(e.who); if (!s) return;
    const f = s.facing, x = s.x, y = s.y;
    if (s.team === 'hero') { if ((['heavy', 'light3', 'dashLight'].includes(e.move) || /(Dash|3|4|5|Heavy|Konec|Uskok)$/.test(e.move)) && s.onGround) for (let i = 0; i < 4; i++) this.puff(x - f * rnd(6, 12), y, -f * rnd(.4, 1.6), -rnd(.1, .5), rnd(1.4, 2.6)); return; }
    if (e.move === 'lopata') for (let i = 0; i < 13; i++) this.add(x + f * rnd(0, 22), y - 1, f * rnd(.6, 2.6), -rnd(1.4, 4), i % 3 ? W4 : W2, rnd(24, 40), .16, i % 3 ? 1 : 2);
    if (e.move === 'rozmach') for (let i = 0; i < 12; i++) this.spark(x + f * rnd(-20, 50), y - 3, f * rnd(1.4, 3.6), -rnd(.2, 1.4), i & 1 ? F4 : F3, rnd(8, 16), .1);
    if (e.move === 'srdce') this.later.push({ t: 4, do: () => { const X = x + f * 47; this.ridge(X, y, 11, 3.6); this.mark('crack', X, y, 0, 20, B5, W5, 10); for (let i = 0; i < 18; i++) this.add(X, y - 2, rnd(-2.6, 2.6), -rnd(1.4, 4.8), i % 3 ? W3 : W5, rnd(30, 54), .17, i % 3 ? 2 : 1); } });
    if (e.move === 'uder_na_zvon') { this.mark('ring', x + f * 12, y - 100, 1, 46, F4, W5, 20); this.later.push({ t: 5, do: () => this.mark('ring', x + f * 12, y - 100, 1, 34, W5, W4, 18) }); }
    if (e.move === 'podmet') for (let i = 0; i < 14; i++) this.puff(x + f * rnd(-20, 58), y, f * rnd(.5, 2.4), -rnd(.1, .7), rnd(1.4, 3));
    if (e.move === 'bodnuti' || e.move === 'stit') for (let i = 0; i < 5; i++) this.puff(x - f * rnd(6, 14), y, -f * rnd(.4, 1.6), -rnd(0, .4), rnd(1.4, 2.4));
    if (e.move === 'sek') this.later.push({ t: 4, do: () => { const X = x + f * 46; this.mark('crack', X, y, 0, 13, B5, W5, 8); for (let i = 0; i < 10; i++) this.add(X, y - 2, rnd(-1.8, 1.8), -rnd(1, 3.4), i % 3 ? W3 : W5, rnd(22, 40), .17, i % 3 ? 1 : 2); } });
    if (e.move === 'ohen') for (let i = 0; i < 26; i++) this.add(x + f * rnd(20, 66), y - rnd(12, 34), f * rnd(.4, 2), -rnd(.3, 1.6), [F4, F3, F2][i % 3], rnd(16, 40), -.01, 1, 'spark');
    if (e.move === 'cep' || e.move === 'mlaceni') { const X = x + f * 46; if (e.move === 'cep') this.later.push({ t: 5, do: () => { this.ridge(X, y, 7, 2.6); this.mark('crack', X, y, 0, 15, B5, W5, 8); } }); else for (let i = 0; i < 5; i++) this.puff(X - f * rnd(0, 26), y, f * rnd(.4, 1.6), -rnd(.1, .6), rnd(1.2, 2.4)); }
    if (e.move === 'hejkani') for (let i = 0; i < 26; i++) this.add(x + f * rnd(14, 90), y - rnd(2, 56), f * rnd(2, 5), rnd(-.9, .5), i % 3 ? W4 : B4, rnd(16, 34), .03, i % 4 ? 1 : 2);
    if (e.move === 'krystaly' || e.move === 'koreny') this.ridge(x + f * 16, y, 8, 3);
    if (e.move === 'klepadlo' || e.move === 'pul' || e.move === 'ozSkok') this.later.push({ t: 5, do: () => { const X = x + f * (e.move === 'pul' ? 56 : 40); this.mark('crack', X, y, 0, 14, B5, W5, 8); for (let i = 0; i < 8; i++) this.add(X, y - 2, rnd(-1.8, 1.8), -rnd(1, 3.2), i % 3 ? W4 : W5, rnd(20, 36), .17); } });
    if (e.move === 'zakotvit') this.later.push({ t: 4, do: () => { const X = x + f * 34; this.ridge(X, y, 14, 4); this.mark('crack', X, y, 0, 28, B5, B4, 11); for (let i = 0; i < 16; i++) this.add(X, y - 2, rnd(-2.6, 2.6), -rnd(1.4, 4.8), i % 3 ? B1 : W5, rnd(28, 50), .17, i % 3 ? 2 : 1); } });
    if (e.move === 'kyvadlo' || e.move === 'petlice' || e.move === 'virnik') for (let i = 0; i < 12; i++) this.puff(x + rnd(-50, 50), y, rnd(-1.6, 1.6), -rnd(.1, .7), rnd(1.4, 3));
    if (['prirazit', 'kyl', 'ctvrt', 'ozLom', 'ozBlesk'].includes(e.move)) for (let i = 0; i < 6; i++) this.puff(x - f * rnd(6, 14), y, -f * rnd(.4, 1.8), -rnd(0, .4), rnd(1.4, 2.6));
    if (e.move === 'kopanec') for (let i = 0; i < 4; i++) this.puff(x - f * 6, y, -f * rnd(.3, 1.2), 0, 2);
  }

  /** Jak postava vypadá teď: krátké bílé bliknutí, slábnoucí třes a trhnutí po ráně. Plochu zásahu to neposouvá. */
  touch(v) {
    if (!v.id) return v;
    let s = this.seen.get(v.id); if (!s) this.seen.set(v.id, s = { sway: 0, swing: 0, hit: null, perfect: 0, x: v.x });
    if (Math.abs(v.x - s.x) > 80) s.hit = null;
    if (s.facing && s.facing !== v.facing) { s.sway *= -1; s.swing *= -1; }
    Object.assign(s, { x: v.x, y: v.y, vx: v.vx, vy: v.vy, facing: v.facing, team: v.team, kind: v.kind, anim: v.anim, phase: v.phase, onGround: v.onGround, stamp: this.clock });
    const h = s.hit, out = { ...v, flash: 0, sway: s.sway, flinch: 0, perfect: s.perfect > 0, landed: s.landed > 0 };
    // Útočník v pauze stojí v póze dotyku, ne v nápřahu. Zobrazený průběh se pak už nevrací.
    if (v.phase !== 'active') { s.floor = 0; s.turn = null; } else if (v.anim === 'retez') {   // řetěz se točí: otáčka se srovná tak, aby srdce bylo při prvním dotyku u hrdiny
      if (s.landed > 0) { s.turn ??= (s.rear ? .35 : .1) - v.progress; out.reach = s.reach; } out.progress = Math.max(0, v.progress + (s.turn ?? 0));   // za zády = o půl otáčky dál
    } else { if (s.landed > 0 && v.team === 'foe' && !SPINS.has(v.anim)) s.floor = .6; out.progress = Math.max(v.progress, s.floor || 0); }
    if (h) {
      out.flash = h.white && h.t < 2 ? 1 : 0;
      const k = Math.max(0, 1 - h.t / (6 + h.power * 5)), push = (h.t >> 1 & 1 ? -1 : 1) * Math.round((1 + h.power * 2) * k * this.force);
      if (v.onGround) out.x += push; else out.y += push;
      out.flinch = h.flinch * (1 - Math.min(1, h.t / 16)) ** 1.5; out.behind = h.dir === v.facing;
    }
    return out;
  }
  /** Je hrdina v boji? Podle toho drží pěsti nahoře. */
  get fighting() { for (const s of this.seen.values()) if (s.team === 'foe' && s.kind !== 'dummy' && s.anim !== 'dead' && this.clock - s.stamp < 20) return true; return false; }

  add(x, y, vx, vy, c, life, g = .1, size = 1, kind = 'bit') { if (this.bits.length < 240) this.bits.push({ x, y, vx, vy, c, life, full: life, g, size, kind }); }
  spark(x, y, vx, vy, c, life, g = .07) { this.add(x, y, vx, vy, c, life, g, 1, 'spark'); }
  puff(x, y, vx, vy, r) { if (this.wet) { for (let i = 0; i < r; i++) this.add(x, y, vx * rnd(.6, 1.6), vy - rnd(.6, 1.5), A3, rnd(9, 17), .12); } else this.add(x, y, vx, vy, Math.random() < .5 ? W4 : W5, rnd(14, 24), -.012, r, 'puff'); }
  /** Hřbet prachu na obě strany. */
  ridge(x, y, n, pow) { for (let i = 0; i < n; i++) for (const d of [-1, 1]) this.puff(x + d * rnd(2, 9), y, d * rnd(.4, 1) * pow, -rnd(0, .7), rnd(1.6, 3.6)); }
  kick(id, dir, n) { const s = this.seen.get(id); if (s?.onGround) for (let i = 0; i < n; i++) this.puff(s.x + dir * rnd(2, 8), s.y, dir * rnd(.6, 1.8), -rnd(0, .4), rnd(1.4, 2.6)); }
  spray(x, y, n, c, pow) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.add(x, y, Math.cos(a) * pow * rnd(.4, 1), Math.sin(a) * pow * rnd(.4, 1) - .4, c, rnd(8, 20), .08, i % 3 ? 1 : 2); } }
  mark(kind, x, y, dir, r, c, edge, life, more) { this.marks.push({ ...more, kind, x, y, dir, r, c, edge, life, age: 0, seed: Math.random() * 99 | 0 }); }
  clear() { this.bits.length = this.marks.length = this.later.length = 0; this.seen.clear(); }

  tick() {
    this.clock++;
    const flat = this.easel.ground + 5, { floorAt } = this.easel;
    for (const b of this.bits) {
      const floor = floorAt ? Math.max(floorAt(b.x), b.floor ?? 0) + 5 : flat;
      b.x += b.vx; b.y += b.vy; b.vy += b.g; b.life--;
      if (b.kind === 'puff') { b.vx *= .9; b.vy *= .92; continue; }
      if (b.kind === 'lint') { b.vx = b.vx * .94 + Math.sin(b.life * .3) * .06; b.vy = Math.min(b.vy, .7); }
      b.vx *= .97; if (b.y > floor && b.g > 0) { b.y = floor; b.vy *= -.3; b.vx *= .6; }
    }
    this.bits = this.bits.filter(b => b.life > 0);
    for (const m of this.marks) m.age++; this.marks = this.marks.filter(m => m.age < m.life);
    for (const l of this.later) if (--l.t <= 0) l.do(); this.later = this.later.filter(l => l.t > 0);
    for (const [id, s] of this.seen) {
      if (this.clock - s.stamp > 60) { this.seen.delete(id); continue; }
      if (s.hit && ++s.hit.t > 20) s.hit = null; if (s.perfect > 0) s.perfect--; if (s.fire > 0) s.fire--; if (s.cold > 0) s.cold--; if (s.landed > 0) s.landed--;
      s.swing += (clamp(s.vx * s.facing / -24, -8, 8) - s.sway) * .16; s.swing *= .78; s.sway += s.swing;   // látka dobíhá za tělem
      if (['beran', 'klani', 'kotoul', 'valeni', 'pruvan'].includes(s.anim) && s.phase === 'active' && this.clock % 3 === 0) this.puff(s.x - s.facing * 12, s.y, -s.facing * rnd(.4, 1.4), -rnd(0, .5), rnd(2, 3.4));
      if (s.anim === 'charge' && s.team === 'hero' && this.clock % 4 === 0) { const a = rnd(0, 6.28); this.add(s.x - s.facing * 9 + Math.cos(a) * 17, s.y - 19 + Math.sin(a) * 17, -Math.cos(a) * 1.9, -Math.sin(a) * 1.9, this.clock % 8 ? B4 : R3, 8, 0, 1, 'spark'); }
    }
  }

  paint(easel) {
    for (const b of this.bits) {
      const x = easel.wx(b.x);
      if (b.kind === 'puff') easel.disc(x, b.y - 1, Math.round(b.size * Math.min(1, b.life / b.full * 1.5)), b.life / b.full > .5 ? b.c : W4);
      else if (b.kind === 'spark') easel.seg(x, b.y, x - b.vx * 1.6, b.y - b.vy * 1.6, b.c, RAW);
      else if (b.kind === 'lint') easel.seg(x, b.y, x + Math.sin(b.life * .4) * 2, b.y + 1, b.c, RAW);
      else easel.box(x, b.y, b.size, b.size, b.c, b.kind === 'ember' ? RAW : undefined);
    }
    for (const m of this.marks) this.#mark(easel, m);
    for (const s of this.seen.values()) if (this.clock - s.stamp < 3) { if (s.fire > 0) this.#flames(easel, s); if (s.cold > 0) this.#frost(easel, s); }
    for (const s of this.seen.values()) if (s.anim === 'stagger' && s.team === 'foe' && this.clock - s.stamp < 3) {   // otřesený: teď do něj
      const top = s.y - (HEAD[s.kind] ?? 40);
      for (let i = 0; i < 3; i++) { const a = this.clock * .09 + i * 2.094, x = Math.round(easel.wx(s.x) + Math.cos(a) * 13), y = Math.round(top + Math.sin(a) * 4), c = Math.sin(a) > 0 ? F4 : W5; easel.box(x - 1, y, 3, 1, c, RAW); easel.box(x, y - 1, 1, 3, c, RAW); }
    }
  }
  /** Plameny drží na postavě: u nohou, na zádech a na rameni. Poslední chvíli se scvrknou. */
  #flames(easel, s) {
    const t = this.clock * .32, small = Math.min(1, s.fire / 12), top = HEAD[s.kind] ?? 40;
    for (const [dx, up, size, k] of [[-9, 0, 11, 0], [-3, 0, 8, 1.9], [5, 0, 12, 3.1], [10, 0, 7, 4.4], [-8, .42, 9, 2.6], [7, .55, 8, .8], [-2, .78, 7, 5.2]]) {
      const X = easel.wx(s.x) + dx * -s.facing, Y = s.y - top * up, h = Math.round(size * small * (1 + Math.sin(t + k) * .28));
      for (let j = 0; j < h; j++) { const u = j / h, w = (1 - u) * 3.2 * Math.min(1, .5 + u * 2), sway = Math.sin(t * 1.3 + k + u * 2.4) * u * 2.6; for (let i = -Math.round(w); i <= w; i++) easel.put(X + sway + i, Y - j, Math.abs(i) > w - 1 || u > .72 ? F2 : u < .4 && Math.abs(i) < w - 1.6 ? F4 : F3, RAW); }
    }
  }
  /** Led kolem nohou a jinovatka na ramenou. */
  #frost(easel, s) {
    const small = Math.min(1, s.cold / 8), top = HEAD[s.kind] ?? 40, x = easel.wx(s.x);
    for (const [dx, size, lean] of [[-12, 8, -.35], [-7, 13, -.15], [-1, 7, .05], [5, 14, .12], [11, 9, .4]]) { const h = Math.round(size * small); for (let j = 0; j < h; j++) { const w = (1 - j / h) * 2.4; for (let i = -Math.round(w); i <= w; i++) easel.put(x + dx + lean * j + i, s.y - j, i < 0 ? B5 : i > w - 1 ? A2 : A4, RAW); } }
    for (let i = 0; i < 7; i++) easel.box(x - 9 + i * 3, s.y - top * (.62 + (i * 5 % 4) * .05), 2, 1, i & 1 ? B5 : A4, RAW);
  }
  /** Tvar se počítá pro každý pixel: u = ve směru rány, w = napříč. */
  #mark(easel, m) {
    const k = m.age / m.life, X = Math.round(easel.wx(m.x)), Y = Math.round(m.y), R = Math.ceil(m.r * 1.15) + 2, r = m.r, grow = 1 - (1 - Math.min(1, m.age / 2.5)) ** 2;
    if (m.kind === 'bolt') { // lomená čára od jednoho k druhému, každé dva snímky jinudy
      const x0 = easel.wx(m.from), n = Math.max(3, Math.round(Math.hypot(X - x0, Y - m.fromY) / 11)); let a = [x0, m.fromY];
      for (let i = 1; i <= n; i++) { const j = i === n ? 0 : 1, b = [x0 + (X - x0) * i / n + j * (((m.seed + i * 37 + (m.age >> 1) * 53) % 11) - 5), m.fromY + (Y - m.fromY) * i / n + j * (((m.seed + i * 71 + (m.age >> 1) * 29) % 15) - 7)]; if (k < .75 || i % 2) { easel.seg(...a, ...b, m.edge, RAW); easel.seg(a[0], a[1] + 1, b[0], b[1] + 1, k < .5 ? m.c : m.edge, RAW); } a = b; }
      return;
    }
    if (m.kind === 'slash') { // tenká čočka přes celé tělo: roste ve směru řezu, pak se od začátku ztrácí
      const co = Math.cos(m.tilt), si = Math.sin(m.tilt), head = -1 + 2 * grow, tail = -1 + 2.1 * Math.max(0, k - .3) / .7;
      for (const pass of [0, 1]) for (let u = tail * r; u <= head * r; u += .6) { const a = u / r, h = m.fat * (1 - a * a) * (1 - k * .8), H = pass ? h * .5 : h + .8; for (let w = -H; w <= H; w += .6) easel.put(X + (u * co - w * si) * (m.dir || 1), Y + u * si + w * co, pass ? m.c : m.edge, RAW); }
      return;
    }
    // klíny: hrot vepředu, tělo se odzadu uklidí. Nejdřív všechny obrysy, pak výplně.
    const blades = { wedge: [[-.12, 1.15, 4.4, -3]], fan: [-2, -1, 0, 1, 2].map(n => [n * .5 - .12 + (m.seed % 5 - 2) * .04, [.7, 1, 1.2, .8, .95][n + 2], n ? 3 : 5, -5]), cross: [-.7, .7, Math.PI - .7, Math.PI + .7].map(a => [a, 1, 4.2, 0]) }[m.kind];
    if (blades) {
      for (const pass of [0, 1]) for (const [ang, size, fat, back] of blades) {
        const co = Math.cos(ang), si = Math.sin(ang), len = r * size, end = len * (.45 + .55 * grow), from = Math.max(0, k * 1.05 - .12);
        for (let u = from * end; u <= end; u += .7) {
          const a = u / end, h = fat * (1 - k * .75) * Math.min(1, (a - k * 1.05 + .12) * 5) * (1 - a) ** .7, H = pass ? h : h + 1;
          for (let w = -H; w <= H; w += .7) easel.put(X + (back + u * co - w * si) * (m.dir || 1), Y + u * si + w * co, pass ? Math.abs(w) < h * .55 ? m.c : m.edge : P1, RAW);
        }
      }
      if (m.kind === 'wedge' && k < .3) easel.box(X, Y - 7, 1, 15, m.c, RAW);
      if (m.kind === 'cross' && k < .35) easel.disc(X, Y, Math.round(r * .2), m.c, RAW);
      return;
    }
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = i * (m.dir || 1), q = Math.hypot(i, j); let c = 0;
      if (m.kind === 'plate') { const d = Math.hypot(u - 7, j); c = Math.abs(d - r * .8) < 1.5 * (1 - k) && u < 3 && Math.abs(j) < r * .75 ? (j < 0 ? m.c : m.edge) : 0; }
      else if (m.kind === 'bar') { const h = r * (.6 + .6 * grow), t = 2.6 * (1 - k) * (1 - (j / h) ** 2); c = Math.abs(j) < h && Math.abs(i) < t ? (Math.abs(i) < t * .5 ? m.c : m.edge) : 0; }
      else if (m.kind === 'ring') { const R1 = r * (1 - (1 - k) ** 2.4), d = Math.abs(q - R1), a = Math.atan2(j, i); c = d < 2.6 * (1 - k) && (k < .45 || Math.sin(a * 7 + m.seed) > k * 2 - 1.5) ? (d < 1.2 * (1 - k) ? m.c : m.edge) : 0; }
      else if (m.kind === 'glare') c = Math.abs(j) < 1.6 * (1 - Math.abs(i) / r) * (1 - k * .6) && Math.abs(i) < r * grow ? m.c : 0;
      else if (m.kind === 'crack') c = j <= 1 && j > -3 && Math.abs(i) < r * 1.1 * grow && Math.abs(j + 1) < 2.4 * (1 - Math.abs(i) / (r * 1.15)) * (1 - k) ? (j > -1 ? m.c : m.edge) : 0;
      if (c) easel.put(X + i, Y + j, c, RAW);
    }
  }
}
