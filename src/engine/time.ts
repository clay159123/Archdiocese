import type { LiturgicalDay } from '../types';
import { liturgicalDay } from './calendar';
import { MONTH_NAMES, toYMD } from './calendar/dates';
import { isMajorDay } from './liturgicalCalendar';

// Game time: each turn is one week, Sunday through Saturday.

export function weekDays(weekStart: number): LiturgicalDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = toYMD(weekStart + i);
    return liturgicalDay(d.year, d.month, d.day);
  });
}

export function shortDate(n: number): string {
  const d = toYMD(n);
  return `${MONTH_NAMES[d.month].slice(0, 3)} ${d.day}, ${d.year}`;
}

export function longDate(n: number): string {
  const d = toYMD(n);
  return `${MONTH_NAMES[d.month]} ${d.day}, ${d.year}`;
}

/** Days this week worth stopping for: solemnities, major feasts, holy days, key days of Lent and Holy Week. */
export function notableDays(weekStart: number): LiturgicalDay[] {
  return weekDays(weekStart).filter((d) => isMajorDay(d) || (d.holyDayOfObligation && d.weekday !== 0));
}

export function weekHasNotableDay(weekStart: number): boolean {
  return notableDays(weekStart).length > 0;
}
