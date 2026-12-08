import type { Dispatch } from 'react';
import type { GameAction, GameState, Matter, MatterKind } from '../../types';
import { MATTERS, matterName } from '../../engine/clergyLife';
import { shortDate } from '../../engine/time';
import { useOpenPerson } from './people';

// Matters about one man that need the Archbishop's decision (5f): shown above the clergy, and on his card.

export function MatterCard({ m, state, dispatch }: { m: Matter; state: GameState; dispatch: Dispatch<GameAction> }) {
  const open = useOpenPerson();
  const def = MATTERS[m.kind];
  const c = state.clergy.find((x) => x.id === m.clericId);
  return (
    <div className="cath-decision matter">
      <div className="cath-decision-title">
        ⚑ {c ? <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{def.title(matterName(state, m))}</button> : def.title(matterName(state, m))}
      </div>
      <p className="small">{def.text(c, state, m)}</p>
      <div className="cath-decision-options">
        {def.options(c, state, m).map((o) => (
          <button key={o.id} disabled={!!o.disabled} title={o.disabled} onClick={() => dispatch({ type: 'MATTER', id: m.id, choice: o.id })}>
            <strong>{o.label}</strong>
            <span className="small muted">{o.disabled ?? o.detail}</span>
          </button>
        ))}
      </div>
      <div className="muted small">Decide by {shortDate(m.due)}, or the usual course is taken. This does not use your weekly decision.</div>
    </div>
  );
}

const TEST_KINDS: { kind: MatterKind; label: string }[] = [
  { kind: 'illness', label: 'Illness' },
  { kind: 'funeral', label: 'A death' },
  { kind: 'burnout', label: 'Burnout' },
  { kind: 'discernment', label: 'Leave of absence' },
  { kind: 'laicization', label: 'Laicization' },
  { kind: 'recall', label: 'Friar recalled' },
  { kind: 'agreement', label: 'Fr. Okafor’s agreement' },
];

export default function MattersPanel({ state, dispatch, testMode }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const matters = state.matters ?? [];
  if (!matters.length && !testMode) return null;
  return (
    <div className="matters">
      {matters.length > 0 && <h3>Needs your decision</h3>}
      {matters.map((m) => <MatterCard key={m.id} m={m} state={state} dispatch={dispatch} />)}
      {testMode && (
        <div className="test-row small">
          Test mode: make it happen now:{' '}
          {TEST_KINDS.map((t) => <button key={t.kind} className="small" onClick={() => dispatch({ type: 'TEST_MATTER', kind: t.kind })}>{t.label}</button>)}
        </div>
      )}
    </div>
  );
}
