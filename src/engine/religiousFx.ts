import type { GameState } from '../types';
import { contemplativeOf } from '../data/religious';
import type { Religious, ReligiousHouse } from './religious';

// The weekly effects of the religious communities (10a), apart from the events, so the curia can read them without a
// circular import.

export const religiousOf = (s: GameState): Religious => s.religious ?? { houses: {}, invites: {} };

export const stageFactor = (h: ReligiousHouse) => (h.stage === 'abbey' ? 2 : h.stage === 'priory' ? 1.5 : 1);

/** What the communities give each week: prayer, guests, goods, altar breads, and vocations. */
export function religiousWeek(s: GameState): { income: number; faith: number; engagement: number; vocations: number } {
  let income = 0;
  let faith = 0;
  let engagement = 0;
  let vocations = 1;
  for (const h of Object.values(religiousOf(s).houses)) {
    if (!h) continue;
    const o = contemplativeOf(h.order)!;
    const f = stageFactor(h);
    faith += 0.012 * f * o.prayer;
    if (o.retreat) engagement += 0.01 * f;
    income += o.income * f * 0.5 + (o.hosts ? 250 : 0);
    vocations *= 1 + 0.04 * f;
  }
  return { income: Math.round(income), faith, engagement, vocations };
}

