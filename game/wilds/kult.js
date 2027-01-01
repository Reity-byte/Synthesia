// Kult Nedoznělých: kdo venku v noci chodí za zvonem, Němá zvonice a čtyři Hlasy. Texty a čísla design/kult.json.
// Schopnosti Hlasů jsou v jádru (core/data/cult.js, core/src/enemy.js), kresba v art/cult.js.
import data from '../../design/kult.json' with { type: 'json' };
import { C } from '../../art/palette.js';
import { addMaterial, MATERIALS } from '../items/bag.js';
import { toughness } from './nestvury.js';
import { HALLS, DOORS, BELL } from './zvonice.js';

export const VOICES = ['uctar', 'bozena', 'vratislav', 'ludmila'];
const RAW = 3, S = { t: 0, hot: false, calm: 0, said: new Set(), bus: new Set(), gift: null, told: {} };
const kultOf = run => run.keep.kult ??= { hlasy: [], potkal: false, vi: false, osud: null };
const dark = m => m >= data.soumrak || m < 420;
/** Čím víckrát hrdina umřel, tím je zvon slyšet dál. */
export const scent = run => run.today.level < data.stopa.od_urovne && !run.deaths ? 0 : Math.min(data.stopa.strop, data.stopa.zaklad + data.stopa.za_smrt * run.deaths);
const beaten = (run, kind) => kultOf(run).hlasy.includes(kind);
const next = run => VOICES.find(k => !beaten(run, k));

function put(w, id, kind, x, range) {
  const e = w.enemy({ id, kind, x, range }); if (!e) return null; const q = toughness(w.game); e.hp = e.maxHp = Math.round(e.maxHp * q.hp); e.might = q.might; return e;
}
function listen(w) {
  const { bus } = w.game; if (S.bus.has(bus)) return; S.bus.add(bus); const say = (who, list, s = 2.4) => { if (w.story.playing) w.say(who, Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list, s); };
  const once = (key, text) => { if (S.told[key]) return; S.told[key] = true; w.story.later(.9, () => say('mysl', text, 3.6)); };
  bus.on('refuse', e => { if (e.why === 'svice') once('svice', data.rada.svice); if (e.why === 'kniha') once('kniha', data.rada.kniha); });
  bus.on('ledger.empty', () => say('uctar', data.hlasky.prazdno)); bus.on('ledger.pay', () => say('uctar', data.hlasky.splatka));
  bus.on('candles.out', () => say('bozena', data.hlasky.zhasla)); bus.on('candles.lit', () => say('bozena', data.hlasky.zapalit));
  bus.on('seal', e => say('mysl', data.zapomnel[e.skill], 2.2));
  bus.on('enemy.rewind', e => say('ludmila', data.hlasky.navrat[e.count - 1], 2.6)); bus.on('enemy.return', e => { say('ludmila', data.hlasky.pamet[e.by], 3); once('pamet', data.rada.pamet); });
}

export const kult = {
  id: 'kult', dialogy: data.dialogy, jmena: data.jmena, hlasy: { uctar: ['jira', .65], bozena: ['kvicala', .75], vratislav: ['vrana', .6], ludmila: ['hrdina', 1.15], nedoznela: ['hrdina', .5], nedoznely: ['vrana', .8], septac: ['kvicala', .9] },
  vyska: { uctar: 58, bozena: 74, vratislav: 58, ludmila: 52, nedoznela: 40, nedoznely: 46, septac: 48 },

  enter(w) {
    listen(w); S.hot = false; S.calm = 0; S.said.clear(); const k = kultOf(w.run);
    if (w.id === 'nema') {
      HALLS.forEach(([a, b], i) => {
        const kind = VOICES[i], free = beaten(w.run, kind); if (!free) put(w, `${kind}.nema`, kind, b - 150, [a + 12, b - 12]);
        if (free && k.osud === null) put(w, `nedoznely.nema-${i}`, w.random() < .5 ? 'nedoznely' : 'septac', (a + b) / 2, [a + 12, b - 12]);
      });
      put(w, 'nedoznely.nema-vchod', 'nedoznely', 430, [300, 560]);
      if (!next(w.run) && !k.osud) w.add({ id: 'nemy-zvon', kind: 'nemyzvon', x: BELL, text: data.zvon });
      return;
    }
    const night = dark(w.minutes) || w.place.dark; if (w.place.dul || w.place.patro || k.osud || !data.kde.includes(w.id) || !night || w.today.kult || w.random() > scent(w.run)) return;
    const [spot] = w.spots('nepratele').slice(-1); if (!spot) return; w.today.kult = true; const [a, b] = spot.range ?? [spot.x - 160, spot.x + 160];
    put(w, `nedoznely.${w.id}-noc`, 'nedoznely', Math.max(a + 20, spot.x - 40), [a, b]); put(w, `septac.${w.id}-noc`, 'septac', Math.min(b - 20, spot.x + 50), [a, b]);
  },
  leave(w) { if (S.hot) { S.hot = false; w.story.calm(); } },

  update(w, dt) {
    const { game } = w, p = game.player, mine = game.enemies.filter(e => e.system === 'kult');
    for (const e of mine) if (e.awake && !e.dead && !S.said.has(e.id) && data.pokrik[e.kind]) { S.said.add(e.id); const list = data.pokrik[e.kind]; w.say(e.kind, w.run.deaths && list.znovu ? list.znovu.replace('{n}', w.run.deaths) : list.poprve ?? list[Math.floor(w.random() * list.length)], 3); }
    if (w.id === 'nema') DOORS.forEach((x, i) => { if (!beaten(w.run, VOICES[i]) && p.x > x - 14) { p.x = x - 14; p.vx = Math.min(0, p.vx); if (!S.told[`dvere-${i}`]) { S.told[`dvere-${i}`] = true; w.say('mysl', data.zavreno, 2.6); } } });
    const fight = mine.some(e => e.awake && !e.dead); if (fight) { S.hot = true; S.calm = 0; } else if (S.hot && (S.calm += dt) > 3) { S.hot = false; w.story.calm(); }
  },
  tick() { S.t += 1 / 60; },

  use(w, prop) { if (prop.id === 'nemy-zvon') w.talk('kult.zvon'); },
  vars(w) { const k = kultOf(w.run); return { kult_potkal: k.potkal, kult_porazen: !next(w.run), kult_hlasu: k.hlasy.length, kult_osud: k.osud ?? '' }; },
  go(w, id) {
    const k = kultOf(w.run); if (id === '@kult_nechat') { w.story.free(); return true; }
    if (id !== '@kult_rozeznit' && id !== '@kult_vzit') return false;
    k.osud = id === '@kult_vzit' ? 'vzal' : 'rozeznel'; w.remove('nemy-zvon'); S.gift = 0; w.sound('hero.blessing'); w.game.camera.shake(.8);
    if (k.osud === 'rozeznel') { addMaterial(w.run, 'zvonek_svaty', 3); w.story.reward(data.xp.zvon); } else addMaterial(w.run, 'strep_proklety', 3);
    w.story.applyMods(); w.game.player.hp = w.game.player.maxHp = w.game.heroMods.maxHp; w.game.save(); w.story.free(); w.story.later(1.2, () => w.say('mysl', data.konec[k.osud], 5)); return true;
  },

  won(w, who) {
    const [kind] = who.split('.'); if (!(kind in data.xp) || kind === 'zvon') return false; const k = kultOf(w.run); if (kind === 'plamen') return true;
    w.story.reward(data.xp[kind]); const got = data.korist[kind].filter(([id, chance]) => MATERIALS[id] && w.random() < chance); for (const [id, , n] of got) addMaterial(w.run, id, n);
    if (got.length) w.story.later(.8, () => { w.sound('world.pickup'); w.say('mysl', got.map(([id, , n]) => `${MATERIALS[id].nazev}${n > 1 ? ` ${n}×` : ''}`).join(', '), 2.2); });
    if (!k.potkal) { k.potkal = k.vi = true; w.story.later(3.4, () => w.say('mysl', data.nalez, 5)); this.point(w); }
    if (VOICES.includes(kind) && !k.hlasy.includes(kind)) {
      k.hlasy.push(kind); for (const e of w.game.enemies) if (e.owner === who && !e.dead) e.setState('dead');
      w.game.bus.emit('hlas.padl', { kind, zbyva: VOICES.length - k.hlasy.length }); w.story.later(3.2, () => w.say('nedoznela', data.sepot[kind], 5));
      if (!next(w.run)) w.add({ id: 'nemy-zvon', kind: 'nemyzvon', x: BELL, text: data.zvon });
    }
    w.game.save(); return true;
  },
  /** Vchod do zvonice na papíře. */
  point(w) { w.mark({ id: 'nema', place: 'kruh', x: 620, label: data.znacka, icon: 'otaznik', known: true }); },

  figure(easel, v) {
    if (v.kind !== 'nemyzvon') return false; const x = easel.wx(v.x), y = v.y - 36, sw = Math.sin(S.t * .8) * 2;
    for (let r = 0; r < 3; r++) for (let a = 0; a < Math.PI * 2; a += .1) if (Math.sin(a * 6 + S.t * 2 + r) > .1) easel.put(x + Math.cos(a) * (18 + r * 9 + sw), y + Math.sin(a) * (15 + r * 7), r ? C.X1 : C.X2, RAW); return true;
  },
  paint(easel, w, layer) {
    if (layer === 'back') {
      if (w.id === 'kruh') stairs(easel, 620, Math.round(w.ground(620))); if (w.id === 'nema') DOORS.forEach((x, i) => { if (!beaten(w.run, VOICES[i])) curtain(easel, x, w.ground(x)); }); return; }
    const p = w.game.player;
    if (p.sealed) { const x = Math.round(easel.wx(p.x)), y = p.y - 52, k = p.sealed.t / p.sealed.of; for (let i = -14; i <= 14; i++) if (Math.abs(i) <= 14 * k) easel.put(x + i, y, C.B5, RAW); easel.disc(x - .5, y - 8, 8, C.P1, RAW); GLYPH[p.sealed.skill].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') easel.put(x - 4 + i, y - 11 + j, C.B4, RAW); })); for (let i = 0; i < 9; i++) easel.put(x - 4 + i, y - 3 - i, C.F2, RAW); }
    for (const e of w.game.enemies) if (e.system === 'kult' && e.debt && e.attack?.move.ledger) { const x = Math.round(easel.wx(e.x)), n = Math.min(16, Math.ceil(e.debt / 7)); for (let i = 0; i < n; i++) { const X = x - 15 + (i % 8) * 4, Y = e.y - 66 - Math.floor(i / 8) * 4; easel.box(X, Y, 3, 3, i & 1 ? C.F3 : C.F4, RAW); } }
    if (S.gift !== null && w.id === 'nema') { S.gift += 1 / 60; const r = S.gift * 170, x = easel.wx(BELL), y = w.ground(BELL) - 40; for (let q = 0; q < 4; q++) for (let a = 0; a < Math.PI * 2; a += .02) { const R = r - q * 22; if (R > 4 && Math.sin(a * 13 + q) > -.3) easel.put(x + Math.cos(a) * R, y + Math.sin(a) * R * .7, q & 1 ? C.X1 : C.X2, RAW); } if (S.gift > 3) S.gift = null; }
  },
  lights(w) { const L = []; for (const e of w.game.enemies) if (e.system === 'kult' && !e.dead) { if (e.kind === 'plamen') L.push({ x: e.x, y: e.y - 34, r: 52 + Math.sin(S.t * 11 + e.x) * 3 }); else if (e.kind === 'bozena') L.push({ x: e.x, y: e.y - 66, r: e.refuses ? 86 : 26 }); else L.push({ x: e.x, y: e.y - 28, r: 34, plain: true }); } return L; },
};
const GLYPH = { dodge: ['.......', '#..#...', '.#..#..', '..#..#.', '.#..#..', '#..#...', '.......'], heavy: ['.####..', '######.', '######.', '.####..', '..##...', '..##...', '..##...'], guard: ['#######', '#.....#', '#.....#', '#.....#', '.#...#.', '..#.#..', '...#...'], magic: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'] };
/** Závěs z hadrů, kterými byl umlčený zvon. Padne s Hlasem, který ho hlídá. */
function curtain(easel, X, y) { const x = Math.round(easel.wx(X)); if (x < -30 || x > 510) return; for (let i = -9; i <= 9; i++) { const f = Math.sin(i * 1.1), len = y - 34 - Math.abs(Math.sin(i * 2.3)) * 7 + Math.sin(S.t * 1.4 + i * .5) * 2; for (let j = 0; j < len; j++) easel.put(x + i, 32 + j, f > .5 ? C.B3 : f > -.3 ? C.B2 : C.P4, 2); } for (let j = 60; j < y - 50; j += 34) { easel.disc(x, j, 4, C.P2, 2); easel.disc(x, j, 2, C.X1, 2); } }
/** Schody pod překladem: stupně mizí ve tmě a zdola občas zasvítí svíčka. */
function stairs(easel, X, y) { const x = Math.round(easel.wx(X)); if (x < -40 || x > 520) return; for (let i = -19; i <= 19; i++) for (let j = 0; j < 34; j++) { const top = 34 - Math.max(0, Math.abs(i) - 12) * 2; if (j < top) easel.put(x + i, y - j, Math.abs(i) > 16 || j > top - 3 ? C.B2 : j > 26 ? C.P2 : C.P1, 2); } for (let n = 0; n < 5; n++) for (let i = -14 + n; i <= 14 - n; i++) { easel.put(x + i, y - 1 - n * 5, n < 2 ? C.B3 : n < 4 ? C.B1 : C.P3, 2); easel.put(x + i, y - 2 - n * 5, C.P2, 2); } if (Math.sin(S.t * 2.7) > -.6) { easel.put(x + 6, y - 27, C.F3, RAW); easel.put(x + 6, y - 28, C.F4, RAW); } }
