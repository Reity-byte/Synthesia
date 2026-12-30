import data from '../../design/cech.json' with { type: 'json' };
/** Hlas = [zvuk mluvčího, výška]. */
export const VOICE = { ...Object.fromEntries(data.lide.map(p => [p.id, p.hlas])), vydra: ['kout', .9], zenska: ['pytlik', 1.1], kluk: ['kvicala', 1.25], bily: ['licha', .9], pevec: ['cvrcek', 1.1] };
