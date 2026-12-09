import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { dn } from './calendar/dates';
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
    let s = op(createStartingState(1), 'consents');
    expect(s.cathedral.stage).toBe('consents');
    expect(s.cathedral.budget).toBeGreaterThan(20_000_000);
    expect(act(s, { type: 'SET_CATHEDRAL', key: 'size', value: '2500' }).cathedral.design.size).toBe(s.cathedral.design.size);
    s = weeks(s, 5);
    expect(s.cathedral.stage).toBe('permits');
  });

  it('refuses a design far beyond what the archdiocese can raise', () => {
    let s = createStartingState(1);
    for (const [k, v] of [['style', 'gothic'], ['size', '10000'], ['ornament', 'magnificent'], ['material', 'marble'], ['glass', 'master']] as const) {
      s = act(s, { type: 'SET_CATHEDRAL', key: k, value: v });
    }
    s = weeks(op(s, 'consents'), 5);
    expect(s.cathedral.stage).toBe('design');
    expect(s.cathedral.refusal).toMatch(/will not consent/);
  });

  it('raises pledges in a campaign, paid into the building fund over time', () => {
    let s = op(createStartingState(1), 'test-skip');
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
    let s = op(op(createStartingState(1), 'test-skip'), 'test-skip');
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
    let s = op(op(op(op(createStartingState(1), 'test-skip'), 'test-skip'), 'test-skip'), 'test-skip');
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, balance: 0, pledged: 0 }, nextEvent: s.weekStart + 7 * 100 } };
    // Advance without answering anything: a benefactor who turns up would refill the fund.
    for (let i = 0; i < 3; i++) {
      s = { ...s, cathedral: { ...s.cathedral, decision: undefined } };
      s = act(s, { type: 'ADVANCE', mode: 'week' });
    }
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
    let s = op(op(op(createStartingState(1), 'test-skip'), 'test-skip'), 'test-skip');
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

describe('dedicating the cathedral', () => {
  const built = () => {
    let s = createStartingState(1);
    for (let i = 0; i < 4 + PHASES.length; i++) s = op(s, 'test-skip');
    return s;
  };

  it('lays the cornerstone with its inscription at groundbreaking', () => {
    let s = act(createStartingState(1), { type: 'SET_CATHEDRAL', key: 'inscription', value: 'nisi' });
    for (let i = 0; i < 4; i++) s = op(s, 'test-skip');
    expect(s.log.some((l) => /foundation stone.*Nisi Dominus/.test(l.text))).toBe(true);
  });

  it('needs the Holy See’s decree, then a Sunday that is allowed', async () => {
    let s = built();
    expect(s.cathedral.stage).toBe('complete');
    const { dedicationSundays } = await import('./cathedralProject');
    expect(op(s, 'schedule', s.weekStart + 28).cathedral.dedicationWeek).toBeUndefined(); // no decree yet
    s = op(s, 'decree');
    s = weeks(s, 11);
    expect(s.cathedral.decree).toBe(true);
    const { weekDays } = await import('./time');
    const sundays = dedicationSundays(s);
    expect(sundays.length).toBeGreaterThan(15);
    for (const w of sundays) expect(['easter', 'pentecost', 'palm-sunday']).not.toContain(weekDays(w)[0].id);
    s = op(s, 'schedule', sundays[0]);
    expect(s.cathedral.dedicationWeek).toBe(sundays[0]);
    s = weeks(s, (sundays[0] - s.weekStart) / 7);
    expect(s.cathedral.stage).toBe('dedicated');
  });

  it('a cathedral that is not a parish: its families all go to the old church, and it collects nothing', () => {
    let s = built();
    s = { ...s, weekStart: dn(2026, 8, 13) };
    const families = s.parishes.find((x) => x.id === 'cathedral')!.families;
    s = op(s, 'parish-status', 1);
    s = op(op(s, 'test-skip'), 'test-skip');
    expect(s.cathedral.stage).toBe('dedicated');
    const cath = s.parishes.find((x) => x.id === 'cathedral')!;
    expect(cath.church).toBe(true);
    expect(cath.families).toBe(0);
    expect(s.parishes.find((x) => x.id === 'immaculate-conception')!.families).toBe(families);
    s = weeks(s, 3);
    expect(s.parishes.find((x) => x.id === 'cathedral')!.families).toBe(0);
    // The choice is made before the dedication, not after.
    expect(op(s, 'parish-status', 0).cathedral.notParish).toBe(true);
  });

  it('makes the new church the cathedral, the old one a parish, and puts the anniversary in the calendar', async () => {
    // Dedicated in the autumn, away from the Christmas octave, where a diocesan feast is always outranked.
    let s = built();
    s = { ...s, weekStart: dn(2026, 8, 13) };
    s = op(op(s, 'test-skip'), 'test-skip');
    expect(s.cathedral.stage).toBe('dedicated');
    const cath = s.parishes.find((x) => x.id === 'cathedral')!;
    expect(cath.name).toBe('Cathedral of the Immaculate Conception');
    expect(cath.condition).toBe(100);
    expect(s.parishes.find((x) => x.id === 'immaculate-conception')!.name).toBe('Immaculate Conception Parish');
    const { toYMD } = await import('./calendar/dates');
    const { liturgicalDay } = await import('./calendar');
    const when = toYMD(s.cathedral.dedicated!);
    const { liturgicalYear } = await import('./calendar');
    // Over the next years the anniversary falls on the dedication date (it may be displaced by a higher day)
    const found = [1, 2, 3].flatMap((k) => liturgicalYear(when.year + k).filter((x) => x.title.startsWith('Anniversary of the Dedication')));
    expect(found.length).toBeGreaterThan(0);
    expect(found.some((x) => x.month === when.month && x.day === when.day)).toBe(true);
    expect(found.every((x) => x.title.includes('Cathedral of the Immaculate Conception'))).toBe(true);
    expect(found.some((x) => x.month === 8 && x.day === 24)).toBe(false); // the old church's date no longer
    void liturgicalDay;
  });

  it('becomes a minor basilica only when it qualifies', async () => {
    let s = op(op(built(), 'test-skip'), 'test-skip');
    const { basilicaChecks } = await import('./cathedralProject');
    expect(basilicaChecks(s)[0].ok).toBe(false); // not yet a year
    expect(op(s, 'basilica').cathedral.basilicaWeek).toBeUndefined();
    s = op(s, 'test-skip');
    expect(s.cathedral.basilica).toBe(true);
    expect(s.parishes.find((x) => x.id === 'cathedral')!.name).toBe('Cathedral Basilica of the Immaculate Conception');
  });
});
