// Connects the core's event bus (isekai/core, README section 3) and the UI's `emit` to sounds.
// Nothing here touches the game state; it only listens.
import { SFX } from './sfx.js';

const FIGHT = { verej: ['ohrada', 3], cvik: ['ohrada', 3], kotva: ['zvon', 2], ozvena: ['zvon', 3], jira: ['ohrada', 2], brawler: ['ohrada', 2], vrana: ['ohrada', 3], zvon: ['zvon', 1], klin: ['most', 2], sojka: ['most', 3], vorar: ['ohrada', 2], jiskra: ['ohrada', 3], rytir: ['ohrada', 3],
  goblin: ['most', 2], prakac: ['most', 2], svetlonos: ['most', 3], cepnik: ['most', 2], kusnik: ['most', 2], sliz: ['most', 1], rudozrout: ['most', 3], hejkal: ['zvon', 1] };
const VOICE = { verej: 1.15, cvik: 1.05, kotva: 0.62, ozvena: 1.4, jira: 0.88, brawler: 1, vrana: 1.55, zvon: 0.74, klin: 0.8, sojka: 1.35, vorar: 0.95, jiskra: 1.45, rytir: 0.8, goblin: 1.7, prakac: 1.85, svetlonos: 1.4, cepnik: 0.82, kusnik: 1.05, sliz: 0.6, slizek: 1.3, rudozrout: 0.5, hejkal: 0.45 };
const PLACE_OF = { 'yard-day': ['ohrada', 0], ulicka: ['ulicka', 1], alley: ['ulicka', 1], mestecko: ['mestecko', 0], ...Object.fromEntries(['plane', 'les', 'kruh', 'skaly', 'stola', 'doupe', 'hradby', 'trh', 'kovarny', 'vahy', 'zvonice', 'podbrodi', 'kolbiste'].map((id) => [id, [id, 0]])) };
// Attacks with a sound of their own: [wind-up, strike]. Others use the general pair.
const MOVE_SOUND = {
  klepadlo: ['combat.windup', 'work.tap.heavy'], prirazit: ['work.tap', 'combat.fence'], pruvan: ['enemy.attack', 'world.gate.shut'], petlice: ['work.tap', 'combat.swing.heavy'], nadprazi: ['work.tap', 'combat.fence'],
  ctvrt: ['work.tap', 'blade.swing'], pul: ['bell.morning', 'blade.swing.big'], odbijeni: ['work.tap', 'blade.swing'], pulnoc: ['bell.cracked', 'zvon.sweep'], kyvadlo: ['work.tap', 'blade.swing.big'], poledne: ['work.tap', 'blade.swing'],
  zakotvit: ['zvon.lift', 'zvon.slam'], vlec: ['zvon.lift', 'zvon.chain'], kyl: ['enemy.attack', 'combat.swing.heavy'], virnik: ['zvon.chain', 'zvon.sweep'], stozar: ['combat.windup', 'zvon.chain'],
  ozRez: ['katana.draw', 'blade.swing'], ozBlesk: ['katana.sheath', 'katana.flash'], ozSrp: ['katana.draw', 'blade.swing.big'], ozSkok: ['combat.windup', 'blade.swing.big'], ozKolo: ['katana.draw', 'blade.swing.big'], ozLom: ['zvon.lift', 'combat.slam'], ozDotek: ['world.chime', 'blade.swing'], ozZpet: ['katana.draw', 'blade.swing'], ozVzhuru: ['katana.draw', 'blade.swing'],
  srdce: ['zvon.lift', 'zvon.slam'], rozmach: ['zvon.lift', 'zvon.sweep'], retez: ['zvon.lift', 'zvon.chain'], uder_na_zvon: ['zvon.lift', 'bell.cracked'],
  ohen: ['work.bellows', 'work.burn'], vir: ['zvon.lift', 'zvon.sweep'], klani: ['enemy.attack', 'combat.swing.heavy'], preskok: ['combat.windup', 'vrana.flap'],
  kotoul: ['work.tap', 'work.hammer.dull'], cep: ['combat.windup', 'combat.slam'], sipka: ['work.tap', 'vrana.flap'], placnuti: ['world.trough', 'world.beet.splat'], chapadlo: ['world.trough', 'world.beet.splat'],
  valeni: ['enemy.attack', 'combat.fence'], krystaly: ['enemy.attack', 'zvon.wave'], hejkani: ['boss.roar', 'boss.roar'], koreny: ['enemy.attack', 'combat.slam'], kruh: ['world.chime', 'zvon.wave'], bludicky: ['world.chime', 'world.item.float'],
  slet: ['vrana.whistle', 'vrana.flap'], beran: ['enemy.attack', 'combat.swing.heavy'],
};
const HEAVY = new Set(['heavy', 'light3', 'slam', 'haymaker', 'charge', 'cross', 'lopata', 'beran', 'srdce', 'rozmach', 'podmet', 'hvezda', 'sek', 'stit', 'pestiKonec', 'pestiUskok', 'pestiOdveta']);

/** Zvuk zbraní: [švih, zásah, výška]. Velké rány mají vlastní dvojici. */
const STEEL = { mec: ['blade.swing', 'blade.hit', 1], katana: ['blade.swing', 'blade.hit', 1.15], dyky: ['blade.swing', 'blade.hit', 1.4], kopi: ['blade.swing', 'blade.hit', 0.92], kosa: ['blade.swing.big', 'blade.hit', 0.96],
  sekera: ['blade.swing.big', 'blade.hit.big', 1.1], obourucak: ['blade.swing.big', 'blade.hit.big', 0.88], kladivo: ['blade.swing.big', 'hammer.hit', 0.75] };
const steelOf = (move) => STEEL[/^(mec|katana|dyky|kopi|kosa|sekera|obourucak|kladivo)(?=[A-Z0-9])/.exec(move ?? '')?.[0]];

export function bindGame(audio, { bus, game, rewindSeconds = 1.7 }) {
  const off = [];
  const on = (name, fn) => off.push(bus.on(name, fn));
  const kindOf = (id) => game.enemies.find((e) => e.id === id)?.kind;
  const foesLeft = () => game.enemies.some((e) => e.awake && !e.dead && !e.def?.passive);
  const surface = (s, prefix) => {
    const wet = s === 'stone' && audio.world.rain > 0.15 ? 'wetstone' : s;
    return SFX[`${prefix}.${wet}`] ? `${prefix}.${wet}` : `${prefix}.dirt`;
  };
  let combo = 0, comboAt = 0;

  const enterLevel = () => {
    const [place, rain] = PLACE_OF[game.level.ambience] ?? ['ohrada', 0];
    audio.reset(); audio.setPlace(place); audio.setRain(rain); audio.music.play(place, { level: 0 });
  };

  on('*', (e) => { if (e.x !== undefined) audio.listener.x = game.camera?.x !== undefined ? game.player.x : 0; });
  on('step', (e) => audio.play(surface(e.surface, 'step'), { x: e.x, gain: e.who === 'hero' ? 1 : 0.7 }));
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
  on('telegraph', (e) => {
    const own = MOVE_SOUND[e.move]?.[0];
    if (own) { audio.play(own, { x: e.x }); return; }
    audio.play('combat.windup', { x: e.x, gain: e.kind === 'normal' ? 0.5 : 1 });
    if (e.kind !== 'normal') audio.play('enemy.attack', { x: e.x, pitch: VOICE[kindOf(e.who)] ?? 1 });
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
    else if (e.strength > 0.35) audio.play('enemy.hurt', { x: e.x, delay: 0.05, pitch: VOICE[kind] ?? 1 });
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
  on('cast.start', (e) => audio.play('world.chime', { x: e.x, gain: 0.5, pitch: 1.5 }));
  on('cast.full', (e) => audio.play('hero.hint', { x: e.x }));
  on('cast', (e) => { audio.play('world.chime', { x: e.x, pitch: e.form === 'full' ? 0.6 : 1.2 }); if (e.form === 'full') audio.play('zvon.wave', { x: e.x }); });
  on('magic.empty', (e) => audio.play('ui.deny', { x: e.x }));
  on('mana', (e) => audio.play('fate.hover', { x: e.x, gain: 0.7 }));
  on('sigil.burst', (e) => audio.play(e.kind === 'kruh' ? 'zvon.wave' : 'combat.slam', { x: e.x }));
  on('coins', (e) => audio.play('world.coin.gain', { x: e.x, delay: 0.5 }));
  on('enemy.alert', (e) => {
    const [track, level] = FIGHT[e.kind] ?? [];
    if (track) audio.music.play(track, { level, fade: 0.5 });
  });
  on('enemy.died', (e) => {
    audio.play('combat.ko', { x: e.x }); audio.play('enemy.fall', { x: e.x, delay: 0.06, pitch: VOICE[e.kind] ?? 1 });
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
