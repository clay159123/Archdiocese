import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { addMember, constituted, councilsOf, presbyteralSize, removeMember, seekConsent, setPastoral, trustFactor, CONSULTORS_MIN } from './councils';
import type { GameState } from '../types';

const start = () => createStartingState(1);
const withFinance = (s: GameState, ids: string[]): GameState => ({ ...s, councils: { ...councilsOf(s), finance: ids } });
const DEFERENTIAL = ['fc-hughes', 'fc-oconnell', 'fc-brandt', 'fc-ramirez', 'fc-mcnulty'];
const INDEPENDENT = ['fc-dubois', 'fc-nakamura', 'fc-adeyemi', 'fc-castillo', 'fc-kowalski'];

describe('the councils (9a)', () => {
  it('a see begins with its councils constituted: about half the presbyteral council elected, the VG by office', () => {
    const s = start();
    const c = councilsOf(s);
    expect(c.finance.length).toBeGreaterThanOrEqual(3);
    expect(constituted(c, 'consultors')).toBe(true);
    expect(c.consultors.length).toBeGreaterThanOrEqual(CONSULTORS_MIN);
    const elected = c.presbyteral.filter((m) => m.seat === 'elected').length;
    expect(elected).toBeGreaterThanOrEqual(c.presbyteral.length / 2 - 1);
    if (s.curia?.vicarGeneral) expect(c.presbyteral[0]).toEqual({ id: s.curia.vicarGeneral, seat: 'office' });
    expect(c.consultors.every((id) => c.presbyteral.some((m) => m.id === id))).toBe(true);
  });

  it('a sound proposal passes; a reckless one fails before an independent council but passes a deferential one', () => {
    expect(seekConsent(withFinance(start(), INDEPENDENT), 'x', 0.1).passed).toBe(true);
    const reckless = 0.85;
    expect(seekConsent(withFinance(start(), INDEPENDENT), 'y', reckless).votes[0].passed).toBe(false);
    expect(seekConsent(withFinance(start(), DEFERENTIAL), 'y', reckless).votes[0].passed).toBe(true);
  });

  it('even a deferential council will not consent to ruin', () => {
    expect(seekConsent(withFinance(start(), DEFERENTIAL), 'ruin', 1).votes[0].passed).toBe(false);
  });

  it('the same question gets the same answer', () => {
    const s = start();
    expect(seekConsent(s, 'q', 0.5)).toEqual(seekConsent(s, 'q', 0.5));
  });

  it('cannot consent without enough members (c. 492, 502)', () => {
    const s = withFinance(start(), ['fc-dubois', 'fc-nakamura']);
    const out = seekConsent(s, 'z', 0);
    expect(out.passed).toBe(false);
    expect(out.summary).toMatch(/not constituted/);
  });

  it('benefactors trust an independent Finance Council more', () => {
    expect(trustFactor(withFinance(start(), INDEPENDENT))).toBeGreaterThan(trustFactor(withFinance(start(), DEFERENTIAL)));
  });

  it('you appoint and remove your own members; elected priests serve out their term', () => {
    let s = start();
    s = addMember(s, 'finance', 'fc-dubois');
    expect(councilsOf(s).finance).toContain('fc-dubois');
    s = removeMember(s, 'finance', 'fc-dubois');
    expect(councilsOf(s).finance).not.toContain('fc-dubois');
    const elected = councilsOf(s).presbyteral.find((m) => m.seat === 'elected')!;
    expect(removeMember(s, 'presbyteral', elected.id)).toBe(s);
  });

  it('the Pastoral Council is optional, and the faithful notice', () => {
    const s = setPastoral(start(), true);
    expect(councilsOf(s).pastoral).toBe(true);
  });

  it('the priests fill an elected seat left empty', () => {
    const s = start();
    const elected = councilsOf(s).presbyteral.find((m) => m.seat === 'elected')!;
    const gone: GameState = { ...s, councils: councilsOf(s), clergy: s.clergy.map((c) => (c.id === elected.id ? { ...c, status: 'retired' as const } : c)) };
    const after = councilsOf(gone);
    expect(after.presbyteral.some((m) => m.id === elected.id)).toBe(false);
    // About half the council, which shrinks with the number of priests (c. 499).
    expect(after.presbyteral.filter((m) => m.seat === 'elected').length).toBe(Math.ceil(presbyteralSize(gone) / 2));
  });

  it('nobody in office: the councils start empty, and filling the rest constitutes them', async () => {
    const { fillTheRest } = await import('./staffingSetup');
    const s = createStartingState(1, { staffing: 'choose', curia: 'empty' });
    expect(constituted(councilsOf(s), 'finance')).toBe(false);
    const f = councilsOf(fillTheRest(s));
    expect(constituted(f, 'finance') && constituted(f, 'consultors')).toBe(true);
  });
});
