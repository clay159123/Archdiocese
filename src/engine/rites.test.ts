import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { chooseInScene, setDutyMode } from './scenes';
import { defaultArchbishop } from './archbishop';
import { advanceRites } from './rites';
import { dimsOf } from './formation';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop() });
function playBest(s: GameState): GameState {
  let t = s;
  for (let i = 0; i < 40 && t.scene && !t.scene.done; i++) {
    const n = t.scene.nodes[t.scene.node];
    t = chooseInScene(t, n.choices.reduce((b, c, k) => ((c.score ?? 0) > (n.choices[b].score ?? 0) ? k : b), 0));
  }
  return t;
}
const withRite = (kind: 'ordination' | 'dedication'): GameState => {
  const s = start();
  return { ...s, duties: { ...s.duties, pendingRite: { kind, week: s.weekStart, names: 'Fr. John Carroll', relics: true } } };
};

describe('teaching and the great rites (12d)', () => {
  it('the June ordinations leave the rite of ordination waiting for you', () => {
    const s = gameReducer(start(), { type: 'SEMINARY', op: 'ordain-now' });
    const ordainedPriests = s.log.some((l) => /Ordained priests:/.test(l.text));
    expect(s.duties?.pendingRite?.kind).toBe(ordainedPriests ? 'ordination' : undefined);
  });

  it('the rite of ordination in its order: laying on of hands in silence, chrism, the bread and wine', () => {
    const s = gameReducer(withRite('ordination'), { type: 'SCENE', op: 'start', kind: 'rites' });
    expect(s.scene?.title).toMatch(/ordination/);
    expect(s.scene!.nodes.silence.choices.find((c) => c.score === 1)!.label).toMatch(/silence/);
    expect(s.scene!.nodes.oil.choices.find((c) => c.score === 1)!.label).toBe('Sacred chrism');
    const after = playBest(s);
    expect(after.scene!.score / after.scene!.max).toBe(1);
    expect(after.duties?.pendingRite).toBeUndefined();
    expect(after.resources.faith).toBeGreaterThan(s.resources.faith);
  });

  it('the dedication: relics beneath the altar before the Prayer of Dedication, chrism, twelve crosses', () => {
    const s = gameReducer(withRite('dedication'), { type: 'SCENE', op: 'start', kind: 'rites' });
    const labels = Object.keys(s.scene!.nodes).filter((k) => /^d\d+$/.test(k)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
      .map((k) => s.scene!.nodes[k].choices.find((c) => c.score === 1)!.label);
    expect(labels.indexOf('The deposition of the relics beneath the altar')).toBeLessThan(labels.indexOf('The Prayer of Dedication'));
    expect(labels.indexOf('The Prayer of Dedication')).toBeLessThan(labels.indexOf('The anointing of the altar and the walls'));
    expect(playBest(s).scene!.score).toBe(s.scene!.max);
  });

  it('left a month, or set to let it happen, the rite takes its course', () => {
    const s = withRite('ordination');
    expect(advanceRites({ ...s, weekStart: s.weekStart + 28 }).duties?.pendingRite).toBeUndefined();
    expect(advanceRites(setDutyMode(s, 'rites', 'auto')).duties?.pendingRite).toBeUndefined();
    expect(advanceRites(s).duties?.pendingRite).toBeDefined();
  });

  it('a talk to the seminarians deepens their spiritual formation', () => {
    const s = start();
    const before = (s.seminary?.seminarians ?? []).map((m) => dimsOf(m).spiritual);
    const after = playBest(gameReducer(s, { type: 'SCENE', op: 'start', kind: 'teaching', target: 'seminarians' }));
    const now = (after.seminary?.seminarians ?? []).map((m) => dimsOf(m).spiritual);
    if (before.length) expect(now[0]).toBeGreaterThan(before[0]);
    expect(after.duties?.lastTeaching).toBe(s.weekStart);
  });

  it('a catechesis for the confirmandi draws the young in', () => {
    const s = start();
    const after = playBest(gameReducer(s, { type: 'SCENE', op: 'start', kind: 'teaching', target: 'confirmandi' }));
    expect(after.resources.engagement).toBeGreaterThan(s.resources.engagement);
  });
});
