// Connects the core's event bus (isekai/core, README section 3) and the UI's `emit` to sounds.
// Nothing here touches the game state; it only listens.
import { SFX } from './sfx.js';

// Which music a fight brings, by the kind of opponent: [track, level].
const FIGHT = {
  jira: ['ohrada', 2], brawler: ['ohrada', 2], vorar: ['ohrada', 2], vrana: ['ohrada', 3], jiskra: ['ohrada', 3], rytir: ['ohrada', 3], zvon: ['zvon', 1],
  klin: ['most', 2], sojka: ['most', 3], lasicka: ['most', 3],
  verej: ['zapas', 1], cvik: ['zapas', 2], kotva: ['zapas', 3], ozvena: ['zapas', 4], povest: ['zapas', 4], kdozvoni: ['kult', 2], brus: ['zapas', 4],
  zrizenec: ['zapas', 1], meric: ['zapas', 1], stehovak: ['zapas', 2], olovnice: ['zapas', 4],
  soudek: ['jama', 1], udice: ['jama', 2], mnisek: ['jama', 3],
  goblin: ['lov', 1], prakac: ['lov', 1], saman: ['lov', 1], cepnik: ['lov', 2], kusnik: ['lov', 2],
  sliz: ['lov', 3], sliz_jantar: ['lov', 3], rudozrout: ['lov', 3], mura: ['lov', 3], kostlivec: ['lov', 3],
  svetlonos: ['svetlonos', 1], hejkal: ['hejkal', 1], kanec: ['lov', 3],
  netopyr: ['lov', 1], bedlak: ['lov', 1], mimik: ['lov', 3], havir: ['lov', 3], pavouk: ['lov', 3], golem: ['lov', 3], ork: ['lov', 3],
  krtek: ['strazce', 1], baba: ['strazce', 1], obr: ['strazce', 1], kralovna: ['strazce', 2], zvonik: ['strazce', 2], san: ['strazce', 2],
  nedoznely: ['kult', 1], septac: ['kult', 1], uctar: ['kult', 2], bozena: ['kult', 2], vratislav: ['kult', 2], ludmila: ['kult', 2],
  valcha: ['ohrada', 2], beta: ['ohrada', 2], andela: ['ohrada', 2], jilek: ['ohrada', 3], sidlo: ['ohrada', 3], // teachers: a sparring match, nobody's life is at stake
};
/** Pitch of a human voice. Creatures have sounds of their own below. */
const VOICE = { jira: 0.88, brawler: 1, vrana: 1.55, zvon: 0.74, klin: 0.8, sojka: 1.35, vorar: 0.95, jiskra: 1.45, rytir: 0.8, verej: 1.15, cvik: 1.05, kotva: 0.62, ozvena: 1.4, povest: 1.2, kdozvoni: 0.9, olovnice: 0.9, zrizenec: 1, meric: 1.3, stehovak: 0.78, cepnik: 0.82, kusnik: 1.05, soudek: 0.75, udice: 1.3, mnisek: 1.15, lasicka: 1.5, valcha: 1.25, jilek: 0.92, sidlo: 1.2, beta: 1.1, andela: 1.35, brus: 0.9 };
/** Creatures: [pitch, alert, attack, hurt, death]. */
const goblin = (pitch, attack = 'mon.goblin.attack') => [pitch, 'mon.goblin.alert', attack, 'mon.goblin.hurt', 'mon.goblin.die'];
const sliz = (pitch) => [pitch, 'mon.sliz.wind', 'mon.sliz.wind', 'mon.sliz.hurt', 'mon.sliz.die'];
const kult = (pitch) => [pitch, 'mon.kult', 'mon.kult', 'mon.nedoznely', 'mon.kult'];
const CREATURE = {
  goblin: goblin(1), prakac: goblin(1.18), saman: goblin(0.85, 'mon.saman.attack'), sliz: sliz(1), slizek: sliz(1.45), sliz_jantar: sliz(0.65),
  rudozrout: [1, 'mon.kamen.attack', 'mon.kamen.attack', 'mon.kamen.hurt', 'mon.kamen.die'],
  hejkal: [1, 'mon.hejkal.call', 'mon.hejkal.breath', 'mon.hejkal.hurt', 'mon.hejkal.die'],
  svetlonos: [1, 'mon.lucerna.wind', 'mon.lucerna.wind', 'mon.lucerna.hurt', 'mon.lucerna.die'],
  mura: [1, 'mon.mura.fly', 'mon.mura.fly', 'mon.mura.hurt', 'mon.mura.dust'],
  netopyr: [1, 'mon.netopyr', 'mon.netopyr', 'mon.netopyr', 'mon.netopyr'], bedlak: [1, 'mon.bedlak', 'mon.bedlak', 'mon.bedlak', 'mon.bedlak'],
  mimik: [1, 'mon.mimik', 'mon.mimik', 'mon.mimik', 'dul.truhla'], ork: [1, 'mon.ork', 'mon.ork', 'mon.ork', 'mon.ork'],
  havir: [1, 'mon.havir', 'mon.havir', 'mon.kamen.hurt', 'mon.kamen.die'], pavouk: [1, 'mon.pavouk', 'mon.pavouk', 'mon.kamen.hurt', 'mon.kamen.die'], golem: [0.8, 'mon.golem', 'mon.golem', 'mon.kamen.hurt', 'mon.kamen.die'],
  krtek: [1, 'mon.krtek', 'mon.krtek', 'mon.ork', 'mon.krtek'], baba: [1, 'mon.baba', 'mon.baba', 'mon.bedlak', 'mon.baba'], obr: [1, 'mon.obr', 'mon.obr', 'mon.kamen.hurt', 'mon.obr'],
  kralovna: [1, 'mon.kralovna', 'mon.kralovna', 'mon.sliz.hurt', 'mon.kralovna'], zvonik: [1, 'mon.zvonik', 'mon.zvonik', 'zvon.wave', 'bell.cracked'], san: [1, 'mon.san', 'mon.san', 'mon.golem', 'mon.san'],
  nedoznely: [1, 'mon.nedoznely', 'mon.nedoznely', 'mon.nedoznely', 'mon.nedoznely'], septac: [1, 'mon.septac', 'mon.septac', 'mon.nedoznely', 'mon.septac'], plamen: [1, 'kult.svice', 'kult.svice', 'kult.zhasnuti', 'kult.zhasnuti'],
  uctar: kult(0.8), bozena: kult(1.2), vratislav: kult(1), ludmila: kult(1.45),
  kanec: [1, 'sber.kanec', 'sber.kanec', 'sber.kanec', 'sber.dopad'],
  kostlivec: [1, 'mon.kosti.rise', 'mon.kosti', 'mon.kosti.hurt', 'mon.kosti.pile'],
};
const PLACE_OF = { 'yard-day': ['ohrada', 0], ulicka: ['ulicka', 1], alley: ['ulicka', 1], mestecko: ['mestecko', 0], ...Object.fromEntries(['plane', 'les', 'kruh', 'skaly', 'stola', 'doupe', 'hradby', 'trh', 'kovarny', 'vahy', 'zvonice', 'podbrodi', 'kolbiste'].map((id) => [id, [id, 0]])) };
// Attacks with a sound of their own: [wind-up, strike]. Others use the general pair.
const MOVE_SOUND = {
  klepadlo: ['combat.windup', 'work.tap.heavy'], prirazit: ['work.tap', 'combat.fence'], pruvan: ['enemy.attack', 'world.gate.shut'], petlice: ['work.tap', 'combat.swing.heavy'], nadprazi: ['work.tap', 'combat.fence'],
  ctvrt: ['work.tap', 'blade.swing'], pul: ['arena.hodiny', 'blade.swing.big'], odbijeni: ['work.tap', 'blade.swing'], pulnoc: ['bell.cracked', 'zvon.sweep'], kyvadlo: ['work.tap', 'blade.swing.big'], poledne: ['work.tap', 'blade.swing'],
  zakotvit: ['zvon.lift', 'zvon.slam'], vlec: ['zvon.lift', 'zvon.chain'], kyl: ['enemy.attack', 'combat.swing.heavy'], virnik: ['zvon.chain', 'zvon.sweep'], stozar: ['combat.windup', 'zvon.chain'],
  ozRez: ['katana.draw', 'blade.swing'], ozBlesk: ['katana.sheath', 'katana.flash'], ozSrp: ['katana.draw', 'blade.swing.big'], ozSkok: ['combat.windup', 'blade.swing.big'], ozKolo: ['katana.draw', 'blade.swing.big'], ozLom: ['zvon.lift', 'combat.slam'], ozDotek: ['world.chime', 'blade.swing'], ozZpet: ['katana.draw', 'blade.swing'], ozVzhuru: ['katana.draw', 'blade.swing'],
  srdce: ['zvon.lift', 'zvon.slam'], rozmach: ['zvon.lift', 'zvon.sweep'], retez: ['zvon.lift', 'zvon.chain'], uder_na_zvon: ['zvon.lift', 'bell.cracked'],
  ohen: ['work.bellows', 'work.burn'], vir: ['zvon.lift', 'zvon.sweep'], klani: ['enemy.attack', 'combat.swing.heavy'], preskok: ['combat.windup', 'vrana.flap'],
  kotoul: ['mon.goblin.attack', 'mon.pot.roll'], cep: ['combat.windup', 'mon.cep'], mlaceni: ['combat.windup', 'mon.cep'], sipka: ['mon.kuse.wind', 'mon.kuse'],
  placnuti: ['mon.sliz.wind', 'mon.sliz.hit'], chapadlo: ['mon.sliz.wind', 'mon.sliz.hit'], skocek: ['mon.sliz.wind', 'mon.sliz.hit'],
  valeni: ['mon.kamen.attack', 'mon.kamen.roll'], krystaly: ['mon.kamen.attack', 'mon.krystal'], hejkani: ['mon.hejkal.breath', 'mon.hejkal.call'], koreny: ['mon.hejkal.breath', 'mon.koren'],
  kruh: ['mon.lucerna.wind', 'mon.lucerna.shot'], bludicky: ['mon.lucerna.wind', 'mon.lucerna.shot'],
  zablesk: ['mon.saman.attack', 'kouzlo.vrh'], trojhlas: ['mon.saman.attack', 'kouzlo.slovo'], hul: ['mon.saman.attack', 'mon.saman.hul'],
  strmhlav: ['mon.mura.fly', 'mon.mura.dive'], prach: ['mon.mura.fly', 'mon.mura.dust'], rez: ['mon.kosti', 'blade.swing'], vypad: ['mon.kosti', 'blade.swing'],
  nalet: ['mon.netopyr', 'vrana.flap'], pisk: ['mon.netopyr', 'mon.netopyr'], klapnuti: ['mon.mimik', 'mon.mimik'], jazyk: ['mon.mimik', 'mon.sliz.hit'], mince: ['mon.mimik', 'world.coin.spend'],
  krumpac: ['mon.havir', 'sber.krumpac'], kahan: ['mon.havir', 'world.beet.throw'], kusadla: ['mon.pavouk', 'work.tap.heavy'], pavucina: ['mon.pavouk', 'world.beet.throw'], seskok: ['mon.pavouk', 'combat.slam'],
  pest: ['mon.golem', 'combat.swing.heavy'], dupnuti: ['mon.golem', 'combat.slam'], balvan: ['mon.golem', 'mon.kamen.roll'], rozcesti: ['mon.ork', 'combat.swing.heavy'], smerovka: ['mon.ork', 'combat.swing.heavy'], rozbeh: ['mon.ork', 'combat.swing.heavy'],
  klobouk: ['mon.bedlak', 'mon.bedlak'], vytrusy: ['mon.bedlak', 'mon.bedlak'], podkop: ['mon.krtek', 'sber.sypani'], zaval: ['mon.krtek', 'sber.praskani'], kloboucnice: ['mon.baba', 'mon.bedlak'], mracno: ['mon.baba', 'mon.bedlak'], podhoubi: ['mon.baba', 'mon.koren'],
  ledopest: ['mon.obr', 'combat.swing.heavy'], ledotres: ['mon.obr', 'combat.slam'], rampouchy: ['mon.obr', 'ruda.zmrazeni'], zezlo: ['mon.kralovna', 'combat.swing.heavy'], dosednuti: ['mon.kralovna', 'combat.slam'], smola: ['mon.kralovna', 'mon.sliz.wind'],
  odbiti: ['mon.zvonik', 'zvon.slam'], rozhoupani: ['mon.zvonik', 'zvon.sweep'], ozvuk: ['mon.zvonik', 'zvon.wave'], umiracek: ['mon.zvonik', 'bell.cracked'], tesaky: ['mon.san', 'combat.swing.heavy'], ocas: ['mon.san', 'zvon.sweep'], plamen: ['mon.san', 'mon.san.dech'], zar: ['mon.san', 'mon.san.dech'],
  srpek: ['mon.nedoznely', 'blade.swing'], poklona: ['mon.nedoznely', 'combat.swing.heavy'], slovo: ['mon.septac', 'mon.septac'], septani: ['mon.septac', 'mon.septac'], odstrceni: ['combat.windup', 'combat.swing.light'],
  pocitadlo: ['kult.zapsano', 'combat.swing.heavy'], mesec: ['kult.zapsano', 'world.coin.spend'], kniha: ['kult.kniha', 'combat.swing.heavy'], zhasinadlo: ['combat.windup', 'zvon.sweep'], vosk: ['mon.kult', 'mon.sliz.wind'], plameny: ['kult.svice', 'mon.san.dech'],
  kop: ['combat.windup', 'combat.swing.heavy'], celo: ['mon.kult', 'combat.swing.heavy'], ruce: ['mon.kult', 'mon.koren'], srpy: ['mon.nedoznely', 'blade.swing'], predevcirem: ['kult.pretoceni', 'blade.swing.big'], hodiny: ['arena.hodiny', 'zvon.wave'],
  berla: ['combat.windup', 'combat.swing.light'], papzvon: ['ui.page', 'combat.swing.heavy'], smeknuti: ['combat.windup', 'vrana.flap'], potlesk: ['enemy.attack', 'world.chime'], plechkotva: ['work.tap', 'combat.swing.heavy'], kulisa: ['enemy.attack', 'world.gate.shut'], opona: ['vrana.flap', 'combat.swing.heavy'],
  svih: ['amb.rope', 'vrana.flap'], uzel: ['amb.rope', 'combat.swing.heavy'], nahoz: ['amb.rope', 'vrana.flap'], zvonit: ['zvon.lift', 'zvon.pull'], smycka: ['amb.rope', 'zvon.sweep'], zhoup: ['amb.rope', 'combat.swing.heavy'], hrana: ['zvon.lift', 'combat.slam'],
  plomba: ['work.tap', 'work.tap.heavy'], vahadlo: ['combat.windup', 'combat.swing.light'], zavazi: ['zvon.chain', 'zvon.slam'], nabrat: ['combat.windup', 'vrana.flap'], olovo: ['enemy.attack', 'world.beet.throw'], vyvazit: ['zvon.chain', 'zvon.sweep'], vystehovat: ['enemy.attack', 'combat.swing.heavy'],
  radlice: ['combat.windup', 'blade.swing.big'], prekovat: ['zvon.lift', 'combat.swing.heavy'], vypichnout: ['combat.windup', 'blade.swing'], vrh: ['katana.draw', 'world.beet.throw'], jiskreni: ['work.bellows', 'work.hammer.dull'], brusko: ['enemy.attack', 'mon.kamen.roll'], uchop: ['zvon.lift', 'zvon.chain'],
  slet: ['vrana.whistle', 'vrana.flap'], beran: ['enemy.attack', 'combat.swing.heavy'],
};
/** Things that fly and break without magic, and what comes out of the ground or the ceiling. */
const THROWN = { // [leaves the hand, lands, pitch]; null = the move or the spell already says it
  repa: ['world.beet.throw', 'world.beet.splat', 1], kuzelka: ['world.beet.throw', 'dice.knock', 1.3], kamen: ['world.beet.throw', 'mon.kamen.hurt', 1.3], balvan: ['world.beet.throw', 'mon.kamen.die', 0.6], mince: ['world.beet.throw', 'world.coin.spend', 1.3],
  kahan: ['world.beet.throw', 'ruda.zazeh', 1.1], pavucina: ['world.beet.throw', 'mon.sliz.hit', 1.2], vytrus: [null, 'mon.bedlak', 1], plomba: [null, 'work.tap.heavy', 0.8], sipka: [null, 'sber.sip', 1], bludicka: [null, 'kouzlo.zhaslo', 1],
  nabrouseno: [null, 'work.hammer.bad', 1.3],
  slovo: [null, 'kouzlo.zhaslo', 1], pisk: [], prach: [], ozSrp: [], ozStrep: [null, 'ruda.jiskra', 1], odlesk: [],
};
const SIGIL = { koreny: 'mon.koren', kruh: 'zvon.wave', zaval: 'sber.zaval', rampouch: 'mon.krystal', zar: 'ruda.zazeh', houby: 'mon.bedlak', splatka: 'kult.splatka', ruce: 'mon.koren', smola: 'mon.sliz.hit' };
const HEAVY = new Set(['heavy', 'light3', 'slam', 'haymaker', 'charge', 'cross', 'lopata', 'beran', 'srdce', 'rozmach', 'podmet', 'hvezda', 'sek', 'stit', 'pestiKonec', 'pestiUskok', 'pestiOdveta']);

/** Zvuk zbraní: [švih, zásah, výška]. Velké rány mají vlastní dvojici. */
const STEEL = { mec: ['blade.swing', 'blade.hit', 1], katana: ['blade.swing', 'blade.hit', 1.15], dyky: ['blade.swing', 'blade.hit', 1.4], kopi: ['blade.swing', 'blade.hit', 0.92],
  sekera: ['blade.swing.big', 'blade.hit.big', 1.1], obourucak: ['blade.swing.big', 'blade.hit.big', 0.88], kladivo: ['blade.swing.big', 'hammer.hit', 0.75], kosa: ['blade.swing.kosa', 'blade.hit', 0.9] };
const steelOf = (move) => STEEL[/^(mec|katana|dyky|kopi|sekera|obourucak|kladivo|kosa)(?=[A-Z0-9])/.exec(move ?? '')?.[0]];

export function bindGame(audio, { bus, game, rewindSeconds = 1.7 }) {
  const off = [];
  const on = (name, fn) => off.push(bus.on(name, fn));
  const kindOf = (id) => game.enemies.find((e) => e.id === id)?.kind;
  const foesLeft = () => game.enemies.some((e) => e.awake && !e.dead && !e.def?.passive);
  const surface = (s, prefix) => {
    const wet = s === 'stone' && audio.world.rain > 0.15 ? 'wetstone' : s;
    return SFX[`${prefix}.${wet}`] ? `${prefix}.${wet}` : `${prefix}.dirt`;
  };
  let combo = 0, comboAt = 0, charging = null;
  /** The voice of whoever it is: a creature's own sound, or the human one tuned to the person. */
  const cry = (kind, what, o = {}) => {
    const own = CREATURE[kind] ?? (NESTVURA(kind) ? CREATURE.sliz : null);
    if (own) audio.play(own[{ alert: 1, attack: 2, hurt: 3, die: 4 }[what]], { ...o, pitch: own[0] });
    else if (what !== 'alert') audio.play({ attack: 'enemy.attack', hurt: 'enemy.hurt', die: 'enemy.fall' }[what], { ...o, pitch: VOICE[kind] ?? 1 });
  };
  const NESTVURA = (kind) => Boolean(game.enemies.find((e) => e.kind === kind)?.def?.nestvura);
  const spell = (e) => { const id = `kouzlo.${e.spell}`; return e.form === 'full' ? (SFX[`${id}.slovo`] ? `${id}.slovo` : 'kouzlo.slovo') : SFX[id] ? id : 'kouzlo.vrh'; };

  const enterLevel = () => {
    const [place, rain] = PLACE_OF[game.level.ambience] ?? ['ohrada', 0];
    audio.reset(); audio.setPlace(place); audio.setRain(rain); audio.music.play(place, { level: 0 });
  };

  on('*', (e) => { if (e.x !== undefined) audio.listener.x = game.camera?.x !== undefined ? game.player.x : 0; });
  on('step', (e) => {
    const kind = e.who === 'hero' ? null : kindOf(e.who);
    if (kind === 'mura' || kind === 'netopyr') return;                                   // flies
    if (kind === 'kostlivec') audio.play('mon.kosti', { x: e.x, gain: 0.35 });
    audio.play(surface(e.surface, 'step'), { x: e.x, gain: kind ? 0.7 : 1 });
  });
  on('jump', (e) => audio.play('move.jump', e));
  on('land', (e) => audio.play(surface(e.surface, 'land'), e));
  on('dodge', (e) => audio.play('move.dodge', { x: e.x }));
  on('charge.start', (e) => audio.play('combat.windup', { x: e.x }));
  on('charge.full', (e) => audio.play('hero.effort', { x: e.x, gain: 1.6 }));
  on('flash', (e) => audio.play(e.move?.startsWith('dyky') ? 'dagger.vanish' : e.back ? 'katana.sheath' : 'katana.flash', { x: e.x, delay: e.back ? 0.05 : 0 }));
  on('stone', (e) => audio.play('stone.rise', { x: e.x, pitch: 1 - e.index * 0.05 }));
  on('swing', (e) => {
    const steel = e.who === 'hero' && steelOf(e.move);
    if (!steel) return;
    if (e.move !== 'katanaHeavy') audio.play(/Heavy|Slam|(?<!katana)Konec/.test(e.move) && !e.move.startsWith('dyky') ? 'blade.swing.big' : steel[0], { x: e.x, strength: e.strength, pitch: steel[2] });
    if (/^katana(1|4|Dash|Konec|Uskok)$/.test(e.move)) audio.play('katana.draw', { x: e.x });
    if (game.heroWeapon?.aura && /Heavy|3|5|Slam|Odveta|Konec|Uskok/.test(e.move)) audio.play('aura.flare', { x: e.x });
  });
  on('swing', (e) => steelOf(e.move) ? null : audio.play(MOVE_SOUND[e.move]?.[1] ?? (HEAVY.has(e.move) ? 'combat.swing.heavy' : 'combat.swing.light'), e));
  on('second.cut', (e) => { const steel = steelOf(e.move); audio.play(steel ? steel[0] : 'combat.swing.light', { x: e.x, strength: .5, gain: .7, pitch: (steel?.[2] ?? 1) * 1.3 }); });
  on('telegraph', (e) => {
    const own = MOVE_SOUND[e.move]?.[0];
    if (own) { audio.play(own, { x: e.x }); return; }
    audio.play('combat.windup', { x: e.x, gain: e.kind === 'normal' ? 0.5 : 1 });
    if (e.kind !== 'normal') cry(kindOf(e.who), 'attack', { x: e.x });
  });
  on('hit', (e) => {
    if (e.target === 'hero') {
      audio.play('hero.hurt', e); combo = 0;
      audio.setHealth(game.player.hp / game.player.maxHp);
      return;
    }
    const kind = kindOf(e.target);
    const steel = e.weapon && STEEL[e.weapon.druh];
    if (kind === 'dummy') { audio.play('combat.dummy', e); if (steel) audio.play(steel[1], { ...e, pitch: steel[2] }); return; }
    if (steel) audio.play(e.strength > 0.55 && steel[1] === 'blade.hit' ? 'blade.hit.big' : steel[1], { ...e, pitch: steel[2] });
    if (!steel || e.critical) audio.play(e.critical ? 'combat.hit.crit' : e.strength > 0.45 ? 'combat.hit.heavy' : 'combat.hit.light', e);
    if (e.armored) audio.play('combat.block', { x: e.x, gain: 0.5 });
    else if (e.strength > 0.35) cry(kind, 'hurt', { x: e.x, delay: 0.05 });
    const now = audio.ctx.currentTime;
    combo = now - comboAt < 1.6 ? combo + 1 : 1; comboAt = now;
    if (combo === 3 && audio.world.crowd) audio.play('crowd.clap');
    if (kind === 'zvon') {
      const foe = game.enemies.find((f) => f.id === e.target), left = foe.hp / foe.maxHp;
      if (left < 0.25) audio.music.setLevel(3); else if (left < 0.5) audio.music.setLevel(2);
    }
  });
  on('plate.break', (e) => { audio.play('combat.guardbreak', { x: e.x, gain: e.left ? 0.7 : 1.1, pitch: 1.25 }); if (audio.world.crowd) audio.play(e.left ? 'crowd.ooh' : 'crowd.cheer', { delay: 0.15 }); });
  on('block', (e) => audio.play('combat.block', { x: e.x }));
  on('guardBreak', (e) => audio.play('combat.guardbreak', { x: e.x }));
  on('parry', (e) => { audio.play('combat.parry', { x: e.x }); if (audio.world.crowd) audio.play('crowd.ooh', { delay: 0.12 }); });
  on('perfectDodge', () => audio.duck(0.7, 0.3));
  on('stagger', (e) => { if (e.cause === 'wall') audio.play('combat.fence', { x: e.x }); else if (e.cause === 'sand') audio.play('world.sand', { x: e.x }); });
  on('slam', (e) => audio.play('combat.slam', { x: e.x, strength: e.strength, gain: 0.8 }));
  // Magic is sound made visible: every spell is some kind of bell.
  // The charge waits a moment, so that a quick tap is only the spark.
  on('cast.start', (e) => { charging?.stop(0.05); charging = audio.play('kouzlo.nabit', { x: e.x, delay: 0.14 }); });
  on('cast.full', (e) => audio.play('kouzlo.plne', { x: e.x }));
  on('cast', (e) => { charging?.stop(0.06); charging = null; audio.play(spell(e), { x: e.x }); });
  on('magic.empty', (e) => audio.play('kouzlo.prazdno', { x: e.x }));
  on('mana', (e) => audio.play('kouzlo.uzel', { x: e.x }));
  on('bolt.end', (e) => { if (e.how === 'hit') audio.play('kouzlo.zasah', { x: e.x }); else if (e.how === 'wall') audio.play('kouzlo.zhaslo', { x: e.x }); });
  on('throw', (e) => { const [out, , pitch] = THROWN[e.kind] ?? THROWN.kamen; if (out) audio.play(out, { x: e.x, pitch }); });
  on('throw.land', (e) => { const land = (THROWN[e.kind] ?? THROWN.kamen)[1]; if (land) audio.play(land, { x: e.x, gain: 0.7 }); });
  on('sigil.burst', (e) => audio.play(SIGIL[e.kind] ?? 'mon.krystal', { x: e.x }));
  for (const name of ['ward.break', 'spell.eat']) on(name, (e) => audio.play('kouzlo.ticho.rana', { x: e.x }));
  on('echo.burst', (e) => audio.play('kouzlo.ozvena', { x: e.x }));
  on('blink', (e) => audio.play('mon.saman.blink', { x: e.x }));
  on('enemy.pile', (e) => audio.play('mon.kosti.pile', { x: e.x }));
  on('enemy.rise', (e) => audio.play('mon.kosti.rise', { x: e.x }));
  on('burst.warn', (e) => audio.play('mon.jantar.warn', { x: e.x }));
  on('burst', (e) => audio.play('mon.jantar.burst', { x: e.x }));
  on('kamen.ton', (e) => audio.play(`kruh.ton.${Math.max(0, Math.min(3, e.n | 0))}`, { x: e.x }));
  // What the ores in the hero's gear do. 'chlad' repeats and 'mech' is a slow trickle of health: both stay silent.
  on('ore', (e) => { if (SFX[`ruda.${e.kind}`]) audio.play(`ruda.${e.kind}`, { x: e.x, delay: e.kind === 'ozvena' ? 0.05 : 0 }); });
  // The cult: each Voice breaks one rule of a fight, so each breach has to be heard at once.
  on('refuse', (e) => audio.play({ kniha: 'kult.zapsano', svice: 'kult.vosk' }[e.why] ?? 'combat.block', { x: e.x }));
  for (const [name, sound] of [['ledger.pay', 'kult.splatka'], ['ledger.empty', 'kult.prazdno'], ['candles.lit', 'kult.svice'], ['candles.out', 'kult.zhasnuti'], ['seal', 'kult.pecet'], ['seal.deny', 'kult.pecet.ne'], ['seal.end', 'kult.pecet.konec'], ['enemy.rewind', 'kult.pretoceni']]) on(name, (e) => audio.play(sound, { x: e.x }));
  on('enemy.return', (e) => { cry(e.kind, 'alert', { x: e.x }); audio.music.play('kult', { level: 3 }); });
  on('hlas.padl', () => audio.play('kult.hlas', { delay: 1.2 }));
  on('strazce.padl', () => audio.play('dul.patro', { delay: 1.6 }));
  on('reap', (e) => audio.play('blade.reap', { x: e.x, strength: e.strength }));
  on('coins', (e) => audio.play('world.coin.gain', { x: e.x, delay: 0.5 }));
  on('enemy.alert', (e) => {
    cry(e.kind, 'alert', { x: e.x });
    const [track, level] = FIGHT[e.kind] ?? (NESTVURA(e.kind) && !['slizek', 'plamen'].includes(e.kind) ? ['lov', 3] : []);
    if (!track || (audio.music.track === track && audio.music.level > level)) return; // a goblin never calms the music down
    audio.music.play(track, { level, fade: 0.5 });
  });
  on('enemy.phase', (e) => {
    const kind = kindOf(e.who), [track] = FIGHT[kind] ?? [];
    if (track === 'hejkal' || track === 'svetlonos') { cry(kind, 'alert', { x: e.x }); audio.music.setLevel(2); }
    else if (track === 'strazce' || track === 'kult') { cry(kind, 'alert', { x: e.x }); audio.music.setLevel(Math.min(3, FIGHT[kind][1] + 1)); }
  });
  on('enemy.died', (e) => {
    if (!CREATURE[e.kind] || /goblin|prakac|saman/.test(e.kind)) audio.play('combat.ko', { x: e.x });
    cry(e.kind, 'die', { x: e.x, delay: 0.06 });
    if (audio.world.crowd) audio.play('crowd.cheer', { delay: 0.35 });
    if (!foesLeft()) audio.music.win();
  });
  on('player.knockedOut', () => { audio.play('combat.ko'); audio.setMuffle(0.9, 0.5); audio.music.setLevel(0); audio.play('ko.wake', { delay: 1.8 }); });
  on('player.died', () => audio.die());
  on('return.begin', (e) => audio.rewind({ returnsLeft: e.returnsLeft, seconds: rewindSeconds }));
  on('return.end', () => { const [place, rain] = PLACE_OF[game.level.ambience] ?? ['ohrada', 0]; audio.wake({ place, rain, track: place }); });
  on('run.wiped', () => audio.final());
  on('day.started', () => { audio.play('bell.morning'); enterLevel(); });
  on('run.started', () => { enterLevel(); audio.play('bell.morning'); });
  on('mode', (e) => {
    if (e.mode === 'paused') { audio.setMuffle(0.62, 0.3); audio.play('ui.open'); }
    else if (e.previous === 'paused' && e.mode === 'play') { audio.setMuffle(0, 0.25); audio.play('ui.close'); audio.setHealth(game.player.hp / game.player.maxHp); }
    else if (e.previous === 'knockedOut' && e.mode === 'play') { audio.setMuffle(0, 0.6); audio.setHealth(1); }
    else if (e.previous === 'menu' && e.mode === 'play' && !audio.music.track) enterLevel();
    else if (e.mode === 'menu') { audio.music.stop(1.5); audio.reset(); audio.setPlace('ulicka'); audio.setRain(0.6); }
  });
  return () => off.forEach((f) => f());
}

const UI = {
  'ui:move': 'ui.move', 'ui:back': 'ui.back', 'ui:confirm': 'ui.confirm', 'ui:open': 'ui.open', 'ui:close': 'ui.close',
  'ui:page': 'ui.page', 'ui:deny': 'ui.deny', 'ui:newGame': 'ui.seal', 'ui:continue': 'ui.seal', 'ui:drop': 'fate.hover',
};

/** Pass as `emit` to createUI, or call it next to your own handler. */
export function uiSound(audio, event, data = {}) {
  if (event === 'ui:wish') { audio.play('fate.choose'); if (SFX[`wish.${data.id}`]) audio.play(`wish.${data.id}`); return; }
  if (UI[event]) audio.play(UI[event]);
}
