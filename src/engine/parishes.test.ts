import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { assessmentCounsel, assessmentFx, buildChurch, CHURCH_COST, decreeMerger, foundParish, freePriests, setAssessment } from './parishes';
import { careForParishes, nextCare, setCare } from './parishCare';
import { decisionsPerWeek } from './curia';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9 });

describe('parish care: the curia takes the decisions you leave (9b)', () => {
  it('new games hand them to the curia; it uses the week’s decision when you have not', () => {
    const s = start();
    expect(s.parishCare?.mode).toBe('curia');
    const after = careForParishes(s);
    expect(after.actionsUsed).toBe(decisionsPerWeek(s));
    expect(after.log.some((l) => /as you delegated/.test(l.text))).toBe(true);
  });

  it('takes nothing when you already decided, or when told not to', () => {
    let s = start();
    for (let i = 0; i < decisionsPerWeek(s); i++) s = gameReducer(s, { type: 'TAKE_ACTION', action: i ? 'appeal' : 'outreach' });
    expect(s.actionsUsed).toBe(decisionsPerWeek(s));
    expect(careForParishes(s)).toBe(s);
    s = setCare(start(), { allow: { repair: false, mission: false, outreach: false, appeal: false } });
    expect(nextCare(s)).toBeNull();
  });

  it('never spends below the reserve', () => {
    const s = setCare({ ...start(), resources: { ...start().resources, treasury: 160_000 } }, { reserve: 155_000 });
    const n = nextCare(s);
    // An appeal costs nothing; anything else would cross the reserve.
    expect(n === null || n.action === 'appeal').toBe(true);
  });

  it('“I decide” leaves every decision to you', () => {
    const s = setCare(start(), { mode: 'me' });
    expect(careForParishes(s)).toBe(s);
  });
});

describe('the assessment (c. 1263)', () => {
  it('a higher rate fills the treasury but wears on the parishes and goodwill', () => {
    const hi = setAssessment(start(), 12);
    expect(hi.assessment).toBe(12);
    expect(assessmentFx(hi).income).toBeGreaterThan(1);
    expect(assessmentFx(hi).engagement).toBeLessThan(0);
    expect(assessmentFx(hi).decay).toBeGreaterThan(1);
    expect(hi.log.some((l) => /c\. 1263/.test(l.text))).toBe(true);
  });

  it('the priests ask for less than the Finance Council', () => {
    const c = assessmentCounsel(start());
    expect(c.presbyteral!).toBeLessThanOrEqual(c.finance!);
  });
});

describe('founding and merging parishes (c. 515)', () => {
  it('founds a parish from a large one, with a free priest as pastor, in a hall', () => {
    const s = start();
    const pastor = freePriests(s)[0];
    const mother = s.parishes.find((p) => p.id === 'ol-guadalupe')!;
    const next = foundParish(s, { name: 'St. Rose of Lima', from: mother.id, share: 0.3, pastor: pastor.id });
    const born = next.parishes.find((p) => p.name === 'St. Rose of Lima Parish')!;
    expect(born.hall).toBe(true);
    expect(born.language).toBe('Spanish');
    expect(born.families + next.parishes.find((p) => p.id === mother.id)!.families).toBe(mother.families);
    expect(next.clergy.find((c) => c.id === pastor.id)!.assignment).toMatchObject({ parishId: born.id, role: 'pastor' });
    // The new parish lives through the weeks, paying rent for its hall.
    const later = advance(next, 'week');
    expect(later.parishes.some((p) => p.id === born.id)).toBe(true);
  });

  it('will not found a parish without a pastor (c. 519)', () => {
    const s = start();
    const pastor = s.clergy.find((c) => c.assignment.role === 'pastor')!;
    expect(foundParish(s, { name: 'Holy Spirit', from: 'st-joseph', share: 0.3, pastor: pastor.id })).toBe(s);
  });

  it('builds the church with the councils’ consent, when the treasury can pay', () => {
    const s = start();
    const founded = foundParish(s, { name: 'Holy Spirit', from: 'st-joseph', share: 0.3, pastor: freePriests(s)[0].id });
    const id = founded.parishes[founded.parishes.length - 1].id;
    const rich = { ...founded, resources: { ...founded.resources, treasury: 20_000_000 } };
    const built = buildChurch(rich, id);
    expect(built.parishes.find((p) => p.id === id)!.hall).toBeUndefined();
    expect(built.resources.treasury).toBe(20_000_000 - CHURCH_COST);
    expect(buildChurch(founded, id).parishes.find((p) => p.id === id)!.hall).toBe(true);
  });

  it('merges a parish by decree, never the cathedral', () => {
    const s = start();
    const merged = decreeMerger(s, 'st-therese', 'st-joseph');
    expect(merged.parishes.some((p) => p.id === 'st-therese')).toBe(false);
    expect(decreeMerger(s, 'cathedral', 'st-joseph')).toBe(s);
  });

  it('a new neighborhood: found, chapel, or attach; the Vicar General can decide it', () => {
    let s = gameReducer(start(), { type: 'TEST_EVENT', kind: 'neighborhood' });
    expect(s.events?.some((e) => e.kind === 'neighborhood')).toBe(true);
    s = gameReducer(s, { type: 'SET_DELEGATION', key: 'parishes', value: 'auto' });
    s = advance(s, 'week');
    expect(s.events?.some((e) => e.kind === 'neighborhood')).toBe(false);
  });
});
