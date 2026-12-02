import { useState, type Dispatch } from 'react';
import type { ActionType, GameAction, GameState } from '../types';
import { ACTION_DEFS, actionBlockedReason } from '../engine/actions';
import { ACTIONS_PER_MONTH } from '../data/startingState';

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

export default function ActionPanel({ state, dispatch }: Props) {
  const [parishId, setParishId] = useState(state.parishes[0]?.id ?? '');
  const remaining = ACTIONS_PER_MONTH - state.actionsUsed;

  return (
    <div>
      <h2>Decisions <span className="muted">({remaining} of {ACTIONS_PER_MONTH} left this month)</span></h2>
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
      <button className="next-month" onClick={() => dispatch({ type: 'NEXT_MONTH' })}>
        Next Month &rarr;
      </button>
    </div>
  );
}
