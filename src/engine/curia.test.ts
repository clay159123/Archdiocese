import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { candidates, curiaSalaries, decisionsPerWeek, eligible, expenseFactor, holderOf, overheadFactor } from './curia';
import { parishEffect } from './assignments';

describe('the curia', () => {
  const s = createStartingState();

  it('holds to the canons on who may hold each office', () => {
    expect(eligible(s, 'judicialVicar', 'whitaker')).toBeNull(); // JCL, 58
    expect(eligible(s, 'judicialVicar', 'reyes')).toMatch(/canon law/);
    expect(eligible(s, 'vicarGeneral', 'hernandez')).toMatch(/30|licentiate/);
    expect(eligible(s, 'vicarGeneral', 'schneider')).toMatch(/priest/);
    expect(eligible(s, 'vicarGeneral', 'hale')).toMatch(/priest/);
    expect(eligible(s, 'financeOfficer', 'hale')).toBeNull();
    // Ordinarily not the Vicar General (c. 1420)
    const t = gameReducer(s, { type: 'APPOINT', office: 'vicarGeneral', id: 'whitaker' });
    expect(eligible(t, 'judicialVicar', 'whitaker')).toMatch(/Vicar General/);
    expect(gameReducer(s, { type: 'APPOINT', office: 'judicialVicar', id: 'reyes' }).curia!.judicialVicar).toBe('whitaker');
    expect(candidates(s, 'financeOfficer').some((c) => c.id === 'hale')).toBe(true);
  });

  it('the offices have their effects', () => {
    expect(decisionsPerWeek(s)).toBe(2);
    expect(decisionsPerWeek(gameReducer(s, { type: 'APPOINT', office: 'vicarGeneral', id: null }))).toBe(1);
    expect(expenseFactor(s)).toBeLessThan(1);
    expect(expenseFactor(gameReducer(s, { type: 'APPOINT', office: 'financeOfficer', id: null }))).toBeGreaterThan(1);
    expect(overheadFactor(gameReducer(s, { type: 'APPOINT', office: 'moderator', id: 'doyle' }))).toBeLessThan(overheadFactor(s));
    expect(curiaSalaries(s)).toBe(900 + 2_400);
  });

  it('a lay person serves in one office at a time, and a busy pastor does less for his parish', () => {
    const t = gameReducer(s, { type: 'APPOINT', office: 'chancellor', id: 'hale' });
    expect(holderOf(t, 'financeOfficer')).toBeUndefined();
    const reyesParish = s.parishes.find((p) => p.id === 'ol-guadalupe')!;
    const before = parishEffect(s, reyesParish).attendance;
    const u = gameReducer(s, { type: 'APPOINT', office: 'vocations', id: 'reyes' });
    expect(parishEffect(u, reyesParish).attendance).toBeLessThan(before);
  });
});

describe('a new game', () => {
  it('starts with the usual staff, or with every office empty', () => {
    expect(createStartingState(1).curia).toMatchObject({ vicarGeneral: 'doyle', vocations: 'hernandez' });
    expect(createStartingState(1).curia!.moderator).toBeUndefined();
    const empty = gameReducer(createStartingState(1), { type: 'NEW_GAME', options: { curia: 'empty' } });
    expect(empty.curia).toEqual({});
    expect(decisionsPerWeek(empty)).toBe(1);
  });
});
