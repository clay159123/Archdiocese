import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop } from './archbishop';
import { decideEvent, testEvent } from './events';
import { advance } from './simulation';
import { gameReducer } from './reducer';
import { endAgreement } from './active';
import { announceChanges } from './announce';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: { ...defaultArchbishop(), installed: 2018 } });
/** Skips ahead until the red hat, as a player would. */
const untilCardinal = (s: GameState) => { for (let i = 0; i < 10 && !s.archbishop?.cardinal; i++) s = advance(s, 'feast'); return s; };
const named = (s: GameState) => {
  s = testEvent(s, 'cardinal-named');
  return decideEvent(s, s.events!.find((e) => e.kind === 'cardinal-named')!.id, 'alone');
};

describe('big moments are shown, not only logged', () => {
  it('a red hat: a card with the way to the consistory', () => {
    const s = untilCardinal(named(start()));
    const a = (s.announcements ?? []).find((x) => /created a cardinal/.test(x.title));
    expect(a?.go).toBe('rite');
    // A skip ahead stops at the week it happened.
    expect(s.archbishop?.cardinal?.created).toBe(s.weekStart);
  });

  it('a community leaving is shown too; dismissing clears it', () => {
    const before = start();
    const s = announceChanges(before, endAgreement(before, 'parish'));
    expect(s.announcements?.[0]?.tone).toBe('bad');
    expect(gameReducer(s, { type: 'ANNOUNCE', op: 'dismiss', id: s.announcements![0].id }).announcements).toHaveLength(0);
  });

  it('a crisis opening, and the synod’s decrees awaiting signature', () => {
    const before = start();
    const c = announceChanges(before, testEvent(before, 'roof'));
    expect(c.announcements?.[0]?.go).toBe('agenda');
    const withSynod = { ...before, synod: { stage: 'sessions', called: 0, until: 0, concerns: [], agenda: [] } } as GameState;
    const d = announceChanges(withSynod, { ...withSynod, synod: { ...withSynod.synod!, stage: 'decrees' } });
    expect(d.announcements?.[0]?.go).toBe('synod');
  });

  it('can be turned off: the log only', () => {
    let s = gameReducer(named(start()), { type: 'ANNOUNCE', op: 'off' });
    s = untilCardinal(s);
    expect(s.archbishop?.cardinal).toBeTruthy();
    expect(s.announcements ?? []).toHaveLength(0);
    s = gameReducer(s, { type: 'ANNOUNCE', op: 'on' });
    expect(s.announceOff).toBe(false);
  });
});
