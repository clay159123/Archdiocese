import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { actionBlockedReason } from './actions';
import { dn, weekday } from './calendar/dates';
import { weekHasNotableDay } from './time';

describe('weekly turns', () => {
  it('starts on the First Sunday of Advent 2026', () => {
    const s = createStartingState(1);
    expect(s.weekStart).toBe(dn(2026, 10, 29));
    expect(weekday(s.weekStart)).toBe(0);
  });

  it('advances one week at a time, always to a Sunday', () => {
    let s = createStartingState(1);
    for (let i = 0; i < 60; i++) {
      const before = s.weekStart;
      s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
      expect(s.weekStart - before).toBe(7);
      expect(weekday(s.weekStart)).toBe(0);
      expect(s.lastReport?.weeks).toBe(1);
    }
  });

  it('stops a skip at a week with a major celebration', () => {
    let s = createStartingState(1);
    for (let i = 0; i < 30; i++) {
      const before = s.weekStart;
      s = gameReducer(s, { type: 'ADVANCE', mode: 'feast' });
      const weeks = (s.weekStart - before) / 7;
      expect(s.lastReport?.weeks).toBe(weeks);
      // Every week skipped over had no major celebration; the stopping week has one (or the cap was hit).
      for (let w = 1; w < weeks; w++) expect(weekHasNotableDay(before + 7 * w)).toBe(false);
      expect(weekHasNotableDay(s.weekStart) || weeks === 26).toBe(true);
    }
  });

  it('allows one decision per week', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'TAKE_ACTION', action: 'outreach' });
    expect(actionBlockedReason(s, 'appeal')).toMatch(/already made/);
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'appeal')).toBeNull();
  });

  it('limits a parish to one mission a year', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'TAKE_ACTION', action: 'mission', parishId: 'st-brigid' });
    for (let i = 0; i < 51; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'mission', 'st-brigid')).toMatch(/wait 1 more/);
    expect(actionBlockedReason(s, 'mission', 'st-joseph')).toBeNull();
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'mission', 'st-brigid')).toBeNull();
  });
});
