# Synthesia

Plošinovka v čistém JavaScriptu o žebrákovi bez paměti, který se po smrti vrací na ráno téhož dne. „Beze jména“ je zatím jen pracovní název ve hře.

Hotová je první část: mokrá ulička s volbou přání, Ohrada s výcvikem (jde přeskočit), souboje s Jírou a Vránou a boss Zvon.
V městské části jde v Ohradě u Zvonova domu cvičit: kláda přidává svaly, hrazda výšku. Hrdina se změní ráno po výcviku (`game/work/training.js`, čísla v `design/vycvik.json`).

Po výhře nad Zvonem občas přijde Důra se vzkazem, že v Ohradě někdo hrdinu vyzývá (`game/challenge.js`, texty a časování `design/vyzvy.json`).

## Spuštění

```
npm start                    # místní server, pak otevři vypsanou adresu
npm install && npm run build # jeden soubor dist/index.html, jde otevřít dvojklikem
npm test
```

## Ovládání

| Co | Klávesy |
|---|---|
| pohyb, skok | A D nebo šipky, mezerník |
| rychlý úder | levé tlačítko myši (nebo J) |
| těžký úder, podržením se nabije | stisk kolečka nebo R (nebo K) |
| kryt, na poslední chvíli odražení | pravé tlačítko nebo F (nebo L) |
| úhyb (s darem Bouřlivé nohy po podržení běh) | Shift |
| kouzlo, až se ho hrdina naučí | C (podržet: celé slovo) |
| promluvit, použít | E (v souboji bude léčit, zatím nedělá nic) |
| mapa, výběr cíle (papír dá Kubát u brány) | M |
| batoh | B |
| kniha vysvětlivek | H |
| pauza: kdo jsem, batoh, co dál, ovládání | Esc |

`Q` vymění zbraň, když nějaká je v batohu. Každá má jiný těžký útok.

Funguje i gamepad.

Co dělat dál, ukazuje v pauze červená nit s uzly. Řádky a jejich podmínky jsou v `design/co-dal.json`, vybírá je `game/aims.js`.

Kniha vysvětlivek (`game/book.js`, kreslí ji `ui/src/book.js`) si suroviny, výrobu, soupeře, lov, místa a cech čte z jejich dat, takže nová věc se v ní objeví sama. Popisy navíc (kde soupeř žije, jak na něj, co je kde v místě) jsou v `design/kniha.json` podle id.

Všechny zkušenosti násobí `xp.nasobek` v `design/prvni-cast.json`.

## Co kde je

| Složka | Obsah |
|---|---|
| `core/` | pohyb, souboj, smrt a návrat, ukládání |
| `art/` | postavy, domy, světlo, paleta |
| `ui/` | menu, rozhovory, ukazatele, pauza |
| `audio/` | zvuky a hudba, všechno počítané |
| `design/` | příběh, texty a čísla první části |
| `game/` | spojení všeho dohromady: `main.js` smyčka a události, `story.js` průběh, `stage.js` kreslení světa, `town-life.js` život městečka, `work/` práce a výdělky, `items/` kování a batoh, `wilds/` krajina za městem, mapa a systémy v ní, `city/` velké město za bránou, `trades/` výdělky v něm, `guild/` cech a najímání, `arena/` Kolbiště, `gifts/` dary hrdiny |

Prvních pět složek jsou kopie ze sdílené složky projektu. Neupravují se tady, nové verze stáhne `npm run pull` (nebo `node tools/pull.mjs art ui`).

`node tools/build.mjs zbrane` složí `dist/zbrane.html`, zkušebnu všech zbraní, vzácností a aur (`game/trial.js`).

Dary (`design/dary.json`): `gifts/index.js` rozhoduje, kdy se probudí a jak rostou, `gifts/deeds.js` co dělají v boji, `gifts/waking.js` je ohlásí a vyslyšeného nechá vybrat. `node tools/build.mjs dary` složí zkušebnu darů.

`index.html#ladit` zpřístupní v konzoli objekt `hra`.
