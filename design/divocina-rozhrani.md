# Lov, těžba a dřevo: jak to je v kódu

Větev `claude/project-thread-m0ooms` (obsahuje mapu, kování, styly zbraní i nestvůry). Vlastní vlákno „Přidat lov, těžbu a dřevorubectví“.

- `game/wilds/sber.js` zapojení do venku. `game/gather/`: `field.js` (třísky, kusy na zemi, rány od světa), `hunt.js` (zvěř, luk, plížení, kanec), `labour.js` (kácení, těžba), `trade.js` (stůl výkupčích, zakázky); čistá pravidla `beasts.js`, `bow.js`, `fell.js`, `dig.js`; kanec jako soupeř `boar.js`.
- Čísla a texty `design/sber.json`. Kresba `art/beasts.js`, `art/gather.js`, Rohlena a Pařez v `art/scenes/townsfolk.js`. Zvuky `sber.*`.
- Která ruda a který strom je na kterém bodě: pole `rudy` a `zeme`, v pořadí bodů z `places.js`. Změní-li se počet bodů, zkouška `test/gather.test.js` to řekne.
- Jádro: `game.heroMods.pace` násobí rychlost běhu (plížení, napnutý luk). Jeviště: vlastní póza systému schová zbraň v ruce.
- Nové háčky systému: `overlay(w, ctx)` kreslí nad světem, `busy(w)` = hrdina pracuje, nápověda E se neukáže.
- Uloženo ve `w.memo`: luk, sipy, sekera (2 = lepší), krumpac, stromy a zily (den vytěžení), zakazek.

## Doly s patry, hvozd a nové rudy (2026-12-30, větev `claude/project-thread-m0ooms-2`)

- `game/wilds/depths.js` počítá patra z čísla (stejné semínko = stejné patro): `DEPTHS`, id `hlubina|koreni|sluj-1..10`. Pole: `dul`, `patro`, `hloubka` (o kolik je těžší, patro + 0/2/4), `sachty: [[x0, x1, chodba]]`, `kos`, `hall`, `nalezy`, `nebezpeci`, `dark`. V jádru je číslo patra `game.level.floor` (jinde null).
- Vchody: Hlubina ze `stola`, Kořeny z `hvozd`, Mrazivá sluj ze `skaly`. Strážci v 5. a 10. patře; dveře dolů mají `strazce: id` a pustí po `run.keep.strazci[id]`. Událost `strazce.padl { patro, dul, kind }`.
- `game/wilds/doly.js`: koš mezi patry 1, 3, 6, 8, 10, jen kam už hrdina došel (`run.keep.kose`, přežije smrt).
- Která žíla kde: `hlubiny` a `poklady` v `design/sber.json`. Povaha žíly `povaha`: `zar` popálí, `blesk` kopne, `krehka` se silnou ranou rozdrtí, `tah` strhne krumpáč. `obnovi` u žíly přebije společné 2 dny (hvězdná, srdce hory a kost 7). Stromy dorostou za 3 dny.
- Kresba pater `art/scenes/depths.js`. `test/doly.test.js` pouští chodce každým patrem tam i zpátky, takže změna rozvržení neprojde, když se někde nedá projít.
