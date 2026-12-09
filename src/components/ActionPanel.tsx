import { useState, type Dispatch } from 'react';
import type { ActionType, GameAction, GameState } from '../types';
import { ACTION_DEFS, actionBlockedReason } from '../engine/actions';
import { decisionsPerWeek } from '../engine/curia';
import { blockers, type BlockerPlace } from '../engine/blockers';
import { careOf, careOfficer, nextCare } from '../engine/parishCare';
import { holderName } from '../engine/curia';
import { formatMoney } from '../engine/log';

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
  // Nothing moves while the game has ended, or while the conclave awaits your answer (11c).
  const c = state.rome?.vacancy?.conclave;
  const held = (waiting.length > 0 && !testMode) || !!state.ended || !!c?.asked || !!c?.accepted;
  const [parishId, setParishId] = useState(state.parishes[0]?.id ?? '');
  const remaining = decisionsPerWeek(state) - state.actionsUsed;

  return (
    <div>
      <h2>This Week&rsquo;s {decisionsPerWeek(state) > 1 ? 'Decisions' : 'Decision'} <span className="muted">({decisionsPerWeek(state) === 0 ? 'none: you are in Rome' : remaining === 0 ? 'made' : `${remaining} available`})</span></h2>
      {state.rome?.away && state.weekStart < state.rome.away.until && <p className="muted small">You are away in Rome: the curia carries the see this week.</p>}
      <label className="parish-select">
        Parish:{' '}
        <select value={parishId} onChange={(e) => setParishId(e.target.value)}>
          {state.parishes.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <ParishCareControls state={state} dispatch={dispatch} />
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

const CARE_LABEL: Record<ActionType, string> = { repair: 'Repairs', mission: 'Parish missions', outreach: 'Outreach', appeal: 'The Annual Appeal' };

/** Who takes the week's parish decisions: you, or your curia using whatever you leave, by your rules (9b). */
function ParishCareControls({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const c = careOf(state);
  const h = careOfficer(state);
  const set = (care: Parameters<typeof setCareAction>[0]) => dispatch(setCareAction(care));
  const next = c.mode === 'curia' && h ? nextCare(state) : null;
  return (
    <div className="parish-care">
      <span className="form-switch">
        <button className={c.mode === 'me' ? 'active' : ''} onClick={() => set({ mode: 'me' })}>I decide</button>
        <button className={c.mode === 'curia' ? 'active' : ''} onClick={() => set({ mode: 'curia' })}>My curia takes what I leave</button>
      </span>
      {c.mode === 'curia' && (
        <div className="small">
          {h
            ? <span className="muted">{holderName(h)} takes any decision you leave when the week turns{next ? `; next: ${CARE_LABEL[next.action].toLowerCase()}${next.parishId ? ` at ${state.parishes.find((p) => p.id === next.parishId)?.name}` : ''}` : '; nothing needs doing now'}. Anything you choose yourself comes first.</span>
            : <span className="bad">No Moderator of the Curia or Vicar General to act for you: the decisions wait for you.</span>}
          <div>
            He may:{' '}
            {(Object.keys(CARE_LABEL) as ActionType[]).map((a) => (
              <label key={a} className="inline-check"><input type="checkbox" checked={c.allow[a]} onChange={(e) => set({ allow: { ...c.allow, [a]: e.target.checked } })} /> {CARE_LABEL[a]}</label>
            ))}
          </div>
          <div>
            Keep in reserve{' '}
            <select value={c.reserve} onChange={(e) => set({ reserve: Number(e.target.value) })}>
              {[0, 50_000, 150_000, 300_000, 500_000, 1_000_000].map((v) => <option key={v} value={v}>{formatMoney(v)}</option>)}
            </select>
            {' '}· repair a church below{' '}
            <select value={c.repairBelow} onChange={(e) => set({ repairBelow: Number(e.target.value) })}>
              {[30, 40, 50, 60, 70].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

const setCareAction = (care: Partial<import('../engine/parishCare').ParishCare>): GameAction => ({ type: 'PARISHES', op: 'care', care });
