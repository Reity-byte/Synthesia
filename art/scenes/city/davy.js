// Kdo navíc chodí po čtvrtích: členové cechů a víc obyčejných lidí. [druh, číslo podoby]; přidává se k seznamům v souborech čtvrtí.
import '../../rivals.js';
const M = (...ids) => ids.map(([id, n]) => [`cech_${id}`, n]);
/** Doma je každý cech jinde, tam jsou vidět nejčastěji. */
export const CROWD = {
  hradby: { usvit: [['zoldak', 15], ...M(['sova', 21])], den: [...M(['sova', 21], ['sova', 24], ['ruze', 22], ['psi', 23]), ['strazny', 17], ['nuse', 26], ['kupec', 25], ['nosic', 28]], vecer: [...M(['sova', 21], ['ruze', 22], ['psi', 23]), ['zoldak', 15], ['kosik', 27]], noc: [...M(['sova', 24]), ['zoldak', 15]] },
  trh: { usvit: [['nuse', 20], ['kosik', 25], ...M(['psi', 21])], den: [...M(['rukavice', 22], ['ruze', 23], ['psi', 21], ['inkoust', 26], ['sova', 24]), ['nuse', 20], ['kosik', 25], ['nosic', 27], ['pani', 28], ['kovar', 29], ['mnich', 30], ['pisar', 31], ['zoldak', 32]], vecer: [...M(['ruze', 23], ['psi', 21], ['rukavice', 22]), ['nuse', 20], ['pani', 28], ['kosik', 25], ['zoldak', 32]], noc: [...M(['psi', 21]), ['nosic', 27]] },
  kovarny: { usvit: [...M(['ruze', 21]), ['kovar', 25]], den: [...M(['ruze', 21], ['ruze', 24], ['ruze', 27]), ['kovar', 25], ['nuse', 26], ['zoldak', 28], ['nosic', 29]], vecer: [...M(['ruze', 21], ['ruze', 24]), ['kovar', 25], ['kosik', 23]], noc: [...M(['ruze', 24])] },
  vahy: { usvit: [...M(['rukavice', 21])], den: [...M(['rukavice', 21], ['rukavice', 24], ['inkoust', 23], ['rukavice', 27]), ['kupec', 25], ['pani', 26], ['pisar', 28], ['strazny', 29]], vecer: [...M(['rukavice', 21], ['rukavice', 24]), ['pani', 26], ['kupec', 25], ['kosik', 30]], noc: [...M(['rukavice', 27])] },
  zvonice: { usvit: [...M(['inkoust', 21])], den: [...M(['inkoust', 21], ['inkoust', 24], ['sova', 23]), ['mnich', 25], ['kosik', 26], ['pani', 27]], vecer: [...M(['inkoust', 21], ['inkoust', 24]), ['hul', 28], ['mnich', 25]], noc: [...M(['inkoust', 24])] },
  podbrodi: { usvit: [...M(['psi', 21])], den: [...M(['psi', 21], ['psi', 24], ['psi', 27]), ['kosik', 25], ['ucen', 26], ['nuse', 28]], vecer: [...M(['psi', 21], ['psi', 24], ['ruze', 23]), ['nosic', 29], ['pani', 30], ['zoldak', 31]], noc: [...M(['psi', 21], ['psi', 24]), ['kapuce', 32]] },
};
/** Kdo právě teď po čtvrti chodí; scéna sem dá svůj seznam, aby se členové cechů mohli ozvat. */
export const street = { id: null, folk: [] };
export const crowdAt = (id, phase, folk = null) => { if (folk) Object.assign(street, { id, folk }); return CROWD[id]?.[phase] ?? []; };
