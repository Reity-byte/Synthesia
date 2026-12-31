// Všechny texty na jednom místě. Přání a věty o smrti odpovídají ../design/prvni-cast.json.
export const T = {
  title: 'Beze jména',
  menu: { continue: 'Pokračovat', new: 'Nový život', settings: 'Nastavení' },
  day: n => `${n}. den`,
  difficulty: {
    ask: 'Kolikrát se smíš vrátit?',
    normal: ['Třikrát', 'Normální', 'Smrt tě vrátí na ráno', 'téhož dne. Potom už ne.'],
    easy: ['Pokaždé', 'Lehká', 'Do třiceti let se vrátíš', 'vždycky. Pak už jen třikrát.'],
  },
  look: { ask: 'Kdo se to na mě dívá?', done: 'To jsem já', random: 'Rozčeřit vodu', reset: 'Původní podoba',
    rows: { form: 'Oslovení', height: 'Výška', build: 'Postava', hair: 'Účes', hairColor: 'Vlasy', skin: 'Pleť', eyes: 'Oči', face: 'Tvář', cloth: 'Hadr' },
    values: {
      form: { on: 'on', ona: 'ona' },
      height: { '-1': 'malá', 0: 'střední', 1: 'vysoká' }, build: { '-1': 'drobná', 0: 'běžná', 1: 'ramenatá' },
      hair: { rozcuch: 'rozcuch', kratke: 'nakrátko', podholene: 'podholené', jezek: 'ježek', cop: 'cop', dlouhe: 'rozpuštěné', drdol: 'drdol', hole: 'dohola' },
      hairColor: { svestka: 'švestkové', uhel: 'uhlové', kastan: 'kaštanové', rez: 'rezavé', slama: 'slámové', popel: 'popelavé', snih: 'bílé', modra: 'modré' },
      skin: { svetla: 'světlá', osmahla: 'osmahlá', olivova: 'olivová', medena: 'měděná', tmava: 'tmavá' },
      eyes: { tmave: 'tmavé', modre: 'modré', zelene: 'zelené', jantar: 'jantarové', sede: 'šedé' },
      face: { cista: 'čistá', rasy: 'dlouhé řasy', pihy: 'pihy', jizva: 'jizva', strniste: 'strniště', vousy: 'vousy', paska: 'páska přes oko' },
      cloth: { pytlovina: 'pytlovina', bridlice: 'břidlicový', mech: 'mechový', modrina: 'modrý', hlina: 'hliněný', svestka: 'švestkový' } } },
  wish: { ask: 'Co bys chtěl{|a}, kdybys {moh|mohla} chtít cokoli?', list: [
    { id: 'jilec', name: 'Sláva', line: 'Chci, aby si mě pamatovali.' },
    { id: 'klic', name: 'Panství', line: 'Chci místo, které je moje.' },
    { id: 'hrebik', name: 'Dílo', line: 'Chci po sobě něco nechat.' },
    { id: 'gros', name: 'Bohatství', line: 'Už nikdy nechci prosit.' },
    { id: 'kostka', name: 'Podsvětí', line: 'Chci vyhrávat, i když se nehraje fér.' },
    { id: 'strep', name: 'Pravda', line: 'Chci vědět, kdo jsem byl{|a}.' } ] },
  death: { first: ['Umřel{|a} jsem.', '…Umřel{|a} jsem?'], again: ['Znova.', ''], over: ['Zvon nezvoní.', ''],
    left: n => n === 0 ? 'Tohle byl poslední návrat.' : n === 1 ? 'Zbývá jediný návrat.' : `Zbývají ${n} návraty.` },
  names: { kvicala: 'Kvíčala', hrdina: '', mysl: '', dura: 'Důra', jira: 'Jíra', vrana: 'Vrána', cvrcek: 'Cvrček', zvon: 'Zvon', dav: '' },
  keys: { left: 'A', right: 'D', jump: 'mezerník', down: 'S', light: 'J', heavy: 'R', guard: 'F', dodge: 'Shift', interact: 'E' }, // E v souboji bude jednou léčit; léčení zatím není, tak ho neukazovat
  mouse: { light: 'left', guard: 'right', heavy: 'wheel' }, // na prkně se kreslí jako vyrytá myš před klávesou
  tutorial: { hold: 'podržet', skip: 'podrž Enter: jdu rovnou do kruhu' },
  pause: { root: '', settings: 'Nastavení', who: '', aims: 'Co mám v hlavě', keys: 'Co umí ruce', items: [['resume', 'Pokračovat'], ['aims', 'Co dál'], ['who', 'Kdo jsem'], ['bag', 'Batoh'], ['book', 'Kniha vysvětlivek'], ['keys', 'Ovládání'], ['settings', 'Nastavení'], ['quit', 'Do hlavního menu']],
    noAims: 'Nic. Tak se aspoň projdu.', parts: [[540, 'ráno'], [720, 'dopoledne'], [780, 'poledne'], [1080, 'odpoledne'], [1260, 'večer'], [1441, 'noc']],
    hint: { root: '↑ ↓ vybrat   Enter potvrdit   Esc zpět do hry', settings: '↑ ↓ vybrat   ← → změnit   Esc zpět', who: '← → prohlížet   Esc zpět', whoSpend: '← → prohlížet   ↑ přidat bod   Esc zpět', whoBody: '← → prohlížet   Enter otevřít   Esc zpět', aims: 'Esc zpět', keys: 'Esc zpět' } },
  controls: [
    [['left', 'right'], 'chodit'], [['jump'], 'skočit'], [['light'], 'rychlý úder'], [['heavy'], 'těžký úder, drž a zesílí'], [['guard'], 'krýt se, včas odrazit'], [['dodge'], 'uhnout, s darem i běžet'],
    [['interact'], 'promluvit, použít'], [['M'], 'mapa a kam mě vést'], [['B'], 'batoh'], [['H'], 'kniha vysvětlivek'], [['Q'], 'vyměnit zbraň'], [['C'], 'kouzlo, drž celé slovo'], [['Esc'], 'zavřít oči'] ],
  settings: { music: 'Hudba', sfx: 'Zvuky a menu', amb: 'Okolí a déšť', shake: 'Otřesy obrazu', numbers: 'Čísla u zdraví', calm: 'Klidný pohyb', on: 'ano', off: 'ne' },
  body: { title: 'Postava', open: ['Postava', 'Podívat se na sebe zblízka a uvázat si, v čem budeš silnější.'], points: n => n ? `Volné uzly: ${n}` : 'Žádný volný uzel', next: n => `Další na úrovni ${n}`,
    have: 'uvázáno', locked: 'nejdřív uzel před ním', mute: 'poslouží, až budeš umět kouzlo', hint: { look: 'šipky prohlížet   Esc zpět', grow: 'šipky prohlížet   podrž Enter nebo myš a uvážeš   Esc zpět' } },
  who: { level: n => `Úroveň ${n}`, life: (a, c) => `${a} let, ${c} ${c === 1 ? 'groš' : c > 1 && c < 5 ? 'groše' : 'grošů'}`, points: n => `Volné body: ${n}`,
    spells: { jiskra: 'Jiskra: C', koreny: 'Kořání: S + C', ticho: 'Ticho: v krytu C', krok: 'Ozvěna: při úskoku C' },
    stats: { sila: ['Síla', 'Každý bod přidá úderům 4 % síly.'], telo: ['Tělo', 'Každý bod přidá 6 zdraví.'], hbitost: ['Hbitost', 'Každý bod tě v úhybu déle ochrání.'], um: ['Um', 'Kladivo ti odpustí víc a kouzla budou silnější.'], jazyk: ['Jazyk', 'Líp prodáš lež a cech dostane lepší cenu.'] },
    unknown: 'Něco v sobě máš. Zatím nevíš co.', next: n => `Ještě něco spí. Možná se to ozve na úrovni ${n}.`, sense: 'Něco se ukazuje', gift: 'Dar: ', weak: 'Slabina: ', noBlessing: 'Zvonek bez hlasu. Možná se někdy ozve.', noWish: 'Prázdná šňůrka.' },
  hint: { look: '↑ ↓ co změnit   ← → jak   Enter hotovo   Esc zpět', pick: '↑ ↓ vybrat   Enter potvrdit', side: '← → vybrat   Enter potvrdit   Esc zpět', wish: '← → prohlížet, co připlouvá   podrž Enter a chytíš to' },
};
