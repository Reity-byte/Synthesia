// Adaptive music. A track is a set of lanes written as text; each lane belongs to some levels.
// Raising or lowering the level brings lanes in on a beat, so the tune never restarts.
import { noteMidi, rng } from './dsp.js';
import { INSTRUMENTS } from './instruments.js';

// The mode everything lives in: D E F G# A B C, taken from the bell. G natural passes through.
const SNAP = { 1: 2, 3: 4, 6: 5, 10: 9 };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

/** Repeats a one-bar figure written on D over a list of roots, bending it into the mode. */
function riff(bar, roots) {
  return roots.split(' ').map((root) => {
    const shift = noteMidi(root) - noteMidi('D2');
    return bar.replace(/[A-G]#?\d/g, (n) => {
      const m = noteMidi(n) + shift;
      return nameOf(m + ((SNAP[m % 12] ?? m % 12) - (m % 12)));
    });
  }).join(' | ');
}

/*
 * Lane text: bars split by |, steps by spaces. "D4" note, "-" hold, "." rest, "!" accent, "'" soft,
 * "D3+A3" chord, "%" repeat the bar before. Drums: X loud, x normal, o soft.
 * on: levels in which the lane plays.  every: [n, k] = only pass k of every n.
 */
export const TRACKS = {
  // Outdoors nobody plays for the hero: long calls, wide gaps. Fights bring their own tracks.
  // The plains: the town's tune is still audible, but it has room to breathe.
  plane: {
    bpm: 76, beats: 4, humanize: 0.014, room: 'yard',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.08, send: 0.35, text: 'D2+A2 - - - | - - - - | C2+G2 - - - | - - - - | F2+C3 - - - | - - - - | C2+G2 - - - | D2+A2 - - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.27, send: 0.5, pan: -0.2, text: "D3 A3' D4 A3' F4 - . . | . . A3' D4 - - . . | C3 G3' C4 G3' E4 - . . | . . G3' C4 - - . . | F3 C4' F4 C4' A4 - . . | . . C4' F4 - - . . | C3 G3' E4 G3' C4 - . . | D3 A3' D4 - - - . ." },
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.13, send: 0.85, pan: 0.25, text: 'A4 - - - | F4 - E4 - | G4 - - - | E4 - - . | C5 - - B4 | A4 - - - | G#4 - A4 - | - - . .' },
      { inst: 'frame', on: [0], every: [2, 1], gain: 0.2, send: 0.3, text: 'X.....o......... | ......o.x.......' },
      { inst: 'strings', on: [0, 1], every: [4, 2], gain: 0.07, send: 0.6, text: 'D4+A4 - - - | - - - - | E4+G4 - - - | - - - - | F4+A4 - - - | - - - - | E4+G4 - - - | D4+A4 - - -' },
      { inst: 'cimbalSoft', on: [1], gain: 0.27, send: 0.75, pan: -0.15, text: 'D4 - - . | . . A3 - | . . . . | C4 - - . | F4 - - A4 | - - . . | . . . . | E4 - D4 -' },
    ],
  },
  // The forest stops whispering whenever one listens: every phrase breaks off.
  les: {
    bpm: 62, beats: 3, humanize: 0.022, room: 'yard',
    night: true,
    lanes: [
      { inst: 'strings', on: [0, 1], gain: 0.075, send: 0.7, pan: -0.15, text: 'D3+A3 - - | - - - | F3+B3 - - | - - - | E3+A3 - - | - - - | D3+G#3 - - | - - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.28, send: 0.7, pan: 0.2, text: "D4 . F4 . G#4 . | A4 - - . . . | . . . . . . | B4 . A4 . F4 . | E4 - . . . . | . . . . . . | G#4 . F4 . E4 . | . . . . . ." },
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.1, send: 0.95, pan: -0.3, text: '. . . | . . . | D5 - B4 | - - . | . . . | . . . | A4 - G#4 | - - .' },
      { inst: 'shaker', on: [0], every: [2, 1], gain: 0.09, send: 0.4, pan: 0.45, text: 'o..... | ...o.. | ...... | o..x..' },
      { inst: 'strings', on: [1], every: [2, 1], gain: 0.07, send: 0.9, pan: 0.25, text: 'A4 - - | G#4 - - | . . . | . . . | F4 - - | E4 - - | . . . | . . .' },
      { inst: 'cimbalSoft', on: [1], gain: 0.24, send: 0.95, pan: 0.2, text: "D3 . . . . A3' | . . . . . . | G#3 - . . . . | . . . . . . | F3 . . . . C4' | . . . . . . | D3 - . . . . | . . . . A4' G#4'" },
    ],
  },
  // The circle counts in five, one beat for every stone still carrying a lintel.
  kruh: {
    bpm: 60, beats: 5, humanize: 0.018, room: 'stone',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.09, send: 0.5, text: 'D2+A2 - - - - | - - - - - | D2+G#2 - - - - | - - - - -' },
      { inst: 'cimbalSoft', on: [0, 1], gain: 0.25, send: 0.85, text: "D4 - A4 - G#4 | - - . . . | F4 - B4 - A4 | - - . . ." },
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.12, send: 1, pan: 0.2, text: '. . . . . | A4 - G#4 - - | . . . . . | B4 - A4 - -' },
      { inst: 'frame', on: [0, 1], gain: 0.22, send: 0.6, text: 'X......... | ....o..... | X......... | ..........' },
      { inst: 'strings', on: [1], gain: 0.075, send: 0.9, text: 'D3+A3 - - - - | - - - - - | F3+B3 - - - - | E3+G#3 - - - -' },
    ],
  },
  // The rocks: somebody up there is watching and taps on the wood.
  skaly: {
    bpm: 84, beats: 4, humanize: 0.01, room: 'stone',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.09, send: 0.35, text: 'D2+A2 - - - | - - - - | E2+B2 - - - | D2+A2 - - -' },
      { inst: 'cimbalMuted', on: [0], gain: 0.26, send: 0.3, pan: -0.25, text: riff("D3 . . A3' . . F3 .", 'D2 D2 E2 D2 F2 F2 E2 D2') },
      { inst: 'stick', on: [0, 1], gain: 0.2, send: 0.5, pan: 0.4, text: '......x...o..... | ................ | ......x...o.o... | ................' },
      { inst: 'frame', on: [0], gain: 0.26, send: 0.35, text: 'X.........o..... | X.......x.......' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.26, send: 0.55, pan: 0.15, text: 'A4 - . F4 | D4 - - . | B4 - . G#4 | E4 - - . | C5 - . A4 | F4 - - . | G#4 - E4 - | D4 - - .' },
      { inst: 'frame', on: [1], gain: 0.24, send: 0.6, text: 'X............... | ........o.......' },
      { inst: 'cimbalSoft', on: [1], gain: 0.25, send: 0.8, pan: 0.15, text: 'D4 - . . | . . . . | F4 - E4 - | . . . . | B3 - . . | . . . . | G#3 - A3 - | . . . .' },
    ],
  },
  // The old mine: low strings and drops. Nobody has kept time here for years.
  stola: {
    bpm: 50, beats: 4, humanize: 0.035, room: 'stone',
    lanes: [
      { inst: 'strings', on: [0], gain: 0.085, send: 0.7, text: 'D2+A2 - - - | - - - - | D2+G#2 - - - | - - - - | C2+G2 - - - | - - - - | D2+A2 - - - | - - - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.2, send: 0.95, pan: 0.25, text: "A4' - . . | . . . D5' | . . . . | G#4' - . . | . . E5' . | . . . . | F4' - . . | . . . ." },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.24, send: 0.6, pan: -0.25, text: 'D3 - - F3 | - - . . | G#3 - - - | . . . . | C3 - - E3 | - - . . | D3 - - - | . . . .' },
    ],
  },
  // The goblin den: the tavern waltz as heard through a wall by somebody who cannot count to three.
  doupe: {
    bpm: 98, beats: 3.5, humanize: 0.026, room: 'stone',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.28, send: 0.3, pan: -0.2, text: "D3 . A3' G#3' . A3' . | F3 . A3' . G#3' . . | C3 . G3' . E3' G3' . | D3 . A3' G#3' . . ." },
      { inst: 'stick', on: [0], gain: 0.24, send: 0.4, pan: 0.35, text: 'x..o.x. | ..x..oo | x..o.x. | .x.x...' },
      { inst: 'stomp', on: [0], gain: 0.18, send: 0.4, text: 'X...... | ....x.. | X...... | .......' },
      { inst: 'pipe', on: [0], every: [2, 1], gain: 0.1, send: 0.5, pan: 0.2, text: 'D5 . F5 . A5 . . | G#5 . A5 . . . . | E5 . G5 . C5 . . | B4 . D5 . . . .' },
    ],
  },

  // Rain, one hammered string at a time. Level 1 is the choice at the gutter, level 2 is danger.
  ulicka: {
    bpm: 66, beats: 3, humanize: 0.014, room: 'alley',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2], gain: 0.12, send: 0.3, text: 'D2+A2 - - | - - - | - - - | - - - | - - - | - - - | C2+A2 - - | - - - | D2+A2 - - | - - - | - - - | - - - | F2+C3 - - | - - - | A2+E3 - - | D2+A2 - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.42, send: 0.55, pan: -0.15, text: `
        A3 . D4 . E4 . | F4 - - - . . | G#4 . A4 . F4 . | E4 - - - - . | . . . . . . | A3 . D4 . E4 F4 | E4 . C4 . B3 . | A3 - - - - - |
        D4 . A4 . G#4 . | F4 - - - . . | E4 . F4 . C4 . | D4 - - - - - | . . . . . . | . . A4' . G#4' A4' | F4 . E4 . C4 . | D4 - - - - .` },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.2, send: 0.7, pan: 0.35, text: `
        . . . . . . | . . . . A4' . | . . . . . . | . . . . B3' . | . . D3 . . . | . . . . . . | . . . . . . | . . . E4' . . |
        . . . . . . | . . . . A3' . | . . . . . . | . . F4' . E4' . | . . C4 . . . | . . . . . . | . . . . . . | . . A3' . . .` },
      { inst: 'fujara', on: [0], every: [2, 1], gain: 0.13, send: 0.9, pan: 0.2, text: `
        . . . . . . | % | % | % | A4 - - - B4 A4 | - - - - . . | . . . . . . | % | % | % | % | % | D5 - - - C5 A4 | - - - - - . | . . . . . . | %` },
      { inst: 'fujara', on: [1], gain: 0.11, send: 0.9, text: 'A4 - - - - - | - - - . . . | G#4 - - - A4 - | - - - . . . | F4 - - - - - | - - - . . . | E4 - - - - - | - - - . . .' },
      { inst: 'cimbalSoft', on: [1], gain: 0.24, send: 0.7, text: "D3 . A3' . D4' . | . . . . . . | D3 . A3' . E4' . | . . . . . . | F3 . C4' . F4' . | . . . . . . | A2 . E3' . A3' . | . . . . . ." },
      { inst: 'chug', on: [2], gain: 0.3, send: 0.2, text: riff("D2! D2' D2' D2 D2' G#2", 'D2 D2 D2 C2 D2 D2 F2 A2') },
      { inst: 'frame', on: [2], gain: 0.55, send: 0.3, text: 'X..x.o | X..x.o | X..x.o | X.xx.x' },
      { inst: 'strings', on: [2], gain: 0.1, send: 0.5, text: 'D4+G#4 - - | - - - | E4+A4 - - | - - - | F4+A4 - - | - - - | E4+G#4 - - | - - -' },
    ],
  },

  // Training ground. 0 wandering, 1 tutorial, 2 Jíra, 3 Vrána.
  ohrada: {
    bpm: 108, beats: 4, humanize: 0.007, room: 'yard',
    lanes: [
      { inst: 'cimbalMuted', on: [0, 1, 2, 3], gain: 0.34, send: 0.12, pan: -0.25, text: riff("D3 . A3' D4 . A3' F4 . D3 . A3' D4 E4' . F4 .", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'frame', on: [0, 1], gain: 0.36, send: 0.15, text: 'X.....o.x...o... | X.....o.x..ox.o.' },
      { inst: 'shaker', on: [0, 1, 2, 3], gain: 0.24, send: 0.1, pan: 0.4, text: 'o.x.o.x.o.x.o.xx' },
      { inst: 'cimbal', on: [0, 1], every: [2, 1], gain: 0.42, send: 0.3, pan: 0.12, text: `
        D4! . E4 F4 A4 - F4 . | G#4 A4 F4 E4 D4 - - . | E4! . G4 E4 C4 - E4 . | D4 - - - . . A3 . |
        F4! . A4 F4 C5 - A4 . | B4 A4 G#4 E4 B3 - . . | A4 G4 E4 C4 A3 . C4 . | D4! - - - . . . .` },
      { inst: 'stick', on: [1, 2], gain: 0.5, send: 0.2, pan: 0.3, text: '....x..o....x.oo | ....x..o..x.x...' },
      // fights
      { inst: 'bigDrum', on: [2, 3], gain: 0.42, send: 0.18, text: 'X..x..x...X..... | X..x..x...X..x.. | X..x..x...X..... | X..x..x.x.X.x.xx' },
      { inst: 'stomp', on: [2, 3], gain: 0.42, send: 0.2, text: 'X.......X.......' },
      { inst: 'clap', on: [2, 3], gain: 0.7, send: 0.25, text: '....X.......X... | ....X.......X..x' },
      { inst: 'chug', on: [2, 3], gain: 0.36, send: 0.12, pan: 0.1, text: riff("D2! D2' D2 . D2! D2' . D2 F2! . D2 . G#2 . A2 .", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'cimbal', on: [2], gain: 0.56, send: 0.25, pan: -0.1, text: `
        D4! . D4 . A3 . D4 F4 | G#4! . A4 . F4 E4 D4 . | C4! . C4 . G3 . C4 E4 | D4! - - . A3 . D4 . |
        F4! . F4 . C4 . F4 A4 | G#4! . F4 . E4 . B3 . | A3! . C4 . E4 . G#4 . | A4! . F4 . D4 - - .` },
      { inst: 'pipe', on: [3], grace: 'A5', gain: 0.3, send: 0.3, pan: 0.15, text: `
        D5! D5 A4 D5 F5! E5 D5 - | G#4 A4 F5! E5 D5 - A4 - | C5! C5 G4 C5 E5! D5 C5 - | D5! - - - A4 - D5 - |
        F5! F5 C5 F5 A5! G5 F5 - | E5! F5 E5 B4 G#4 - E4 - | A4! B4 C5 D5 E5! G#5 A5 - | D5! - - - - - . .` },
      { inst: 'frameSlap', on: [3], gain: 0.42, send: 0.15, pan: -0.35, text: '..xo..xx..xo.xxo' },
      { inst: 'hey', on: [3], gain: 0.4, send: 0.4, text: '................ | ............X... | ................ | ............X...' },
    ],
    rise: [['bigDrum', 0, 1], ['stomp', 0, 0.9], ['hey', 0, 0.6]],
    win: { cimbal: 'D4! F4 A4 D5! . . . .', stomp: 'X..X....', hey: '...X....', bigDrum: 'X..X....' },
  },

  // The walls: a watch that has marched the same stretch for nine years. Four steps, turn, four steps.
  hradby: {
    bpm: 88, beats: 4, humanize: 0.008, room: 'stone',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.085, send: 0.3, text: 'D2+A2 - - - | - - - - | F2+C3 - - - | E2+B2 - - - | D2+A2 - - - | - - - - | C2+G2 - - - | D2+A2 - - -' },
      { inst: 'frame', on: [0], gain: 0.3, send: 0.35, text: 'X...o...x...o.o. | X...o...x..oo...' },
      { inst: 'cimbalMuted', on: [0], gain: 0.25, send: 0.25, pan: -0.25, text: riff("D3 A3' . A3' F3 A3' . A3'", 'D2 D2 F2 E2 D2 D2 C2 D2') },
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.13, send: 0.8, pan: 0.25, text: 'D4 - A4 - | - - G#4 A4 | C5 - A4 - | B4 - - . | D4 - A4 - | - - F4 E4 | G4 - E4 - | D4 - - .' },
      { inst: 'frame', on: [1], gain: 0.26, send: 0.55, text: 'X.......x....... | X.......x...o...' },
      { inst: 'cimbalSoft', on: [1], gain: 0.25, send: 0.7, pan: -0.15, text: "D4 - A3' - | F4 - - . | E4 - B3' - | D4 - - . | . . . . | A4 - G#4' - | F4 - E4 - | D4 - - ." },
    ],
  },
  // The great market: the town's three-four, but somebody hired more musicians.
  trh: {
    bpm: 108, beats: 3, humanize: 0.014, room: 'yard',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.085, send: 0.25, text: 'D2+A2 - - | - - - | F2+C3 - - | C2+G2 - - | D2+A2 - - | - - - | A1+E2 - - | D2+A2 - -' },
      { inst: 'frame', on: [0], gain: 0.27, send: 0.2, text: 'X..o.o | x..ox. | X..o.o | x.ox.o' },
      { inst: 'shaker', on: [0], every: [2, 1], gain: 0.15, send: 0.15, pan: 0.4, text: 'o.xo.x' },
      { inst: 'cimbalMuted', on: [0], gain: 0.25, send: 0.2, pan: -0.3, text: "D3 A3' A3' | F3 A3' A3' | F3 C4' C4' | C3 G3' G3' | D3 A3' A3' | F3 A3' A3' | A2 E3' E3' | D3 A3' A3'" },
      { inst: 'cimbalSoft', on: [0], gain: 0.32, send: 0.35, pan: 0.15, text: 'D4 F4 A4 G#4 A4 . | D5 - A4 . F4 . | C5 A4 F4 A4 C5 . | B4 - G4 . E4 . | F4 A4 D5 C5 A4 . | G#4 A4 F4 . D4 . | E4 F4 G#4 . B4 . | A4 - D4 - . .' },
      { inst: 'cimbalSoft', on: [1], gain: 0.3, send: 0.7, pan: 0.1, text: 'D4 - F4 | A4 - - | F4 - E4 | C4 - - | D4 - A4 | G#4 - F4 | E4 - C4 | D4 - -' },
      { inst: 'fujara', on: [1], every: [2, 1], gain: 0.11, send: 0.85, pan: -0.25, text: '. . . | . . . | C5 - A4 | G4 - - | . . . | . . . | A4 - G#4 | A4 - -' },
      { inst: 'pipe', on: [0], every: [4, 3], gain: 0.13, send: 0.4, pan: -0.2, text: 'D5 F5 A5 G#5 A5 . | F5 - D5 . . . | C5 F5 A5 F5 C5 . | G5 - E5 . C5 . | D5 F5 A5 G#5 A5 . | F5 - D5 . A4 . | C5 - E5 . A4 . | D5 - - - . .' },
    ],
  },
  // The foundries: hammers keep the bar, the tune only fits between the blows.
  kovarny: {
    bpm: 96, beats: 4, humanize: 0.006, room: 'stone',
    night: true,
    lanes: [
      { inst: 'chug', on: [0], gain: 0.13, send: 0.25, text: riff('D2 . . D2 . . D2 .', 'D2 D2 F2 E2') },
      { inst: 'stick', on: [0], gain: 0.27, send: 0.45, pan: 0.35, text: 'X.....x...x..... | X.....x.....x.x.' },
      { inst: 'frame', on: [0], gain: 0.32, send: 0.25, text: 'X...o...X..o.... | X...o...X.....o.' },
      { inst: 'gurdy', on: [0, 1], every: [2, 1], gain: 0.09, send: 0.4, text: 'D2+A2 - - - | - - - - | F2+C3 - - - | E2+B2 - - -' },
      { inst: 'cimbal', on: [0], every: [2, 1], gain: 0.24, send: 0.4, pan: -0.15, text: 'D4! - . A3 | F4 - . . | A4! - G#4 F4 | E4 - - .' },
      { inst: 'frame', on: [1], gain: 0.26, send: 0.5, text: 'X.......o....... | X...........o...' },
      { inst: 'iron', on: [1], gain: 0.1, send: 0.8, pan: 0.35, text: 'X............... | ................ | ........x....... | ................' },
      { inst: 'cimbalSoft', on: [1], gain: 0.25, send: 0.7, pan: -0.15, text: 'D4 - - A3 | - - . . | A4 - G#4 F4 | E4 - - .' },
      { inst: 'cimbal', on: [0], every: [4, 2], gain: 0.2, send: 0.45, pan: 0.2, text: 'F4! - . D4 | A4 - . . | C5! - B4 G#4 | A4 - - .' },
    ],
  },
  // The Scales: polite, plucked, and it counts every note twice.
  vahy: {
    bpm: 80, beats: 4, humanize: 0.01, room: 'stone',
    night: true,
    lanes: [
      { inst: 'strings', on: [0, 1], gain: 0.075, send: 0.6, text: 'D3+A3 - - - | F3+C4 - - - | C3+G3 - - - | E3+B3 - - - | D3+A3 - - - | A2+E3 - - - | F3+A3 - - - | D3+A3 - - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.29, send: 0.5, pan: 0.15, text: "D4 A3' F4 A3' A4 - . . | C5 A4' F4 - . . A4 . | G4 E4' C4 . E4 - . . | B4 G#4' E4 - . . . . | D4 A3' F4 A3' A4 . D5 . | C5 - A4 . E4 - . . | F4 A4 C5 . B4 A4 G#4 . | A4 - - . D4 - . ." },
      { inst: 'cimbalMuted', on: [0], every: [2, 1], gain: 0.2, send: 0.3, pan: -0.3, text: riff("D3 . A3' . D3 . A3' .", 'D2 F2 C2 E2 D2 A1 F2 D2') },
      { inst: 'cimbalSoft', on: [1], gain: 0.26, send: 0.75, pan: 0.1, text: "D4 - - F4' | A4 - - . | G4 - - E4' | B4 - - . | D4 - - F4' | C5 - - . | A4 - G#4 - | D4 - - ." },
    ],
  },
  // The Belfry: mostly rests. The bell itself would be the first beat, but nobody is allowed to write it down.
  zvonice: {
    bpm: 54, beats: 4, humanize: 0.02, room: 'stone',
    night: true,
    lanes: [
      { inst: 'strings', on: [0, 1], gain: 0.085, send: 0.8, text: 'D3+A3 - - - | - - - - | E3+B3 - - - | - - - - | F3+C4 - - - | - - - - | D3+A3 - - - | - - - -' },
      { inst: 'fujara', on: [0], gain: 0.1, send: 1, pan: 0.2, text: '. . . . | A4 - - G#4 | . . . . | B4 - - A4 | . . . . | C5 - B4 A4 | . . . . | D4 - - -' },
      { inst: 'cimbalSoft', on: [0, 1], every: [2, 1], gain: 0.22, send: 0.9, pan: -0.2, text: 'D4 - - . | . . . . | E4 - G#4 - | . . . . | F4 - A4 - | . . . . | D4 - - - | . . . .' },
      { inst: 'fujara', on: [1], gain: 0.09, send: 1, pan: -0.2, text: 'D4 - - - | - - - . | . . . . | G#4 - - - | A4 - - - | - - - . | . . . . | . . . .' },
    ],
  },
  // Under the bridges: the market's tune, slowed down until it stops being friendly.
  podbrodi: {
    bpm: 66, beats: 3, humanize: 0.025, room: 'stone',
    night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.09, send: 0.5, text: 'D2+G#2 - - | - - - | D2+A2 - - | - - - | C2+G2 - - | - - - | D2+G#2 - - | - - -' },
      { inst: 'cimbalMuted', on: [0, 1], gain: 0.25, send: 0.5, pan: -0.25, text: "D3 . A3' . . . | F3 . . . A3' . | D3 . G#3' . . . | . . . . . . | C3 . G3' . . . | E3 . . . G3' . | D3 . G#3' . . . | . . . . . ." },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.25, send: 0.7, pan: 0.2, text: 'D4 F4 A4 G#4 - . | . . . . . . | F4 - E4 . D4 . | . . . . . . | C4 E4 G4 - . . | . . . . . . | G#4 - F4 . D4 . | . . . . . .' },
      { inst: 'shaker', on: [0, 1], gain: 0.1, send: 0.5, pan: 0.4, text: '....o. | ...... | ..o... | ......' },
      { inst: 'fujara', on: [1], every: [2, 0], gain: 0.1, send: 0.95, pan: 0.2, text: 'D4 - F4 | - - . | G#4 - - | - - . | . . . | . . . | E4 - D4 | - - .' },
    ],
  },
  // Kolbiště while nobody fights: one drum far under the sand.
  kolbiste: {
    bpm: 60, beats: 4, humanize: 0.01, room: 'hall',
    lanes: [
      { inst: 'frame', on: [0], gain: 0.34, send: 0.6, text: 'X............... | X.....o.........' },
      { inst: 'gurdy', on: [0], gain: 0.09, send: 0.5, text: 'D2+A2 - - - | - - - - | D2+G#2 - - - | - - - -' },
    ],
  },

  // Dolní Brod, a limping waltz on the hurdy-gurdy. 0 the street by day, 1 evening, 2 night after nine.
  // The tune is the one Slepý Ondřej plays: its last bar is missing, so it always starts over one step too soon.
  // Every place in the town below has its own way with the same tune.
  mestecko: {
    bpm: 92, beats: 3, humanize: 0.012, room: 'yard',
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.09, send: 0.25, text: 'D2+A2 - - | - - - | - - - | - - - | C2+G2 - - | - - - | D2+A2 - - | - - - | F2+C3 - - | - - - | C2+G2 - - | - - - | A1+E2 - - | - - - | D2+A2 - -' },
      { inst: 'gurdy', on: [2], gain: 0.075, send: 0.45, text: 'D2+A2 - - | - - - | - - - | - - - | C2+G2 - - | - - - | D2+A2 - - | - - - | F2+C3 - - | - - - | C2+G2 - - | - - - | A1+E2 - - | - - - | D2+A2 - -' },
      { inst: 'cimbalMuted', on: [0, 1], gain: 0.27, send: 0.15, pan: -0.25, text: "D3 A3' A3' | F3 A3' A3' | D3 A3' A3' | F3 A3' A3' | C3 G3' G3' | E3 G3' G3' | D3 A3' A3' | F3 A3' A3' | F3 C4' C4' | A3 C4' C4' | C3 G3' G3' | E3 G3' G3' | A2 E3' E3' | C3 E3' E3' | D3 A3' A3'" },
      { inst: 'cimbalSoft', on: [0], every: [2, 0], gain: 0.36, send: 0.4, pan: 0.1, text: `
        D4 . F4 . A4 . | A4 - - . G#4 A4 | F4 . E4 . D4 . | F4 - - - . . | E4 . G4 . C5 . | B4 - A4 . G4 . | A4 - - - - . | . . D4' . E4' . |
        F4 . A4 . C5 . | C5 - - . B4 A4 | G4 . E4 . C4 . | E4 - - - . . | C4 . E4 . A4 . | G#4 - F4 . E4 . | D4 - - - - .` },
      { inst: 'fujara', on: [0], every: [2, 1], gain: 0.11, send: 0.7, pan: 0.25, text: '. . . | . . . | D5 - - | C5 - A4 | . . . | . . . | A4 - - | - - . | . . . | . . . | C5 - B4 | G4 - - | . . . | . . . | A4 - -' },
      { inst: 'frame', on: [1], gain: 0.34, send: 0.15, text: 'X..o.o | x..o.. | X..o.o | x..ox.' },
      { inst: 'shaker', on: [1], gain: 0.2, send: 0.1, pan: 0.4, text: 'o.xo.x' },
      { inst: 'cimbal', on: [1], gain: 0.36, send: 0.3, pan: 0.1, text: `
        D4! . F4 . A4 . | A4 - . A4 G#4 A4 | F4 . E4 . D4 . | F4 - - . A3 . | E4! . G4 . C5 . | B4 - A4 . G4 . | A4! - - - . . | A4 G#4 A4 . D4 . |
        F4! . A4 . C5 . | C5 - . C5 B4 A4 | G4 . E4 . C4 . | E4 - - . G3 . | C4! . E4 . A4 . | G#4 - F4 . E4 . | D4! - - - . .` },
      { inst: 'clap', on: [1], gain: 0.3, send: 0.3, text: '..x..x | ..x...' },
      { inst: 'cimbalSoft', on: [2], gain: 0.3, send: 0.75, pan: -0.1, text: `
        D4 - - | - - - | F4 - - | - - . | . . . | . E4' D4' | A3 - - | - - . | F4 - - | - - A4' | G4 - - | E4 - - | . . . | G#4 - E4' | D4 - -` },
      { inst: 'fujara', on: [2], every: [2, 1], gain: 0.1, send: 0.95, pan: 0.3, text: '. . . | . . . | . . . | A4 - - | - - - | . . . | . . . | . . . | C5 - - | - B4 A4 | . . . | . . . | . . . | . . . | . . .' },
    ],
    win: { cimbal: 'D4! F4 A4 D5! . .', frame: 'X..X..' },
  },

  // The smithy. No drum and no pulse: here the beat belongs to the master's hammer and the player's answer.
  kovarna: {
    bpm: 58, beats: 3, humanize: 0.03, room: 'stone',
    lanes: [
      { inst: 'gurdy', on: [0], gain: 0.1, send: 0.3, text: 'D2+A2 - - | - - - | - - - | - - - | C2+G2 - - | - - - | D2+A2 - - | - - -' },
      { inst: 'strings', on: [0], gain: 0.07, send: 0.5, pan: -0.2, text: 'D3+A3 - - | - - - | F3+A3 - - | - - - | E3+G3 - - | - - - | D3+A3 - - | - - .' },
      { inst: 'fujara', on: [0], every: [2, 0], gain: 0.11, send: 0.7, pan: 0.2, text: 'D4 - F4 | A4 - - | - - . | . . . | E4 - G4 | A4 - - | - - - | . . .' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.26, send: 0.5, pan: 0.15, text: "D3 - - | . . A3' | F3 - - | . . . | C3 - - | . . G3' | D3 - - | . . ." },
    ],
  },

  // The House of Seven, counted in seven. 0 the table is friendly, 1 the house has started to watch the hero's hands.
  herna: {
    bpm: 96, beats: 3.5, humanize: 0.012, room: 'hull',
    lanes: [
      { inst: 'cimbalMuted', on: [0, 1], gain: 0.36, send: 0.2, pan: -0.2, text: riff("D3 . A3' . F3 . G#3'", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'stick', on: [0, 1], gain: 0.26, send: 0.3, pan: 0.35, text: 'x..o.o. | x..o.xo' },
      { inst: 'shaker', on: [0], gain: 0.14, send: 0.1, pan: -0.4, text: 'o.xo.x.' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.34, send: 0.4, pan: 0.1, text: `
        D4 . F4 . A4 - . | A4 - . G#4 . A4 . | G4 . E4 . C4 - . | D4 - - - . . . | F4 . A4 . C5 - . | B4 - . G#4 . E4 . | C4 . E4 . G#4 - . | A4 - - - . . .` },
      { inst: 'chug', on: [1], gain: 0.24, send: 0.15, text: riff("D2! . D2' . D2 . G#2'", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'frame', on: [1], gain: 0.34, send: 0.25, text: 'X..o.o. | X..o.xx' },
      { inst: 'strings', on: [1], gain: 0.085, send: 0.5, text: 'D4+G#4 - - - - - - | - - - - - - - | E4+A4 - - - - - - | - - - - - - - | F4+B4 - - - - - - | - - - - - - - | E4+G#4 - - - - - - | - - - - - - -' },
    ],
  },

  // The market: the same tune in a hurry, whistled while haggling.
  trziste: {
    bpm: 126, beats: 3, humanize: 0.012, room: 'yard',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.3, send: 0.15, pan: -0.25, text: "D3 A3' A3' | F3 A3' A3' | D3 A3' A3' | F3 A3' A3' | C3 G3' G3' | E3 G3' G3' | D3 A3' A3' | F3 A3' A3' | F3 C4' C4' | A3 C4' C4' | C3 G3' G3' | E3 G3' G3' | A2 E3' E3' | C3 E3' E3' | D3 A3' A3'" },
      { inst: 'shaker', on: [0], gain: 0.2, send: 0.1, pan: 0.4, text: 'o.xo.x | o.xoxx' },
      { inst: 'frame', on: [0], gain: 0.24, send: 0.15, text: 'X..o.. | x..o.o' },
      { inst: 'pipe', on: [0], every: [2, 0], gain: 0.15, send: 0.35, pan: 0.2, text: `
        D5! . F5 . A5 . | A5 - . A5 G#5 A5 | F5 . E5 . D5 . | F5 - - . A4 . | E5! . G5 . C6 . | B5 - A5 . G5 . | A5! - - - . . | A5 G#5 A5 . D5 . |
        F5! . A5 . C6 . | C6 - . C6 B5 A5 | G5 . E5 . C5 . | E5 - - . G4 . | C5! . E5 . A5 . | G#5 - F5 . E5 . | D5! - - - . .` },
      { inst: 'cimbal', on: [0], every: [2, 1], gain: 0.34, send: 0.3, pan: 0.05, text: `
        D4! . F4 . A4 . | A4 - . A4 G#4 A4 | F4 . E4 . D4 . | F4 - - . A3 . | E4! . G4 . C5 . | B4 - A4 . G4 . | A4! - - - . . | A4 G#4 A4 . D4 . |
        F4! . A4 . C5 . | C5 - . C5 B4 A4 | G4 . E4 . C4 . | E4 - - . G3 . | C4! . E4 . A4 . | G#4 - F4 . E4 . | D4! - - - . .` },
      { inst: 'stick', on: [0], every: [2, 1], gain: 0.24, send: 0.2, pan: 0.3, text: '..x..x | ..x.ox' },
    ],
  },

  // The tavern. 0 a quiet afternoon with the landlord, 1 the full evening: everybody knows the tune and nobody knows its end.
  krcma: {
    bpm: 116, beats: 3, humanize: 0.011, room: 'hall',
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.1, send: 0.25, text: 'D2+A2 - - | - - - | - - - | - - - | C2+G2 - - | - - - | D2+A2 - - | - - - | F2+C3 - - | - - - | C2+G2 - - | - - - | A1+E2 - - | - - - | D2+A2 - -' },
      { inst: 'cimbalSoft', on: [0], gain: 0.3, send: 0.45, pan: 0.15, text: `
        D4 - - | A4 - - | F4 - D4 | F4 - - | E4 - C5 | B4 - G4 | A4 - - | . . . | F4 - C5 | C5 - A4 | G4 - C4 | E4 - - | C4 - A4 | G#4 - E4 | D4 - -` },
      { inst: 'cimbalMuted', on: [1], gain: 0.32, send: 0.15, pan: -0.3, text: "D3 A3' A3' | F3 A3' A3' | D3 A3' A3' | F3 A3' A3' | C3 G3' G3' | E3 G3' G3' | D3 A3' A3' | F3 A3' A3' | F3 C4' C4' | A3 C4' C4' | C3 G3' G3' | E3 G3' G3' | A2 E3' E3' | C3 E3' E3' | D3 A3' A3'" },
      { inst: 'stomp', on: [1], gain: 0.4, send: 0.25, text: 'X..... | x.....' },
      { inst: 'clap', on: [1], gain: 0.42, send: 0.3, text: '..x.x. | ..x.x. | ..x.x. | ..x.xx' },
      { inst: 'frame', on: [1], gain: 0.32, send: 0.15, text: 'X.oo.o | X.oxo.' },
      { inst: 'cimbal', on: [1], gain: 0.42, send: 0.3, pan: 0.05, text: `
        D4! . F4 . A4 . | A4 - . A4 G#4 A4 | F4 . E4 . D4 . | F4 - - . A3 . | E4! . G4 . C5 . | B4 - A4 . G4 . | A4! - - - . . | A4 G#4 A4 . D4 . |
        F4! . A4 . C5 . | C5 - . C5 B4 A4 | G4 . E4 . C4 . | E4 - - . G3 . | C4! . E4 . A4 . | G#4 - F4 . E4 . | D4! - - - . .` },
      { inst: 'pipe', on: [1], every: [2, 1], grace: 'A5', gain: 0.17, send: 0.35, pan: 0.25, text: `
        D5! . F5 . A5 . | A5 - . A5 G#5 A5 | F5 . E5 . D5 . | F5 - - . A4 . | E5! . G5 . C6 . | B5 - A5 . G5 . | A5! - - - . . | A5 G#5 A5 . D5 . |
        F5! . A5 . C6 . | C6 - . C6 B5 A5 | G5 . E5 . C5 . | E5 - - . G4 . | C5! . E5 . A5 . | G#5 - F5 . E5 . | D5! - - - . .` },
      { inst: 'hey', on: [1], every: [2, 1], gain: 0.3, send: 0.4, text: '...... | ...... | ...... | ...... | ...... | ...... | ....X. | ...... | ...... | ...... | ...... | ...... | ...... | ...... | X.....' },
    ],
  },

  // The bridge at night. 0 nobody, 1 they talk and the hero counts his coins, 2 Klín, 3 Sojka. The town tune with its floor gone.
  most: {
    bpm: 112, beats: 4, humanize: 0.006, room: 'yard',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2, 3], gain: 0.12, send: 0.3, text: 'D2+A2 - - - | - - - - | - - - - | C2+G2 - - - | D2+A2 - - - | - - - - | F2+C3 - - - | E2+B2 - - -' },
      { inst: 'strings', on: [1], gain: 0.1, send: 0.5, text: 'D4+G#4 - - - | - - - - | E4+A4 - - - | - - - - | F4+B4 - - - | - - - - | E4+G#4 - - - | - - - -' },
      { inst: 'frame', on: [1], gain: 0.5, send: 0.35, text: 'X..o............ | X..o......x.....' },
      { inst: 'cimbalSoft', on: [1], gain: 0.3, send: 0.6, pan: 0.2, text: "D4 - F4 - | A4 - - G#4' | . . . . | . . . . | D4 - F4 - | B4 - - A4' | . . . . | . . . ." },
      { inst: 'bigDrum', on: [2, 3], gain: 0.42, send: 0.18, text: 'X.....x.X....... | X.....x.X...x.x.' },
      { inst: 'stick', on: [2, 3], gain: 0.42, send: 0.3, pan: 0.3, text: '....x..x....x... | ....x..x....x.xx' },
      { inst: 'chug', on: [2, 3], gain: 0.36, send: 0.12, text: riff("D2! . D2' D2 . D2' G#2! . D2! . D2' D2 . F2 E2 .", 'D2 D2 C2 D2 F2 F2 E2 D2') },
      { inst: 'cimbal', on: [2], gain: 0.54, send: 0.25, pan: -0.1, text: `
        D4! - F4 - A4! - - . | G#4 A4 F4 . D4 - - . | E4! - G4 - C5! - - . | B4 A4 G#4 . D4 - - . |
        F4! - A4 - C5! - - . | B4 A4 G#4 . F4 - - . | E4! - G#4 - B4! - - . | A4 G#4 E4 . D4 - - .` },
      { inst: 'pipe', on: [3], grace: 'A5', gain: 0.29, send: 0.3, pan: 0.15, text: `
        D5! F5 A5 F5 G#5! F5 D5 . | A4 D5 F5 D5 G#4 A4 D5 . | C5! E5 G5 E5 C5! B4 G4 . | D5! - - A4 G#4 A4 D5 . |
        F5! A5 F5 C5 A4! C5 F5 . | E5 F5 E5 C5 B4 A4 F4 . | E5! G#5 B4 E5 G#4! B4 E5 . | D5! - - - . . A4 .` },
      { inst: 'frameSlap', on: [3], gain: 0.4, send: 0.15, pan: -0.35, text: '..xo..xx..xo.xxo' },
    ],
    rise: [['bigDrum', 0, 1], ['stick', 0, 0.7]],
  },

  // ---------- fights outside the Ohrada ----------

  // Out in the open. 0 it is over, 1 goblins (the den's limp, now running), 2 people who have nothing left, 3 beasts.
  lov: {
    bpm: 126, beats: 3.5, humanize: 0.008, room: 'field',
    lanes: [
      { inst: 'gurdy', on: [0, 2, 3], gain: 0.11, send: 0.3, text: 'D2+A2 - - - - - - | - - - - - - - | C2+G2 - - - - - - | D2+G#2 - - - - - -' },
      { inst: 'cimbalMuted', on: [1], gain: 0.36, send: 0.15, pan: -0.25, text: riff("D3! . A3' G#3' D4 A3' .", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'stick', on: [1, 2], gain: 0.42, send: 0.25, pan: 0.35, text: 'x.ox.xo | x.oxx.o' },
      { inst: 'stomp', on: [1, 2], gain: 0.36, send: 0.2, text: 'X...X.. | X...X.x' },
      { inst: 'frame', on: [1, 2], gain: 0.42, send: 0.2, text: 'X.o.X.o | X.o.Xoo' },
      { inst: 'pipe', on: [1], grace: 'A5', gain: 0.24, send: 0.3, pan: 0.15, text: `
        D5! F5 A5 . G#5 A5 . | F5 . D5 . . . . | E5! G5 C5 . B4 C5 . | D5 . . . A4 . . | F5! A5 C5 . B4 C5 . | G#4 . B4 . E5 . . | C5! E5 A4 . G#4 A4 . | D5 . . . . . .` },
      { inst: 'chug', on: [2, 3], gain: 0.34, send: 0.12, text: riff("D2! . D2' D2 . G#2 .", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'cimbal', on: [2], gain: 0.5, send: 0.25, pan: -0.1, text: `
        D4! . F4 . A4 . . | G#4 . F4 . D4 . . | E4! . G4 . C5 . . | A4 . . . . . . | F4! . A4 . C5 . . | B4 . G#4 . E4 . . | A4! . G#4 . E4 . . | D4 . . . . . .` },
      { inst: 'bigDrum', on: [3], gain: 0.46, send: 0.22, text: 'X...... | X...x.. | X...... | X.x.x.x' },
      { inst: 'frameSlap', on: [3], gain: 0.4, send: 0.2, pan: -0.35, text: '..x..xo | ..x.oxo' },
      { inst: 'strings', on: [3], gain: 0.15, send: 0.4, text: 'D3+G#3 - - - - - - | - - - - - - - | F3+B3 - - - - - - | E3+A3 - - - - - -' },
      { inst: 'cimbalMuted', on: [3], gain: 0.4, send: 0.2, pan: 0.2, text: "D3! . D3' . F3 . G#3 | A3 . G#3 . F3 . . | D3! . D3' . F3 . A3 | B3 . A3 . G#3 . ." },
    ],
    rise: [['bigDrum', 0, 1], ['stomp', 0, 0.8]],
    win: { cimbal: 'D4! F4 A4 D5! . .', frame: 'X..X..', stomp: 'X..X..' },
  },

  // The mines. Each floor group adds a layer: 0 floors 1-2, 1 to the fifth, 2 to the eighth, 3 the bottom.
  // Hlubina: a work song whose singers never came back up. The pick keeps its beat alone.
  hlubina: {
    bpm: 66, beats: 4, humanize: 0.02, room: 'cavern',
    lanes: [
      { inst: 'strings', on: [0, 1, 2, 3], gain: 0.08, send: 0.7, text: 'D2+A2 - - - | - - - - | C2+G2 - - - | D2+G#2 - - -' },
      { inst: 'cimbalSoft', on: [0, 1], gain: 0.24, send: 0.8, pan: 0.2, text: 'D4 . F4 . | A4 . . . | G#4 . F4 . | D4 . . . | E4 . G4 . | C5 . . . | A4 . G#4 . | D4 . . .' },
      { inst: 'stick', on: [1, 2, 3], gain: 0.22, send: 0.6, pan: 0.4, text: 'x....... | x.....o.' },
      { inst: 'stomp', on: [2, 3], gain: 0.26, send: 0.45, text: 'X....... | X...x...' },
      { inst: 'cimbalMuted', on: [2, 3], gain: 0.26, send: 0.3, pan: -0.25, text: riff("D3 . D3' . F3 . G#3 .", 'D2 D2 C2 D2') },
      { inst: 'bigDrum', on: [3], gain: 0.36, send: 0.4, text: 'X....... | ....X.x.' },
      { inst: 'gurdy', on: [3], gain: 0.1, send: 0.4, text: 'D2+A2 - - - | - - - - | C2+G2 - - - | D2+G#2 - - -' },
    ],
  },
  // Kořeny: something slow in three that grows sideways.
  koreni: {
    bpm: 72, beats: 3, humanize: 0.03, room: 'cavern',
    lanes: [
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.16, send: 0.8, pan: -0.2, text: 'D3 - - | F3 - - | G#3 - - | . . . | A3 - - | F3 - - | E3 - - | . . .' },
      { inst: 'cimbalSoft', on: [0, 1, 2, 3], gain: 0.2, send: 0.7, pan: 0.25, text: 'D4 . A4 | . F4 . | G#4 . D5 | . . . | C4 . G4 | . E4 . | A4 . F4 | . . .' },
      { inst: 'cimbalMuted', on: [1, 2, 3], gain: 0.22, send: 0.35, pan: -0.3, text: "D3 . A3' . F3 . | D3 . G#3' . F3 . | C3 . G3' . E3 . | D3 . A3' . G#3 ." },
      { inst: 'strings', on: [2, 3], gain: 0.1, send: 0.6, text: 'D3+G#3 - - | - - - | F3+B3 - - | E3+A3 - -' },
      { inst: 'stomp', on: [2, 3], gain: 0.22, send: 0.4, text: 'X..... | ...x..' },
      { inst: 'frame', on: [3], gain: 0.26, send: 0.35, text: 'X..o.o | X..o..' },
    ],
  },
  // Sluj: glass. Few notes, long echoes, and from the sixth floor the morning bell's own intervals in the wrong order.
  sluj: {
    bpm: 54, beats: 4, humanize: 0.03, room: 'cavern',
    lanes: [
      { inst: 'cimbalSoft', on: [0, 1, 2, 3], gain: 0.2, send: 0.95, pan: 0.3, text: 'A5 . . . | . . E5 . | . . . . | G#5 . . . | . . D5 . | . . . . | B5 . . . | . . . .' },
      { inst: 'cimbalSoft', on: [1, 2, 3], every: [2, 1], gain: 0.2, send: 0.7, pan: -0.3, text: 'D3 - - - | . . . . | F3 - - - | . . . . | E3 - - - | . . . . | D3 - - - | . . . .' },
      { inst: 'strings', on: [0, 1], gain: 0.07, send: 0.8, text: 'A3+E4 - - - | - - - - | G#3+D4 - - - | - - - -' },
      { inst: 'strings', on: [2, 3], gain: 0.1, send: 0.7, text: 'D2+G#2 - - - | - - - - | C2+G2 - - - | D2+A2 - - -' },
      { inst: 'cimbal', on: [2, 3], gain: 0.22, send: 0.8, pan: 0.1, text: 'G#4 . . D4 | . . . . | A4 . . F4 | . . . .' },
      { inst: 'bigDrum', on: [3], gain: 0.34, send: 0.5, text: 'X....... | ........ | X..x.... | ........' },
    ],
  },
  // A guardian holds the way down. 1 on the fifth floor, 2 on the tenth, 3 when it is nearly beaten.
  strazce: {
    bpm: 116, beats: 4, humanize: 0.007, room: 'cavern',
    lanes: [
      { inst: 'gurdy', on: [0], gain: 0.1, send: 0.4, text: 'D2+A2 - - - | - - - - | D2+G#2 - - - | - - - -' },
      { inst: 'chug', on: [1, 2, 3], gain: 0.36, send: 0.14, text: riff("D2! . D2 D2' . D2 G#2 .", 'D2 D2 F2 E2 D2 D2 C2 A1') },
      { inst: 'stomp', on: [1, 2, 3], gain: 0.4, send: 0.22, text: 'X...X... | X...X.x.' },
      { inst: 'frame', on: [1, 2, 3], gain: 0.4, send: 0.22, text: 'X.o.X.oo | X.o.Xoxo' },
      { inst: 'pipe', on: [1, 3], grace: 'A4', gain: 0.22, send: 0.4, pan: 0.15, text: 'D5! . . F5 | G#5 . . . | A5 . F5 . | D5 . . . | E5! . . G5 | C5 . . . | B4 . G#4 . | A4 . . .' },
      { inst: 'bigDrum', on: [2, 3], gain: 0.46, send: 0.3, text: 'X....... | X..x..x.' },
      { inst: 'cimbal', on: [2, 3], gain: 0.44, send: 0.3, pan: -0.15, text: 'D4! . A3 . D4 . F4 . | G#4 . F4 . D4 . . . | C4! . G3 . C4 . E4 . | A4 . G#4 . D4 . . .' },
      { inst: 'strings', on: [2, 3], gain: 0.15, send: 0.45, text: 'D3+G#3 - - - | - - - - | F3+B3 - - - | E3+A3 - - -' },
      { inst: 'frameSlap', on: [3], gain: 0.42, send: 0.22, pan: -0.35, text: '..x.x.xo | ..xox.xx' },
    ],
    rise: [['bigDrum', 0, 1], ['stomp', 0, 0.8]],
    win: { cimbal: 'D4! F4 A4 D5! . .', frame: 'X..X..', stomp: 'X..X..' },
  },

  // The cult. The hero's own motif on strings held by a hand, always one note short. 1 the congregation, 2 one of the four Voices, 3 the Voice is losing.
  kult: {
    bpm: 92, beats: 5, humanize: 0.008, room: 'stone',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.29, send: 0.75, pan: 0.15, text: "A3 . D4 . E4 | F4 . G#4 . . | . . . . . | A4 . . . . | . . . . . | D4 . F4 . G#4 | . . . . . | . . . . ." },
      { inst: 'strings', on: [0, 1], gain: 0.116, send: 0.7, text: 'D2+A2 - - - - | - - - - . | D2+G#2 - - - - | - - - . .' },
      { inst: 'cimbalMuted', on: [1, 2, 3], gain: 0.522, send: 0.25, pan: -0.2, text: riff("D3! . D3' G#3 .", 'D2 D2 F2 E2 D2 D2 C2 A1') },
      { inst: 'stomp', on: [1, 2, 3], gain: 0.493, send: 0.35, text: 'X..X. | X..X.' },
      { inst: 'stick', on: [1, 2], gain: 0.406, send: 0.4, pan: 0.35, text: '..x.o | ..xx.' },
      { inst: 'chug', on: [2, 3], gain: 0.493, send: 0.16, text: riff("D2! . D2 D2' G#2", 'D2 D2 F2 E2 D2 D2 C2 A1') },
      { inst: 'gurdy', on: [2, 3], gain: 0.174, send: 0.4, text: 'D2+A2 - - - - | - - - - - | D2+G#2 - - - - | - - - - .' },
      { inst: 'pipe', on: [2, 3], grace: 'A4', gain: 0.304, send: 0.45, pan: 0.15, text: 'A4! . D5 . E5 | F5 . G#5 . . | . . . . . | A5 . . . . | F5! . E5 . D5 | G#4 . B4 . . | . . . . . | A4 . . . .' },
      { inst: 'frame', on: [2, 3], gain: 0.58, send: 0.25, text: 'X.oX. | X.oXo' },
      { inst: 'bigDrum', on: [3], gain: 0.638, send: 0.35, text: 'X.... | X..x.' },
      { inst: 'frameSlap', on: [3], gain: 0.551, send: 0.25, pan: -0.35, text: '..x.x | .xx.x' },
      { inst: 'strings', on: [2, 3], gain: 0.189, send: 0.5, text: 'D3+G#3 - - - - | - - - - . | F3+B3 - - - - | E3+A3 - - - .' },
    ],
    rise: [['bigDrum', 0, 0.9]],
    win: { cimbal: 'A3 D4 E4 F4 G#4 A4 D5!', stomp: 'X.....X' },
  },

  // Hejkal. The forest breaks off every phrase, so does this. 1 it has seen the hero, 2 the roots are awake.
  hejkal: {
    bpm: 92, beats: 4, humanize: 0.01, room: 'wood',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2], gain: 0.13, send: 0.4, text: 'D2+G#2 - - - | - - - - | C2+G2 - - - | D2+A2 - - -' },
      { inst: 'bigDrum', on: [1, 2], gain: 0.46, send: 0.35, text: 'X.........x..... | X.........x.x...' },
      { inst: 'strings', on: [1, 2], gain: 0.15, send: 0.5, pan: -0.15, text: 'D4 - - G#4 | - - . . | F4 - - B4 | - - . . | E4 - - A4 | - - . . | G#4 - F4 E4 | D4 - . .' },
      { inst: 'stick', on: [1, 2], gain: 0.36, send: 0.45, pan: 0.35, text: '...x..x......x.. | ...x..x..x......' },
      { inst: 'fujara', on: [1], gain: 0.2, send: 0.8, pan: 0.25, text: '. . . . | A4 - G#4 - | . . . . | C5 - B4 -' },
      { inst: 'chug', on: [2], gain: 0.4, send: 0.15, text: riff("D2! D2' . D2 . D2' G#2 .", 'D2 D2 C2 D2 F2 F2 E2 D2') },
      { inst: 'frameSlap', on: [2], gain: 0.42, send: 0.25, pan: -0.3, text: '..x..xo...x.xo.x' },
      { inst: 'cimbal', on: [2], gain: 0.5, send: 0.35, pan: 0.1, text: 'D4! . F4 . G#4 . A4 . | B4 - G#4 . . . . . | C5! . A4 . F4 . E4 . | G#4 - . . . . . . | D4! . F4 . G#4 . A4 . | D5 - B4 . . . . . | A4! . G#4 . F4 . E4 . | D4 - . . . . . .' },
    ],
    rise: [['bigDrum', 0, 1]],
    win: { cimbal: 'D4! . A4 . D5! . . .', bigDrum: 'X...X...' },
  },

  // Světlonoš, the circle's five, with somebody else's light swinging over it. 2 after he opens the lantern.
  svetlonos: {
    bpm: 118, beats: 5, humanize: 0.006, room: 'stone',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2], gain: 0.11, send: 0.45, text: 'D2+A2 - - - - | - - - - - | D2+G#2 - - - - | C2+G2 - - - -' },
      { inst: 'cimbalSoft', on: [1, 2], gain: 0.42, send: 0.5, pan: 0.2, text: "D5 A4' F4' A4' D5 A4' G#4' A4' F4' E4' | D5 A4' F4' A4' D5 A4' B4' A4' G#4' F4' | E5 B4' G#4' B4' E5 B4' A4' B4' G#4' E4' | C5 G4' E4' G4' C5 G4' A4' G4' E4' C4'" },
      { inst: 'frame', on: [1, 2], gain: 0.46, send: 0.3, text: 'X..x..X.x. | X..x..X.xo' },
      { inst: 'chug', on: [1, 2], gain: 0.32, send: 0.15, text: riff("D2! . . D2 . . D2! . G#2 .", 'D2 D2 E2 C2') },
      { inst: 'pipe', on: [2], grace: 'A5', gain: 0.27, send: 0.4, pan: -0.1, text: 'D5! - A5 - G#5 | F5 - - D5 - | E5! - B4 - G#4 | E5 - - - . | F5! - C5 - A5 | G#5 - - F5 - | E5! - G5 - B4 | D5 - - - .' },
      { inst: 'bigDrum', on: [2], gain: 0.42, send: 0.25, text: 'X.....X... | X.....X.x.' },
      { inst: 'shaker', on: [2], gain: 0.22, send: 0.2, pan: 0.4, text: 'o.xo.xo.xx' },
    ],
    rise: [['bigDrum', 0, 0.9], ['iron', 0, 0.6]],
    win: { cimbal: 'D4! F4 A4 G#4 A4 D5! . . . .', frame: 'X..X..X...' },
  },

  // Kolbiště. One drum far under the sand, and every champion brings a tune of their own:
  // 1 Dora Veřej knocks, 2 Oldřich Cvik ticks, 3 Ctibor Kotva drags the floor down, 4 Ozvěna repeats what the hero has just played.
  zapas: {
    bpm: 120, beats: 4, humanize: 0.005, room: 'hall',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2, 3, 4], gain: 0.11, send: 0.35, text: 'D2+A2 - - - | - - - - | F2+C3 - - - | E2+B2 - - -' },
      { inst: 'bigDrum', on: [1, 2, 4], gain: 0.42, send: 0.2, text: 'X...x...X...x... | X...x...X..xx...' },
      { inst: 'clap', on: [1, 4], gain: 0.62, send: 0.3, text: '....X.......X... | ....X.......X.x.' },
      { inst: 'chug', on: [1, 4], gain: 0.36, send: 0.14, text: riff("D2! . D2' D2 . D2' D2 . D2! . F2 . G#2 . A2 .", 'D2 D2 F2 E2 D2 C2 A1 D2') },
      { inst: 'stomp', on: [1], gain: 0.5, send: 0.3, text: 'X.X.X........... | X.X.X.....X.X...' },
      { inst: 'cimbal', on: [1], gain: 0.52, send: 0.25, pan: -0.1, text: `
        D4! D4 D4 . A4 - F4 . | G#4 . A4 . D4 - . . | F4! F4 F4 . C5 - A4 . | B4 . G#4 . E4 - . . | D4! D4 D4 . A4 - F4 . | E4 . G4 . C5 - . . | A4! A4 A4 . G#4 - E4 . | D4 - . . . . . .` },
      { inst: 'stick', on: [2], gain: 0.5, send: 0.25, pan: 0.3, text: 'X...o...x...o...' },
      { inst: 'cimbalMuted', on: [2], gain: 0.46, send: 0.18, pan: -0.25, text: riff("D3! A3' D4 A3' F4 A3' D4 A3' G#4 A3' F4 A3' D4 A3' E4 A3'", 'D2 D2 F2 E2 D2 C2 A1 D2') },
      { inst: 'pipe', on: [2], gain: 0.24, send: 0.3, pan: 0.15, text: 'D5 . A4 . D5 . F5 . | A5 - - . G#5 . F5 . | C5 . F5 . A5 . C5 . | B4 - - . . . . . | D5 . A4 . D5 . F5 . | E5 - - . G5 . E5 . | C5 . B4 . A4 . G#4 . | D5 - - . . . . .' },
      { inst: 'iron', on: [2, 3], gain: 0.2, send: 0.5, pan: 0.2, text: 'X............... | ................' },
      { inst: 'bigDrum', on: [3], gain: 0.5, send: 0.35, text: 'X.......X..x.... | X.......X.......' },
      { inst: 'strings', on: [3], gain: 0.17, send: 0.45, text: 'D3+A3 - - - | G#3+D4 - - - | F3+C4 - - - | E3+B3 - G#3+D4 -' },
      { inst: 'chug', on: [3], gain: 0.42, send: 0.2, text: riff("D2! . . . D2 . . . G#2! . . . D2 . F2 .", 'D2 D2 F2 E2') },
      { inst: 'cimbal', on: [3], gain: 0.5, send: 0.4, pan: -0.1, text: 'D4! - - - A3 - - - | G#3! - - - . . . . | F4! - - - C4 - - - | B3! - G#3 - E4 - . .' },
      // the hero's own motif and, half a bar later, somebody who has learnt it
      { inst: 'cimbal', on: [4], gain: 0.52, send: 0.25, pan: -0.4, text: 'A3! D4 E4 F4 . . . . | G#4! A4 D4 . . . . . | C4! F4 G4 A4 . . . . | B4! G#4 E4 . . . . .' },
      { inst: 'pipe', on: [4], gain: 0.27, send: 0.45, pan: 0.45, text: '. . . . A4! D5 E5 F5 | . . . . G#5! A5 D5 . | . . . . C5! F5 G5 A5 | . . . . B5! G#5 E5 .' },
    ],
    rise: [['bigDrum', 0, 1], ['stomp', 0, 0.9]],
    win: { cimbal: 'D4! F4 A4 D5! . . . .', stomp: 'X..X....', hey: '...X....', bigDrum: 'X..X....' },
  },

  // The Pit under the bridge: fists, barrels and a crowd that stamps. 1 Soudek, 2 Udice, 3 Mnišek.
  jama: {
    bpm: 132, beats: 4, humanize: 0.011, room: 'cavern',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2, 3], gain: 0.1, send: 0.35, text: 'D2+G#2 - - - | - - - - | C2+G2 - - - | D2+A2 - - -' },
      { inst: 'stomp', on: [1, 2, 3], gain: 0.52, send: 0.3, text: 'X...X...X...X... | X...X...X.X.X...' },
      { inst: 'clap', on: [1, 2, 3], gain: 0.6, send: 0.35, text: '....X.......X... | ....X.......X.xx' },
      { inst: 'stick', on: [2, 3], gain: 0.4, send: 0.3, pan: 0.35, text: '..x..x..x..x..x. | ..x..x..x.x.x.x.' },
      { inst: 'chug', on: [1], gain: 0.4, send: 0.18, text: riff("D2! . . D2 . . G#2 . D2! . . D2 . . F2 .", 'D2 D2 C2 D2') },
      { inst: 'cimbalMuted', on: [2, 3], gain: 0.42, send: 0.2, pan: -0.25, text: riff("D3! . F3 . G#3 . A3 . D3 . F3 . G#3 A3 F3 .", 'D2 D2 C2 D2 F2 E2 A1 D2') },
      { inst: 'cimbal', on: [1, 2], gain: 0.46, send: 0.3, pan: 0.1, text: 'D4! . . F4 . . G#4 . | A4 . G#4 . F4 . . . | E4! . . G4 . . C5 . | A4 . . . . . . . | D4! . . F4 . . G#4 . | A4 . B4 . C5 . . . | A4! . G#4 . F4 . E4 . | D4 . . . . . . .' },
      { inst: 'pipe', on: [3], grace: 'A5', gain: 0.26, send: 0.3, pan: 0.15, text: 'D5! F5 G#5 A5 F5 D5 . A4 | D5 F5 E5 D5 C5 A4 . . | E5! G5 A5 G5 E5 C5 . G4 | C5 E5 D5 . . . . . | F5! A5 G#5 F5 D5 F5 . D5 | E5 G#5 B4 E5 . . . . | C5! B4 A4 G#4 A4 E5 . . | D5 . . . . . . .' },
      { inst: 'hey', on: [1, 2, 3], every: [2, 1], gain: 0.34, send: 0.45, text: '............X... | ................ | ............X... | ................' },
    ],
    rise: [['stomp', 0, 1], ['hey', 0, 0.7]],
    win: { cimbal: 'D4! F4 A4 D5! . . . .', stomp: 'X..X....', hey: '...X....' },
  },

  // ---------- inside the big city ----------

  // Klika's shop: a music box somebody pawned. It has lost two teeth.
  klika: {
    bpm: 60, beats: 3, humanize: 0.008, room: 'hull',
    lanes: [
      { inst: 'cimbalSoft', on: [0], gain: 0.42, send: 0.45, pan: 0.2, text: "D5 . F5 . A5' . | A5' . . . G#5' . | F5 . . . D5' . | F5 . . . . . | E5 . . . C5' . | B4 . A4 . . . | A4 . . . . . | . . . . . ." },
      { inst: 'cimbalMuted', on: [0], gain: 0.27, send: 0.3, pan: -0.25, text: "D3 . A3' | F3 . . | D3 . A3' | F3 . . | C3 . G3' | E3 . . | D3 . A3' | . . ." },
      { inst: 'strings', on: [0], every: [2, 1], gain: 0.09, send: 0.6, text: 'D3+A3 - - | - - - | - - - | - - - | C3+G3 - - | - - - | D3+A3 - - | - - -' },
    ],
  },
  // The Exchange: everybody plays the same four notes and each believes to have been first.
  burza: {
    bpm: 138, beats: 4, humanize: 0.009, room: 'hall',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.3, send: 0.2, pan: -0.35, text: riff("D3 F3 A3 G#3 D3 F3 A3 .", 'D2 D2 F2 E2 C2 C2 A1 D2') },
      { inst: 'cimbalMuted', on: [0], gain: 0.22, send: 0.25, pan: 0.35, text: riff(". D4 F4 A4' G#4 . D4' F4", 'D2 D2 F2 E2 C2 C2 A1 D2') },
      { inst: 'stick', on: [0], gain: 0.18, send: 0.3, pan: 0.2, text: 'x..o..x...o.x... | x..o..x.o...x.o.' },
      { inst: 'frame', on: [0], gain: 0.22, send: 0.25, text: 'X.......o....... | X.......o...o...' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.3, send: 0.4, text: 'D4 - F4 A4 | - - G#4 . | C5 - A4 F4 | B4 - . . | G4 - E4 C4 | E4 - . . | A4 - C5 G#4 | D4 - . .' },
    ],
  },
  // The Copyist's desk: four fingers, one pen, a long afternoon.
  opisovna: {
    bpm: 66, beats: 4, humanize: 0.016, room: 'hull',
    lanes: [
      { inst: 'cimbalSoft', on: [0], gain: 0.25, send: 0.45, pan: 0.1, text: "D4 A3' F4 A3' | E4 A3' D4 - | C4 G3' E4 G3' | D4 - - . | F4 C4' A4 C4' | G4 - E4 . | A3 E3' C4 E3' | D4 - - ." },
      { inst: 'strings', on: [0], gain: 0.055, send: 0.6, text: 'D3+A3 - - - | - - - - | C3+G3 - - - | D3+A3 - - - | F3+C4 - - - | C3+G3 - - - | A2+E3 - - - | D3+A3 - - -' },
    ],
  },
  // The guild house: the ferrymen's old song, slow enough to row to. By evening somebody claps along.
  cech: {
    bpm: 84, beats: 3, humanize: 0.014, room: 'hall', night: true,
    lanes: [
      { inst: 'gurdy', on: [0, 1], gain: 0.095, send: 0.3, text: 'D2+A2 - - | - - - | C2+G2 - - | D2+A2 - - | F2+C3 - - | C2+G2 - - | A1+E2 - - | D2+A2 - -' },
      { inst: 'cimbalMuted', on: [0, 1], gain: 0.24, send: 0.2, pan: -0.25, text: "D3 A3' A3' | F3 A3' A3' | C3 G3' G3' | D3 A3' A3' | F3 C4' C4' | C3 G3' G3' | A2 E3' E3' | D3 A3' A3'" },
      { inst: 'cimbalSoft', on: [0, 1], gain: 0.32, send: 0.4, pan: 0.1, text: 'A3 . D4 - F4 . | E4 . D4 - - . | G4 . E4 - C4 . | D4 - - - . . | A4 . C5 - A4 . | G4 . E4 - G4 . | A4 . G#4 - E4 . | D4 - - - . .' },
      { inst: 'stomp', on: [1], gain: 0.26, send: 0.3, text: 'X..... | x.....' },
      { inst: 'clap', on: [1], gain: 0.28, send: 0.35, text: '..x.x. | ..x...' },
      { inst: 'fujara', on: [0, 1], every: [2, 1], gain: 0.1, send: 0.7, pan: 0.25, text: 'A4 - - | - - - | G4 - E4 | D4 - - | C5 - - | G4 - - | A4 - G#4 | D4 - -' },
    ],
  },
  // The smeltery: the furnace breathes in four, the metal does not care.
  hut: {
    bpm: 56, beats: 4, humanize: 0.02, room: 'stone',
    lanes: [
      { inst: 'gurdy', on: [0], gain: 0.11, send: 0.35, text: 'D2+A2 - - - | - - - - | F2+C3 - - - | E2+B2 - - -' },
      { inst: 'strings', on: [0], gain: 0.08, send: 0.5, text: 'D3+A3 - - - | F3+A3 - - - | F3+C4 - - - | E3+G#3 - - -' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.27, send: 0.6, pan: 0.15, text: 'D4 - F4 - | A4 - - . | C5 - A4 - | G#4 - E4 .' },
      { inst: 'iron', on: [0], gain: 0.07, send: 0.8, pan: -0.3, text: 'X............... | ................ | ................ | ................' },
    ],
  },
  // Following somebody at night. Plucked strings on tiptoe, and a heartbeat that is not in time with them.
  stopovani: {
    bpm: 92, beats: 4, humanize: 0.012, room: 'alley',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.32, send: 0.35, pan: -0.2, text: "D3 . . F3 . . G#3 . | . . A3' . . . . . | D3 . . F3 . . E3 . | . . . . . . C3' ." },
      { inst: 'frame', on: [0], gain: 0.3, send: 0.4, text: 'X.o............. | X.o.............' },
      { inst: 'strings', on: [0], gain: 0.07, send: 0.6, pan: 0.2, text: 'D4+G#4 - - - | - - - - | F4+A4 - - - | E4+G#4 - - -' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.24, send: 0.7, pan: 0.3, text: "A4 - . G#4' | - . . . | B4 - . A4' | - . . ." },
    ],
  },
  // Cups and a pea. It sounds easy, that is the trick.
  skorapky: {
    bpm: 104, beats: 3, humanize: 0.014, room: 'cavern',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.32, send: 0.3, pan: -0.2, text: "D3 . A3' . F3 . | G#3' . A3 . . . | C3 . G3' . E3 . | . . A3 . G#3' ." },
      { inst: 'stick', on: [0], gain: 0.2, send: 0.35, pan: 0.35, text: 'x..o.o | ..x..o | x..o.o | .x.x..' },
      { inst: 'cimbalSoft', on: [0], every: [2, 1], gain: 0.28, send: 0.5, pan: 0.15, text: 'D4 F4 A4 . G#4 . | A4 . F4 . D4 . | E4 G4 C5 . B4 . | A4 . . . . .' },
    ],
  },
  // Watching the market through a spyglass: the market tune kept at arm's length, with one light-fingered voice in it.
  kapsari: {
    bpm: 108, beats: 3, humanize: 0.012, room: 'field',
    lanes: [
      { inst: 'cimbalMuted', on: [0], gain: 0.26, send: 0.35, pan: -0.25, text: "D3 A3' A3' | F3 A3' A3' | F3 C4' C4' | C3 G3' G3' | D3 A3' A3' | F3 A3' A3' | A2 E3' E3' | D3 A3' A3'" },
      { inst: 'shaker', on: [0], gain: 0.12, send: 0.2, pan: 0.4, text: 'o.xo.. | o.xo.x' },
      { inst: 'cimbalSoft', on: [0], gain: 0.27, send: 0.45, pan: 0.2, text: ". . . . D5' F5' | A5 . . . . . | . . . . C5' A4' | G4 . . . . . | . . . . D5' F5' | G#5 . A5 . . . | . . . . E5' C5' | D5 . . . . ." },
      { inst: 'frame', on: [0], gain: 0.2, send: 0.25, text: 'X..... | ...o..' },
    ],
  },

  // Vavřinec Zvon, in seven. 0 he walks in, 1 phase one, 2 phase two, 3 the last quarter.
  zvon: {
    bpm: 138, beats: 3.5, humanize: 0.004, room: 'yard',
    lanes: [
      { inst: 'gurdy', on: [0, 1, 2, 3], gain: 0.13, send: 0.25, text: 'D2+A2 - - - - - - | - - - - - - - | - - - - - - - | C2 - - - - - - | D2+A2 - - - - - - | - - - - - - - | F2 - - - - - - | E2 - - - - - -' },
      { inst: 'iron', on: [0], gain: 0.22, send: 0.8, text: 'X...... | ....... | ....... | ....... ' },
      { inst: 'bigDrum', on: [0], gain: 0.4, send: 0.5, text: '....... | x...o.. | ....... | x...o.x' },

      { inst: 'chug', on: [1, 2, 3], gain: 0.34, send: 0.12, text: riff("D2! . D2 D2' F2! . D2 . G#2! . A2 . F2 E2", 'D2 D2 D2 C2 D2 D2 F2 E2 D2 D2 D2 C2 D2 D2 F2 E2 F2 F2 C2 C2 E2 E2 A1 A1') },
      { inst: 'bigDrum', on: [1, 2, 3], gain: 0.43, send: 0.18, text: 'X...x...X..x.. | X...x...X..x.. | X...x...X..x.. | X...x..xX.x.xx' },
      { inst: 'stomp', on: [1, 2, 3], gain: 0.42, send: 0.2, text: 'X...X...X.....' },
      { inst: 'iron', on: [1, 2, 3], gain: 0.3, send: 0.35, pan: 0.2, text: 'X............. | ........x..... | X............. | ........x...x.' },
      { inst: 'clap', on: [2, 3], gain: 0.62, send: 0.25, text: '..x...x...x.x. | ..x...x...x.xx' },
      { inst: 'cimbal', on: [1], gain: 0.52, send: 0.25, pan: -0.15, text: `
        D4! . F4 . E4 D4 C4 | D4 . A3 . . . . | D4! . F4 . G#4 . F4 | E4 . G4 . . E4 C4 | D4! . F4 . E4 D4 C4 | D4 . A3 . B3 C4 D4 | F4! . E4 . C4 . A3 | E4! . G#3 . B3 . E4 |
        D4! . F4 . E4 D4 C4 | D4 . A3 . . . . | D4! . F4 . G#4 . F4 | E4 . G4 . . E4 C4 | D4! . F4 . E4 D4 C4 | D4 . A3 . B3 C4 D4 | F4! . E4 . C4 . A3 | E4! . G#3 . B3 . E4 |
        F4! . A4 . C5 . A4 | F4 . A4 . C5 . . | E4! . G4 . C5 . G4 | E4 . . . . . . | E4! . G#4 . B4 . G#4 | E4 . G#4 . B4 . . | A4! . G#4 . E4 . C4 | A3 . B3 . C4 . E4` },
      { inst: 'pipe', on: [2, 3], grace: 'A5', gain: 0.31, send: 0.3, pan: 0.1, text: `
        D5! - F5 - E5 D5 C5 | D5 - A4 - - - . | D5! - F5 - G#5 - F5 | E5 - G5 - - E5 C5 | D5! - F5 - E5 D5 C5 | D5 - A4 - B4 C5 D5 | F5! - E5 - C5 - A4 | E5! - G#4 - B4 - E5 |
        D5! - F5 - E5 D5 C5 | D5 - A4 - - - . | D5! - F5 - G#5 - F5 | A5! - G#5 - F5 E5 C5 | D5! - F5 - E5 D5 C5 | D5 - A4 - B4 C5 D5 | F5! - E5 - C5 - A4 | E5! - G#4 - B4 - E5 |
        F5! - - - A5 - - | - - F5 - C5 - - | E5! - - - G5 - - | - - E5 - C5 - - | E5! - - - G#5 - - | - - E5 - B4 - - | A5! - - - G#5 - E5 | A4 - B4 - C5 - E5` },
      { inst: 'strings', on: [2, 3], gain: 0.13, send: 0.45, pan: -0.2, text: 'D4+A4 - - - - - - | - - - - - - - | D4+G#4 - - - - - - | C4+G4 - - - - - - | D4+A4 - - - - - - | - - - - - - - | F4+A4 - - - - - - | E4+G#4 - - - - - -' },
      { inst: 'cimbal', on: [3], gain: 0.26, send: 0.2, pan: -0.35, text: riff("D4! A3' D4' A3' F4! A3' D4' A3' G#4! A3' A4 A3' F4' E4'", 'D2 D2 D2 C2 D2 D2 F2 E2') },
      { inst: 'frameSlap', on: [3], gain: 0.42, send: 0.12, pan: 0.35, text: 'x.oxx.oxx.oxox' },
      { inst: 'hey', on: [2, 3], gain: 0.42, send: 0.4, text: '.............. | .............. | .............. | ............X.' },
    ],
    rise: [['bigDrum', 0, 1], ['iron', 0, 1], ['hey', 0, 0.7]],
    win: { cimbal: 'D4! F4 G#4 A4 D5! . . . . .', pipe: 'D5! - - - D5 - - - - .', bigDrum: 'X...X.....', stomp: 'X...X.....', hey: '....X.....', iron: '....X.....' },
  },
};

const isDrum = (inst) => Boolean(INSTRUMENTS[inst].hits);

/** Text → for each bar a list of { at, len, notes, vel } in fractions of a bar. */
function parse(text, drum) {
  const out = [];
  let held = null;
  for (const bar of text.split('|')) {
    const src = bar.trim();
    if (src === '%') { out.push(out.at(-1)); continue; }
    const steps = drum ? [...src] : src.split(/\s+/);
    const events = [], w = 1 / steps.length;
    steps.forEach((s, i) => {
      if (s === '-') { if (held) held.len += w; return; }
      if (s === '.') { held = null; return; }
      if (drum) { events.push({ at: i * w, len: w, vel: { X: 1, x: 0.68, o: 0.38 }[s] }); return; }
      const vel = s.endsWith('!') ? 1 : s.endsWith("'") ? 0.5 : 0.75;
      held = { at: i * w, len: w, vel, notes: s.replace(/[!']/g, '').split('+').map(noteMidi) };
      events.push(held);
    });
    out.push(events);
  }
  return out;
}

class Player {
  constructor(engine, id, start, level) {
    this.engine = engine; this.id = id; this.def = TRACKS[id];
    this.start = start; this.level = level; this.changes = [];
    this.barLen = (this.def.beats * 60) / this.def.bpm;
    this.r = rng(99);
    this.out = engine.ctx.createGain();
    this.out.connect(engine.nodes.musicIn);
    this.lanes = this.def.lanes.map((l) => {
      const g = engine.ctx.createGain(), p = engine.ctx.createStereoPanner(), s = engine.ctx.createGain();
      g.gain.value = l.gain; p.pan.value = l.pan || 0; s.gain.value = l.send ?? 0.2;
      g.connect(p).connect(this.out); p.connect(s).connect(engine.nodes.musicSend);
      return { ...l, node: g, bars: parse(l.text, isDrum(l.inst)) };
    });
    this.bar = 0; this.queue = []; this.end = Infinity;
    this.bars = Math.max(...this.lanes.map((l) => l.bars.length));
  }

  next(unit) { // next beat or bar line, at least 60 ms away
    const t = this.engine.ctx.currentTime + 0.06, u = unit === 'bar' ? this.barLen : 60 / this.def.bpm;
    if (t <= this.start) return this.start;
    const bar = this.start + Math.floor((t - this.start) / this.barLen) * this.barLen;
    return Math.min(bar + Math.ceil((t - bar) / u) * u, bar + this.barLen);
  }

  setLevel(level, unit = 'beat', bang = true) {
    const last = this.changes.at(-1)?.level ?? this.level;
    if (level === last) return;
    const at = this.next(unit);
    this.changes = this.changes.filter((c) => c.at < at);
    this.changes.push({ at, level });
    if (bang && level > last && level >= 1 && this.def.rise) this.extras(this.def.rise.map(([inst, t, vel]) => ({ inst, t: at + t, vel, len: 0.3 })));
  }

  extras(list) { for (const e of list) this.engine.note(e.inst, e.midi, e.t, e.len, e.vel * 0.5, this.out); }

  schedule(until) {
    const now = this.engine.ctx.currentTime;
    while (this.start + this.bar * this.barLen < until + this.barLen) {
      const t0 = this.start + this.bar * this.barLen, pass = Math.floor(this.bar / this.bars);
      for (const lane of this.lanes) {
        if (lane.every && pass % lane.every[0] !== lane.every[1]) continue;
        for (const e of lane.bars[this.bar % lane.bars.length]) this.queue.push({ ...e, lane, t: t0 + e.at * this.barLen });
      }
      this.queue.sort((a, b) => a.t - b.t);
      this.bar++;
    }
    while (this.queue.length && this.queue[0].t < until) {
      const e = this.queue.shift();
      while (this.changes.length && this.changes[0].at <= e.t + 1e-4) {
        const c = this.changes.shift(); this.level = c.level;
        for (const l of this.lanes) l.node.gain.setTargetAtTime(l.on.includes(c.level) ? l.gain : 0, c.at, l.on.includes(c.level) ? 0.005 : 0.25);
      }
      if (e.t < now - 0.03 || e.t >= this.end || !e.lane.on.includes(this.level)) continue;
      const jitter = this.r() * this.def.humanize, vel = e.vel * (0.9 + this.r() * 0.2), len = e.len * this.barLen;
      const at = Math.max(now, e.t + jitter);
      if (e.lane.grace && e.vel === 1) this.engine.note(e.lane.inst, noteMidi(e.lane.grace), at, 0.03, vel * 0.7, e.lane.node);
      const push = e.lane.grace && e.vel === 1 ? 0.035 : 0;
      if (!e.notes) this.engine.note(e.lane.inst, null, at, len, vel, e.lane.node);
      else for (const m of e.notes) this.engine.note(e.lane.inst, m, at + push, len - push, vel, e.lane.node);
    }
  }

  stop(at, fade) {
    this.end = at;
    this.out.gain.setTargetAtTime(0, at, Math.max(0.01, fade / 3));
    this.dead = at + fade * 1.6 + 0.3;
  }
}

export class Music {
  constructor(engine) { this.engine = engine; this.now = null; this.old = []; }

  get track() { return this.now?.id ?? null; }

  /** The level that plays now or is already asked for. */
  get level() { const p = this.now; return p ? p.changes.at(-1)?.level ?? p.level : 0; }

  /** Starts a track, or only changes the level when it already plays. */
  play(id, { level = 0, fade = 0.8, when = 'beat', delay = 0.08 } = {}) {
    if (!TRACKS[id]) { console.warn(`[audio] unknown track "${id}"`); return; }
    if (this.now?.id === id) { this.now.setLevel(level, when); return; }
    let at = this.engine.ctx.currentTime + delay;
    if (this.now) { at = Math.max(at, this.now.next(when)); this.now.stop(at, fade); this.old.push(this.now); }
    this.now = new Player(this.engine, id, at, level);
    if (level >= 1 && this.now.def.rise) this.now.extras(this.now.def.rise.map(([inst, t, vel]) => ({ inst, t: at + t, vel, len: 0.3 })));
    this.engine.setRoom(TRACKS[id].room);
  }

  setLevel(level, when = 'beat') { this.now?.setLevel(level, when); }

  /** Victory cadence on the next beat, then the calm layer. */
  win() {
    const p = this.now;
    if (!p) return;
    const at = p.next('beat'), step = 60 / p.def.bpm / 2;
    if (p.def.win) {
      const list = [];
      for (const [inst, text] of Object.entries(p.def.win)) {
        const n = isDrum(inst) ? text.length : text.split(' ').length;
        for (const e of parse(text, isDrum(inst))[0]) for (const midi of e.notes ?? [null]) list.push({ inst, midi, t: at + e.at * n * step, len: e.len * n * step, vel: e.vel * (inst === 'pipe' ? 0.35 : 1) });
      }
      p.extras(list);
    }
    p.setLevel(0, 'beat');
  }

  stop(fade = 1) {
    if (!this.now) return;
    this.now.stop(this.engine.ctx.currentTime, fade);
    this.old.push(this.now); this.now = null;
  }

  tick(until) {
    this.now?.schedule(until);
    for (const p of this.old) p.schedule(Math.min(until, p.end));
    this.old = this.old.filter((p) => { if (this.engine.ctx.currentTime < p.dead) return true; p.out.disconnect(); return false; });
  }

  /** Position inside the bar, 0..1; lets visuals move with the music. */
  get beat() {
    const p = this.now; if (!p) return 0;
    const x = ((this.engine.ctx.currentTime - p.start) * p.def.bpm) / 60;
    return x < 0 ? 0 : x % 1;
  }
}
