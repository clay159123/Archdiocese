import type { GameState } from '../types';
import { eventDef } from './events';
import { MATTERS, matterName } from './clergyLife';
import { eventFor } from './cathedralProject';
import { titleOf } from './clergy';

// What must be decided before the week can turn. Small things that can wait (the Red Mass, a jubilee, applications to
// the seminary, the personnel board's spring proposals) do not hold you up; the usual course is taken for them.

export type BlockerPlace = 'dashboard' | 'clergy' | 'cathedral';

/** Calendar events small enough to let pass. */
const IGNORABLE = new Set(['redmass', 'jubilee']);

export function blockers(s: GameState): { label: string; where: BlockerPlace }[] {
  const out: { label: string; where: BlockerPlace }[] = [];
  for (const ev of s.events ?? []) {
    const def = eventDef(ev.kind);
    if (def && def.category !== 'routine' && !IGNORABLE.has(ev.kind)) out.push({ label: def.title(ev, s), where: 'dashboard' });
  }
  for (const m of s.matters ?? []) out.push({ label: MATTERS[m.kind].title(matterName(s, m)), where: 'clergy' });
  for (const r of (s.retirements ?? []).filter((x) => x.status === 'pending')) {
    const c = s.clergy.find((x) => x.id === r.clericId);
    if (c) out.push({ label: `${titleOf(c)}’s resignation`, where: 'clergy' });
  }
  const dec = s.cathedral.decision;
  if (dec) out.push({ label: `The cathedral: ${eventFor(dec).title(dec)}`, where: 'cathedral' });
  return out;
}
