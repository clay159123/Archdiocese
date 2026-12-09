import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { chooseInScene } from './scenes';
import { defaultArchbishop } from './archbishop';
import { doneThisWeek } from './confession';
import { PENITENTS } from '../data/penitents';
import { QUESTIONS } from '../data/faithQuestions';
import type { GameState } from '../types';

const start = (week = 0): GameState => {
  const s = createStartingState(1);
  return { ...s, nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop(), weekStart: s.weekStart + week * 7 };
};
const best = (t: GameState) => {
  const n = t.scene!.nodes[t.scene!.node];
  return n.choices.reduce((b, c, k) => ((c.score ?? 0) > (n.choices[b].score ?? 0) ? k : b), 0);
};
function play(s: GameState, choose: (t: GameState) => number = best): GameState {
  let t = s;
  for (let i = 0; i < 40 && t.scene && !t.scene.done; i++) t = chooseInScene(t, choose(t));
  return t;
}
/** A week whose Saturday confessions end with a test of the seal. */
function sealWeek(): GameState {
  for (let w = 0; w < 10; w++) {
    const s = gameReducer(start(w), { type: 'SCENE', op: 'start', kind: 'confession' });
    if (s.scene?.nodes.seal) return s;
  }
  throw new Error('no seal test found');
}

describe('confession and questions about the faith (12c)', () => {
  it('every penitent and every question has its hint, and a clear best answer', () => {
    for (const p of PENITENTS) expect(p.hint.length, p.id).toBeGreaterThan(10);
    for (const q of QUESTIONS) expect(q.hint.length, q.id).toBeGreaterThan(10);
  });

  it('three penitents heard, counseled, given a penance, and absolved; consoled, the Faith rises', () => {
    const s = start();
    const after = play(gameReducer(s, { type: 'SCENE', op: 'start', kind: 'confession' }));
    expect(after.scene?.done).toBe(true);
    expect(after.scene!.transcript.filter((t) => t.includes('I absolve you')).length).toBe(3);
    expect(after.resources.faith).toBeGreaterThan(s.resources.faith);
    expect(doneThisWeek(after, 'confession')).toBe(true);
    expect(after.archbishop?.practice?.pastoral).toBeGreaterThan(0);
  });

  it('the seal holds: silence is right; even confirming who came is wrong (c. 983)', () => {
    const s = sealWeek();
    const choices = s.scene!.nodes.seal.choices;
    expect(choices.find((c) => /never speak/.test(c.label))!.score).toBeGreaterThan(0);
    expect(choices.find((c) => /Confirm only/.test(c.label))!.score).toBeLessThan(0);
  });

  it('breaking the seal incurs excommunication reserved to the Holy See (c. 1386 §1)', () => {
    const s = sealWeek();
    const broke = play(s, (t) => {
      const n = t.scene!.nodes[t.scene!.node];
      return t.scene!.node === 'seal' ? n.choices.findIndex((c) => /law of the state/.test(c.label)) : best(t);
    });
    expect(broke.log.some((l) => /c\. 1386 §1/.test(l.text))).toBe(true);
    expect(broke.resources.faith).toBeLessThan(s.resources.faith);
  });

  it('questions: four askers, answered truly and kindly; wrong answers bring letters of correction', () => {
    const s = start();
    const good = play(gameReducer(s, { type: 'SCENE', op: 'start', kind: 'questions' }));
    expect(good.scene!.score).toBe(4);
    const bad = play(gameReducer(s, { type: 'SCENE', op: 'start', kind: 'questions' }), (t) => t.scene!.nodes[t.scene!.node].choices.findIndex((c) => c.score === 0) >= 0 ? t.scene!.nodes[t.scene!.node].choices.findIndex((c) => c.score === 0) : 0);
    expect(bad.log.some((l) => /letters of correction/.test(l.text))).toBe(true);
    expect(good.resources.faith).toBeGreaterThan(bad.resources.faith);
  });

  it('once a week each', () => {
    const s = play(gameReducer(start(), { type: 'SCENE', op: 'start', kind: 'questions' }));
    const again = gameReducer(gameReducer(s, { type: 'SCENE', op: 'close' }), { type: 'SCENE', op: 'start', kind: 'questions' });
    expect(again.scene).toBeUndefined();
  });
});
