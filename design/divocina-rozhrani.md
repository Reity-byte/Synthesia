# Lov, těžba a dřevo: jak to je v kódu

Větev `claude/project-thread-m0ooms` (obsahuje mapu, kování, styly zbraní i nestvůry). Vlastní vlákno „Přidat lov, těžbu a dřevorubectví“.

- `game/wilds/sber.js` zapojení do venku. `game/gather/`: `field.js` (třísky, kusy na zemi, rány od světa), `hunt.js` (zvěř, luk, plížení, kanec), `labour.js` (kácení, těžba), `trade.js` (stůl výkupčích, zakázky); čistá pravidla `beasts.js`, `bow.js`, `fell.js`, `dig.js`; kanec jako soupeř `boar.js`.
- Čísla a texty `design/sber.json`. Kresba `art/beasts.js`, `art/gather.js`, Rohlena a Pařez v `art/scenes/townsfolk.js`. Zvuky `sber.*`.
- Která ruda a který strom je na kterém bodě: pole `rudy` a `zeme`, v pořadí bodů z `places.js`. Změní-li se počet bodů, zkouška `test/gather.test.js` to řekne.
- Jádro: `game.heroMods.pace` násobí rychlost běhu (plížení, napnutý luk). Jeviště: vlastní póza systému schová zbraň v ruce.
- Nové háčky systému: `overlay(w, ctx)` kreslí nad světem, `busy(w)` = hrdina pracuje, nápověda E se neukáže.
- Uloženo ve `w.memo`: luk, sipy, sekera (2 = lepší), krumpac, stromy a zily (den vytěžení), zakazek.
