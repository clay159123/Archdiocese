import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { delegateProblem, freeChurches, latin } from './latinMass';
import { dn } from './calendar/dates';
import { blockers } from './blockers';
import type { GameState } from '../types';

const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9, abuseOff: true });
const until = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = advance(s, 'week');
  return s;
};

describe('the Mass of 1962', () => {
  it('the existing group at St. Thérèse: its dispensation must be renewed by Rome, which is yours to ask', () => {
    let s = until(quiet(createStartingState(1)), dn(2026, 1, 8));
    const ev = s.events?.find((e) => e.kind === 'tlm-renewal');
    expect(ev).toBeDefined();
    expect(blockers(s).some((b) => /Latin Mass/.test(b.label))).toBe(true);
    s = gameReducer(s, { type: 'EVENT', id: ev!.id, choice: 'rome' });
    expect(latin(s).sites).toHaveLength(1);
    for (let i = 0; i < 9; i++) s = { ...advance(s, 'week'), events: [] };
    expect(s.log.some((l) => /Dicastery/.test(l.text))).toBe(true);
  });

  it('a church that is not a parish is yours: authorize it, or invite a society', () => {
    let s = quiet(createStartingState(1));
    const place = freeChurches(s)[0].id;
    s = gameReducer(s, { type: 'LATIN_MASS', op: 'authorize', place });
    expect(latin(s).sites.some((x) => x.place === place)).toBe(true);
    expect(freeChurches(s).some((c) => c.id === place)).toBe(false);
  });

  it('a delegate must know Latin and have been ordained before July 2021', () => {
    const s = createStartingState(1);
    expect(delegateProblem(s, 'tran')).toBeNull(); // Latin, ordained 2019
    expect(delegateProblem(s, 'reyes')).toMatch(/Latin/);
  });

  it('a non-parish cathedral becomes a place you may authorize', () => {
    let s = quiet(createStartingState(1));
    s = { ...s, parishes: s.parishes.map((p) => (p.id === 'cathedral' ? { ...p, church: true } : p)) };
    expect(freeChurches(s).some((c) => c.id === 'cathedral')).toBe(true);
  });
});
