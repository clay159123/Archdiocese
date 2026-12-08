import { useState, type Dispatch } from 'react';
import type { ActionType, GameAction, GameState } from '../types';
import { ACTION_DEFS, actionBlockedReason } from '../engine/actions';
import { decisionsPerWeek } from '../engine/curia';

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

export default function ActionPanel({ state, dispatch }: Props) {
  const [parishId, setParishId] = useState(state.parishes[0]?.id ?? '');
  const remaining = decisionsPerWeek(state) - state.actionsUsed;

  return (
    <div>
      <h2>This Week&rsquo;s {decisionsPerWeek(state) > 1 ? 'Decisions' : 'Decision'} <span className="muted">({remaining === 0 ? 'made' : `${remaining} available`})</span></h2>
      <label className="parish-select">
        Parish:{' '}
        <select value={parishId} onChange={(e) => setParishId(e.target.value)}>
          {state.parishes.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <div className="action-list">
        {(Object.keys(ACTION_DEFS) as ActionType[]).map((action) => {
          const def = ACTION_DEFS[action];
          const blocked = actionBlockedReason(state, action, parishId);
          return (
            <button
              key={action}
              className="action-button"
              disabled={blocked !== null}
              title={blocked ?? ''}
              onClick={() => dispatch({ type: 'TAKE_ACTION', action, parishId: def.needsParish ? parishId : undefined })}
            >
              <strong>{def.label}{def.needsParish ? ' (selected parish)' : ''}</strong>
              <span>{def.description}</span>
              {blocked && <em>{blocked}</em>}
            </button>
          );
        })}
      </div>
      <div className="advance">
        <button className="next-week" onClick={() => dispatch({ type: 'ADVANCE', mode: 'week' })}>
          Next Week &rarr;
        </button>
        <div className="skip-buttons">
          <button onClick={() => dispatch({ type: 'ADVANCE', mode: 'month' })} title="Up to 4 weeks; stops at a week with a major celebration">
            Skip up to 4 weeks
          </button>
          <button onClick={() => dispatch({ type: 'ADVANCE', mode: 'feast' })} title="Stops at the next week with a solemnity, major feast, or holy day">
            Skip to next major feast
          </button>
        </div>
        <p className="muted skip-note">Skipped weeks still play out: collections, costs, and drift continue, but no decisions are made.</p>
      </div>
    </div>
  );
}
