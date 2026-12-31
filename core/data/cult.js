/**
 * Kult Nedoznělých a jeho čtyři Hlasy. Každý Hlas má schopnost, která mění pravidlo boje:
 *   move.ledger    { base, share, cap }: po dobu nápřahu ho rány nebolí, jen se sčítají, a pak je vrátí. Když mu nikdo nic nedá, zavrávorá.
 *   enemy.wards    { kind, count, again, stun }: nezranitelný, dokud stojí jeho svíce
 *   move.seal      vteřiny, na které hrdina po zásahu zapomene jednu dovednost
 *   enemy.returns  { hp: [podíl po 1. návratu, po 2.], after }: po smrti se vrátí a pamatuje si, čím umřel
 */
const boss = { nestvura: true, kult: true, warden: true, defeat: 'death', steadfast: true, sight: 440, poiseRegen: 10, patience: null, jump: null, think: [0.45, 0.85] };
export const CULT_ENEMIES = {
  nedoznely: {
    name: 'Nedoznělý', nestvura: true, kult: true, w: 14, h: 40, hp: 125, poise: 52, poiseRegen: 12, stagger: 1.3, defeat: 'death', sight: 260,
    walk: 48, run: 104, spacing: 46, think: [0.5, 1.0], patience: 5, counter: 'srpek', coins: 5, jump: 260, perch: 'srpek',
    bursts: { kind: 'dozneni', move: 'dozneni', delay: 1.05, w: 70, h: 44 },
    attacks: [{ move: 'srpek', range: [0, 26], weight: 5, cooldown: 0.6 }, { move: 'poklona', range: [40, 120], weight: 3, cooldown: 3 }],
  },
  septac: {
    name: 'Šeptač', nestvura: true, kult: true, w: 14, h: 42, hp: 95, poise: 40, poiseRegen: 10, stagger: 1.5, defeat: 'death', sight: 320,
    walk: 44, run: 84, spacing: 150, think: [0.7, 1.3], patience: 4, counter: 'odstrceni', coins: 7, jump: 260,
    attacks: [{ move: 'slovo', range: [60, 260], weight: 5, cooldown: 1.8 }, { move: 'septani', range: [40, 260], weight: 3, cooldown: 4.5, anyHeight: true }, { move: 'odstrceni', range: [0, 24], weight: 4, cooldown: 1.5 }],
  },
  plamen: { name: 'Svíce', nestvura: true, kult: true, w: 12, h: 34, hp: 16, poise: 40, poiseRegen: 0, stagger: 1, defeat: 'death', steadfast: true, sight: 0, walk: 0, run: 0, spacing: 0, think: [9, 9], patience: null, coins: 0, jump: null, attacks: [] },
  uctar: {
    ...boss, name: 'Ambrož Úrok', w: 34, h: 48, hp: 700, poise: 210, stagger: 1.7, walk: 40, run: 80, spacing: 56, coins: 90, perch: 'pocitadlo', burst: 0.2,
    phases: [{ below: 0.5, pause: 0.75, opener: 'kniha' }],
    attacks: [{ move: 'pocitadlo', range: [0, 46], weight: 5, cooldown: 0.8 }, { move: 'mesec', range: [70, 300], weight: 4, cooldown: 2.6 }, { move: 'kniha', range: [0, 200], weight: 6, cooldown: 7 }],
  },
  bozena: {
    ...boss, name: 'Božena Devět plamínků', w: 22, h: 54, hp: 560, poise: 180, stagger: 1.7, walk: 44, run: 86, spacing: 70, coins: 100, perch: 'zhasinadlo', burst: 0.2,
    wards: { kind: 'plamen', count: 3, again: 9, stun: 3.2 }, phases: [{ below: 0.5, pause: 0.7, opener: 'plameny' }],
    attacks: [{ move: 'zhasinadlo', range: [4, 62], weight: 5, cooldown: 0.8 }, { move: 'vosk', range: [60, 340], weight: 4, cooldown: 3.5, anyHeight: true }, { move: 'plameny', range: [40, 340], weight: 3, cooldown: 4.5, anyHeight: true, phase: 2 }],
  },
  vratislav: {
    ...boss, name: 'Vratislav Cizí ruka', w: 18, h: 50, hp: 860, poise: 200, stagger: 1.6, walk: 56, run: 112, spacing: 54, coins: 110, perch: 'kop', burst: 0.35,
    phases: [{ below: 0.6, pause: 0.75, opener: 'ruce' }, { below: 0.3, pause: 0.6, opener: 'ruce' }],
    attacks: [{ move: 'kop', range: [0, 34], weight: 5, cooldown: 0.6 }, { move: 'celo', range: [70, 300], weight: 4, cooldown: 3 }, { move: 'ruce', range: [30, 340], weight: 5, cooldown: 3.4, anyHeight: true }],
  },
  ludmila: {
    ...boss, name: 'Ludmila Včerejší', w: 14, h: 44, hp: 520, poise: 170, stagger: 1.6, walk: 60, run: 124, spacing: 50, coins: 160, perch: 'srpy', burst: 0.4,
    returns: { hp: [0.7, 0.55], after: 1.7 },
    attacks: [{ move: 'srpy', range: [0, 32], weight: 5, cooldown: 0.5 }, { move: 'predevcirem', range: [60, 300], weight: 4, cooldown: 3 }, { move: 'hodiny', range: [40, 340], weight: 3, cooldown: 5, anyHeight: true }],
  },
};
const NONE = { x: 0, y: 0, w: 0, h: 0 }, HOT = { armor: true, unblockable: true, telegraph: 'unblockable' };
export const CULT_MOVES = {
  srpek:     { startup: 0.50, active: 0.10, recovery: 0.60, box: { x: 4, y: -36, w: 34, h: 34 }, damage: 17, guardDamage: 26, lunge: 90, knock: [130, -70], stun: 0.28, hitstop: 0.07 },
  poklona:   { startup: 0.72, active: 0.14, recovery: 0.85, box: { x: 0, y: -18, w: 34, h: 18 }, damage: 20, guardDamage: 32, lunge: 330, knock: [160, -140], stun: 0.34, hitstop: 0.08, armor: 0.6, telegraph: 'heavy' },
  dozneni:   { startup: 0, active: 0.12, recovery: 0, box: { x: -35, y: -44, w: 70, h: 44 }, damage: 16, poise: 40, knock: [150, -120], stun: 0.32, hitstop: 0.08, unblockable: true },
  slovo:     { startup: 0.72, active: 0.06, recovery: 0.75, box: NONE, damage: 13, guardDamage: 20, knock: [100, -50], stun: 0.28, hitstop: 0.06, throw: { kind: 'slovo', speed: 190, y: 24, gravity: 0, damage: 26, poise: 40 } },
  septani:   { startup: 0.85, active: 0.10, recovery: 0.95, sigil: { kind: 'kruh', delay: 0.76, count: 2, gap: 60, w: 40, h: 60, stagger: 0.2 }, box: NONE, damage: 15, knock: [50, -200], stun: 0.36, hitstop: 0.08, unblockable: true, telegraph: 'unblockable' },
  odstrceni: { startup: 0.48, active: 0.10, recovery: 0.70, box: { x: 0, y: -34, w: 28, h: 28 }, damage: 8, guardDamage: 16, knock: [260, -60], stun: 0.26, hitstop: 0.06 },
  // Ambrož Úrok
  pocitadlo: { startup: 0.76, active: 0.13, recovery: 0.95, box: { x: 6, y: -54, w: 52, h: 54 }, damage: 24, guardDamage: 48, lunge: 90, knock: [210, -130], stun: 0.38, hitstop: 0.12, armor: 0.5, telegraph: 'heavy' },
  mesec:     { startup: 0.74, active: 0.06, recovery: 0.75, hits: 3, again: 0.36, box: NONE, damage: 10, guardDamage: 14, knock: [90, -40], stun: 0.24, hitstop: 0.05, throw: { kind: 'mince', speed: 260, y: 28, damage: 20, poise: 30 } },
  kniha:     { startup: 2.30, active: 0.12, recovery: 1.10, ledger: { base: 10, share: 0.45, cap: 52 }, sigil: { kind: 'splatka', delay: 0.72, count: 3, gap: 58, w: 38, h: 96, stagger: 0.16 }, box: NONE, damage: 10, knock: [80, 60], stun: 0.42, hitstop: 0.12, ...HOT },
  // Božena
  zhasinadlo:{ startup: 0.72, active: 0.13, recovery: 0.85, box: { x: 8, y: -36, w: 66, h: 24 }, damage: 20, guardDamage: 38, lunge: 70, knock: [220, -80], stun: 0.34, hitstop: 0.10, armor: 0.5 },
  vosk:      { startup: 0.86, active: 0.12, recovery: 0.95, sigil: { kind: 'smola', delay: 0.76, count: 4, gap: 62, w: 34, h: 56, stagger: 0.18 }, box: NONE, damage: 19, knock: [60, -220], stun: 0.40, hitstop: 0.09, ...HOT },
  plameny:   { startup: 0.95, active: 0.12, recovery: 1.05, sigil: { kind: 'zar', delay: 0.76, count: 5, gap: 68, w: 36, h: 84, stagger: 0.2 }, box: NONE, damage: 22, knock: [70, -240], stun: 0.42, hitstop: 0.10, ...HOT },
  // Vratislav: ruce má svázané, uhodí tě ty druhé
  kop:       { startup: 0.56, active: 0.11, recovery: 0.65, hits: 2, again: 0.40, box: { x: 4, y: -34, w: 42, h: 26 }, damage: 15, guardDamage: 26, lunge: 110, knock: [180, -70], stun: 0.28, hitstop: 0.08, armor: 0.5 },
  celo:      { startup: 0.80, active: 0.90, recovery: 0.90, run: 300, box: { x: -2, y: -44, w: 24, h: 34 }, damage: 22, knock: [270, -170], stun: 0.42, hitstop: 0.12, wallStagger: 2.2, ...HOT },
  ruce:      { startup: 0.82, active: 0.12, recovery: 0.85, seal: 4, sigil: { kind: 'ruce', delay: 0.80, count: 4, gap: 56, w: 34, h: 58, stagger: 0.16 }, box: NONE, damage: 15, knock: [30, -170], stun: 0.44, hitstop: 0.10, ...HOT },
  // Ludmila
  srpy:      { startup: 0.54, active: 0.10, recovery: 0.60, hits: 2, again: 0.38, box: { x: 2, y: -40, w: 38, h: 38 }, damage: 15, guardDamage: 26, lunge: 130, knock: [150, -70], stun: 0.28, hitstop: 0.08, armor: 0.5 },
  predevcirem:{ startup: 0.98, active: 0.13, recovery: 0.90, blink: { at: 0.42, behind: 26 }, box: { x: 0, y: -48, w: 44, h: 48 }, damage: 23, guardDamage: 44, knock: [210, -140], stun: 0.38, hitstop: 0.11, armor: 0.4, telegraph: 'heavy' },
  hodiny:    { startup: 0.92, active: 0.12, recovery: 1.00, sigil: { kind: 'kruh', delay: 0.72, count: 6, gap: 62, w: 40, h: 74, stagger: 0.22 }, box: NONE, damage: 20, knock: [50, -230], stun: 0.40, hitstop: 0.10, ...HOT },
};
