# Venek: smlouva mezi pěti vlákny

Spravuje vlákno „Otevřít mapu a krajinu za městem“. Verze 2, 2026-12-30. Kostra kódu je hotová na větvi `claude/project-thread-iad98i`, soubory v `game/wilds/`.
Vlož si ji do své větve: `git fetch origin claude/project-thread-iad98i && git merge FETCH_HEAD`.

## 1. Pravidla souběžné práce

- **Pravda této vlny je repozitář.** Upravujte ve své větvi i `core/ art/ ui/ audio/ design/`, sdílenou složku neměňte a `npm run pull` nespouštějte. Do sdílené složky to na konci zkopíruju já. (Smlouvy `design/*-rozhrani.md` patří do sdílené složky.)
- **Nové věci do nových souborů.** Do cizích sahejte jen jedním řádkem tam, kde se věc zapojuje. `game/story.js`, `game/stage.js` a `game/main.js` už mají háčky níže, většinou je nebudete muset měnit.
- Až budete hotoví, pushněte větev a napište mi ji. PR do `main` nedělejte, spojím vás já. `spojena-hra.html` přepisuju jen já, svou ukázku dejte pod vlastním jménem.
- Klávesy: `M` mapa (já), `B` batoh a věci (kování), `Q` výměna zbraně (styly zbraní). Další si řekněte.

## 2. Místa

`game/wilds/places.js`, export `PLACES`. Id se nemění, polohy bodů se můžou posunout, proto je vždy čtěte přes `w.spots(druh)`.

| id | Jméno | Šířka | Co tam je | Kam vede |
|---|---|---|---|---|
| `plane` | Pláně za zdí | 2880 | louky, výkupčí u zdi, osamělý mlýn, rozcestí | město, `les`, `skaly` |
| `les` | Šeptavý les | 2880 | stromy, tábor dřevorubců, větve na lezení | `plane`, `kruh` |
| `kruh` | Kamenný kruh | 1440 | staré kameny, první magie | `les`, `doupe` (zkratka) |
| `skaly` | Zubaté skály | 2160 | povrchová ruda, tábor banditů, ústí štoly | `plane`, `stola` |
| `stola` | Stará štola | 1920, výška 544 | jeskyně o dvou patrech, tma, nejvíc rudy | `skaly`, `doupe` |
| `doupe` | Skřetí doupě | 1680 | goblini, vzácná ruda | `stola`, `kruh` |

**Terén není rovný.** Zem je křivka, výšku dá `w.ground(x)`. Kdo chodí přes jádro (`Enemy`), kopíruje ji sám. Kolize kopců řeší jádro.

### Druhy bodů

`w.spots(druh)` vrací `[{ id, kind, x, y, ... }]`, chodidla v pixelech světa.

| Druh | Pro koho | Kde |
|---|---|---|
| `strom` | dřevo | hlavně `les`, pár na `plane` a v `kruh` |
| `ruda` | těžba | `skaly` (běžná), `stola`, `doupe` (vzácná); pole `rank` 1 až 3 = jak dobrá smí být |
| `zver` | lov | `plane`, `les`, `skaly`; pole `range` = jak daleko se smí toulat |
| `obchod` | výkupčí | `plane`, hned za branou |
| `tabor` | dřevorubci (`les`), bandité (`skaly`) | pole `who` |
| `nepratele` | nestvůry a bandité | všude kromě okolí brány; pole `rank` 1 až 3, `range` |
| `magie` | první magie | `kruh` |

Bodů je víc, než je potřeba. Vyberte si z nich podle dne přes `w.random()`, ať není každý den stejný. Po smrti se tentýž den opakuje stejně.
Kreslím jen krajinu. Strom k pokácení, žílu rudy, zvěř i nepřítele si kreslí ten, kdo je přidal.

## 3. Jak se zapojit: systém

Každé vlákno napíše jeden modul `game/wilds/<jméno>.js` a přidá řádek do `game/wilds/systems.js`. Všechno je nepovinné kromě `id`.

```js
export const hunting = {
  id: 'lov',
  dialogy: {}, jmena: {},                // rozhovory (id začíná 'lov.') a jména mluvčích
  hlasy: { vykupci: ['jira', .9] },      // čím mluví: [zvuk talk.*, výška]
  vyska: { vykupci: 38 },                // výška postavy kvůli bublině

  enter(w) {},                           // hrdina přišel na místo: tady se rozmisťuje
  update(w, dt) {},                      // jen když se hraje (ne v rozhovoru ani pauze)
  tick(w) {},                            // 60x za s pro pohyb v kresbě, i při zásahové pauze
  leave(w) {},
  input(w, action, down) {},             // stisk a puštění klávesy; true = nech si ho, hrdina ho nedostane
  pose(w, view) {},                      // vlastní póza hrdiny ve tvaru rig.js (POSES), nebo undefined
  held(easel, view, w, heroArt) {},      // co drží v ruce: kreslí se hned přes hrdinu, zápěstí je heroArt.draw(view).wrist
  use(w, prop) {},                       // stisk E u věci přidané přes w.add
  talkOf(w, id) {},                      // jakým rozhovorem začne řeč s postavou, nebo undefined
  go(w, id) {},                          // konec rozhovoru '@lov_...'; vrať true, když je tvůj
  vars(w) { return {}; },                // proměnné do podmínek rozhovorů, platí i ve městě
  won(w, who, by) {},                    // padl nepřítel; vrať true, když byl tvůj
  lost(w, by) {},                        // tvůj nepřítel s defeat: 'knockout' hrdinu srazil; vrať { talk?, place?, x? }

  paint(easel, w, layer) {},             // layer: 'back' (za postavami) | 'front' (před nimi)
  figure(easel, view, w) {},             // nakresli postavu či nepřítele view.kind; vrať true, když je tvoje
  lights(w) { return []; },              // [{ x, y, r, plain? }] ve světových souřadnicích
};
```

### Co umí `w`

| | |
|---|---|
| `w.id`, `w.place` | id a popis místa; ve městě `null` |
| `w.game`, `w.story`, `w.run` | jádro, příběh, uložená hra |
| `w.day`, `w.minutes`, `w.mood` | den, čas dne, nálada světla |
| `w.random()` | náhoda podle dne, místa a systému; den se opakuje stejně |
| `w.ground(x)`, `w.spots(kind)`, `w.visible(x)` | výška země, body, je to v záběru? |
| `w.add({ id, kind, x, y?, text?, ... })` | věc nebo postava; s `text` jde použít přes E a přijde `use`; vrací prop s `px, py` |
| `w.remove(id)`, `w.prop(id)` | |
| `w.enemy({ id, kind, x, y?, range? })` | nepřítel z `ENEMIES`; `range` = [vlevo, vpravo], dál nejde; vrací `Enemy`, nebo `null`, když už dnes padl. `id` ať je jedinečné napříč místy |
| `w.aim` | kam míří myš ve světě `{ x, y }`, nebo `null` |
| `w.today` | tvoje poznámky pro dnešek, ráno se smažou (co je vytěžené, uloveno) |
| `w.memo` | tvoje poznámky napořád, smrt je vrátí na ráno (hodnost v povolání) |
| `w.keep` | přežije i smrt (co hrdina ví) |
| `w.say(kdo, text, s)`, `w.talk(id)`, `w.sound(jméno, x)` | bublina, rozhovor, zvuk |
| `w.open(activity)` | spustí činnost přes celou obrazovku, stejný tvar jako v `game/work/` |
| `w.go(place, x?)` | přejít na jiné místo |
| `w.mark(bod)` | bod na mapu, viz níže |

Peníze: `w.run.today.coins`. Zkušenosti: `w.story.reward(xp)`. Věci a batoh určuje smlouva kování `predmety-rozhrani.md`.

Nepřátelé: útoky do `MOVES`, soupeř do `ENEMIES` z vlastního souboru (`ENEMIES.goblin ??= {...}`, vzor `game/work/ambush.js`). Bez `defeat: 'knockout'` je prohra smrt a návrat na ráno.

## 4. Bod na mapě

```js
w.mark({ id: 'vykupci', x: 430, label: 'Výkupčí', icon: 'obchod', place: 'plane', known: true });
```

- `place` bez udání = tohle místo. `known: false` = objeví se, až hrdina dojde na 90 px; jinak je na mapě hned, jak je objevené místo.
- `icon`: `dum obchod strom ruda zver tabor lebka hvezda ohen otaznik`. Vlastní: `icon: (put) => {}`, 13 × 13 px kolem nuly.
- Volejte v `enter`, opakování nevadí. `w.unmark(id)` bod smaže. Hrdina si na každý bod může dát cíl a červená nit ho tam dovede.
- Body přežijí smrt, protože je hrdina ví.

## 5. Cesta ven (pro texty)

Kubát pustí ven každého, papír chce jen dovnitř města. Hrdinovi dá prázdný papír, ať mu nakreslí, co je za zdí. Z toho je mapa: prázdný list, na který se dokreslí každé objevené místo.
Kdo zemře venku, probudí se ráno ve městě. Uložená hra pokračuje na místě, kde skončila.

## 6. Jak si místo rychle otevřít

`npm start`, otevřít `index.html#ladit`, založit hru a do konzole: `hra.story.flags.stage = 'mesto'; hra.story.flags.papir = true; hra.story.wilds.go('les')`.
Testy míst a systému jsou v `test/wilds.test.js`, poslední z nich ukazuje celý systém na dvaceti řádcích.

## Mapa: papír, patra dolů a úkoly (verze 3, 2026-12-30)

- Papír měří 800 × 540 a posouvá se. `map: [x, y]` u místa jsou rovnou jeho pixely, místa od sebe aspoň 80. Krajinu kolem dokreslí mapa sama podle `biome`; kresba místa je v `ui/src/mapart.js` (`ART[id]` nebo `ART[dul]`), jinak se vezme podle `biome`.
- `nalezy: [id surovin a zvěře]` a `nebezpeci: 1 až 5` se u navštíveného místa vypíšou.
- **Patro dolu** je vlastní místo s `dul` a `patro`. Na papíře leží jen patro 1, ostatní visí vedle něj jako žebřík: viděná a jedno další. `sachty: [[x0, x1], …]` = komíny, ke kterým nit vede, když je cíl v jiném patře místa.
- **Úkoly:** systém může mít `ukoly(w)`, vrací `[{ id, druh, nazev, text, place, x?, y?, konec?, od?, do?, lide? }]` a nic nemění. `druh`: `ukol` (hrdina ho má), `nabidka` (dá se vzít), `vyprava` (plní ho lidé; `od` a `do` = den * 1440 + minuty, po mapě jdou podle času). Jednoduché úkoly stačí přidat do `design/ukoly.json` s podmínkou `kdyz`.
- Úkoly ukazuje jen magická mapa (`flags.magicka_mapa`): Siena ve Zvonici, nebo plochý kámen v Kamenném kruhu (`game/wilds/mapmaker.js`, `design/magicka-mapa.json`). Klávesa Q na mapě rozbalí seznam.
