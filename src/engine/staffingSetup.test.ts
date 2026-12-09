import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer as reducer } from './reducer';
import { createCleric, fillTheRest, finishSetup, headOf, setPost, vacantChurches } from './staffingSetup';

const fresh = () => createStartingState(1, { staffing: 'choose', curia: 'empty' });

describe('nobody in office', () => {
  it('begins with every church and office vacant, and nobody active in a post', () => {
    const s = fresh();
    expect(s.staffingSetup).toBe(true);
    expect(vacantChurches(s)).toHaveLength(s.parishes.length);
    expect(Object.keys(s.curia ?? {})).toHaveLength(0);
    expect(s.clergy.filter((c) => c.status === 'active' && c.assignment.role !== 'none')).toHaveLength(0);
    // The retired keep their homes; a few more clergy are offered.
    expect(s.clergy.some((c) => c.id === 'ferraro')).toBe(true);
  });

  it('will not advance a week, or begin, until every church has its pastor', () => {
    const s = fresh();
    expect(reducer(s, { type: 'ADVANCE' } as never).weekStart).toBe(s.weekStart);
    expect(finishSetup(s).staffingSetup).toBe(true);
  });

  it('a pastor must be a priest; a deacon only a deacon', () => {
    const s = fresh();
    expect(headOf(setPost(s, 'martinez', 'st-joseph', 'pastor'), s.parishes[2])).toBeUndefined();
    expect(headOf(setPost(s, 'reyes', 'ol-guadalupe', 'pastor'), s.parishes[3])?.id).toBe('reyes');
  });

  it('replacing a pastor frees the one replaced', () => {
    let s = setPost(fresh(), 'reyes', 'ol-guadalupe', 'pastor');
    s = setPost(s, 'hernandez', 'ol-guadalupe', 'pastor');
    expect(s.clergy.find((c) => c.id === 'reyes')!.assignment.role).toBe('none');
  });

  it('fills the rest: keeps your choices, staffs every church and the curia, then begins', () => {
    let s = setPost(fresh(), 'tran', 'cathedral', 'rector');
    s = fillTheRest(s);
    expect(s.clergy.find((c) => c.id === 'tran')!.assignment.role).toBe('rector');
    expect(vacantChurches(s)).toHaveLength(0);
    expect(s.curia?.vicarGeneral).toBeTruthy();
    expect(s.curia?.judicialVicar).toBeTruthy();
    // Offices are spread among different men where they can be.
    const holders = Object.values(s.curia ?? {});
    expect(new Set(holders).size).toBe(holders.length);
    // The Spanish-speaking parish gets a Spanish-speaking pastor.
    expect(headOf(s, s.parishes.find((p) => p.id === 'ol-guadalupe')!)!.languages).toContain('Spanish');
    const begun = finishSetup(s);
    expect(begun.staffingSetup).toBeUndefined();
    // From here the week advances as in any new game (held only by the decisions any game opens with).
    const ordinary = createStartingState(1);
    expect(reducer(begun, { type: 'ADVANCE' } as never).weekStart).toBe(reducer(ordinary, { type: 'ADVANCE' } as never).weekStart);
  });

  it('creates a priest of your own, within the canons and the skill points', () => {
    const spec = { name: 'John Carroll', kind: 'diocesan' as const, age: 30, skills: { preaching: 8, administration: 6, pastoral: 7, liturgy: 6 }, languages: ['Latin'], traits: ['devout'], appearance: { skin: 'fair', hair: 'brown', hairStyle: 'short', beard: 'none', glasses: 'none' } };
    const s = createCleric(fresh(), spec);
    const john = s.clergy.find((c) => c.name === 'John Carroll')!;
    expect(john.known).toContain('devout');
    expect(john.languages).toEqual(['English', 'Latin']);
    expect(john.ordained - john.born).toBeGreaterThanOrEqual(25);
    // Too young, or too many points: refused.
    expect(createCleric(fresh(), { ...spec, age: 24 }).clergy.length).toBe(fresh().clergy.length);
    expect(createCleric(fresh(), { ...spec, skills: { preaching: 10, administration: 10, pastoral: 10, liturgy: 10 } }).clergy.length).toBe(fresh().clergy.length);
  });
});
