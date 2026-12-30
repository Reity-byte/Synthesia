export const SAVE_VERSION = 1;
export const RULES = {
  normalReturns: 3,
  easyUnlimitedUntilAge: 30,     // years, chosen by Lucas; deaths before that do not count, then the last 3 returns
  startAge: 18,
  daysPerYear: 48,
};
const clone = value => JSON.parse(JSON.stringify(value));

export function createRun({ difficulty, today = {} }) {
  if (difficulty !== 'normal' && difficulty !== 'easy') throw new Error(`Unknown difficulty "${difficulty}"`);
  const start = { day: 1, minutes: 7 * 60, age: RULES.startAge, coins: 0, hp: null, flags: {}, defeated: [], ...clone(today) };
  return { version: SAVE_VERSION, difficulty, returnsUsed: 0, deaths: 0, knowledge: [], keep: {}, today: start, dayStart: clone(start) };
}

export function isLimited(run) {
  if (run.difficulty === 'normal') return true;
  return run.today.age >= RULES.easyUnlimitedUntilAge;
}

export function returnsLeft(run) {
  return isLimited(run) ? Math.max(0, RULES.normalReturns - run.returnsUsed) : Infinity;
}

/** The day runs 7:00 to 23:54 and only sleep starts the next one. It never wraps past midnight, whatever is open on screen. */
export const FIRST_MINUTE = 7 * 60, LAST_MINUTE = 1434;
export const tickDay = (minutes, dt) => minutes < FIRST_MINUTE ? LAST_MINUTE : Math.min(LAST_MINUTE, minutes + dt);

/** Applies one death. The caller saves or wipes the store according to the outcome. */
export function die(run) {
  run.deaths++;
  if (returnsLeft(run) === 0) return { outcome: 'wiped' };
  if (isLimited(run)) run.returnsUsed++;
  run.today = clone(run.dayStart);
  return { outcome: 'returned' };
}

export function startNextDay(run, changes = {}) {
  const day = run.today.day + 1;
  const birthday = (day - 1) % RULES.daysPerYear === 0;
  Object.assign(run.today, { day, age: run.today.age + (birthday ? 1 : 0), minutes: 7 * 60, hp: null, mana: undefined, defeated: [] }, clone(changes));
  run.dayStart = clone(run.today);
}

export function learn(run, id) {
  if (!run.knowledge.includes(id)) run.knowledge.push(id);
}

function isValid(run) {
  return run?.version === SAVE_VERSION && ['normal', 'easy'].includes(run.difficulty)
    && Number.isInteger(run.returnsUsed) && run.returnsUsed >= 0 && Array.isArray(run.knowledge) && run.keep
    && [run.today, run.dayStart].every(d => Number.isInteger(d?.day) && Number.isFinite(d.age) && Array.isArray(d.defeated) && d.flags);
}

export class SaveStore {
  #storage; #key;
  constructor(storage, key = 'isekai.save') { this.#storage = storage; this.#key = key; }

  load() {
    let text = null;
    try {
      text = this.#storage.getItem(this.#key);
      if (text === null) return null;
      const run = JSON.parse(text);
      if (isValid(run)) return run;
    } catch { /* handled below */ }
    // Keep an unreadable save aside instead of silently overwriting it.
    if (text !== null) try { this.#storage.setItem(`${this.#key}.broken`, text); } catch { /* storage full */ }
    return null;
  }
  save(run) {
    try { this.#storage.setItem(this.#key, JSON.stringify(run)); return true; } catch { return false; }
  }
  wipe() { try { this.#storage.removeItem(this.#key); } catch { /* storage unavailable */ } }
}

export function memoryStorage() {
  const data = new Map();
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
}

/** localStorage throws in some embedded frames; the game then still runs, just without a lasting save. */
export function browserStorage() {
  try {
    localStorage.setItem('isekai.probe', '1');
    localStorage.removeItem('isekai.probe');
    return localStorage;
  } catch { return memoryStorage(); }
}
