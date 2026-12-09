import { describe, expect, it } from 'vitest';
import { day1962, month1962 } from './index';

const d = (y: number, m: number, day: number) => day1962(y, m - 1, day);

describe('the calendar of 1962 (8b)', () => {
  it('numbers the Sundays after Easter from Low Sunday', () => {
    expect(d(2026, 4, 12).title).toMatch(/Low Sunday/);
    expect(d(2026, 4, 19).title).toBe('Second Sunday after Easter');
  });

  it('keeps Septuagesima, the Ember days, and Christ the King on the last Sunday of October', () => {
    expect(d(2026, 2, 1).title).toBe('Septuagesima Sunday');
    expect(d(2026, 2, 1).color).toBe('violet');
    expect(d(2026, 9, 23).title).toBe('Ember Wednesday of September');
    expect(d(2026, 10, 25).title).toMatch(/Christ the King/);
    expect(d(2027, 10, 31).title).toMatch(/Christ the King/);
  });

  it('resumes the Sundays after Epiphany when there are more than 24 after Pentecost', () => {
    expect(d(2026, 11, 8).title).toBe('Fifth Sunday after Epiphany (resumed)');
    expect(d(2026, 11, 22).title).toBe('Last Sunday after Pentecost');
  });

  it('a III class feast yields to a Lenten feria and is commemorated; Cum Sanctissima allows its Mass', () => {
    const day = d(2026, 3, 7);
    expect(day.title).toMatch(/Lent/);
    expect(day.commemorations.map((c) => c.title)).toContain('St. Thomas Aquinas, Confessor & Doctor');
    expect(day.options.some((o) => /Thomas Aquinas/.test(o.title))).toBe(true);
  });

  it('a III class feast outranks an Advent feria, which is commemorated as privileged', () => {
    const day = d(2025, 12, 2);
    expect(day.title).toMatch(/Bibiana/);
    expect(day.commemorations[0].privileged).toBe(true);
  });

  it('transfers an impeded I class feast: the Annunciation of 2024 fell in Holy Week', () => {
    expect(d(2024, 3, 25).title).toMatch(/Holy Week/);
    expect(d(2024, 4, 8).title).toMatch(/Annunciation/);
    expect(d(2023, 3, 20).title).toMatch(/St. Joseph/); // March 19, 2023 was a Sunday of Lent
  });

  it('a II class feast of the Lord takes the place of a II class Sunday', () => {
    expect(d(2026, 9, 13).title).toMatch(/Sunday/);
    expect(d(2020, 9, 14).title).toMatch(/Exaltation/); // a Monday
    expect(d(2025, 9, 14).title).toMatch(/Exaltation/); // a Sunday
  });

  it('offers a Requiem and the Saturday of Our Lady on IV class days', () => {
    const sat = d(2026, 7, 4);
    expect(sat.title).toBe('Saturday of Our Lady');
    expect(sat.options.some((o) => o.color === 'black')).toBe(true);
  });

  it('computes every day for twenty years without gaps', () => {
    for (let y = 2020; y < 2040; y++) {
      for (let m = 0; m < 12; m++) {
        for (const day of month1962(y, m)) {
          expect(day.title.length).toBeGreaterThan(0);
          expect([1, 2, 3, 4]).toContain(day.cls);
          expect(day.title).not.toMatch(/undefined/);
        }
      }
    }
  });
});
