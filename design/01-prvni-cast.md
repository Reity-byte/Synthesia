# První hratelná část: Mokrá ulička a Ohrada

Stav: návrh připravený ke stavbě. Délka průchodu asi 10 minut.
Texty a čísla pro kód jsou v `prvni-cast.json` (stejný obsah, stejná id). Širší svět je v `02-svet.md`.

## Na čem ta část stojí

1. **Hráč něco chce dřív, než něco umí.** Přání se nevybírá v menu, ale chytá se ve strouze.
2. **Svět odpovídá.** Přezdívka, řeči u plotu i chování postav se mění podle toho, co hráč udělal.
3. **Smrt je informace.** Boss je těžký napoprvé a čitelný napodruhé.

Co je **závazné** pro ostatní části: id, pořadí scén, pravidla smrti, texty. Co je **k ladění**: všechna čísla. Pocit z pohybu a souboje má poslední slovo jádro.

## Průběh

| # | Scéna | Čas | Denní doba | Co se hráč naučí |
|---|---|---|---|---|
| 1 | Mokrá ulička: probuzení | 1 min | šedé ráno, déšť | chodit, mluvit |
| 2 | Strouha: volba přání | 1 min | ráno, déšť | sáhnout na svět, zvolit konec hry |
| 3 | Brána Ohrady: Důra | 30 s | dopoledne, déšť slábne | volby v dialogu |
| 4 | Tutorial se Starostou (lze přeskočit) | 1,5 min | dopoledne | celý souboj |
| 5 | Souboj 1: Jíra Špalek | 30 s | poledne | počkat a trestat |
| 6 | Koryto a Cvrčkova nabídka | 1 min | odpoledne | peníze, první špinavá volba |
| 7 | Souboj 2: Vrána | 30 s | odpoledne, slunce | skok a rychlost |
| 8 | Boss: Vavřinec Zvon | 1 až 3 min | soumrak | všechno dohromady, opravdová smrt |
| 9 | Co se Zvonem a s Ohradou | 1 min | noc | následky |

## Postavy

| id | Jméno | Kdo to je | Jak vypadá na první pohled | Jak mluví |
|---|---|---|---|---|
| `hrdina` | Mokrej | 18 let, nic si nepamatuje | hubený, dobré boty, které k němu nejdou, promočený pytel místo pláště | málo a suše |
| `kvicala` | Kvíčala | stará žebračka, vidí víc, než říká | hromada hadrů, ze které koukají oči a jedna ruka | zlomyslně, ale pomáhá |
| `dura` | Důra | vrátná a trenérka Ohrady | široká ramena, chybí jí dva prsty, kabát přes ramena | úsečně, humor bez úsměvu |
| `jira` | Jíra Špalek | první rváč, hodný obr | čtverec s malou hlavou | omlouvá se |
| `vrana` | Vrána | druhá rváčka, bývalá zlodějka ze střech | dlouhé končetiny, dřepí na kůlech, černé cáry | rychle a přesně |
| `cvrcek` | Cvrček | patnáctiletý sázkař u plotu | velká čepice, drobný, pořád se ohlíží | šeptem |
| `zvon` | Vavřinec Zvon | majitel Ohrady, dluží Domu Sedmi | obrovský plášť, vleče srdce zvonu na řetězu | pomalu a tiše |

**Srdce zvonu** je železný úderník z prasklého zvonu, který visí nad Ohradou. Je to zbraň bosse a zároveň motiv celé hry: každé ráno město budí zvon a k němu se hrdina po smrti vrací.

---

## Scéna 1 a 2: Mokrá ulička

**Místo:** 60 × 17 dlaždic (2 obrazovky). Vlevo slepá zeď, uprostřed strouha s proudem vody zleva doprava, vpravo průchod do ulice s kouřem a světlem. Okapy, prádlo, zavřené okenice, za kterými se někdo hádá. Hrdina sedí na dlaždici 8, Kvíčala na 12.

**Začátek bez menu:** tma, déšť, jeden úder zvonu. Obraz se rozsvítí na sedícího hrdinu. První stisk pohybu ho postaví.

> `ulicka.probuzeni`  
> **Kvíčala:** Dýcháš. Škoda, ty boty by mi seděly.  
> **Hrdina:** …Kde to jsem?  
> **Kvíčala:** V louži. V Sedmibrodě. V tomhle pořadí.  
> **Kvíčala:** A kdo jsi ty?
>
> - „Nevím.“ → `ulicka.nevim`
> - „Po tom ti nic není.“ → `ulicka.hrdy`
> - „(mlčet)“ → `ulicka.mlci`

> `ulicka.nevim`  
> **Kvíčala:** To říká půlka města. Ta druhá lže.  
> **Kvíčala:** Budeš Mokrej. Nějak ti říkat musím.

> `ulicka.hrdy`  
> **Kvíčala:** Hele, mokrej a hrdej. To první ti vydrží dýl.  
> **Kvíčala:** Takže Mokrej.

> `ulicka.mlci`  
> **Kvíčala:** Mokrej a němej. Beru to první, je to kratší.

> `ulicka.strouha`  
> **Kvíčala:** Když leje, strouha nosí věci z horního města. Co chytíš, je tvoje.  
> **Kvíčala:** Tak co, Mokrej? Co bys chtěl, kdybys moh chtít cokoli?

**Strouha.** Vodou postupně připlouvá šest věcí, vždy s odstupem asi 2 s. Když k jedné hrdina přijde, zpomalí se u něj a nad hrdinou se objeví myšlenka. Podržením interakce (0,8 s) ji chytí. Ostatní odplavou do kanálu. Kdo nic nechytí, tomu připlují znovu, dokola, bez časového tlaku.

Myšlenka říká, co hrdina chce. Hráč tedy volí vědomě, ale nic nevypadá jako tabulka.

| Věc | Myšlenka hrdiny | Konec hry | Cíl |
|---|---|---|---|
| Zlomený jílec | „Chci, aby si mě pamatovali.“ | Sláva | Stát se jménem, které zná každé město. Finále: souboj o titul, který nejde koupit. |
| Klíč bez zámku | „Chci místo, které je moje.“ | Panství | Vlastnit čtvrť a lidi, kteří v ní chtějí žít. Finále: obrana vlastního domova. |
| Ručně kovaný hřebík | „Chci po sobě něco nechat.“ | Dílo | Vyrobit věc, která přežije svého tvůrce. Finále: kování díla a boj o to, kdo ho dostane. |
| Ohlazený groš | „Už nikdy nechci prosit.“ | Bohatství | Držet tolik majetku, že město závisí na tobě. Finále: krach, který buď ustojíš, nebo způsobíš. |
| Cinknutá kostka | „Chci vyhrávat, i když se nehraje fér.“ | Podsvětí | Ovládnout Podbrodí. Finále: poslední partie s Domem Sedmi, kde se sází lidé. |
| Střep zvonu | „Chci vědět, kdo jsem byl.“ | Pravda | Zjistit, odkud hrdina přišel a kdo platí za jeho návraty. Finále: ráno, kdy zvon nezazvoní. |

Přání určuje **konec hry**, ne povolání. Kovář může toužit po slávě a rytíř po penězích. Věc zůstane hrdinovi navždy a jako jediná s ním přechází i přes smrt.

Kvíčala na chycenou věc odpoví:

| Věc | Kvíčala |
|---|---|
| Zlomený jílec | Jílec bez čepele. Půlku práce máš. Tu lehčí. |
| Klíč bez zámku | Klíč. Teď k němu najít dveře. A dům. A souseda, co nekrade. |
| Ručně kovaný hřebík | Hřebík? Celý město drží na hřebících a nikdo neví, kdo je koval. |
| Ohlazený groš | Groš. Takhle začal každej boháč, co znám. Neznám žádnýho. |
| Cinknutá kostka | Ta kostka je cinknutá. Vidíš? Už ti to jde. |
| Střep zvonu | Střep zvonu. S tím opatrně. Ráno občas zvoní, i když nefouká. |

> `ulicka.smer`  
> **Kvíčala:** Hlad? Za rohem je Ohrada. Dávaj tam groše za to, že tě zmlátěj.  
> **Kvíčala:** Když zmlátíš ty je, dávaj víc.
>
> - „Proč mi pomáháš?“ → `ulicka.proc`
> - „Jdu tam.“ → `@odchod_do_ohrady`

> `ulicka.proc`  
> **Kvíčala:** Protože jestli to nepřežiješ, chci ty boty.

**Cestou k Ohradě** (asi 10 s chůze) hráč něco potká, aby to nebyla prázdná chodba: kočka uhne na parapet, z okna někdo vylije kýbl (dá se mu uhnout) a dva chlapi u rohu se baví: „Zvon zas někoho odnes.“ „Po svejch?“ „V dece.“

## Scéna 3: Brána Ohrady

**Místo:** dřevěný plot z nestejných kůlů, za ním hluk a prach. Důra sedí na převráceném sudu ve vratech.

> `brana.dura`  
> **Důra:** Pro žebráky zavřeno. Pro blázny otevřeno. Co jsi?
>
> - „Blázen.“ → `brana.blazen`
> - „Potřebuju groše.“ → `brana.grose`
> - „[Vzpomínka] Důro, tohle už známe.“ → `brana.vzpominka` *(jen po návratu)*

> `brana.blazen`  
> **Důra:** Aspoň upřímnej. Pojď.

> `brana.grose`  
> **Důra:** Šest za první zápas. Deset za druhej. Lavice zdarma.

Důra si všimne věci ze strouhy (řekne jen řádek podle přání):

| Věc | Důra |
|---|---|
| Zlomený jílec | S tím jílcem na mě nemávej, ještě se zraníš. |
| Klíč bez zámku | Klíč na krku? Tady se nezamyká. Není co. |
| Ručně kovaný hřebík | Hezkej hřebík. Kdo ho koval, měl trpělivost. Ty ji máš? |
| Ohlazený groš | Jeden groš? Schovej ho. Tady se krade i míň. |
| Cinknutá kostka | Kostka. Další, co přišel vyhrát. Lavice je tamhle. |
| Střep zvonu | Kde jsi vzal ten střep? …Ne. Radši nechci vědět. |

> `brana.umis`  
> **Důra:** Umíš se rvát, nebo ti to mám ukázat?
>
> - „Ukaž mi to.“ → `@tutorial`
> - „Umím.“ → `brana.preskocit`

> `brana.preskocit`  
> **Důra:** To říkali všichni na tý lavici.

**Přeskočení:** volba „Umím.“ vede rovnou na Jíru. Uvnitř tutorialu jde kdykoli odejít tím, že hráč **projde kolem Starosty dál do kruhu**. Přeskočení nic nebere, XP dostane hráč stejně.

## Scéna 4: Tutorial se Starostou

**Místo:** okraj Ohrady. Starosta je slaměný panák s řetězem z bramborové slupky.

> `tut.start`  
> **Důra:** Tohle je Starosta. Mlátíme ho od voleb.

| Krok | Učí | Úkol | Když se nedaří | Když se povede |
|---|---|---|---|---|
| 1 | pohyb a skok | Přeskoč lavici s ležícími a vylez na kůl. | Přes ně, ne po nich! | Vidíš, nohy fungujou. |
| 2 | lehký útok | Zasaž Starostu celou řadou tří úderů. | Tři rány. Napočítat do tří umíš? | To cítil až v rozpočtu. |
| 3 | úskok | Důra hodí 3 řepy, úskokem projdi aspoň skrz 2. | Skrz ni, ne od ní! | Večeře zachráněna. |
| 4 | kryt | Vykryj 2 řepy. Kryt na poslední chvíli řepu odrazí. | Ruce nahoru, řepa letí. | Tu poslední jsi jí vrátil. Hezký. |
| 5 | těžký útok | Podrž útok a prolom Starostovi štít z prken. | Podrž. Podrž! …A pusť. | Nový prkna platíš ty. |

Hráč nemůže umřít, řepa bere 0 HP. Po dvou neúspěších Důra pohyb předvede. Nápověda kláves je vyrytá do dřeva u plotu.

> `tut.konec`  
> **Důra:** Neumřel jsi. Na dopoledne slušný.  
> **Důra:** Jíro! Vstávej, máš práci.

---

## Scéna 5 až 8: Ohrada

**Místo:** 40 × 17 dlaždic, kruh široký 30 dlaždic. Po stranách tři kůly různé výšky (2, 3 a 4 dlaždice), na které jde vyskočit. Uprostřed nahoře visí na trámu **prasklý zvon**. Vlevo koryto s vodou, za plotem 8 až 12 diváků.

**Diváci jsou ukazatel nálady.** Reagují na poslední vteřiny: přesný kryt „Óó“, tři zásahy v řadě tleskání, stání bokem déle než 6 s bučení a letící řepa (0 poškození).

### Pravidlo dvou proher

- **Jíra a Vrána bijí do dechu.** Prohra znamená KO: hrdina se probudí u koryta s plným zdravím, denní doba se posune a souboj jde hned opakovat. **Návrat po smrti se nespotřebuje.**
- **Zvon bije naostro.** Prohra je smrt a návrat na začátek dne.

Důvod: na Normal jsou jen tři návraty na celou hru. Nesmí je sežrat výuka.

### Hrdina: výchozí čísla

| Co | Hodnota |
|---|---|
| Zdraví | 100 |
| Výdrž | žádná; útoky a úskoky nic nestojí, jen kryt má zásobu, která se dá prolomit |
| Lehký útok | řada 8 + 8 + 14 za 1 s |
| Těžký útok | 24, nabití 0,5 s, prolomí kryt |
| Úskok | 0,3 s, z toho 0,2 s nezranitelný |
| Kryt | sníží poškození o 70 % |
| Přesný kryt | okno 0,12 s, žádné poškození, soupeř omráčen 0,8 s |

Přesné časy pohybů hrdiny určuje jádro (`core/data/moves.js`). Tohle je cíl, ke kterému se ladí.

### Souboj 1: Jíra Špalek

**Jíra Špalek**: 140 HP, pomalý. Učí: počkat a trestat. Prohra: **KO**.

| Útok | Telegraf | Poškození | Zotavení | Obrana | Poznámka |
|---|---|---|---|---|---|
| Lopata | 0,65 s | 14 | 0,7 s | úskok, kryt | Široký hák. Rameno klesne na začátku telegrafu. |
| Beran | 0,8 s | 20 | 1,1 s | skok, úskok skrz | Rozběh hlavou napřed. Když mine, narazí do plotu: 1.5 s omráčen. |
| Objetí | 0,55 s | 10 | 0,8 s | úskok | Nejde krýt. Trestá stání na místě s krytem. |

Rytmus: Jíra udělá jeden útok, pak 0,8 až 1,2 s vydechuje. Pod 40 % zdraví dává Lopatu a Berana hned za sebou. Omlouvá se i během souboje („Pardon!“).

> `jira.pred`  
> **Jíra:** Já jsem Jíra. Promiň předem.  
> **Důra:** Do dechu! Kdo leží, prohrál. Kdo kouše, platí.

> `jira.vyhra`  
> **Jíra:** Dobrý. Vážně dobrý. Můžu si lehnout?  
> **Důra:** Šest grošů. Koryto je tamhle, umyj si obličej.

> `jira.ko`  
> **Jíra:** Nespi! …Teda spi. Promiň.  
> **Důra:** Dýchá. Polejte ho a znova.

**Po výhře:** 6 grošů, 40 XP, první postup na úroveň 2 a s ním **první náznak vlohy** (viz níže).

### Koryto a Cvrčkova nabídka

Voda v korytu doplní zdraví. Hladina ukazuje odraz hrdiny s jeho skutečnými šrámy. Cvrček syčí přes plot:

> `cvrcek.nabidka`  
> **Cvrček:** Pst. Mokrej. Všichni teď sázej na tebe.  
> **Cvrček:** Lehni si Vráně a máš dvacet grošů. Nikdo se nic nedozví.
>
> - „Dobře. Lehnu si.“ → `cvrcek.ano`
> - „Vsadím na sebe.“ → `cvrcek.sazka` *(jen s groši)*
> - „Zmiz.“ → `cvrcek.ne`

> `cvrcek.ano`  
> **Cvrček:** Hlavně ať to vypadá. Aspoň třikrát ji trefit.

> `cvrcek.sazka`  
> **Cvrček:** Na sebe? To dělaj jen blbci a vítězové. Dva za jeden.

> `cvrcek.ne`  
> **Cvrček:** Čestnej. Ty umíraj mladý.

| Volba | Co se stane |
|---|---|
| Lehnu si | Pro splnění musí Vránu aspoň 3× trefit a pak prohrát. Dostane 20 grošů, 0 XP a přezdívku Ležák. |
| Slíbí a vyhraje | Normální odměna, Vrána si ho váží, Cvrček si to pamatuje jako dluh. |
| Vsadím na sebe | Nejvýš 10 grošů. Výhra vrátí vklad a dvojnásobek k tomu. Prohra bere vklad. |
| Zmiz | Nic. Jen o tom bude Cvrček vyprávět. |

### Souboj 2: Vrána

**Vrána**: 170 HP, rychlá. Učí: skok, vzduch, přesný kryt. Prohra: **KO**.

| Útok | Telegraf | Poškození | Zotavení | Obrana | Poznámka |
|---|---|---|---|---|---|
| Klovnutí | 0,38 s | 8 | 0,35 s | kryt | Dvě rány po sobě, druhá 0.25 s po první. |
| Slet | 0,6 s | 14 | 0,8 s | úskok, zásah ve vzduchu | Hvízdne, vyskočí na kůl a slétne. Zásah ve vzduchu ji shodí: 1.6 s na zemi. |
| Finta | 0,4 s | 10 | 0,5 s | čekat | Od 50 % HP. Naznačí Klovnutí, odskočí a udeří o 0.3 s později. |

Rytmus: Vrána se drží dál a skáče mezi kůly. Do 50 % střídá Klovnutí a Slet, pod 50 % přidá Fintu. Hvízdnutí před Sletem je vždy stejné, takže jde poznat jen po sluchu.

> `vrana.pred`  
> **Vrána:** Na Jíru stačí počkat. Na mě čekat nestihneš.

> `vrana.vyhra`  
> **Vrána:** Au. Kde ses tohle naučil?  
> **Hrdina:** Nevím.  
> **Vrána:** To je nejhorší odpověď, co jsem slyšela. Protože ti ji věřím.  
> **Důra:** Deset. A radši běž, než přijde on.

> `vrana.ko`  
> **Vrána:** Vstávej, Mokrej. Ještě jsem se nezahřála.

> `vrana.lehl`  
> **Vrána:** Ty jsi upad. Já tě netrefila.  
> **Cvrček:** Dvacet, jak jsme řekli. Neznáme se.

> `vrana.podraz`  
> **Cvrček:** My měli dohodu!  
> **Vrána:** Měl jsi ležet. Jsem ráda, že neležíš.

### Boss: Vavřinec Zvon

Soumrak, diváci ztichnou, vrata vržou. Zvon jde pomalu přes celý kruh a srdce za ním ryje do prachu rýhu, která na zemi zůstane.

> `zvon.pred`  
> **Zvon:** Dva moji za jeden den. Víš, co mě to stojí? *(běžně)*  
> **Zvon:** V mojí ohradě se podvádí jenom se mnou. *(když si lehl Vráně)*  
> **Důra:** Vavřinci, je to kluk z louže. Nech ho jít.  
> **Zvon:** Oni bijou do dechu. Já biju, dokud to zvoní.  
> **Zvon:** Vrata jsou ještě otevřený. Naposled.
>
> - „Zavři je.“ → `zvon.boj`
> - „Ještě ne.“ → `zvon.pockej`
> - „[Vzpomínka] Už jsi mě jednou zabil.“ → `zvon.vzpominka` *(když už ho Zvon zabil)*

> `zvon.boj`  
> **Zvon:** Tak poslouchej.

> `zvon.pockej`  
> **Zvon:** Slunce zapadá. Já počkám, ono ne.

> `zvon.vzpominka`  
> **Zvon:** …Co jsi to řek?  
> **Hrdina:** Napřáhneš se doprava. A srdce ti uvízne v zemi.  
> **Zvon:** Zavři ty vrata, Důro. Hned.
>
> Efekt: první 3 útoky bosse mají telegraf +0.15 s.

Volba „Ještě ne.“ souboj odloží. Hráč může dál chodit po Ohradě a k Zvonovi se vrátit. Část bez něj ale nekončí.

**Vavřinec Zvon**: 420 HP, střední. Učí: vše dohromady. Prohra: **SMRT**.

| Útok | Telegraf | Poškození | Zotavení | Obrana | Poznámka |
|---|---|---|---|---|---|
| Srdce shora | 0,7 s | 26 | 1,3 s | úskok | Srdce uvízne v zemi: hlavní okno pro útok. Pod prasklým zvonem ho strhne na sebe: 2.5 s omráčen, 1x za fázi. |
| Rozmach | 0,55 s | 20 | 0,7 s | skok, kryt | Nízký švih přes celou šířku před sebou. |
| Kopanec | 0,4 s | 12 | 0,45 s | úskok, kryt | Trestá nalepení na bosse, odhodí o 48 px. |
| Úder na zvon | 0,9 s | 18 | 0,9 s | skok | Jen fáze 2. Udeří do zvonu, vlna běží po zemi oběma směry (260 px/s). |
| Řetěz | 0,6 s | 16 | 1,0 s | úskok skrz | Jen fáze 2. Točí srdcem na řetězu 2 otáčky a jde vpřed. |

- **Fáze 1 (100 až 50 %)**: Srdce shora, Rozmach, Kopanec. Vždy nejvýš dva útoky po sobě.
- **Přechod**: Zvon udeří do prasklého zvonu a řekne: „Slyšíš to? To jsi ty.“ (`zvon.faze2`)
- **Fáze 2 (pod 50 %)**: přidá Úder na zvon a Řetěz, pauzy se zkrátí o 20 %.
- **Skrytá možnost**: když ho hráč při Srdci shora naláká pod prasklý zvon, zvon se utrhne z háku, dopadne na něj a Zvon je 2,5 s omráčen. Diváci to napovídají pohledem nahoru. Právě tohle má hráč odhalit po první smrti.

> `zvon.porazka`  
> **Zvon:** Nebil jsem se s tebou. Bil jsem se s dluhem.  
> **Zvon:** Tři sta grošů Domu Sedmi. Kdo v Ohradě padne, ten platí.  
> **Dav:** Mokrej! Mokrej! Mokrej!
>
> - „Vstaň. Zejtra otvíráš.“ → `zvon.usetrit`
> - „Ohrada je teď moje.“ → `zvon.prevzit`
> - „Kde máš peníze?“ → `zvon.okrast`

> `zvon.usetrit`  
> **Zvon:** Ty nejsi odsud. Tady se ruka nepodává.

> `zvon.prevzit`  
> **Zvon:** I s dluhem? Tak ber. Klíč je v botě.  
> **Důra:** Takže pane majiteli. Teče nám střecha.

> `zvon.okrast`  
> **Zvon:** Pod korytem. Šedesát. Na splátku to nestačilo.  
> **Důra:** A já ti držela vrata.

| Volba | Hned | Dál ve hře |
|---|---|---|
| Vstaň | Zvon jako učitel, Ohrada na hrdinovu stranu | Bojovník a žoldnéř mají lehčí začátek |
| Ohrada je moje | první majetek a s ním dluh 300 grošů | cesta majitele, vymahači z Domu Sedmi |
| Kde máš peníze | 60 grošů | Zvon se stane nepřítelem, Podbrodí si všimne |

> `zvon.hacek`  
> **Zvon:** Počkej. Ráno, než zazvoní. Taky ho slyšíš dřív, že jo?

**Konec části:** noc, hrdina odchází a dav na něj volá přezdívkou, kterou si vysloužil. Obraz zčerná a zazní ranní zvon.

### Přezdívka

Platí první splněný řádek:

| Podmínka | Přezdívka |
|---|---|
| lehl si Vráně | Ležák |
| převzal Ohradu | Pan Louže |
| porazil Zvona pádem prasklého zvonu | Zvoník |
| porazil Zvona bez jediného zásahu | Suchej |
| jinak | Mokrej |

---

## Smrt a návrat

1. Rána, zvuk se utopí, jeden úder zvonu.
2. Obraz se **odehraje pozpátku**: diváci couvají, slunce klesá zpět k ránu, déšť padá nahoru. Nejvýš 4 s, od druhé smrti jde přeskočit.
3. Hrdina sedí v louži. Na zápěstí má **tři tmavé kroužky** a jeden právě praskl.

> `smrt.prvni`  
> **Hrdina (v duchu):** Umřel jsem.  
> **Hrdina (v duchu):** …Umřel jsem?

> `smrt.dalsi`  
> **Hrdina (v duchu):** Znova.

> `smrt.posledni`  
> **Hrdina (v duchu):** Zvon nezvoní.

- **Normal:** 3 návraty za celou hru. Čtvrtá smrt smaže uložení.
- **Easy:** návraty bez omezení, dokud hrdinovi není 30 let. Potom zbývají poslední 3 návraty a další smrt smaže uložení. Smrti před třicítkou se do nich nepočítají. Na první část to nemá vliv.

| Vrátí se na ráno | Zůstane hrdinovi |
|---|---|
| zdraví, úroveň, XP, groše, věci | věc ze strouhy a přání |
| vztahy a řeči ve městě | odhalené vlohy (hrdina už o nich ví) |
| kdo byl poražen | volby [Vzpomínka] v dialozích |

> `ulicka.navrat`  
> **Hrdina (v duchu):** Stejný déšť. Stejná louže.  
> **Kvíčala:** Dýcháš. Škoda, ty boty by mi…
>
> - „…seděly. Já vím.“ → `ulicka.navrat_vim`
> - „Umřel jsem.“ → `ulicka.navrat_umrel`
> - „(jít rovnou)“ → `@odchod_do_ohrady`

> `ulicka.navrat_vim`  
> **Kvíčala:** …Já to řekla nahlas?

> `ulicka.navrat_umrel`  
> **Kvíčala:** To se ti zdálo. Mrtví tolik nekapou.  
> **Kvíčala:** A co to máš v ruce? To tu včera neplavalo.

> `brana.vzpominka`  
> **Důra:** Neznám tě. A jméno jsem ti neřekla.  
> **Hrdina (v duchu):** Vím, jak se bijou. Můžu to zkrátit.
>
> - „Pustíš mě na Jíru.“ → `brana.zkratka_jira`
> - „Chci rovnou Zvona.“ → `brana.zkratka_zvon` *(jen když už to jednou došlo až k Zvonovi)*
> - „Ukaž mi to znova.“ → `@tutorial`

> `brana.zkratka_jira`  
> **Důra:** I jeho jméno znáš. Fajn, to mě zajímá.

> `brana.zkratka_zvon`  
> **Důra:** Bez dvou výher k němu nikdo nesmí.  
> **Hrdina:** Jíra klesá v rameni. Vrána si před skokem hvízdne.  
> **Důra:** …Vrata zavřu za tebou.

**Zkratka k Zvonovi** je skutečná volba: ušetří čas, ale hrdina přijde o XP i groše z obou soubojů a jde na bosse na úrovni 1. Dostupná je, jen když v některém dřívějším pokusu porazil Jíru a s Vránou skončil (vyhrál, nebo si lehl).

## Úrovně a první náznak vlohy

XP na další úroveň: `round(40 × úroveň^1,6)`, tedy 40, 121, 232, 368, 525…

| Průchod | Po Jírovi | Po Vráně | Po Zvonovi |
|---|---|---|---|
| obě výhry | úroveň 2 | úroveň 2 | úroveň 3 |
| dohoda s Cvrčkem | úroveň 2 | úroveň 2 | úroveň 3 |
| zkratka přes vzpomínku | – | – | úroveň 2 |

Postup přidá 10 zdraví a 4 % poškození a doplní zdraví. Hra při založení náhodně vybere jednu ze čtyř vloh. **Účinkuje od začátku, ale hráč to neví.** Na úrovni 2 dostane jen větu, na úrovni 3 jméno.

| Vloha | Co dělá | Věta na úrovni 2 |
|---|---|---|
| Tvrdá kost | kryt snižuje poškození o 80 % místo 70 % | „Ta rána měla bolet víc.“ |
| Rychlá krev | nezranitelnost v úskoku trvá o 30 % déle | „Nohy se hnuly dřív než hlava.“ |
| Těžká ruka | těžký útok +25 % | „Pěst zní, jako by byla z něčeho jiného.“ |
| Čtení těla | telegrafy nepřátel zazáří o 0.1 s dřív | „Viděl jsem to, než se to stalo.“ |

Požehnání se v této části neobjeví, přijde nejdřív na úrovni 5.

---

## Co z toho plyne pro ostatní části

- **Jádro:** stavy KO a SMRT zvlášť, denní doba jako číslo 0 až 1, snímek stavu na začátku dne, interakce podržením, předmět plovoucí proudem, plošiny na kůlech, utržení prasklého zvonu.
- **Grafika:** 7 postav z tabulky, Starosta, šest věcí ze strouhy čitelných v 16×16, ulička v dešti, Ohrada ve čtyřech světlech (dopoledne, poledne, odpoledne, soumrak), rýha v prachu.
- **UI:** kroužky na zápěstí místo počítadla životů, myšlenky nad hrdinou, klávesy vyryté do dřeva. Repliky mají nejvýš 66 znaků, volby 35. Písmo potřebuje celou českou diakritiku, „…“ a hranaté závorky.
- **Zvuk:** ranní zvon, hvízdnutí Vrány před Sletem, tažení srdce po zemi, zvuk přetáčení při návratu, diváci ve třech náladách, déšť slábnoucí během dopoledne.

## Hotovo je to, když

- [ ] nový hráč dojde z louže ke konci do 15 minut bez vysvětlování
- [ ] přeskočení tutorialu vede do souboje s Jírou do 5 s
- [ ] prohra s Jírou nebo Vránou nikdy nespotřebuje návrat
- [ ] po smrti u Zvona začíná stejný den a Kvíčala řekne stejnou větu
- [ ] každá ze tří voleb po Zvonovi změní aspoň jednu repliku a přezdívku či majetek
- [ ] čtvrtá smrt na Normal smaže uložení
