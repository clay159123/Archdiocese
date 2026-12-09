import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop } from './archbishop';
import { decideEvent, openEvent, testEvent } from './events';
import { advanceWeek } from './simulation';
import { chooseInScene, startScene } from './scenes';
import { advanceRomeDuties, chooseDicasteries, influenceOf, isAway } from './romeDuties';
import { romeOf } from './cardinal';
import { decisionsPerWeek } from './curia';
import { setDelegation } from './delegation';
import { DICASTERIES } from '../data/rome';
import type { GameState } from '../types';

const cardinal = (): GameState => {
  const s = { ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined };
  return { ...s, archbishop: { ...defaultArchbishop(), installed: 2018, cardinal: { created: s.weekStart, title: 'clemente', order: 'priest' } } };
};
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) s = advanceWeek(s).state; return s; };
const summoned = (s: GameState) => s.events!.find((e) => e.kind === 'rome-summons')!;

describe('a cardinal’s duties (11b)', () => {
  it('every dicastery has two questions, each with one best answer', () => {
    for (const d of DICASTERIES) {
      expect(d.questions).toHaveLength(2);
      for (const q of d.questions) expect(q.options.filter((o) => o.score === 1)).toHaveLength(1);
    }
  });

  it('a new cardinal is named to two dicasteries, by his gifts (c. 356)', () => {
    const s = advanceRomeDuties(cardinal());
    expect(romeOf(s).dicasteries).toEqual(chooseDicasteries(s));
    expect(romeOf(s).dicasteries).toHaveLength(2);
    expect(Object.keys(romeOf(s).plenaries ?? {})).toHaveLength(2);
  });

  it('a written opinion keeps you home; standing grows a little', () => {
    let s = testEvent(advanceRomeDuties(cardinal()), 'rome-summons');
    const before = influenceOf(s);
    s = decideEvent(s, summoned(s).id, 'votum');
    expect(influenceOf(s)).toBeGreaterThan(before);
    expect(isAway(s)).toBe(false);
  });

  it('going in person: away, the curia carries the see, the scene, and home again', () => {
    let s = testEvent(advanceRomeDuties(cardinal()), 'rome-summons');
    s = decideEvent(s, summoned(s).id, 'go');
    s = weeks(s, 1);
    expect(isAway(s)).toBe(true);
    expect(decisionsPerWeek(s)).toBe(0);
    // What you would have decided goes to whom you delegated it to.
    s = setDelegation(s, 'admin', 'ask');
    s = openEvent(s, { kind: 'roof', week: s.weekStart, due: s.weekStart + 14, data: { parish: 'st-brigid' } });
    const before = influenceOf(s);
    s = startScene(s, 'rome');
    expect(s.scene?.kind).toBe('rome');
    for (let i = 0; i < 10 && s.scene; i++) {
      const node = s.scene.nodes[s.scene.node];
      const best = node.choices.reduce((b, c, j) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? j : b), 0);
      s = chooseInScene(s, best);
    }
    expect(influenceOf(s)).toBeGreaterThan(before + 3);
    s = weeks(s, 2);
    expect(isAway(s)).toBe(false);
    expect((s.events ?? []).some((e) => e.kind === 'roof')).toBe(false);
  });

  it('“Let it happen” answers every summons itself', () => {
    let s = advanceRomeDuties(cardinal());
    s = { ...s, duties: { ...s.duties, modes: { rome: 'auto' } } };
    const d = romeOf(s).dicasteries![0];
    s = advanceRomeDuties({ ...s, rome: { ...romeOf(s), plenaries: { ...romeOf(s).plenaries, [d]: s.weekStart } } });
    expect((s.events ?? []).some((e) => e.kind === 'rome-summons')).toBe(false);
  });

  it('only a cardinal is summoned', () => {
    const s = { ...cardinal(), archbishop: defaultArchbishop() };
    const after = advanceRomeDuties(s);
    expect(romeOf(after).dicasteries).toBeUndefined();
    expect((after.events ?? []).some((e) => e.kind === 'rome-summons')).toBe(false);
  });
});
