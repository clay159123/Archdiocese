import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { GROUNDBREAKING_SHARE, HOLY_SEE_LIMIT, PHASES, campaignPotential, progress } from './cathedralProject';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const op = (s: GameState, o: Extract<GameAction, { type: 'CATHEDRAL_PROJECT' }>['op'], value?: number, tithe?: boolean) =>
  act(s, { type: 'CATHEDRAL_PROJECT', op: o, value, tithe });
const weeks = (s: GameState, n: number, decideFirst = true) => {
  for (let i = 0; i < n; i++) {
    if (decideFirst && s.cathedral.decision) s = op(s, 'decide', 0);
    s = act(s, { type: 'ADVANCE', mode: 'week' });
  }
  return s;
};

describe('building the cathedral', () => {
  it('fixes the design while the councils consider it, and they consent to a modest one', () => {
    let s = op(createStartingState(), 'consents');
    expect(s.cathedral.stage).toBe('consents');
    expect(s.cathedral.budget).toBeGreaterThan(20_000_000);
    expect(act(s, { type: 'SET_CATHEDRAL', key: 'size', value: '2500' }).cathedral.design.size).toBe(s.cathedral.design.size);
    s = weeks(s, 5);
    expect(s.cathedral.stage).toBe('permits');
  });

  it('refuses a design far beyond what the archdiocese can raise', () => {
    let s = createStartingState();
    for (const [k, v] of [['style', 'gothic'], ['size', '10000'], ['ornament', 'magnificent'], ['material', 'marble'], ['glass', 'master']] as const) {
      s = act(s, { type: 'SET_CATHEDRAL', key: k, value: v });
    }
    s = weeks(op(s, 'consents'), 5);
    expect(s.cathedral.stage).toBe('design');
    expect(s.cathedral.refusal).toMatch(/will not consent/);
  });

  it('raises pledges in a campaign, paid into the building fund over time', () => {
    let s = op(createStartingState(), 'test-skip');
    s = op(s, 'test-skip');
    expect(s.cathedral.stage).toBe('permits');
    const potential = campaignPotential(s);
    expect(potential).toBeGreaterThan(15_000_000);
    s = op(s, 'campaign', 0, true);
    expect(s.cathedral.fund.pledged).toBeGreaterThan(potential * 0.9);
    const before = s.cathedral.fund.balance;
    s = weeks(s, 10);
    expect(s.cathedral.fund.balance).toBeGreaterThan(before);
  });

  it('breaks ground only with enough in hand or pledged, and builds in phases to completion', () => {
    let s = op(op(createStartingState(), 'test-skip'), 'test-skip');
    s = op(s, 'test-skip'); // permits granted
    expect(s.cathedral.stage).toBe('ready');
    expect(op(s, 'ground').cathedral.stage).toBe('ready'); // nothing raised yet
    s = op(s, 'test-skip'); // funds supplied, ground broken
    expect(s.cathedral.stage).toBe('building');
    expect(s.cathedral.fund.balance + s.cathedral.fund.pledged).toBeGreaterThanOrEqual(GROUNDBREAKING_SHARE * s.cathedral.budget! - 1);
    for (let i = 0; i < PHASES.length; i++) s = op(s, 'test-skip');
    expect(s.cathedral.stage).toBe('complete');
    expect(progress(s.cathedral)).toBe(1);
  });

  it('slows when the fund runs dry, and waits for a decision', () => {
    let s = op(op(op(op(createStartingState(), 'test-skip'), 'test-skip'), 'test-skip'), 'test-skip');
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, balance: 0, pledged: 0 }, nextEvent: s.weekStart + 7 * 100 } };
    s = weeks(s, 2);
    expect(s.cathedral.stalled).toBe(true);
    expect(s.cathedral.phaseSpent).toBe(0);
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, balance: 50_000_000 }, decision: { event: 'overrun', roll: 0.9 } } };
    const spent = s.cathedral.spent;
    s = weeks(s, 1, false);
    expect(s.cathedral.spent).toBe(spent);
    s = op(s, 'decide', 0);
    expect(s.cathedral.costAdjust).toBeGreaterThan(0);
    s = weeks(s, 1, false);
    expect(s.cathedral.spent).toBeGreaterThan(spent);
  });

  it('needs the Holy See for a large loan, and moves treasury money only one way', () => {
    let s = op(op(op(createStartingState(), 'test-skip'), 'test-skip'), 'test-skip');
    s = op(s, 'campaign');
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, pledged: 40_000_000 } } };
    s = op(s, 'loan', HOLY_SEE_LIMIT + 5_000_000);
    expect(s.cathedral.loanPending).toBeTruthy();
    expect(s.cathedral.fund.loan).toBe(0);
    s = weeks(s, 13);
    expect(s.cathedral.fund.loan).toBeGreaterThan(0);
    const t = s.resources.treasury;
    s = op(s, 'transfer', 100_000);
    expect(s.resources.treasury).toBe(t - 100_000);
  });
});
