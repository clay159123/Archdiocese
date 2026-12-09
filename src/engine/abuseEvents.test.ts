import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import type { GameState } from '../types';

const card = (s: GameState, kind: string) => s.events?.find((e) => e.kind === kind)!;
const decide = (s: GameState, kind: string, choice: string) => gameReducer(s, { type: 'EVENT', id: card(s, kind).id, choice });
const withAllegation = (finding: string, priest = 'reyes'): GameState => {
  const s = gameReducer({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined }, { type: 'TEST_EVENT', kind: 'allegation' });
  return { ...s, events: s.events!.map((e) => (e.kind === 'allegation' ? { ...e, data: { ...e.data, priest, name: 'x', finding } } : e)) };
};

describe('abuse allegations', () => {
  it('the Charter: report, leave, review board; credible means removal and Rome', () => {
    let s = withAllegation('credible');
    s = decide(s, 'allegation', 'charter');
    expect(s.clergy.find((c) => c.id === 'reyes')?.leave?.kind).toBe('investigation');
    s = decide(s, 'allegation', 'remove');
    expect(s.clergy.some((c) => c.id === 'reyes')).toBe(false);
    expect(s.credibleList).toHaveLength(1);
    expect(card(s, 'allegation').step).toBe(2);
  });

  it('a priest not found guilty is restored, his good name with him', () => {
    let s = withAllegation('false');
    s = decide(s, 'allegation', 'charter');
    s = decide(s, 'allegation', 'restore');
    const c = s.clergy.find((x) => x.id === 'reyes')!;
    expect(c.status).toBe('active');
    expect(c.leave).toBeUndefined();
  });

  it('silence is often found out, and it is worse', () => {
    let worst = Infinity;
    for (const seed of [1, 2, 3, 4, 5]) {
      let s: GameState = withAllegation('credible');
      s = { ...s, rngSeed: seed * 7919 };
      s = decide(s, 'allegation', 'quiet');
      for (let i = 0; i < 45; i++) s = { ...advance(s, 'week'), events: [], matters: [] };
      if (s.log.some((l) => /knew of the allegation/.test(l.text))) worst = Math.min(worst, s.resources.engagement);
    }
    expect(worst).toBeLessThan(45);
  });

  it('a lookback window: Chapter 11 pays a survivors’ trust over five years', () => {
    let s = gameReducer({ ...createStartingState(1), nextCrisis: 1e9 }, { type: 'TEST_EVENT', kind: 'lookback' });
    s = decide(s, 'lookback', 'chapter11');
    expect(s.bankruptcy).toBe(true);
    expect((s.scheduled ?? []).filter((e) => e.kind === 'trust-payment')).toHaveLength(5);
  });

  it('is exceedingly rare, and can be turned off', () => {
    let allegations = 0;
    let s: GameState = { ...createStartingState(11), nextCrisis: 1e9 };
    for (let i = 0; i < 52 * 30; i++) {
      s = advance(s, 'week');
      allegations += (s.events ?? []).filter((e) => e.kind === 'allegation' && e.week === s.weekStart && !e.step).length;
      s = { ...s, events: [], matters: [], retirements: [] };
    }
    expect(allegations).toBeLessThanOrEqual(5);
    let off: GameState = { ...createStartingState(11, { abuse: false }), nextCrisis: 1e9 };
    expect(off.abuseOff).toBe(true);
    for (let i = 0; i < 52 * 10; i++) {
      off = advance(off, 'week');
      expect((off.events ?? []).some((e) => ['allegation', 'lookback', 'vos-estis'].includes(e.kind))).toBe(false);
      off = { ...off, events: [], matters: [], retirements: [] };
    }
  }, 60000);
});
