import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { addApplicant, ordinands, seminaryCosts } from './seminary';
import { dn } from './calendar/dates';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const weeksTo = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = act({ ...s, cathedral: { ...s.cathedral, decision: undefined } }, { type: 'ADVANCE', mode: 'week' });
  return s;
};

describe('seminarians and ordinations', () => {
  it('begins with three seminarians, paid for each week', () => {
    const s = createStartingState(1);
    expect(s.seminary!.seminarians.length).toBe(3);
    expect(seminaryCosts(s)).toBe(1_050 + 950 + 1_000);
  });

  it('ordains Deacon Nguyen a priest in June 2027, at 25 or older and six months after his diaconate (c. 1031)', () => {
    let s = createStartingState(7);
    expect(ordinands(s, 2027).priests.map((c) => c.id)).toEqual(['nguyen']);
    s = weeksTo(s, dn(2027, 5, 30));
    const n = s.clergy.find((c) => c.id === 'nguyen')!;
    expect(n.kind).toBe('diocesan');
    expect(n.ordained).toBe(2027);
    expect(n.assignment.role).toBe('vicar');
    expect(s.log.some((l) => /lay hands/.test(l.text))).toBe(true);
  });

  it('ordains a sixth-year seminarian a deacon only at 23 or older', () => {
    let s = createStartingState(3);
    s = { ...s, seminary: { ...s.seminary!, seminarians: [{ ...s.seminary!.seminarians[0], year: 6, born: 2005 }, { ...s.seminary!.seminarians[1], year: 6, born: 2000 }] } };
    const { deacons } = ordinands(s, 2027);
    expect(deacons.map((d) => d.born)).toEqual([2000]); // 22 is too young
    s = act(s, { type: 'SEMINARY', op: 'ordain-now' });
    const d = s.clergy.find((c) => c.born === 2000 && c.kind === 'transitional-deacon');
    expect(d).toBeTruthy();
    expect(s.seminary!.seminarians.length).toBe(1);
  });

  it('accepts applicants into a seminary of your choosing', () => {
    let s = createStartingState(2);
    let k = 0.3;
    s = addApplicant(s, 'St. Brigid Parish', () => { k = (k * 7.13) % 1; return k; });
    const a = s.seminary!.applicants[0];
    s = act(s, { type: 'SEMINARY', op: 'accept', id: a.id, seminary: 'nac' });
    expect(s.seminary!.applicants.length).toBe(0);
    const m = s.seminary!.seminarians.find((x) => x.id === a.id)!;
    expect(m.year).toBe(1);
    expect(m.seminary).toBe('nac');
    expect(seminaryCosts(s)).toBe(3_000 + 1_450);
  });

  it('turns the academic year in August, with candidacy and the ministries on the way', () => {
    let s = createStartingState(5);
    s = weeksTo(s, dn(2027, 7, 22));
    const years = s.seminary!.seminarians.map((m) => m.year);
    // Each who stays has moved up a year (Byrne 5 → 6 unless he left)
    expect(years.every((y) => y >= 2)).toBe(true);
  });
});

describe('personal customization of seminarians', () => {
  it('changes how a seminarian looks, and refuses what does not exist', () => {
    const s = createStartingState(1);
    const t = gameReducer(s, { type: 'SET_SEMINARIAN_APPEARANCE', id: 'byrne', key: 'beard', value: 'full' });
    expect(t.seminary!.seminarians.find((m) => m.id === 'byrne')!.appearance.beard).toBe('full');
    expect(gameReducer(s, { type: 'SET_SEMINARIAN_APPEARANCE', id: 'byrne', key: 'beard', value: 'braided' })).toBe(s);
  });
});
