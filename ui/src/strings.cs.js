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
  wish: { ask: 'Co bys chtěl, kdybys moh chtít cokoli?', list: [
    { id: 'jilec', name: 'Sláva', line: 'Chci, aby si mě pamatovali.' },
    { id: 'klic', name: 'Panství', line: 'Chci místo, které je moje.' },
    { id: 'hrebik', name: 'Dílo', line: 'Chci po sobě něco nechat.' },
    { id: 'gros', name: 'Bohatství', line: 'Už nikdy nechci prosit.' },
    { id: 'kostka', name: 'Podsvětí', line: 'Chci vyhrávat, i když se nehraje fér.' },
    { id: 'strep', name: 'Pravda', line: 'Chci vědět, kdo jsem byl.' } ] },
  death: { first: ['Umřel jsem.', '…Umřel jsem?'], again: ['Znova.', ''], over: ['Zvon nezvoní.', ''],
    left: n => n === 0 ? 'Tohle byl poslední návrat.' : n === 1 ? 'Zbývá jediný návrat.' : `Zbývají ${n} návraty.` },
  names: { kvicala: 'Kvíčala', hrdina: '', mysl: '', dura: 'Důra', jira: 'Jíra', vrana: 'Vrána', cvrcek: 'Cvrček', zvon: 'Zvon', dav: '' },
  keys: { left: 'A', right: 'D', jump: 'mezerník', down: 'S', light: 'J', heavy: 'R', guard: 'F', dodge: 'Shift', interact: 'E' }, // E v souboji bude jednou léčit; léčení zatím není, tak ho neukazovat
  mouse: { light: 'left', guard: 'right', heavy: 'wheel' }, // na prkně se kreslí jako vyrytá myš před klávesou
  tutorial: { hold: 'podržet', skip: 'podrž Enter: jdu rovnou do kruhu' },
  pause: { root: 'Chvíle klidu', settings: 'Nastavení', who: '', items: [['resume', 'Pokračovat'], ['who', 'Kdo jsem'], ['settings', 'Nastavení'], ['quit', 'Do hlavního menu']],
    hint: { root: '↑ ↓ vybrat   Enter potvrdit   Esc zpět do hry', settings: '↑ ↓ vybrat   ← → změnit   Esc zpět', who: '← → prohlížet   Esc zpět' } },
  settings: { music: 'Hudba', sfx: 'Zvuky', amb: 'Déšť a ruch města', shake: 'Otřesy obrazu', numbers: 'Čísla u zdraví', calm: 'Klidný pohyb', on: 'ano', off: 'ne' },
  who: { level: n => `Úroveň ${n}`, life: (a, c) => `${a} let, ${c} ${c === 1 ? 'groš' : c > 1 && c < 5 ? 'groše' : 'grošů'}`, points: n => `Volné body: ${n}  (↑ přidat)`,
    stats: { sila: ['Síla', 'Jak tvrdě biješ a co uneseš.'], telo: ['Tělo', 'Kolik toho vydržíš, než padneš.'], hbitost: ['Hbitost', 'Uhnout, skočit, zmizet.'], um: ['Um', 'Řemeslo a čísla.'], jazyk: ['Jazyk', 'Obchod, lež a velení.'] },
    unknown: 'Něco v sobě máš. Zatím nevíš co.', sense: 'Něco se ukazuje', gift: 'Vloha: ', weak: 'Slabina: ', noBlessing: 'Zvonek bez hlasu. Možná se někdy ozve.', noWish: 'Prázdná šňůrka.' },
  hint: { pick: '↑ ↓ vybrat   Enter potvrdit', side: '← → vybrat   Enter potvrdit   Esc zpět', wish: '← → prohlížet, co připlouvá   podrž Enter a chytíš to' },
};
