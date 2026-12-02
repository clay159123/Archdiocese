import type { Season } from '../../types';
import type { Candidate } from './candidate';
import type { YearContext } from './yearContext';
import { ordinal, sundayOnOrBefore, toYMD, weekday, WEEKDAY_NAMES } from './dates';

const NORMS = 'Universal Norms on the Liturgical Year and the Calendar';

export function seasonOf(n: number, ctx: YearContext): Season {
  if (n >= ctx.christmas) return 'Christmas';
  if (n >= ctx.advent1) return 'Advent';
  if (n <= ctx.baptism) return 'Christmas';
  if (n >= ctx.ashWednesday && n < ctx.easter - 2) return 'Lent';
  if (n >= ctx.easter - 2 && n < ctx.easter) return 'Paschal Triduum';
  if (n >= ctx.easter && n <= ctx.pentecost) return 'Easter';
  return 'Ordinary Time';
}

function make(
  id: string,
  title: string,
  partial: Partial<Candidate> & Pick<Candidate, 'kind' | 'level' | 'color'>,
): Candidate {
  return { id, title, altColors: [], isLord: false, temporal: true, notes: [], source: NORMS, ...partial };
}

/** Week number in Ordinary Time (UNLYC 43-44). */
export function ordinaryTimeWeek(n: number, ctx: YearContext): number {
  if (n < ctx.ashWednesday) {
    return 1 + Math.floor((n - sundayOnOrBefore(ctx.baptism)) / 7);
  }
  return 34 - Math.floor((ctx.christTheKing - sundayOnOrBefore(n)) / 7);
}

/** The seasonal (Proper of Time) day for date n. */
export function temporalDay(n: number, ctx: YearContext): Candidate {
  const w = weekday(n);
  const wd = WEEKDAY_NAMES[w];
  const { day, month } = toYMD(n);
  const e = ctx.easter;

  // Christmas Day and its octave.
  if (n === ctx.christmas) {
    return make('nativity', 'The Nativity of the Lord (Christmas)', {
      kind: 'SOLEMNITY', level: 2, color: 'white', isLord: true,
    });
  }
  if (n > ctx.christmas) {
    if (w === 0) {
      return make('christmas-octave-sunday', 'Sunday within the Octave of the Nativity of the Lord', {
        kind: 'SUNDAY', level: 6, color: 'white',
      });
    }
    return make(`christmas-octave-${day}`, `${ordinal(day - 24)} Day within the Octave of the Nativity of the Lord`, {
      kind: 'WEEKDAY', level: 9, color: 'white',
    });
  }

  // Advent.
  if (n >= ctx.advent1) {
    const week = 1 + Math.floor((n - ctx.advent1) / 7);
    if (w === 0) {
      const gaudete = week === 3;
      return make(`advent-${week}`, `${ordinal(week)} Sunday of Advent${gaudete ? ' (Gaudete Sunday)' : ''}`, {
        kind: 'SUNDAY', level: 2, color: 'violet', altColors: gaudete ? ['rose'] : [],
        notes: gaudete ? ['Rose may be used (GIRM 346f).'] : [],
      });
    }
    if (month === 11 && day >= 17) {
      return make(`advent-dec-${day}`, `Advent Weekday (December ${day})`, {
        kind: 'WEEKDAY', level: 9, color: 'violet',
        notes: day === 24 ? ['The Vigil Mass of Christmas is celebrated in the evening.'] : [],
      });
    }
    return make(`advent-${week}-${w}`, `${wd} of the ${ordinal(week)} Week of Advent`, {
      kind: 'WEEKDAY', level: 13, color: 'violet',
    });
  }

  // Christmas Time in January (Mary, Mother of God, Epiphany, and the Baptism are celebrations).
  if (n <= ctx.baptism) {
    if (month === 0 && day === 1) {
      return make('christmas-octave-day', 'Octave Day of the Nativity of the Lord', {
        kind: 'WEEKDAY', level: 9, color: 'white',
      });
    }
    if (w === 0) {
      return make('christmas-2', 'Second Sunday after the Nativity', {
        kind: 'SUNDAY', level: 6, color: 'white',
      });
    }
    const afterEpiphany = n > ctx.epiphany;
    return make(`christmas-weekday-${day}`, afterEpiphany ? `${wd} after Epiphany` : `Christmas Weekday (January ${day})`, {
      kind: 'WEEKDAY', level: 13, color: 'white',
    });
  }

  // Lent and Holy Week.
  if (n >= ctx.ashWednesday && n < e) {
    if (n === ctx.ashWednesday) {
      return make('ash-wednesday', 'Ash Wednesday', {
        kind: 'WEEKDAY', level: 2, color: 'violet',
        notes: ['Day of fast and abstinence.'],
      });
    }
    if (n < ctx.ashWednesday + 4) {
      return make(`ash-${w}`, `${wd} after Ash Wednesday`, { kind: 'WEEKDAY', level: 9, color: 'violet' });
    }
    if (n === ctx.palmSunday) {
      return make('palm-sunday', 'Palm Sunday of the Passion of the Lord', {
        kind: 'SUNDAY', level: 2, color: 'red', isLord: true,
      });
    }
    if (n > ctx.palmSunday) {
      if (n === e - 3) {
        return make('holy-thursday', 'Thursday of Holy Week (Holy Thursday)', {
          kind: 'WEEKDAY', level: 2, color: 'white',
          notes: [
            'The Chrism Mass is celebrated by the bishop with his priests (white).',
            'Lent ends before the evening Mass of the Lord’s Supper, which begins the Paschal Triduum (white).',
          ],
        });
      }
      if (n === e - 2) {
        return make('good-friday', 'Friday of the Passion of the Lord (Good Friday)', {
          kind: 'TRIDUUM', level: 1, color: 'red', isLord: true,
          notes: ['No Mass is celebrated; the Celebration of the Lord’s Passion is held.', 'Day of fast and abstinence.'],
        });
      }
      if (n === e - 1) {
        return make('holy-saturday', 'Holy Saturday', {
          kind: 'TRIDUUM', level: 1, color: 'white',
          notes: [
            'No Mass is celebrated during the day; the altar is left bare.',
            'The color given is for the Easter Vigil, celebrated after nightfall.',
          ],
        });
      }
      return make(`holy-week-${w}`, `${wd} of Holy Week`, { kind: 'WEEKDAY', level: 2, color: 'violet' });
    }
    const week = Math.floor((n - (ctx.ashWednesday + 4)) / 7) + 1;
    if (w === 0) {
      const laetare = week === 4;
      return make(`lent-${week}`, `${ordinal(week)} Sunday of Lent${laetare ? ' (Laetare Sunday)' : ''}`, {
        kind: 'SUNDAY', level: 2, color: 'violet', altColors: laetare ? ['rose'] : [],
        notes: laetare ? ['Rose may be used (GIRM 346f).'] : [],
      });
    }
    return make(`lent-${week}-${w}`, `${wd} of the ${ordinal(week)} Week of Lent`, {
      kind: 'WEEKDAY', level: 9, color: 'violet',
    });
  }

  // Easter Time.
  if (n >= e && n <= ctx.pentecost) {
    if (n === e) {
      return make('easter', 'Easter Sunday of the Resurrection of the Lord', {
        kind: 'SOLEMNITY', level: 1, color: 'white', isLord: true,
      });
    }
    if (n < e + 7) {
      return make(`easter-octave-${w}`, `${wd} within the Octave of Easter`, {
        kind: 'SOLEMNITY', level: 2, color: 'white',
      });
    }
    if (n === e + 7) {
      return make('divine-mercy', 'Second Sunday of Easter (Sunday of Divine Mercy)', {
        kind: 'SUNDAY', level: 2, color: 'white',
      });
    }
    if (n === ctx.pentecost) {
      return make('pentecost', 'Pentecost Sunday', { kind: 'SOLEMNITY', level: 2, color: 'red', isLord: true });
    }
    const week = Math.floor((n - e) / 7) + 1;
    if (w === 0) {
      return make(`easter-${week}`, `${ordinal(week)} Sunday of Easter`, { kind: 'SUNDAY', level: 2, color: 'white' });
    }
    return make(`easter-${week}-${w}`, `${wd} of the ${ordinal(week)} Week of Easter`, {
      kind: 'WEEKDAY', level: 13, color: 'white',
    });
  }

  // Ordinary Time.
  const week = ordinaryTimeWeek(n, ctx);
  if (w === 0) {
    return make(`ot-${week}`, `${ordinal(week)} Sunday in Ordinary Time`, { kind: 'SUNDAY', level: 6, color: 'green' });
  }
  return make(`ot-${week}-${w}`, `${wd} of the ${ordinal(week)} Week in Ordinary Time`, {
    kind: 'WEEKDAY', level: 13, color: 'green',
  });
}

