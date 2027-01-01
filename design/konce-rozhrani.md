# Konce podle přání: jak přidat další

Hra se hraje dál i po finále. Konec je jen pro toho, kdo si dané přání vylovil ze strouhy (`run.keep.wish`).
Vzor: Sláva (`design/konec-slava.json`, `game/endings/slava.js`, `test/endings.test.js`).

## Co dělá základ sám (`game/endings/`)
- `rules.js`: zapisuje splněné kroky (`flags.finale`, smrt ho vrátí na ráno), otevře finále, uzavře ho, drží přezdívku a bonus.
- `index.js`: systém `konec` v SYSTEMS, který pustí ke slovu jen konec k přání hrdiny. Žije ve městě i venku (`vsude: true`). `Watch` v klidné chvíli ohlásí nový krok a otevře finále.
- `finish.js`: `finish(w, jak, then)` uzavře finále, dá odměnu a ukáže obraz. Konec si ho bere odsud, ne z `index.js` (kruh).
- `epilogue.js` a `visions.js`: kaluž ze začátku hry, rozbitá věc se v ní spojí. Celé věci jsou nakreslené pro všech šest přání.
- Řádky v „Co dál“, úkoly na magické mapě, řeči na ulici (`slyset`), řádek v „Kdo jsem“, jména a hlasy vzniknou z dat.

## Postup
1. `design/konec-<id>.json` ve tvaru `konec-slava.json`:
   - `id, nazev, treba` (kolik kroků stačí), `xp, finale: { place, x }`, `cil: { cesta, otevreno }` (`{n}`, `{z}`), `jmena, hlasy, vyska`
   - `kroky: [{ id, nazev (do 172 px), ciny: [{ kdyz, rec }], rada, place, x }]`. Krok platí, jakmile platí kterýkoli čin. Jednou splněný se neztratí.
   - `konce: { jak: { nazev, prezdivka?, prani, bonus, epilog: [věty] } }`. `{jmeno}` = přezdívka ve chvíli konce, `{dni}`, `{navraty}`, `{on|ona}`. Bonus jen klíče z `game/bonuses.js`, `damage` je podíl (.05 = +5 %).
   - `dialogy`: povinný `konec.<id>.otevreno` (ozve se samo, když se finále otevře, klidně daleko od místa). `slyset` po místech.
2. Zapsat data do `DATA` v `rules.js` pod id přání (`klic, hrebik, gros, kostka, strep`).
3. `game/endings/<id>.js`: `export const x = { id, wish, data, ...háčky }`. Háčky jsou stejné jako u systémů venku (`enter, leave, update, tick, use, talkOf, vars, numbers, go, won, lost, paint, figure, held, pose, input, lights, voices, overlay, busy, rano`), navíc `facts(w)` = vlastní proměnné do `kdyz` kroků. Přidat do `ENDINGS` v `index.js`.
4. Vlastní místo pro finále: `places.js` (`hidden: true`, není na mapě) a scéna v `game/scenes/finales.js`. K němu skrytý východ jako `jeviste` na konci `game/wilds/places.js`, hudba v `SOUND_OF` a `OPEN_AIR` v `game/main.js`.
5. Vlastní soupeř: `core/data/finales.js`, kresba zapsaná v `art/foes.js`, zvuky ran v `audio/src/bind.js`. Rána, kterou nejde krýt, patří i do `UNBLOCKABLE` v `art/motion.js`. Jména ran musí být jedinečná, test to hlídá.
6. Ukázka: `game/endings/demo-<id>.js` a řádek v `PARTS` v `tools/build.mjs`. Klávesy 1 až 3 skáčou před finále, do finále a na začátek cesty.

## Finále u stolu místo souboje
Vzor: Podsvětí (`game/endings/podsveti.js`, `podsveti-stul.js`, pravidla `partie.js`). Finále nemusí mít vlastní místo: je to činnost (`Place` z `game/work/place.js`) otevřená přes `w.open`. Rozhovory uvnitř pouští sama a konce `@finale_…` dostane její `go()`; odsud se zavolá `finish`.

## Pozor
- Akce z rozhovorů začínají `@finale_<id>_`. Předpona `@konec_` patří první části hry.
- Podmínka neumí prázdnou hodnotu: `!konec_stav`, ne `konec_stav==`. Hodnoty `konec_stav`: prázdná, `otevreno`, `hotovo`. K tomu `konec_n`, `konec_jak`, `konec_<krok>`.
- Prohra finále jen omráčí (`defeat: 'knockout'`) a finále zůstane otevřené.
- Rumělka patří hrdinovi, jedovatá zeleň magii.
- Každý konec přidává do `DATA`, `ENDINGS`, `places.js`, `finales.js`, `PARTS` jen vlastní řádky, ať se větve dobře spojují. Testy vlastního konce patří do vlastního souboru `test/konec-<id>.test.js`; obecný test v `endings.test.js` zkontroluje tvar všech dat sám.

## Obrana místa (Panství)

Soupeř umí mít i práci, ne jen hrdinu: `enemy.errand = { x, move }` ho pošle na místo a tam spustí ránu `move`, která má v datech `errand: true` (příklad `plomba` v `core/data/rada.js`). Dokončenou práci ohlásí běžná událost `swing`, co se tím změní, je na finále. Zásah ho od práce na 2,6 s odláká a ostatní při ní smějí útočit. Vlny, oddechy, návrat k dosažené vlně a pomocníci z cechu jsou v `game/endings/panstvi.js`, věci na dveřích kreslí `art/scenes/prah.js`.
