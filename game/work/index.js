// Práce a výdělky. Příběh sem pošle hráče, který u místa ve městě zmáčkl E.
//
// openPlace(id, ctx) vrátí činnost, nebo null (pak místní řekne jen pár slov, viz design/mestecko.json).
//   id: 'kovarna' | 'herna'
//   ctx: { game, ui, story, sound, music, scene, done }   scene = kresba města, done() vrátí hráče na ulici
// Činnost je objekt, všechno v něm je nepovinné:
//   update(dt), action(akce, stisk): 'up' 'down' 'left' 'right' 'confirm' 'back'; stisk = false při puštění
//   move(x, y), press(x, y): ukazatel v souřadnicích 480x270
//   draw(ctx, state): kreslí se přes svět ve 480x270; cover: true = svět pod tím se nekreslí, hud: true = nech ukazatele nahoře
// Po dobu činnosti stojí hrdina i čas dne. Kolik zabere, přičte si činnost sama k run.today.minutes.
export function openPlace() { return null; }
