import type { GameState, LogTone } from '../types';
import { MAX_LOG_ENTRIES } from '../data/startingState';
import { monthLabel } from './liturgicalCalendar';

/** Adds an entry to the front of the log, keeping only the most recent entries. */
export function addLog(state: GameState, text: string, tone: LogTone = 'neutral'): GameState {
  const entry = { id: state.nextLogId, date: monthLabel(state.year, state.month), text, tone };
  return {
    ...state,
    log: [entry, ...state.log].slice(0, MAX_LOG_ENTRIES),
    nextLogId: state.nextLogId + 1,
  };
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function formatMoney(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}
