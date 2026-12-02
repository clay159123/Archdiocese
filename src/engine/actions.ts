import type { ActionType, GameState } from '../types';
import { ACTIONS_PER_MONTH } from '../data/startingState';
import { addLog, clamp, formatMoney } from './log';

interface ActionDef {
  label: string;
  description: string;
  needsParish: boolean;
}

export const ACTION_DEFS: Record<ActionType, ActionDef> = {
  repair: {
    label: 'Fund a parish repair',
    description: 'Restore a parish building. Costs $40,000; condition +25.',
    needsParish: true,
  },
  mission: {
    label: 'Hold a parish mission',
    description: 'Visiting preachers lead several evenings of prayer and confession. Costs $8,000; Faith +3, that parish’s attendance up.',
    needsParish: true,
  },
  outreach: {
    label: 'Sponsor community outreach',
    description: 'Fund a Catholic Charities program. Costs $15,000; Engagement +5.',
    needsParish: false,
  },
  appeal: {
    label: 'Launch the Archbishop’s Annual Appeal',
    description: 'Ask the faithful to support archdiocesan ministries. Raises money; Engagement -3. Once per year.',
    needsParish: false,
  },
};

const COSTS: Partial<Record<ActionType, number>> = { repair: 40_000, mission: 8_000, outreach: 15_000 };

export function appealYield(state: GameState): number {
  const families = state.parishes.reduce((sum, p) => sum + p.families, 0);
  return Math.round(families * 15 * (state.resources.engagement / 50));
}

/** Returns why the action can't be taken, or null if it can. */
export function actionBlockedReason(
  state: GameState,
  action: ActionType,
  parishId?: string,
): string | null {
  if (state.actionsUsed >= ACTIONS_PER_MONTH) return 'No actions left this month.';
  if (ACTION_DEFS[action].needsParish && !state.parishes.some((p) => p.id === parishId)) {
    return 'Choose a parish first.';
  }
  const cost = COSTS[action] ?? 0;
  if (cost > state.resources.treasury) return 'Not enough money in the treasury.';
  if (action === 'repair') {
    const p = state.parishes.find((q) => q.id === parishId);
    if (p && p.condition >= 100) return 'That parish needs no repairs.';
  }
  if (action === 'appeal' && state.lastAppealYear === state.year) {
    return 'The appeal has already been held this year.';
  }
  return null;
}

export function applyAction(state: GameState, action: ActionType, parishId?: string): GameState {
  if (actionBlockedReason(state, action, parishId)) return state;

  const cost = COSTS[action] ?? 0;
  let next: GameState = {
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
      next.resources.faith = clamp(next.resources.faith + 3, 0, 100);
      next.parishes = next.parishes.map((p) =>
        p.id === parishId ? { ...p, attendance: clamp(p.attendance + 1.5, 0, 60) } : p,
      );
      return addLog(next, `A parish mission at ${parish?.name} drew the faithful back to the sacraments.`, 'good');
    }
    case 'outreach': {
      next.resources.engagement = clamp(next.resources.engagement + 5, 0, 100);
      return addLog(next, 'A new Catholic Charities outreach program serves families in need.', 'good');
    }
    case 'appeal': {
      const raised = appealYield(state);
      next.resources.treasury += raised;
      next.resources.engagement = clamp(next.resources.engagement - 3, 0, 100);
      next.lastAppealYear = state.year;
      return addLog(next, `The Archbishop’s Annual Appeal raised ${formatMoney(raised)}.`, 'good');
    }
  }
}
