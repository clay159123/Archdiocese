import { useState, type Dispatch } from 'react';
import type { ActionType, GameAction, GameState } from '../types';
import { ACTION_DEFS, actionBlockedReason } from '../engine/actions';
import { decisionsPerWeek } from '../engine/curia';
import { blockers, type BlockerPlace } from '../engine/blockers';

interface Props {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  /** Test mode: the week may turn with decisions still open. */
  testMode?: boolean;
  /** Takes you to where a waiting decision is. */
  onGo?: (where: BlockerPlace) => void;
}

const PLACE: Record<BlockerPlace, string> = { dashboard: 'your agenda, above', clergy: 'the Clergy tab', cathedral: 'the Cathedral tab' };

export default function ActionPanel({ state, dispatch, testMode, onGo }: Props) {
  const waiting = blockers(state);
  const held = waiting.length > 0 && !testMode;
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
        {waiting.length > 0 && (
          <div className="waiting">
            <strong>{testMode ? 'Still open (test mode lets the week turn anyway):' : 'Decide first:'}</strong>
            <ul>
              {waiting.map((w, i) => (
                <li key={i}>
                  {w.label}{' '}
                  {w.where === 'dashboard' ? <span className="muted">(your agenda, above)</span> : <button className="link-button" onClick={() => onGo?.(w.where)}>Go to {PLACE[w.where].replace(/^the /, '')}</button>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <button className="next-week" disabled={held} onClick={() => dispatch({ type: 'ADVANCE', mode: 'week' })}>
          Next Week &rarr;
        </button>
        <div className="skip-buttons">
          <button disabled={held} onClick={() => dispatch({ type: 'ADVANCE', mode: 'month' })} title="Up to 4 weeks; stops at a week with a major celebration">
            Skip up to 4 weeks
          </button>
          <button disabled={held} onClick={() => dispatch({ type: 'ADVANCE', mode: 'feast' })} title="Stops at the next week with a solemnity, major feast, or holy day">
            Skip to next major feast
          </button>
        </div>
        <p className="muted skip-note">Skipped weeks still play out: collections, costs, and drift continue, but no decisions are made.</p>
      </div>
    </div>
  );
}
