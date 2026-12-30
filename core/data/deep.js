/*
 * Who lives under the ground, the deeper the worse, and the wardens who keep whole floors. wild.js spreads these tables in.
 * New key: enemy.sleeps { wake, opener } = lies still like a thing until the hero comes that close or strikes it.
 * enemy.warden true = keeps a floor, stands there alone.
 */
export const DEEP_ENEMIES = {
  netopyr: {
    name: 'Jeskynní netopýr', nestvura: true, w: 15, h: 14, hp: 44, poise: 26, poiseRegen: 8, stagger: 1.3, defeat: 'death', sight: 240, fly: 50, airFall: 1.3,
    walk: 74, run: 140, spacing: 58, think: [0.5, 1], patience: null, coins: 0, jump: null,
    attacks: [
      { move: 'nalet', range: [0, 170], weight: 5, cooldown: 1.3, anyHeight: true },
      { move: 'pisk', range: [30, 200], weight: 2, cooldown: 3.4, anyHeight: true },
    ],
  },
  mimik: {
    name: 'Truhlík', nestvura: true, w: 24, h: 20, hp: 190, poise: 120, poiseRegen: 9, stagger: 1.6, defeat: 'death', steadfast: true, sleeps: { wake: 40, opener: 'klapnuti' },
    walk: 58, run: 112, spacing: 50, think: [0.4, 0.8], patience: null, coins: 25, jump: null,
    attacks: [
      { move: 'klapnuti', range: [0, 24], weight: 5, cooldown: 0.6 },
      { move: 'jazyk', range: [26, 78], weight: 5, cooldown: 1.8 },
      { move: 'mince', range: [80, 260], weight: 4, cooldown: 2.4 },
    ],
  },
  havir: {
    name: 'Zasypaný havíř', nestvura: true, w: 17, h: 33, hp: 200, poise: 125, poiseRegen: 9, stagger: 1.3, defeat: 'death', steadfast: true,
    walk: 44, run: 82, spacing: 54, think: [0.45, 0.85], patience: null, coins: 5, jump: null,
    attacks: [
      { move: 'krumpac', range: [6, 36], weight: 5, cooldown: 0.8 },
      { move: 'podseknuti', range: [0, 34], weight: 4, cooldown: 1.6 },
      { move: 'kahan', range: [80, 280], weight: 4, cooldown: 2.8, anyHeight: true },
    ],
  },
  pavouk: {
    name: 'Drúzový pavouk', nestvura: true, w: 32, h: 20, hp: 210, poise: 110, poiseRegen: 9, stagger: 1.4, defeat: 'death', sight: 280,
    walk: 70, run: 132, spacing: 66, think: [0.35, 0.8], patience: 4, counter: 'escape', steadfast: true, coins: 0, jump: null,
    attacks: [
      { move: 'kusadla', range: [0, 26], weight: 5, cooldown: 0.6 },
      { move: 'pavucina', range: [60, 280], weight: 4, cooldown: 3, anyHeight: true },
      { move: 'seskok', range: [40, 190], weight: 4, cooldown: 3 },
    ],
  },
  golem: {
    name: 'Důlní golem', nestvura: true, w: 32, h: 44, hp: 430, poise: 210, poiseRegen: 10, stagger: 1.9, defeat: 'death', steadfast: true, turn: 0.6,
    walk: 30, run: 54, spacing: 54, think: [0.55, 1], patience: null, coins: 0, jump: null, perch: 'pest',
    attacks: [
      { move: 'pest', range: [0, 42], weight: 5, cooldown: 0.8 },
      { move: 'dupnuti', range: [30, 240], weight: 4, cooldown: 4 },
      { move: 'balvan', range: [90, 300], weight: 4, cooldown: 3.2, anyHeight: true },
    ],
  },
  ork: {
    name: 'Ork s rozcestníkem', nestvura: true, w: 24, h: 40, hp: 340, poise: 165, poiseRegen: 9, stagger: 1.4, defeat: 'knockout', steadfast: true,
    walk: 54, run: 104, spacing: 60, think: [0.4, 0.8], patience: null, coins: 14, jump: null, burst: 0.25, perch: 'rozcesti',
    phases: [{ below: 0.4, pause: 0.8, opener: 'rozbeh' }],
    attacks: [
      { move: 'rozcesti', range: [4, 46], weight: 5, cooldown: 0.8 },
      { move: 'smerovka', range: [0, 48], weight: 4, cooldown: 1.4 },
      { move: 'rozbeh', range: [70, 300], weight: 4, cooldown: 4.5 },
    ],
  },
  bedlak: {
    name: 'Bedlák', nestvura: true, w: 20, h: 28, hp: 165, poise: 95, poiseRegen: 8, stagger: 1.5, defeat: 'death', steadfast: true,
    walk: 40, run: 76, spacing: 52, think: [0.5, 0.9], patience: null, coins: 0, jump: null,
    attacks: [
      { move: 'klobouk', range: [0, 28], weight: 5, cooldown: 0.8 },
      { move: 'vytrusy', range: [50, 240], weight: 4, cooldown: 2.6, anyHeight: true },
    ],
  },
  // --- strážci pater ---
  baba: {
    name: 'Bedlí bába', nestvura: true, warden: true, w: 42, h: 58, hp: 800, poise: 190, poiseRegen: 10, stagger: 1.7, defeat: 'death', steadfast: true, sight: 420,
    walk: 34, run: 70, spacing: 60, think: [0.45, 0.85], patience: null, coins: 45, jump: null, perch: 'kloboucnice', burst: 0.2,
    phases: [{ below: 0.5, pause: 0.75, opener: 'podhoubi' }],
    attacks: [
      { move: 'kloboucnice', range: [0, 36], weight: 5, cooldown: 0.7 },
      { move: 'mracno', range: [60, 320], weight: 4, cooldown: 2.6, anyHeight: true },
      { move: 'podhoubi', range: [40, 340], weight: 4, cooldown: 4.5, anyHeight: true },
    ],
  },
  obr: {
    name: 'Rampouchový obr', nestvura: true, warden: true, w: 42, h: 58, hp: 860, poise: 230, poiseRegen: 10, stagger: 1.9, defeat: 'death', steadfast: true, sight: 420, turn: 0.45,
    walk: 34, run: 64, spacing: 62, think: [0.45, 0.85], patience: null, coins: 60, jump: null, perch: 'ledopest',
    phases: [{ below: 0.5, pause: 0.75, opener: 'rampouchy' }],
    attacks: [
      { move: 'ledopest', range: [0, 54], weight: 5, cooldown: 0.8 },
      { move: 'ledotres', range: [50, 340], weight: 4, cooldown: 4 },
      { move: 'rampouchy', range: [40, 340], weight: 4, cooldown: 4.5, anyHeight: true },
    ],
  },
  kralovna: {
    name: 'Jantarová královna', nestvura: true, warden: true, w: 58, h: 44, hp: 1180, poise: 240, poiseRegen: 10, stagger: 1.7, defeat: 'death', steadfast: true, sight: 460, splits: { kind: 'slizek', count: 3 },
    walk: 38, run: 72, spacing: 60, think: [0.45, 0.85], patience: null, coins: 100, jump: null, burst: 0.2,
    phases: [{ below: 0.6, pause: 0.8, opener: 'smola' }, { below: 0.3, pause: 0.65, opener: 'smola' }],
    attacks: [
      { move: 'zezlo', range: [0, 64], weight: 5, cooldown: 0.8 },
      { move: 'dosednuti', range: [30, 215], weight: 5, cooldown: 3 },
      { move: 'smola', range: [40, 360], weight: 3, cooldown: 5, anyHeight: true },
    ],
  },
  krtek: {
    name: 'Krtčí král', nestvura: true, warden: true, w: 38, h: 40, hp: 760, poise: 190, poiseRegen: 10, stagger: 1.7, defeat: 'death', steadfast: true, sight: 420,
    walk: 46, run: 92, spacing: 58, think: [0.45, 0.85], patience: null, coins: 45, jump: null, perch: 'drapy', burst: 0.25,
    phases: [{ below: 0.5, pause: 0.75, opener: 'zaval' }],
    attacks: [
      { move: 'drapy', range: [0, 34], weight: 5, cooldown: 0.6 },
      { move: 'podkop', range: [60, 340], weight: 5, cooldown: 3 },
      { move: 'zaval', range: [40, 340], weight: 4, cooldown: 4.5, anyHeight: true },
    ],
  },
  zvonik: {
    name: 'Hlubinný zvoník', nestvura: true, warden: true, w: 26, h: 54, hp: 1020, poise: 220, poiseRegen: 10, stagger: 1.6, defeat: 'death', steadfast: true, sight: 420, turn: 0.3,
    walk: 42, run: 84, spacing: 62, think: [0.45, 0.85], patience: null, coins: 80, jump: null, perch: 'odbiti', burst: 0.3,
    phases: [{ below: 0.55, pause: 0.8, opener: 'umiracek' }, { below: 0.25, pause: 0.65, opener: 'umiracek' }],
    attacks: [
      { move: 'odbiti', range: [8, 54], weight: 5, cooldown: 0.8 },
      { move: 'rozhoupani', range: [0, 58], weight: 4, cooldown: 1.6 },
      { move: 'ozvuk', range: [60, 340], weight: 4, cooldown: 4 },
      { move: 'umiracek', range: [30, 340], weight: 3, cooldown: 6, phase: 2, anyHeight: true },
    ],
  },
  san: {
    name: 'Slojová saň', nestvura: true, warden: true, w: 54, h: 44, hp: 1240, poise: 260, poiseRegen: 10, stagger: 1.8, defeat: 'death', steadfast: true, sight: 460, turn: 0.45,
    walk: 40, run: 78, spacing: 70, think: [0.45, 0.85], patience: null, coins: 140, jump: null, perch: 'tesaky', burst: 0.25,
    phases: [{ below: 0.6, pause: 0.8, opener: 'zar' }, { below: 0.3, pause: 0.65, opener: 'zar' }],
    attacks: [
      { move: 'tesaky', range: [0, 44], weight: 5, cooldown: 0.7 },
      { move: 'ocas', range: [0, 48], weight: 4, cooldown: 2 },
      { move: 'plamen', range: [20, 118], weight: 4, cooldown: 4 },
      { move: 'zar', range: [40, 360], weight: 3, cooldown: 5.5, anyHeight: true },
    ],
  },
};
const NONE = { x: 0, y: 0, w: 0, h: 0 };
export const DEEP_MOVES = {
  // Netopýr
  nalet:     { startup: 0.62, active: 0.60, recovery: 0.80, swoop: 330, box: { x: -10, y: -16, w: 20, h: 18 },
               damage: 9, guardDamage: 14, knock: [110, -70], stun: 0.24, hitstop: 0.05 },
  pisk:      { startup: 0.74, active: 0.06, recovery: 0.70, box: NONE,
               damage: 7, guardDamage: 10, knock: [60, -30], stun: 0.30, hitstop: 0.04, throw: { kind: 'pisk', speed: 170, y: 8, gravity: 0, damage: 16, poise: 30 } },
  // Truhlík: víko, jazyk, plivnutí mincí
  klapnuti:  { startup: 0.62, active: 0.10, recovery: 0.75, box: { x: 2, y: -30, w: 34, h: 28 },
               damage: 19, guardDamage: 34, lunge: 150, knock: [180, -100], stun: 0.34, hitstop: 0.10, armor: 0.5, telegraph: 'heavy' },
  jazyk:     { startup: 0.70, active: 0.14, recovery: 0.80, box: { x: 8, y: -19, w: 84, h: 12 },
               damage: 13, guardDamage: 22, knock: [-150, -60], stun: 0.32, hitstop: 0.07, armor: 0.5 },
  mince:     { startup: 0.72, active: 0.06, recovery: 0.70, hits: 3, again: 0.34, box: NONE,
               damage: 7, guardDamage: 10, knock: [80, -30], stun: 0.20, hitstop: 0.04, throw: { kind: 'mince', speed: 250, y: 18, damage: 14, poise: 24 } },
  // Zasypaný havíř
  krumpac:   { startup: 0.76, active: 0.12, recovery: 0.95, box: { x: 6, y: -52, w: 44, h: 52 },
               damage: 23, guardDamage: 46, lunge: 70, knock: [170, -130], stun: 0.38, hitstop: 0.11, armor: 0.5, telegraph: 'heavy' },
  podseknuti:{ startup: 0.58, active: 0.12, recovery: 0.70, box: { x: 2, y: -15, w: 44, h: 14 },
               damage: 14, guardDamage: 24, lunge: 90, knock: [120, -110], stun: 0.30, hitstop: 0.07 },
  kahan:     { startup: 0.82, active: 0.06, recovery: 0.70, box: NONE,
               damage: 13, guardDamage: 22, knock: [110, -90], stun: 0.30, hitstop: 0.07, throw: { kind: 'kahan', speed: 220, y: 34, damage: 34, poise: 60 } },
  // Drúzový pavouk
  kusadla:   { startup: 0.50, active: 0.10, recovery: 0.60, box: { x: 10, y: -22, w: 32, h: 20 },
               damage: 14, guardDamage: 24, lunge: 170, knock: [150, -60], stun: 0.28, hitstop: 0.07 },
  pavucina:  { startup: 0.80, active: 0.06, recovery: 0.70, box: NONE,
               damage: 7, guardDamage: 16, knock: [10, 0], stun: 0.75, hitstop: 0.05, throw: { kind: 'pavucina', speed: 210, y: 18, gravity: 60, damage: 18, poise: 70 } },
  seskok:    { startup: 0.92, active: 0.60, recovery: 0.95, vault: true, swoop: 350, leapAt: 0.40, leapTime: 0.30, box: { x: -20, y: -18, w: 40, h: 19 },
               damage: 19, guardDamage: 36, knock: [190, -130], stun: 0.36, hitstop: 0.10, armor: true, telegraph: 'heavy' },
  // Důlní golem
  pest:      { startup: 0.86, active: 0.13, recovery: 1.05, box: { x: 6, y: -56, w: 54, h: 56 },
               damage: 28, guardDamage: 58, lunge: 60, knock: [230, -150], stun: 0.42, hitstop: 0.13, armor: true, telegraph: 'heavy' },
  dupnuti:   { startup: 0.92, active: 0.12, recovery: 1.00, wave: 200, box: NONE,
               damage: 20, knock: [120, -210], stun: 0.36, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  balvan:    { startup: 1.00, active: 0.06, recovery: 0.95, box: NONE,
               damage: 21, guardDamage: 44, knock: [220, -110], stun: 0.38, hitstop: 0.10, armor: 0.5, telegraph: 'heavy', throw: { kind: 'balvan', speed: 230, y: 50, damage: 70, poise: 130 } },
  // Ork: sloup s ukazateli
  rozcesti:  { startup: 0.74, active: 0.13, recovery: 0.90, box: { x: 6, y: -58, w: 52, h: 58 },
               damage: 24, guardDamage: 50, lunge: 100, knock: [200, -140], stun: 0.40, hitstop: 0.12, armor: 0.5, telegraph: 'heavy' },
  smerovka:  { startup: 0.60, active: 0.12, recovery: 0.75, box: { x: 2, y: -34, w: 58, h: 20 },
               damage: 17, guardDamage: 32, lunge: 80, knock: [270, -70], stun: 0.32, hitstop: 0.09, armor: 0.6 },
  rozbeh:    { startup: 0.80, active: 1.10, recovery: 0.80, run: 270, box: { x: -4, y: -36, w: 26, h: 34 },
               damage: 23, knock: [290, -180], stun: 0.44, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 2.2 },
  // Krtčí král
  drapy:     { startup: 0.64, active: 0.12, recovery: 0.75, hits: 2, again: 0.42, box: { x: 6, y: -44, w: 48, h: 42 },
               damage: 17, guardDamage: 30, lunge: 120, knock: [170, -80], stun: 0.30, hitstop: 0.09, armor: 0.4 },
  podkop:    { startup: 1.20, active: 0.14, recovery: 1.05, blink: { at: 0.62, behind: 8 }, box: { x: -30, y: -54, w: 60, h: 54 },
               damage: 25, knock: [120, -270], stun: 0.44, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable' },
  zaval:     { startup: 0.90, active: 0.12, recovery: 1.05, sigil: { kind: 'zaval', delay: 0.78, count: 4, gap: 62, w: 34, h: 90, stagger: 0.18 }, box: NONE,
               damage: 21, knock: [90, 60], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Hlubinný zvoník
  odbiti:    { startup: 0.82, active: 0.14, recovery: 0.95, box: { x: 8, y: -66, w: 60, h: 66 },
               damage: 28, guardDamage: 58, lunge: 90, knock: [220, -150], stun: 0.42, hitstop: 0.13, armor: 0.4, telegraph: 'heavy' },
  rozhoupani:{ startup: 0.68, active: 0.13, recovery: 0.75, hits: 2, again: 0.46, box: { x: 4, y: -40, w: 66, h: 26 },
               damage: 18, guardDamage: 32, lunge: 80, knock: [230, -70], stun: 0.32, hitstop: 0.09, armor: 0.4 },
  ozvuk:     { startup: 0.90, active: 0.12, recovery: 0.95, wave: 235, box: NONE,
               damage: 20, knock: [130, -220], stun: 0.38, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  umiracek:  { startup: 0.95, active: 0.12, recovery: 1.10, sigil: { kind: 'kruh', delay: 0.72, count: 5, gap: 72, w: 44, h: 78, stagger: 0.24 }, box: NONE,
               damage: 22, knock: [60, -230], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Slojová saň
  tesaky:    { startup: 0.66, active: 0.12, recovery: 0.80, box: { x: 18, y: -46, w: 52, h: 44 },
               damage: 26, guardDamage: 50, lunge: 150, knock: [230, -110], stun: 0.38, hitstop: 0.12, armor: 0.4, telegraph: 'heavy' },
  ocas:      { startup: 0.74, active: 0.16, recovery: 0.85, box: { x: -10, y: -16, w: 96, h: 15 },
               damage: 21, guardDamage: 40, knock: [240, -130], stun: 0.36, hitstop: 0.10, armor: 0.5 },
  plamen:    { startup: 1.05, active: 0.55, recovery: 1.15, through: true, box: { x: 26, y: -48, w: 124, h: 48 },
               damage: 27, knock: [260, -130], stun: 0.44, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  zar:       { startup: 0.95, active: 0.12, recovery: 1.10, sigil: { kind: 'zar', delay: 0.74, count: 5, gap: 70, w: 38, h: 84, stagger: 0.2 }, box: NONE,
               damage: 24, knock: [70, -250], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Bedlák a Bedlí bába
  klobouk:   { startup: 0.62, active: 0.12, recovery: 0.80, box: { x: 2, y: -32, w: 34, h: 32 },
               damage: 15, guardDamage: 28, lunge: 110, knock: [160, -90], stun: 0.32, hitstop: 0.08, armor: 0.6 },
  vytrusy:   { startup: 0.86, active: 0.06, recovery: 0.80, hits: 2, again: 0.40, box: NONE,
               damage: 9, guardDamage: 14, knock: [60, -40], stun: 0.34, hitstop: 0.05, throw: { kind: 'vytrus', speed: 115, y: 24, gravity: 0, damage: 18, poise: 34 } },
  kloboucnice:{ startup: 0.78, active: 0.14, recovery: 0.95, box: { x: 6, y: -62, w: 56, h: 62 },
               damage: 24, guardDamage: 48, lunge: 90, knock: [220, -130], stun: 0.40, hitstop: 0.12, armor: 0.4, telegraph: 'heavy' },
  mracno:    { startup: 0.84, active: 0.06, recovery: 0.90, hits: 3, again: 0.38, box: NONE,
               damage: 12, guardDamage: 18, knock: [80, -50], stun: 0.32, hitstop: 0.05, throw: { kind: 'vytrus', speed: 150, y: 44, gravity: 0, damage: 24, poise: 40 } },
  podhoubi:  { startup: 0.90, active: 0.12, recovery: 1.05, sigil: { kind: 'houby', delay: 0.72, count: 5, gap: 62, w: 32, h: 46, stagger: 0.14 }, box: NONE,
               damage: 20, knock: [60, -250], stun: 0.40, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Rampouchový obr
  ledopest:  { startup: 0.88, active: 0.13, recovery: 1.00, box: { x: 8, y: -74, w: 70, h: 74 },
               damage: 27, guardDamage: 56, lunge: 70, knock: [240, -150], stun: 0.42, hitstop: 0.13, armor: true, telegraph: 'heavy' },
  ledotres:  { startup: 0.92, active: 0.12, recovery: 0.95, wave: 215, box: NONE,
               damage: 20, knock: [120, -210], stun: 0.36, hitstop: 0.09, armor: true, unblockable: true, telegraph: 'unblockable' },
  rampouchy: { startup: 0.90, active: 0.12, recovery: 1.05, sigil: { kind: 'rampouch', delay: 0.74, count: 5, gap: 58, w: 26, h: 100, stagger: 0.16 }, box: NONE,
               damage: 21, knock: [70, 60], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
  // Jantarová královna
  zezlo:     { startup: 0.72, active: 0.14, recovery: 0.85, box: { x: 14, y: -34, w: 82, h: 26 },
               damage: 24, guardDamage: 44, knock: [220, -90], stun: 0.36, hitstop: 0.11, armor: 0.5, telegraph: 'heavy' },
  dosednuti: { startup: 1.00, active: 0.60, recovery: 1.10, vault: true, swoop: 340, leapAt: 0.50, leapTime: 0.30, box: { x: -36, y: -34, w: 72, h: 35 },
               damage: 27, guardDamage: 58, knock: [250, -160], stun: 0.44, hitstop: 0.13, armor: true, telegraph: 'heavy' },
  smola:     { startup: 0.92, active: 0.12, recovery: 1.05, sigil: { kind: 'smola', delay: 0.74, count: 5, gap: 66, w: 36, h: 62, stagger: 0.18 }, box: NONE,
               damage: 22, knock: [60, -240], stun: 0.42, hitstop: 0.10, armor: true, unblockable: true, telegraph: 'unblockable' },
};
