import { archbishopFx } from './archbishopEffects';
import type { ActionType, GameState } from '../types';
import { decisionsPerWeek } from './curia';
import { addLog as logIt, clamp, formatMoney } from './log';
import { toYMD } from './calendar/dates';

interface ActionDef {
  label: string;
  description: string;
  needsParish: boolean;
}

/** Gains shrink as a value nears 100: the last stragglers are the hardest to reach. */
export function diminishing(base: number, current: number): number {
  return Math.round(base * 2 * (1 - current / 100) * 10) / 10;
}

/** How long before an action can be repeated, in weeks. */
const MISSION_COOLDOWN_WEEKS = 52; // a parish mission is normally an annual event
const OUTREACH_COOLDOWN_WEEKS = 4;

export const ACTION_DEFS: Record<ActionType, ActionDef> = {
  repair: {
    label: 'Fund a parish repair',
    description: 'Restore a parish building. Costs $40,000; condition +25.',
    needsParish: true,
  },
  mission: {
    label: 'Hold a parish mission',
    description: 'Visiting preachers lead several evenings of prayer, preaching, and confession. Costs $8,000; Faith up (about +3, less when Faith is already high), and that parish’s attendance rises. Once a year per parish.',
    needsParish: true,
  },
  outreach: {
    label: 'Sponsor community outreach',
    description: 'Fund a Catholic Charities program. Costs $15,000; Engagement up (about +4, less when Engagement is already high). Once every 4 weeks.',
    needsParish: false,
  },
  appeal: {
    label: 'Launch the Archbishop’s Annual Appeal',
    description: 'Ask the faithful to support archdiocesan ministries. Raises money; Engagement -3. Once per calendar year.',
    needsParish: false,
  },
};

const COSTS: Partial<Record<ActionType, number>> = { repair: 40_000, mission: 8_000, outreach: 15_000 };

export function appealYield(state: GameState): number {
  const families = state.parishes.reduce((sum, p) => sum + p.families, 0);
  // Your standing with donors, the press, and the public (diplomacy, 5g-3) moves the appeal.
  return Math.round(families * 15 * (state.resources.engagement / 50) * archbishopFx(state).appeal);
}

function weeksSince(state: GameState, week: number | null | undefined): number {
  return week == null ? Infinity : (state.weekStart - week) / 7;
}

/** Returns why the action can't be taken, or null if it can. */
export function actionBlockedReason(
  state: GameState,
  action: ActionType,
  parishId?: string,
): string | null {
  if (state.actionsUsed >= decisionsPerWeek(state)) return decisionsPerWeek(state) > 1 ? 'You have already made this week’s decisions.' : 'You have already made this week’s decision.';
  if (ACTION_DEFS[action].needsParish && !state.parishes.some((p) => p.id === parishId)) {
    return 'Choose a parish first.';
  }
  const cost = COSTS[action] ?? 0;
  if (cost > state.resources.treasury) return 'Not enough money in the treasury.';
  if (action === 'repair') {
    const p = state.parishes.find((q) => q.id === parishId);
    if (p && p.condition >= 100) return 'That parish needs no repairs.';
  }
  if (action === 'mission') {
    const weeks = weeksSince(state, parishId ? state.lastMission[parishId] : null);
    if (weeks < MISSION_COOLDOWN_WEEKS) {
      return `This parish held a mission ${weeks} week${weeks === 1 ? '' : 's'} ago; wait ${MISSION_COOLDOWN_WEEKS - weeks} more.`;
    }
  }
  if (action === 'outreach') {
    const weeks = weeksSince(state, state.lastOutreach);
    if (weeks < OUTREACH_COOLDOWN_WEEKS) return `A program was launched recently; wait ${OUTREACH_COOLDOWN_WEEKS - weeks} more week(s).`;
  }
  if (action === 'appeal' && state.lastAppealYear === toYMD(state.weekStart).year) {
    return 'The appeal has already been held this year.';
  }
  return null;
}

export function applyAction(state: GameState, action: ActionType, parishId?: string, by?: string): GameState {
  if (actionBlockedReason(state, action, parishId)) return state;
  // Taken for you by your curia (9b): the record says who.
  const addLog: typeof logIt = (st, text, tone) => logIt(st, by ? `${text} (${by}, as you delegated)` : text, tone);

  const cost = COSTS[action] ?? 0;
  const next: GameState = {
    ...state,
    actionsUsed: state.actionsUsed + 1,
    resources: { ...state.resources, treasury: state.resources.treasury - cost },
  };
  const parish = state.parishes.find((p) => p.id === parishId);

  switch (action) {
    case 'repair': {
      next.parishes = next.parishes.map((p) =>
        p.id === parishId ? { ...p, condition: clamp(p.condition + 25, 0, 100) } : p,
      );
      return addLog(next, `Repairs funded at ${parish?.name} (${formatMoney(cost)}).`, 'good');
    }
    case 'mission': {
      next.resources.faith = clamp(next.resources.faith + diminishing(3 * archbishopFx(state).missions, next.resources.faith), 0, 100);
      next.parishes = next.parishes.map((p) =>
        p.id === parishId ? { ...p, attendance: clamp(p.attendance + 1.5, 0, 60) } : p,
      );
      next.lastMission = { ...state.lastMission, [parishId!]: state.weekStart };
      return addLog(next, `A parish mission at ${parish?.name} drew the faithful back to the sacraments.`, 'good');
    }
    case 'outreach': {
      next.resources.engagement = clamp(next.resources.engagement + diminishing(4 * archbishopFx(state).missions, next.resources.engagement), 0, 100);
      next.lastOutreach = state.weekStart;
      return addLog(next, 'A new Catholic Charities outreach program serves families in need.', 'good');
    }
    case 'appeal': {
      const raised = appealYield(state);
      next.resources.treasury += raised;
      next.resources.engagement = clamp(next.resources.engagement - 3, 0, 100);
      next.lastAppealYear = toYMD(state.weekStart).year;
      return addLog(next, `The Archbishop’s Annual Appeal raised ${formatMoney(raised)}.`, 'good');
    }
  }
}
