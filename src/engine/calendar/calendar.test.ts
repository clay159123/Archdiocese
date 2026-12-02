import { describe, expect, it } from 'vitest';
import { liturgicalDay, liturgicalYear } from './index';
import { dn, easter, firstSundayOfAdvent, toYMD } from './dates';

const day = (y: number, m: number, d: number) => liturgicalDay(y, m - 1, d);
const findId = (y: number, id: string) => {
  const d = liturgicalYear(y).find((x) => x.id === id);
  return d ? `${d.month + 1}/${d.day}` : null;
};

describe('computus and season anchors', () => {
  it('computes Easter', () => {
    const cases: [number, number, number][] = [
      [2022, 4, 17], [2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2035, 3, 25], [2038, 4, 25],
    ];
    for (const [y, m, d] of cases) expect(toYMD(easter(y))).toEqual({ year: y, month: m - 1, day: d });
  });
  it('computes the First Sunday of Advent', () => {
    expect(toYMD(firstSundayOfAdvent(2025))).toEqual({ year: 2025, month: 10, day: 30 });
    expect(toYMD(firstSundayOfAdvent(2028))).toEqual({ year: 2028, month: 11, day: 3 });
  });
});

describe('2026 (US)', () => {
  it('places movable celebrations', () => {
    expect(findId(2026, 'epiphany')).toBe('1/4');
    expect(findId(2026, 'baptism')).toBe('1/11');
    expect(findId(2026, 'ash-wednesday')).toBe('2/18');
    expect(findId(2026, 'easter')).toBe('4/5');
    expect(findId(2026, 'ascension')).toBe('5/17');
    expect(findId(2026, 'pentecost')).toBe('5/24');
    expect(findId(2026, 'mary-mother-church')).toBe('5/25');
    expect(findId(2026, 'trinity')).toBe('5/31');
    expect(findId(2026, 'corpus-christi')).toBe('6/7');
    expect(findId(2026, 'sacred-heart')).toBe('6/12');
    expect(findId(2026, 'christ-the-king')).toBe('11/22');
    expect(findId(2026, 'holy-family')).toBe('12/27');
  });
  it('numbers Ordinary Time', () => {
    expect(day(2026, 1, 18).title).toBe('Second Sunday in Ordinary Time');
    expect(day(2026, 2, 15).title).toBe('Sixth Sunday in Ordinary Time');
    expect(day(2026, 5, 25).options).toEqual([]);
    expect(day(2026, 5, 26).id).toBe('philip-neri');
    expect(day(2026, 5, 27).title).toBe('Wednesday of the Eighth Week in Ordinary Time');
    expect(day(2026, 11, 15).title).toBe('Thirty-Third Sunday in Ordinary Time');
  });
  it('names Lent and the rose Sundays', () => {
    expect(day(2026, 3, 15).title).toBe('Fourth Sunday of Lent (Laetare Sunday)');
    expect(day(2026, 3, 15).altColors).toContain('rose');
    expect(day(2026, 12, 13).title).toBe('Third Sunday of Advent (Gaudete Sunday)');
  });
  it('turns Lenten memorials into commemorations', () => {
    const patrick = day(2026, 3, 17);
    expect(patrick.title).toBe('Tuesday of the Fourth Week of Lent');
    expect(patrick.options.map((o) => [o.id, o.kind])).toEqual([['patrick', 'COMMEMORATION']]);
    expect(day(2026, 3, 19).id).toBe('joseph');
  });
  it('uses lectionary cycles', () => {
    expect(day(2026, 6, 1).sundayCycle).toBe('A');
    expect(day(2026, 6, 1).weekdayCycle).toBe('II');
    expect(day(2026, 11, 29).sundayCycle).toBe('B');
    expect(day(2026, 11, 29).weekdayCycle).toBe('I');
  });
  it('applies holy days of obligation and penance', () => {
    expect(day(2026, 1, 1).holyDayOfObligation).toBe(true); // Thursday
    expect(day(2026, 8, 15).holyDayOfObligation).toBe(false); // Saturday: abrogated
    expect(day(2026, 12, 8).holyDayOfObligation).toBe(true);
    expect(day(2026, 2, 18).penance).toBe('FAST_AND_ABSTINENCE');
    expect(day(2026, 2, 20).penance).toBe('ABSTINENCE');
    expect(day(2026, 4, 3).penance).toBe('FAST_AND_ABSTINENCE');
    expect(day(2026, 4, 10).penance).toBeNull(); // Friday in the Octave of Easter
    expect(day(2026, 7, 10).penance).toBe('FRIDAY_PENANCE');
  });
  it('keeps the US proper calendar', () => {
    expect(day(2026, 1, 22).id).toBe('day-of-prayer-unborn');
    expect(day(2026, 7, 14).id).toBe('kateri-tekakwitha');
    expect(day(2026, 12, 12).id).toBe('our-lady-guadalupe');
    expect(day(2026, 12, 12).kind).toBe('FEAST');
  });
  it('raises the archdiocesan patron to a feast', () => {
    expect(day(2026, 8, 11).kind).toBe('FEAST');
  });
});

describe('transfers and coincidences', () => {
  it('moves the Immaculate Conception off a Sunday of Advent (2024)', () => {
    expect(day(2024, 12, 8).title).toBe('Second Sunday of Advent');
    expect(day(2024, 12, 9).id).toBe('immaculate-conception');
    expect(day(2024, 12, 9).holyDayOfObligation).toBe(true); // the obligation transfers too (2024 ruling)
  });
  it('moves the Annunciation out of Holy Week (2024)', () => {
    expect(findId(2024, 'annunciation')).toBe('4/8');
  });
  it('moves the Annunciation out of the Easter Octave (2035)', () => {
    expect(findId(2035, 'annunciation')).toBe('4/2');
  });
  it('moves St. Joseph off a Sunday of Lent (2023) and out of Holy Week (2035, 2008)', () => {
    expect(findId(2023, 'joseph')).toBe('3/20');
    expect(findId(2035, 'joseph')).toBe('3/17');
    expect(findId(2008, 'joseph')).toBe('3/15');
  });
  it('lets the Sacred Heart displace the Nativity of St. John the Baptist (2022)', () => {
    expect(day(2022, 6, 24).id).toBe('sacred-heart');
    expect(findId(2022, 'nativity-john-baptist')).toBe('6/23');
  });
  it('makes coinciding obligatory memorials optional (Immaculate Heart, 2026)', () => {
    const d = day(2026, 6, 13);
    expect(d.kind).toBe('WEEKDAY');
    expect(d.options.map((o) => o.id)).toEqual(expect.arrayContaining(['anthony-padua', 'immaculate-heart']));
  });
  it('lets feasts of the Lord replace an Ordinary Time Sunday', () => {
    expect(day(2025, 2, 2).id).toBe('presentation');
    expect(day(2025, 11, 9).id).toBe('dedication-lateran');
    expect(day(2025, 11, 2).id).toBe('all-souls');
  });
  it('omits a saint’s feast on a Sunday', () => {
    expect(day(2027, 12, 26).id).toBe('holy-family'); // St. Stephen omitted
  });
  it('puts Holy Family on December 30 when Christmas is a Sunday (2022)', () => {
    expect(findId(2022, 'holy-family')).toBe('12/30');
  });
  it('handles Epiphany on January 7 or 8 (2029)', () => {
    expect(findId(2029, 'epiphany')).toBe('1/7');
    expect(findId(2029, 'baptism')).toBe('1/8');
  });
  it('moves the Day of Prayer to January 23 when January 22 is a Sunday (2023)', () => {
    expect(findId(2023, 'day-of-prayer-unborn')).toBe('1/23');
  });
});

// Checked against the USCCB "Liturgical Calendar for the Dioceses of the United States of America
// 2027" (emendation of February 2026). A day-by-day comparison of all 398 days from November 29,
// 2026 to December 31, 2027 matched except for this archdiocese's own proper feasts.
describe('Mary, Mother of the Church', () => {
  it('prevails over any memorial it meets, which is omitted', () => {
    let coincidences = 0;
    for (let y = 2000; y <= 2100; y++) {
      const e = toYMD(easter(y) + 50);
      const d = day(y, e.month + 1, e.day);
      if (d.level < 10) continue; // a feast or solemnity (e.g. the Visitation, May 31) outranks it
      expect(d.id).toBe('mary-mother-church');
      expect(d.options).toEqual([]);
      if (d.notes.some((n) => n.includes('prevails'))) coincidences++;
    }
    expect(coincidences).toBeGreaterThan(0);
  });
});

describe('USCCB Liturgical Calendar 2027', () => {
  it('transfers the Annunciation from Holy Thursday to Monday, April 5', () => {
    expect(day(2027, 3, 25).id).toBe('holy-thursday');
    expect(findId(2027, 'annunciation')).toBe('4/5');
  });
  it('places the Ascension by province', () => {
    expect(findId(2027, 'ascension')).toBe('5/9');
    const thursday = liturgicalYear(2027, { epiphanyOnSunday: true, ascensionOnSunday: false, corpusChristiOnSunday: true });
    const asc = thursday.find((d) => d.id === 'ascension')!;
    expect([asc.month + 1, asc.day, asc.holyDayOfObligation]).toEqual([5, 6, true]);
  });
  it('makes the Immaculate Heart optional when it meets St. Boniface (June 5)', () => {
    const d = day(2027, 6, 5);
    expect(d.kind).toBe('WEEKDAY');
    expect(d.options.map((o) => o.id)).toEqual(expect.arrayContaining(['immaculate-heart', 'boniface', 'saturday-mary']));
  });
  it('lifts the All Saints obligation on a Monday', () => {
    expect(day(2027, 11, 1).id).toBe('all-saints');
    expect(day(2027, 11, 1).holyDayOfObligation).toBe(false);
  });
  it('omits Our Lady of Guadalupe on the Third Sunday of Advent', () => {
    expect(day(2027, 12, 12).title).toBe('Third Sunday of Advent (Gaudete Sunday)');
    expect(findId(2027, 'our-lady-guadalupe')).toBeNull();
  });
  it('includes St. John Henry Newman on October 9', () => {
    expect(day(2027, 10, 9).options.map((o) => o.id)).toEqual(
      expect.arrayContaining(['denis', 'john-leonardi', 'john-henry-newman', 'saturday-mary']),
    );
  });
  it('gives Holy Saturday the color of the Easter Vigil, and ranks Easter as a Solemnity', () => {
    expect(day(2027, 3, 27).color).toBe('white');
    expect(day(2027, 3, 28).kind).toBe('SOLEMNITY');
  });
  it('offers the Thanksgiving Day Mass', () => {
    expect(day(2027, 11, 25).options.map((o) => o.title)).toEqual(['St. Catherine of Alexandria, Virgin and Martyr', 'Thanksgiving Day']);
  });
});

describe('every year resolves', () => {
  it('produces a celebration for every day 2000-2100', () => {
    for (let y = 2000; y <= 2100; y++) {
      const days = liturgicalYear(y);
      expect(days.length).toBe(dn(y, 11, 31) - dn(y, 0, 1) + 1);
      for (const s of ['easter', 'pentecost', 'christ-the-king', 'joseph', 'annunciation', 'immaculate-conception', 'nativity-john-baptist', 'peter-paul', 'assumption', 'all-saints']) {
        expect(days.filter((d) => d.id === s).length, `${s} in ${y}`).toBe(1);
      }
    }
  });
});
