import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { blockers } from './blockers';
import { dn } from './calendar/dates';
import { oldEnough } from './diaconate';
import type { DeaconMan, GameState } from '../types';

const act = (s: GameState, op: 'open' | 'director' | 'wives' | 'accept' | 'decline', id?: string) => gameReducer(s, { type: 'DIACONATE', op, id });
const quiet = (s: GameState): GameState => ({ ...s, nextCrisis: 1e9, abuseOff: true, delegation: { modes: {} } });
const until = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = advance(s, 'week');
  return s;
};
const man = (over: Partial<DeaconMan> = {}): DeaconMan => ({
  id: 'd1', name: 'Mark Carter', born: 1975, from: 'St. Brigid Parish', language: 'English', wife: 'Anne', children: 3, work: 'an engineer',
  skills: { preaching: 6, administration: 6, pastoral: 6, liturgy: 6 }, traits: ['charity'],
  appearance: { skin: 'fair', hair: 'brown', hairStyle: 'short', beard: 'none', glasses: 'none' }, year: 4, ...over,
});

describe('the permanent diaconate', () => {
  it('a program, a director, and men who inquire and apply', () => {
    let s = quiet(createStartingState(2));
    const t = s.resources.treasury;
    s = act(s, 'open');
    expect(s.resources.treasury).toBe(t - 60_000);
    s = act(s, 'director', 'schneider');
    expect(s.diaconate?.director).toBe('schneider');
    for (let i = 0; i < 104; i++) s = { ...advance(s, 'week'), events: [], matters: [], retirements: [] };
    expect((s.diaconate?.inquirers.length ?? 0) + (s.diaconate?.applicants.length ?? 0) + (s.diaconate?.men.length ?? 0)).toBeGreaterThan(0);
  }, 30000);

  it('married men at 35, unmarried at 25 (c. 1031 §2)', () => {
    expect(oldEnough(man({ born: 1993 }), 2026)).toBe(false);
    expect(oldEnough(man({ born: 1990 }), 2026)).toBe(true);
    expect(oldEnough(man({ born: 2000, wife: undefined }), 2026)).toBe(true);
  });

  it('the scrutinies are yours; then ordination in October, serving his own parish', () => {
    let s = quiet(act(createStartingState(1), 'open'));
    s = { ...s, diaconate: { ...s.diaconate!, men: [man()] } };
    s = until(s, dn(2026, 7, 2));
    const call = s.events!.find((e) => e.kind === 'deacon-call')!;
    expect(call).toBeDefined();
    expect(blockers(s).length).toBeGreaterThan(0);
    s = gameReducer(s, { type: 'EVENT', id: call.id, choice: 'call' });
    s = until({ ...s, events: [] }, dn(2026, 9, 11));
    const d = s.clergy.find((c) => c.id === 'd1')!;
    expect(d.kind).toBe('permanent-deacon');
    expect(d.wife).toBe('Anne');
    expect(d.assignment.parishId).toBe('st-brigid');
  });
});
