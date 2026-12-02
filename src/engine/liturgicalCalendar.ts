import type { LiturgicalColor, LiturgicalDay, Season } from '../types';
import { liturgicalDay, liturgicalMonth } from './calendar';
import { easter, MONTH_NAMES, toYMD } from './calendar/dates';

// Game-facing helpers built on the full calendar engine in ./calendar.

export { MONTH_NAMES };

export const COLOR_INFO: Record<LiturgicalColor, { name: string; css: string }> = {
  white: { name: 'White', css: '#f4efe1' },
  red: { name: 'Red', css: '#a3201d' },
  green: { name: 'Green', css: '#2f6b3a' },
  violet: { name: 'Violet', css: '#5b2a86' },
  rose: { name: 'Rose', css: '#d98aa8' },
  black: { name: 'Black', css: '#1d1d1d' },
  gold: { name: 'Gold', css: '#c9a227' },
  none: { name: 'None (no Mass)', css: 'transparent' },
};

/** The season that covers most of the month (judged on the 15th). */
export function seasonForMonth(year: number, month: number): Season {
  return liturgicalDay(year, month, 15).season;
}

export function seasonColor(year: number, month: number): LiturgicalColor {
  const season = seasonForMonth(year, month);
  if (season === 'Advent' || season === 'Lent') return 'violet';
  if (season === 'Ordinary Time') return 'green';
  if (season === 'Paschal Triduum') return 'red';
  return 'white';
}

const MAJOR_IDS = new Set(['ash-wednesday', 'palm-sunday', 'holy-thursday', 'good-friday', 'easter']);

export function isMajorDay(d: LiturgicalDay): boolean {
  if (MAJOR_IDS.has(d.id)) return true;
  if (d.id.startsWith('easter-octave')) return false;
  return d.kind === 'SOLEMNITY' || d.kind === 'COMMEMORATION' || (d.kind === 'FEAST' && d.level <= 5);
}

/** Solemnities, feasts of the Lord, and key days of the month, e.g. "Easter Sunday (April 5)". */
export function observancesInMonth(year: number, month: number): string[] {
  return liturgicalMonth(year, month)
    .filter(isMajorDay)
    .map((d) => `${d.title} (${MONTH_NAMES[month]} ${d.day})`);
}

/** Months containing Christmas or Easter Sunday draw much larger crowds. */
export function isHighHolyMonth(year: number, month: number): boolean {
  return month === 11 || toYMD(easter(year)).month === month;
}

export function monthLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month]} ${year}`;
}
