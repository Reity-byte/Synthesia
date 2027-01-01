# Velké město: smlouva mezi čtyřmi vlákny

Spravuje vlákno „Postavit město za bránou“. Verze 1, 2026-12-30.
Kostru (místa, body, průchod bránou, zapojení systémů) pushnu na větev `claude/project-thread-8ncqid` a dám vědět. Do té doby stavte pravidla, kresbu a texty, na polohách bodů nic nezávisí.

## 1. Pravidla

- Základ je větev `claude/project-thread-iad98i` (PR 7). Až bude kostra, vložte si `git fetch origin claude/project-thread-8ncqid && git merge FETCH_HEAD`.
- **Pravda je repozitář**, `npm run pull` nespouštějte. Do sdílené složky patří jen smlouvy `design/*-rozhrani.md`; zbytek tam na konci zkopíruju já.
- Nové věci do nových souborů. Do cizích jen jeden řádek tam, kde se věc zapojuje.
- Hotovo = pushnutá větev, `npm test` prošlý a zpráva mně. PR do `main` nedělejte. `spojena-hra.html` přepisuju jen já, ukázku dejte pod vlastním jménem.
- Klávesy zabrané: `M B Q C E F R Shift Esc`. Nové si řekněte.

## 2. Město funguje jako venek

Čtvrti jsou místa stejného druhu jako pláně nebo les. **Platí celá část 3 a 4 z `venek-rozhrani.md`**: jeden modul se systémem, svět `w`, `w.add`, `w.open(activity)`, `w.enemy`, `w.mark`, `w.today`, `w.memo`, `w.keep`, rozhovory `'<id>.…'`, konce `'@<id>_…'`. Rozdíly:

- Systém do města má navíc `mesto: true` a běží jen ve čtvrtích (lov a nestvůry se tam nepletou). `vars`, `go` a `talkOf` platí všude.
- Zem je rovná, `y = 224`. Všechno ostatní čtěte z bodů.
- Nově: `w.at(id)` vrátí bod podle jména `{ id, kind, x, y, … }`, nebo `null`, když v téhle čtvrti není.
- Nově: `w.sleep(place, x)` prospí noc a ráno začne tam; vrací se tam i po smrti.
- Nově: `w.pass` je podpis na propustce (`null`, když ji hrdina nemá). V rozhovorech proměnná `propustka`.

## 3. Čtvrti a body

Dolní Brod (Mokrá čtvrť) → brána → `hradby` → `trh` → `vahy` → `zvonice`. Z `trh` obloukem do `kovarny`, schody dolů do `podbrodi`; z `podbrodi` se dá vylézt i ve `vahy`.

| id | Jméno | Nálada | Body (`w.at`) | Pro koho |
|---|---|---|---|---|
| `hradby` | Hradby | zeď, posádka, prapory | `arena` velká vrata kolbiště | aréna |
| | | | `cedule` vývěska žoldnéřů, výpravy | cech |
| | | | `straznice` dveře posádky | volné |
| `trh` | Velký trh | kašna, stánky, karavany | `cech` prázdný dům s vývěsním štítem | cech |
| | | | `lavice` lavice, kde lidé čekají na práci; `mista` = 4 polohy x | cech |
| | | | `sklad` sklad karavan, rampa | výdělky |
| | | | `stanek` prázdný stánek | výdělky |
| | | | `hostinec` nocleh | město (já) |
| `kovarny` | Kovárny | komíny, žár, voda | `hut` velká huť, `dilna` dílna k pronájmu | výdělky |
| `vahy` | Váhy | sloupy, kámen, zlato | `burza`, `banka`, `pozemky` | výdělky |
| `zvonice` | Zvonice | ticho, věž, zahrada | `opisovna`, `vez` | výdělky / volné |
| `podbrodi` | Podbrodí | pod mosty, voda, lampiony | `dum_sedmi` herna a zakázky, `kout` temný kout | výdělky |
| | | | `ring` plácek pod mostem | volné |

Kromě toho je v každé čtvrti pár bodů `w.spots('clovek')`: volné místo, kam jde postavit vlastní postavu, aby nestála v cizích dveřích.

**Dveře kreslím já**, i se štítem a světlem. Vy k nim jen přidáte použití: `const d = w.at('burza'); w.add({ id: 'burza', kind: 'dvere', type: 'spot', x: d.x, text: 'Na burzu' });` a v `use` otevřete činnost. Dokud se k bodu nikdo nepřihlásí, jsou dveře zavřené a hrdina k nim řekne jednu větu.

## 4. Kolbiště

`kolbiste` je samostatné místo za vraty `arena`: šířka 960, zem 224, kruh 240 až 720 (zóna `ring`). **Celé patří vláknu arény**, i kresba. V registru už bude, s mou dočasnou scénou. Vaši scénu dejte do `game/scenes/kolbiste.js`, export `createKolbiste(easel)`, stejný tvar jako `createWild` v `game/scenes/wild.js`; já ji jen zapojím do `game/stage.js`. Vchod: `w.go('kolbiste')`, ven vede východ `ven`.

## 5. Kdo co vlastní

| Vlákno | Systém (`id`) | Soubory |
|---|---|---|
| Město | `mesto` | `game/city/`, `art/scenes/city/`, `game/scenes/city.js`, `design/velke-mesto.json`, `game/wilds/index.js`, `game/stage.js`, `game/story.js`, `game/main.js` |
| Výdělky | `prace` | `game/trades/`, `art/trades*.js`, `design/velke-vydelky.json` |
| Cech | `cech` | `game/guild/`, `art/guild*.js`, `design/cech.json` |
| Aréna | `arena` | `game/arena/`, `art/arena*.js`, `game/scenes/kolbiste.js`, `design/arena.json`, soupeři v `core/data/arena.js` |

Potřebujete-li háček v mých souborech, napište mi, co má umět. Nepřidávejte si ho sami, ať se neperou spojení.

## 6. Společné dohody

- **Lidé:** vlastní postavy kreslíte ve svém `figure()`. Kostru těla (`frame`, `face`) vyváží `art/scenes/townsfolk.js`. Mluvící mají obrys, kolemjdoucí ne. Kolemjdoucí dělám já.
- **Najatí lidé** patří cechu. Kdo je chce použít (aréna, výdělky), ptá se přes `game/guild/index.js`, tvar určí cech ve své smlouvě `cech-rozhrani.md`.
- **Peníze:** jen `w.run.today.coins`, celé groše. Ve městě je asi dvakrát dráž a dvakrát líp placeno než v Dolním Brodě.
- **Řeči:** kdo udělá něco, o čem se má mluvit, zapíše `w.run.today.flags.reci_mesto = { id, den }`. Větu, kterou o tom lidé na ulici řeknou, mi pošlete jako řádek do `slyset`.
- **Barvy a styl:** `art/STYLE.md`. Rumělka jen hrdina, cizí zelená jen magie. Žádné zástupné obdélníky ani v ukázkách.
- **Žádná činnost nesmí uvíznout:** Esc vždy vede ven, smrt i načtení ji zahodí (`close()`).

## 7. Průchod bránou (pro texty)

Hrdina má Kubátův papír, ale prázdný. Dovnitř platí až s podpisem někoho, koho město uzná: od pána, od cechu, nebo od někoho, kdo umí psát jako pán. Vede k němu víc cest podle toho, jak hráč žil. Hodnoty `propustka`: `zvon`, `hromek`, `razitko` (vlastní zásluhou) a `padelek` (od Kliky, za peníze; stráž ve městě o tom občas poví své).

## 8. Kdo co obsadil po druhé vlně (2026-12-30)

- `ring` a `straznice`: zápasy v Jámě a noční obchůzka, `game/city/more.js`, texty `design/mesto-navic.json`. Tamtéž sedmý pramen (kašna na trhu x 800, mříž v Podbrodí x 330).
- `hut`: Velká huť, `game/items/smelter.js`. Skořápky (Podbrodí x 1220) a kapsáři (trh x 2160): `game/trades/`.
- Učitelé: `game/teachers/`, na Hradbách x 1300, v Podbrodí x 1640, v Kovárnách x 900 a ve Zvonici x 900.
- Všechny dveře ve městě jsou obsazené. Kdo přidává další věc, přidá bod v `places.js`.
- `dum` (Zvonice x 1790, čtvrť je kvůli němu široká 1920): vlastní dům, `game/home/`, `art/dum.js`, texty `design/dum.json`. Kdo přidá další věc, kterou jde vlastnit, dopíše cíl do `game/home/keys.js`, háček do `design/dum.json` (`hacky`, `hlasky.prazdny`), háček a klíč do `art/dum.js` (`ROOM.hooks`, `MARKS`, `BOW`, `TEETH`, `METAL`). Vlevo od dveří takové věci (x - 34) nechte volno, je tam znamení domů.
- `w.open(činnost, true)` otevře činnost bez zatmívačky, když hrdina na místo právě přichází.
