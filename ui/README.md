# Rozhraní

Stav: všechny obrazovky první části hotové jako prototyp. Lucas schválil směr prvního kola („UI vypadá dobře"), čisté menu a nové obrazovky ještě neviděl.
Ukázka: `prototyp.html` (jeden soubor, jde otevřít dvojklikem). Testy: `node --test`.

**Chceš jiné písmo nebo menu?** Sklon a síla pera, velikosti, rozmístění menu, kameny a světlo jsou v `src/style.js`, barvy v `src/palette.js`, texty v `src/strings.cs.js`.

## Pravidlo
Žádné panely. Každý údaj je věc, která se fyzicky mění:

| Údaj | Věc | Co se s ní děje |
|---|---|---|
| výběr v menu | lucerna u nápisu | osvětlí svou část zdi, ostatní nápisy pohasnou |
| zdraví | červený pruh látky | trhá se od konce, holé nitě ukazují plné zdraví |
| kryt (`guard`) | napjatý provázek | prověsí se |
| soupeř | lano ohrady | třepí se; boss má silnější |
| návraty po smrti | tři tmavé kroužky | jeden zeleně praskne |
| řeč | tah štětcem u mluvčího | mizí s replikou; myšlenky jsou bez podkladu |
| odpovědi | tahy štětcem u hrdiny | vybraná zčervená, `[Vzpomínka]` je zelená s kroužkem |
| vzhled hrdiny | odraz v kaluži, volby jsou uzly na šňůrkách | voda se rozčeří, vybraný uzel povisne níž |
| pauza | hrdina přivře oči | štěrbinou je vidět zastavený svět |
| nastavení | uzel na provázku | posouvá se |
| úroveň, vlastnosti | červená nit a uzly na šňůrkách | nit se dopřádá, uzly přibývají |
| neznámé vlohy | zavázané ranečky | prasknou (náznak), pak se otevřou |
| výcvik | prkno na provázcích | klávesy jsou vyryté, kroky jsou zářezy |

## Napojení na jádro
```js
import { createUI } from '../ui/src/index.js';
const ui = createUI({ calm: false, emit: (event, data) => {} });
ui.show('menu');                      // 'menu' | 'look' | 'wish' | 'talk' | 'hud' | 'pause' | 'returning'
ui.action('confirm', state);          // up down left right confirm back
ui.update(dt, state, { confirm });    // confirm = drží se právě teď (kvůli podržení)
ui.draw(ctx, state);                  // 480×270
```
- `state` je přesně výstup `game.hud()`. Rozhraní ho jen čte, změny si najde samo.
- `ui.show('returning', { returnsLeft, over, first })`: hodnota **po** této smrti; `over` = konec hry, `first` = první smrt.
- `ui.show('talk', { nodes, start, vars, at })`: `nodes` = `dialogy` z `design/prvni-cast.json`, `vars` = hodnoty pro podmínky (`navraty`, `prani`, `grose`…), `at` = `{ dura: [x, y] }` body nad hlavami v souřadnicích obrazovky.
- `ui.show('pause')`, nebo `{ page: 'who' | 'settings' }`. Po zavření se samo vrátí to, co bylo pod ní, a přijde `ui:resume`. Svět musí po dobu pauzy stát.
- Stránka `who` má úplně vlevo postavu (v pořadí poslední); otevře `ui/src/body.js` přes celou obrazovku. Čte `who.tree` z `game/tree.js`, uzel se váže podržením a přijde `ui:grow {id}`.
- `createUI({ settings })` přijme uložené nastavení, `ui.settings` ho drží: `music sfx amb` 0..1, `shake` 0..1, `numbers calm` 0/1.
- `menu` a `wish` kreslí celé plátno, `hud` a `returning` se kreslí přes hotový svět.

Volitelná pole navíc ve `state` (jádro je zatím neposílá, doplní je scéna):
```js
tutorial: { step, steps, keys: ['light'], hold, task }   // null = bez prkna; keys jsou akce z core/src/input.js, popisky a myš v T.keys a T.mouse
bark: { who, text, x, y }                                // krátká replika během hry, nebo null
who: { name, level, xp, xpNext, age, coins, wish, points, stats: { sila, telo, hbitost, um, jazyk },
       gifts: [{ stage: 0 | 1 | 2, hint, name, effect, weak }], blessing: null | { name, effect } }
```
Hra posílá do `gifts` jméno a účinek, až když je hrdina zná (`stage` 0 nic, 1 věta, 2 jméno).

| Událost | Co má hra udělat |
|---|---|
| `ui:newGame {difficulty}` | `ui.show('look', { difficulty, look })`, `look` = naposledy zvolená podoba nebo nic |
| `ui:look {difficulty, look}` | nová hra s touto podobou (`run.keep.look`) |
| `ui:lookBack` | zpět do menu, nic se neuložilo |
| `ui:continue` | `game.continueRun()`, pak `ui.show('hud')` |
| `ui:wish {id}` | uložit přání (`jilec klic hrebik gros kostka strep`), pak hra |
| `ui:returned`, `ui:gameOver` | zpět do hry, nebo do menu |
| `ui:talkEnd {go}` | kam rozhovor vede (`@tutorial`, `@souboj_jira`…) |
| `ui:choice {from, text, go, set}`, `ui:effect {effect, id}` | uložit následky (`set` je řádek `nastav` z dat) |
| `ui:skipTutorial` | rovnou souboj s Jírou |
| `ui:pause`, `ui:settings` | zastavit hru a zavolat `ui.show('pause')`, z menu s `{ page: 'settings' }` |
| `ui:resume`, `ui:quit` | `game.resume()`, `game.toMenu()` |
| `ui:setting {key, value}` | `music sfx amb` do `audio.setVolume`, `shake` do `game.settings.shake`, uložit |
| `ui:spend {stat}` | přidat bod vlastnosti |
| `ui:say {who}` | `audio.play('talk.' + who)` |
| `ui:move ui:confirm ui:back ui:drop` | jen zvuky |

## Oslovení hrdiny
Hráč volí v editoru „on“, nebo „ona“ (`look.form`). Kde se text liší, piš `{mužský|ženský}`: `Umřel{|a} jsem.`, `{Mokrej|Mokrá}`.
Rozhovory, `state.bark`, `wrap` a prkno výcviku to vyřeší samy. Text kreslený přímo přes `drawText` proveď `inForm(text)` z `../art/look.js`.

## Soubory
`src/palette.js` role barev nad `../art/palette.js` | `src/strings.cs.js` všechny texty | `src/font.js` vlastní písmo s češtinou, velké nápisy plochým perem |
`src/visions.js` zástupné kresby šesti věcí | `demo/` falešný stav, dvorek a ovládání, do hry nepatří | `demo/build.mjs` složí `prototyp.html`

## Odchylka od návrhu první části
`design/` nechává věci plavat kolem hrdiny přímo ve scéně. Tady je to detail na hladinu, kde si hráč věci prohlíží šipkami.
Věci, texty, id i chycení podržením jsou stejné.

## Zbývá
Napojit na jádro v repozitáři, přečíst klávesy podle nastavení hráče (gamepad), obrazovky pro povolání, obchod a burzu.
