/*
 * What teachers can add to a way of fighting. game.heroMods.skills = { mec: ['konec', 'uskok', 'mistr'] } says what the hero has learned;
 * `pesti` are bare hands, the other keys are those of WEAPONS. Without it nothing changes.
 *   konec   finisher: a heavy attack only tapped after two light blows of one series that landed (holding still charges)
 *   uskok   heavy attack pressed in the middle of a dodge
 *   mistr   what the trait of the weapon turns into; the rest of the trait stays:
 *     odveta        after a parry the first blow is this move      odvetaUskok  so it is after a perfect dodge
 *     pohotovost    'vzdy' = the instant heavy is ready after a parry too
 *     tvrdy         share of damage that gets through while its armoured blow goes on
 */
export const SCHOOLS = {
  pesti:     { konec: 'pestiKonec', uskok: 'pestiUskok', mistr: { odveta: 'pestiOdveta' } },
  mec:       { konec: 'mecKonec', uskok: 'mecUskok', mistr: { odvetaUskok: true } },
  katana:    { konec: 'katanaKonec', uskok: 'katanaUskok', mistr: { pohotovost: 'vzdy' } },
  obourucak: { konec: 'obourucakKonec', uskok: 'obourucakUskok', mistr: { tvrdy: 0.5 } },
  dyky:      { konec: 'dykyKonec', uskok: 'dykyUskok', mistr: { zezadu: 1.8 } },
  kopi:      { konec: 'kopiKonec', uskok: 'kopiUskok', mistr: { spicka: { from: 38, by: 1.5 } } },
  sekera:    { konec: 'sekeraKonec', uskok: 'sekeraUskok', mistr: { rozjezd: { step: 0.07, max: 0.6 } } },
  kladivo:   { konec: 'kladivoKonec', uskok: 'kladivoUskok', mistr: { drtic: 4 } },
  kosa:      { konec: 'kosaKonec', uskok: 'kosaUskok', mistr: { sklizen: { under: 0.55, by: 1.6 } } },
};

/** Fields as in moves.js and weapons.js. */
export const SCHOOL_MOVES = {
  // Pěsti: ždímání (hák zdola, soupeř letí), rameno z úskoku, facka po odražení
  pestiKonec:  { startup: 0.09, active: 0.10, recovery: 0.32, cancel: 0.18, box: { x: 0, y: -42, w: 28, h: 38 }, damage: 19, poise: 34, lunge: 130, knock: [70, -270], stun: 0.55, hitstop: 0.12, heavy: true },
  pestiUskok:  { startup: 0.05, active: 0.14, recovery: 0.25, cancel: 0.13, box: { x: 0, y: -27, w: 24, h: 26 }, damage: 14, poise: 36, lunge: 330, knock: [260, -60], stun: 0.42, hitstop: 0.10, armor: true, heavy: true },
  pestiOdveta: { startup: 0.04, active: 0.09, recovery: 0.22, cancel: 0.10, box: { x: 2, y: -32, w: 30, h: 22 }, damage: 18, poise: 40, lunge: 220, knock: [150, -60], stun: 0.48, hitstop: 0.12, next: 'light2' },
  // Meč: kříž, dva seky přes sebe; otočka zasáhne i za zády
  mecKonec:    { startup: 0.09, active: 0.07, recovery: 0.32, cancel: 0.18, hits: 2, again: 0.06, box: { x: 0, y: -42, w: 46, h: 40 }, damage: 11, poise: 14, lunge: 130, knock: [20, 0], stun: 0.35, hitstop: 0.06, heavy: true,
                 last: { damage: 17, poise: 26, knock: [230, -110], stun: 0.48, hitstop: 0.13 } },
  mecUskok:    { startup: 0.05, active: 0.13, recovery: 0.27, cancel: 0.13, box: { x: -44, y: -30, w: 88, h: 20 }, damage: 17, poise: 26, lunge: 90, knock: [170, -60], stun: 0.40, hitstop: 0.09, heavy: true },
  // Katana: tři listy, tři řezy za jeden výdech; nízký řez skluzem
  katanaKonec: { startup: 0.07, active: 0.045, recovery: 0.32, cancel: 0.17, hits: 3, again: 0.035, box: { x: 0, y: -38, w: 48, h: 36 }, damage: 8, poise: 7, lunge: 170, knock: [12, 0], stun: 0.32, hitstop: 0.035, heavy: true,
                 last: { damage: 14, poise: 18, knock: [170, -80], stun: 0.46, hitstop: 0.12 } },
  katanaUskok: { startup: 0.035, active: 0.12, recovery: 0.22, cancel: 0.08, box: { x: -8, y: -14, w: 54, h: 13 }, damage: 16, poise: 18, lunge: 380, knock: [60, -170], stun: 0.45, hitstop: 0.09, heavy: true, next: 'katana2' },
  // Obouručák: rána plochou odhodí přes půl ulice; zdvih čepele vlečené po zemi
  obourucakKonec: { startup: 0.18, active: 0.11, recovery: 0.42, cancel: 0.28, box: { x: -2, y: -34, w: 60, h: 26 }, damage: 28, poise: 52, lunge: 150, knock: [430, -90], stun: 0.60, hitstop: 0.17, armor: true, heavy: true },
  obourucakUskok: { startup: 0.12, active: 0.12, recovery: 0.34, cancel: 0.20, box: { x: -4, y: -62, w: 58, h: 62 }, damage: 25, poise: 38, lunge: 200, knock: [90, -290], stun: 0.52, hitstop: 0.13, armor: true, heavy: true, next: 'obourucak2' },
  // Dýky: nůžky a hned pryč; vějíř tří ran v běhu
  dykyKonec:   { startup: 0.05, active: 0.07, recovery: 0.24, cancel: 0.12, box: { x: 0, y: -30, w: 32, h: 26 }, damage: 20, poise: 20, lunge: 240, knock: [90, -40], stun: 0.55, hitstop: 0.10, heavy: true, tech: 'odskok', hop: 300 },
  dykyUskok:   { startup: 0.03, active: 0.045, recovery: 0.16, cancel: 0.05, hits: 3, again: 0.03, box: { x: -4, y: -30, w: 34, h: 26 }, damage: 5, poise: 6, lunge: 260, knock: [14, 0], stun: 0.26, hitstop: 0.025, heavy: true, next: 'dyky2',
                 last: { damage: 9, poise: 12, knock: [70, -30], stun: 0.34, hitstop: 0.06 } },
  // Kopí: podražení nohou; dlouhý bod z rozběhu
  kopiKonec:   { startup: 0.11, active: 0.11, recovery: 0.32, cancel: 0.18, box: { x: 0, y: -12, w: 62, h: 12 }, damage: 17, poise: 48, lunge: 60, knock: [40, -190], stun: 0.80, hitstop: 0.11, heavy: true },
  kopiUskok:   { startup: 0.05, active: 0.14, recovery: 0.29, cancel: 0.15, box: { x: 8, y: -24, w: 70, h: 10 }, damage: 19, poise: 24, lunge: 360, knock: [290, -40], stun: 0.42, hitstop: 0.10, heavy: true },
  // Sekera: zasekne se a strhne soupeře k sobě, řada jede dál; kácení z rozběhu
  sekeraKonec: { startup: 0.13, active: 0.10, recovery: 0.26, cancel: 0.09, box: { x: 4, y: -44, w: 46, h: 42 }, damage: 18, poise: 28, lunge: 40, knock: [-150, -50], stun: 0.60, hitstop: 0.12, heavy: true, next: 'sekera2' },
  sekeraUskok: { startup: 0.10, active: 0.10, recovery: 0.31, cancel: 0.18, box: { x: 0, y: -54, w: 44, h: 56 }, damage: 22, poise: 34, lunge: 240, knock: [170, -120], stun: 0.46, hitstop: 0.12, armor: true, heavy: true },
  // Kladivo: zvon, rána zdola kolmo vzhůru; vlečená hlava podrazí a odhodí
  kladivoKonec:{ startup: 0.20, active: 0.11, recovery: 0.46, cancel: 0.31, box: { x: -2, y: -62, w: 44, h: 62 }, damage: 27, poise: 74, lunge: 100, knock: [50, -340], stun: 0.70, hitstop: 0.18, armor: true, heavy: true },
  kladivoUskok:{ startup: 0.12, active: 0.13, recovery: 0.36, cancel: 0.22, box: { x: 0, y: -20, w: 46, h: 20 }, damage: 21, poise: 56, lunge: 280, knock: [310, -70], stun: 0.48, hitstop: 0.14, armor: true, heavy: true },
  // Kosa: snop, kruh při zemi vyhodí všechny kolem naráz; podsek z úskoku je strhne k hrdinovi
  kosaKonec:   { startup: 0.15, active: 0.15, recovery: 0.38, cancel: 0.23, box: { x: -58, y: -18, w: 116, h: 18 }, damage: 20, poise: 32, lunge: 30, knock: [30, -280], stun: 0.62, hitstop: 0.12, armor: 0.5, heavy: true },
  kosaUskok:   { startup: 0.08, active: 0.13, recovery: 0.30, cancel: 0.14, box: { x: 4, y: -26, w: 66, h: 20 }, damage: 17, poise: 24, lunge: 210, knock: [-190, -40], stun: 0.58, hitstop: 0.09, heavy: true, next: 'kosa2' },
};
