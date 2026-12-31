// Probuzení daru: počká na klidnou chvíli, řekne, co se stalo, a vyslyšeného nechá vybrat.
import data from '../../design/dary.json' with { type: 'json' };
import { GIFTS, KINDS, TIER, giftsOf, grant, growthOf, stateOf, waken } from './index.js';

const { prosba: P, hlasky: SAY } = data, WAIT = 1.6, up = s => s[0].toUpperCase() + s.slice(1);
const CALM = 6;                                            // úrovně a dary se neperou o stejné místo na obrazovce

/** Prosba jako rozhovor: nejdřív rod, pak dar. */
export const ASKING = {
  'dary.prosba': { radky: P.uvod.map(text => ({ kdo: 'mysl', text })), volby: Object.entries(KINDS).map(([rod, k]) => ({ text: k.nazev, kdyz: `dary_${rod}`, do: `dary.${rod}` })) },
  ...Object.fromEntries(Object.keys(KINDS).map(rod => [`dary.${rod}`, { radky: [{ kdo: 'mysl', text: `${KINDS[rod].nazev}. O co přesně?` }],
    volby: [...GIFTS.filter(g => g.rod === rod).map(g => ({ text: `${g.nazev} (${TIER(g.stupen)})`, kdyz: `dar_${g.id}`, do: `dary.o.${g.id}` })), { text: P.vzdy, do: 'dary.prosba' }] }])),
  ...Object.fromEntries(GIFTS.map(g => [`dary.o.${g.id}`, { radky: [{ kdo: 'mysl', text: `${up(g.efekt)}.` }], volby: [{ text: `${P.rod}: ${g.nazev}`, do: `@dar_${g.id}` }, { text: P.vzdy, do: `dary.${g.rod}` }] }])),
};

export class Waking {
  constructor(story) { this.story = story; this.reset(); }
  reset() { this.wait = WAIT; }
  get run() { return this.story.run; }
  /** Co jde teď chtít: vars pro podmínky v ASKING. */
  vars() {
    const mine = giftsOf(this.run), out = {};
    for (const g of GIFTS) { const free = !mine.includes(g) && (g.chce !== 'magie' || Boolean(this.run.keep.magie)); out[`dar_${g.id}`] = free; out[`dary_${g.rod}`] ||= free; }
    return out;
  }
  /** true = zrovna začala prosba, zbytek snímku počká */
  update(dt) {
    const { story } = this, { game } = story;
    if (game.nearestFoe() || story.activity || !game.player.onGround || story.tutorial || story.barkState || story.flags.vyzva_boj) { this.wait = WAIT; return false; }
    if ((this.wait -= dt) > 0) return false;
    this.wait = WAIT;
    if (stateOf(this.run).prosby > 0) { story.talk('dary.prosba'); return true; }
    const got = waken(this.run, story.random); if (!got) return false;
    this.wait = CALM; story.applyMods();
    if (got.slysen) this.#show(SAY.vyslysen, [`${up(data.vyslysen.efekt)}.`], true);
    if (got.co === 'dar') this.#tell(got.dar);
    if (got.co === 'roste') this.#show(SAY.roste.replace('{dar}', got.dar.nazev), [`Celkem ${growthOf(this.run).text}.`]);
    game.save(); return false;
  }
  #tell(gift) { this.#show(gift.nazev, [`${SAY.novy}, ${TIER(gift.stupen)}.`, `${up(gift.efekt)}.`], gift.stupen > 2); }
  #show(title, lines, great = false) { this.story.hooks.gift?.(title, lines, great); }
  /** Konec rozhovoru: hrdina si řekl. */
  go(id) {
    const { story } = this, s = stateOf(this.run), gift = s.prosby > 0 ? grant(this.run, id.slice(5)) : null;
    if (gift) { s.prosby--; story.applyMods(); story.game.save(); this.wait = CALM; this.#tell(gift); }
    story.free();
  }
}
