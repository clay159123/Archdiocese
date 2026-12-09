import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { actionBlockedReason } from './actions';
import { dn, weekday } from './calendar/dates';
import { weekHasNotableDay } from './time';
import type { GameState } from '../types';

describe('weekly turns', () => {
  it('starts on the First Sunday of Advent 2026', () => {
    const s = createStartingState(1);
    expect(s.weekStart).toBe(dn(2025, 11, 28));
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
      const matter = (s.matters ?? []).some((m) => m.week === s.weekStart) || (s.events ?? []).some((e) => e.week === s.weekStart);
      expect(weekHasNotableDay(s.weekStart) || matter || weeks === 26).toBe(true);
    }
  });

  it('allows one decision per week, or two with a capable Vicar General', () => {
    let s = gameReducer(createStartingState(1), { type: 'APPOINT', office: 'vicarGeneral', id: null });
    s = gameReducer(s, { type: 'TAKE_ACTION', action: 'outreach' });
    expect(actionBlockedReason(s, 'appeal')).toMatch(/already made/);
    // Fr. Doyle as Vicar General (administration 7): a second decision
    const t = gameReducer(gameReducer(createStartingState(1), { type: 'TAKE_ACTION', action: 'outreach' }), { type: 'APPOINT', office: 'vicarGeneral', id: 'doyle' });
    expect(actionBlockedReason(t, 'appeal')).toBeNull();
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'appeal')).toBeNull();
  });

  it('limits a parish to one mission a year', () => {
    let s: GameState = { ...createStartingState(1), parishCare: undefined }; // you decide, not the curia
    s = gameReducer(s, { type: 'TAKE_ACTION', action: 'mission', parishId: 'st-brigid' });
    for (let i = 0; i < 51; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'mission', 'st-brigid')).toMatch(/wait 1 more/);
    expect(actionBlockedReason(s, 'mission', 'st-joseph')).toBeNull();
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(actionBlockedReason(s, 'mission', 'st-brigid')).toBeNull();
  });
});

describe('test mode treasury', () => {
  it('sets the treasury to a typed amount', async () => {
    const { parseMoney } = await import('../components/ResourceBar');
    expect(parseMoney('1,250,000')).toBe(1_250_000);
    expect(parseMoney('$5m')).toBe(5_000_000);
    expect(parseMoney('500k')).toBe(500_000);
    expect(parseMoney('1.5b')).toBe(1_500_000_000);
    expect(parseMoney('-2m')).toBe(-2_000_000);
    expect(parseMoney('lots')).toBeNull();
    expect(gameReducer(createStartingState(1), { type: 'TEST_SET_FUNDS', amount: 42_000_000 }).resources.treasury).toBe(42_000_000);
  });
});
