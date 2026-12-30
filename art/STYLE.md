# Vizuální směr

Stav: návrh, čeká na Lucasovu reakci na ukázku `index.html` (Mokrá ulička).

## Pravidla
1. **Jen 40 barev z `palette.js`.** Žádná průhlednost, přechody, rozmazání ani zářivé efekty.
2. **Světlo je skok po paletě** (`light.js`): 0 stín, 1 okolí, 2 teplé, 3 žár. Oheň, rumělka a cizí zelená nikdy netmavnou.
3. **R1-R3 (rumělka) smí jen hrdina.** Červená nit na zápěstí. UI ji smí použít jen pro věci patřící hrdinovi (např. zdraví).
4. **X1-X2 (cizí zelená) smí jen magie, požehnání a návrat po smrti.**
5. **Nic není v pravém úhlu.** Detail ve shlucích, asi polovina plochy zůstává klidná.
6. **Obrys P1 mají jen postavy a předměty, se kterými se dá něco dělat.** Budovy a pozadí obrys nemají.
7. **Póza se mění 12x za sekundu, svět kolem 60x.** Krok se odvozuje z ujeté dráhy, nohy nekloužou.
8. **Úder je tvar, ne záblesk:** nápřah, jeden natažený snímek šmouhy, dotažení.
9. **Každých zhruba 100 px něco reaguje na hráče** (zvíře, okno, látka, voda, lucerna).

## Postavy (chodidla = počátek, kouká doprava, výška hrdiny 32-34 px)
Hrdina: velké tmavé vlasy se světlým pramenem, hadr z pytloviny, dobré boty, které k němu nejdou, červená nit.
Jíra: čtverec s malou hlavou, obvázané pěsti. Vrána: dřep na kůlu, dlouhé končetiny, černé cáry. Kvíčala: hromada hadrů, oči a ruka.
Zvon: plášť ve tvaru zvonu, kožešinový límec, bronzový lem; srdce zvonu na řetězu. Důra: kabát přes široká ramena, drdol, chybí jí dva prsty.
Cvrček: čepice větší než hlava, cvrnká mincí. Starosta: slaměný panák v cylindru.

### Kreslení podle stavu z jádra
- `drawFoe(kind, view)` z `foes.js`, `drawHeroView(view)` z `heroview.js`. Obě vrací `{ buf, ox, oy }`, chodidla na (ox, oy), kouká doprava.
  Buffer se znovu používá: hned ho `blit`ni, neschovávej si ho. Hrdina navíc vrací `wrist` (vůči chodidlům) pro červenou nit.
- `kind`: jira (= brawler), vrana, vranaKul (dřep na kůlu), zvon, dura, cvrcek, kvicala, starosta (= dummy)
- Společné anim: idle walk run hurt stagger dead; jira a vrana navíc jump fall.
- Útoky (phase + progress): jira `lopata beran objeti jab cross` | vrana `klovnuti klovnuti2 slet finta` (klovnuti2 = druhá rána) |
  zvon `srdce rozmach kopanec uder_na_zvon retez`, bez fáze `roar` (přechod do fáze 2). `stagger` u Zvona je klek, `dead` porážka vkleče.
- dura: sit idle point throw (progress) | cvrcek: idle whisper, `look` -1/1 vynutí pohled. Šmouhu srdce si Zvon kreslí sám.
- `whiten(d)` udělá bílé bliknutí po zásahu.

## Ohrada: `scenes/yard.js`
`YARD` má všechny polohy (země 224, šířka 960, kruh 240-720). Pořadí: `drawSky`, žebra a střechy, `buildYardBack`, `drawBell(p, cam, kyv, pád)`,
`drawCrowd(p, cam, t, 'klid'|'napeti'|'jasot'|'nuda', x hrdiny)`, Cvrček za plotem, `buildYardFence`, `buildYardGround`, `drawTorch` (jen soumrak a noc), postavy.
`back.windows` kresli přes `drawWindow`. Denní doby: `moodAt(minuty)` z `scenes/sky.js`. Nejsou to kolize, ty patří do levelu.
Postavy, které bojují, dej do vlastní vrstvy a na úrovních světla 0-1 použij `MOODS[mood].actor`, když existuje; za šera by jinak splynuly s plotem.

## Věci ze strouhy: `items.js`
`itemPix(id)`, 16x16, id = přání: jilec klic hrebik gros kostka strep.

## Domy: stavebnice `houses.js`
Každá budova vzniká předpisem přes `buildHouse({...})`, nekreslí se zvlášť. Vzory jsou v `PRESETS`, náhodné domy dělá `randomHouse(seed)`.
- Pole 40 px, přízemí 80 px, patro 64 px, dveře 24x46 px. Pole: `okno`, `dvere`, `kram`, `prazdno`.
- `style`: hrazdeny, omitka, kamen, prkna | `wall`: ruze, medenka, slama, kost, modra | `stone`: medena, svestka, kost
- `roof`: podélná, nebo `stit` | `roofKind`: medenka, palena, bridlice, doskova | dál komín, vikýře, okap, břečťan, vývěska, náklon `lean`
- Vrací obrázek a seznam oken. Okna kreslí `drawWindow` každý snímek, protože reagují na hrdinu.
- Světlo jde zleva shora, pod každým okapem a patrem je stín, dole vlhkost a kamenný sokl.

## Látky: `cloth.js`
Visí na kolíčcích vlastní vahou, vlní se odshora dolů a nikdy se neotáčejí jako deska. Pohne jimi vítr, nebo tělo, které se jich dotkne.

## Soubory
- `palette.js`, `palette.json` paleta | `pix.js` kreslicí buffer | `light.js` světlo | `rig.js` postavy (`drawHero(POSES.run(faze))`)
- `scenes/` ukázka; pohyb v ní je jen pro předvedení, do hry patří `core/`

## Napojení na jádro
Světlo patří do `renderer.postWorld = (ctx, frame) => {}` (viz `core/README.md`): svět je v tu chvíli nakreslený 1:1.
Plátno má 481x271, proto rozměr vždy z `ctx.canvas`, ne napevno. `frame.camera` je celé číslo.
Uvnitř: `getImageData`, `lightLevels(levels, w, h, svetla, stiny)`, `lightImageData(img, levels, mood)`, `putImageData`.
Svět musí být nakreslený jen barvami palety a bez interpolace.

## Čitelnost útoků (2026-12-29, po připomínce Lucase)
Útok se musí poznat z nápřahu, bez popisku. Každý má: protipohyb, velkou siluetu, jakou nemá žádný jiný, výdrž, záblesk na tom, čím udeří, stopu a dotažení.
- Pózy jsou v tabulkách `JT`, `VT`, `ZT` ve `foes.js`: `s` nápřah, `a` úder, `r` zotavení, klíč `[kdy 0..1, póza, náběh]`.
- Záblesk: bílý = dá se krýt, oranžový = krýt nejde (`UNBLOCKABLE`: objeti, srdce, uder_na_zvon). Musí souhlasit s daty jádra.
- `view.fx = false` vypne záblesk, prach a noty, když je kreslí někdo jiný.
- Buffery Jíry a Vrány jsou větší (140x96, 150x110). Vždy kreslete přes `ox, oy`, nikdy s pevným výřezem.
- Pózy počítají s: klovnuti startup 0.45, druhá rána jako anim `klovnuti2`; finta 0.70 s podvodem do 0.40 a NÍZKÝM zásahem; slet 0.80, odskok na kůl od 38 % nápřahu; kopanec 0.48.
- Vrána má modrošedý plášť (A1, A2), aby nesplývala s plotem.

## Zásahy a pohyb (2026-12-29, podle pruzkum/POZNATKY.md)
- `cast.js` (HeroArt, paintFoe) a `effects.js` (Effects) patří do hry místo `game/cast.js` a `game/effects.js`. Tvary funkcí jsou stejné, mění se jen import ve `stage.js`.
- `new Effects(bus, easel)` se zapíše do `easel.fx`. Postavy si přes `easel.fx.touch(view)` berou reakci na ránu: bílá 2 kroky, slábnoucí třes zasaženého, trhnutí (`flinch`), vlání látky (`sway`). Jádro ani plocha zásahu se nemění.
- `effects.force` 0..1 tlumí třes postav. Nastavte ho podle třesu a Klidného pohybu.
- V zásahové pauze stojí útočník v póze dotyku, ne v nápřahu.
- Tvar říká, co se stalo: klín = rychlá, vějíř = těžká, kříž = do otřeseného, oblouček zpátky = pancíř, svislá čára = kryt, prstenec = odražení. Rány do hrdiny mají oranžový okraj, jeho vlastní žlutý.
- Stopu úderů hrdiny vede jeho červená nit (`swoosh` v `heroview.js`). Nikdo jiný ji nemá.
- Jiskry a tvary jsou ve vrstvě RAW, prach ve světle světa. V boji drží hrdina pěsti nahoře (`POSES.ready`).
- Hvězdičky nad hlavou = soupeř je otřesený. Světlou hranu těl dělá `light.js`, do postav se nekreslí.

## Živý svět (2026-12-29, podle `pruzkum/POZNATKY.md`, část B)
- **Vrstvy podle dálky:** `LAYER` v `light.js`. 5 žebra, 2 město, 6 blízké střechy, 7 vše za plotem, 1 blízko, 4 postavy, 3 bez světla. Čím dál, tím blíž k barvě oblohy (`haze`). Žebra mají tóny vybrané ručně v `BONE`.
- **Světlo:** `lightLevels` -> stíny (`applyShade` od plotu, `cloudShade` od mraku) -> `shadeWorld` -> `rimActors`. Stíny postavy nikdy neztmaví. Hrana přebarvuje jen obrys P1 ve vrstvě 4; světlo s `plain: true` hranu nedělá.
- **Vítr:** jediný zdroj je `windAt(t, x)` ve `wind.js`. Cokoli vlaje, kouří nebo hoří, bere sílu odtud, žádná vlastní náhoda.
- **Vzduch:** `scenes/air.js`: `createAir` (piliny, jiskry, kouř, prach v poryvu), `bunting`, `pennant`. Částice se kreslí pod postavy.
- **Diváci:** `scenes/crowd.js`. Typ = silueta + vlastní způsob fandění, bez obrysu. Nový typ se přidá do `KIND` a do řady `FRONT` nebo `REAR`. `crowdWave(waves, x, t, síla)` spustí reakci, která běží od rány do stran.
- **Dav za šera:** diváci jsou ve vlastní vrstvě 8 (`LAYER.CROWD`). Za soumraku a v noci jsou tmavá hmota s malým kontrastem (`CROWD_DIM`), pochodeň je jen přihřeje. Soupeř musí být aspoň o 8 světlejší (L*) než okolí do 22 px.
- **Popředí:** jen tmavé siluety, dav nejvýš do y = 250, vysoké kusy jen na krajích Ohrady.
- **Město:** `buildSkyline(...)` a `mistBand(...)` v `scenes/paint.js`. `buildRoofs` zůstává pro starší kód.
- `calm: true` (Klidný pohyb) vypne prach, ubere jiskry a poskakování davu.

## Vzhled hrdiny (`look.js`)
- Všechny volby editoru jsou tabulky v `look.js`: účesy (`HAIR`), barvy vlasů, pleť, oči, hadr, tvář. Nová volba = řádek v tabulce a název v `ui/src/strings.cs.js` (hlídá to `test/look.test.js`).
- `wear(look)` oblékne hrdinu všude, kde se kreslí. `drawHero(q, { look })` nakreslí jiného. Výchozí `DEFAULT` je původní hrdina pixel po pixelu.
- Vzhled leží v `run.keep.look`, takže přežije návrat po smrti. Neznámé hodnoty nahradí `asLook` výchozími.
- `height` a `build` jsou plynulá čísla, editor nabízí -1 až 1, kresba drží do 2. Tudy jde výcvik: `wear(look, { vyska, svaly })` přičte natrénované k vybranému, nejvýš do `PEAK`. Od poloviny stupně svalů má hrdina holé paže. Plocha zásahu v jádru se nemění.
- Červená nit, dobré boty a světlý pramen ve vlasech patří k příběhu, proto se nevybírají.

## Přechod dne, večera a noci (2026-12-30, přání Lucase)
- Světlo se nikdy nepřepne naráz. Posledních 60 herních minut každé denní doby se mění v další (`skyAt(minuty)` v `scenes/sky.js` vrací `{ from, to, k }`). V začátku denní doby je hotovo, takže plná noc je přesně ve 21:00.
- Barvy jdou po nejbližších odstínech palety a mezi sousedy se prolínají rastrem (`mixColor`, `toneOf` v `light.js`). Sílu světel, stínů a hvězd dává `amount(sky, { nálada: síla })`.
- Slunce klesá za střechy, měsíc nad ně vychází. Mezi soumrakem a nocí má obloha modrou hodinu (`BLUE`).
- Okna, lampy a pochodně se rozsvěcují po jednom (`turn` ve scénách). Nová scéna bere `setSky({ from, to, k })`.
- Když příběh přeskočí hodiny, `game/stage.js` je dožene během několika vteřin.

## Městečko (`scenes/town.js`, `scenes/townsfolk.js`)
- Ulice má 2400 px a běží zleva: vrata Ohrady, nocleh, studna, vývěska, tržiště, kovárna, řeka s mostem a kolem, herna v převrácené lodi, krčma, kupec, městská brána. Všechna x jsou v `TOWN`, kresba i hra je berou odtud.
- Obrys P1 mají jen obyvatelé, se kterými se dá mluvit (`FOLK_KINDS`). Chodci (`WALKERS`) jsou bez obrysu.
- Kdo kde kdy je, říká `hours` u obyvatele ve `FOLK`. Čas ve městě běží, takže ráno, večer i noc mají jiné lidi.
- Lávky a trámy jsou v `TOWN_LEDGES`; `test/town.test.js` hlídá, že se na každou dá doskočit. Trám nejvýš 45 px nad předchozím.
- Déšť je každý třetí den do oběda (`rainAt` v `game/town-life.js`).
- Řeči jsou v `design/mestecko.json`: `dialogy` (`mesto.<kdo>`), `slyset` (zaslechnuté hovory), `jmena`, `nocleh` (cena).
- **Krčma** (`scenes/tavern.js`, hra v `game/tavern.js`, texty v `design/krcma.json`): od 10 hodin otevřeno, od 17 plno. Interiéry mají buffer 481x271 (`VW`, `VH`), jinak se obraz zkosí. Co hrdina řekne Brblalovi, je ve `flags.povest` a ulice o tom ráno mluví.

## Vyzyvatelé (`challengers.js`)
- `vorar`, `jiskra`, `rytir` a `stitNaZemi` se kreslí přes `drawFoe` jako ostatní. Pózy jsou v tabulkách `MT`, `RT`, `QT`, pravidla čitelnosti útoků stejná jako ve `foes.js`.
- Každý má jednu věc, podle které se pozná na dálku: bidlo přes půl obrazu, pochodeň a stuhy, štít s vybledlým koněm.
- Navíc čtou `view.form` (1 = se štítem a přilbou, 2 = bez nich) a `view.guarding` (štít před sebou).
- Kuželky kreslí `drawClub(put, x, y, natočení)`. Pochodeň a oheň svítí přes `S.glow` v `game/scenes/yard.js`.
- Důra umí `walk` (krok podle `stride`).

## Nestvůry a bandité venku (`monsters.js`, `bandits.js`, pohyb v `motion.js`)
- Kreslí se přes `drawFoe`. Pravidla čitelnosti jsou stejná jako v Ohradě, sdílené pomůcky `track`, `trail`, `glint`, `flinch` jsou v `motion.js`. Importujte je odtamtud, ne z `foes.js`, jinak vznikne kruh.
- Každý má jednu věc, podle které se pozná na dálku: hrnec a uši, lebka a prak, talíř místo tváře s lucernou, cep, kuše, ruda na zádech, les na ramenou.
- Goblini nosí ukradené lidské věci. Bandité jsou obyčejní lidé, kterým něco vzali.
- Šaman, noční můra a Kostlivec jsou v `nightfolk.js`. Vůdce smečky (`leader`) nese vlaječku, jinak se kresbou neliší.
- Hrdinova kouzla (`koreny` s `mine`, `ticho`, `ozvena`) svítí X1 a X2. Jantarový sliz je oranžový a po smrti se nafukuje; čárkovaný oblouk ukazuje dosah výbuchu.
- Kdo padá po svém a nemá se položit na bok, patří do `FALLS_OWN_WAY` ve `foes.js`.

## Magie (`spells.js`)
- Magie je zvuk, který jde vidět: kruhy, ozvěny, uzly. X1 a X2 má jen ona, uprostřed smí být B5.
- Mana nemá ukazatel. Jsou to svítící uzly na hrdinově červené niti (`paintKnots`).
- Kouzlo ze země se vždy nejdřív ohlásí znamením, které se plní. Plné znamení udeří.
- Světla kouzel dává `spellLights(game)`.

## Zbraně a aury (`weapons.js`, `arms.js`)
- Zbraň je jedna vodorovná předloha ze znaků, otáčí se vzorkováním. Materiál mění jen barvy: `METAL`, `GRIP`, `CLOTHS`, `CHARM`.
- Každá zbraň má vlastní postoj (`HOLD`) a vlastní pózy i stopu pro každý úder (`A` v `arms.js`). Stopa má tvar podle zbraně: katana tenký řez, obouručák široký srp, kopí klín.
- Aura jen od epic: osm ramp v `AURA`, sílu dává `TIER` (epic záblesk při úderu, výš větší a trvalejší záře). Barví zbraň, stopu, letící řez, kameny i zásah. Bez aury je stopa ocelová.
- Rumělka patří hrdinovi, proto ji má jen aura `kleta`. Cizí zelená (X1, X2) zůstává magii, `jed` má obyčejnou zelenou.
- Druhý tvar (`vzhled.tvar`) má vlastní předlohu ve `VARIANTS`. Musí být poznat už z obrysu: plamenec vlnou, trojzubec hroty, zobák špicí. Stejný obrys má kus na ponku, ve výhni, v kádi i v ruce.
- `drawWeaponIcon(druh, vzhled, aura, t, rarita)` vrací `Pix` 64 × 64 pro menu a batoh.

## Krajina za městem (`scenes/nature.js`, `plains.js`, `forest.js`, `rocks.js`)
- `nature.js` je stavebnice: koruny z chomáčů, kmeny, smrky, balvany, kopce v dálce, půda podle křivky země a tráva, kterou ohýbá vítr i hrdina. Nové místo se skládá z ní.
- Každé místo má jinou zem a jednu siluetu, podle které se pozná na dálku: mlýn, obří stromy, kamenný kruh, zubaté hřebeny, ústí štoly, trůn z krámů.
- Skála jsou nepravidelné střepy (`facet`), světlo chytá jen některé hrany. Pravidelné vrstvy vypadají jako látka.
- Podzemí má tři stupně světla: žlutý kruh, šero kolem, tma s obrysy. Lampy a ohně určují cestu, hrdina má vlastní malý kruh.
- Na každém místě něco reaguje: ptáci, netopýři, oči v dutinách, pyl v kruhu, křídla mlýna. Pohyb je v `game/scenes/biomes.js`.
- Cestu k cíli ukazuje hrdinova červená nit (`game/wilds/thread.js`), na mapě je to steh. Jiná šipka ani značka na obrazovce být nemá.

## Velké město (`scenes/city/`)
- `kit.js` je stavebnice: kvádry (`ashlar`), římsy, oblouky, sloupy, kupole, štíty, věže hradeb, schodiště, dlažba, výhled. Obyčejné domy dál staví `houses.js`. Každá čtvrť je jeden soubor, přidává se v `index.js`.
- Každá čtvrť má jinou dlažbu a jednu siluetu: hradby s prapory, kašna, komíny a pece, socha s vahami, věž vyšší než obraz, klenby nad vodou.
- V každé čtvrti něco odpovídá hrdinovi (`life`): misky vah, zvon, lampiony, sedmé světlo na Domě Sedmi, oči ve tmě.
- Průhled obloukem má vždy skutečnou dálku (cesta, domy, obloha), nikdy jen plochu barvy.
- Do Podbrodí nechodí slunce ani déšť, světlo dávají jen lampy, lampiony a okna. Rozsvícené okno bez světla kolem do tmy nepatří.
- `folk.js` jsou kolemjdoucí a obyvatelé. Obrys má jen ten, s kým se dá mluvit.
