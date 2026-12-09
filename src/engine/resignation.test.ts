import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop } from './archbishop';
import { decideEvent } from './events';
import { advanceWeek } from './simulation';
import { advanceResignation, ageOf, askCoadjutor, resignationOf } from './resignation';
import { decisionsPerWeek } from './curia';
import { chooseInScene, startScene } from './scenes';
import { gameReducer } from './reducer';
import { romeOf } from './cardinal';
import type { GameState } from '../types';

/** An Archbishop of the given age this year. */
const aged = (age: number, cardinal = false): GameState => {
  const s = { ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined } as GameState;
  const year = new Date(s.weekStart * 86_400_000).getUTCFullYear();
  return { ...s, archbishop: { ...defaultArchbishop(), installed: 2010, born: year - age, ...(cardinal ? { cardinal: { created: s.weekStart, title: 'clemente', order: 'priest' as const } } : {}) } };
};
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) s = advanceWeek(s).state; return s; };
const offer = (s: GameState, choice: string) => {
  s = advanceResignation(s);
  return decideEvent(s, s.events!.find((e) => e.kind === 'resign-75')!.id, choice);
};

describe('seventy-five and eighty (11d)', () => {
  it('at seventy-five, and not before, the resignation is asked (c. 401 §1)', () => {
    expect((advanceResignation(aged(74)).events ?? []).some((e) => e.kind === 'resign-75')).toBe(false);
    expect((advanceResignation(aged(75)).events ?? []).some((e) => e.kind === 'resign-75')).toBe(true);
  });

  it('offered: accepted in time; the farewell; then Archbishop Emeritus, and the game ends', () => {
    let s = offer(aged(75), 'offer');
    const r = resignationOf(s);
    expect(r.acceptAt! - s.weekStart).toBeLessThanOrEqual(48 * 7);
    s = { ...s, weekStart: r.acceptAt! - 7 };
    s = weeks(s, 1);
    expect(resignationOf(s).accepted).toBeTruthy();
    expect(s.duties?.pendingRite?.kind).toBe('farewell');
    s = startScene(s, 'rites');
    for (let i = 0; i < 10 && s.scene && !s.scene.done; i++) {
      const node = s.scene.nodes[s.scene.node];
      const best = node.choices.reduce((b, c, j) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? j : b), 0);
      s = chooseInScene(s, best);
    }
    expect(s.ended?.kind).toBe('retired');
    expect(s.ended?.title).toMatch(/Archbishop Emeritus/);
    // The next game: his successor here, the old Archbishop now emeritus.
    const next = gameReducer(s, { type: 'NEW_GAME', options: { archbishop: { ...defaultArchbishop(), given: 'Edward', surname: 'Hale' }, succession: true } });
    expect(next.predecessor).toMatch(/Archbishop Emeritus/);
    expect(next.ended).toBeUndefined();
    expect(next.myResignation).toBeUndefined();
  });

  it('left unplayed, the resignation takes effect four weeks after it is accepted', () => {
    let s = offer(aged(75), 'offer');
    s = { ...s, weekStart: resignationOf(s).acceptAt! - 7 };
    s = weeks(s, 6);
    expect(s.ended?.kind).toBe('retired');
  });

  it('a coadjutor: from seventy, a second decision each week, and he succeeds you (c. 403 §3, 409 §1)', () => {
    expect(askCoadjutor(aged(69)).myResignation).toBeUndefined();
    let s = askCoadjutor(aged(72));
    const c = resignationOf(s).coadjutor!;
    s = { ...s, weekStart: c.arrives - 7 };
    s = weeks(s, 1);
    expect(resignationOf(s).coadjutor?.here).toBe(true);
    expect(decisionsPerWeek(s)).toBe(2);
  });

  it('asking to stay: a longer wait when the archdiocese thrives', () => {
    const thriving = (x: GameState) => ({ ...x, resources: { ...x.resources, faith: 85, engagement: 80 } });
    const struggling = (x: GameState) => ({ ...x, resources: { ...x.resources, faith: 25, engagement: 20 } });
    const wait = (x: GameState) => resignationOf(x).acceptAt! - x.weekStart;
    expect(wait(offer(thriving(aged(75)), 'stay'))).toBeGreaterThan(wait(offer(struggling(aged(75)), 'stay')));
  });

  it('at eighty a cardinal leaves the dicasteries and the electors, and stays a cardinal', () => {
    let s = aged(80, true);
    s = { ...s, rome: { ...romeOf(s), dicasteries: ['clergy', 'bishops'] } };
    s = advanceResignation(s);
    expect(romeOf(s).dicasteries).toEqual([]);
    expect(s.archbishop?.cardinal).toBeTruthy();
    expect(ageOf(s)).toBe(80);
  });
});
