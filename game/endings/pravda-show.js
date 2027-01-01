// Co se ve zvonovém patře právě děje a má to být vidět. Píše pravda.js a pravda-bell.js, čte scéna.
/** Zvon: bod závěsu, délka závěsu v klidu a spuštěného zvonu. Spodek visícího zvonu je nad hlavami, spuštěný jde u prken. */
export const HANG = { x: 480, y: 18, rest: 126, low: 198 };
export const SHOW = { t: 0, a: 0, len: HANG.rest, paid: 0, pulse: 0, rise: 0, whole: false, write: 0, mark: '' };
export const resetShow = () => Object.assign(SHOW, { a: 0, len: HANG.rest, paid: 0, pulse: 0, rise: 0, whole: false, write: 0, mark: '' });
