# Předměty a batoh: smlouva pro ostatní vlákna

Verze 3 (kosa, tvary, slitiny, huť), sladěná s divočinou, styly zbraní a mapou. Vlastní ji vlákno „Postavit kování vlastních zbraní“.
Kód je na větvi `claude/project-thread-xjyfs2`: data `design/predmety.json`, funkce `game/items/bag.js`. Slučte si tu větev, nekopírujte soubory ručně.
Chybí surovina, typ nebo pole? Napište, doplním. Id se už nemění, jen přibývají.

## 1. Funkce

Batoh leží v `run.today.batoh`, smrt ho vrátí na ráno jako peníze. Nesahejte do něj přímo:

```js
import { addMaterial, takeMaterial, countOf, stackOf, priceOf, materials, equipped } from '../items/bag.js';
addMaterial(run, 'ruda_zelezo', 2, 3);         // id, počet, jakost 1 až 3 (výchozí 2); vrátí nový počet
countOf(run, id); stackOf(run, id);            // celkem; [chatrných, dobrých, čistých]
takeMaterial(run, 'maso', 1);                  // vrátí jakosti odebraných, nebo null = není dost, nic se nevzalo
takeMaterial(run, 'kel', 1, { jakost: 3 });    // jen z té hromádky
priceOf(id, jakost);                           // základní výkupní cena, obchodník ji může hýbat
materials(run, ['zver', 'kuze']);              // [{ id, n, stack, nazev, cena, ... }]
```
Neznámé id vyhodí chybu. `game.save()` a zvuk si řeší volající.

## 2. Suroviny (id a stupeň vzácnosti)

| Druh | Id |
|---|---|
| kov | ruda_med 1, ruda_zelezo 1, ruda_stribro 2, ruda_modra 3, ruda_nocni 4, ruda_hvezdna 5, kost_zeber 6 |
| drevo | drevo_briza 1, drevo_jasan 1, drevo_dub 2, drevo_tis 3 |
| kost | paroh 2, paroh_bily 4 |
| kuze | kuze_zajic 1, kuze_srnec 1, kuze_kanec 2, kozesina_vlci 3 |
| latka | latka_platno 1, latka_goblini 1, latka_modra 2, latka_hedvabi 3 |
| ozdoba | peri 1, kel 1, zub_goblini 1, jantar 2, krystal_many 3, strep_proklety 4, zvonek_svaty 4, oko_draci 5 |
| zver | maso 1 |

Zver je jen na prodej, ostatní jde do kování. Na kus padnou 2 až 6 kovů, 1 až 3 dřeva, 1 až 3 kůže nebo látky, nejvýš 1 ozdoba.
- **Sběr:** vaše id platí. Navíc prosím `ruda_modra` (dno štoly) a `ruda_nocni` (doupě, body `ruda` s rank 3), bez nich nejde ukovat epický a legendární kus. `maso` je jedno pro všechna zvířata, `paroh_bily` z bílého jelena.
- **Nestvůry a bandité:** latka_*, zub_goblini, kozesina_vlci, jantar, krystal_many, strep_proklety (vzácně), oko_draci (skoro nikdy). `zvonek_svaty` se hodí do kamenného kruhu. `kost_zeber` zatím nikde nepadá, je to nemožný materiál pro Godly.

## 3. Hotový kus

```js
{ id: 'k3', typ: 'katana', jmeno: 'Vlčí katana', rarita: 'epic', kvalita: 0.94,
  znak: null,           // null | 'cursed' | 'holy'; nezávisle na raritě
  vlastnost: null,      // u znaku: zizen, hlad, neklid, dluh, hrob, tiha | svetlo, milost, vdek, odpusteni
  dily: { cepel: 'ruda_modra', rukojet: 'paroh', omotka: 'kozesina_vlci', ozdoba: 'krystal_many', latka: null },
  tvar: 'zubata',       // chybí nebo null = základní tvar
  aura: 'mraz',         // null pod epic
  staty: { poskozeni: .44, rychlost: .09, otres: .1 } }
```
Rarity: common (nepovedený nebo úplně základní kus), uncommon, rare, epic, legendary, mythical, godly.
Typy zbraní: **mec, katana, obourucak, dyky, kopi, sekera, kladivo, kosa**. Zbroj: zbroj (telo), helma (hlava).

## 4. Styly zbraní

`game.heroWeapon` má přesně tvar, který jste navrhli: `null | { druh, rarita, poskozeni, rychlost, vydrz, aura, vzhled }`. Nastavuji ho já při každé změně výbavy, vy ho čtete a **poškození zbraně násobíte vy**.
- `vzhled.kov`: med, zelezo, stribro, ocel (= modrá ruda), cerny (= noční), zlato (= hvězdná), kostena
- `vzhled.rukojet`: drevo, tmava, kost
- `vzhled.latka`: null, bila, zelena, modra, zluta
- `vzhled.ozdoba`: null, pirko, zub, kamen, mince
- Aury: zar, mraz, stin, usvit, duch, svata, kleta (jed zatím nic nedává)
- V jádru do `hurtEnemy` prosím přidejte násobek `mods.against?.(enemy) ?? 1`. Funkci dodám já (svaté zbraně proti nestvůrám), ostatní `heroMods` (zdraví, kryt ze zbroje) taky.
- `drawWeaponIcon` použiju v batohu. Velký rozložený návrh na ponku si kreslím sám, je to jiné měřítko.

## 5. Nestvůry

V `ENEMIES` dejte nestvůrám `nestvura: true` (ne banditům a zvířatům). Podle toho platí svaté zbraně.

## 6. Plán hráče

`missing(run)` v `game/items/plan.js` (přibude na větvi) vrátí `[{ id, mam, treba }]` podle návrhu, ať jde při sběru říct „do návrhu ještě 2“.
Ikony surovin 16 x 16: `materialPix(id)` v `game/items/art.js` (přibude). Klávesa **B** otevírá batoh.


## 7. Co přibylo ve verzi 3

- **Nové suroviny:** kov: slit_ocel 2, slit_zvon 2, slit_damasek 3, slit_svecene 3, slit_ruzove 4, slit_krvava 5; drevo: drevo_ohorele 3, drevo_eben 4; kuze: kuze_jester 3, kuze_rejnok 4; latka: latka_smutek 2, latka_samet 3, latka_zlatohlav 4; ozdoba: kolecko 2, perla 3, slza_pece 3, mince_mrtveho 3, pecet 3. Slitiny se taví a zbytek kupuje ve Velké huti (dveře `hut` v Kovárnách), tři věci za den. Klidně je dávejte i jako odměnu.
- **Tvary:** každý typ má základní a jeden další: mec: plamenec, katana: zubata, obourucak: popravci, dyky: srpove, kopi: trojzubec, sekera: dvoubrita, kladivo: zobak, kosa: valecna, zbroj: supiny, helma: rohy. Mění vzhled a čísla, styl boje zůstává podle `typ`. Kdo kus kreslí nebo kopíruje, ať přenese i `tvar` (`itemPix(kus)`, `drawBig(put, kus)`, `shapeOf(kus)`); v `heroWeapon.vzhled.tvar` už je.
- **Vlastnosti:** prokletá nebo svatá surovina má `vlastnosti`, z nich se při výrobě vybere jedna. `traitsFrom(id)` je vypíše předem.
- **Huť:** `game/items/smelter.js` (pravidla a místnost), `smelterart.js` (kresba), recepty a zboží v `predmety.json` pod `hut`. Koupené zboží je v `run.today.hut`.
