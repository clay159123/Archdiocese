import { describe, expect, it } from 'vitest';
import { createStartingState } from '../data/startingState';
import { gameReducer } from './reducer';
import { activeBlocked, activeStateOf, activeWeek, advanceActive, endAgreement, inviteActive } from './active';
import { defaultArchbishop } from './archbishop';
import { decideEvent, testEvent } from './events';
import { docsOf } from './letters';
import { advanceWeek } from './simulation';
import { ACTIVE_ORDERS } from '../data/activeOrders';
import type { GameState } from '../types';

const start = (): GameState => ({ ...createStartingState(1), nextCrisis: 1e9, parishCare: undefined, archbishop: defaultArchbishop() });
const rich = (): GameState => ({ ...start(), resources: { ...start().resources, treasury: 5_000_000, faith: 80, engagement: 70 } });
/** Jumps to the answer, with the provincial's roll set to accept. */
const answered = (s: GameState, work: keyof ReturnType<typeof activeStateOf>['invites']) => {
  const a = activeStateOf(s);
  const inv = a.invites[work]!;
  return advanceActive({ ...s, weekStart: inv.week, active: { ...a, invites: { ...a.invites, [work]: { ...inv, answer: 0 } } } });
};
const otherParish = (s: GameState) => s.parishes.find((p) => p.id !== 'cathedral' && p.id !== 'st-brigid' && !p.church)!.id;

describe('religious life: active orders (10b)', () => {
  it('the character creator’s orders are all here, each for a parish', () => {
    for (const id of ['ofm', 'cap', 'op', 'ocarm', 'sj', 'cssr']) expect(ACTIVE_ORDERS.find((o) => o.id === id)?.work, id).toBe('parish');
    for (const w of ['schools', 'poor', 'elderly', 'media']) expect(ACTIVE_ORDERS.some((o) => o.work === w), w).toBe(true);
    // Societies tied to the 1962 books do not take parishes: Traditionis custodes art. 3 §2 forbids new personal parishes.
    expect(ACTIVE_ORDERS.some((o) => /fssp|icksp/i.test(o.id))).toBe(false);
  });

  it('the Franciscans at St. Brigid already serve by agreement', () => {
    const a = activeStateOf(start());
    expect(a.communities.parish?.order).toBe('ofm');
    expect(a.communities.parish?.parishId).toBe('st-brigid');
    expect(a.communities.parish?.clergy?.length).toBe(2);
  });

  it('one community for each kind of work', () => {
    const s = rich();
    expect(activeBlocked(s, 'sj', otherParish(s))).toMatch(/already entrusted/);
    expect(activeBlocked(s, 'mc')).toBeNull();
    const asked = inviteActive(s, 'mc');
    expect(activeBlocked(asked, 'mc')).toMatch(/awaiting an answer/);
  });

  it('a parish entrusted: the provincial presents a pastor and vicar, and your pastor is freed (c. 520, 682 §1)', () => {
    let s = endAgreement(rich(), 'parish');
    const pid = otherParish(s);
    const oldPastor = s.clergy.find((c) => c.status === 'active' && c.assignment.parishId === pid && c.assignment.role === 'pastor')!;
    s = answered(inviteActive(s, 'sj', pid), 'parish');
    const c = activeStateOf(s).communities.parish!;
    expect(c.order).toBe('sj');
    const sent = s.clergy.filter((x) => c.clergy?.includes(x.id));
    expect(sent.map((x) => x.assignment.role).sort()).toEqual(['pastor', 'vicar']);
    expect(sent.every((x) => x.postnominal === 'SJ' && x.assignment.parishId === pid)).toBe(true);
    expect(s.clergy.find((x) => x.id === oldPastor.id)?.assignment.role).toBe('none');
    expect(docsOf(s).pending.some((d) => d.kind === 'foundation')).toBe(true);
  });

  it('a refusal returns the cost of the house', () => {
    const s = inviteActive(rich(), 'lsp');
    expect(s.resources.treasury).toBe(5_000_000 - 250_000);
    const a = activeStateOf(s);
    const inv = a.invites.elderly!;
    const after = advanceActive({ ...s, weekStart: inv.week, active: { ...a, invites: { elderly: { ...inv, answer: 0.999 } } } });
    expect(activeStateOf(after).communities.elderly).toBeUndefined();
    expect(after.resources.treasury).toBe(5_000_000);
  });

  it('ending an agreement: their priests leave, the parish needs a pastor', () => {
    const s = endAgreement(start(), 'parish');
    expect(activeStateOf(s).communities.parish).toBeUndefined();
    const friars = s.clergy.filter((c) => c.postnominal === 'OFM' && c.assignment.parishId === 'st-brigid');
    expect(friars.every((c) => c.leaving)).toBe(true);
  });

  it('their work tells each week: schools fuller, letters further, a cost', () => {
    const asked = inviteActive(inviteActive(rich(), 'rsm'), 'fsp');
    const a = activeStateOf(asked);
    const s = advanceActive({ ...asked, weekStart: a.invites.schools!.week, active: { ...a, invites: { schools: { ...a.invites.schools!, answer: 0 }, media: { ...a.invites.media!, answer: 0 } } } });
    expect(activeStateOf(s).communities.media?.order).toBe('fsp');
    const w = activeWeek(s);
    expect(w.enrollment).toBeGreaterThan(1);
    expect(w.letters).toBeGreaterThan(1);
    expect(w.faith).toBeGreaterThan(activeWeek(start()).faith);
    // And the week runs with them.
    expect(() => advanceWeek(s)).not.toThrow();
  });

  it('a provincial may ask to withdraw; you may plead, support, or release', () => {
    const s = testEvent(start(), 'active-withdraw');
    const ev = s.events!.find((e) => e.kind === 'active-withdraw')!;
    expect(ev.data?.work).toBe('parish');
    const released = decideEvent(s, ev.id, 'release');
    expect(activeStateOf(released).communities.parish).toBeUndefined();
    const supported = decideEvent(s, ev.id, 'support');
    expect(activeStateOf(supported).communities.parish?.order).toBe('ofm');
    expect(supported.resources.treasury).toBe(s.resources.treasury - 60_000);
  });

  it('through the reducer', () => {
    const s = gameReducer(rich(), { type: 'ACTIVE', op: 'invite', order: 'fsp' });
    expect(activeStateOf(s).invites.media?.order).toBe('fsp');
    const e = gameReducer(s, { type: 'ACTIVE', op: 'end', work: 'parish' });
    expect(activeStateOf(e).communities.parish).toBeUndefined();
  });
});
