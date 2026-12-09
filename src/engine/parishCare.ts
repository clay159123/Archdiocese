import type { ActionType, GameState } from '../types';
import { actionBlockedReason, applyAction } from './actions';
import { decisionsPerWeek, holderName, holderOf } from './curia';
import { toYMD } from './calendar/dates';

// Parish care (9b): the week's decisions for the parishes (repairs, missions, outreach, the Annual Appeal) need not all be
// yours. Leave them to your curia, and the Moderator of the Curia (or the Vicar General) uses whatever decisions you
// leave each week, by the rules you set: which kinds he may take, a reserve he must not spend below, and how worn a
// church must be before he repairs it. You can still take any decision yourself first; he takes only what is left.

export interface ParishCare {
  mode: 'me' | 'curia';
  allow: Record<ActionType, boolean>;
  /** The treasury he must leave untouched. */
  reserve: number;
  /** He repairs a church whose condition falls below this. */
  repairBelow: number;
}

export const DEFAULT_CARE: ParishCare = { mode: 'me', allow: { repair: true, mission: true, outreach: true, appeal: true }, reserve: 150_000, repairBelow: 50 };
/** New games begin with the curia caring for the parishes. */
export const NEW_GAME_CARE: ParishCare = { ...DEFAULT_CARE, mode: 'curia' };

export const careOf = (s: GameState): ParishCare => ({ ...DEFAULT_CARE, ...s.parishCare, allow: { ...DEFAULT_CARE.allow, ...s.parishCare?.allow } });

const COST: Record<ActionType, number> = { repair: 40_000, mission: 8_000, outreach: 15_000, appeal: 0 };

/** Who acts for you: the Moderator of the Curia, or else the Vicar General. */
export function careOfficer(s: GameState) {
  return holderOf(s, 'moderator') ?? holderOf(s, 'vicarGeneral');
}

/** What he would do next this week, or null. */
export function nextCare(s: GameState): { action: ActionType; parishId?: string } | null {
  const c = careOf(s);
  const ok = (a: ActionType, pid?: string) => c.allow[a] && !actionBlockedReason(s, a, pid) && s.resources.treasury - COST[a] >= c.reserve;
  // The Annual Appeal, from February (Lent is the usual season for it).
  if (ok('appeal') && toYMD(s.weekStart).month >= 1) return { action: 'appeal' };
  const worn = [...s.parishes].filter((p) => p.condition < c.repairBelow).sort((a, b) => a.condition - b.condition)[0];
  if (worn && ok('repair', worn.id)) return { action: 'repair', parishId: worn.id };
  const mission = [...s.parishes].filter((p) => !p.church).sort((a, b) => a.attendance - b.attendance).find((p) => ok('mission', p.id));
  if (mission) return { action: 'mission', parishId: mission.id };
  if (s.resources.engagement < 75 && ok('outreach')) return { action: 'outreach' };
  return null;
}

/** Before the week turns: the curia takes the decisions you left, as you allowed. */
export function careForParishes(state: GameState): GameState {
  if (careOf(state).mode !== 'curia' || state.staffingSetup) return state;
  const h = careOfficer(state);
  if (!h) return state;
  let s = state;
  for (let i = 0; i < decisionsPerWeek(s) && s.actionsUsed < decisionsPerWeek(s); i++) {
    const next = nextCare(s);
    if (!next) break;
    s = applyAction(s, next.action, next.parishId, holderName(h));
  }
  return s;
}

export function setCare(s: GameState, patch: Partial<ParishCare>): GameState {
  const c = careOf(s);
  return { ...s, parishCare: { ...c, ...patch, allow: { ...c.allow, ...patch.allow } } };
}
