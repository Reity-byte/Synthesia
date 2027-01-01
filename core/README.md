# Jádro hry: pohyb, souboj, smrt a návrat

Čistý JavaScript (ES moduly), Canvas 2D, žádné závislosti. Tahle složka řeší chování, ne vzhled.
Grafika, UI a zvuk se připojují přes tři rozhraní níže a **nemusí měnit nic v `src/`**.

## Spuštění

```
npx http-server isekai/core     # moduly nejdou otevřít přímo z disku (file://)
cd isekai/core && npm test       # testy bez prohlížeče
```

## Společné konvence

| Věc | Hodnota |
|---|---|
| Logické rozlišení | 480 × 270, dlaždice 16 × 16 |
| Jednotky | pixely a **sekundy** (rychlost px/s), osa y dolů |
| Pozice postavy `x, y` | střed **chodidel**, ne levý horní roh |
| Tělo hrdiny / rváče | 12 × 26 / 16 × 30 px (kolize; sprite může přesahovat) |
| `facing` | `1` vpravo, `-1` vlevo; sprity kreslete vpravo |
| Simulace | pevných 120 kroků/s, kreslení interpolované |
| Plátno | násobek 480 × 270 (celé číslo), takže kamera jede plynule a pixely zůstanou ostré |

```js
import { startGame } from './src/main.js';
const { game, renderer, bus, input } = startGame({ canvas, level });
```

`Game` (`src/game.js`) neví nic o plátně ani o DOM. Dá se spustit v Node.

---

## Ovládání (`src/input.js`)

| Akce | Myš | Klávesy | Náhradní klávesy | Gamepad (standard) |
|---|---|---|---|---|
| běh `left right`, dolů `down` | | A D, S | šipky | levá páčka, křížek |
| `jump` | | mezerník, W | šipka nahoru | A |
| `dodge` | | Shift | I | B, RT |
| `light` | levé tlačítko | | J, X | X |
| `heavy` (podržet = nabít) | kolečko (stisk) | R | K, C | Y |
| `guard` (těsně před ránou = odražení) | pravé tlačítko | F | L, V | LB, RB |
| `interact` | | E | Enter | křížek nahoru |
| `pause` | | Esc | P | Start |

**E** mimo souboj mluví a používá věci. V souboji bude později léčit (rozhodl Lucas, zatím není hotové);
`game.usable()` tam vrací `null`, takže se obojí nepotká.

---

## 1. Háčky pro grafiku

```js
renderer.sprites.set('hero', (ctx, view, frame) => { /* kresli */ });
renderer.sprites.set('brawler', ...);
renderer.drawTile = (ctx, tile, px, py, frame) => {};     // tile = položka legendy
renderer.drawBackground = (ctx, frame) => {};             // frame.camera, frame.level
renderer.drawBody = (ctx, body, frame) => {};             // řepa, vlna, zvon (viz část 7)
renderer.drawLedge = (ctx, ledge, frame) => {};           // plošiny mimo mřížku
renderer.drawProp = (ctx, prop, frame) => {};             // postel, cedule...
renderer.drawGate = (ctx, zone, frame) => {};             // zavřená vrata kolem zóny, když běží souboj
renderer.postWorld = (ctx, frame) => {};                  // nepovinné, viz níže
```

Co není zaregistrované, kreslí se šedou náhradou, takže lze měnit po kouskách.
Pro `sprites` je počátek už posunutý na chodidla a otočený podle `facing`: kreslete kolem `(0,0)`, nahoru je `-y`.
`frame = { time, dt, camera:{x,y}, level, game }`, `time` běží i při hitstopu.

**`postWorld`** (světlo): když je nastavené, svět se kreslí na malé plátno **481 × 271** v celých pixelech,
zavolá se `postWorld` a teprve výsledek se zvětší celým násobkem. Pixel navíc kryje zbytek pohybu kamery,
která tak jede dál plynule. `frame.camera` je v tomhle režimu celočíselná. UI zůstává nahoře v plném rozlišení.

### `view` postavy

| Pole | Význam |
|---|---|
| `id, kind, team` | `kind` je klíč do `sprites` |
| `x, y, vx, vy, facing, onGround` | interpolovaná pozice, rychlost |
| `anim` | název animace (tabulka níže) |
| `phase` | u útoku `startup` / `active` / `recovery`, jinak `null` |
| `progress` | 0..1 v rámci `phase`, nebo celého stavu s pevnou délkou |
| `t` | sekundy od začátku `anim` (smyčky) |
| `stride` | ujetá dráha v px; krok běhu odvozujte z ní, ne z času, a nohy nebudou klouzat |
| `flash` | 0..1, bílé bliknutí po zásahu |
| `squash` | svislé měřítko kolem 1 (odraz, dopad) |
| `telegraph` | `null`, nebo `{ kind:'normal'\|'heavy'\|'unblockable', progress }` |
| `charge` | 0..1 nabití těžkého úderu |
| `invulnerable, hp, maxHp` | |

### Názvy animací

- **Hrdina, pohyb:** `idle run skid jump fall land dodge airDodge`
- **Hrdina, souboj:** `light1 light2 light3 dashLight airLight charge heavy slam guard parry`
- **Hrdina, ostatní:** `hurt guardBreak dead`
- **Jíra, Vrána, Zvon** (`jira vrana zvon`): společné `idle walk run jump fall hurt stagger dead` a útoky pod id z návrhu:
  `lopata beran objeti` / `klovnuti klovnuti2 slet finta` (`klovnuti2` je druhá rána s vlastní `phase` a `progress`) / `srdce rozmach kopanec uder_na_zvon retez`
- **Rváč:** `idle walk run jump fall jab cross haymaker charge hurt stagger dead`

Animace útoku musí sedět na `phase` + `progress`, ne na vlastní časovač. Délky fází jsou v `data/moves.js`
a budou se ladit. Fáze `active` je okamžik, kdy úder skutečně zasahuje.
Klávesa **H** ukáže zásahové oblasti.

---

## 2. Háčky pro UI

```js
renderer.overlays.push((ctx, hud, frame) => { /* v souřadnicích 480×270 */ });
renderer.placeholderHud = false;   // vypne dočasné UI
```

`hud` (totéž vrací `game.hud()`):

```js
{ mode,                     // 'menu' | 'play' | 'paused' | 'dying' | 'knockedOut' | 'returning' | 'wiped'
  modeT,                    // sekundy v tomto režimu
  hp, maxHp, guard, maxGuard,
  combo,                    // počet zásahů v řadě
  coins, day, minutes,      // minutes = čas dne, 420..1434, další den začíná jen spánkem
  difficulty,               // 'normal' | 'easy' | null
  returnsLeft,              // číslo, nebo Infinity
  hasSave,
  prompt,                   // { text, x, y, progress } když lze něco použít, jinak null; progress = držení 0..1
  foes: [{ id, name, hp, maxHp, poise, maxPoise, staggered, x, y }] }
```

Příkazy pro menu: `game.newRun('normal'|'easy')`, `game.continueRun()`, `game.pause()`, `game.resume()`,
`game.toMenu()`. Nastavení: `game.settings.shake` (0..1), `game.settings.hitstop` (0..1).

Menu, které si bere klávesy, nastaví `input.captured = true`; hrdina pak vstup nedostává.
Stisky čte přes `input.on((action, down) => {})`, akce jsou `left right up down jump light heavy guard dodge interact pause`.

---

## 3. Háčky pro zvuk

```js
bus.on('hit', e => {});
bus.on('*', (e, name) => {});   // všechno
```

Každá událost má `x, y` (pozice ve světě, pro panorama); hlasitost odvozujte ze `strength` 0..1.

| Událost | Další pole |
|---|---|
| `step` | `who, surface, foot` (0/1) |
| `jump`, `land` | `who, surface, strength` |
| `dodge` | `who, air` |
| `swing` | `who, move, strength` – začátek fáze `active` |
| `telegraph` | `who, move, kind` – nápřah nepřítele |
| `charge.start`, `charge.full` | `who` |
| `hit` | `who, target, move, damage, strength, critical, armored` |
| `block`, `guardBreak`, `parry`, `perfectDodge` | `who, target, move` |
| `stagger` | `who, cause` (`poise` / `parry` / `wall` / `air` / `bell`) |
| `slam` | `who, surface, strength` |
| `enemy.alert`, `enemy.died` | `who, kind`; u `died` i `by` (název úderu, nebo `bell`) |
| `coins` | `amount` |
| `enemy.phase` | `who, phase` |
| `feint`, `post.shake` | `who` |
| `throw`, `throw.land` | `who, kind` |
| `throw.result` | `who, kind, result` |
| `bell.fall` | `who, target` – utrhl se |
| `bell.land` | `who, hit` – dopadl (`hit` = id zasaženého nebo `null`) |
| `bounce` | `who, ledge, strength` |
| `level.loaded` | `level` |
| `zone.enter`, `zone.leave` | `zone` |
| `player.died` | `returnsLeft` |
| `player.knockedOut` | `by` |
| `return.begin`, `return.end` | `day, returnsLeft` |
| `run.wiped`, `run.started` | `difficulty` |
| `day.started` | `day` |
| `mode` | `mode, previous` |

`game.timeScale` klesá při parádě, smrti a těsném úhybu, hodí se na ztlumení hudby.

---

## 4. Formát levelu

Obyčejný objekt (JS modul nebo JSON). Příklad: `levels/arena.js`.

```js
{
  id: 'arena', name: 'Cvičiště',
  legend: {
    '#': { solid: true, surface: 'dirt', sprite: 'dirt' },
    '=': { oneway: true, surface: 'wood', sprite: 'plank' },  // zespodu lze proskočit, dolů+skok propadne
    '|': { sprite: 'fence' },                                 // jen kulisa
  },
  rows: [ '....', '.==.', '####' ],     // '.' a mezera = prázdno, všechny řádky stejně dlouhé
  entities: [
    { type: 'player', x: 4, y: 14 },                          // dlaždice, na jejímž DNĚ stojí
    { type: 'enemy', kind: 'brawler', id: 'rvac-1', x: 40, y: 14, zone: 'ring' },
    { type: 'bed', x: 7, y: 14 },
  ],
  zones: [ { id: 'ring', x: 26, y: 0, w: 30, h: 17, lockCamera: true, closed: true } ],  // v dlaždicích
  ledges: [ { id: 'bedna', x0: 160, x1: 185, y: 203, surface: 'wood', bounce: 0 } ],  // ve světových PIXELECH
  background: 'training-ground',        // jméno pro grafiku
  ambience: 'yard-day',                 // jméno pro zvuk
}
```

- `solid` je pevná, `oneway` plošina shora. `surface` jde do zvuků kroků, `sprite` do `drawTile`.
- Nepřítel se `zone` se probudí, až do ní hrdina vejde, a neopustí ji.
- `lockCamera` drží kameru v zóně, dokud v ní žije nepřítel.
- `ledges` jsou plošiny mimo mřížku, chovají se jako `oneway`. `bounce` (px/s) místo dopadu odrazí vzhůru.
- `{ type: 'bell', x, y }` je zavěšený zvon, `y` je dlaždice, u jejíhož dna visí jeho spodek.
- `closed` zavře zónu, dokud v ní běží souboj.
- Neznámý typ entity projde jako `prop` do `drawProp`. `use: { text, event, hold }` z ní udělá věc k použití (E);
  `hold` je doba držení v sekundách, bez něj stačí stisk. Použití pošle událost `event` s polem `prop`.
- `drift: { speed, nearSpeed, from, to }` nechá věc plout a začínat znovu (strouha), `nearSpeed` platí u hrdiny.
- `game.loadLevel(def, { wake })` vymění level a nechá rozehranou hru. `wake`: `true`, nebo id entity, u které hrdina začne.
  Z `return.begin` platí hned (svět je v tu chvíli už ráno). Zavolané uprostřed kroku simulace platí na jeho konci,
  hotovo hlásí `level.loaded`.
- `wake: true` označí místo, kde se hrdina probudí po KO.
- Boky levelu jsou zeď, pád pod spodek je smrt. Chyby ve formátu hlásí `parseLevel` hned při načtení.

---

## 5. Smrt, den a ukládání (`src/save.js`)

```js
run = { version, difficulty, returnsUsed, deaths, knowledge: [], keep: {}, today: {...}, dayStart: {...} }
```

- **`today`** je všechno, co se smrtí vrací na začátek dne: peníze, zdraví, příznaky, poražení nepřátelé.
  Pravidla světa si sem přidávají vlastní klíče, stačí aby šly do JSON.
- **`knowledge`** smrt přežije: vlohy, vzpomínky v dialozích (`learn(run, 'id')`).
- **`keep`** smrt přežije také: přání a jeho věc, například `run.keep.wish = 'klic'`.
- `startNextDay(run)` (spánek) udělá nový otisk `dayStart`.
- `die(run)` vrací `{ outcome: 'returned' | 'wiped' }`. Normal: 3 návraty, čtvrtá smrt smaže uložení.
- Smrt se zapíše **hned**, takže zavření okna ji neobejde.
- Easy: bez omezení do 30 let hrdiny (rozhodl Lucas), dřívější smrti se nepočítají. Pak poslední 3 návraty a konec.
  Hrdina začíná v 18, rok má 48 dní (`RULES`). `returnsLeft` je do té doby `Infinity`.

### Prohra bez smrti a scény

- Nepřítel s `defeat: 'knockout'` hrdinu jen srazí: probudí se s plným zdravím, návrat se nespotřebuje. Jinak je prohra smrt.
- `const release = game.lockControl()` vezme hráči řízení a zastaví útoky (dialog po výhře). `release()` ho vrátí.

## 6. Souboj: data

`data/moves.js` jsou údery, `data/enemies.js` nepřátelé (zdraví, výdrž, seznam útoků s dosahem a váhou).
Nový rváč nebo boss na stejném chování je nový záznam v datech. Pole jsou popsaná v komentáři na začátku souborů.


## 7. Soupeři Ohrady, tělesa a vlastnosti hrdiny

Zkušební ring je `levels/ohrada.js`: `ohrada('jira' | 'vrana' | 'zvon')`.

- **`game.bodies`**: řepa (`repa`), vlna (`vlna`), zvon (`bell`). Pole `id, kind, x, y, w, h, vx, vy, state, t`;
  `x, y` je střed spodní hrany. `drawBody` dostává interpolovaný pohled. Zvon má `state` `hanging / falling / fallen`, spadne jen jednou.
- **Štít** (`shield` ve `data/enemies.js`): mezi vlastními údery zastaví všechno zepředu a pošle `block` s cílem soupeře. Rány ho opotřebují, nabitý těžký úder ho prorazí hned (`guardBreak`, pak `stagger` s příčinou `shield`). `turn` = jak dlouho se soupeř otáčí, takže úskok skrz otevře záda. Od druhé fáze štít není.
- **Házené útoky** (`throw` v `data/moves.js`): odražená věc letí zpátky na toho, kdo ji hodil, a zraní ho. **`vault`** je slet, který nepotřebuje kůl.
- `view` soupeře má navíc `form` (číslo fáze) a `guarding`.
- **`game.throwAt({ x, y, speed, damage, kind })`** hodí věc na hrdinu a právě jednou pošle `throw.result`:
  `hit`, `blocked`, `parried`, `dodged` (prošel úskokem skrz), `missed` (jinak vedle).
- **`game.heroMods`** se čte průběžně a přežije smrt i změnu levelu, takže ho po návratu musí nastavit pravidla hry:
  `maxHp` 100, `damage` 1, `heavy` 1, `dodgeInvuln` 1 (násobky), `guardCut` 0.7 (podíl zastaveného poškození), `earlyTelegraph` 0 (s).
  Zvýšení `maxHp` samo neléčí, zdraví je `game.player.hp`.
- **Vzpomínka u Zvona:** `enemy.warning = { extra: 0.15, attacks: 3 }` prodlouží nápřah prvních útoků.
- **Mince** za Jíru (6) a Vránu (10) přičítá jádro samo a pošle `coins`. Nepřičítejte je podruhé.
- Z kůlu srazí hrdinu každý soupeř tahem `perch` (`post.shake`). Kůl tedy není bezpečné místo.
- `through: true` u útoku (Zvonův `retez`): jeden dobře načasovaný úskok projde celým útokem, další zásahy už hrdinu neberou.

## 8. Zbraně (`data/weapons.js`, `src/techniques.js`)

`game.heroWeapon = null | { druh, rarita, poskozeni, rychlost, vydrz, aura, vzhled: { kov, rukojet, latka, ozdoba } }`.
Nastavuje ho ten, kdo spravuje výstroj (`heroWeapon(run)` v `game/items/bag.js`), a to i po návratu smrtí. `null` = pěsti, ty se nezměnily.

- `WEAPONS[druh]` říká, kterými pohyby zbraň začíná (`first, dash, air, heavy, slam`), jak dlouho se nabíjí (`charge`), jak rychle se s ní běhá a uskakuje (`run, dodge`) a co umí navíc (`trait`). Údery jsou v `WEAPON_MOVES`, přidávají se do `MOVES`.
- Vlastnosti: meč odvetí po vykrytí, katana má po přesném úskoku hned plný těžký úder, obouručák nejde při švihu přerušit, dýky bolí do zad 1,5×, kopí špičkou 1,3×, sekera sílí s řetězem zásahů až o 40 %, kladivo láme štíty, kosa bolí 1,4× toho, kdo má pod 40 % života.
- Těžký útok je technika (`tech` u pohybu): `srp`, `blesk`, `stin`, `gilotina`, `hvezdopad`, `kolotoc`, `skala`, `zen`. Je to objekt v `TECHNIQUES` se vstupem, krokem a koncem. Přesuny jdou přes kolize (`Probe`), takže fungují na kopcích, u zdí i u lan.
- Tělesa navíc v `game.bodies`: `srp` (letící řez) a `kamen` (kameny ze země).
- Události: `flash { from, to, move, back }` při zmizení; `hit` nese celé `weapon` a `special` (zásah, při kterém zabrala vlastnost).
- `view` hrdiny má navíc `weapon, power, hit, leapt, blink, ready`.
- `reap { targets, strength }`: kosa zahákla soupeře a stahuje je k hrdinovi. Kdo zrovna útočí, ten se zapře a nestáhne ho to. Na `steadfast` nezáleží: má ho skoro každý skutečný soupeř.
- `heroMods.against?.(enemy, m, a)` je násobek poškození podle cíle (například proti nestvůrám), `m` je pohyb a `a` útok.
- Násobky a přídavky ze stromu vylepšení a darů (`run`, `dashLength`, `dashCooldown`, `attackSpeed`, `chargeSpeed`, `castSpeed`, `manaRegen`, `doubleCut`, `doubleHeavy`…) popisuje a skládá `game/bonuses.js`. Chybějící klíč nic nemění. Dvojitý sek je těleso `druhySek` a udeří jako `hero`; ohlásí se událostí `second.cut`.
- Další nepovinné `heroMods` od výbavy: `breaks` (síla proti štítu a plátům), `stagger` (otřes těžkých úderů), `guardWear` (opotřebení krytu), `planted` (odhození hrdiny), `taken(attacker, m)` (násobek přijaté rány), `tick(dt)` (volá se každý krok).
- Nepřítel může mít `burn { t, dps }` a `chill { t, rate }`; hoření zraňuje, chlad zpomaluje. Obojí hlásí událost `ore` (`kind: 'horeni' | 'chlad'`).
- Nová zbraň: řádek ve `WEAPONS`, pohyby ve `WEAPON_MOVES`, pózy v `art/arms.js`, předloha v `art/weapons.js`, zvuky ve `STEEL` v `audio/src/bind.js`. Hlídá to `test/weapons.test.js`.

## 9. Venek a magie
- `data/wild.js` přidává nepřátele a útoky, `enemies.js` a `moves.js` je jen rozbalí. Nové klíče (`sight`, `splits`, `sigil`, `throw.y`, `throw.gravity`) popisuje hlavička souboru.
- Kouzla jsou v `data/spells.js`, chování v `src/magic.js`. Hrdina čaruje, jen když je `game.heroMods.magic = { spell, known, max, power, blood }`, jinak `null`. Akce se jmenuje `magic` (klávesa C).
- Události: `cast.start`, `cast.full`, `cast { spell, form, word }`, `mana`, `magic.empty`, `sigil`, `sigil.burst`, `bolt.end`.
- Kouzlo vybírá pohyb: C jiskra, S + C kořání, C v krytu ticho, C při úskoku ozvěna. Neznámé kouzlo se přeskočí. Další události: `ward.break`, `spell.eat`, `echo.burst`, `blink { from, to }`, `enemy.pile`, `enemy.rise`, `burst.warn`, `burst`.
- Nové klíče nepřítele: `fly` (výška letu), `rises` (jednou vstane), `bursts` (po smrti bouchne); útoku `blink` (zmizí a objeví se za hrdinou).

### Nestvůry v dolech

- Data `core/data/deep.js`, kresba `art/deepfolk.js` a `art/wardens.js`, střely a znamení `art/deepspells.js`, rozmístění `MINES`, `WARDENS` a `PLAN` v `game/wilds/nestvury.js`.
- `sleeps: { wake, opener }`: nepřítel začíná ve stavu `sleep` a probudí ho blízkost nebo rána. `warden: true` je strážce patra, jeho id je `${kind}.${místo}-strazce`.
- `e.tint` (`zar`, `led`, `hniloba`) přebarví běžné druhy v hlubších patrech, tabulka `TINTS` je v `art/foes.js`.
- Tuhnutí s hloubkou je `hloubka` v `design/nestvury.json`, kde kdo žije říká `vyskyt` tamtéž.
- Po pádu strážce přijde na sběrnici `strazce.padl { patro, dul, kind, x, y }`.

## Kult Nedoznělých: schopnosti, které mění pravidla

Data `core/data/cult.js`, háčky v `core/src/enemy.js` (`refuses`, `bend`, `recall`) a `player.js` (`seal`, `remembered`). Jsou obecné, může je dostat kdokoli:

- `move.ledger { base, share, cap }`: během nápřahu rány nebolí a sčítají se, znamení pak nesou `base + share × dluh`. Bez dluhu zavrávorá. Události `ledger.pay`, `ledger.empty`.
- `enemy.wards { kind, count, again, stun }`: nezranitelný, dokud stojí jeho svíce. Události `candles.lit`, `candles.out`.
- `move.seal`: po zásahu hrdina na tolik vteřin zapomene jednu dovednost (`player.sealed { skill, t, of }`). Události `seal`, `seal.deny`, `seal.end`.
- `enemy.returns { hp, after }`: po smrti se vrátí o chvíli zpět a způsob, kterým umřel (`lehke`, `tezke`, `kouzla`), ho pak bolí jen z 35 %. Události `enemy.rewind`, `enemy.return`.
- `refuse { kind, why }`: rána, která nic neudělala. `bursts.kind` určuje kresbu dozvuku.

Místo `nema` (Němá zvonice) a kult venku: `game/wilds/kult.js`, `zvonice.js`, čísla a texty `design/kult.json`. Postup je v `run.keep.kult { hlasy, potkal, osud }`, `vars`: `kult_porazen`, `kult_hlasu`, `kult_osud`.
