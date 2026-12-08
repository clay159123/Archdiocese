import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { additionOffers } from './cathedralGrowth';
import { ADDITIONS } from '../data/cathedral/additions';
import { lifeWeek } from './cathedralLife';
import { estimate } from './cathedral';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const op = (s: GameState, o: Extract<GameAction, { type: 'CATHEDRAL_PROJECT' }>['op'], value?: number) => act(s, { type: 'CATHEDRAL_PROJECT', op: o, value });
const add = (s: GameState, id: string) => op(s, 'add', ADDITIONS.findIndex((a) => a.id === id));
function dedicated(sets: [string, string][] = []): GameState {
  let s = createStartingState(1);
  for (const [k, v] of sets) s = act(s, { type: 'SET_CATHEDRAL', key: k as never, value: v });
  for (let i = 0; i < 30 && s.cathedral.stage !== 'dedicated'; i++) s = op({ ...s, cathedral: { ...s.cathedral, decision: undefined } }, 'test-skip');
  return { ...s, cathedral: { ...s.cathedral, basilica: true, fund: { ...s.cathedral.fund, balance: 500_000_000 } } };
}
const weeks = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) s = act({ ...s, cathedral: { ...s.cathedral, decision: undefined } }, { type: 'ADVANCE', mode: 'week' });
  return s;
};

describe('growing the cathedral', () => {
  it('offers only what fits the design and its style', () => {
    const gothic = additionOffers(dedicated([['style', 'gothic'], ['plan', 'latin-cross']])).map((o) => o.addition.id);
    expect(gothic).toContain('chevet');
    expect(gothic).toContain('rose');
    const baroque = additionOffers(dedicated([['style', 'baroque']])).map((o) => o.addition.id);
    expect(baroque).not.toContain('chevet');
    expect(baroque).not.toContain('rose');
  });

  it('costs a quarter more than building it new, and changes the design when finished', () => {
    let s = dedicated([['style', 'gothic']]);
    const offer = additionOffers(s).find((o) => o.addition.id === 'chapels')!;
    const diff = estimate({ ...s.cathedral.design, chapels: 'two' }).cost - estimate(s.cathedral.design).cost;
    expect(offer.cost).toBeCloseTo(diff * 1.25, -5);
    s = add(s, 'chapels');
    expect(s.cathedral.growth!.current!.id).toBe('chapels');
    expect(additionOffers(s).every((o) => o.blocked)).toBe(true); // one at a time
    s = weeks(s, offer.weeks + 2);
    expect(s.cathedral.design.chapels).toBe('two');
    expect(s.cathedral.growth!.built).toContain('chapels');
  });

  it('waits for the councils above $5 million, and stalls without money', () => {
    let s = add(dedicated(), 'museum');
    expect(s.cathedral.growth!.current!.start).toBe(s.weekStart + 28);
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, balance: 0 } } };
    s = weeks(s, 6);
    expect(s.cathedral.growth!.current!.stalled).toBe(true);
    expect(s.cathedral.growth!.current!.spent).toBe(0);
  });

  it('new buildings change the life of the cathedral', () => {
    const s = dedicated();
    const before = lifeWeek(s);
    const done = op(add(s, 'museum'), 'test-skip');
    expect(done.cathedral.growth!.built).toContain('museum');
    expect(lifeWeek(done).visitors).toBeGreaterThan(before.visitors);
    expect(lifeWeek(op(add(s, 'mausoleum'), 'test-skip')).income).toBe(before.income + 10_000);
  });

  it('a ring of bells needs a tower', () => {
    let s = dedicated([['bells', 'three'], ['towers', 'none']]);
    expect(additionOffers(s).find((o) => o.addition.id === 'bells')!.blocked).toMatch(/tower/);
    s = op(add(s, 'campanile'), 'test-skip');
    expect(additionOffers(s).find((o) => o.addition.id === 'bells')!.blocked).toBeNull();
  });

  it('lays the former archbishops in the crypt, once, if there is one', () => {
    expect(op(dedicated([['crypt', 'none']]), 'translate').cathedral.growth?.translated).toBeFalsy();
    const s = op(dedicated([['crypt', 'burial']]), 'translate');
    expect(s.cathedral.growth!.translated).toBe(true);
    expect(s.log[0].text).toMatch(/c\. 1242/);
  });
});
