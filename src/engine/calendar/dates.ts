// Date arithmetic on whole days (UTC day numbers), so time zones and DST never shift a date.

export interface YMD {
  year: number;
  /** 0 = January */
  month: number;
  day: number;
}

/** Day number for a calendar date. */
export function dn(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month, day) / 86_400_000);
}

export function toYMD(n: number): YMD {
  const d = new Date(n * 86_400_000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

/** 0 = Sunday ... 6 = Saturday. (Day 0 = 1970-01-01, a Thursday.) */
export function weekday(n: number): number {
  return (((n + 4) % 7) + 7) % 7;
}

export function sundayOnOrBefore(n: number): number {
  return n - weekday(n);
}

/** The first Sunday strictly after n. */
export function sundayAfter(n: number): number {
  return n + 7 - weekday(n);
}

/** Easter Sunday (Gregorian computus, anonymous algorithm). */
export function easter(year: number): number {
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
  return dn(year, month - 1, day);
}

/** First Sunday of Advent: the fourth Sunday before Christmas (UNLYC 40). */
export function firstSundayOfAdvent(year: number): number {
  const christmas = dn(year, 11, 25);
  const w = weekday(christmas);
  return christmas - (w === 0 ? 7 : w) - 21;
}

/** Epiphany: January 6, or in the US the Sunday between January 2 and 8 (UNLYC 37). */
export function epiphany(year: number, onSunday: boolean): number {
  if (!onSunday) return dn(year, 0, 6);
  const jan2 = dn(year, 0, 2);
  return jan2 + ((7 - weekday(jan2)) % 7);
}

/**
 * Baptism of the Lord: the Sunday after Epiphany. Where Epiphany is moved to Sunday and falls on
 * January 7 or 8, the Baptism is celebrated on the following Monday (UNLYC 38).
 */
export function baptismOfTheLord(year: number, epiphanyOnSunday: boolean): number {
  const e = epiphany(year, epiphanyOnSunday);
  if (epiphanyOnSunday && toYMD(e).day >= 7) return e + 1;
  return sundayAfter(e);
}

/** Holy Family: the Sunday within the Octave of Christmas, or December 30 if there is none. */
export function holyFamily(year: number): number {
  for (let n = dn(year, 11, 26); n <= dn(year, 11, 31); n++) {
    if (weekday(n) === 0) return n;
  }
  return dn(year, 11, 30);
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ORDINALS = [
  '', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
  'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth',
  'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-First', 'Twenty-Second', 'Twenty-Third',
  'Twenty-Fourth', 'Twenty-Fifth', 'Twenty-Sixth', 'Twenty-Seventh', 'Twenty-Eighth',
  'Twenty-Ninth', 'Thirtieth', 'Thirty-First', 'Thirty-Second', 'Thirty-Third', 'Thirty-Fourth',
];

export function ordinal(n: number): string {
  return ORDINALS[n] ?? `${n}th`;
}

export function formatDate(n: number): string {
  const d = toYMD(n);
  return `${MONTH_NAMES[d.month]} ${d.day}`;
}
