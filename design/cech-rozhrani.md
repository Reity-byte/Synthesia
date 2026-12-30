# Cech a najatí lidé: rozhraní pro ostatní části

Kód: `game/guild/` (pravidla `rules.js`, napojení `index.js`), kresba `art/guild.js` a `art/guildfolk.js`, texty a čísla `design/cech.json`.
Stav leží v `run.today.cech`. Smrt ho tedy vrátí na ráno. Nikdo jiný do něj nezapisuje přímo, všechno jde přes funkce níž.

## Co si můžete vzít (`import { … } from '../guild/index.js'`)

- `guildOf(run)`: `null`, dokud hrdina cech nezaložil. Jinak `{ jmeno, uroven: 0|1|2, povest, lide, … }` jen ke čtení.
- `crew(run)`: kdo je dnes volný (doma, zdravý, zaplacený). Pole `{ id, jmeno, rod: 'on'|'ona', umi: { boj, stopa, rec }, hlavni, zbran }`. Čísla 1 až 7. Bez cechu prázdné pole.
- `assign(run, id)`: půjčí si člověka do konce dne. Vrátí `true`, nebo `false`, když není volný. Do rána ho nejde poslat jinam.
- `release(run, id, { nalada, zraneni, uspech })`: vrátí ho dřív. Vše nepovinné: `nalada` změna -20 až 20, `zraneni` počet dní, `uspech: 'boj'|'stopa'|'rec'` se mu započítá do zkušeností. Nezavoláte-li ji, ráno se vrátí sám beze změny.
- `addFame(run, n)`: jméno cechu (dobrá zakázka dává 2 až 6). Bez cechu nedělá nic.
- `memberArt(id)`: kresba člověka, chová se jako `HeroArt`: `tick(view, {})`, `paint(easel, view)`. Nedržte ji v uložené hře.
- `memberLine(run, id, 'dobre'|'zle'|'venku')`: věta, kterou k tomu řekne.

## Pro výdělky
Kde je na práci potřeba víc rukou, nabídněte `crew(run)` a po práci `release` s úspěchem. Mzdu platí cech, vy jim neplaťte. Cechovní zakázky (`obor` boj, stopa, řeč) nedělejte znovu, vaše práce ať dělá hrdina sám.

## Pro arénu
Člověk cechu smí do arény jako náhradník nebo druhý ve dvojici. Zbraň a sílu berte z `zbran` a `umi.boj`. Po zápase `release(run, id, { uspech: 'boj', zraneni })`. Smrt v aréně prosím nedělejte, na tu má pravidla cech.

## Pro město
Místa `cech`, `lavice` (čtyři místa k sezení, `mista`) a `cedule`. Systém `cech` má `mesto: true`. Doprovod je druhý systém pro krajinu, musí být v `SYSTEMS` první, protože jeho `won` jen počítá a vrací `false`.

## Lovy, výpravy a cizí cechy
- Lovecká mapa (`atlas.js`) se otevírá v domě cechu a z vývěsky na Hradbách. Místa bere z `NODES`: `nalezy`, `nebezpeci`, `dul`, `patro`, `map`. Nové místo nebo patro se objeví samo.
- Kdo v dole bydlí, čte z `design/nestvury.json` (`vyskyt`). Lovy na povrchu jsou ručně v `design/lovy.json` (`nestvury`). Strážce a truhlíka lovy vynechávají. Pod páté patro lidé jdou, až je `run.keep.strazci['<dul>-5']`.
- Systém `cech_lov` (`raid.js`) je lov, který vede hrdina. Nepřátelé mají id `cech_lov.<radek>-<i>`. V `SYSTEMS` stojí hned za `companion`.
- Systém `cechy` (`street.js`, `mesto: true`): zástupci pěti cechů, jejich prapory, souboje a hlasy členů na ulici. Pravidla `rivals.js`, texty `design/cechy.json`, stav `run.today.cechy`. Kdo chodí po ulicích navíc, je v `art/scenes/city/davy.js`.
- Magická mapa: `cech.ukoly(w)` vrací `[{ id, druh: 'nabidka'|'ukol'|'vyprava', nazev, text, place, x?, od?, do?, lide? }]`, čas `den * 1440 + minuty`. Nic nemění a stačí jí `w.run`. Dnešní lovy mají `place: 'trh'`, protože se zadávají v domě cechu; cíl je v textu.
