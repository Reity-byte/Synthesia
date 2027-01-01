/*
 * Opponents of the endings (game/endings). Same keys as enemies.js and moves.js, both files spread these tables in.
 *   bow   the blow is a bow to the audience: finished, it wins the crowd; struck during its wind-up, it is a disgrace.
 *         The game (game/endings/slava.js) watches for it, the core only gives it a long, unarmoured wind-up.
 */
export const FINALE_ENEMIES = {
  // Herec, který hraje hrdinovy činy: v každém dějství přidá rekvizitu po někom, koho hrdina porazil.
  povest: {
    name: 'Kryštof Pověst', w: 20, h: 42, hp: 1450, poise: 230, poiseRegen: 12, stagger: 1.25, defeat: 'knockout',
    walk: 70, run: 132, spacing: 62, think: [0.28, 0.55], patience: 7, counter: 'escape', steadfast: true, perch: 'smeknuti', coins: 0, jump: null, burst: 0.25,
    phases: [{ below: 0.68, pause: 0.85, opener: 'plechkotva' }, { below: 0.34, pause: 0.65, opener: 'opona' }],
    attacks: [
      { move: 'berla', range: [14, 66], weight: 5, cooldown: 0.5 },
      { move: 'papzvon', range: [0, 62], weight: 4, cooldown: 2.2 },
      { move: 'smeknuti', range: [0, 30], weight: 2, cooldown: 2.4 },
      { move: 'potlesk', range: [60, 420], weight: 4, cooldown: 11, anyHeight: true },
      { move: 'plechkotva', range: [56, 176], weight: 5, cooldown: 2.6, phase: 2 },
      { move: 'kulisa', range: [50, 420], weight: 4, cooldown: 5, phase: 2 },
      { move: 'opona', range: [30, 420], weight: 6, cooldown: 3.4, phase: 3, anyHeight: true },
    ],
  },
  // Ten, kdo zvoní: hrdinova zapomenutá půlka. Bije lanem od zvonu a zvon rozhoupe nad oběma (game/endings/pravda-bell.js).
  kdozvoni: {
    name: 'Kdo zvoní', w: 16, h: 38, hp: 1850, poise: 220, poiseRegen: 12, stagger: 1.3, defeat: 'knockout',
    walk: 74, run: 142, spacing: 66, think: [0.28, 0.55], patience: 7, counter: 'escape', steadfast: true, perch: 'nahoz', coins: 0, jump: null, burst: 0.25,
    phases: [{ below: 0.68, pause: 0.85, opener: 'zvonit' }, { below: 0.34, pause: 0.65, opener: 'zvonit' }],
    attacks: [
      { move: 'svih', range: [12, 72], weight: 5, cooldown: 0.5 },
      { move: 'uzel', range: [0, 58], weight: 4, cooldown: 2.2 },
      { move: 'nahoz', range: [0, 28], weight: 2, cooldown: 2.4 },
      { move: 'zvonit', range: [0, 420], weight: 4, cooldown: 15, anyHeight: true },
      { move: 'smycka', range: [50, 170], weight: 5, cooldown: 2.8, phase: 2 },
      { move: 'zhoup', range: [70, 420], weight: 4, cooldown: 5, phase: 2 },
      { move: 'hrana', range: [0, 260], weight: 5, cooldown: 4.5, phase: 3, anyHeight: true },
    ],
  },
  // Zbrojmistr, který v každé věci vidí nůž. Chce hřeb z kovadliny a má na něj kleště (uchop hlídá game/endings/dilo.js).
  brus: {
    name: 'Zbrojmistr Brus', w: 22, h: 46, hp: 1450, poise: 260, poiseRegen: 13, stagger: 1.2, defeat: 'knockout',
    walk: 62, run: 124, spacing: 64, think: [0.28, 0.55], patience: 7, counter: 'escape', steadfast: true, perch: 'vypichnout', coins: 0, jump: null, burst: 0.22,
    phases: [{ below: 0.68, pause: 0.85, opener: 'brusko' }, { below: 0.34, pause: 0.68, opener: 'uchop' }],
    attacks: [
      { move: 'radlice', range: [10, 68], weight: 5, cooldown: 0.5 },
      { move: 'prekovat', range: [0, 62], weight: 4, cooldown: 2.2 },
      { move: 'vypichnout', range: [0, 28], weight: 2, cooldown: 2.4 },
      { move: 'vrh', range: [90, 420], weight: 4, cooldown: 4 },
      { move: 'jiskreni', range: [0, 104], weight: 4, cooldown: 5, phase: 2 },
      { move: 'brusko', range: [60, 420], weight: 4, cooldown: 6, phase: 2 },
      { move: 'uchop', range: [50, 420], weight: 5, cooldown: 15, anyHeight: true },
    ],
  },
};
export const FINALE_MOVES = {
  berla:      { startup: 0.50, active: 0.10, recovery: 0.50, box: { x: 8, y: -34, w: 62, h: 12 },
                damage: 25, guardDamage: 30, lunge: 130, knock: [190, -50], stun: 0.30, hitstop: 0.08, armor: 0.4, chain: 'papzvon', chainChance: 0.2 },
  papzvon:    { startup: 0.78, active: 0.13, recovery: 0.80, box: { x: 0, y: -66, w: 62, h: 66 },
                damage: 35, guardDamage: 54, lunge: 60, knock: [200, -150], stun: 0.38, hitstop: 0.12, armor: true, telegraph: 'heavy' },
  smeknuti:    { startup: 0.44, active: 0.16, recovery: 0.60, box: { x: -18, y: -92, w: 46, h: 58 },
                damage: 24, guardDamage: 30, knock: [140, 80], stun: 0.34, hitstop: 0.08, armor: true },
  potlesk:    { startup: 1.70, active: 0.50, recovery: 0.60, box: { x: 0, y: 0, w: 0, h: 0 }, bow: true,
                damage: 0, knock: [0, 0], stun: 0, hitstop: 0 },
  plechkotva: { startup: 0.74, active: 0.24, recovery: 0.85, box: { x: 24, y: -32, w: 150, h: 16 },
                damage: 21, guardDamage: 34, knock: [-320, -80], stun: 0.40, hitstop: 0.08, armor: 0.4, telegraph: 'heavy', chain: 'berla', chainChance: 0.5 },
  kulisa:     { startup: 0.90, active: 1.10, recovery: 0.95, box: { x: 4, y: -58, w: 22, h: 56 },
                damage: 37, run: 285, knock: [290, -170], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 1.8 },
  opona:      { startup: 1.00, active: 0.12, recovery: 0.75, blink: { at: 0.42, behind: 40 }, box: { x: 2, y: -46, w: 50, h: 44 },
                damage: 33, guardDamage: 46, lunge: 110, knock: [210, -120], stun: 0.38, hitstop: 0.11, armor: true, telegraph: 'heavy', chain: 'berla', chainChance: 0.3 },
  svih:       { startup: 0.50, active: 0.10, recovery: 0.48, box: { x: 8, y: -34, w: 70, h: 14 },
                damage: 25, guardDamage: 30, lunge: 110, knock: [190, -50], stun: 0.30, hitstop: 0.08, armor: 0.4, chain: 'uzel', chainChance: 0.2 },
  uzel:       { startup: 0.80, active: 0.13, recovery: 0.82, box: { x: 2, y: -66, w: 62, h: 66 },
                damage: 35, guardDamage: 54, lunge: 50, knock: [200, -150], stun: 0.38, hitstop: 0.12, armor: true, telegraph: 'heavy' },
  nahoz:      { startup: 0.44, active: 0.16, recovery: 0.60, box: { x: -18, y: -92, w: 46, h: 60 },
                damage: 24, guardDamage: 30, knock: [140, 80], stun: 0.34, hitstop: 0.08, armor: true },
  zvonit:     { startup: 1.20, active: 0.25, recovery: 0.75, box: { x: 0, y: 0, w: 0, h: 0 },
                damage: 0, knock: [0, 0], stun: 0, hitstop: 0, armor: true, telegraph: 'heavy' },
  // letí těsně nad prkny: dá se přeskočit
  smycka:     { startup: 0.74, active: 0.24, recovery: 0.88, box: { x: 22, y: -13, w: 146, h: 13 },
                damage: 21, guardDamage: 34, knock: [-320, -90], stun: 0.40, hitstop: 0.08, armor: 0.4, telegraph: 'heavy', chain: 'svih', chainChance: 0.5 },
  zhoup:      { startup: 0.92, active: 1.05, recovery: 0.95, box: { x: -2, y: -52, w: 30, h: 46 },
                damage: 37, run: 300, knock: [290, -170], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 1.8 },
  hrana:      { startup: 0.95, active: 0.14, recovery: 1.00, wave: 225, box: { x: 0, y: 0, w: 0, h: 0 },
                damage: 32, knock: [160, -210], stun: 0.40, hitstop: 0.11, armor: true, unblockable: true, telegraph: 'unblockable' },
  // dolní okraj houpajícího se zvonu: bere hrdinu i toho, kdo ho rozhoupal
  zvonrana:   { startup: 0, active: 9, recovery: 0, box: { x: 0, y: 0, w: 0, h: 0 },
                damage: 38, poise: 999, knock: [300, -190], stun: 0.45, hitstop: 0.14, unblockable: true },
  // Brus: uchop jsou kleště na řetězu, míří na kovadlinu a hrdinu nezraní. Rána během náprahu ho přeruší.
  radlice:    { startup: 0.50, active: 0.11, recovery: 0.52, box: { x: 4, y: -36, w: 66, h: 20 },
                damage: 27, guardDamage: 32, lunge: 120, knock: [190, -50], stun: 0.30, hitstop: 0.08, armor: true, chain: 'prekovat', chainChance: 0.3 },
  prekovat:   { startup: 0.80, active: 0.13, recovery: 0.82, box: { x: 0, y: -70, w: 62, h: 70 },
                damage: 37, guardDamage: 54, lunge: 60, knock: [200, -150], stun: 0.38, hitstop: 0.12, armor: true, telegraph: 'heavy' },
  vypichnout: { startup: 0.44, active: 0.16, recovery: 0.60, box: { x: -18, y: -98, w: 46, h: 62 },
                damage: 24, guardDamage: 30, knock: [140, 80], stun: 0.34, hitstop: 0.08, armor: true },
  vrh:        { startup: 0.58, active: 0.07, recovery: 0.50, hits: 3, again: 0.34, box: { x: 0, y: 0, w: 0, h: 0 },
                damage: 15, guardDamage: 16, knock: [120, -50], stun: 0.24, hitstop: 0.05, throw: { kind: 'nabrouseno', speed: 265, y: 32, gravity: 70, damage: 42, poise: 34 } },
  jiskreni:   { startup: 0.76, active: 0.10, recovery: 0.70, hits: 4, again: 0.20, box: { x: 10, y: -42, w: 92, h: 42 },
                damage: 12, guardDamage: 15, knock: [110, -40], stun: 0.22, hitstop: 0.04, armor: 0.4, telegraph: 'heavy' },
  brusko:     { startup: 0.92, active: 1.15, recovery: 0.95, box: { x: 6, y: -38, w: 32, h: 38 },
                damage: 36, run: 275, knock: [270, -190], stun: 0.42, hitstop: 0.12, armor: true, unblockable: true, telegraph: 'unblockable', wallStagger: 1.8 },
  uchop:      { startup: 1.60, active: 0.35, recovery: 0.60, box: { x: 0, y: 0, w: 0, h: 0 },
                damage: 0, knock: [0, 0], stun: 0, hitstop: 0 },
};
