import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop } from './archbishop';
import { answerElection, castBallot, isElector, popeOf, seeVacant, takeItsCourse, takeName, takeOath, vacancyOf } from './conclave';
import { advanceWeek } from './simulation';
import { gameReducer } from './reducer';
import { MAJORITY } from '../data/conclave';
import { romeOf } from './cardinal';
import type { GameState } from '../types';

const base = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: { ...defaultArchbishop(), installed: 2018 } });
const cardinal = (born?: number): GameState => {
  const s = base();
  return { ...s, archbishop: { ...s.archbishop!, ...(born ? { born } : {}), cardinal: { created: s.weekStart, title: 'clemente', order: 'priest' } } };
};
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) s = advanceWeek(s).state; return s; };
/** To the doors of the Sistine Chapel. */
const toConclave = (s: GameState) => weeks(seeVacant(s, 'death'), 2);

describe('the conclave (11c)', () => {
  it('only a cardinal under eighty votes (UDG 33)', () => {
    expect(isElector(base())).toBe(false);
    expect(isElector(cardinal())).toBe(true);
    expect(isElector(cardinal(1940))).toBe(false);
  });

  it('not a cardinal: you follow it from home, and a Pope is elected with a leaning', () => {
    const s = toConclave(base());
    expect(vacancyOf(s)).toBeUndefined();
    expect(popeOf(s).name).toBeTruthy();
    expect(popeOf(s).leaning).toBeTruthy();
  });

  it('an elector: to Rome for the congregations, the theme, then the chapel waits for your ballots', () => {
    let s = seeVacant(cardinal(), 'death');
    expect(romeOf(s).away).toBeTruthy();
    expect(romeOf(s).task?.kind).toBe('congregation');
    s = weeks(s, 2);
    expect(vacancyOf(s)?.theme).toBeTruthy();
    expect(vacancyOf(s)?.conclave?.ballot).toBe(0);
    s = takeOath(s);
    s = castBallot(s, 'quintero');
    expect(vacancyOf(s)?.conclave?.history[0].mine).toBe('quintero');
    const total = Object.values(vacancyOf(s)!.conclave!.tallies!).reduce((a, b) => a + b, 0);
    expect(total).toBe(128);
  });

  it('the votes converge: a Pope by two-thirds', () => {
    const s = takeItsCourse(toConclave(cardinal()));
    const v = vacancyOf(s);
    // Either elected (the See filled), or it is you, and the question waits.
    if (v) expect(v.conclave?.asked).toBe(true);
    else expect(popeOf(s).name).toBeTruthy();
  });

  it('elected yourself: refuse, and the voting goes on; accept, take a name, and the game ends', () => {
    let s = toConclave(cardinal());
    const v = vacancyOf(s)!;
    s = { ...s, rome: { ...romeOf(s), vacancy: { ...v, conclave: { ...v.conclave!, weights: { you: 1000, quintero: 1 } } } } };
    s = castBallot(s, 'quintero');
    expect(vacancyOf(s)!.conclave!.tallies!.you).toBeGreaterThanOrEqual(MAJORITY);
    expect(vacancyOf(s)!.conclave!.asked).toBe(true);
    // The week will not turn while the question waits.
    expect(gameReducer(s, { type: 'ADVANCE', mode: 'week' }).weekStart).toBe(s.weekStart);
    const refused = answerElection(s, false);
    expect(vacancyOf(refused)!.conclave!.weights.you).toBe(0);
    s = takeName(answerElection(s, true), 0);
    expect(s.ended?.kind).toBe('pope');
    expect(popeOf(s).yours).toBe(true);
    expect(gameReducer(s, { type: 'ADVANCE', mode: 'week' }).weekStart).toBe(s.weekStart);
  });

  it('after the end: succeed him here, or begin afresh with him reigning', () => {
    let s = toConclave(cardinal());
    const v = vacancyOf(s)!;
    s = { ...s, rome: { ...romeOf(s), vacancy: { ...v, conclave: { ...v.conclave!, weights: { you: 1000, quintero: 1 } } } } };
    s = takeName(answerElection(castBallot(s, 'quintero'), true), 2);
    const next = { ...defaultArchbishop(), given: 'Paul', surname: 'Whitaker' };
    const here = gameReducer(s, { type: 'NEW_GAME', options: { archbishop: next, succession: true } });
    expect(here.ended).toBeUndefined();
    expect(here.archbishop?.surname).toBe('Whitaker');
    expect(here.archbishop?.cardinal).toBeUndefined();
    expect(here.parishes).toEqual(s.parishes);
    expect(popeOf(here).yours).toBe(true);
    expect(here.predecessor).toMatch(/formerly/);
    const fresh = gameReducer(s, { type: 'NEW_GAME', options: { archbishop: next, pope: popeOf(s) } });
    expect(popeOf(fresh).name).toBe(popeOf(s).name);
    expect(popeOf(fresh).elected).toBeLessThan(fresh.weekStart);
  });
});
