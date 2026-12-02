import type { GameState, Parish } from '../types';
import { randomRange } from './rng';
import { addLog, clamp, formatMoney } from './log';
import {
  isHighHolyMonth,
  monthLabel,
  observancesInMonth,
  seasonForMonth,
} from './liturgicalCalendar';

// Tuning constants. The treasury is the consolidated finances of the archdiocese and its parishes.
export const WEEKS_PER_MONTH = 4.33;
const GIVING_PER_ATTENDING_FAMILY = 30; // dollars per week
const HIGH_HOLY_MULTIPLIER = 1.3;
const CHANCERY_OVERHEAD = 20_000; // per month
const FAITH_BASELINE = 45; // faith drifts toward this without effort
const ENGAGEMENT_BASELINE = 40;
const DRIFT_RATE = 0.03;

export function weeklyCollection(p: Parish): number {
  return Math.round(p.families * (p.attendance / 100) * GIVING_PER_ATTENDING_FAMILY);
}

export function parishOperatingCost(p: Parish): number {
  return Math.round(15_000 + p.families * 20 + (100 - p.condition) * 120);
}

function targetAttendance(p: Parish, faith: number, engagement: number): number {
  return 5 + faith * 0.2 + engagement * 0.15 + (p.condition - 50) * 0.05;
}

/** Closes out the current month (finances, drift) and starts the next one. */
export function advanceMonth(state: GameState): GameState {
  let seed = state.rngSeed;
  const roll = (min: number, max: number): number => {
    const [v, next] = randomRange(seed, min, max);
    seed = next;
    return v;
  };

  const { faith, engagement } = state.resources;
  const holyMultiplier = isHighHolyMonth(state.year, state.month) ? HIGH_HOLY_MULTIPLIER : 1;

  // Finances for the month just ended.
  const income = state.parishes.reduce(
    (sum, p) => sum + weeklyCollection(p) * WEEKS_PER_MONTH * holyMultiplier,
    0,
  );
  const expenses =
    state.parishes.reduce((sum, p) => sum + parishOperatingCost(p), 0) + CHANCERY_OVERHEAD;
  const net = Math.round(income - expenses);

  let next: GameState = addLog(
    state,
    `Collections ${formatMoney(income)}, expenses ${formatMoney(expenses)} (net ${formatMoney(net)}).` +
      (holyMultiplier > 1 ? ' Holy day crowds swelled the collection.' : ''),
    net >= 0 ? 'good' : 'bad',
  );

  // Parishes change slowly.
  const parishes = state.parishes.map((p) => {
    const target = targetAttendance(p, faith, engagement);
    const attendance = clamp(p.attendance + (target - p.attendance) * 0.1 + roll(-0.5, 0.5), 2, 60);
    const condition = clamp(p.condition - roll(0.5, 2), 0, 100);
    const growth = (engagement - 50) / 4000 + roll(-0.002, 0.002);
    const families = Math.max(50, Math.round(p.families * (1 + growth)));
    return { ...p, attendance: Math.round(attendance * 10) / 10, condition: Math.round(condition), families };
  });

  for (const p of parishes) {
    const before = state.parishes.find((q) => q.id === p.id);
    if (before && before.condition >= 30 && p.condition < 30) {
      next = addLog(next, `${p.name} is in poor repair. The roof is leaking.`, 'bad');
    }
  }

  const resources = {
    faith: Math.round(clamp(faith + (FAITH_BASELINE - faith) * DRIFT_RATE + roll(-0.5, 0.5), 0, 100) * 10) / 10,
    engagement: Math.round(
      clamp(engagement + (ENGAGEMENT_BASELINE - engagement) * DRIFT_RATE + roll(-0.5, 0.5), 0, 100) * 10,
    ) / 10,
    treasury: state.resources.treasury + net,
  };

  if (state.resources.treasury >= 0 && resources.treasury < 0) {
    next = addLog(next, 'The archdiocese is in debt. The finance council is alarmed.', 'bad');
  }

  // Move to the next month.
  const month = (state.month + 1) % 12;
  const year = state.month === 11 ? state.year + 1 : state.year;
  next = { ...next, parishes, resources, month, year, actionsUsed: 0, rngSeed: seed };

  const observances = observancesInMonth(year, month);
  next = addLog(
    next,
    `${monthLabel(year, month)} begins: ${seasonForMonth(year, month)}.` +
      (observances.length ? ` ${observances.join(', ')}.` : ''),
  );
  return next;
}
