// Lidé si všimnou, jak hrdina vypadá. Vždy jen jedna věta, o tom nejnápadnějším. Výchozí podoba je nechá v klidu.
const LINES = [
  ['face', 'paska', 'Vždyť vidí jen napůl!'], ['face', 'jizva', 'S tou jizvou to nebude první rvačka.'], ['hair', 'hole', 'Ta hlava se leskne víc než zvon!'],
  ['hairColor', 'modra', 'Kdo mu nabarvil hlavu? Barvíř?'], ['hairColor', 'snih', 'Bílé vlasy, a tváře má mladé.'], ['height', -1, 'Kam se cpe takový prcek?'], ['height', 1, 'To je ale dlouhán!'],
  ['build', 1, 'Ta ramena něco unesou.'], ['build', -1, 'Toho odfoukne vítr.'], ['face', 'vousy', 'Hele, vousáč!'], ['hair', 'cop', 'Dej pozor na ten cop!'], ['hair', 'dlouhe', 'S těmi vlasy nic neuvidí!'],
];
export const remark = look => LINES.find(([key, value]) => look?.[key] === value)?.[2] ?? null;
