import type { AppearanceKey, Cleric, GameState, Parish } from '../types';
import { APPEARANCE } from '../data/vestments/options';
import { STARTING_CLERGY } from '../data/clergy/startingClergy';
import { traitById } from '../data/clergy/traits';
import { toYMD } from './calendar/dates';
import { addLog, clamp } from './log';
import { randomRange } from './rng';
import { archbishopFx } from './archbishopEffects';

// The clergy: their titles and roles, and what changes about them week by week.

export function startingClergy(): Cleric[] {
  return STARTING_CLERGY.map((c) => ({ ...c, appearance: { ...c.appearance }, history: [...c.history], known: [...c.known] }));
}

export const isPriest = (c: Cleric) => c.kind === 'diocesan' || c.kind === 'religious' || c.kind === 'extern';

export function ageOf(c: Cleric, state: GameState): number {
  return toYMD(state.weekStart).year - c.born;
}

/** "Fr. Michael Doyle", "Msgr. Edward Flanagan", "Fr. Bonaventure Kelly, OFM", "Deacon Paul Schneider". */
export function titleOf(c: Cleric): string {
  const prefix = isPriest(c) ? (c.monsignor ? 'Msgr.' : 'Fr.') : 'Deacon';
  return `${prefix} ${c.name}${c.postnominal ? `, ${c.postnominal}` : ''}`;
}

export function kindLabel(c: Cleric): string {
  switch (c.kind) {
    case 'diocesan': return 'Diocesan priest';
    case 'religious': return `Religious priest: ${c.community}`;
    case 'extern': return `International priest, incardinated in ${c.community}`;
    case 'permanent-deacon': return c.wife ? `Permanent deacon, married to ${c.wife}` : 'Permanent deacon';
    default: return 'Transitional deacon, preparing for the priesthood';
  }
}

/** A parish's name as it reads after "at" or "of": "the Pro-Cathedral of …", "St. Brigid Parish". */
export function parishRef(name: string | undefined): string | undefined {
  return name && /^(Pro-Cathedral|Cathedral|Metropolitan|Archcathedral)/.test(name) ? `the ${name}` : name;
}

export function roleLabel(c: Cleric, parishes: Parish[]): string {
  const parish = parishRef(parishes.find((p) => p.id === c.assignment.parishId)?.name);
  if (c.status === 'retired') return parish ? `Retired; lives at ${parish}` : 'Retired; lives at the home for retired priests';
  if (c.status === 'leave') {
    const why = { illness: 'to recover his health', sabbatical: 'on sabbatical', discernment: 'of absence, discerning', petition: 'awaiting the Holy See', suspended: 'under suspension (c. 1333)', investigation: 'on administrative leave during an investigation', studies: 'studying in Rome' }[c.leave?.kind ?? 'illness'];
    const from = c.assignment.role !== 'none' && c.leave?.kind !== 'petition' && parish ? ` from ${parish}` : '';
    return `On leave ${why}${from}`.replace('On leave on sabbatical', 'On sabbatical');
  }
  switch (c.assignment.role) {
    case 'pastor': return `Pastor of ${parish}`;
    case 'rector': return `Rector of ${parish}`;
    case 'seminary': return 'On the staff of the archdiocese’s seminary';
    case 'vicar': return parishes.find((p) => p.id === c.assignment.parishId)?.church ? `Chaplain at ${parish}` : `Parochial vicar of ${parish}`;
    case 'deacon': return `Deacon at ${parish}`;
    case 'residence': return `In residence at ${parish}`;
    default: return 'Without assignment';
  }
}

/** Each week: hidden traits may show themselves; morale drifts toward a resting level; the old grow frailer. */
export function advanceClergy(state: GameState): GameState {
  let seed = state.rngSeed;
  const roll = (a: number, b: number) => {
    const [v, n] = randomRange(seed, a, b);
    seed = n;
    return v;
  };
  const year = toYMD(state.weekStart).year;
  const revealed: string[] = [];
  // Your own care for them, or its lack (5g-3).
  const lift = archbishopFx(state).morale;
  const clergy = state.clergy.map((c) => {
    const hidden = c.traits.filter((t) => !c.known.includes(t));
    let known = c.known;
    // About one hidden trait shows itself in a typical year.
    if (hidden.length && roll(0, 1) < 0.02) {
      const t = hidden[Math.floor(roll(0, hidden.length))];
      known = [...known, t];
      revealed.push(`${titleOf(c)}: ${traitById(t)?.label.toLowerCase()}. ${traitById(t)?.description}`);
    }
    const age = year - c.born;
    const rest = (c.traits.includes('lonely') ? 58 : c.traits.includes('workaholic') ? 62 : 70) + (c.status === 'active' ? lift : 0);
    const morale = clamp(c.morale + (rest - c.morale) * 0.01 + roll(-0.4, 0.4), 0, 100);
    const health = clamp(c.health - (age > 70 ? (age - 70) * 0.004 : 0) + roll(-0.1, 0.1), 0, 100);
    return { ...c, known, morale: Math.round(morale * 10) / 10, health: Math.round(health * 10) / 10 };
  });
  let s: GameState = { ...state, clergy, rngSeed: seed };
  for (const r of revealed) s = addLog(s, `You come to know your clergy better. ${r}`);
  return s;
}

export function setClericAppearance(state: GameState, id: string, key: AppearanceKey, value: string): GameState {
  if (!APPEARANCE[key]?.options.some((o) => o.id === value)) return state;
  return { ...state, clergy: state.clergy.map((c) => (c.id === id ? { ...c, appearance: { ...c.appearance, [key]: value } } : c)) };
}

/** The priest shown in the cathedral's vestments: its rector (or pastor), or another priest serving there. */
export function cathedralPriest(state: GameState): Cleric | undefined {
  const at = state.clergy.filter((c) => c.status === 'active' && isPriest(c) && c.assignment.parishId === 'cathedral');
  return at.find((c) => c.assignment.role === 'rector' || c.assignment.role === 'pastor') ?? at[0];
}

/** The deacon shown in the cathedral's vestments: a deacon serving there. */
export function cathedralDeacon(state: GameState): Cleric | undefined {
  return state.clergy.find((c) => c.status === 'active' && !isPriest(c) && c.assignment.parishId === 'cathedral');
}

/** A priest to show the parishes' vestments on: the first pastor outside the cathedral. */
export function parishPriest(state: GameState): Cleric | undefined {
  return state.clergy.find((c) => c.status === 'active' && isPriest(c) && c.assignment.role === 'pastor' && c.assignment.parishId !== 'cathedral');
}
