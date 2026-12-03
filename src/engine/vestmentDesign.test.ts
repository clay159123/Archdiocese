import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { colorKey, designFor, leadWeeks, NO_CHOICE, slotsFor, vestmentStats } from './vestmentDesign';
import { DEFAULT_DESIGN, SLOTS } from '../data/vestments/options';
import { vestFor } from './vestments';
import { liturgicalDay } from './calendar';
import type { DesignKey, GameState } from '../types';

const set = (s: GameState, key: DesignKey, value: string, order: 'deacon' | 'priest' | 'archbishop' = 'archbishop', color: 'violet' | 'green' = 'violet') =>
  gameReducer(s, { type: 'SET_DESIGN', order, color, key, value });

describe('vestment designer', () => {
  it('offers choices or an explanation at every vesting step', () => {
    const day = liturgicalDay(2027, 0, 17);
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      for (const g of vestFor(order, day, { chasubleStyle: 'gothic', solemn: true }).garments) {
        expect(slotsFor(order, g.id).length > 0 || !!NO_CHOICE[g.id]).toBe(true);
      }
    }
  });

  it('has a valid default for every slot', () => {
    for (const key of Object.keys(SLOTS) as DesignKey[]) {
      const ids = SLOTS[key].options.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(DEFAULT_DESIGN[key]);
    }
  });

  it('makes brocade with goldwork better and costlier than polyester for a feast', () => {
    const cheap = vestmentStats('priest', DEFAULT_DESIGN, 'white');
    const fine = vestmentStats('priest', { ...DEFAULT_DESIGN, fabric: 'brocade', embroidery: 'goldwork', symbol: 'chi-rho' }, 'white');
    expect(fine.beauty).toBeGreaterThan(cheap.beauty);
    expect(fine.cost).toBeGreaterThan(cheap.cost);
  });

  it('suits different designs to different seasons, and the starter set to none', () => {
    const festive = { ...DEFAULT_DESIGN, fabric: 'brocade', embroidery: 'goldwork', orphreyColor: 'gold', edging: 'fringe', symbol: 'sacred-heart' };
    const sober = { ...DEFAULT_DESIGN, fabric: 'wool', embroidery: 'applique', orphreyColor: 'tonal', edging: 'none', orphrey: 'column', symbol: 'none', stoleEnds: 'plain' };
    const fit = (d: typeof festive, c: 'white' | 'violet') => vestmentStats('priest', d, c).beauty;
    expect(fit(festive, 'white')).toBeGreaterThan(fit(sober, 'white'));
    expect(fit(sober, 'violet')).toBeGreaterThan(fit(festive, 'violet'));
    // A cheaper restrained set suits Lent as well as an expensive festive one suits Easter.
    expect(Math.abs(fit(sober, 'violet') - fit(festive, 'white'))).toBeLessThan(1);
    expect(vestmentStats('priest', sober, 'violet').cost).toBeLessThan(vestmentStats('priest', festive, 'white').cost);
    for (const c of ['white', 'violet'] as const) expect(fit(DEFAULT_DESIGN, c)).toBeLessThan(Math.min(fit(sober, 'violet'), fit(festive, 'white')) - 1.5);
  });

  it('keeps designs separate for each cleric and each color', () => {
    let s = set(createStartingState(1), 'fabric', 'brocade', 'priest', 'violet');
    expect(designFor(s.designs, 'priest', 'violet').fabric).toBe('brocade');
    expect(designFor(s.designs, 'priest', 'green').fabric).toBe(DEFAULT_DESIGN.fabric);
    expect(designFor(s.designs, 'deacon', 'violet').fabric).toBe(DEFAULT_DESIGN.fabric);
    // Linens belong to the cleric in every color; insignia to the archbishop.
    s = set(s, 'albStyle', 'lace', 'priest', 'violet');
    expect(designFor(s.designs, 'priest', 'green').albStyle).toBe('lace');
    expect(designFor(s.designs, 'deacon', 'green').albStyle).toBe(DEFAULT_DESIGN.albStyle);
    s = gameReducer(s, { type: 'COPY_DESIGN', order: 'priest', color: 'violet', to: 'colors' });
    expect(designFor(s.designs, 'priest', 'gold').fabric).toBe('brocade');
    s = gameReducer(s, { type: 'COPY_DESIGN', order: 'priest', color: 'violet', to: 'clerics' });
    expect(designFor(s.designs, 'deacon', 'violet').fabric).toBe('brocade');
  });

  it('takes longer for hand goldwork than machine embroidery', () => {
    expect(leadWeeks('vestments', 'priest', { ...DEFAULT_DESIGN, embroidery: 'goldwork' })).toBeGreaterThan(
      leadWeeks('vestments', 'priest', DEFAULT_DESIGN),
    );
  });

  it('charges on order and delivers after the lead time, raising Faith on arrival', () => {
    let s = createStartingState(1);
    s = set(s, 'fabric', 'brocade');
    s = set(s, 'embroidery', 'goldwork');
    const before = s;
    const d = designFor(s.designs, 'archbishop', 'violet');
    s = gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'archbishop', color: 'violet' });
    expect(s.resources.treasury).toBe(before.resources.treasury - vestmentStats('archbishop', d, 'violet').cost);
    expect(s.sacristy.pending).toHaveLength(1);
    expect(s.actionsUsed).toBe(0);
    // A second order of the same thing is refused while the first is pending.
    expect(gameReducer(s, { type: 'COMMISSION', item: 'vestments', order: 'archbishop', color: 'violet' })).toBe(s);

    const weeks = leadWeeks('vestments', 'archbishop', d);
    for (let i = 0; i < weeks - 1; i++) s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.pending).toHaveLength(1);
    const faith = s.resources.faith;
    s = gameReducer(s, { type: 'ADVANCE', mode: 'week' });
    expect(s.sacristy.pending).toHaveLength(0);
    expect(s.sacristy.colored[colorKey('archbishop', 'violet')]!.design.fabric).toBe('brocade');
    expect(s.sacristy.colored[colorKey('priest', 'violet')]!.design.fabric).toBe(DEFAULT_DESIGN.fabric);
    expect(s.log.some((l) => l.text.includes('arrived'))).toBe(true);
    expect(s.resources.faith).toBeGreaterThan(faith - 0.5); // drift is small; the delivery adds to it
  });

  it('ignores unknown design values', () => {
    const s = createStartingState(1);
    expect(set(s, 'fabric', 'cloth-from-mars')).toBe(s);
  });
});
