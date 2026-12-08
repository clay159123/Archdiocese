import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { isPriest, titleOf } from './clergy';
import { TRAITS } from '../data/clergy/traits';

describe('the clergy', () => {
  const s = createStartingState(1);

  it('were ordained at the ages the Church requires (c. 1031)', () => {
    for (const c of s.clergy) {
      const at = c.ordained - c.born;
      if (isPriest(c)) expect(at, c.name).toBeGreaterThanOrEqual(25);
      else if (c.kind === 'transitional-deacon') expect(at, c.name).toBeGreaterThanOrEqual(23);
      else expect(at, c.name).toBeGreaterThanOrEqual(c.wife ? 35 : 25);
    }
  });

  it('give every parish a priest as pastor or rector, and no deacon is a pastor (c. 521)', () => {
    for (const p of s.parishes) {
      const pastors = s.clergy.filter((c) => c.status === 'active' && c.assignment.parishId === p.id && ['pastor', 'rector'].includes(c.assignment.role));
      expect(pastors.length, p.name).toBe(1);
      expect(isPriest(pastors[0])).toBe(true);
    }
  });

  it('have known and real traits, and titles in the American style', () => {
    for (const c of s.clergy) {
      for (const t of c.traits) expect(TRAITS.some((x) => x.id === t), t).toBe(true);
      for (const t of c.known) expect(c.traits).toContain(t);
    }
    expect(titleOf(s.clergy.find((c) => c.id === 'kelly')!)).toBe('Fr. Bonaventure Kelly, OFM');
    expect(titleOf(s.clergy.find((c) => c.id === 'flanagan')!)).toBe('Msgr. Edward Flanagan');
    expect(titleOf(s.clergy.find((c) => c.id === 'schneider')!)).toBe('Deacon Paul Schneider');
  });

  it('reveal their traits over time, and their appearance can be changed', () => {
    let t = s;
    for (let i = 0; i < 150; i++) t = gameReducer(t, { type: 'ADVANCE', mode: 'week' });
    const known = (x: typeof s) => x.clergy.reduce((n, c) => n + c.known.length, 0);
    expect(known(t)).toBeGreaterThan(known(s));
    const u = gameReducer(s, { type: 'SET_CLERIC_APPEARANCE', id: 'doyle', key: 'beard', value: 'full' });
    expect(u.clergy.find((c) => c.id === 'doyle')!.appearance.beard).toBe('full');
    expect(gameReducer(s, { type: 'SET_CLERIC_APPEARANCE', id: 'doyle', key: 'beard', value: 'braided' }).clergy).toBe(s.clergy);
  });
});
