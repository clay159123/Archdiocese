import type { GameState } from '../types';
import { ACTIVE_ORDERS, activeOf, type WorkKind } from '../data/activeOrders';

// The active communities' state and weekly effects (10b), apart from their events, so the schools and letters can read
// them without a circular import.

export interface ActiveCommunity { order: string; since: number; parishId?: string; clergy?: string[] }
export interface ActiveInvite { order: string; parishId?: string; week: number; answer: number }
export interface Active { communities: Partial<Record<WorkKind, ActiveCommunity>>; invites: Partial<Record<WorkKind, ActiveInvite>> }

/** The communities as they stand. In a game begun before 10b, the religious priests who staff a parish are its agreement. */
export function activeStateOf(s: GameState): Active {
  if (s.active) return s.active;
  const religious = s.clergy.filter((c) => c.status === 'active' && c.kind === 'religious');
  const pastor = religious.find((c) => c.assignment.role === 'pastor' && parishOrder(c.postnominal));
  if (!pastor) return { communities: {}, invites: {} };
  const brothers = religious.filter((c) => c.postnominal === pastor.postnominal && c.assignment.parishId === pastor.assignment.parishId);
  return { communities: { parish: { order: parishOrder(pastor.postnominal)!, since: Date.UTC(pastor.assignment.since ?? 2019, 0, 1) / 86_400_000, parishId: pastor.assignment.parishId, clergy: brothers.map((c) => c.id) } }, invites: {} };
}
const parishOrder = (postnominal?: string) => ACTIVE_ORDERS.find((o) => o.work === 'parish' && o.postnominal === postnominal)?.id;
/** What the active communities do each week. */
export function activeWeek(s: GameState): { faith: number; engagement: number; cost: number; enrollment: number; letters: number } {
  let faith = 0;
  let engagement = 0;
  let cost = 0;
  let enrollment = 1;
  let letters = 1;
  for (const c of Object.values(activeStateOf(s).communities)) {
    if (!c) continue;
    const o = activeOf(c.order);
    if (!o) continue;
    faith += o.faith;
    engagement += o.engagement;
    cost += o.cost;
    if (o.work === 'schools') enrollment *= 1.1;
    if (o.work === 'media') letters *= 1.25;
  }
  return { faith, engagement, cost, enrollment, letters };
}

