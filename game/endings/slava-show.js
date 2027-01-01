// Co se na jevišti právě děje a má to být vidět. Píše slava.js, čte scéna.
export const SHOW = { t: 0, crowd: 'klid', waves: [], favour: 0, shown: 0, act: 1, next: 1, curtain: 1, open: true, write: 0, mark: '' };
export const resetShow = () => Object.assign(SHOW, { crowd: 'klid', waves: [], favour: 0, shown: 0, act: 1, next: 1, curtain: 1, open: true, write: 0, mark: '' });
