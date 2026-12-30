/*
 * The arena in the big city. Its fighters wear plate, carry real weapons and read what a scribe writes down about the hero
 * (src/study.js). Same rules as enemies.js and moves.js, both files spread these tables in.
 * New keys of an enemy:
 *   learns    how fast this one picks up a habit (1 = normal)
 *   plate     { max, cut }: armour. While it holds, blows lose `cut` of their damage and wear it down by their poise;
 *             it comes off in three pieces, the last one leaves its owner staggered
 *   cover     { max, regen, stun, time, riposte, mirror }: raises a guard when it knows the hero's rhythm. Like `shield`, but only
 *             for `time` s; after two stopped blows it answers with `riposte`; `mirror` sends a small spell back
 *   answers   { air, charge, dodge, hold }: moves against a hero in the air, one charging a heavy, one who dodged through the
 *             last blow; hold = s by which it delays a blow against someone who waits to parry it
 * New keys of an attack:
 *   against   habit(s) that make it likelier      known   the habit has to be known at least this well
 *   when      'air' = only at a hero off the ground
 *   style     only when the hero holds one of these weapons ('pesti' = none)
 */
export const ARENA_ENEMIES = {
  verej: {
    name: 'Dora Veřej', w: 22, h: 38, hp: 600, poise: 165, poiseRegen: 10, stagger: 1.25, defeat: 'knockout', learns: 0.9,
    walk: 50, run: 96, spacing: 42, think: [0.35, 0.7], patience: null, steadfast: true, perch: 'nadprazi', coins: 40, jump: null, burst: 0.25,
    turn: 0.32, shield: { max: 130, regen: 14, stun: 1.4 }, plate: { max: 170, cut: 0.35 },
    cover: { max: 70, regen: 40, stun: 1.2, time: 0.7, riposte: 'prirazit' },
    answers: { air: 'nadprazi', charge: 'pruvan', dodge: 'petlice', hold: 0.3 },
    phases: [{ below: 0.45, pause: 0.75, opener: 'pruvan' }],
    attacks: [
      { move: 'klepadlo', range: [0, 42], weight: 5, cooldown: 0.4 },
      { move: 'prirazit', range: [0, 26], weight: 4, cooldown: 1.6 },
      { move: 'pruvan', range: [40, 420], weight: 4, cooldown: 4.5, against: ['kryt', 'odstup', 'kouzla'] },
      { move: 'petlice', range: [0, 44], weight: 2, cooldown: 2.4, against: 'uskok', known: 0.35 },
      { move: 'nadprazi', range: [0, 24], weight: 6, cooldown: 1.6, against: 'vzduch', known: 0.35, when: 'air', anyHeight: true },
    ],
  },
  cvik: {
    name: 'Oldřich Cvik', w: 18, h: 38, hp: 660, poise: 155, poiseRegen: 10, stagger: 1.2, defeat: 'knockout', learns: 1.25,
    walk: 72, run: 128, spacing: 70, think: [0.3, 0.6], patience: null, steadfast: true, perch: 'poledne', coins: 55, jump: null, burst: 0.3,
    plate: { max: 150, cut: 0.3 }, cover: { max: 60, regen: 40, stun: 1.2, time: 0.6, riposte: 'ctvrt' },
    answers: { air: 'poledne', charge: 'ctvrt', dodge: 'kyvadlo', hold: 0.42 },
    phases: [{ below: 0.4, pause: 0.7, opener: 'odbijeni' }],
    attacks: [
      { move: 'ctvrt', range: [18, 70], weight: 5, cooldown: 0.5 },
      { move: 'pul', range: [0, 58], weight: 4, cooldown: 1.2 },
      { move: 'odbijeni', range: [0, 46], weight: 4, cooldown: 3 },
      { move: 'pulnoc', range: [30, 300], weight: 3, cooldown: 5, against: ['kryt', 'odstup', 'kouzla'] },
      { move: 'kyvadlo', range: [0, 50], weight: 2, cooldown: 2.4, against: 'uskok', known: 0.35 },
      { move: 'poledne', range: [0, 26], weight: 6, cooldown: 1.6, against: 'vzduch', known: 0.35, when: 'air', anyHeight: true },
    ],
  },
  kotva: {
    name: 'Ctibor Kotva', w: 26, h: 42, hp: 690, poise: 195, poiseRegen: 10, stagger: 1.4, defeat: 'knockout', learns: 1.1,
    walk: 46, run: 88, spacing: 56, think: [0.45, 0.8], patience: null, steadfast: true, perch: 'stozar', coins: 75, jump: null, burst: 0.35,
    plate: { max: 240, cut: 0.4 }, cover: { max: 90, regen: 40, stun: 1.3, time: 0.7, riposte: 'kyl' },
    answers: { air: 'stozar', charge: 'kyl', dodge: 'virnik', hold: 0.34 },
    phases: [{ below: 0.45, pause: 0.75, opener: 'zakotvit' }],
    attacks: [
      { move: 'zakotvit', range: [0, 62], weight: 4, cooldown: 3, against: 'kryt' },
      { move: 'vlec', range: [56, 180], weight: 5, cooldown: 2, against: ['odstup', 'kouzla'] },
      { move: 'kyl', range: [0, 26], weight: 5, cooldown: 0.6 },
      { move: 'virnik', range: [0, 58], weight: 3, cooldown: 3.4, against: 'uskok' },
      { move: 'stozar', range: [0, 30], weight: 6, cooldown: 1.6, against: 'vzduch', known: 0.35, when: 'air', anyHeight: true },
    ],
  },
  // Opakuje to, co má hrdina v ruce: který z velkých útoků umí, rozhoduje jeho zbraň.
  ozvena: {
    name: 'Ozvěna', w: 15, h: 34, hp: 860, poise: 175, poiseRegen: 11, stagger: 1.1, defeat: 'knockout', learns: 1.7,
    walk: 92, run: 158, spacing: 62, think: [0.22, 0.48], patience: 7, counter: 'escape', steadfast: true, perch: 'ozVzhuru', coins: 120, jump: null, burst: 0.35,
    plate: { max: 160, cut: 0.3 }, cover: { max: 60, regen: 45, stun: 1.2, time: 0.55, riposte: 'ozRez', mirror: true },
    answers: { air: 'ozVzhuru', charge: 'ozLom', dodge: 'ozZpet', hold: 0.36 },
    phases: [{ below: 0.6, pause: 0.85 }, { below: 0.3, pause: 0.7 }],
    attacks: [
      { move: 'ozRez', range: [0, 46], weight: 6, cooldown: 0.3 },
      { move: 'ozBlesk', range: [40, 230], weight: 5, cooldown: 2.6, style: ['pesti', 'katana', 'dyky'] },
      { move: 'ozSrp', range: [54, 340], weight: 5, cooldown: 2, style: ['mec'], anyHeight: true },
      { move: 'ozSkok', range: [30, 230], weight: 5, cooldown: 2.8, style: ['obourucak', 'kopi', 'kladivo'], anyHeight: true },
      { move: 'ozKolo', range: [0, 90], weight: 5, cooldown: 2.8, style: ['sekera'] },
      { move: 'ozLom', range: [0, 40], weight: 2, cooldown: 2.2, against: 'kryt' },
      { move: 'ozDotek', range: [70, 400], weight: 1, cooldown: 3.5, against: ['odstup', 'kouzla'], anyHeight: true },
      { move: 'ozZpet', range: [0, 40], weight: 2, cooldown: 2, against: 'uskok', known: 0.35 },
      { move: 'ozVzhuru', range: [0, 26], weight: 6, cooldown: 1.4, against: 'vzduch', known: 0.35, when: 'air', anyHeight: true },
    ],
  },
};

export const ARENA_MOVES = {
  // Dora Veřej: křídlo staré městské brány a klepadlo na řetízku
  klepadlo:  { startup: 0.60, active: 0.11, recovery: 0.66, box: { x: 2, y: -48, w: 42, h: 46 },
               damage: 24, guardDamage: 34, lunge: 90, knock: [190, -100], stun: 0.34, hitstop: 0.10, armor: 0.4 },
  prirazit:  { startup: 0.46, active: 0.11, recovery: 0.52, box: { x: 4, y: -40, w: 30, h: 38 },
               damage: 16, guardDamage: 42, lunge: 190, knock: [290, -60], stun: 0.34, hitstop: 0.09, armor: true, chain: 'klepadlo', chainChance: 0.3 },
  pruvan:    { startup: 0.84, active: 1.00, recovery: 0.95, box: { x: 2, y: -40, w: 24, h: 39 },
               damage: 30, run: 275, knock: [290, -170], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 1.7 },
  petlice:   { startup: 0.50, active: 0.18, recovery: 0.80, through: true, box: { x: -46, y: -36, w: 92, h: 30 },
               damage: 20, guardDamage: 34, knock: [220, -90], stun: 0.34, hitstop: 0.09, armor: true, telegraph: 'heavy' },
  nadprazi:  { startup: 0.44, active: 0.18, recovery: 0.66, box: { x: -20, y: -84, w: 44, h: 52 },
               damage: 21, guardDamage: 30, knock: [150, 90], stun: 0.36, hitstop: 0.09, armor: true },
  // Oldřich Cvik: velká ručička z radnice a hodinový stroj na prsou
  ctvrt:     { startup: 0.50, active: 0.11, recovery: 0.50, box: { x: 10, y: -30, w: 66, h: 10 },
               damage: 21, guardDamage: 28, lunge: 80, knock: [200, -50], stun: 0.30, hitstop: 0.08, armor: 0.4 },
  pul:       { startup: 0.70, active: 0.13, recovery: 0.74, box: { x: 2, y: -62, w: 60, h: 62 },
               damage: 29, guardDamage: 46, lunge: 60, knock: [190, -150], stun: 0.38, hitstop: 0.11, armor: true, telegraph: 'heavy' },
  odbijeni:  { startup: 0.56, active: 0.08, recovery: 0.80, hits: 3, again: 0.34, box: { x: 2, y: -34, w: 48, h: 26 },
               damage: 12, guardDamage: 20, lunge: 120, knock: [90, -20], stun: 0.20, hitstop: 0.05, armor: 0.4 },
  pulnoc:    { startup: 0.88, active: 0.95, recovery: 1.15, run: 150, keepGoing: true, through: true, box: { x: -48, y: -36, w: 96, h: 26 },
               damage: 26, knock: [240, -130], stun: 0.38, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
  kyvadlo:   { startup: 0.46, active: 0.26, recovery: 0.70, through: true, box: { x: -56, y: -20, w: 112, h: 18 },
               damage: 20, guardDamage: 32, knock: [180, -140], stun: 0.34, hitstop: 0.08, armor: true, telegraph: 'heavy' },
  poledne:   { startup: 0.42, active: 0.14, recovery: 0.60, box: { x: -12, y: -96, w: 34, h: 66 },
               damage: 21, guardDamage: 28, knock: [130, 80], stun: 0.36, hitstop: 0.09, armor: true },
  // Ctibor Kotva: kotva na řetězu a měděný krunýř
  zakotvit:  { startup: 0.92, active: 0.14, recovery: 1.10, wave: 250, box: { x: 8, y: -56, w: 48, h: 56 },
               damage: 31, knock: [170, -210], stun: 0.42, hitstop: 0.14, armor: true, unblockable: true, telegraph: 'unblockable' },
  vlec:      { startup: 0.72, active: 0.24, recovery: 0.85, box: { x: 26, y: -30, w: 158, h: 14 },
               damage: 15, guardDamage: 30, knock: [-330, -80], stun: 0.40, hitstop: 0.08, armor: 0.4, telegraph: 'heavy', chain: 'kyl', chainChance: 0.55 },
  kyl:       { startup: 0.46, active: 0.12, recovery: 0.60, box: { x: 2, y: -36, w: 30, h: 32 },
               damage: 21, guardDamage: 36, lunge: 210, knock: [280, -90], stun: 0.36, hitstop: 0.10, armor: true },
  virnik:    { startup: 0.66, active: 0.80, recovery: 1.10, run: 62, keepGoing: true, through: true, box: { x: -62, y: -34, w: 124, h: 20 },
               damage: 25, guardDamage: 40, knock: [250, -120], stun: 0.38, hitstop: 0.10, armor: true, telegraph: 'heavy' },
  stozar:    { startup: 0.46, active: 0.16, recovery: 0.76, box: { x: -14, y: -92, w: 46, h: 62 },
               damage: 25, guardDamage: 34, knock: [170, 100], stun: 0.38, hitstop: 0.11, armor: true },
  // Ozvěna: hrdinovy vlastní způsoby, jen s nápřahem, který jde přečíst
  ozRez:     { startup: 0.44, active: 0.08, recovery: 0.42, hits: 2, again: 0.27, box: { x: 2, y: -36, w: 44, h: 30 },
               damage: 16, guardDamage: 22, lunge: 170, knock: [100, -30], stun: 0.22, hitstop: 0.06, armor: 0.5 },
  ozBlesk:   { startup: 0.72, active: 0.34, recovery: 0.75, run: 620, keepGoing: true, through: true, box: { x: -10, y: -34, w: 30, h: 28 },
               damage: 26, guardDamage: 44, knock: [120, -110], stun: 0.38, hitstop: 0.12, armor: true, telegraph: 'heavy' },
  ozSrp:     { startup: 0.66, active: 0.08, recovery: 0.55, hits: 2, again: 0.38, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 18, guardDamage: 26, knock: [150, -60], stun: 0.28, hitstop: 0.07, throw: { kind: 'ozSrp', speed: 270, damage: 24, poise: 50, y: 20, gravity: 0 } },
  ozSkok:    { startup: 0.92, active: 0.60, recovery: 0.90, vault: true, swoop: 420, leapAt: 0.36, leapTime: 0.30, box: { x: -20, y: -26, w: 48, h: 30 },
               damage: 31, guardDamage: 52, knock: [230, -170], stun: 0.42, hitstop: 0.13, armor: true, telegraph: 'heavy' },
  ozKolo:    { startup: 0.62, active: 0.70, recovery: 0.90, run: 125, keepGoing: true, through: true, box: { x: -42, y: -34, w: 84, h: 22 },
               damage: 24, guardDamage: 38, knock: [230, -110], stun: 0.36, hitstop: 0.09, armor: true, telegraph: 'heavy' },
  ozLom:     { startup: 0.62, active: 0.12, recovery: 0.72, box: { x: 0, y: -40, w: 42, h: 38 },
               damage: 25, lunge: 220, knock: [240, -120], stun: 0.40, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable' },
  ozDotek:   { startup: 0.70, active: 0.08, recovery: 0.60, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 16, guardDamage: 24, knock: [120, -60], stun: 0.28, hitstop: 0.07, throw: { kind: 'ozStrep', speed: 300, damage: 22, poise: 44, y: 34, gravity: 0 } },
  ozZpet:    { startup: 0.42, active: 0.12, recovery: 0.60, through: true, box: { x: -44, y: -34, w: 88, h: 28 },
               damage: 19, guardDamage: 28, knock: [180, -80], stun: 0.32, hitstop: 0.08, armor: true },
  ozVzhuru:  { startup: 0.42, active: 0.14, recovery: 0.56, box: { x: -14, y: -84, w: 42, h: 56 },
               damage: 21, guardDamage: 28, knock: [130, 90], stun: 0.36, hitstop: 0.09, armor: true },
  /** Malé kouzlo, které se od její zbroje odrazí zpátky. */
  odlesk:    { startup: 0, active: 0, recovery: 0, box: { x: 0, y: 0, w: 0, h: 0 },
               damage: 18, guardDamage: 22, knock: [120, -40], stun: 0.28, hitstop: 0.06, throw: { kind: 'odlesk', speed: 260, damage: 20, poise: 40, gravity: 0 } },
};
