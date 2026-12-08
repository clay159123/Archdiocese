import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import type { GameAction, GameState } from '../types';
import { boardProposals, canHold, parishEffect, pastorOf } from './assignments';
import { dn } from './calendar/dates';

const act = (s: GameState, a: GameAction) => gameReducer(s, a);
const weeksTo = (s: GameState, day: number) => {
  while (s.weekStart + 6 < day) s = act(s, { type: 'ADVANCE', mode: 'week' });
  return s;
};
const who = (s: GameState, id: string) => s.clergy.find((c) => c.id === id)!;
const parish = (s: GameState, id: string) => s.parishes.find((p) => p.id === id)!;

describe('assignments', () => {
  it('lets only priests be pastors or vicars, and deacons serve as deacons (c. 521, 546)', () => {
    const s = createStartingState(1);
    expect(canHold(who(s, 'schneider'), 'pastor')).toMatch(/Only a priest/);
    expect(canHold(who(s, 'schneider'), 'deacon')).toBeNull();
    expect(canHold(who(s, 'reyes'), 'deacon')).not.toBeNull();
    // An attempt is refused
    const t = act(s, { type: 'PERSONNEL', op: 'now', clericId: 'schneider', parishId: 'st-therese', role: 'pastor' });
    expect(who(t, 'schneider').assignment.role).toBe('deacon');
  });

  it('a pastor’s gifts, language, and helpers shape his parish; a parish without one suffers', () => {
    const s = createStartingState(1);
    const olg = parish(s, 'ol-guadalupe');
    const withReyes = parishEffect(s, olg).attendance;
    // Swap in a pastor who does not speak Spanish
    let t = act(s, { type: 'PERSONNEL', op: 'now', clericId: 'reyes', parishId: 'st-therese', role: 'vicar' });
    t = act(t, { type: 'PERSONNEL', op: 'now', clericId: 'whitaker', parishId: 'ol-guadalupe', role: 'pastor' });
    expect(parishEffect(t, olg).attendance).toBeLessThan(withReyes - 3);
    expect(parishEffect(t, olg).why.join(' ')).toMatch(/Spanish/);
    // No pastor at all
    const u = act(s, { type: 'PERSONNEL', op: 'now', clericId: 'omalley', parishId: 'st-brigid', role: 'residence' });
    expect(pastorOf(u, 'st-therese')).toBeUndefined();
    expect(parishEffect(u, parish(u, 'st-therese')).attendance).toBe(-4);
  });

  it('an emergency move takes effect at once and costs morale', () => {
    const s = createStartingState(1);
    const t = act(s, { type: 'PERSONNEL', op: 'now', clericId: 'tran', parishId: 'st-therese', role: 'vicar' });
    expect(who(t, 'tran').assignment.parishId).toBe('st-therese');
    expect(who(t, 'tran').morale).toBe(who(s, 'tran').morale - 10);
  });

  it('the board proposes in March; the accepted moves take effect July 1', () => {
    let s = createStartingState(1); // a fixed seed: no one dies or is recalled meanwhile
    s = weeksTo(s, dn(2027, 2, 8));
    expect(s.personnel?.year).toBe(2027);
    // Vicars of three years or more are proposed for new postings
    expect(s.personnel!.moves.some((m) => m.clericId === 'tran' || m.clericId === 'hernandez')).toBe(true);
    const first = s.personnel!.moves[0];
    s = act(s, { type: 'PERSONNEL', op: 'accept', id: first.id });
    // And a move of your own
    s = act(s, { type: 'PERSONNEL', op: 'plan', clericId: 'santos', parishId: 'st-therese', role: 'vicar' });
    s = weeksTo(s, dn(2027, 6, 8));
    expect(s.personnel!.done).toBe(true);
    expect(who(s, first.clericId).assignment.parishId).toBe(first.parishId);
    expect(who(s, first.clericId).assignment.since).toBe(2027);
    expect(who(s, 'santos').assignment.parishId).toBe('st-therese');
  });

  it('a new pastor’s predecessor steps down to live in residence', () => {
    const s = act(createStartingState(1), { type: 'PERSONNEL', op: 'now', clericId: 'okafor', parishId: 'st-therese', role: 'pastor' });
    expect(who(s, 'okafor').assignment.role).toBe('pastor');
    expect(who(s, 'omalley').assignment.role).toBe('residence');
    expect(pastorOf(s, 'st-therese')!.id).toBe('okafor');
  });

  it('fills a parish left without a pastor', () => {
    const s = act(createStartingState(1), { type: 'PERSONNEL', op: 'now', clericId: 'omalley', parishId: 'st-brigid', role: 'residence' });
    const fill = boardProposals(s).find((m) => m.parishId === 'st-therese' && m.role === 'pastor');
    expect(fill).toBeTruthy();
  });
});

describe('pastors’ terms', () => {
  it('a term that ended this July 1 shows as renewed to six years on', async () => {
    const { nextTermEnd } = await import('./assignments');
    const s = createStartingState(1);
    const reyes = who(s, 'reyes'); // pastor since 2020: his first term ends July 1, 2026
    expect(nextTermEnd(reyes, dn(2026, 2, 1))).toBe(2026);
    expect(nextTermEnd(reyes, dn(2026, 7, 5))).toBe(2032);
  });
});
