import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { dn, easter } from './calendar/dates';
import type { GameState } from '../types';
import { comingUp } from './calendarEvents';

const until = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = advance(s, 'week');
  return s;
};
const card = (s: GameState, kind: string) => s.events?.find((e) => e.kind === kind);
const decide = (s: GameState, kind: string, choice: string) => gameReducer(s, { type: 'EVENT', id: card(s, kind)!.id, choice });
const avgMorale = (s: GameState) => {
  const p = s.clergy.filter((c) => c.status === 'active' && c.kind !== 'permanent-deacon');
  return p.reduce((n, c) => n + c.morale, 0) / p.length;
};

describe('the Archbishop’s year', () => {
  it('the Chrism Mass comes before Holy Week, in two steps', () => {
    let s = until(createStartingState(1), easter(2026) - 3 - 21);
    expect(card(s, 'chrism')).toBeDefined();
    s = decide(s, 'chrism', 'tuesday');
    expect(card(s, 'chrism')?.step).toBe(1);
    const before = avgMorale(s);
    s = decide(s, 'chrism', 'gratitude');
    expect(card(s, 'chrism')).toBeUndefined();
    expect(avgMorale(s)).toBeGreaterThan(before + 2);
  });

  it('the Rite of Election leads to baptisms at the Easter Vigil', () => {
    let s = until(createStartingState(1), easter(2026) - 42 - 7);
    s = decide(s, 'election', 'regional');
    s = until(s, easter(2026) + 1);
    expect(s.converts?.[0]?.count).toBeGreaterThan(0);
    expect(s.log.some((l) => /Easter Vigil/.test(l.text))).toBe(true);
  });

  it('Confirmation: the age is set once, then each spring', () => {
    let s = until(createStartingState(1), easter(2026) + 14 - 21);
    expect(card(s, 'confirmation')).toBeDefined();
    s = decide(s, 'confirmation', 'restored');
    expect(s.confirmationAge).toBe('restored');
    const e = s.resources.engagement;
    s = decide(s, 'confirmation', 'all');
    expect(s.resources.engagement).toBeGreaterThan(e);
  });

  it('the pallium in the first June, from the Pope’s hands', () => {
    let s = until(createStartingState(1), dn(2026, 5, 29) - 50);
    expect(card(s, 'pallium')).toBeDefined();
    s = decide(s, 'pallium', 'pilgrimage');
    s = until(s, dn(2026, 5, 29) + 1);
    expect(s.log.some((l) => /places the pallium on your shoulders/.test(l.text))).toBe(true);
  });

  it('a whole year with no decisions takes the usual course for each', () => {
    let s = createStartingState(1);
    s = until(s, dn(2026, 11, 31));
    for (const k of ['chrism', 'election', 'confirmation', 'pallium', 'visitation', 'redmass', 'jubilee']) expect(s.calendarDone?.[k]).toBe(2026);
    expect(Object.keys(s.visitations ?? {})).toHaveLength(1);
    expect(s.confirmationAge).toBe('middle');
  });

  it('canonical visitation shows you the men of the parish', () => {
    let s = until(createStartingState(1), dn(2026, 9, 1) - 14);
    const hidden = s.clergy.filter((c) => c.assignment.parishId === 'st-joseph' && c.status === 'active').reduce((n, c) => n + c.traits.length - c.known.length, 0);
    s = decide(s, 'visitation', 'st-joseph');
    const after = s.clergy.filter((c) => c.assignment.parishId === 'st-joseph' && c.status === 'active').reduce((n, c) => n + c.traits.length - c.known.length, 0);
    expect(after).toBeLessThan(hidden);
    expect(s.visitations?.['st-joseph']).toBe(2026);
  });

  it('shows what is coming', () => {
    const soon = comingUp(createStartingState(1));
    expect(soon[0].title).toBe('The Rite of Election');
  });
});

import { blockers } from './blockers';
import { testMatter } from './clergyLife';

describe('what must be decided before the week turns', () => {
  it('agenda cards and clergy matters hold the week; small things do not', () => {
    let s = createStartingState(1);
    expect(blockers(s)).toHaveLength(0);
    s = gameReducer(s, { type: 'TEST_EVENT', kind: 'chrism' });
    s = testMatter(s, 'illness', 'reyes');
    expect(blockers(s).map((b) => b.where).sort()).toEqual(['clergy', 'dashboard']);
    const quiet = gameReducer(createStartingState(1), { type: 'TEST_EVENT', kind: 'redmass' });
    expect(blockers(quiet)).toHaveLength(0);
  });
});

describe('crises', () => {
  it('come every few weeks, sometimes not at all', () => {
    let s = createStartingState(3);
    let roofs = 0;
    for (let i = 0; i < 104; i++) {
      s = advance(s, 'week');
      for (const e of s.events ?? []) {
        if (e.kind === 'roof') roofs++;
        s = gameReducer(s, { type: 'EVENT', id: e.id, choice: eventChoice(e.kind) });
      }
    }
    // About 20 crisis weeks in two years, a quarter of them quiet; roofs are one kind among them.
    expect(roofs).toBeGreaterThan(3);
    expect(roofs).toBeLessThan(25);
  });

  it('a failing roof: replace it, or the people raise the money', () => {
    let s = gameReducer(createStartingState(1), { type: 'TEST_EVENT', kind: 'roof' });
    const ev = card(s, 'roof')!;
    s = { ...s, events: [{ ...ev, data: { parish: 'ol-guadalupe' } }] };
    const before = s.parishes.find((p) => p.id === 'ol-guadalupe')!.condition;
    const t = s.resources.treasury;
    const replaced = decide(s, 'roof', 'replace');
    expect(replaced.parishes.find((p) => p.id === 'ol-guadalupe')!.condition).toBeGreaterThan(before + 30);
    expect(replaced.resources.treasury).toBeLessThan(t - 90_000);
    let appeal = decide(s, 'roof', 'appeal');
    expect(appeal.resources.treasury).toBe(t);
    for (let i = 0; i < 9; i++) appeal = advance(appeal, 'week');
    expect(appeal.log.some((l) => /raise .* for their roof/.test(l.text))).toBe(true);
  });
});

function eventChoice(kind: string): string {
  return { roof: 'patch', chrism: 'tuesday', election: 'cathedral', confirmation: 'middle', pallium: 'alone', visitation: 'st-joseph', redmass: 'decline', jubilee: 'letter', adlimina: 'brief' }[kind] ?? 'patch';
}
