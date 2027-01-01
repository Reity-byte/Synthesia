// Kresby čtvrtí podle id místa. Každá vrací { layers, main, back, ground, near, lamps, signs, ... }, tvar popisuje game/scenes/city.js.
import hradby from './hradby.js';
import trh from './trh.js';
import kovarny from './kovarny.js';
import vahy from './vahy.js';
import zvonice from './zvonice.js';
import podbrodi from './podbrodi.js';
import prah from '../prah.js';
import { zapesti, dlan, prsty } from '../dlan/index.js';
import { P2, P3, B1, B2, B3, ROCK, canvas, pavement, rampart, vista, walks } from './kit.js';
const plain = place => { const p = canvas(place.width); rampart(p, 0, place.width, 90, ROCK.zed, 7); walks(p, place.ledges); return { ...vista(), main: p, ground: pavement(place.width, 7, [P2, P3, B1, B2, B3]), lamps: [[200, 160], [600, 160]] }; };
export const DISTRICTS = { hradby, trh, kovarny, vahy, zvonice, podbrodi, zapesti, dlan, prsty, prah, kolbiste: plain };
