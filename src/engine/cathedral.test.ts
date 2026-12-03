import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { cathedralName, estimate } from './cathedral';
import { DEFAULT_CATHEDRAL } from '../data/cathedral/options';

describe('the new cathedral', () => {
  it('starts with the old church as the pro-cathedral and a design to work on', () => {
    const s = createStartingState(1);
    expect(s.parishes.find((p) => p.id === 'cathedral')!.name).toBe('Pro-Cathedral of the Immaculate Conception');
    expect(s.cathedral.stage).toBe('design');
    expect(cathedralName(s.cathedral.design)).toBe('Metropolitan Cathedral of the Immaculate Conception');
  });

  it('estimates in the range of recent American cathedrals', () => {
    const e = estimate(DEFAULT_CATHEDRAL);
    expect(e.cost).toBeGreaterThan(80_000_000);
    expect(e.cost).toBeLessThan(250_000_000);
    expect(e.years).toBeGreaterThanOrEqual(5);
    expect(e.harmony).toBe(10);
  });

  it('costs more and takes longer when bigger, and less in simpler styles', () => {
    const big = estimate({ ...DEFAULT_CATHEDRAL, size: '4000' });
    const small = estimate({ ...DEFAULT_CATHEDRAL, size: '800' });
    expect(big.cost).toBeGreaterThan(small.cost);
    expect(big.years).toBeGreaterThan(small.years);
    const mission = estimate({ ...DEFAULT_CATHEDRAL, style: 'mission', material: 'stucco', roof: 'tile', towers: 'twin', rose: 'no', portal: 'plain', statues: 'none' });
    expect(mission.cost).toBeLessThan(estimate(DEFAULT_CATHEDRAL).cost);
  });

  it('lowers harmony for choices unusual for the style, and flags impossible ones', () => {
    const odd = estimate({ ...DEFAULT_CATHEDRAL, style: 'modern' });
    expect(odd.harmony).toBeLessThan(10);
    expect(odd.unusual.length).toBeGreaterThan(0);
    expect(estimate({ ...DEFAULT_CATHEDRAL, site: 'pro-cathedral', size: '2500' }).problems).toHaveLength(1);
  });

  it('changes the design, and refuses titles the Church does not allow', () => {
    let s = gameReducer(createStartingState(1), { type: 'SET_CATHEDRAL', key: 'style', value: 'romanesque' });
    expect(s.cathedral.design.style).toBe('romanesque');
    s = gameReducer(s, { type: 'SET_CATHEDRAL', key: 'title', value: 'st-clare' });
    expect(cathedralName(s.cathedral.design)).toBe('Metropolitan Cathedral of Saint Clare');
    expect(gameReducer(s, { type: 'SET_CATHEDRAL', key: 'title', value: 'my-uncle' })).toBe(s);
  });
});
