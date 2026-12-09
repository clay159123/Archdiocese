import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { applyChance, inquiryMultiplier } from './vocations';
import { seminaryCosts } from './seminary';
import type { GameState } from '../types';

const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9, abuseOff: true });

describe('vocations', () => {
  it('programs cost money and draw more men', () => {
    let s = createStartingState(1);
    const cost = seminaryCosts(s);
    const m = inquiryMultiplier(s);
    const a = applyChance(s);
    s = gameReducer(s, { type: 'SEMINARY', op: 'program', id: 'comeandsee' });
    s = gameReducer(s, { type: 'SEMINARY', op: 'program', id: 'groups' });
    expect(seminaryCosts(s)).toBe(cost + 900);
    expect(inquiryMultiplier(s)).toBeGreaterThan(m);
    expect(applyChance(s)).toBeGreaterThan(a);
    s = gameReducer(s, { type: 'SEMINARY', op: 'program', id: 'groups' });
    expect(s.seminary?.programs).toEqual(['comeandsee']);
  });

  it('men inquire, discern, and some apply, from the communities of the see', () => {
    const run = (programs: string[]) => {
      let s = quiet(createStartingState(4, { see: { preset: 'san-antonio' } }));
      for (const id of programs) s = gameReducer(s, { type: 'SEMINARY', op: 'program', id });
      for (let i = 0; i < 52 * 3; i++) s = { ...advance(s, 'week'), events: [], matters: [], retirements: [] };
      return s;
    };
    const none = run([]);
    const all = run(['comeandsee', 'groups', 'adoration', 'schools', 'campus', 'media', 'serra']);
    const asked = (s: GameState) => (s.seminary?.tally ?? []).reduce((n, t) => n + t.inquiries, 0);
    expect(asked(none)).toBeGreaterThan(2);
    expect(asked(all)).toBeGreaterThan(asked(none));
    const applied = (s: GameState) => (s.seminary?.tally ?? []).reduce((n, t) => n + t.applied, 0);
    expect(applied(all)).toBeGreaterThanOrEqual(applied(none));
    // San Antonio's men speak Spanish, many of them.
    const men = [...(all.seminary?.inquirers ?? []), ...(all.seminary?.applicants ?? [])];
    expect(men.length === 0 || men.some((m) => ('language' in m ? m.language === 'Spanish' : m.languages.includes('Spanish')))).toBe(true);
  }, 30000);
});
