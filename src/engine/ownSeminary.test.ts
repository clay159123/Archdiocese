import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { canFound, ownSeminaryCost, staffed, studiesAtHome } from './ownSeminary';
import type { GameState } from '../types';

const act = (s: GameState, op: 'design' | 'found' | 'staff' | 'unstaff' | 'rome', extra: Record<string, unknown> = {}) => gameReducer(s, { type: 'OWN_SEMINARY', op, ...extra } as never);
const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9, abuseOff: true, resources: { ...s.resources, treasury: 50_000_000 } });
const weeks = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) s = { ...advance(s, 'week'), events: [], matters: [], retirements: [] };
  return s;
};

describe('our own seminary', () => {
  it('is founded in steps, each after the one before', () => {
    let s = quiet(createStartingState(1));
    expect(canFound(s, 'college')).toMatch(/First open/);
    s = act(s, 'design', { key: 'chapel', value: 'gothic' });
    const t = s.resources.treasury;
    s = act(s, 'found', { key: 'propaedeutic' });
    expect(s.resources.treasury).toBe(t - 1_500_000 - 1_200_000);
    s = weeks(s, 27);
    expect(s.ownSeminary?.stages.propaedeutic?.status).toBe('open');
  });

  it('needs its staff before men can study there; professors need degrees (c. 253)', () => {
    let s = quiet(createStartingState(1));
    s = act(s, 'found', { key: 'propaedeutic' });
    s = weeks(s, 27);
    expect(studiesAtHome(s, 1)).toBe(false);
    expect(staffed(s, 'propaedeutic').missing.join(' ')).toMatch(/rector/);
    s = act(s, 'staff', { key: 'faculty', id: 'tran' });
    expect(s.ownSeminary?.faculty).not.toContain('tran');
    s = act(s, 'staff', { key: 'rector', id: 'whitaker' });
    s = act(s, 'staff', { key: 'spiritual', id: 'tran' });
    expect(s.clergy.find((c) => c.id === 'tran')?.assignment.role).toBe('seminary');
    expect(studiesAtHome(s, 1)).toBe(true);
    // A new man now begins at home.
    s = { ...s, seminary: { ...s.seminary!, applicants: [{ ...s.seminary!.seminarians[0], id: 'a1', name: 'New Man' }] } };
    s = gameReducer(s, { type: 'SEMINARY', op: 'accept', id: 'a1', seminary: 'kenrick' });
    expect(s.seminary?.seminarians.find((m) => m.id === 'a1')?.seminary).toBe('home');
  });

  it('lay professors teach; shared steps halve the cost and bring tuition', () => {
    let s = quiet(createStartingState(1));
    s = act(s, 'found', { key: 'propaedeutic', shared: true });
    expect(s.ownSeminary?.stages.propaedeutic?.status).toBe('approval');
    s = act(s, 'staff', { key: 'faculty', id: 'li-carter' });
    expect(s.ownSeminary?.faculty).toContain('li-carter');
    expect(ownSeminaryCost(s)).toBe(1_700);
  });

  it('a priest sent to Rome comes home with a degree, able to teach', () => {
    let s = quiet(createStartingState(1));
    s = act(s, 'rome', { id: 'tran', value: 'STL' });
    expect(s.clergy.find((c) => c.id === 'tran')?.leave?.kind).toBe('studies');
    s = weeks(s, 105);
    const tran = s.clergy.find((c) => c.id === 'tran')!;
    expect(tran.degrees).toContain('STL');
    expect(tran.status).toBe('active');
  }, 30000);
});
