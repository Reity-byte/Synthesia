// Šest věcí ze strouhy, 16x16. Klíč = id přání z design/prvni-cast.json (pořadí podle návrhu).
import { C } from './palette.js';
import { Pix } from './pix.js';
const M = { k: C.P1, b: C.B1, l: C.B2, h: C.B3, H: C.B5, w: C.W2, W: C.W3, y: C.W4, Y: C.W5, c: C.B4, v: C.V3, V: C.V5, p: C.P3 };
export const ITEM_ART = {
  jilec: ['................', '......kkk.......', '.....khHlk......', '......khlk......', '.....khlbk......', '......kk.k......', '.kkkkkkkkkkkkkk.', 'kYYyyyyyyyyyyWWk', '.kkkkkWwwWkkkkk.', '.....kwWWwk.....', '.....kWwwWk.....', '.....kwWWwk.....', '.....kWwwWk.....', '....kkyyyykk....', '....kYyyyyWk....', '.....kkkkkk.....'],
  klic: ['................', '....kkkkkk......', '...kYYyyyyk.....', '..kYykkkkyyk....', '..kYk....kyk....', '..kYk....kyk....', '..kyykkkkyWk....', '...kyyyyyWk.....', '....kkyWkk......', '.....kyWk.......', '.....kyWkkk.....', '.....kyWyyk.....', '.....kyWkkk.....', '.....kyWyyyk....', '.....kyWkkkk....', '.....kkkk.......'],
  hrebik: ['..kkkkkkk.......', '.khHhhllbk......', '.klhllllbk......', '..kkhllkk.......', '....khlk........', '....khlbk.......', '....khhlk.......', '.....khlk.......', '.....khlbk......', '.....kHhlk......', '......khlk......', '......khlk......', '......khlbk.....', '.......khlk.....', '.......khk......', '........k.......'],
  gros: ['................', '.....kkkkkk.....', '...kkYYYYyykk...', '..kYYyyyyyyyWk..', '..kYyykkkkyyWk..', '.kYyykyyyykyyWk.', '.kYyykyWkkkyyWk.', '.kYyykyWyyyyyWk.', '.kYyykyWkkkyyWk.', '.kyyykyyyykyyWk.', '..kyyykkkkyyWk..', '..kyyyyyyyyWWk..', '...kkyyyWWWkk...', '.....kkkkkk.....', '................', '................'],
  kostka: ['................', '.....kkkkkkk....', '...kkHHHHcchkk..', '..kHHHkkHHHcchk.', '.kHHHHkkHHHHchk.', '.kkkHHHHHHHkkhk.', '.kcckkkkkkkhllk.', '.kckkcccckkhllk.', '.kckkcccckkhkkk.', '.kccccccccchkkk.', '.kccckkcccchllk.', '.kccckkcccchllk.', '.kkkccccckkhlk..', '.kkkccccckkhk...', '..kkkkkkkkkk....', '................'],
  strep: ['................', '..kkk...........', '.kYYykkk........', '.kYyyyyykk......', '.kYyvyyyyykk....', '..kyyVvyyyyyk...', '..kYyyvyyyyWk...', '..kYyyyyyyyWk...', '...kyyykyyyWk...', '...kYyyykyWWk...', '...kWWWWWkWWk...', '....kyyyyWkk....', '....kkyyWk......', '......kWk.......', '......kk........', '................'],
};
export function itemPix(id) { const p = new Pix(16, 16); p.stamp(ITEM_ART[id], 0, 0, M); return p; }
