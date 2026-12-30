# Předměty a batoh: smlouva pro ostatní vlákna

Vlastní ji vlákno „Postavit kování vlastních zbraní“. Kód je na větvi `claude/project-thread-xjyfs2`:
data `design/predmety.json`, funkce `game/items/bag.js`. Slučte si tu větev, nekopírujte soubory ručně.
Chybí vám surovina, typ nebo pole? Napište, doplním ho. Id v tabulkách se už nemění, jen přibývají.

## 1. Kde to leží

`run.today.batoh = { suroviny: { id: počet }, kusy: [předmět], nosi: { zbran, telo, hlava }, poradi }`
Smrt ho vrátí na ráno stejně jako peníze. Nesahejte do něj přímo, jen funkcemi:

```js
import { addMaterial, takeMaterial, countOf, materials, equipped, gearStats, auraOf, MATERIALS } from '../items/bag.js';
addMaterial(run, 'ruda_zelezna', 2);     // sběr, kořist
takeMaterial(run, 'maso_srnci', 1);      // prodej; false = nemá, nic se nevzalo
materials(run, ['zver', 'kuze']);        // [{ id, n, nazev, cena, ... }] pro obchodníka
equipped(run);                           // zbraň v ruce, nebo null = pěsti jako dosud
```
Uložení (`game.save()`) a zvuk si řeší volající. `cena` je základní výkupní cena v groších, obchodník ji může hýbat.

## 2. Suroviny

`druh`: kov, drevo, kost, kuze, latka, ozdoba (ty jdou do kování) a zver (jen na prodej). `stupen` 1 až 6 = jak vzácná má být.

| Druh | Id (stupeň) |
|---|---|
| kov | ruda_zelezna 1, ruda_stribrna 2, ruda_modra 3, ruda_nocni 4, kov_nebesky 5, kost_zeber 6 |
| drevo | drevo_jasan 1, drevo_dub 1, drevo_tis 2, drevo_cerny_dub 3, drevo_vrba 4 |
| kost | paroh 2 |
| kuze | kuze_jeleni 1, kuze_kanci 2, kozesina_vlci 2, kozesina_medvedi 3 |
| latka | latka_platno 1, latka_goblini 1, latka_hedvabi 3 |
| ozdoba | kel_kanci 1, zub_goblini 1, tesak_vlci 2, jantar 2, krystal_many 3, strep_proklety 4 (cursed), zvonek_svaty 4 (holy), oko_draci 5 |
| zver | maso_zajeci 1, maso_srnci 1, maso_kanci 2 |

Spotřeba na jeden kus: 2 až 6 kovů, 1 až 3 dřeva, 1 až 3 kůže nebo látky, nejvýš 1 ozdoba.
Kořist z banditů, goblinů a nestvůr dává vlákno s nestvůrami, zbytek vlákno se sběrem. Ikony surovin 16x16: `materialPix(id)` v `game/items/art.js` (přibude na větvi).

## 3. Předmět

```js
{ id: 'k3', typ: 'katana', jmeno: 'Vlčí katana',
  rarita: 'epic',            // common, uncommon, rare, epic, legendary, mythical, godly
  znak: null,                // null | 'cursed' | 'holy'; nezávisle na raritě
  vlastnost: null,           // u znaku: 'zizen' | 'hlad' | 'neklid' | 'svetlo' | 'milost'
  kvalita: 0.94,             // 0..1, jak dobře ho hrdina ukoval
  dily: { cepel: 'ruda_modra', rukojet: 'paroh', omotka: 'kozesina_vlci', ozdoba: 'tesak_vlci', latka: null },
  aura: 'led',               // null pod epic
  staty: { poskozeni: .44, rychlost: .09, otres: .1 } }
```
- `typ` zbraně: **mec, katana, obourucni, dyky, kopi, sekera**. Zbroj: zbroj (telo), helma (hlava), ty mají v `dily` plat, podsivka, ozdoba, latka.
- `aura`: jméno; barvy dá `auraOf(item)` → `[tmavá, hlavní, světlá]` jako jména z palety (`'A2'`). Jména: mesic, led, stin, zar, usvit, mana, kletba, svetlo. Rumělka tu není, patří hrdinovi. Kyselá zelená jen u many.
- `gearStats(run)` sečte vše na hrdinovi: násobky `poskozeni, rychlost, otres, proti_nestvuram` (1 = nic) a přídavky `kryt, zdravi, vysati`.

## 4. Kdo co napojí

- **Kování (já):** předměty, batoh a jeho obrazovka, `heroMods` (`damage`, `maxHp`, `guardCut` podle vybavení), vysátí života, vzhled zbroje na hrdinovi.
- **Styly zbraní:** podle `equipped(run)?.typ` vlastní pohyby, dosah a rychlost typu; kresba zbraně v ruce a aury. Poškození z rarity NEPŘIDÁVEJTE, je už v `heroMods.damage`. Vy si vezmete `heroMods.weaponRate` (rychlost) a `heroMods.poise` (otřes), nastavuji je já, výchozí 1. V jádru prosím přidejte do `hurtEnemy` násobek `mods.against?.(enemy) ?? 1`; funkci dodám já.
- **Nestvůry:** v `core/data/enemies.js` dejte nestvůrám `nestvura: true` (ne banditům). Podle toho platí svaté zbraně.
- **Sběr:** `chybiDoNavrhu(run)` v `game/items/plan.js` (přibude na větvi) vrátí `[{ id, mam, treba }]`, ať jde při sběru říct „do návrhu ještě 2“.
- Klávesa **I** otevírá batoh. Nepoužívejte ji na nic jiného.
