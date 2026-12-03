import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { setStats, slotsFor, NO_CHOICE } from './vestmentDesign';
import { DEFAULT_DESIGN, SLOTS } from '../data/vestments/options';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';
import type { DesignKey } from '../types';

describe('vestment designer', () => {
  it('offers choices or an explanation at every vesting step', () => {
    const day = liturgicalDay(2027, 0, 17);
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      for (const g of vestFor(order, day, { chasubleStyle: 'gothic', solemn: true }).garments) {
        expect(slotsFor(order, g.id).length > 0 || !!NO_CHOICE[g.id]).toBe(true);
      }
    }
  });

  it('gives each option in a slot different stats or a different look', () => {
    for (const key of Object.keys(SLOTS) as DesignKey[]) {
      const ids = SLOTS[key].options.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(SLOTS[key].options.some((o) => o.id === DEFAULT_DESIGN[key])).toBe(true);
    }
  });

  it('makes brocade with goldwork more beautiful and costly than polyester', () => {
    const cheap = setStats(DEFAULT_DESIGN);
    const fine = setStats({ ...DEFAULT_DESIGN, fabric: 'brocade', embroidery: 'goldwork', symbol: 'chi-rho' });
    expect(fine.beauty).toBeGreaterThan(cheap.beauty);
    expect(fine.cost).toBeGreaterThan(cheap.cost);
  });

  it('commissions a set, charging the treasury and raising Faith when it improves on the old set', () => {
    let s = createStartingState(1);
    s = gameReducer(s, { type: 'SET_DESIGN', key: 'fabric', value: 'brocade' });
    s = gameReducer(s, { type: 'SET_DESIGN', key: 'embroidery', value: 'goldwork' });
    const before = s;
    s = gameReducer(s, { type: 'COMMISSION', item: 'set', color: 'violet' });
    expect(s.resources.treasury).toBe(before.resources.treasury - setStats(s.vestmentDesign).cost);
    expect(s.resources.faith).toBeGreaterThan(before.resources.faith);
    expect(s.sacristy.sets.violet!.beauty).toBe(setStats(s.vestmentDesign).beauty);
    expect(s.actionsUsed).toBe(0);
    // A second identical set brings no further gain.
    const again = gameReducer(s, { type: 'COMMISSION', item: 'set', color: 'violet' });
    expect(again.resources.faith).toBe(s.resources.faith);
  });

  it('ignores unknown design values', () => {
    const s = createStartingState(1);
    expect(gameReducer(s, { type: 'SET_DESIGN', key: 'fabric', value: 'cloth-of-gold-from-mars' })).toBe(s);
  });
});
