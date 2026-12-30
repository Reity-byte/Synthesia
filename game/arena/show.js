// Co se v kolbišti právě děje a má to být vidět: nálada davu, tabule se zápisky, písař. Čte to scéna, píše systém.
export const SHOW = { crowd: 'klid', waves: [], book: null, fresh: {}, scribe: 0, pages: 0, trophies: 0, t: 0 };
export function resetShow() { Object.assign(SHOW, { crowd: 'klid', waves: [], fresh: {}, scribe: 0 }); }
export const KOLBISTE = { w: 960, ground: 224, ring: [240, 720], slate: { x: 408, y: 34, w: 144, h: 66 }, pulpit: { x: 604, y: 116 }, desk: { x: 168 }, foe: 600, enter: 60 };
