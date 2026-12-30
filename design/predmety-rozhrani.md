# Předměty a batoh: smlouva pro ostatní vlákna

Verze 4 (nové rudy s efekty, viz část 8), sladěná s divočinou, styly zbraní a mapou. Vlastní ji vlákno „Postavit kování vlastních zbraní“.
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

## 8. Co přibylo ve verzi 4

17 rud, 5 drahokamů (rubin, safir, smaragd, topaz, ametyst) a 3 dřeva (drevo_borovice, drevo_javor, drevo_zeleznik). Suroviny v tabulce mají pole `efekt: { id, nazev, zbran, zbroj }`: co kus z nich umí jako zbraň a co jako zbroj nebo helma.

| Id | Název | Stupeň | Efekt | Zbraň | Zbroj |
|---|---|---|---|---|---|
| `ruda_cin` | Cínová ruda | 1 | Ozvěna | Každá čtvrtá rána zazní dvakrát a bolí o polovinu víc. | První rána v boji tě bolí jen z půlky. |
| `ruda_sirna` | Sirná ruda | 2 | Oheň | Zásah zapálí a ještě chvíli pálí. | Kdo tě zasáhne, ten se popálí. |
| `ruda_ledova` | Ledová ruda | 2 | Mráz | Zásah soupeře na chvíli zpomalí. | Kdo tě zasáhne, tomu ztuhnou ruce. |
| `ruda_solna` | Solná ruda | 2 | Sůl | Nestvůry bolí o pětinu víc. | Rány od nestvůr bolí o pětinu míň. |
| `ruda_magnet` | Magnetovec | 3 | Tah | Štíty a zbroj láme o polovinu rychleji. | Kryt ti vydrží o třetinu víc ran. |
| `ruda_rtutova` | Rtuťová ruda | 3 | Hbitost | První rána po úskoku bolí mnohem víc. | Úskok tě chrání o třetinu déle. |
| `ruda_blesk` | Bouřková ruda | 3 | Blesk | Každá pátá rána pustí blesk do nejbližšího dalšího soupeře. | Po přesném krytu uhodí blesk do útočníka. |
| `ruda_krevel` | Krevel | 3 | Krev | Za každého poraženého se ti kousek života vrátí. | Když jsi na dně, bolí tě rány o třetinu míň. |
| `ruda_manova` | Manová ruda | 4 | Pramen | Zásahy ti vracejí dvojnásob many. | Rány, co schytáš, se mění v manu. |
| `ruda_opal` | Opálová ruda | 4 | Duha | Zásahy střídají oheň, mráz a blesk. | Útočníka popálí, nebo zmrazí. Podle nálady. |
| `ruda_sopecna` | Sopečná ruda | 4 | Výbuch | Poražený soupeř bouchne a zraní ty kolem. | Jednou za čas rána, co schytáš, odhodí všechny kolem. |
| `ruda_mesicni` | Měsíční ruda | 4 | Noc | V noci a pod zemí bije o čtvrtinu víc. | V noci a pod zemí tě rány bolí o pětinu míň. |
| `ruda_draci` | Dračí ruda | 5 | Drak | Těžké údery bijí o třetinu víc a zapalují. | Nejtěžší rány bolí o třetinu míň. |
| `ruda_srdce` | Srdce hory | 6 | Srdce | Každý poražený přidá sílu, až o polovinu. Vydrží to do rána. | Jednou za čas za tebe hora schytá celou ránu. |
| `ruda_olovo` | Olověná ruda | 1 | Váha | Těžké údery otřesou soupeřem o třetinu víc. | Rány tě odhodí jen z půlky. |
| `ruda_mechova` | Mechová ruda | 2 | Mech | Mimo boj se ti pomalu vrací život. | Mimo boj se ti pomalu vrací život. |
| `ruda_slunecni` | Sluneční ruda | 5 | Den | Přes den pod nebem bije o čtvrtinu víc. | Přes den pod nebem tě rány bolí o pětinu míň. |
| `safir` | Safír | 3 | Hloubka | Vejde se do tebe o jedno kouzlo víc. | Vejde se do tebe o jedno kouzlo víc. |
| `ametyst` | Ametyst | 4 | Klid | Tvoje kouzla bijí o pětinu víc. | Cizí kouzla tě bolí o třetinu míň. |

- **Popis pro knihu a obchody:** `effectsIn(item)` z `game/items/ores.js` vrátí `[{ id, nazev, text }]` hotového kusu. U suroviny čtěte `MATERIALS[id].efekt`. Čísla efektů jsou v `NUM` tamtéž.
- **Podzemí:** některé efekty platí jen pod zemí, pozná se podle `SITES[place].dark`.
- **Událost `ore`:** `{ who, kind, x, y, from?, fromY? }`, kind: zazeh, horeni, zmrazeni, chlad, blesk, jiskra, ozvena, uskok, vybuch, krev, mech, hora, stit. Kresba je v `art/effects.js`.
