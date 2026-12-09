import { selfInterred, type PredecessorInfo } from './tomb';
import type { GameState, NewGameOptions } from '../types';
import { setArchbishop, styleOf } from './archbishop';
import { addLog } from './log';
import { romeOf } from './cardinal';

// When a game ends (11c, 11d), the next may begin in the same archdiocese as it stands: a new Archbishop succeeds the
// old, who is now Pope, or Archbishop Emeritus.

const ROME_ONLY = new Set(['cardinal-named', 'rome-summons']);

export function succeed(state: GameState, o: NewGameOptions): GameState {
  const prev = state.archbishop;
  if (!prev || !o.archbishop) return state;
  const year = new Date(state.weekStart * 86_400_000).getUTCFullYear();
  const pope = romeOf(state).pope;
  const me = selfInterred(state)!;
  const info: PredecessorInfo = { ...me, style: styleOf(prev), kind: state.ended?.kind === 'pope' ? 'pope' : 'emeritus', tomb: state.tomb };
  let s: GameState = {
    ...state,
    ended: undefined,
    scene: undefined,
    announcements: [],
    seal: undefined,
    // His resignation and coadjutor were his own.
    myResignation: undefined,
    // His tomb, as he designed it, waits for him; yours is yet to be designed.
    predecessorInfo: info,
    tomb: undefined,
    predecessor: state.ended?.kind === 'pope' ? `${state.ended.title} (formerly ${styleOf(prev)})` : `${styleOf(prev)}, Archbishop Emeritus`,
    // The red hat, the dicasteries, and Rome's summonses were his; the reigning Pope remains.
    rome: { nextConsistory: state.weekStart + 60 * 7, pope },
    duties: { ...state.duties, pendingRite: undefined },
    events: (state.events ?? []).filter((e) => !ROME_ONLY.has(e.kind)),
    scheduled: (state.scheduled ?? []).filter((e) => !['consistory', 'rome-trip'].includes(e.kind)),
  };
  s = setArchbishop(s, { ...o.archbishop, installed: year }, 'setup', o.appearance);
  return addLog(s, `${styleOf(s.archbishop!)} is installed as Archbishop of ${s.archdioceseName.replace(/^Archdiocese of /, '')}, successor to ${s.predecessor}.`, 'good');
}
