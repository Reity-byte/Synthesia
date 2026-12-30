// Czech names for the listening page. [sound, label, note]
export const GROUPS = [
  { id: 'ucho', title: 'Tady hlavně potřebuju tvoje ucho', items: [
    ['combat.hit.heavy', 'Těžká rána', 'Má bolet, ne praskat. Nejčastější zvuk celé hry.'],
    ['combat.hit.light', 'Lehká rána', 'Uslyšíš ji tisíckrát. Neomrzí po dvaceti kliknutích?'],
    ['bell.morning', 'Ranní zvon', 'Motiv celé hry. Má znít jako skutečný zvon, ne jako syntezátor.'],
    ['return.rewind.2', 'Den běží pozpátku', 'Má být divné a trochu děsivé, ne komické.'],
    ['return.wake', 'Probuzení v louži', 'Nádech, prasklý kroužek a zvon. Zní to jako dech?'],
    ['vrana.whistle', 'Hvízdnutí Vrány', 'Vždy stejné, pozná se podle něj Slet. Je dost výrazné?'],
    ['crowd.hey', 'Dav křičí hej', 'Hlasy jsou celé vypočítané. Nejspíš nejslabší místo.'],
    ['enemy.hurt', 'Rváč to schytal', 'Umělý hlas. Když bude k smíchu, nechám jen dech.'],
    ['boss.roar', 'Řev bosse', 'Taky umělý hlas. Možná Zvonovi víc sluší ticho.'],
    ['amb.quarrel', 'Hádka za okenicí', 'Nemá být rozumět, jen poznat, že se hádají.'],
  ] },
  { id: 'souboj', title: 'Souboj', items: [
    ['combat.swing.light', 'Lehký švih'], ['combat.swing.heavy', 'Těžký švih'], ['combat.windup', 'Nápřah'], ['combat.hit.crit', 'Kritická rána'],
    ['combat.block', 'Kryt'], ['combat.parry', 'Přesný kryt'], ['combat.guardbreak', 'Prolomený kryt'], ['combat.dummy', 'Rána do Starosty'], ['combat.fence', 'Náraz do plotu'],
    ['blade.swing', 'Švih čepele'], ['blade.swing.big', 'Švih velké zbraně'], ['blade.hit', 'Zásah čepelí'], ['blade.hit.big', 'Těžký zásah čepelí'], ['hammer.hit', 'Zásah kladivem'],
    ['katana.draw', 'Tasení katany'], ['katana.flash', 'Blesk katany'], ['katana.sheath', 'Katana do pochvy'], ['dagger.vanish', 'Dýky: zmizení'], ['stone.rise', 'Kámen ze země'], ['aura.flare', 'Vzplanutí aury'],
    ['combat.slam', 'Dopad shora'], ['combat.ko', 'Padá k zemi'], ['hero.hurt', 'Hrdina dostal'], ['hero.effort', 'Výdech do rány'], ['enemy.attack', 'Rváč útočí'], ['enemy.fall', 'Rváč končí'],
  ] },
  { id: 'zvon', title: 'Vavřinec Zvon a Vrána', items: [
    ['zvon.steps', 'Zvonův krok'], ['zvon.lift', 'Zvedá srdce'], ['zvon.slam', 'Srdce shora'], ['zvon.pull', 'Tahá ho ze země'], ['zvon.sweep', 'Rozmach'], ['zvon.chain', 'Řetěz'],
    ['bell.cracked', 'Úder na prasklý zvon'], ['zvon.wave', 'Vlna po zemi'], ['bell.fall', 'Zvon se utrhl'], ['vrana.flap', 'Vrána letí'],
  ] },
  { id: 'pohyb', title: 'Kroky a pohyb', items: [
    ['step.stone', 'Suchý kámen'], ['step.wetstone', 'Mokrý kámen'], ['step.puddle', 'Louže'], ['step.dirt', 'Hlína'], ['step.wood', 'Prkna'], ['step.straw', 'Sláma'],
    ['land.stone', 'Dopad na kámen'], ['land.wetstone', 'Dopad na mokrý kámen'], ['land.puddle', 'Dopad do louže'], ['land.dirt', 'Dopad na hlínu'], ['land.wood', 'Dopad na prkna'], ['land.straw', 'Dopad do slámy'],
    ['move.jump', 'Odraz'], ['move.dodge', 'Úskok'], ['move.slide', 'Smyk'],
  ] },
  { id: 'sber', title: 'Lov, les a štola', items: [
    ['sber.sekera', 'Sekera'], ['sber.sekera.cisty', 'Čistý zásek'], ['sber.uvizla', 'Sekera uvízla'], ['sber.praskani', 'Strom praská'], ['sber.dopad', 'Strom dopadl'], ['sber.krumpac', 'Krumpáč do žíly'], ['sber.krumpac.tupy', 'Krumpáč vedle'], ['sber.kousek', 'Kus rudy'], ['sber.sypani', 'Sype se strop'], ['sber.zaval', 'Zával'], ['sber.napnout', 'Napíná luk'], ['sber.tetiva', 'Výstřel'], ['sber.sip', 'Šíp v zemi'], ['sber.sip.zasah', 'Šíp zasáhl'], ['sber.kridla', 'Bažant vzlétl'], ['sber.kopyta', 'Zvěř utíká'], ['sber.kanec', 'Kanec'],
  ] },
  { id: 'prace', title: 'Kovárna a kostky', items: [
    ['work.tap', 'Mistr ťukne'], ['work.tap.heavy', 'Mistr ukáže těžké místo'], ['work.hammer', 'Úder do železa'], ['work.hammer.heavy', 'Těžký úder'], ['work.hammer.dull', 'Špatná síla'], ['work.hammer.bad', 'Úder mimo takt'],
    ['work.bellows', 'Měch'], ['work.burn', 'Železo se pálí'], ['work.quench', 'Do vody'], ['dice.shake', 'Třesení pohárkem'], ['dice.throw', 'Hod'], ['dice.knock', 'Kostka se odráží'], ['dice.coin', 'Groš na sukno'], ['dice.table', 'Drcnutí do stolu'], ['dice.lose', 'Dům bere'],
    ['talk.kovar', 'Mluví Hromek'], ['talk.licha', 'Mluví Lichá'], ['talk.pytlik', 'Mluví Pytlík'], ['talk.kout', 'Mluví muž v koutě'],
  ] },
  { id: 'smrt', title: 'Smrt a návrat', items: [
    ['death.fall', 'Poslední rána'], ['return.rewind.1', 'Pozpátku, zbývá 1 návrat'], ['return.rewind.0', 'Pozpátku, nezbývá nic'], ['death.final', 'Konec hry, zvon nezvoní'],
    ['ko.wake', 'Probuzení u koryta'], ['hero.heartbeat', 'Srdce při málo zdraví'],
  ] },
  { id: 'prani', title: 'Přání ve strouze', items: [
    ['world.item.float', 'Věc připlouvá'], ['fate.hover', 'Ruka nad vodou'], ['fate.choose', 'Volba'], ['wish.jilec', 'Zlomený jílec'], ['wish.klic', 'Klíč bez zámku'], ['wish.hrebik', 'Kovaný hřebík'],
    ['wish.gros', 'Ohlazený groš'], ['wish.kostka', 'Cinknutá kostka'], ['wish.strep', 'Střep zvonu'],
  ] },
  { id: 'rozhrani', title: 'Rozhraní a postup', items: [
    ['ui.move', 'Posun'], ['ui.confirm', 'Potvrzení'], ['ui.back', 'Zpět'], ['ui.open', 'Rozbalení'], ['ui.close', 'Zavření'], ['ui.page', 'Otočení listu'], ['ui.deny', 'Nejde to'],
    ['ui.seal', 'Pečeť, nová hra'], ['ui.text', 'Písmena textu'], ['hero.levelup', 'Nová úroveň'], ['hero.hint', 'Náznak vlohy'], ['hero.blessing', 'Požehnání'],
  ] },
  { id: 'rec', title: 'Tikání řeči', items: [
    ['talk.hrdina', 'Mokrej'], ['talk.kvicala', 'Kvíčala'], ['talk.dura', 'Důra'], ['talk.jira', 'Jíra'], ['talk.vrana', 'Vrána'], ['talk.cvrcek', 'Cvrček'], ['talk.zvon', 'Zvon'], ['talk.dav', 'Dav'],
  ] },
  { id: 'svet', title: 'Věci a diváci', items: [
    ['world.coin.gain', 'Groše dovnitř'], ['world.coin.spend', 'Groše ven'], ['world.pickup', 'Sebrání'], ['world.gate.open', 'Vrata se otvírají'], ['world.gate.shut', 'Vrata se zavřou'],
    ['world.beet.throw', 'Letící řepa'], ['world.beet.splat', 'Řepa trefila'], ['world.trough', 'Voda z koryta'], ['world.bucket', 'Kýbl z okna'],
    ['crowd.ooh', 'Dav užasl'], ['crowd.cheer', 'Dav jásá'], ['crowd.clap', 'Potlesk'], ['crowd.boo', 'Bučení'], ['crowd.stomp', 'Dupání'],
  ] },
  { id: 'mesto', title: 'Místa ve městě', items: [
    ['world.door', 'Dveře do domu'], ['world.toast', 'Přípitek'], ['world.sand', 'Písek do očí'], ['amb.ember', 'Uhlík praskl'], ['amb.mug', 'Korbely'], ['amb.bench', 'Lavice'], ['amb.laugh', 'Smích v krčmě'],
    ['amb.timber', 'Trámy lodi'], ['amb.dice.far', 'Kostky u vedlejšího stolu'], ['amb.cart', 'Vozík'], ['amb.hen', 'Slepice'], ['amb.scale', 'Kupecké váhy'], ['amb.owl', 'Sova'], ['amb.frog', 'Žába'], ['amb.fish', 'Ryba v řece'],
  ] },
  { id: 'okoli', title: 'Drobnosti v okolí', items: [
    ['amb.drip', 'Kapka'], ['amb.gutter', 'Okap'], ['amb.shutter', 'Okenice'], ['amb.thunder', 'Hrom'], ['amb.bell', 'Zvon v dálce'], ['amb.dog', 'Pes'], ['amb.bird', 'Pták'], ['amb.crow', 'Vrána na plotě'],
    ['amb.sparring', 'Trénink v dálce'], ['amb.anvil', 'Kovárna'], ['amb.rope', 'Lano'], ['amb.anvil.near', 'Kovadlina zblízka'], ['amb.goose', 'Husa'], ['world.chime', 'Zvonky u zámečníka'], ['amb.cricket', 'Cvrčci'], ['amb.crowd', 'Hlasy lidí'],
  ] },
];
