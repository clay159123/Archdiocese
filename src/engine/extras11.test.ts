import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { defaultArchbishop } from './archbishop';
import { decideEvent, testEvent } from './events';
import { advanceWeek } from './simulation';
import { chooseInScene, startScene } from './scenes';
import { gameReducer } from './reducer';
import { romeOf } from './cardinal';
import { isAway } from './romeDuties';
import { DEFAULT_TOMB, advancePredecessor, epitaph, roman, selfInterred, tombCost } from './tomb';
import { endTenure } from './resignation';
import type { GameState } from '../types';

const base = (cardinal = false): GameState => {
  const s = { ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined } as GameState;
  return { ...s, archbishop: { ...defaultArchbishop(), installed: 2010, born: 1950, ...(cardinal ? { cardinal: { created: s.weekStart, title: 'clemente', order: 'priest' as const } } : {}) } };
};
const weeks = (s: GameState, n: number) => { for (let i = 0; i < n; i++) s = advanceWeek(s).state; return s; };
const play = (s: GameState) => {
  for (let i = 0; i < 20 && s.scene && !s.scene.done; i++) {
    const node = s.scene.nodes[s.scene.node];
    const best = node.choices.reduce((b, c, j) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? j : b), 0);
    s = chooseInScene(s, best);
  }
  return s;
};
/** Retired with a tomb designed, then succeeded. */
const succeeded = (cardinal: boolean) => {
  let s = gameReducer(base(cardinal), { type: 'TOMB', who: 'own', design: { ...DEFAULT_TOMB, kind: 'wall', stone: 'carrara' } });
  s = endTenure(s, 0.5);
  return gameReducer(s, { type: 'NEW_GAME', options: { archbishop: { ...defaultArchbishop(), given: 'Edward', surname: 'Hale' }, succession: true } });
};

describe('Stage 11 extras', () => {
  it('Roman numerals and the epitaph', () => {
    expect(roman(1950)).toBe('MCML');
    expect(roman(2044)).toBe('MMXLIV');
    const s = base(true);
    const lines = epitaph(DEFAULT_TOMB, selfInterred(s)!);
    expect(lines[0]).toBe('HIC IACET');
    expect(lines.join(' ')).toMatch(/S\.R\.E\. PRESBYTER CARDINALIS TIT\. S\. CLEMENTIS/);
    expect(lines.join(' ')).toMatch(/NATVS A\.D\. MCML/);
    expect(tombCost({ ...DEFAULT_TOMB, kind: 'effigy', stone: 'verde' })).toBeGreaterThan(tombCost(DEFAULT_TOMB));
  });

  it('your tomb goes with you: your successor finds it waiting', () => {
    const s = succeeded(false);
    expect(s.predecessorInfo?.tomb?.kind).toBe('wall');
    expect(s.predecessorInfo?.kind).toBe('emeritus');
    expect(s.tomb).toBeUndefined();
  });

  it('the Archbishop Emeritus dies; his funeral; buried in his tomb, and a cardinal’s hat hung in the vault', () => {
    let s = succeeded(true);
    // He is old; make the week's chance certain.
    for (let i = 0; i < 400 && !s.predecessorInfo?.died; i++) s = advancePredecessor({ ...s, rngSeed: i * 7919 + 1 });
    expect(s.predecessorInfo?.died).toBeTruthy();
    expect(s.duties?.pendingRite?.kind).toBe('funeral');
    const before = s.resources.treasury;
    s = play(startScene(s, 'rites'));
    expect(s.predecessorInfo?.buried).toBe(true);
    expect(s.resources.treasury).toBe(before - tombCost({ ...DEFAULT_TOMB, kind: 'wall', stone: 'carrara' }));
    expect(s.galeri?.[0]).toMatch(/Cardinal Callahan/);
  });

  it('the Synod of Bishops: elected or named, three weeks in Rome, a scene', () => {
    let s = testEvent(base(), 'rome-synod');
    s = decideEvent(s, s.events!.find((e) => e.kind === 'rome-synod')!.id, 'go');
    s = weeks(s, 1);
    expect(isAway(s)).toBe(true);
    expect(romeOf(s).task?.kind).toBe('synod');
    s = play(startScene(s, 'rome'));
    expect(romeOf(s).task).toBeUndefined();
  });

  it('a papal visit to your city: hosted at home, a scene, and the archdiocese rejoices', () => {
    let s = testEvent(base(), 'papal-visit');
    s = decideEvent(s, s.events!.find((e) => e.kind === 'papal-visit')!.id, 'modest');
    s = weeks(s, 1);
    expect(romeOf(s).task?.kind).toBe('visit');
    expect(isAway(s)).toBe(false);
    const faith = s.resources.faith;
    s = play(startScene(s, 'rome'));
    expect(s.resources.faith).toBeGreaterThan(faith + 1.5);
  });
});
