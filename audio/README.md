# Zvuk a hudba

Čistý JavaScript a Web Audio, bez souborů s nahrávkami. Všechno se vypočítá při startu (na pozadí, řádově sekundy), takže je to celé původní.
Poslechová stránka je `index.html` (potřebuje server: `npx http-server isekai`, pak `/audio/`). Samostatná verze je `zvuky.html`, jde otevřít přímo z disku. Po změně ji obnoví `node tools/single.mjs zvuky.html`.

## Zapojení

```js
import { createAudio, bindGame, uiSound } from '../audio/src/index.js';

const audio = createAudio();                       // probudí se prvním stiskem nebo klikem
const { game, bus } = startGame({ canvas, level });
bindGame(audio, { bus, game, rewindSeconds: 1.7 }); // = RETURNING v core/src/game.js, nejvýš 4
const ui = createUI({ emit: (event, data) => { uiSound(audio, event, data); /* vaše obsluha */ } });
```

`bindGame` jen poslouchá události z `core/README.md`, stav hry nemění. Neznámý zvuk vypíše jedno varování a hra běží dál.
Místo se bere z `level.ambience`: `ulicka`/`alley` = ulička s deštěm, `yard-day` = Ohrada (tabulka `PLACE_OF` v `src/bind.js`).

## Co musí scéna zavolat sama

Jádro tyhle události zatím neposílá, volejte je přímo:

| Kdy | Volání |
|---|---|
| věc připlula / ruka nad vodou | `audio.play('world.item.float')`, `audio.play('fate.hover')` |
| volba ve strouze začíná a končí | `audio.music.setLevel(1, 'bar')`, `audio.music.setLevel(0, 'bar')` |
| déšť slábne během dopoledne | `audio.setRain(0..1)` |
| denní doba (ráno 0, noc 1) | `audio.setTime(0..1)` |
| nálada diváků | `audio.setCrowd('calm' \| 'hot' \| 'angry' \| 'hush' \| null)` |
| bučení, řepa | `audio.play('crowd.boo')`, `world.beet.throw`, `world.beet.splat` |
| Zvon vchází a táhne srdce | `const d = audio.loop('drag', { x }); d.set({ pan }); d.stop();` a `audio.music.play('zvon', { level: 0 })` |
| vlna po zemi, zvon se utrhl | `audio.play('zvon.wave')`, `audio.play('bell.fall')` |
| písmeno repliky | `audio.play('talk.kvicala')`, id postav podle `design/` |
| úroveň, náznak vlohy, požehnání | `hero.levelup`, `hero.hint`, `hero.blessing` |
| hráč přeskočí přetáčení | `audio.wake({ place: 'ulicka' })` |

Útoky se poznají podle id z `design/prvni-cast.json` (`srdce`, `rozmach`, `retez`, `uder_na_zvon`, `slet`, `beran`), jakmile je jádro pošle v `move`.
`vrana.whistle` je vždy úplně stejný, bez náhodné odchylky, protože se podle něj hraje.

## Městečko, krajina a velké město

Jedno volání, může běžet každý snímek. Samo porovná, co hraje, a změní jen rozdíl. Během umírání nedělá nic.

```js
audio.setTime((minuty - 420) / 855);
audio.town({ street, inside, x, rain, suspicion, ambush, fight });
```

- `street`: `'mestecko'` (výchozí), místa venku (`plane`, `les`, `kruh`, `skaly`, `stola`, `doupe`) a čtvrti (`hradby`, `trh`, `kovarny`, `vahy`, `zvonice`, `podbrodi`, `kolbiste`). Většina má i noční verzi hudby, přepne se sama podle `setTime`.
- Doly: `hlubina-1` až `hlubina-10`, stejně `koreni` a `sluj`. Od 6. patra se mění okolí, s hloubkou přibývají vrstvy hudby (`soundOf` v `src/engine.js`, volá ji i `game/main.js`).
- `fight: true`: probíhá boj venku, `town` nechá hudbu být. Bojovou hudbu pouští `bindGame` podle druhu soupeře (`FIGHT` v `src/bind.js`).
- `inside`: `null` (ulice), `'kovarna'`, `'herna'`, `'trziste'`, `'krcma'`, `'klika'`, `'burza'`, `'opisovna'`, `'karty'`, `'cech'`, `'hut'`, `'stopovani'`, `'skorapky'`, `'kapsari'`. V hře je to `activity.where`. Každé místo má vlastní ozvěnu, smyčky, drobné zvuky a hudbu. Krčma a herna mají při vstupu a odchodu dveře.
- `x`: poloha hrdiny. Řeka, mlýnské kolo, trh, výheň a hluk krčmy mají adresu na ulici (`spots` v `src/engine.js`, čísla podle `TOWN` v `art/scenes/town.js`). Když se město posune, posuňte i je.
- `rain` 0..1, `suspicion` 0..1 (`table.podezreni`; nad 0,55 herní hudba přitvrdí).
- `ambush`: `null`, `'talk'`, `'klin'`, `'sojka'`, `'won'`.

Písek do očí hraje z události `stagger` s `cause: 'sand'`. `node tools/town.mjs` přehraje všechna místa, změří hlasitost a vypíše, co kde znělo.

## Nový soupeř, kouzlo, zbraň

- Soupeř: řádek ve `FIGHT` (hudba) a `VOICE` (člověk) nebo `CREATURE` (příšera: výška, zpozornění, útok, zranění, smrt). Neznámý druh s `nestvura: true` dostane hudbu bestií a hlas slizu.
- Kouzlo `id`: stačí přidat `kouzlo.id` a případně `kouzlo.id.slovo` (celé slovo) do `src/sfx.js`. Bez nich hraje obecné `kouzlo.vrh` a `kouzlo.slovo`.
- Účinek rudy: zvuk `ruda.<kind>` podle události `ore`; `chlad` a `mech` jsou schválně tiché. Hozená věc: řádek v `THROWN`, znamení na zemi: `SIGIL`.
- Zbraň: řádek ve `STEEL` a její jméno ve výrazu `steelOf`.
- Pořadí výroby zvuků se řídí tím, kde hrdina je (`#rank` v `src/engine.js`), takže další zvuky nezdrží okolí ani hudbu.

## Hudba

| Skladba | Úrovně |
|---|---|
| `ulicka` | 0 bloudění, 1 volba přání, 2 nebezpečí |
| `ohrada` | 0 procházka, 1 tutorial, 2 Jíra, 3 Vrána |
| `mestecko` | 0 den, 1 večer od šesti, 2 noc od devíti |
| `kovarna` | 0; záměrně bez bicích, rytmus tam patří kladivu |
| `herna` (sedm dob) | 0 hraje se, 1 dům hrdinu podezírá |
| `trziste` | 0 |
| `krcma` | 0 odpoledne, 1 plno od pěti |
| `most` | 0 nikdo, 1 rozhovor, 2 Klín, 3 Sojka |
| `lov` | 1 goblini, 2 lidé, 3 bestie |
| `hejkal`, `svetlonos` | 1 boj, 2 druhá fáze |
| `zapas` (Kolbiště) | 1 Veřej, 2 Cvik, 3 Kotva, 4 Ozvěna |
| `hlubina`, `koreni`, `sluj` | 0 patra 1-2, 1 do 5., 2 do 8., 3 dno |
| `strazce` | 1 strážce 5. patra, 2 strážce 10. patra, 3 dobitý na půl |
| `kult` | 0 Němá zvonice (`nema`), 1 kultisté, 2 jeden ze čtyř Hlasů, 3 Hlas prohrává |
| `jama` | 1 Soudek, 2 Udice, 3 Mníšek |
| krajina a čtvrti | 0 den, 1 večer a noc (kde ji mají) |
| `zvon` (sedm dob) | 0 příchod, 1 první fáze, 2 druhá fáze, 3 poslední čtvrtina |

`audio.music.play(skladba, { level })`, `setLevel(n)`, `win()`, `stop()`. Změna přijde na nejbližší dobu, melodie se nerestartuje.
`audio.music.beat` (0..1) je pozice v době, hodí se třeba na pohupování diváků.

**Myšlenka:** všechny skladby jsou v tóninách ranního zvonu na tónu D. Jeho alikvoty D, F, A a „špatné“ G♯ jsou i noty motivu hrdiny.
Při návratu hraje motiv pozpátku. S každým ztraceným návratem v něm chybí noty. Při poslední smrti hraje popředu, zastaví se před posledním tónem a zvon nezazvoní.

## Nastavení a ladění

- `audio.setVolume('master' | 'music' | 'sfx' | 'amb' | 'ui', 0..1.5)`, `audio.setMuffle(0..1)`, `audio.setHealth(0..1)`.
- Hlasitost, počet variant a ztlumení hudby jsou u každého zvuku v `src/sfx.js` (`gain`, `n`, `duck`), noty v `src/music.js`.
- `node --test` ověří napojení na jádro i to, že poslechová stránka zná všechny zvuky.
- `node tools/probe.mjs` (hlasitosti), `tools/tune.mjs` (ladění), `tools/scene.mjs [složka]` (celý průchod do WAV), `tools/lanes.mjs` (vrstvy hudby). Poslední dva chtějí Playwright.
