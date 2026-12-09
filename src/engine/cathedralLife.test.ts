import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { lifeWeek } from './cathedralLife';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const life = (s: GameState, key: 'upkeep' | 'visitors' | 'music' | 'hours' | 'shop', value: string) => act(s, { type: 'SET_CATHEDRAL_LIFE', key, value });
/** A dedicated cathedral, with no events interrupting. */
function dedicated(sets: [string, string][] = []): GameState {
  let s = createStartingState(1);
  for (const [k, v] of sets) s = act(s, { type: 'SET_CATHEDRAL', key: k as never, value: v });
  for (let i = 0; i < 30 && s.cathedral.stage !== 'dedicated'; i++) {
    s = { ...s, cathedral: { ...s.cathedral, decision: undefined } };
    s = act(s, { type: 'CATHEDRAL_PROJECT', op: 'test-skip' });
  }
  return s;
}
const weeks = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) s = act({ ...s, cathedral: { ...s.cathedral, decision: undefined } }, { type: 'ADVANCE', mode: 'week' });
  return s;
};

describe('the life of the cathedral', () => {
  it('starts at its dedication, and cannot be run before', () => {
    expect(life(createStartingState(1), 'music', 'professional').cathedral.life).toBeUndefined();
    const s = dedicated();
    expect(s.cathedral.stage).toBe('dedicated');
    expect(s.cathedral.life!.condition).toBe(100);
  });

  it('keeps or loses its condition by its upkeep', () => {
    const s = dedicated();
    expect(weeks(life(s, 'upkeep', 'deferred'), 52).cathedral.life!.condition).toBeLessThan(96);
    expect(weeks(life({ ...s, cathedral: { ...s.cathedral, life: { ...s.cathedral.life!, condition: 80 } } }, 'upkeep', 'conservation'), 52).cathedral.life!.condition).toBeGreaterThan(82);
    expect(lifeWeek(life(s, 'upkeep', 'conservation')).costs).toBeGreaterThan(lifeWeek(life(s, 'upkeep', 'deferred')).costs);
  });

  it('draws more visitors with tours, a pilgrim program, and beauty, and less when neglected', () => {
    const s = dedicated();
    const open = lifeWeek(s).visitors;
    expect(lifeWeek(life(s, 'visitors', 'tours')).visitors).toBeGreaterThan(open * 1.5);
    expect(lifeWeek(life(s, 'visitors', 'pilgrims')).visitors).toBeGreaterThan(open * 2);
    expect(lifeWeek({ ...s, cathedral: { ...s.cathedral, basilica: true } }).visitors).toBeGreaterThan(open);
    expect(lifeWeek({ ...s, cathedral: { ...s.cathedral, life: { ...s.cathedral.life!, condition: 50 } } }).visitors).toBeLessThan(open);
  });

  it('sells from the shop only with tours or pilgrims, and recordings only with a professional choir', () => {
    let s = dedicated();
    const before = lifeWeek(s).income;
    s = life(s, 'shop', 'rosaries');
    expect(lifeWeek(s).income).toBe(before); // doors open only: no shop
    s = life(s, 'visitors', 'tours');
    const withRosaries = lifeWeek(s).income;
    expect(lifeWeek(life(s, 'shop', 'rosaries')).income).toBeLessThan(withRosaries); // taken off the shelves
    const rec = life(s, 'shop', 'recordings');
    expect(lifeWeek(rec).costs).toBe(lifeWeek(s).costs);
    expect(lifeWeek(life(rec, 'music', 'professional')).income).toBeGreaterThan(lifeWeek(life(s, 'music', 'professional')).income);
  });

  it('designs the shop’s own items: finer ones cost more to stock and earn more', () => {
    let s = life(life(dedicated(), 'visitors', 'tours'), 'shop', 'rosaries');
    const plain = lifeWeek(s);
    s = act(s, { type: 'SET_SHOP_DESIGN', item: 'rosaries', key: 'beads', value: 'silver' });
    s = act(s, { type: 'SET_SHOP_DESIGN', item: 'rosaries', key: 'crucifix', value: 'silver' });
    const fine = lifeWeek(s);
    expect(fine.costs).toBeGreaterThan(plain.costs);
    expect(fine.income).toBeGreaterThan(plain.income);
    // Nonsense is refused
    expect(act(s, { type: 'SET_SHOP_DESIGN', item: 'rosaries', key: 'beads', value: 'gold-plated-plastic' }).cathedral.life!.shopDesign!.rosaries!.beads).toBe('silver');
  });

  it('needs a chapel for perpetual adoration', () => {
    expect(life(dedicated(), 'hours', 'adoration').cathedral.life!.hours).toBe('sunday');
    expect(life(dedicated([['chapels', 'two']]), 'hours', 'adoration').cathedral.life!.hours).toBe('adoration');
  });

  it('endows the cathedral from the building fund, and the endowment pays toward upkeep', () => {
    let s = dedicated();
    s = { ...s, cathedral: { ...s.cathedral, fund: { ...s.cathedral.fund, balance: 10_000_000 } } };
    const before = lifeWeek(s).income;
    s = act(s, { type: 'CATHEDRAL_PROJECT', op: 'endow', value: 10_000_000 });
    expect(s.cathedral.fund.balance).toBe(0);
    expect(s.cathedral.life!.endowment).toBe(10_000_000);
    // 4% a year, and half a point more with a Finance Officer as able as Margaret Hale
    expect(lifeWeek(s).income - before).toBe(Math.round((10_000_000 * 0.045) / 52));
  });

  it('raises Faith and fills the cathedral parish over the years', () => {
    const s: GameState = { ...dedicated([['chapels', 'two']]), parishCare: undefined }; // the cathedral alone, not the curia's missions
    const run = (t: GameState) => weeks(t, 156);
    const plain = run(life(s, 'upkeep', 'deferred'));
    const rich = run(life(life(life(s, 'music', 'professional'), 'hours', 'adoration'), 'upkeep', 'conservation'));
    expect(rich.resources.faith).toBeGreaterThan(plain.resources.faith);
    expect(lifeWeek(rich).attendance).toBeGreaterThan(lifeWeek(plain).attendance);
  });
});
