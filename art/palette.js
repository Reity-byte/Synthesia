// Paleta hry. JEDINÝ zdroj barev: 40 odstínů, nic mezi nimi (žádné průhlednosti ani přechody).
// Index 0 = průhledná. Pořadí se nesmí měnit, dá se jen přidávat na konec.
export const RAMPS = {
  stin:   ['#1a0f1e', '#2d1a2e', '#45283d', '#633a4c', '#8a5663'],            // P1-P5 švestkové stíny, obrysy, vlasy
  medenka:['#1a2a30', '#264541', '#3b645a', '#5f8c78', '#93b79a', '#c9d9b3'], // V1-V6 kámen, omítka, střechy, mech
  drevo:  ['#3a2024', '#5e3329', '#8a4f31', '#b87a42', '#dcab66'],            // W1-W5 dřevo, kůže, sláma
  plet:   ['#7d4240', '#b66c51', '#e0a27c', '#f5cfa5'],                       // S1-S4 kůže postav
  kost:   ['#5b5462', '#8d8685', '#beb6a1', '#e9e0c2', '#fcf7e2'],            // B1-B5 látky, kosti, text v UI
  ohen:   ['#a53a1e', '#e1721f', '#f8b231', '#ffe78e'],                       // F1-F4 světlo; nikdy netmavne
  rumelka:['#6f1831', '#b4253b', '#ea4a40'],                                  // R1-R3 VYHRAZENO hrdinovi (červená nit)
  voda:   ['#35526c', '#5e89a1', '#9ec8c4', '#daedd7'],                       // A1-A4 voda, déšť, obloha
  usvit:  ['#cb8c87', '#f0be9d'],                                             // D1-D2 ranní obloha
  cizi:   ['#5c8a14', '#cdf23a'],                                             // X1-X2 VYHRAZENO magii, požehnáním a návratu po smrti
};
const PREFIX = { stin: 'P', medenka: 'V', drevo: 'W', plet: 'S', kost: 'B', ohen: 'F', rumelka: 'R', voda: 'A', usvit: 'D', cizi: 'X' };

export const HEX = [null];      // index -> '#rrggbb'
export const RGB = [[0, 0, 0]]; // index -> [r,g,b]
export const C = {};            // 'P1' -> index
for (const [name, list] of Object.entries(RAMPS)) list.forEach((hex, i) => {
  C[PREFIX[name] + (i + 1)] = HEX.length;
  HEX.push(hex);
  RGB.push([1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)));
});
