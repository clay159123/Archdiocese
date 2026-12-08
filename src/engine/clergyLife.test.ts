import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { clergySalaries, collectionEstimate, decideMatter, fundBalance, fundedRatio, pensionsDue, salaryOf, STARTING_FUND, testMatter } from './clergyLife';
import { parishEffect } from './assignments';
import type { GameState } from '../types';

const by = (s: GameState, id: string) => s.clergy.find((c) => c.id === id)!;
const matterFor = (s: GameState, id: string) => s.matters?.find((m) => m.clericId === id);

describe('pay and pensions', () => {
  it('pays priests, not permanent deacons; pensions only retired diocesan priests', () => {
    const s = createStartingState(1);
    expect(salaryOf(by(s, 'doyle'), s)).toBeGreaterThan(salaryOf(by(s, 'tran'), s));
    expect(salaryOf(by(s, 'martinez'), s)).toBe(0);
    expect(salaryOf(by(s, 'flanagan'), s)).toBe(0);
    expect(pensionsDue(s)).toBe(4 * 520);
    const generous = gameReducer(s, { type: 'SET_PAY', key: 'salary', value: 'generous' });
    expect(clergySalaries(generous)).toBeGreaterThan(clergySalaries(s));
  });

  it('starts underfunded, as many dioceses do', () => {
    const s = createStartingState(1);
    expect(fundBalance(s)).toBe(STARTING_FUND);
    expect(fundedRatio(s)).toBeGreaterThan(0.6);
    expect(fundedRatio(s)).toBeLessThan(0.85);
  });

  it('takes the Retirement Fund collection the Sunday after it is announced, once a year', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'PENSION_FUND', op: 'collection' });
    const expected = collectionEstimate(s);
    expect(gameReducer(s, { type: 'PENSION_FUND', op: 'collection' })).toBe(s);
    const before = fundBalance(s);
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(fundBalance(s) - before).toBeGreaterThan(expected * 0.9);
    expect(s.pensionFund?.collectedYear).toBe(2026);
    expect(gameReducer(s, { type: 'PENSION_FUND', op: 'collection' })).toBe(s);
  });

  it('moves money from the treasury to the fund', () => {
    const s = gameReducer(createStartingState(1), { type: 'PENSION_FUND', op: 'transfer', amount: 100_000 });
    expect(s.resources.treasury).toBe(150_000);
    expect(fundBalance(s)).toBe(STARTING_FUND + 100_000);
    expect(gameReducer(s, { type: 'PENSION_FUND', op: 'transfer', amount: 10_000_000 })).toBe(s);
  });

  it('counts clergy pay in the weekly report', () => {
    const s = gameReducer(createStartingState(1), { type: 'ADVANCE', mode: 'week' });
    expect(s.lastReport?.clergy).toBeGreaterThan(clergySalaries(createStartingState(1)));
  });
});

describe('matters', () => {
  it('an illness: leave, covered Masses, and a return', () => {
    let s = testMatter(createStartingState(1), 'illness', 'reyes');
    const m = matterFor(s, 'reyes')!;
    expect(by(s, 'reyes').health).toBeLessThan(70);
    s = decideMatter(s, m.id, 'leave');
    expect(by(s, 'reyes').status).toBe('leave');
    const fx = parishEffect(s, s.parishes.find((p) => p.id === 'ol-guadalupe')!);
    expect(fx.attendance).toBe(-1.5);
    for (let i = 0; i < 9; i++) s = advance(s, 'week');
    expect(by(s, 'reyes').status).toBe('active');
    expect(by(s, 'reyes').leave).toBeUndefined();
  });

  it('a death: remembered, his funeral decided, his offices vacated', () => {
    let s = testMatter(createStartingState(1), 'funeral', 'flanagan');
    expect(s.clergy.some((c) => c.id === 'flanagan')).toBe(false);
    expect(s.necrology?.[0].name).toBe('Edward Flanagan');
    const m = matterFor(s, 'flanagan')!;
    const t = s.resources.treasury;
    s = decideMatter(s, m.id, 'cathedral');
    expect(s.resources.treasury).toBe(t - 6000);
    expect(s.matters).toHaveLength(0);
  });

  it('a funeral not decided in time takes the usual course', () => {
    let s = testMatter(createStartingState(1), 'funeral', 'brennan');
    s = advance(s, 'week');
    s = advance(s, 'week');
    expect(s.matters?.some((m) => m.kind === 'funeral')).toBe(false);
  });

  it('a request to leave the priesthood is forwarded, and the Holy See answers', () => {
    let s = testMatter(createStartingState(1), 'laicization', 'tran');
    expect(by(s, 'tran').status).toBe('leave');
    s = decideMatter(s, matterFor(s, 'tran')!.id, 'forward');
    expect(by(s, 'tran').leave?.kind).toBe('petition');
    expect(salaryOf(by(s, 'tran'), s)).toBeLessThan(400);
    for (let i = 0; i < 31; i++) s = advance(s, 'week');
    expect(s.clergy.some((c) => c.id === 'tran')).toBe(false);
  });

  it('a friar recalled leaves in four weeks', () => {
    let s = testMatter(createStartingState(1), 'recall', 'santos');
    s = decideMatter(s, matterFor(s, 'santos')!.id, 'release');
    expect(by(s, 'santos').leaving).toBeDefined();
    for (let i = 0; i < 5; i++) s = advance(s, 'week');
    expect(s.clergy.some((c) => c.id === 'santos')).toBe(false);
  });

  it('Fr. Okafor’s agreement comes up in 2029; a lonely man declines to stay for good', () => {
    let s = createStartingState(1);
    expect(by(s, 'okafor').agreementUntil).toBe(2029);
    s = testMatter(s, 'agreement', 'okafor');
    s = decideMatter(s, matterFor(s, 'okafor')!.id, 'incardinate');
    const o = s.clergy.find((c) => c.id === 'okafor');
    // He is lonely: he will not be incardinated, but may stay longer or go home.
    expect(o?.kind).toBe('extern');
    expect(o?.known).toContain('lonely');
  });

  it('runs ten years without breaking, and the treasury holds up', () => {
    let s = createStartingState(7);
    for (let i = 0; i < 520; i++) {
      s = advance(s, 'week');
      for (const m of s.matters ?? []) s = decideMatter(s, m.id, m.kind === 'funeral' ? 'cathedral' : m.kind === 'illness' ? 'leave' : 'release');
    }
    expect(Number.isFinite(s.resources.treasury)).toBe(true);
    expect(s.clergy.length).toBeGreaterThan(5);
  });
});
