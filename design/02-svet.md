# Svět a systémy: osnova

Navazuje na `01-prvni-cast.md`. Je to osnova pro další vlnu, čísla jsou výchozí a k ladění.

## 1. Jádro v pěti větách

Hrdina bez paměti chce jednu věc a svět mu ji nedá zadarmo. Každý den volí, čím se uživí a čím riskuje. Město si jeho činy pamatuje, vykládá si je po svém a podle toho se k němu chová. Smrt ho vrátí na ráno, ale jen on ví, co se stalo. Příběh není sada kapitol, je to součet toho, co udělal a co se o něm říká.

- **Přání** (ze strouhy) určuje konec hry.
- **Povolání** určuje cestu a jde je měnit i kombinovat.
- **Řeči** určují, jak se svět chová.

## 2. Sedmibrod

Město na sedmi brodech řeky Mhly. Každá čtvrť má vlastní světlo, zvuk a práci.

| Čtvrť | Co tam je | Kdo tam vládne |
|---|---|---|
| Mokrá čtvrť | začátek, Ohrada, noclehárny | nikdo, proto tam jde začít |
| Kovárny | dílny, huť, zakázky | Cech ohně |
| Tržiště | stánky, sklady, karavany | kupci |
| Váhy | burza podílů, banka, úřad pozemků | Rada vah |
| Hradby | posádka, turnaje, brána ven | Hradní stráž |
| Zvonice | chrám, svatyně, ranní zvon | Řád ticha |
| Podbrodí | herny, zastavárny, zakázky na lidi | Dům Sedmi |

Za městem: cesty, vesnice, lesy s bandity, doly a staré ruiny.

**Aby chůze městem nebyla nudná**, platí pro každou obrazovku: jedna věc k zaslechnutí, jedna k dotyku a jedna, která reaguje právě na tebe. Trasy mají i horní cestu po střechách, která je rychlejší, ale stráž ji nevidí ráda. Známá cesta se časem mění: postavený stánek, vyhořelý dům, tvoje jméno na vývěsce.

## 3. Čas a věk

- Den má ráno, odpoledne, soumrak a noc. Odehraný den trvá asi 12 minut.
- Rok má 48 dní (4 období po 12). Hrdina začíná v 18.
- **Pracovní týden:** kdo má povolání, může po odehraném dni nechat proběhnout dalších 5 dní běžné práce. Vydělá, svět se pohne a hrdina stárne. V přeskočených dnech nejde umřít, ale můžou přinést událost, která přeskok přeruší.
- Kdo přeskakuje pravidelně, odehraje rok asi za 8 dní, tedy zhruba za 1 h 36 min.

## 4. Návrat po smrti

| | Normal | Easy |
|---|---|---|
| Návraty | 3 za celou hru | bez omezení do 30 let |
| Potom | čtvrtá smrt smaže uložení | zbývají poslední 3 návraty, další smrt smaže uložení |
| Ukazatel | tři kroužky na zápěstí | jeden silný kroužek, od 30 let tři tenké |

Od 18 do 30 je to 12 let, tedy při pravidelných pracovních týdnech asi 19 hodin hraní. Smrti před třicítkou se do posledních tří návratů nepočítají.

Pravidla:

1. Vrací se na ráno **aktuálního dne**. Uložení na začátku dne je jen jedno a smrt se zapíše hned.
2. Vrátí se všechno kromě toho, co hrdina **ví**: odhalené vlohy, slabiny nepřátel, hesla, kdo lže. Ve hře jsou to volby [Vzpomínka].
3. **Den se opakuje stejně.** Kostky i ceny na burze padnou stejně, dokud do nich hrdina nezasáhne. Znalost zítřka je tedy skutečná výhoda.
4. Pojistka proti nekonečným penězům na Easy: sázky a obchody mají strop podle toho, kolik má protistrana. Kdo vyhrává podezřele přesně, toho si Dům Sedmi začne všímat a pošle někoho zeptat se, odkud to ví.
5. O návratech smí hrdina mluvit. Nikdo mu nevěří, až na pár lidí, kteří zvon slyší taky.

## 5. Úrovně bez stropu

- XP na další úroveň: `round(40 × úroveň^1,6)`.

| Z úrovně | 1 | 5 | 10 | 20 | 50 | 100 |
|---|---|---|---|---|---|---|
| XP | 40 | 525 | 1 592 | 4 827 | 20 913 | 63 396 |

- XP dává **každá práce**, nejen boj. Vykovaný meč, dobrý obchod i vyřešený spor.
- Zdraví a poškození rostou lineárně a bez stropu. Procenta (kryt, slevy, šance) používají `x / (x + 100)`, takže rostou pořád, ale nikdy nedosáhnou 100 %.
- Rychlost pohybu a délky animací s úrovní **nerostou**, aby souboj zůstal čitelný.
- Svět se úrovni hráče nepřizpůsobuje. Každé místo má svou sílu. Silný hrdina má cítit, že je silný.

**Pět vlastností:** Síla, Tělo, Hbitost, Um (řemeslo, čísla) a Jazyk (obchod, lež, velení). Za úroveň přibudou 3 body: 2 jdou samy tam, co hrdina nejvíc používal, 1 rozdělí hráč.

## 6. Vlohy a požehnání

Hrdina o sobě nic neví a hra to přizná. Na začátku je seznam schopností prázdný.

| Úroveň | Co se hráč dozví |
|---|---|
| 1 | nic |
| 2 | věta o první vloze („Ta rána měla bolet víc.“) |
| 3 | jméno první vlohy |
| 4 | druhá vloha a zároveň **slabina** |
| 5 | sen o zvonu, Zvonice se otevře |
| 5 a víc | ve svatyni se ukáže **požehnání** |

**Vlohy** (2 silné, 1 slabina) se losují při založení hry, takže i po smazání uložení je další hrdina jiný. **Požehnání** se nelosuje. Vybere se podle toho, jak hráč prvních 5 úrovní žil:

| Požehnání | Kdo ho dostane | Co dělá | Cena |
|---|---|---|---|
| Neústupný | kryl a zůstával v boji | první smrtelná rána za den nechá 1 HP | léčí se o polovinu pomaleji |
| Ruce tvůrce | vyráběl, opravoval | občas vznikne věc s vlastní vlastností | vytvořenou věc cítí, když ji někdo zničí |
| Zlatý jazyk | mluvil místo boje | vidí, co druhý opravdu chce | vlastní lži mu nejdou napoprvé |
| Stín bez pána | kradl, podváděl, mizel | při odchodu z dohledu ho lidé rychle zapomenou | zapomínají i dobré skutky |
| Pastýř | pomáhal, najímal, chránil | společníci jsou silnější | jejich zranění bolí i jeho |
| Ozvěna | umíral a využíval vzpomínky | jednou denně vidí 2 s dopředu | zvon slyší i ti, kdo hledají jeho |

## 7. Povolání

Každé má pět hodností, vlastní činnost k hraní a důvod, proč ho opustit. Výdělek je čistý za pracovní týden na první hodnosti. Živobytí stojí 7 grošů denně, tedy 42 za týden.

| Povolání | Jak se začne | Co hráč opravdu dělá | Výdělek | Riziko smrti |
|---|---|---|---|---|
| Nosič | kdokoli | cesta městem s nákladem, plošinovka na čas | 50 | žádné |
| Bojovník | Ohrada | zápasy, sázky, vlastní styl před diváky | 70 | malé |
| Žoldnéř | cedule u Hradeb | výpravy za město, sám nebo s partou | 110 | velké |
| Rytíř | doporučení a čistý štít | hlídky, turnaje, rozhodování sporů | 90 | střední |
| Svatý rytíř | rytíř a požehnání | lov věcí, o kterých město mlčí, drží sliby | 90 | velké |
| Kovář | učeň v Kovárnách | rytmus kladiva, volba materiálu, zakázky | 80 | žádné |
| Kupec | 100 grošů na zboží | nákup, cesta, smlouvání, čtení lidí | 40 až 160 | malé |
| Makléř | přístup do Vah | podíly, zprávy, pomluvy | −100 až 200 | žádné |
| Hráč | Podbrodí | kostky, karty, podvádění | průměrně ztráta | malé |
| Vrah na zakázku | zakázka z Podbrodí | sledování, příprava, útěk | 150 | velké |
| Bandita | parta za městem | přepady, dělení kořisti, vyjednávání | 130 | velké |

**Kde se to tluče:** rytíř s odhalenou zakázkou přijde o hodnost. Svatý rytíř navíc o požehnání, dokud vinu neodčiní. Skrytý zločin ale zůstává skrytý, dokud ho někdo neroznese.

### Majetek

Vlastnictví je cesta, jak vydělávat bez rizika. Majetek nese asi 4 % ceny za týden, vrátí se tedy zhruba za 25 týdnů. S dobrými lidmi víc, bez péče míň.

| Majetek | Cena | Týdně | Co přináší do hry |
|---|---|---|---|
| Stánek | 250 | 10 | první zaměstnanec |
| Ohrada | 900, nebo převzít s dluhem 300 | 36 | vlastní zápasníci, sázky |
| Kovárna | 1 500 | 60 | vlastní značka na zboží |
| Hostinec | 2 500 | 100 | všechny řeči města pod jednou střechou |
| Cech (guilda) | 6 000 a 5 věrných lidí | 240 | posíláš jiné na výpravy a neseš následky |
| Čtvrť | 40 000 a hlas Rady vah | 1 600 | daně, zákony, vzpoura |

**Lidé nejsou čísla.** Zaměstnanec má jméno, jednu přednost, jednu vadu a jednu věc, kterou chce. Vedoucí cechu tráví den rozhodnutími typu: poslat slabší partu na dobře placenou práci, nebo ne?

## 8. Peníze

Jedna měna, groš, vždy celé číslo. Ve hře jsou groše vidět jako měšec, který se plní, ne jako číslo v rohu.

Odtok peněz: živobytí, opravy, mzdy, daně, úplatky, dluhy. **Dluh** je plnohodnotná možnost. Půjčí skoro každý a každý jinak vymáhá: banka bere majetek, Dům Sedmi bere laskavosti.

## 9. Špinavá strana

Nemá být trestaná automaticky. Má být lákavá, výnosná a mít vlastní lidi, pravidla a cenu.

### Burza (Váhy)

Obchoduje se s podíly v šesti podnicích: dvě karavany, důl, huť, loděnice a pohřební bratrstvo (roste, když je zle).

- Denní změna: `cena × (1 + náhoda ±3 % + zprávy)`. Poplatek 2 % za obchod. Bez informací se tedy dlouhodobě prodělává.
- **Zprávy hýbou cenou o 10 až 40 %** a vznikají z toho, co se ve světě opravdu stalo, i od hráče.
- Jde vsadit na pokles. Kdo vsadí na pokles karavany a pak ji přepadne, vydělá dvakrát. Kdo se o tom dozví, vydělá na hrdinovi.
- Jde rozšířit pomluvu. Funguje, dokud ji někdo neověří.

### Hazard (Podbrodí)

- **Sedma:** dvě kostky. „Pod sedm“ nebo „nad sedm“ platí 1 : 1, „přesně sedm“ platí 4 : 1. Dům má na všem stejnou výhodu 16,7 %.
- **Sázky na zápasy** v Ohradě, včetně vlastních a domluvených.
- **Karty** proti postavám s vlastními zvyky, tady rozhoduje čtení lidí.
- Podvádět jde a vyplácí se. Přistižení stojí prsty, dluh nebo laskavost.

### Zakázky na lidi

Zakázka je jméno, cena a důvod, který může být lež. Hráč si cíl nejdřív osahá: kam chodí, kdo ho má rád. Pak volí:

1. splnit,
2. varovat cíl a získat dlužníka,
3. nahrát smrt a vzít peníze oběma,
4. donést zakázku stráži.

Cíle jsou lidé, které hráč zná z města. Jejich místo pak zůstane prázdné a někdo ho převezme.

### Bandité

Nejsou jeden druh nepřítele. Jsou tři party: zběhové, vyhnaní sedláci a najatí lidé kupců. Hrdina je může porazit, přidat se, vést je, nebo jim dát práci. Kdo dost dlouho přepadá cesty, zdraží město a poslouchá pak na tržišti nadávky na sebe.

### Hledanost

Zločin bez svědka není zločin, jen řeč. Se svědkem roste hledanost 0 až 5. Stráž nejdřív mluví, pak pokutuje, pak zavírá (ztráta týdnů, ne smrt) a až od stupně 4 bije naostro. Dá se odsloužit, zaplatit, svést na jiného nebo utéct.

## 10. Řeči: jak svět reaguje

Tohle je motor příběhu. Každý výrazný čin vytvoří **řeč**:

```json
{ "cin": "usetril_zvona", "kde": "mokra", "svedci": 11, "sila": 3, "vyznam": ["milosrdny", "silny"], "den": 1 }
```

1. **Vznik:** jen když to někdo viděl nebo to hrdina řekl. Síla 1 až 5.
2. **Šíření:** každý den se dostane do sousední čtvrti a ztratí 1 bod síly. Hostinec šíří dvakrát rychleji.
3. **Zkreslení:** při přechodu má 25% šanci změnit význam. Z „porazil Zvona“ se stane „zabil Zvona“. Hráč může řeč opravit, přiživit nebo zaplatit.
4. **Dopad:** každá skupina si ji vykládá jinak. „Ušetřil Zvona“ je pro Řád ctnost, pro Podbrodí slabost.

**Pět skupin**, vztah −100 až 100: Mokrá čtvrť, Cechy a kupci, Hradní stráž, Řád ticha a Podbrodí.

**Přezdívka** vzniká z nejsilnějších řečí. Hrdina nemá jméno, má pověst: Mokrej, Ležák, Zvoník, Tichá ruka, Pan Louže. Postavy ho tak oslovují a přezdívka mění první větu rozhovoru.

### Události místo úkolů

Hra nemá deník s vykřičníky. Každé ráno projde seznam událostí a vybere nejvýš dvě, jejichž podmínky platí:

| Podmínka | Událost |
|---|---|
| ušetřil Zvona, dluh nezaplacen | Zvon přijde v noci o pomoc, vymahači jsou v Ohradě |
| převzal Ohradu | vymahači jdou rovnou za hrdinou |
| okradl Zvona | Zvon nabídne u Domu Sedmi odměnu za jeho jméno |
| lehl si Vráně | Cvrček přinese další, větší domluvu |
| dvě domluvené prohry | na zápasy nikdo nechodí, Ohrada krachuje |
| 3 prodané meče | jedním z nich někoho zabijí a stráž se ptá, kdo ho koval |
| drží podíly karavany a ta zmizí | nabídka jet ji hledat, nebo prodat dřív, než se to ví |
| hledanost 3 a přátelé u stráže | strážný přijde varovat, chce za to laskavost |
| zaměstnanec 4 týdny bez mzdy | odejde ke konkurenci i s tím, co ví |
| stejný den prožitý potřetí | Kvíčala řekne větu, kterou nikdy předtím neřekla |

Pravidlo pro psaní dalších: událost musí vycházet z něčeho, co hráč udělal nebo dovolil, a musí mít aspoň dvě řešení, z toho jedno bez boje.

## 11. Přání a konce

| Přání | Co se sleduje | Finále se otevře, když | Co stojí proti |
|---|---|---|---|
| Sláva | síla řečí o hrdinovi | zná ho všech 7 čtvrtí | někdo, kdo si jeho činy přivlastnil |
| Panství | vlastněná místa a spokojení lidé | vlastní čtvrť | Rada vah, která ji chce zpět |
| Dílo | kvalita vyrobených věcí | nasbírá tři nemožné materiály | ti, kdo chtějí dílo jako zbraň |
| Bohatství | majetek proti majetku města | dluží mu víc než polovina Rady | krach, který roztočil on sám |
| Podsvětí | laskavosti a strach | Dům Sedmi mu nabídne židli | nejstarší hráč u stolu |
| Pravda | střepy zvonu a vzpomínky | složí celý střep | ten, kdo zvoní |

Finále je pro každé přání jiné, ale cesta k němu vede přes kterékoli povolání. Po finále jde hrát dál, úrovně strop nemají.

**Tajemství na pozadí:** každý hrdinův návrat někomu ve městě vezme jeden den paměti. Proto si Kvíčala občas něco nepamatuje. Proto Zvon slyší zvon dřív. Ve většině her se to hráč dozví jen v náznacích, celé to odhalí jen přání Pravda.

## 12. V jakém pořadí stavět dál

1. První část (`01-prvni-cast.md`).
2. Mokrá čtvrť jako město: chůze, řeči, přezdívky, nosič, noclehárna, spánek.
3. Kovárny a Tržiště: první povolání bez boje, první majetek.
4. Podbrodí: hazard, dluh, zakázky.
5. Zvonice: požehnání na úrovni 5.
6. Váhy, Hradby, cechy a cesty za město.
7. Finále podle přání, první nejspíš Sláva, protože stojí na souboji, který už bude hotový.
