import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { advanceInstitutions, closeSchool, directorOf, hireDirector, institutionsOf, institutionsWeek, openSchool, SCHOOL_COST, setLever, setTuition } from './institutions';
import { fillTheRest } from './staffingSetup';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined });

describe('institutions (9c)', () => {
  it('a see begins with its schools and a director for each agency', () => {
    const i = institutionsOf(start());
    expect(Object.keys(i.schools)).toContain('cathedral');
    expect(directorOf(start(), 'schools')).toBeDefined();
    expect(directorOf(start(), 'health')).toBeDefined();
  });

  it('low tuition fills a school and costs more; high tuition the reverse', () => {
    const run = (t: 'low' | 'high') => {
      let s = setTuition(start(), 'st-therese', t);
      for (let k = 0; k < 80; k++) s = advanceInstitutions(s);
      return s;
    };
    const low = run('low');
    const high = run('high');
    expect(institutionsOf(low).schools['st-therese'].enrollment).toBeGreaterThan(institutionsOf(high).schools['st-therese'].enrollment);
    expect(institutionsWeek(low).expenses).toBeGreaterThan(institutionsWeek(high).expenses);
  });

  it('generous charity costs more and draws the faithful closer', () => {
    const lean = institutionsWeek(setLever(start(), 'charities', 'lean'));
    const gen = institutionsWeek(setLever(start(), 'charities', 'generous'));
    expect(gen.expenses).toBeGreaterThan(lean.expenses);
    expect(gen.engagement).toBeGreaterThan(lean.engagement);
  });

  it('opens a school with the councils’ consent when the treasury can pay, and closes one', () => {
    const rich = { ...start(), resources: { ...start().resources, treasury: 10_000_000 } };
    const opened = openSchool(rich, 'st-brigid');
    expect(institutionsOf(opened).schools['st-brigid']).toBeDefined();
    expect(opened.resources.treasury).toBe(10_000_000 - SCHOOL_COST);
    expect(openSchool(start(), 'st-brigid')).not.toHaveProperty('institutions.schools.st-brigid');
    expect(institutionsOf(closeSchool(start(), 'st-therese')).schools['st-therese']).toBeUndefined();
  });

  it('you hire and dismiss directors', () => {
    const s = hireDirector(start(), 'charities', 'cc-washington');
    expect(directorOf(s, 'charities')?.name).toBe('Marcus Washington');
    expect(directorOf(hireDirector(s, 'charities', null), 'charities')).toBeUndefined();
  });

  it('the director decides what you delegate: the Delegate for Health Care insists on the Directives', () => {
    let s = gameReducer(start(), { type: 'TEST_EVENT', kind: 'hospital-partnership' });
    expect(s.events?.some((e) => e.kind === 'hospital-partnership')).toBe(true);
    s = gameReducer(s, { type: 'SET_DELEGATION', key: 'health', value: 'delegate' });
    s = advance(s, 'week');
    expect(s.events?.some((e) => e.kind === 'hospital-partnership')).toBe(false);
    expect(s.log.some((l) => /Directives/.test(l.text))).toBe(true);
  });

  it('every new event can be opened and decided', () => {
    for (const kind of ['religion-teacher', 'school-struggles', 'grant-strings', 'disaster', 'columbarium', 'cemetery-neglect']) {
      let s = gameReducer(start(), { type: 'TEST_EVENT', kind });
      const ev = s.events?.find((e) => e.kind === kind);
      expect(ev, kind).toBeDefined();
      s = gameReducer(s, { type: 'EVENT', id: ev!.id, choice: 'decline' });
    }
  });

  it('nobody in office: the directors are vacant until you hire them or fill the rest', () => {
    const s = createStartingState(1, { staffing: 'choose', curia: 'empty' });
    expect(directorOf(s, 'schools')).toBeUndefined();
    expect(directorOf(fillTheRest(s), 'schools')).toBeDefined();
  });
});
