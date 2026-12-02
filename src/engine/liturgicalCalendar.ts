import type { Season } from '../types';

// Roman Rite, General Roman Calendar (current norms). Simplified to one season per month,
// judged on the 15th, with key observances in that month listed separately.

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const SEASON_COLORS: Record<Season, { name: string; css: string }> = {
  Advent: { name: 'Violet', css: '#5b2a86' },
  Christmas: { name: 'White', css: '#f4efe1' },
  'Ordinary Time': { name: 'Green', css: '#2f6b3a' },
  Lent: { name: 'Violet', css: '#5b2a86' },
  'Paschal Triduum': { name: 'White / Red', css: '#a3201d' },
  Easter: { name: 'White', css: '#f4efe1' },
};

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Easter Sunday (Gregorian computus, anonymous algorithm). */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** First Sunday of Advent: the fourth Sunday before Christmas. */
export function firstSundayOfAdvent(year: number): Date {
  const christmas = new Date(year, 11, 25);
  const dow = christmas.getDay();
  const fourthSunday = addDays(christmas, -(dow === 0 ? 7 : dow));
  return addDays(fourthSunday, -21);
}

/** Baptism of the Lord: the Sunday after January 6, which closes the Christmas season. */
export function baptismOfTheLord(year: number): Date {
  const jan6 = new Date(year, 0, 6);
  return addDays(jan6, 7 - jan6.getDay());
}

export function seasonOn(date: Date): Season {
  const year = date.getFullYear();
  const t = date.getTime();
  const christmas = new Date(year, 11, 25).getTime();
  if (t >= christmas) return 'Christmas';
  if (t >= firstSundayOfAdvent(year).getTime()) return 'Advent';
  if (t <= baptismOfTheLord(year).getTime()) return 'Christmas';

  const easter = easterSunday(year);
  const ashWednesday = addDays(easter, -46);
  const holyThursday = addDays(easter, -3);
  const pentecost = addDays(easter, 49);
  if (t >= ashWednesday.getTime() && t < holyThursday.getTime()) return 'Lent';
  if (t >= holyThursday.getTime() && t < easter.getTime()) return 'Paschal Triduum';
  if (t >= easter.getTime() && t <= pentecost.getTime()) return 'Easter';
  return 'Ordinary Time';
}

export function seasonForMonth(year: number, month: number): Season {
  return seasonOn(new Date(year, month, 15));
}

function formatDay(d: Date): string {
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
}

/** Major observances falling in the given month. */
export function observancesInMonth(year: number, month: number): string[] {
  const easter = easterSunday(year);
  const candidates: [string, Date][] = [
    ['Solemnity of Mary, Mother of God', new Date(year, 0, 1)],
    ['Baptism of the Lord', baptismOfTheLord(year)],
    ['Ash Wednesday', addDays(easter, -46)],
    ['Palm Sunday', addDays(easter, -7)],
    ['Easter Sunday', easter],
    ['Pentecost', addDays(easter, 49)],
    ['All Saints', new Date(year, 10, 1)],
    ['First Sunday of Advent', firstSundayOfAdvent(year)],
    ['Immaculate Conception', new Date(year, 11, 8)],
    ['Christmas', new Date(year, 11, 25)],
  ];
  return candidates
    .filter(([, d]) => d.getMonth() === month)
    .sort((a, b) => a[1].getTime() - b[1].getTime())
    .map(([name, d]) => `${name} (${formatDay(d)})`);
}

/** Months containing Christmas or Easter Sunday draw much larger crowds. */
export function isHighHolyMonth(year: number, month: number): boolean {
  return month === 11 || easterSunday(year).getMonth() === month;
}

export function monthLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month]} ${year}`;
}
