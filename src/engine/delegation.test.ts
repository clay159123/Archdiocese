import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { testMatter } from './clergyLife';
import { blockers } from './blockers';
import type { GameState } from '../types';

const set = (s: GameState, key: string, value: string) => gameReducer(s, { type: 'SET_DELEGATION', key, value });
const openEv = (s: GameState, kind: string) => gameReducer(s, { type: 'TEST_EVENT', kind });

describe('delegation', () => {
  it('new games start balanced: routine business goes to the Vicar General', () => {
    const s = createStartingState(1);
    expect(s.delegation?.modes.routine).toBe('delegate');
    const t = openEv(s, 'letter');
    // The TEST_EVENT opens it; the next weekly pass (or a change of setting) hands it over.
    const handed = set(t, 'routine', 'delegate');
    expect(handed.events?.some((e) => e.kind === 'letter')).toBe(false);
  });

  it('clergy matters: delegated to the Vicar General, or the usual course', () => {
    let s = set(createStartingState(1), 'clergy', 'delegate');
    s = testMatter(s, 'illness', 'reyes');
    s = set(s, 'clergy', 'delegate');
    expect(s.matters ?? []).toHaveLength(0);
    expect(s.log.some((l) => /decided, as you delegated/.test(l.text))).toBe(true);
  });

  it('a request to leave the priesthood is always yours', () => {
    let s = testMatter(createStartingState(1), 'laicization', 'tran');
    s = set(s, 'preset', 'most');
    expect(s.matters?.some((m) => m.kind === 'laicization')).toBe(true);
  });

  it('with no one in the office, it comes to you', () => {
    let s = gameReducer(createStartingState(1), { type: 'APPOINT', office: 'vicarGeneral', id: null });
    s = testMatter(s, 'illness', 'reyes');
    s = set(s, 'clergy', 'delegate');
    expect(s.matters).toHaveLength(1);
    expect(blockers(s).length).toBeGreaterThan(0);
  });

  it('administrative crises above your limit still come to you', () => {
    let s = set(createStartingState(1), 'admin', 'delegate');
    s = set(s, 'limit', '50000');
    s = openEv(s, 'fire');
    s = set(s, 'admin', 'delegate');
    expect(s.events?.some((e) => e.kind === 'fire')).toBe(true);
    s = set(s, 'limit', '5000000');
    expect(s.events?.some((e) => e.kind === 'fire')).toBe(false);
  });

  it('abuse allegations are never delegated', () => {
    let s = openEv(createStartingState(1), 'allegation');
    s = set(s, 'preset', 'most');
    expect(s.events?.some((e) => e.kind === 'allegation')).toBe(true);
  });

  it('applications: usual course accepts them all', () => {
    let s = createStartingState(1);
    s = { ...s, seminary: { ...s.seminary!, applicants: [{ ...s.seminary!.seminarians[0], id: 'a1', name: 'Test Applicant' }] } };
    s = set(s, 'applicants', 'auto');
    expect(s.seminary?.applicants).toHaveLength(0);
    expect(s.seminary?.seminarians.some((m) => m.id === 'a1')).toBe(true);
  });
});
