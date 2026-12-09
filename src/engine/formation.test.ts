import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { dimsOf, recommend } from './formation';
import { dn } from './calendar/dates';
import { blockers } from './blockers';
import type { GameState } from '../types';

const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9, abuseOff: true });
const until = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = advance(s, 'week');
  return s;
};
const decide = (s: GameState, id: string, choice: string) => gameReducer(s, { type: 'EVENT', id, choice });

describe('formation, man by man', () => {
  it('April brings an evaluation for each man, and the scrutinies for those to be ordained', () => {
    let s = quiet(createStartingState(1));
    s = { ...s, delegation: { modes: {} } };
    s = until(s, dn(2026, 3, 16));
    const evals = (s.events ?? []).filter((e) => e.kind === 'evaluation');
    expect(evals.length).toBe(s.seminary!.seminarians.length);
    // Byrne is in his fifth year: not yet. No scrutinies in 2026.
    expect((s.events ?? []).some((e) => e.kind === 'scrutinies')).toBe(false);
  });

  it('an evaluation, then the summer; in August he grows and advances', () => {
    let s = quiet(createStartingState(1));
    s = { ...s, delegation: { modes: {} } };
    s = until(s, dn(2026, 3, 16));
    const m = s.seminary!.seminarians.find((x) => x.id === 'castillo')!;
    const before = dimsOf(m);
    const ev = s.events!.find((e) => e.kind === 'evaluation' && e.data?.seminarian === 'castillo')!;
    s = decide(s, ev.id, 'advance');
    const summer = s.events!.find((e) => e.kind === 'evaluation' && e.data?.seminarian === 'castillo')!;
    expect(summer.step).toBe(1);
    s = decide(s, summer.id, 'cpe');
    s = until({ ...s, events: [] }, dn(2026, 7, 20));
    const after = s.seminary!.seminarians.find((x) => x.id === 'castillo')!;
    expect(after.year).toBe(m.year + 1);
    expect(dimsOf(after).pastoral).toBeGreaterThan(before.pastoral + 1);
    expect(after.summers).toContain('cpe');
  });

  it('the scrutinies are yours and hold the week; waiting keeps him from orders this year', () => {
    let s = quiet(createStartingState(1));
    s = { ...s, seminary: { ...s.seminary!, seminarians: s.seminary!.seminarians.map((m) => (m.id === 'byrne' ? { ...m, year: 6 } : m)) } };
    s = gameReducer(s, { type: 'SET_DELEGATION', key: 'preset', value: 'most' });
    s = until(s, dn(2026, 3, 16));
    const scrut = s.events!.find((e) => e.kind === 'scrutinies')!;
    expect(scrut).toBeDefined();
    expect(blockers(s).length).toBeGreaterThan(0);
    s = decide(s, scrut.id, 'wait');
    expect(s.seminary!.seminarians.find((m) => m.id === 'byrne')?.hold).toBe(2026);
    s = until({ ...s, events: [] }, dn(2026, 5, 30));
    expect(s.clergy.some((c) => c.id === 'byrne')).toBe(false);
  });

  it('the rector recommends from the four dimensions', () => {
    const s = createStartingState(1);
    const m = s.seminary!.seminarians[0];
    expect(recommend({ ...m, dims: { human: 1.5, spiritual: 6, intellectual: 6, pastoral: 6 } })).toBe('dismiss');
    expect(recommend({ ...m, dims: { human: 6, spiritual: 2.5, intellectual: 6, pastoral: 6 } })).toBe('away');
    expect(recommend({ ...m, dims: { human: 7, spiritual: 7, intellectual: 7, pastoral: 7 } })).toBe('advance');
  });

  it('delegated, the rector handles evaluations and the summer himself', () => {
    let s = quiet(createStartingState(1));
    s = gameReducer(s, { type: 'SET_DELEGATION', key: 'formation', value: 'delegate' });
    s = until(s, dn(2026, 3, 16));
    expect((s.events ?? []).some((e) => e.kind === 'evaluation')).toBe(false);
    expect(s.seminary!.seminarians.every((m) => m.summer || m.awayUntil)).toBe(true);
  });
});
