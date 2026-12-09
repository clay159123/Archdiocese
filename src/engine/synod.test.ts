import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advanceSynod, callSynod, decreeLaw, dissolveSynod, lawFx, optionOf, promulgate, setAgenda, synodBlocked, SYNOD_COST, voteOn } from './synod';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined });
/** Jumps to when the synod's current stage ends, and lets it advance. */
const next = (s: GameState, delegated = false) => advanceSynod({ ...s, weekStart: s.synod!.until }, delegated);

describe('the diocesan synod and the laws (9e)', () => {
  it('every law starts as things stand, with no effect', () => {
    expect(lawFx(start())).toEqual({ income: 1, expenses: 0, engagement: 0, faith: 0, morale: 0, attendance: 0, vocations: 1, enrollment: 1 });
  });

  it('called after hearing the Presbyteral Council (c. 461); it costs, and only every five years', () => {
    const s = callSynod(start());
    expect(s.synod?.stage).toBe('listening');
    expect(s.resources.treasury).toBe(start().resources.treasury - SYNOD_COST);
    expect(s.log.some((l) => /c\. 461/.test(l.text))).toBe(true);
    expect(synodBlocked(s)).toMatch(/under way/);
    expect(synodBlocked({ ...start(), lastSynod: start().weekStart })).toMatch(/five years/);
  });

  it('listening, agenda, sessions with a consultative vote, then your signature (c. 466)', () => {
    let s = next(callSynod(start()));
    expect(s.synod?.stage).toBe('agenda');
    expect(s.synod!.concerns.length).toBeGreaterThan(3);
    s = setAgenda(s, [{ law: 'retreat', option: 'yearly' }, { law: 'pastor-terms', option: 'six-year' }]);
    expect(s.synod?.stage).toBe('sessions');
    s = next(s);
    expect(s.synod?.stage).toBe('decrees');
    const v = s.synod!.votes!;
    // Priests welcome a yearly retreat more than terms for pastors.
    expect(v.retreat.priests).toBeGreaterThan(v['pastor-terms'].priests);
    s = promulgate(s, ['retreat']);
    expect(s.synod).toBeUndefined();
    expect(optionOf(s, 'retreat')).toBe('yearly');
    expect(optionOf(s, 'pastor-terms')).toBe('open');
    expect(lawFx(s).morale).toBeGreaterThan(0);
    expect(s.lastSynod).toBeDefined();
  });

  it('signing against the vote stirs backlash; by decree, coolly received (c. 391)', () => {
    let s = next(callSynod(start()));
    s = next(setAgenda(s, [{ law: 'pastor-terms', option: 'six-year' }]));
    const before = s.resources.engagement;
    const against = promulgate(s, ['pastor-terms']);
    expect(against.resources.engagement).toBeLessThan(before + 0.5);
    const decreed = decreeLaw(start(), 'adoration', 'chapels');
    expect(optionOf(decreed, 'adoration')).toBe('chapels');
    expect(decreed.resources.engagement).toBeLessThan(start().resources.engagement);
    expect(lawFx(decreed).vocations).toBeGreaterThan(1);
  });

  it('delegated, the secretary sets the agenda from what the faithful raised', () => {
    let s = next(callSynod(start()), true);
    s = next(s, true);
    expect(s.synod?.stage).toBe('sessions');
    expect(s.synod!.agenda.length).toBeGreaterThan(0);
  });

  it('unsigned for a year, the synod closes with what it supported', () => {
    let s = next(callSynod(start()));
    s = next(next(setAgenda(s, [{ law: 'retreat', option: 'yearly' }])));
    expect(s.synod).toBeUndefined();
    expect(optionOf(s, 'retreat')).toBe('yearly');
  });

  it('you may dissolve it (c. 468)', () => {
    expect(dissolveSynod(callSynod(start())).synod).toBeUndefined();
  });

  it('the Latin Mass policy sets the usual course of the requests', () => {
    const generous = decreeLaw(start(), 'latin-policy', 'generous');
    let s = gameReducer(generous, { type: 'TEST_EVENT', kind: 'tlm-group' });
    const ev = s.events!.find((e) => e.kind === 'tlm-group')!;
    expect(ev).toBeDefined();
    expect(voteOn(start(), 'latin-policy', 'restrictive').laity).toBeLessThan(0.55);
    s = gameReducer(decreeLaw(start(), 'latin-policy', 'restrictive'), { type: 'TEST_EVENT', kind: 'tlm-group' });
    expect(s.events!.some((e) => e.kind === 'tlm-group')).toBe(true);
  });
});
