import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { advance } from './simulation';
import { advanceProvince, provinceOf, seeOf, tribunalCapacity } from './province';
import type { GameState } from '../types';

const start = (see = 'port-saint-clare'): GameState => ({ ...createStartingState(1, { see: { preset: see } }), nextCrisis: 1e9, parishCare: undefined });
const decideAll = (s: GameState, kind: string, choice: string) => {
  const ev = s.events?.find((e) => e.kind === kind)!;
  return gameReducer(s, { type: 'EVENT', id: ev.id, choice });
};

describe('the Metropolitan (9d)', () => {
  it('San Antonio has its real suffragan dioceses, with fictional bishops', () => {
    const names = provinceOf(start('san-antonio')).sees.map((x) => x.name);
    expect(names).toEqual(['Diocese of Amarillo', 'Diocese of Dallas', 'Diocese of El Paso', 'Diocese of Fort Worth', 'Diocese of Laredo', 'Diocese of Lubbock', 'Diocese of San Angelo']);
  });

  it('every see has a province of its own', () => {
    for (const see of ['port-saint-clare', 'kingsbridge', 'new-bremen', 'mission-bay']) expect(provinceOf(start(see)).sees.length).toBeGreaterThanOrEqual(3);
  });

  it('over the years bishops retire or die, and the Pope names new ones', () => {
    let s = start('kingsbridge');
    const before = provinceOf(s).sees.map((x) => x.bishop?.name);
    for (let i = 0; i < 52 * 4; i++) s = { ...advanceProvince({ ...s, weekStart: s.weekStart + 7 }), events: [] };
    const after = provinceOf(s).sees.map((x) => x.bishop?.name);
    expect(after).not.toEqual(before);
  });

  it('names an administrator when the consultors fail (c. 421 §2)', () => {
    let s = gameReducer(start(), { type: 'TEST_EVENT', kind: 'province-administrator' });
    const id = s.events!.find((e) => e.kind === 'province-administrator')!.data!.see;
    s = decideAll(s, 'province-administrator', 'pastor');
    expect(seeOf(s, id)?.administrator).toMatch(/named by you/);
  });

  it('informing the Holy See restores order in a lax see (c. 436)', () => {
    let s = gameReducer(start(), { type: 'TEST_EVENT', kind: 'province-abuse' });
    const id = s.events!.find((e) => e.kind === 'province-abuse')!.data!.see;
    const before = seeOf(s, id)!.order;
    s = decideAll(s, 'province-abuse', 'rome');
    expect(seeOf(s, id)!.order).toBeGreaterThan(before);
  });

  it('a Judicial Vicar and an auditor decide more appeals (c. 1438)', () => {
    const s = start();
    const none: GameState = { ...s, curia: { ...s.curia, judicialVicar: undefined } };
    expect(tribunalCapacity(s)).toBeGreaterThan(tribunalCapacity(none));
    expect(tribunalCapacity({ ...s, province: { ...provinceOf(s), auditor: true } })).toBeGreaterThan(tribunalCapacity(s));
  });

  it('delegated, the Vicar General handles the province’s business', () => {
    let s = gameReducer(start(), { type: 'TEST_EVENT', kind: 'province-visitation' });
    s = gameReducer(s, { type: 'SET_DELEGATION', key: 'province', value: 'delegate' });
    s = advance(s, 'week');
    expect(s.events?.some((e) => e.kind === 'province-visitation')).toBe(false);
  });
});
