import { describe, expect, it } from 'vitest';
import { liturgicalDay } from './calendar';
import { defaultSolemn, permittedColors, vestFor } from './vestments';
import type { ClericalOrder, VestingOptions } from '../types';

const day = (y: number, m: number, d: number) => liturgicalDay(y, m - 1, d);
const base: VestingOptions = { chasubleStyle: 'gothic', solemn: true };
const ids = (order: ClericalOrder, y: number, m: number, d: number, opts: Partial<VestingOptions> = {}) =>
  vestFor(order, day(y, m, d), { ...base, ...opts }).garments.map((g) => g.id);

describe('vesting rules', () => {
  it('vests a deacon in stole and dalmatic, never a chasuble', () => {
    const g = ids('deacon', 2027, 1, 17, { deaconKind: 'transitional' });
    expect(g).toEqual(['cassock', 'amice', 'alb', 'cincture', 'stole', 'dalmatic']);
    // A permanent deacon is not bound to clerical dress (c. 288): no cassock.
    expect(ids('deacon', 2027, 1, 17, { deaconKind: 'permanent' })).toEqual(['amice', 'alb', 'cincture', 'stole', 'dalmatic']);
    expect(g).not.toContain('chasuble');
  });

  it('vests a priest in stole and chasuble, never a dalmatic', () => {
    expect(ids('priest', 2027, 1, 17)).toEqual(['cassock', 'amice', 'alb', 'cincture', 'stole', 'chasuble']);
  });

  it('wears the stole under the chasuble or dalmatic', () => {
    for (const order of ['deacon', 'priest', 'archbishop'] as const) {
      const v = vestFor(order, day(2027, 1, 17), base);
      expect(v.garments.find((g) => g.id === 'stole')!.hidden).toBe(true);
    }
  });

  it('puts the pectoral cross under the chasuble (CE 61)', () => {
    const g = vestFor('archbishop', day(2027, 1, 17), base).garments;
    const cross = g.findIndex((x) => x.id === 'pectoral-cross');
    expect(cross).toBeLessThan(g.findIndex((x) => x.id === 'chasuble'));
    expect(g[cross].hidden).toBe(true);
  });

  it('gives the archbishop dalmatic and pallium only at a solemn Mass', () => {
    expect(ids('archbishop', 2027, 1, 19, { solemn: true })).toEqual(expect.arrayContaining(['dalmatic', 'pallium']));
    const plain = ids('archbishop', 2027, 1, 19, { solemn: false });
    expect(plain).not.toContain('pallium');
    expect(plain).not.toContain('dalmatic');
    expect(plain).toEqual(expect.arrayContaining(['zucchetto', 'mitre', 'crosier', 'ring']));
  });

  it('uses the color of the day and permitted alternates', () => {
    expect(vestFor('priest', day(2027, 1, 17), base).color).toBe('green');
    expect(permittedColors(day(2026, 12, 13))).toEqual(['violet', 'rose']); // Gaudete
    expect(permittedColors(day(2026, 12, 25))).toEqual(['white', 'gold']); // Christmas, US
    expect(permittedColors(day(2027, 3, 26))).toEqual(['red']); // Good Friday: no gold
    expect(permittedColors(day(2027, 11, 2))).toEqual(['violet', 'black', 'white']); // All Souls (US)
    expect(vestFor('priest', day(2026, 12, 13), { ...base, color: 'rose' }).color).toBe('rose');
    expect(vestFor('priest', day(2027, 1, 17), { ...base, color: 'rose' }).color).toBe('green'); // not permitted
  });

  it('gives Holy Saturday the vestments of the Easter Vigil', () => {
    const v = vestFor('priest', day(2027, 3, 27), base);
    expect(v.color).toBe('white');
    expect(v.occasion).toMatch(/Easter Vigil/);
  });

  it('chooses the mitre by custom', () => {
    expect(vestFor('archbishop', day(2027, 3, 26), { ...base, solemn: false }).mitre).toBe('simplex'); // Good Friday
    expect(vestFor('archbishop', day(2026, 12, 6), base).mitre).toBe('auriphrygiata'); // Advent
    expect(vestFor('archbishop', day(2026, 12, 25), base).mitre).toBe('pretiosa'); // Christmas
  });

  it('celebrates Sundays, solemnities, and feasts solemnly by default, but not Good Friday', () => {
    expect(defaultSolemn(day(2027, 1, 17))).toBe(true);
    expect(defaultSolemn(day(2027, 1, 19))).toBe(false);
    expect(defaultSolemn(day(2027, 3, 26))).toBe(false);
  });
});
