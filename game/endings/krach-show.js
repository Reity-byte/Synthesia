// Co se v síni burzy právě děje. Píše bohatstvi.js, čte scéna. fight = běží krach.
import { Crash } from './krach.js';
export const HALL = { t: 0, crash: null, crowd: 'napeti', waves: [], dust: [], ash: [] };
export const resetHall = () => Object.assign(HALL, { crash: new Crash(null, 0, 3), crowd: 'napeti', waves: [], dust: [], ash: [] });
