/*
 * Hero's weapons. Each kind is a way of fighting, not a stronger fist: own rhythm, reach, heavy attack and one trait.
 * Material and rarity come from outside as multipliers: game.heroWeapon = { druh, poskozeni, rychlost, vydrz, rarita, aura, vzhled }.
 *
 *   first, dash, air, heavy, slam   moves (below) used instead of the fists' light1, dashLight, airLight, heavy, slam
 *   charge    s to a full charge     run  multiplier of running speed     dodge  s before the next dodge
 *   trait     one of:
 *     odveta     move used instead of the first blow for a while after a parry
 *     pohotovost after a perfect dodge the heavy attack comes out fully charged at once
 *     nezlomny   nothing by itself; its blows have armour (moves `armor`)
 *     zezadu     multiplier of damage from behind
 *     spicka     { from, by }: multiplier when the target is hit with the far end
 *     rozjezd    { step, max }: each hit of the running combo adds to damage
 *     drtic      multiplier of what blows take from a shield; the heavy breaks it always
 *     sklizen    { under, by }: multiplier against a foe with less than this share of health
 */
export const WEAPONS = {
  mec:       { name: 'Meč', first: 'mec1', dash: 'mecDash', air: 'mecAir', heavy: 'mecHeavy', slam: 'mecSlam', charge: 0.60, run: 1, dodge: 0.22, trait: { odveta: 'mecOdveta' } },
  katana:    { name: 'Katana', first: 'katana1', dash: 'katanaDash', air: 'katanaAir', heavy: 'katanaHeavy', slam: 'katanaSlam', charge: 0.55, run: 1.04, dodge: 0.18, trait: { pohotovost: true } },
  obourucak: { name: 'Obouruční meč', first: 'obourucak1', dash: 'obourucakDash', air: 'obourucakAir', heavy: 'obourucakHeavy', slam: 'obourucakSlam', charge: 0.80, run: 0.9, dodge: 0.30, trait: { nezlomny: true } },
  dyky:      { name: 'Dýky', first: 'dyky1', dash: 'dykyDash', air: 'dykyAir', heavy: 'dykyHeavy', slam: 'dykySlam', charge: 0.42, run: 1.1, dodge: 0.08, trait: { zezadu: 1.5 } },
  kopi:      { name: 'Kopí', first: 'kopi1', dash: 'kopiDash', air: 'kopiAir', heavy: 'kopiHeavy', slam: 'kopiSlam', charge: 0.60, run: 0.98, dodge: 0.22, trait: { spicka: { from: 44, by: 1.3 } } },
  sekera:    { name: 'Sekera', first: 'sekera1', dash: 'sekeraDash', air: 'sekeraAir', heavy: 'sekeraHeavy', slam: 'sekeraSlam', charge: 0.65, run: 0.96, dodge: 0.24, trait: { rozjezd: { step: 0.05, max: 0.4 } } },
  kladivo:   { name: 'Kladivo', first: 'kladivo1', dash: 'kladivoDash', air: 'kladivoAir', heavy: 'kladivoHeavy', slam: 'kladivoSlam', charge: 0.85, run: 0.88, dodge: 0.32, trait: { drtic: 2.5 } },
  kosa:      { name: 'Kosa', first: 'kosa1', dash: 'kosaDash', air: 'kosaAir', heavy: 'kosaHeavy', slam: 'kosaSlam', charge: 0.70, run: 0.96, dodge: 0.24, trait: { sklizen: { under: 0.4, by: 1.4 } } },
};

/*
 * Fields as in moves.js, plus:
 *   heavy    counts as the heavy attack (hero's bonus to heavy blows)
 *   tech     what the heavy attack really does, see src/techniques.js
 *   last     changes for the last of several blows
 *   armor    works for the hero too: the blow costs health but does not stop the attack
 */
export const WEAPON_MOVES = {
  // Meč: rovnováha. Dva seky a bodnutí. Po odražení odveta. Těžký úder pošle vpřed letící řez.
  mec1:       { startup: 0.07, active: 0.08, recovery: 0.19, cancel: 0.05, box: { x: 2, y: -36, w: 38, h: 32 }, damage: 9, poise: 11, lunge: 90, knock: [55, 0], stun: 0.26, hitstop: 0.05, next: 'mec2' },
  mec2:       { startup: 0.07, active: 0.08, recovery: 0.20, cancel: 0.06, box: { x: 2, y: -34, w: 38, h: 30 }, damage: 9, poise: 11, lunge: 100, knock: [60, 0], stun: 0.28, hitstop: 0.05, next: 'mec3' },
  mec3:       { startup: 0.12, active: 0.08, recovery: 0.28, cancel: 0.16, box: { x: 4, y: -26, w: 46, h: 12 }, damage: 16, poise: 20, lunge: 200, knock: [210, -70], stun: 0.42, hitstop: 0.09 },
  mecOdveta:  { startup: 0.04, active: 0.09, recovery: 0.24, cancel: 0.12, box: { x: 2, y: -34, w: 46, h: 28 }, damage: 24, poise: 34, lunge: 260, knock: [160, -60], stun: 0.45, hitstop: 0.12, next: 'mec2' },
  mecDash:    { startup: 0.04, active: 0.10, recovery: 0.21, cancel: 0.06, box: { x: 2, y: -26, w: 42, h: 14 }, damage: 12, poise: 15, lunge: 240, knock: [120, -40], stun: 0.32, hitstop: 0.07, next: 'mec2' },
  mecAir:     { startup: 0.05, active: 0.10, recovery: 0.13, cancel: 0.03, box: { x: -4, y: -36, w: 40, h: 40 }, damage: 9, poise: 9, knock: [45, -45], stun: 0.22, hitstop: 0.05, hover: -95 },
  mecHeavy:   { startup: 0.10, active: 0.10, recovery: 0.32, cancel: 0.20, box: { x: 0, y: -46, w: 42, h: 46 }, damage: 16, poise: 26, lunge: 120, knock: [170, -120], stun: 0.42, hitstop: 0.09, chargeScale: 1.8, heavy: true,
                tech: 'srp', shot: { speed: 340, life: [0.14, 0.62], damage: 12, poise: 16 } },
  mecSlam:    { startup: 0.12, active: 0.09, recovery: 0.24, cancel: 0.13, box: { x: -16, y: -20, w: 48, h: 22 }, damage: 17, poise: 26, knock: [130, -170], stun: 0.40, hitstop: 0.09, dive: 440 },

  // Katana: krátké rychlé řezy z pochvy, malá síla do výdrže. Těžký úder je blesk k soupeři a hned zpátky.
  katana1:    { startup: 0.05, active: 0.06, recovery: 0.16, cancel: 0.03, box: { x: 2, y: -30, w: 42, h: 20 }, damage: 7, poise: 7, lunge: 120, knock: [35, 0], stun: 0.22, hitstop: 0.035, next: 'katana2' },
  katana2:    { startup: 0.045, active: 0.06, recovery: 0.16, cancel: 0.03, box: { x: 2, y: -40, w: 40, h: 38 }, damage: 7, poise: 7, lunge: 120, knock: [35, 0], stun: 0.22, hitstop: 0.035, next: 'katana3' },
  katana3:    { startup: 0.05, active: 0.06, recovery: 0.17, cancel: 0.04, box: { x: 2, y: -36, w: 42, h: 34 }, damage: 8, poise: 8, lunge: 130, knock: [40, 0], stun: 0.24, hitstop: 0.04, next: 'katana4' },
  katana4:    { startup: 0.13, active: 0.08, recovery: 0.27, cancel: 0.17, box: { x: 0, y: -30, w: 52, h: 18 }, damage: 16, poise: 15, lunge: 280, knock: [150, -60], stun: 0.40, hitstop: 0.10 },
  katanaDash: { startup: 0.03, active: 0.09, recovery: 0.18, cancel: 0.04, box: { x: -6, y: -28, w: 48, h: 18 }, damage: 12, poise: 11, lunge: 320, knock: [70, -20], stun: 0.30, hitstop: 0.07, next: 'katana2' },
  katanaAir:  { startup: 0.04, active: 0.09, recovery: 0.11, cancel: 0.02, box: { x: -4, y: -36, w: 42, h: 42 }, damage: 8, poise: 7, knock: [40, -50], stun: 0.22, hitstop: 0.045, hover: -105 },
  katanaHeavy:{ startup: 0.08, active: 0.15, recovery: 0.26, cancel: 0.12, box: { x: -4, y: -38, w: 46, h: 40 }, damage: 19, poise: 20, knock: [60, -40], stun: 0.50, hitstop: 0.12, chargeScale: 2.1, heavy: true,
                tech: 'blesk', range: [125, 190] },
  katanaSlam: { startup: 0.10, active: 0.08, recovery: 0.20, cancel: 0.10, box: { x: -8, y: -24, w: 44, h: 26 }, damage: 15, poise: 18, knock: [90, -120], stun: 0.36, hitstop: 0.08, dive: 480 },

  // Obouručák: dvě obrovské rány. Rozmach se nedá přerušit, ale stojí život. Těžký úder je skok a gilotina.
  obourucak1: { startup: 0.21, active: 0.11, recovery: 0.32, cancel: 0.16, box: { x: -6, y: -34, w: 60, h: 28 }, damage: 21, poise: 30, lunge: 130, knock: [150, -40], stun: 0.40, hitstop: 0.10, armor: 0.4, next: 'obourucak2' },
  obourucak2: { startup: 0.24, active: 0.12, recovery: 0.42, cancel: 0.28, box: { x: -4, y: -58, w: 58, h: 60 }, damage: 28, poise: 40, lunge: 140, knock: [220, -130], stun: 0.46, hitstop: 0.13, armor: 0.3 },
  obourucakDash: { startup: 0.12, active: 0.12, recovery: 0.30, cancel: 0.16, box: { x: 0, y: -28, w: 58, h: 14 }, damage: 20, poise: 28, lunge: 260, knock: [190, -50], stun: 0.38, hitstop: 0.10, armor: true, next: 'obourucak2' },
  obourucakAir: { startup: 0.12, active: 0.12, recovery: 0.20, cancel: 0.10, box: { x: -14, y: -44, w: 62, h: 52 }, damage: 16, poise: 20, knock: [90, -40], stun: 0.32, hitstop: 0.08, hover: -60 },
  obourucakHeavy: { startup: 0.30, active: 0.12, recovery: 0.46, cancel: 0.32, box: { x: -8, y: -56, w: 68, h: 58 }, damage: 27, poise: 44, knock: [230, -190], stun: 0.50, hitstop: 0.16, chargeScale: 2, heavy: true, armor: true,
                tech: 'gilotina', leap: { at: 0.09, up: 290, gravity: 1300, far: 210, stop: 34 } },
  obourucakSlam: { startup: 0.16, active: 0.11, recovery: 0.34, cancel: 0.24, box: { x: -30, y: -26, w: 74, h: 28 }, damage: 24, poise: 38, knock: [160, -210], stun: 0.46, hitstop: 0.12, dive: 470, armor: true },

  // Dýky: pět drobných ran, krátký dosah, úskok skoro hned znovu. Těžký úder zmizí a vynoří se soupeři v zádech.
  dyky1:      { startup: 0.035, active: 0.05, recovery: 0.12, cancel: 0.02, box: { x: 2, y: -26, w: 25, h: 14 }, damage: 4, poise: 5, lunge: 130, knock: [22, 0], stun: 0.18, hitstop: 0.025, next: 'dyky2' },
  dyky2:      { startup: 0.035, active: 0.05, recovery: 0.12, cancel: 0.02, box: { x: 2, y: -28, w: 25, h: 16 }, damage: 4, poise: 5, lunge: 130, knock: [22, 0], stun: 0.18, hitstop: 0.025, next: 'dyky3' },
  dyky3:      { startup: 0.035, active: 0.05, recovery: 0.12, cancel: 0.02, box: { x: 2, y: -24, w: 26, h: 16 }, damage: 5, poise: 5, lunge: 140, knock: [22, 0], stun: 0.18, hitstop: 0.025, next: 'dyky4' },
  dyky4:      { startup: 0.04, active: 0.05, recovery: 0.13, cancel: 0.03, box: { x: 2, y: -34, w: 25, h: 28 }, damage: 5, poise: 6, lunge: 140, knock: [25, 0], stun: 0.20, hitstop: 0.03, next: 'dyky5' },
  dyky5:      { startup: 0.08, active: 0.07, recovery: 0.20, cancel: 0.11, box: { x: 0, y: -28, w: 31, h: 20 }, damage: 11, poise: 13, lunge: 220, knock: [150, -50], stun: 0.36, hitstop: 0.07 },
  dykyDash:   { startup: 0.025, active: 0.08, recovery: 0.13, cancel: 0.02, box: { x: -4, y: -24, w: 32, h: 18 }, damage: 8, poise: 9, lunge: 300, knock: [40, 0], stun: 0.26, hitstop: 0.05, next: 'dyky2' },
  dykyAir:    { startup: 0.03, active: 0.06, recovery: 0.08, cancel: 0.01, box: { x: -4, y: -30, w: 30, h: 34 }, damage: 5, poise: 5, knock: [25, -50], stun: 0.20, hitstop: 0.03, hover: -100 },
  dykyHeavy:  { startup: 0.09, active: 0.045, recovery: 0.24, cancel: 0.09, hits: 4, again: 0.04, box: { x: -4, y: -32, w: 32, h: 28 }, damage: 5, poise: 7, knock: [12, 0], stun: 0.30, hitstop: 0.03, chargeScale: 1.35, heavy: true,
                last: { damage: 10, poise: 16, knock: [150, -70], stun: 0.42, hitstop: 0.09 }, tech: 'stin', range: [105, 160], more: 3 },
  dykySlam:   { startup: 0.08, active: 0.08, recovery: 0.15, cancel: 0.06, box: { x: -10, y: -20, w: 34, h: 22 }, damage: 12, poise: 15, knock: [70, -120], stun: 0.34, hitstop: 0.07, dive: 500 },

  // Kopí: drží si soupeře od těla, hrot bolí nejvíc. Těžký úder je vysoký skok o kopí a střemhlavý pád.
  kopi1:      { startup: 0.08, active: 0.07, recovery: 0.19, cancel: 0.06, box: { x: 8, y: -25, w: 56, h: 9 }, damage: 8, poise: 9, lunge: 60, knock: [70, 0], stun: 0.26, hitstop: 0.045, next: 'kopi2' },
  kopi2:      { startup: 0.07, active: 0.07, recovery: 0.20, cancel: 0.06, box: { x: 8, y: -31, w: 56, h: 11 }, damage: 8, poise: 9, lunge: 60, knock: [70, 0], stun: 0.26, hitstop: 0.045, next: 'kopi3' },
  kopi3:      { startup: 0.14, active: 0.12, recovery: 0.29, cancel: 0.17, box: { x: 0, y: -24, w: 62, h: 22 }, damage: 13, poise: 17, lunge: 40, knock: [230, -80], stun: 0.42, hitstop: 0.08 },
  kopiDash:   { startup: 0.05, active: 0.13, recovery: 0.23, cancel: 0.09, box: { x: 6, y: -24, w: 58, h: 10 }, damage: 13, poise: 15, lunge: 290, knock: [180, -30], stun: 0.34, hitstop: 0.08, next: 'kopi2' },
  kopiAir:    { startup: 0.06, active: 0.10, recovery: 0.13, cancel: 0.04, box: { x: 2, y: -22, w: 50, h: 32 }, damage: 9, poise: 9, knock: [60, -35], stun: 0.24, hitstop: 0.05, hover: -90 },
  kopiHeavy:  { startup: 0.40, active: 0.80, recovery: 0.34, cancel: 0.18, box: { x: -6, y: -20, w: 38, h: 34 }, damage: 20, poise: 30, knock: [190, -120], stun: 0.46, hitstop: 0.12, chargeScale: 2, heavy: true,
                tech: 'hvezdopad', leap: { at: 0.06, up: 330, gravity: 900, dive: 500, far: 300 } },
  kopiSlam:   { startup: 0.11, active: 0.09, recovery: 0.24, cancel: 0.13, box: { x: -14, y: -26, w: 32, h: 28 }, damage: 17, poise: 25, knock: [110, -190], stun: 0.42, hitstop: 0.09, dive: 520 },

  // Sekera: rozjíždí se, každý další zásah v řadě bolí víc. Těžký úder je kolotoč, se kterým se dá chodit.
  sekera1:    { startup: 0.12, active: 0.09, recovery: 0.21, cancel: 0.08, box: { x: 0, y: -44, w: 38, h: 40 }, damage: 11, poise: 17, lunge: 110, knock: [70, 0], stun: 0.30, hitstop: 0.065, next: 'sekera2' },
  sekera2:    { startup: 0.11, active: 0.09, recovery: 0.22, cancel: 0.08, box: { x: -4, y: -30, w: 42, h: 22 }, damage: 11, poise: 17, lunge: 120, knock: [80, 0], stun: 0.30, hitstop: 0.065, next: 'sekera3' },
  sekera3:    { startup: 0.16, active: 0.10, recovery: 0.31, cancel: 0.19, box: { x: 0, y: -52, w: 42, h: 54 }, damage: 17, poise: 28, lunge: 160, knock: [150, -170], stun: 0.44, hitstop: 0.10 },
  sekeraDash: { startup: 0.06, active: 0.11, recovery: 0.24, cancel: 0.09, box: { x: -8, y: -30, w: 48, h: 24 }, damage: 14, poise: 20, lunge: 250, knock: [130, -50], stun: 0.34, hitstop: 0.08, next: 'sekera2' },
  sekeraAir:  { startup: 0.07, active: 0.12, recovery: 0.14, cancel: 0.05, box: { x: -18, y: -42, w: 54, h: 48 }, damage: 11, poise: 13, knock: [60, -45], stun: 0.26, hitstop: 0.06, hover: -90 },
  sekeraHeavy:{ startup: 0.15, active: 0.15, recovery: 0.34, cancel: 0.22, hits: 2, again: 0.05, box: { x: -42, y: -30, w: 84, h: 22 }, damage: 10, poise: 15, knock: [30, 0], stun: 0.30, hitstop: 0.045, chargeScale: 1.2, heavy: true, armor: 0.6,
                last: { damage: 16, poise: 26, knock: [240, -120], stun: 0.46, hitstop: 0.11 }, tech: 'kolotoc', walk: 105, more: 3 },
  sekeraSlam: { startup: 0.13, active: 0.09, recovery: 0.27, cancel: 0.16, box: { x: -18, y: -24, w: 54, h: 26 }, damage: 19, poise: 32, knock: [130, -190], stun: 0.42, hitstop: 0.10, dive: 460 },

  // Kladivo: nejpomalejší, ale láme výdrž i štíty. Těžký úder pošle ze země řadu kamenů.
  kladivo1:   { startup: 0.23, active: 0.10, recovery: 0.33, cancel: 0.17, box: { x: -2, y: -34, w: 44, h: 28 }, damage: 18, poise: 42, lunge: 110, knock: [190, -30], stun: 0.44, hitstop: 0.12, armor: 0.6, next: 'kladivo2' },
  kladivo2:   { startup: 0.27, active: 0.10, recovery: 0.44, cancel: 0.30, box: { x: 2, y: -56, w: 42, h: 58 }, damage: 26, poise: 58, lunge: 120, knock: [140, -230], stun: 0.50, hitstop: 0.15, armor: 0.5 },
  kladivoDash:{ startup: 0.13, active: 0.11, recovery: 0.32, cancel: 0.18, box: { x: 0, y: -30, w: 42, h: 26 }, damage: 18, poise: 40, lunge: 230, knock: [240, -60], stun: 0.42, hitstop: 0.12, armor: true, next: 'kladivo2' },
  kladivoAir: { startup: 0.13, active: 0.11, recovery: 0.20, cancel: 0.10, box: { x: -6, y: -44, w: 48, h: 52 }, damage: 15, poise: 28, knock: [90, 60], stun: 0.34, hitstop: 0.09, hover: -50 },
  kladivoHeavy:{ startup: 0.24, active: 0.10, recovery: 0.50, cancel: 0.34, box: { x: 0, y: -52, w: 46, h: 54 }, damage: 24, poise: 60, lunge: 60, knock: [120, -260], stun: 0.52, hitstop: 0.17, chargeScale: 1.9, heavy: true, armor: true,
                tech: 'skala', rocks: { first: 58, step: 27, count: [2, 5], delay: 0.07, damage: 11, poise: 24 } },
  kladivoSlam:{ startup: 0.17, active: 0.10, recovery: 0.36, cancel: 0.26, box: { x: -34, y: -22, w: 72, h: 24 }, damage: 22, poise: 50, knock: [150, -240], stun: 0.50, hitstop: 0.14, dive: 500, armor: true },

  // Kosa: široké oblouky na celou skupinu. Kdo už má málo života, toho sklidí. Těžký úder zahákne všechny před sebou, přitáhne je a přejede otočkou.
  kosa1:      { startup: 0.14, active: 0.12, recovery: 0.23, cancel: 0.09, box: { x: 4, y: -28, w: 54, h: 22 }, damage: 11, poise: 13, lunge: 90, knock: [30, 0], stun: 0.32, hitstop: 0.055, next: 'kosa2' },
  kosa2:      { startup: 0.12, active: 0.12, recovery: 0.24, cancel: 0.09, box: { x: 0, y: -42, w: 54, h: 40 }, damage: 11, poise: 13, lunge: 90, knock: [40, -30], stun: 0.32, hitstop: 0.055, next: 'kosa3' },
  kosa3:      { startup: 0.18, active: 0.14, recovery: 0.33, cancel: 0.20, box: { x: -46, y: -32, w: 104, h: 26 }, damage: 18, poise: 24, lunge: 60, knock: [170, -90], stun: 0.44, hitstop: 0.10 },
  kosaDash:   { startup: 0.07, active: 0.12, recovery: 0.25, cancel: 0.10, box: { x: -6, y: -24, w: 62, h: 18 }, damage: 14, poise: 16, lunge: 270, knock: [60, -110], stun: 0.36, hitstop: 0.08, next: 'kosa2' },
  kosaAir:    { startup: 0.08, active: 0.13, recovery: 0.14, cancel: 0.05, box: { x: -20, y: -44, w: 70, h: 50 }, damage: 11, poise: 11, knock: [40, -50], stun: 0.26, hitstop: 0.055, hover: -95 },
  kosaHeavy:  { startup: 0.16, active: 0.16, recovery: 0.38, cancel: 0.24, hits: 2, again: 0.16, box: { x: 0, y: -34, w: 58, h: 34 }, damage: 9, poise: 14, knock: [0, 0], stun: 0.55, hitstop: 0.07, chargeScale: 1.7, heavy: true, armor: 0.6,
                last: { damage: 19, poise: 28, knock: [200, -130], stun: 0.48, hitstop: 0.13 }, tech: 'zen', range: [84, 150], pull: 30 },
  kosaSlam:   { startup: 0.13, active: 0.09, recovery: 0.27, cancel: 0.16, box: { x: -24, y: -26, w: 72, h: 28 }, damage: 18, poise: 28, knock: [-60, -190], stun: 0.42, hitstop: 0.10, dive: 460 },
};
