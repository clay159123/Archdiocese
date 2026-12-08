import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { bishopChecks, monsignorChecks } from './honors';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const week = (s: GameState) => act({ ...s, cathedral: { ...s.cathedral, decision: undefined } }, { type: 'ADVANCE', mode: 'week' });
const who = (s: GameState, id: string) => s.clergy.find((c) => c.id === id)!;
const aged = (s: GameState, id: string, born: number, health?: number) => ({ ...s, clergy: s.clergy.map((c) => (c.id === id ? { ...c, born, health: health ?? c.health } : c)) });

describe('retirement (c. 538 §3)', () => {
  it('a pastor of 75 offers his resignation; you may accept it now', () => {
    let s = week(aged(createStartingState(1), 'omalley', 1950));
    expect(s.retirements?.[0]).toMatchObject({ clericId: 'omalley', status: 'pending', reason: 'age' });
    s = act(s, { type: 'RETIREMENT', id: 'omalley', choice: 'now' });
    expect(who(s, 'omalley').status).toBe('retired');
    expect(s.log[0].text).toMatch(/needs a pastor/);
  });

  it('or ask him to stay a year, and he offers again next year', () => {
    let s = week(aged(createStartingState(1), 'omalley', 1950));
    s = act(s, { type: 'RETIREMENT', id: 'omalley', choice: 'stay' });
    s = week(s);
    expect(s.retirements!.filter((r) => r.status === 'pending')).toHaveLength(0);
    expect(who(s, 'omalley').status).toBe('active');
  });

  it('a priest whose health fails asks to retire, and goes to the home for retired priests', () => {
    let s = week(aged(createStartingState(1), 'nowak', 1963, 20));
    expect(s.retirements?.[0].reason).toBe('health');
    s = act(s, { type: 'RETIREMENT', id: 'nowak', choice: 'now' });
    expect(who(s, 'nowak').assignment.role).toBe('none');
  });
});

describe('Monsignor and the episcopate', () => {
  it('names a priest a Chaplain of His Holiness when he qualifies', () => {
    let s = createStartingState(1);
    expect(monsignorChecks(s, who(s, 'kelly')).find((x) => /diocesan/.test(x.label))!.ok).toBe(false); // a Franciscan
    expect(monsignorChecks(s, who(s, 'reyes')).find((x) => /65/.test(x.label))!.ok).toBe(false);
    s = act(s, { type: 'PETITION_MONSIGNOR', id: 'omalley' });
    expect(s.honors).toHaveLength(1);
    for (let i = 0; i < 9; i++) s = week(s);
    expect(who(s, 'omalley').monsignor).toBe(true);
    expect(who(s, 'omalley').monsignorRank).toBe('chaplain');
  });

  it('keeps a list of at most three candidates for bishop who meet c. 378', () => {
    let s = createStartingState(1);
    expect(bishopChecks(s, who(s, 'hernandez')).some((x) => !x.ok)).toBe(true); // too young, too few years
    s = act(s, { type: 'BISHOP_LIST', id: 'whitaker' });
    expect(s.bishopList).toEqual(['whitaker']);
    s = act(act(s, { type: 'BISHOP_LIST', id: 'whitaker' }), { type: 'BISHOP_LIST', id: 'hernandez' });
    expect(s.bishopList).toEqual([]);
  });
});

describe('choir dress', () => {
  const day = liturgicalDay(2026, 0, 4);
  const ids = (order: 'priest' | 'archbishop' | 'deacon', o = {}) => vestFor(order, day, { chasubleStyle: 'gothic', solemn: false, rite: 'choir', ...o }).garments.map((g) => g.id);
  it('dresses each in his proper choir dress', () => {
    expect(ids('archbishop')).toEqual(expect.arrayContaining(['cassock', 'fascia', 'rochet', 'mozzetta', 'pectoral-cross', 'zucchetto', 'biretta']));
    expect(ids('priest')).toEqual(['cassock', 'surplice', 'biretta']);
    expect(ids('priest', { monsignor: 'chaplain' })).toEqual(['cassock', 'fascia', 'surplice', 'biretta']);
    expect(ids('deacon', { deaconKind: 'transitional' })).toEqual(['cassock', 'surplice']);
    expect(ids('deacon', { deaconKind: 'permanent' })).toEqual(['alb', 'cincture']);
  });
});
