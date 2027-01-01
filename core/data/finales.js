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
};
