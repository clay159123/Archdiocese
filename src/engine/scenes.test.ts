import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advanceDuties, buildMass, chooseInScene, creedToday, gloriaToday, practiceBonus, setDutyMode, startScene } from './scenes';
import { defaultArchbishop, effectiveSkills } from './archbishop';
import { liturgicalDay } from './calendar';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop() });
const day = (y: number, m: number, d: number) => liturgicalDay(y, m - 1, d);

/** Plays a scene to its end, choosing the best option at each step. */
function playBest(s: GameState): GameState {
  let t = s;
  for (let i = 0; i < 40 && t.scene && !t.scene.done; i++) {
    const node = t.scene.nodes[t.scene.node];
    const best = node.choices.reduce((b, c, k) => ((c.score ?? 0) > (node.choices[b].score ?? 0) ? k : b), 0);
    t = chooseInScene(t, best);
  }
  return t;
}

describe('the Archbishop’s own duties: Mass (12a)', () => {
  it('the Gloria and the Creed follow the day (GIRM 53, 68)', () => {
    expect(gloriaToday(day(2026, 12, 6))).toBe(false); // a Sunday of Advent
    expect(creedToday(day(2026, 12, 6))).toBe(true);
    expect(gloriaToday(day(2027, 1, 17))).toBe(true); // a Sunday in Ordinary Time
    expect(gloriaToday(day(2027, 2, 2))).toBe(true); // the Presentation, a feast
    expect(creedToday(day(2027, 2, 2))).toBe(false);
  });

  it('vesting follows the real order, with the vesting prayers', () => {
    const sc = buildMass(start(), 'st-joseph');
    const firsts = sc.nodes['vest-0'].choices.filter((c) => c.score === 1).map((c) => c.label);
    expect(firsts).toEqual(['Amice']);
    expect(sc.nodes['vest-0'].choices.find((c) => c.score === 1)!.note).toMatch(/helmet of salvation/);
  });

  it('played well, the parish and the Faith rise, and practice counts', () => {
    const s = start();
    const before = s.parishes.find((p) => p.id === 'st-joseph')!.attendance;
    const after = playBest(startScene(s, 'mass', 'st-joseph'));
    expect(after.scene?.done).toBe(true);
    expect(after.scene!.score / after.scene!.max).toBeGreaterThan(0.9);
    expect(after.parishes.find((p) => p.id === 'st-joseph')!.attendance).toBeGreaterThan(before);
    expect(after.archbishop?.practice?.preaching).toBeGreaterThan(0);
    expect(after.duties?.lastVisit?.['st-joseph']).toBe(s.weekStart);
  });

  it('practice raises a skill, up to +2', () => {
    const s = start();
    const base = effectiveSkills(s.archbishop!).preaching;
    const drilled = { ...s, archbishop: { ...s.archbishop!, practice: { preaching: 95 } } };
    expect(practiceBonus(drilled, 'preaching')).toBe(2);
    expect(effectiveSkills(drilled.archbishop!).preaching).toBe(Math.min(10, base + 2));
  });

  it('left to take its course, he visits a parish monthly, as his skills allow', () => {
    const s = setDutyMode(start(), 'mass', 'auto');
    const first = { ...s, weekStart: s.weekStart + 7 }; // the first week of January
    const after = advanceDuties(first);
    expect(Object.keys(after.duties?.lastVisit ?? {}).length).toBe(1);
  });

  it('every step with a real choice explains itself to the Hint button', () => {
    const sc = buildMass(start(), 'st-joseph');
    for (const [id, n] of Object.entries(sc.nodes)) {
      const differs = n.choices.some((c) => (c.score ?? 0) !== (n.choices[0].score ?? 0));
      if (differs && id !== 'dismissal') expect(n.hint, id).toBeTruthy();
    }
  });

  it('a scene is set aside when the week turns', () => {
    const s = gameReducer(start(), { type: 'SCENE', op: 'start', kind: 'mass' });
    expect(s.scene).toBeDefined();
    expect(gameReducer(s, { type: 'ADVANCE', mode: 'week' }).scene).toBeUndefined();
  });
});
