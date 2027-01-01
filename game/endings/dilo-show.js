// Co se ve Staré výhni právě děje a má to být vidět. Píše dilo.js, čte scéna (game/scenes/finales.js).
// kde = 'nikde' | 'kovadlina' | 'brus' (drží ho v ruce) | 'let' (padá zpátky) | 'zed' | 'hrebiky' | 'ruka'
export const START = { kde: 'nikde', zar: 0, zpev: 9, let: 0, odkud: 0, write: 0, ohen: 0, kus: null };
export const SHOW = { t: 0, ...START };
export const resetShow = () => Object.assign(SHOW, START);
