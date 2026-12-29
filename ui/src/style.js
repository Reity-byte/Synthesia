// VZHLED NA JEDNOM MÍSTĚ. Úpravy písma a menu patří sem, ne do obrazovek.
export const PEN = { angle: -.62, title: .95, normal: .78, smooth: true }; // sklon pera a síla tahu (násobek velikosti)
export const SIZE = { title: 5, heading: 3, item: 3, label: 2 };           // 1 = drobný text 7 px
export const MENU = {
  title: { x: 58, y: 46 }, items: { x: 70, y: 136, gap: 32 },
  wall: { seed: 3, cw: 78, ch: 40, round: 8, grain: .35 },                 // velikost a hladkost kamenů
  light: { radius: 150, power: 1.05, ambient: .33 },
};
export const TALK = { width: 214, line: 13, speed: 46 };                   // šířka řádku v px, znaků za sekundu
