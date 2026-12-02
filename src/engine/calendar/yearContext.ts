import type { CalendarSettings } from '../../types';
import {
  baptismOfTheLord,
  dn,
  easter,
  epiphany,
  firstSundayOfAdvent,
  holyFamily,
} from './dates';

/** Key dates of one civil year, from which every movable day is derived. */
export interface YearContext {
  year: number;
  settings: CalendarSettings;
  epiphany: number;
  baptism: number;
  ashWednesday: number;
  palmSunday: number;
  easter: number;
  ascension: number;
  pentecost: number;
  christTheKing: number;
  advent1: number;
  christmas: number;
  holyFamily: number;
}

export function yearContext(year: number, settings: CalendarSettings): YearContext {
  const e = easter(year);
  const advent1 = firstSundayOfAdvent(year);
  return {
    year,
    settings,
    epiphany: epiphany(year, settings.epiphanyOnSunday),
    baptism: baptismOfTheLord(year, settings.epiphanyOnSunday),
    ashWednesday: e - 46,
    palmSunday: e - 7,
    easter: e,
    ascension: settings.ascensionOnSunday ? e + 42 : e + 39,
    pentecost: e + 49,
    christTheKing: advent1 - 7,
    advent1,
    christmas: dn(year, 11, 25),
    holyFamily: holyFamily(year),
  };
}
