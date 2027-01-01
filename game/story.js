// Průběh první části podle design/01-prvni-cast.md. Neví nic o kreslení: říká jen, co se děje.
// Poloha v příběhu je v run.today.flags, takže ji smrt vrátí na ráno a uložení ji zachová.
import data from '../design/prvni-cast.json' with { type: 'json' };
import { Enemy } from '../core/src/enemy.js';
import { parseLevel } from '../core/src/level.js';
import { learn } from '../core/src/save.js';
import mesto from '../design/mestecko.json' with { type: 'json' };
import { alley, town, yard, HOME, NIGHT_START } from './levels.js';
import { TownLife, fill } from './town-life.js';
import * as work from './work/index.js';
import { SYSTEMS } from './wilds/systems.js';
import { bindGear, openSatchel, wearGear } from './items/index.js';
import { Wilds } from './wilds/index.js';
import { wildLevel } from './wilds/levels.js';
import { Ambush } from './work/ambush.js';
import { CHALLENGERS, Challenge } from './challenge.js';
import vyzvy from '../design/vyzvy.json' with { type: 'json' };
import vycvik from '../design/vycvik.json' with { type: 'json' };
import { bodyOfRun, grow, roomFor } from './work/drill.js';
import { trainVars } from './work/training.js';
import vydelky from '../design/vydelky.json' with { type: 'json' };
import { gainXp, heroMods, nickname } from './growth.js';
import { giftOf, rollGift } from './gifts/index.js';
import { wearGifts } from './gifts/deeds.js';
import { ASKING, Waking } from './gifts/waking.js';
import { Watch } from './endings/index.js';
import { remark } from './remarks.js';
import { Tutorial } from './tutorial.js';
import { YARD } from './scenes/yard.js';

const NODES = { ...data.dialogy, ...mesto.dialogy, ...vyzvy.dialogy, ...vycvik.dialogy, ...Object.fromEntries(Object.entries(vydelky.dialogy).filter(([id]) => id.startsWith('lapka.'))) };
for (const s of SYSTEMS) Object.assign(NODES, s.dialogy);
Object.assign(NODES, ASKING);
const say = id => data.dialogy[id].radky[0].text;
const CLOCK = { cesta: 540, tutorial: 600, jira: 720, koryto: 870, vrana: 960, zvon: 1110, osud: 1200, konec: 1275 };
const SIDE = { jira: ['jira', 706, -1, 'idle'], vrana: ['vrana', 318, 1, 'idle'] };   // poražení postávají u provazů a koukají

/**
 * ui: rozhraní z ui/, sound(name, options): zvuk, hooks: { fade(fn), crowd(nálada), end(konec) }
 */
export class Story {
  constructor({ game, ui, sound = () => {}, music = () => {}, hooks, random = Math.random }) {
    this.random = random;                                    // los darů; testy si ho drží pevný
    Object.assign(this, { game, ui, sound, music, hooks, tutorial: null, barkState: null, sitting: false, timers: [], talking: null, seen: new Set(), quiet: 0, activity: null });
    this.life = new TownLife(this, mesto); this.ambush = new Ambush(this); this.challenge = new Challenge(this); this.wilds = new Wilds(this); this.waking = new Waking(this); this.finale = new Watch(this);
    const on = (name, fn) => game.bus.on(name, fn); bindGear(game);
    on('zone.enter', () => this.#enterRing());
    on('mluv', e => this.#talkTo(e.prop));
    on('koryto', () => this.#wash());
    on('enemy.died', e => this.#won(e));
    on('enemy.phase', e => { if (e.who === 'zvon') { this.bark('zvon', say('zvon.faze2'), 3.2); this.sound('bell.cracked'); } });
    on('hit', e => this.#hit(e));
    on('cast', e => { if (e.word) this.bark('hrdina', e.word, .9); });     // celé kouzlo je slovo, a slova se říkají nahlas
    on('telegraph', e => { if (e.who === 'jira' && !this.barkState && Math.random() < .3) this.bark('jira', 'Pardon!', 1.1); });
    on('bell.fall', () => { this.flags.zvonem = true; });
    on('level.loaded', () => { this.ambush.reset(); this.challenge.reset(); });
    on('misto', e => this.#place(e.prop));
    on('cesta', e => this.#travel(e.prop));
    on('studna', () => { this.#wash(); this.life.touched('studna'); });
    on('vyveska', () => this.playing && this.talk(this.life.board()));
    on('player.knockedOut', e => this.#knockedOut(e.by));
    on('player.died', () => {                         // den už je vrácený na ráno, proto se ptá na soupeře, ne na příznaky
      if (game.enemies.some(e => e.kind === 'zvon')) { learn(this.run, 'zabil_zvon'); if (game.outcome !== 'wiped') game.store.save(this.run); }
      this.#clear();
    });
    on('return.begin', () => { const inTown = this.flags.stage === 'mesto'; game.loadLevel(inTown ? this.#homeDef() : alley()); this.sitting = !inTown; ui.show('returning', { ...this.#returns(), first: this.run.deaths === 1 }); });
    on('return.end', () => { this.#hold(); this.applyMods(); });
    on('run.wiped', () => { this.#clear(); ui.show('returning', { returnsLeft: 0, over: true }); });
  }
  get run() { return this.game.run; }
  get flags() { return this.run?.today.flags; }
  get inYard() { return this.game.level.id.startsWith('ohrada'); }
  get inTown() { return this.game.level.id === 'mestecko'; }
  /** První kroky v uličce: dokud hrdina nepopojde, svítí, čím se chodí. */
  get firstSteps() { return this.flags?.stage === 'cesta' && this.game.level.id === 'ulicka' && this.playing && !this.run.deaths && this.game.player.x < 190; }
  get playing() { return this.game.mode === 'play' && this.ui.screen === 'hud' && !this.game.locked; }
  #returns() { const left = this.game.hud().returnsLeft; return { returnsLeft: left }; }

  // --- začátek, pokračování ------------------------------------------------

  begin(difficulty, look) {
    this.#clear(); this.game.loadLevel(alley());
    this.game.newRun(difficulty);
    if (look) this.run.keep.look = look;
    rollGift(this.run, this.random); this.game.save();
    this.applyMods(); this.#wake();
  }
  resume() {
    this.#clear();
    const { stage } = this.flags;
    if (stage === 'konec') { this.game.continueRun(); return this.nextMorning('ohrada'); }   // první část skončila, hraje se dál ránem
    delete this.flags.vyzva_boj;                     // rozdělaný souboj s vyzyvatelem začne znovu
    if (stage === 'mesto') { this.game.loadLevel(this.wilds.resumeLevel() ?? this.#homeDef()); this.game.continueRun(); this.applyMods(); this.wilds.sync(); return this.#hud(); }
    if (!stage || stage === 'cesta') this.game.loadLevel(alley()); else this.game.loadLevel(this.#yardDef(), { wake: stage !== 'tutorial' });
    this.game.continueRun();
    if (stage && stage !== 'cesta' && stage !== 'tutorial') this.game.loadWorld({ wake: true });
    this.applyMods();
    if (!stage) return this.#wake();
    this.#hud();
    if (stage === 'tutorial') this.#startTutorial();
    if (stage === 'osud') { this.#hold(); this.later(.6, () => this.talk('zvon.porazka')); }
  }
  /** Ráno v louži: poprvé celé, po návratu jen vzpomínka. */
  #wake() {
    this.sitting = true; this.#hold();
    const known = this.run.deaths > 0 && this.run.keep.wish;
    this.ui.show('hud');
    this.later(known ? .3 : 1.4, () => this.talk(known ? 'ulicka.navrat' : this.run.keep.wish ? `ulicka.chytil.${this.run.keep.wish}` : 'ulicka.probuzeni'));
  }
  returned() {
    if (this.flags.stage !== 'mesto') return this.#wake();
    this.#hud(); this.later(.6, () => this.bark('hrdina', this.finale.returnLine() ?? 'Tohle ráno už znám.', 2.4));
  }

  // --- rozhovory -----------------------------------------------------------

  vars() {
    const f = this.flags, knows = id => this.run.knowledge.includes(id);
    return { navraty: this.run.deaths, prani: this.run.keep.wish, grose: this.run.today.coins, zabil_zvon: knows('zabil_zvon') ? 1 : 0,
      ...this.life.vars(), ...this.ambush.vars(), ...this.challenge.vars(), ...trainVars(this.game), ...this.waking.vars(), ...this.wilds.vars(),
      jira_porazen: knows('jira_porazen'), vrana_vyresena: knows('vrana_vyresena'), dohoda_splnena: Boolean(f.dohoda_splnena) };
  }
  talk(start) {
    this.#hold(); this.barkState = null; this.anchors ??= {};
    this.talking = start;
    this.hooks.anchors(this.anchors);
    this.ui.show('talk', { nodes: fill(NODES, this.run, { ...this.ambush.vars(), ...this.wilds.numbers() }), start, vars: this.vars(), at: this.anchors });
  }
  /** ui:choice nastaví příznak z dat, např. "dohoda=true" nebo "sazka=min(grose,10)". */
  chose({ set }) {
    if (!set) return;
    const [key, value] = set.split('=');
    if (key === 'sazka') { this.flags.sazka = Math.min(this.run.today.coins, data.grose.sazka_max); this.run.today.coins -= this.flags.sazka; this.sound('world.coin.spend'); }
    else this.flags[key] = value === 'true' ? true : value;
  }
  /** Kam rozhovor pokračuje. */
  go(id) {
    this.talking = null;
    const f = this.flags;
    if (id?.startsWith('@lapka_')) return this.ambush.go(id);
    if (id?.startsWith('@vyzva_')) return this.challenge.go(id);
    if (id?.startsWith('@dar_')) return this.waking.go(id);
    if (id?.[0] === '@' && this.wilds.end(id)) return;
    switch (id) {
      case '@volba_prani': this.music.level?.(1); this.sound('world.item.float'); return this.ui.show('wish');
      case '@odchod_do_ohrady': this.#stage('cesta'); this.sitting = false; return this.#hud();
      case '@tutorial': return this.#toYard('tutorial');
      case '@tut_1': this.#hud(); return this.#startTutorial();
      case '@souboj_jira': f.xpTut ??= (this.reward(data.xp.tutorial), true); return this.inYard ? (this.#stage('jira'), this.#swapLevel(), this.#hud(), this.#nearRing()) : this.#toYard('jira');
      case '@predscena_zvon': return this.#toYard('zvon');
      case '@boj': case '@boss': this.#hud(); return this.#fight();
      case '@odmena_jira': this.reward(data.xp.jira); this.#stage('koryto'); this.#swapLevel(); return this.#hud();
      case '@koryto': return this.#hud();
      case '@souboj_vrana': this.#stage('vrana'); return this.#hud();
      case '@odmena_vrana': this.#payBet(); this.reward(data.xp.vrana); return this.#bossEnters();
      case '@odmena_dohoda': this.run.today.coins += data.grose.dohoda; this.sound('world.coin.gain'); return this.#bossEnters();
      case '@volny_pohyb': f.odklad = true; this.game.save(); return this.#hud();
      case '@konec_casti': return this.#finish();
      case '@klika': return this.#open('klika');
      case '@spat_ohrada': return this.nextMorning('ohrada');
      case '@spat_nocleh': if (this.run.today.coins < mesto.nocleh) return this.#hud(); this.run.today.coins -= mesto.nocleh; this.sound('world.coin.spend'); return this.nextMorning('nocleh');
      default: return this.#hud();
    }
  }
  wished(id) {
    this.run.keep.wish = id; this.game.save(); this.music.level?.(0);
    this.ui.show('hud'); this.later(.5, () => this.talk(`ulicka.chytil.${id}`));
  }
  bark(who, text, seconds = 2.2) { this.barkState = { who, text, left: seconds }; }

  // --- výcvik --------------------------------------------------------------

  #startTutorial() {
    this.tutorial?.stop();
    this.tutorial = new Tutorial({ game: this.game, bark: (who, text) => this.bark(who, text), done: () => { this.tutorial = null; this.talk('tut.konec'); } });
  }
  skipTutorial() {
    if (!this.tutorial) return;
    this.tutorial.stop(); this.tutorial = null;
    this.flags.tutorial = 'preskocen'; this.bark('dura', say('brana.preskocit'));
    this.go('@souboj_jira');
  }

  // --- Ohrada --------------------------------------------------------------

  #yardDef() {
    if (this.flags.stage === 'mesto') return yard({ town: true, rest: [...this.run.today.minutes < 1020 ? [SIDE.jira, SIDE.vrana] : [], ...this.flags.zvon_osud === 'spojenec' ? [['zvon', this.flags.vyzva === 'ceka' ? 752 : HOME.zvon, -1, 'idle']] : [], ...this.challenge.people()] });
    const { stage, armed } = this.flags;
    const foe = { tutorial: 'jira', jira: 'jira', koryto: 'vrana', vrana: 'vrana', zvon: 'zvon' }[stage] ?? null;
    return yard({ foe, armed: Boolean(armed) && armed === foe, tutorial: stage === 'tutorial', cvrcek: ['koryto', 'vrana'].includes(stage) && !this.flags.cvrcek,
      rest: stage === 'osud' ? [['zvon', 560, -1, 'stagger']] : [...['koryto', 'vrana', 'zvon', 'konec'].includes(stage) && this.run.knowledge.includes('jira_porazen') ? [SIDE.jira] : [],
        ...['zvon', 'konec'].includes(stage) && this.run.knowledge.includes('vrana_vyresena') ? [SIDE.vrana] : []] });
  }
  #toYard(stage) {
    this.#hold();
    this.hooks.fade(() => {
      this.#stage(stage);
      this.game.loadLevel(this.#yardDef(), { wake: stage !== 'tutorial' });
      this.applyMods(); this.#hud(); this.sound('world.gate.open');
      if (stage === 'tutorial') this.later(.5, () => this.talk('tut.start'));
      if (stage === 'zvon') { this.#hold(); this.later(.8, () => this.#bossArrives()); }
    });
  }
  /** Vymění rozložení Ohrady, ale hrdinu nechá stát, kde je. */
  #swapLevel() {
    const { game } = this, level = parseLevel(this.#yardDef());
    game.level = level;
    const before = game.props;
    game.props = level.entities.filter(e => !['enemy', 'player', 'bell'].includes(e.type)).map(e => ({ ...e }));
    for (const p of game.props) {              // kdo má stát jinde, dojde tam po svých
      if (!['jira', 'vrana', 'zvon', ...CHALLENGERS].includes(p.id)) continue;
      const from = before.find(b => b.id === p.id)?.px ?? 800;
      if (Math.abs(from - p.px) < 2) continue;
      Object.assign(p, { goal: p.px, px: from, rest: p.anim ?? 'idle', look: p.facing, anim: 'walk', stride: 0 });
    }
  }
  #fight() {
    const { game, flags } = this, foe = { jira: 'jira', koryto: 'vrana', vrana: 'vrana', zvon: 'zvon' }[flags.stage];
    if (!foe || game.enemies.some(e => e.kind === foe)) return;
    const from = game.props.find(p => p.kind === foe);
    if (flags.stage === 'koryto') this.#stage('vrana');
    flags.armed = foe; flags.trefy = 0;
    this.#swapLevel();
    const enemy = new Enemy(game, { id: foe, kind: foe, zone: 'ring', px: from?.px ?? HOME[foe], py: YARD.ground });
    enemy.home = HOME[foe];
    if (foe === 'zvon' && this.warned) enemy.warning = { extra: .15, attacks: 3 };
    game.enemies.push(enemy); game.actors = [game.player, ...game.enemies];
    this.sound('world.gate.shut'); this.hooks.crowd(foe === 'zvon' ? 'napeti' : 'jasot');
    game.save();
    const said = foe === 'jira' && !this.run.deaths && remark(this.run.keep.look);
    if (said) this.later(1.6, () => { if (!this.barkState) this.bark('dav', said, 2.6); });
  }
  #enterRing() {
    if (!this.playing) return;
    const { stage, armed } = this.flags;
    if (this.tutorial || armed || this.settling) return;
    if (stage === 'jira') this.talk('jira.pred');
  }
  /** Po výcviku už může stát v kruhu; pak se vstup do něj sám neohlásí. */
  #nearRing() { if (this.game.player.x > YARD.ring[0]) this.later(.2, () => this.#enterRing()); }
  #talkTo(id) {
    if (!this.playing || this.settling) return;
    if (this.flags.stage === 'mesto') return this.talk(this.challenge.talkOf(id) ?? this.wilds.talkOf(id) ?? this.life.talkOf(id));
    if (id === 'dura' && !this.inYard) return this.#gate();
    if (id === 'cvrcek') return this.#offer();
    if (id === 'jira') return this.talk('jira.pred');
    if (id === 'vrana') return this.talk('vrana.pred');
    if (id === 'zvon') return this.talk('zvon.pred');
  }
  #gate() { this.seen.add('brana'); this.talk('brana.dura'); }
  #offer() { this.flags.cvrcek = true; this.talk('cvrcek.nabidka'); }
  #wash() {
    const p = this.game.player;
    p.hp = p.maxHp; this.sound('world.trough', { x: p.x });
    this.game.save();
  }

  // --- městečko ------------------------------------------------------------

  /** Kde hrdina spal, tam začíná ráno a tam ho vrátí i smrt. */
  #homeDef() { const at = this.flags.spal === 'ctvrt' && this.flags.spal_kde; return at ? wildLevel(at.place, { x: at.x }) : this.#townDef(); }
  /** Prospí noc ve velkém městě. */
  sleepAt(place, x) { this.flags.spal_kde = { place, x }; this.nextMorning('ctvrt'); }
  #townDef() { return town({ start: NIGHT_START[this.flags.spal], minutes: this.run.today.minutes }); }
  /** Prospí noc. where = kde: podle toho ráno začne den a tam ho vrátí i smrt. */
  nextMorning(where) {
    this.#hold();
    this.hooks.fade(() => {
      const { flags, game } = this; this.timers = []; this.talking = null;
      if (flags.stage !== 'mesto') { this.barkState = null; delete flags.armed; delete flags.zvonem; }
      Object.assign(flags, { stage: 'mesto', spal: where, noc: undefined }); delete flags.vyzva_boj; delete flags.venek;
      this.seen.clear(); this.life.reset(); this.hooks.crowd('klid');
      const before = bodyOfRun(this.run), grown = grow(this.run);
      game.run.today.minutes = 420; game.loadLevel(this.#homeDef()); game.sleep(); for (const s of SYSTEMS) s.rano?.(this.run, this);
      this.applyMods(); game.player.hp = game.player.maxHp; game.save(); this.#hud();
      if (grown) this.#stretch(before, grown);
    });
  }
  /** Ráno po výcviku: tělo se před očima protáhne do nové podoby. */
  #stretch(before, grown) {
    this.growing = { before, t: 0 };
    const { rano } = vycvik, full = (grown.svaly && !roomFor(this.run, 'klada')) || (grown.vyska && !roomFor(this.run, 'hrazda')), lines = rano[full ? 'strop' : grown.svaly && grown.vyska ? 'oboje' : grown.svaly ? 'svaly' : 'vyska'];
    this.later(1.1, () => { this.sound('hero.hint'); this.bark('hrdina', lines[this.run.today.day % lines.length], 3); });
  }
  /** Natrénovaná podoba pro kresbu: { vyska, svaly }. */
  get body() {
    const now = bodyOfRun(this.run), g = this.growing; if (!g || !this.run) return now;
    const k = Math.max(0, Math.min(1, (g.t - .9) / .9)), e = k * k * (3 - 2 * k); return { vyska: g.before.vyska + (now.vyska - g.before.vyska) * e, svaly: g.before.svaly + (now.svaly - g.before.svaly) * e };
  }
  #travel(id) {
    if (!this.playing) return;
    this.#hold(); this.sound('world.gate.open');
    this.hooks.fade(() => { this.game.loadLevel(id === 'ohrada' ? this.#yardDef() : town({ minutes: this.run.today.minutes })); this.barkState = null; this.applyMods(); this.#hud(); this.game.save(); });
  }
  /** Kovárna a herna: když je co dělat, otevře se činnost z game/work, jinak jen řeč u dveří. */
  #place(id) {
    if (!this.playing) return;
    const { place, kind } = this.game.props.find(p => p.id === id);
    if (work.isOpen?.(place, this.#context()) === false) return this.talk(this.life.talkOf(kind));       // zbytečně nezhasínat
    this.#open(place, kind);
  }
  #context() { return { game: this.game, ui: this.ui, story: this, sound: this.sound, music: this.music, stage: this.hooks.stage?.(), done: () => this.#leave() }; }
  /** Zatmí a otevře místo; kind = kdo odpoví, když místo nic neumí. */
  #open(place, kind) {
    this.#hud();
    this.#hold(); this.barkState = null;
    this.hooks.fade(() => {
      this.activity = work.openPlace(place, this.#context()) || null;
      if (this.activity) this.activity.where = place;          // podle toho hraje zvuk místa
      else this.talk(this.life.talkOf(kind));
    });
  }
  /** Činnost, kterou otevřel systém venku. now = obraz už je zatmělý, hrdina přichází rovnou dovnitř. */
  openActivity(activity, now = false) { this.#hold(); this.barkState = null; const open = () => { this.activity = activity; activity.done ??= () => this.#leave(); }; now ? open() : this.hooks.fade(open); }
  /** Batoh jde otevřít všude, kde se zrovna nebojuje a nemluví. bagFree platí i se zavřenýma očima, v pauze. */
  get canOpenBag() { return this.playing && this.bagFree; }
  get bagFree() { return !this.game.locked && !this.activity && !this.sitting && !this.tutorial && !this.flags.vyzva_boj && !this.game.nearestFoe(); }
  openBag() {
    if (!this.canOpenBag) return this.sound('ui.deny');
    this.#hold(); this.barkState = null; this.activity = openSatchel({ game: this.game, ui: this.ui, sound: this.sound, apply: () => this.applyMods(), done: () => { this.dropActivity(); this.#hud(); } });
  }
  #leave() { this.hooks.fade(() => { this.dropActivity(); this.applyMods(); this.#hud(); this.game.save(); }); }
  /** Zahodí rozdělanou činnost: konec, smrt, menu, načtení. */
  dropActivity() { const a = this.activity; this.activity = null; a?.close?.(); }

  // --- souboje -------------------------------------------------------------

  #hit(e) {
    if (e.target === 'hero') { if (e.who === 'zvon' || e.move === 'uder_na_zvon') this.flags.zvon_trefil = true; }
    else { this.quiet = 0; if (e.target === 'vrana') this.flags.trefy = (this.flags.trefy ?? 0) + 1; }
  }
  #won({ who, by }) {
    if (this.wilds.won(who, by) || this.ambush.won(who) || this.challenge.won(who)) return;
    if (!['jira', 'vrana', 'zvon'].includes(who)) return;
    const f = this.flags;
    this.hooks.crowd('jasot'); delete f.armed; this.settling = true;       // než poražený promluví, nikdo nevyzývá znovu
    const at = this.game.enemies.find(e => e.id === who);
    if (who === 'jira') learn(this.run, 'jira_porazen');
    if (who === 'vrana') { learn(this.run, 'vrana_vyresena'); f.vrana_vyhra = true; }
    if (who === 'zvon') { f.zvon_porazen = true; this.#stage('osud'); this.reward(data.xp.zvon, 2.2); }
    this.later(1.5, () => {
      this.settling = false; this.#hold(); this.#clearFoe(who);
      this.game.props.push({ type: 'npc', id: who, kind: who, px: at.x, py: YARD.ground, facing: Math.sign(this.game.player.x - at.x) || -1, anim: 'stagger' });
      this.talk(who === 'jira' ? 'jira.vyhra' : who === 'zvon' ? 'zvon.porazka' : f.dohoda ? 'vrana.podraz' : 'vrana.vyhra');
    });
  }
  #clearFoe(id) {
    const { game } = this;
    game.enemies = game.enemies.filter(e => e.id !== id); game.actors = [game.player, ...game.enemies];
    game.props = game.props.filter(p => p.id !== id);
  }
  #knockedOut(by) {
    const dragged = this.wilds.lost(by);
    if (dragged) { this.barkState = null; this.timers = []; this.game.level = dragged.level; this.afterKo = dragged.talk; return; }
    const robbed = this.ambush.lost(by);
    if (robbed) { this.barkState = null; this.timers = []; this.game.level = parseLevel(town({ start: robbed.at, minutes: this.run.today.minutes })); this.afterKo = robbed.talk; return; }
    const beaten = this.challenge.lost(by);
    if (beaten) { this.barkState = null; this.timers = []; this.game.level = parseLevel(this.#yardDef()); this.afterKo = beaten; return; }
    const f = this.flags, soldOut = by === 'vrana' && f.dohoda && (f.trefy ?? 0) >= 3;
    this.barkState = null; this.timers = [];
    if (by === 'vrana' && f.sazka) f.sazka = 0;
    if (soldOut) { f.dohoda_splnena = true; f.stage = 'zvon'; delete f.armed; learn(this.run, 'vrana_vyresena'); this.run.today.defeated.push('vrana'); }
    this.run.today.minutes = Math.min(1070, this.run.today.minutes + 45);
    this.game.level = parseLevel(soldOut ? yard({ rest: [SIDE.jira, SIDE.vrana] }) : this.#yardDef());
    this.afterKo = soldOut ? 'vrana.lehl' : `${by}.ko`;
  }
  #payBet() { const f = this.flags; if (!f.sazka) return; this.run.today.coins += f.sazka * 3; f.sazka = 0; this.sound('world.coin.gain'); }

  #bossEnters() {
    this.#stage('zvon'); this.#hold(); this.ui.show('hud'); this.hooks.crowd('klid');
    const { player } = this.game; player.hp = player.maxHp;      // Vrána bere víc sil než dřív, Zvon tím nesmí ztěžknout
    this.later(1, () => this.#bossArrives());
  }
  /** Zvon jde pomalu od svého domu a srdce za ním ryje rýhu. */
  #bossArrives() {
    this.#hold(); this.#swapLevel();
    const zvon = this.game.props.find(p => p.id === 'zvon'), p = this.game.player;
    Object.assign(zvon, { px: 800, anim: 'walk', stride: 0, goal: HOME.zvon, rest: 'idle', look: -1, done: () => this.talk('zvon.pred') });
    if (p.x > 500) p.facing = 1;
    this.music.boss?.(); this.sound('world.gate.open', { x: 760 });
  }

  // --- odměny a konec ------------------------------------------------------

  reward(xp, delay = .6) {
    const up = gainXp(this.run, Math.round(xp * (data.xp.nasobek ?? 1) * (this.game.heroMods.xp ?? 1)));      // jediné místo, kudy zkušenosti přicházejí
    if (!up) return;
    this.applyMods(); this.game.player.hp = this.game.player.maxHp = this.game.heroMods.maxHp;
    this.game.save();
    this.later(delay, () => this.hooks.levelUp(this.run.today.level, giftOf(this.run)));
  }
  applyMods() {
    Object.assign(this.game.heroMods, heroMods(this.run)); wearGear(this.game); wearGifts(this.game);
    const p = this.game.player; p.maxHp = this.game.heroMods.maxHp; p.hp = Math.min(p.hp, p.maxHp);
    if (this.run.today.hp === null) p.hp = p.maxHp;
    if (p.magic && !p.manaKnown) { p.manaKnown = true; p.mana = Math.min(p.magic.max, this.run.today.mana ?? p.magic.max); }   // cestou se uzly nerozvážou
  }
  #finish() {
    const f = this.flags;
    if (f.zvon_osud === 'okraden') this.run.today.coins += data.grose.zvon_okraden;
    if (f.zvon_osud === 'vyhnan') f.dluh = data.grose.dluh_ohrady;
    this.#stage('konec'); this.#hud(); this.hooks.crowd('jasot');
    this.bark('dav', `${nickname(this.run)}! ${nickname(this.run)}!`, 3);
    this.later(3.4, () => { this.#hold(); this.hooks.fade(() => { this.#swapLevel(); this.hooks.end({ name: nickname(this.run), fate: f.zvon_osud, coins: this.run.today.coins, level: this.run.today.level }); }); });
  }

  // --- čas a drobnosti -----------------------------------------------------

  #stage(name) {
    this.flags.stage = name;
    this.run.today.minutes = Math.max(this.run.today.minutes, CLOCK[name] ?? 0);
    this.game.save();
  }
  #hud() { this.release?.(); this.release = null; this.sitting = false; if (this.ui.screen !== 'hud') this.ui.show('hud'); }
  #hold() { if (!this.game.locked) this.release = this.game.lockControl(); }
  #clear() { this.growing = null; this.waking?.reset(); this.finale?.reset(); this.timers = []; this.settling = false; this.tutorial?.stop(); this.tutorial = null; this.barkState = null; this.afterKo = null; this.talking = null; this.seen.clear(); this.warned = false; this.dropActivity(); this.life?.reset(); this.ambush?.reset(); this.challenge?.reset(); this.release?.(); this.release = null; }
  /** Pro lapky na mostě: vzít a vrátit ovládání, vrátit hudbu místa. */
  hold() { this.#hold(); }
  free() { this.#hud(); }
  calm() { this.hooks.place?.(); }
  /** Pro vyzyvatele: přestavět Ohradu a dojít do ní. */
  restage() { this.#swapLevel(); }
  travel(id) { this.#travel(id); }
  /** Za kolik sekund se něco stane. */
  later(seconds, fn) { this.timers.push({ left: seconds, fn }); }

  update(dt) {
    const { game } = this;
    if (game.mode === 'paused' || !this.run) return;
    if (this.growing && (this.growing.t += dt) > 2) this.growing = null;
    if (this.barkState && (this.barkState.left -= dt) <= 0) this.barkState = null;
    if (game.mode === 'play' && this.afterKo) { const id = this.afterKo; this.afterKo = null; this.applyMods(); game.player.hp = game.player.maxHp; this.talk(id); }
    for (const t of [...this.timers]) if ((t.left -= dt) <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }
    this.wilds.sync(); this.#walkers(dt);
    if (!this.playing) return;
    if (this.waking.update(dt) || this.finale.update(dt)) return;
    if (this.wilds.place) return this.wilds.update(dt);
    this.wilds.follow();
    this.tutorial?.update(dt);
    if (this.inTown) { this.ambush.update(dt); if (!this.ambush.busy) { this.life.update(dt); this.challenge.update(dt); } return; }
    this.inYard ? this.#yardLife(dt) : this.#alleyLife();
  }
  #walkers(dt) {
    for (const p of this.game.props) if (p.goal !== undefined) {
      const dir = Math.sign(p.goal - p.px), go = Math.min((p.speed ?? 46) * dt, Math.abs(p.goal - p.px));
      p.px += dir * go; p.stride += go; p.facing = dir || p.facing;
      if (Math.abs(p.goal - p.px) < .5) { const { done } = p; delete p.goal; p.anim = p.rest; p.facing = p.look; done?.(); }
    }
  }
  #once(id, near, fn) { if (near && !this.seen.has(id)) { this.seen.add(id); fn(); } }
  #alleyLife() {
    const { x } = this.game.player;
    this.#once('kybl', x > 418 && x < 480, () => { this.hooks.bucket(); this.sound('world.bucket', { x: 452 }); });
    this.#once('drb1', x > 770, () => { this.bark('okno', 'Zvon zas někoho odnes.', 2); this.later(2.1, () => this.bark('okno', 'Po svejch?', 1.3)); this.later(3.5, () => this.bark('okno', 'V dece.', 1.6)); });
    this.#once('brana', x > 985, () => this.#gate());
  }
  #yardLife(dt) {
    const { stage } = this.flags, { player: p } = this.game;
    if (stage === 'mesto' && !this.flags.vyzva_boj) return this.challenge.update(dt);
    if (this.tutorial && p.x > 350) return this.skipTutorial();
    if (stage === 'koryto') {
      this.#once('pst', p.x < 420 && !this.flags.cvrcek, () => { this.bark('cvrcek', 'Pst. {Mokrej|Mokrá}. Pojď sem.', 3); });
      this.#once('nabidka', Math.abs(p.x - YARD.cvrcek.x) < 26 && !this.flags.cvrcek && this.seen.has('pst'), () => this.#offer());
    }
    if (stage === 'vrana' && !this.flags.armed && !this.settling && Math.abs(p.x - HOME.vrana) < 130) return this.talk('vrana.pred');
    // Diváci: nuda, když se nic neděje, napětí a jásot podle posledních vteřin.
    const fighting = this.game.enemies.some(e => e.awake && !e.dead && !e.def.passive);
    if (!fighting) return this.hooks.crowd(this.flags.zvon_porazen ? 'jasot' : 'klid');
    this.quiet += dt;
    this.hooks.crowd(this.game.combo >= 3 ? 'jasot' : this.quiet > 6 ? 'nuda' : 'napeti');
    if (this.quiet > 9 && !this.game.bodies.some(b => b.kind === 'repa')) {
      this.quiet = 5; this.sound('crowd.boo');
      this.game.throwAt({ x: Math.max(YARD.ring[0], Math.min(YARD.ring[1], p.x + (p.x > 480 ? -190 : 190))), y: 150, damage: 0, kind: 'repa' });
    }
  }
}
