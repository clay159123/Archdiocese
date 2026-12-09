import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advanceLetters, defaultLegend, docsOf, letterOccasion } from './letters';
import { chooseInScene, setDutyMode } from './scenes';
import { defaultArchbishop } from './archbishop';
import { freePriests } from './parishes';
import type { GameAction, GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop() });
const act = (s: GameState, a: GameAction) => gameReducer(s, a);
function playBest(s: GameState): GameState {
  let t = s;
  for (let i = 0; i < 30 && t.scene && !t.scene.done; i++) {
    const n = t.scene.nodes[t.scene.node];
    t = chooseInScene(t, n.choices.reduce((b, c, k) => ((c.score ?? 0) > (n.choices[b].score ?? 0) ? k : b), 0));
  }
  return t;
}

describe('letters, decrees, and the seal (12b)', () => {
  it('your acts go to your desk to be put in writing', () => {
    let s = act(start(), { type: 'PARISHES', op: 'merge', from: 'st-therese', into: 'st-joseph' });
    expect(docsOf(s).pending.map((d) => d.kind)).toEqual(['merger']);
    s = act(s, { type: 'APPOINT', office: 'chancellor', id: 'walsh' });
    expect(docsOf(s).pending.length).toBe(2);
  });

  it('drawn up well: reasons (c. 51), the consultation the law requires, signature and countersignature (c. 474), the seal', () => {
    let s = act(start(), { type: 'PARISHES', op: 'merge', from: 'st-therese', into: 'st-joseph' });
    s = act(s, { type: 'SCENE', op: 'start', kind: 'letters', target: docsOf(s).pending[0].id });
    s = playBest(s);
    const doc = s.scene!.doc!.join('\n');
    expect(doc).toMatch(/by the grace of God and the favor of the Apostolic See/);
    expect(doc).toMatch(/c\. 515 §2/);
    expect(doc).toMatch(/Chancellor/);
    expect(s.scene!.score / s.scene!.max).toBe(1);
    expect(docsOf(s).pending).toHaveLength(0);
    expect(docsOf(s).archive[0].by).toBe('you');
  });

  it('a decree without the countersignature is marked down: it would be invalid', () => {
    let s = act(start(), { type: 'PARISHES', op: 'merge', from: 'st-therese', into: 'st-joseph' });
    s = act(s, { type: 'SCENE', op: 'start', kind: 'letters', target: docsOf(s).pending[0].id });
    const sign = s.scene!.nodes.sign.choices.find((c) => /suffices/.test(c.label))!;
    expect(sign.score).toBe(0);
    expect(sign.note).toMatch(/c\. 474/);
  });

  it('left a month, the Chancellor prepares it; set to let it happen, at once', () => {
    let s = act(start(), { type: 'PARISHES', op: 'merge', from: 'st-therese', into: 'st-joseph' });
    s = advanceLetters({ ...s, weekStart: s.weekStart + 28 });
    expect(docsOf(s).pending).toHaveLength(0);
    expect(docsOf(s).archive[0].by).toBe('chancellor');
    const auto = act(setDutyMode(start(), 'letters', 'auto'), { type: 'PARISHES', op: 'found', spec: { name: 'Holy Spirit', from: 'ol-guadalupe', share: 0.3, pastor: freePriests(start())[0].id } });
    expect(docsOf(auto).pending).toHaveLength(0);
    expect(docsOf(auto).archive).toHaveLength(1);
  });

  it('only the important ones: appointments go to the Chancellor, a merger to you', () => {
    let s = setDutyMode(start(), 'letters', 'important');
    s = act(s, { type: 'APPOINT', office: 'chancellor', id: 'walsh' });
    expect(docsOf(s).pending).toHaveLength(0);
    s = act(s, { type: 'PARISHES', op: 'merge', from: 'st-therese', into: 'st-joseph' });
    expect(docsOf(s).pending).toHaveLength(1);
  });

  it('a pastoral letter, once a season, raises the Faith', () => {
    const s = start();
    expect(letterOccasion(s)).not.toBeNull();
    const after = playBest(act(s, { type: 'SCENE', op: 'start', kind: 'letters', target: 'letter' }));
    expect(after.resources.faith).toBeGreaterThan(s.resources.faith);
    expect(letterOccasion(after)).toBeNull();
  });

  it('the seal’s legend is in Latin capitals', () => {
    expect(defaultLegend(start())).toMatch(/^SIGILLVM · .* · ARCHIEPISCOPI · PORT SAINT CLARE$/);
    const s = act(start(), { type: 'SEAL', patch: { shape: 'round', wax: 'green' } });
    expect(s.seal?.shape).toBe('round');
  });
});
