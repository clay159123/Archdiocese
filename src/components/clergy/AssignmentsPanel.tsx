import { useState, type Dispatch } from 'react';
import type { ClericRole, GameAction, GameState } from '../../types';
import { canHold, isPastorRole, moveProblems, nextPersonnelDate, parishEffect, pastorFit, languageOf, roleAt, nextTermEnd } from '../../engine/assignments';
import { isPriest, titleOf } from '../../engine/clergy';
import { shortDate } from '../../engine/time';
import Portrait from './Portrait';
import { ROLE_INFO } from '../../data/clergy/roles';
import { toYMD } from '../../engine/calendar/dates';
import { useOpenPerson } from './people';

/** A role's name, with what it means on hover. */
function Role({ role }: { role: ClericRole }) {
  return <abbr className="role-name" title={ROLE_INFO[role].text}>{ROLE_INFO[role].name}</abbr>;
}

const ROLE_NAME: Record<ClericRole, string> = { seminary: 'Seminary staff', pastor: 'Pastor', rector: 'Rector', vicar: 'Parochial vicar', deacon: 'Deacon', residence: 'In residence', none: 'No assignment' };

export default function AssignmentsPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const open = useOpenPerson();
  const next = nextPersonnelDate(state);
  const cycle = state.personnel && !state.personnel.done ? state.personnel : undefined;
  const accepted = cycle?.moves.filter((m) => m.status === 'accepted') ?? [];
  const problems = moveProblems(state, accepted);
  const name = (id: string) => {
    const c = state.clergy.find((x) => x.id === id);
    return c ? titleOf(c) : id;
  };
  const parishName = (id?: string) => state.parishes.find((p) => p.id === id)?.name ?? 'no parish';

  return (
    <div className="assignments">
      <p className="muted">
        In the first week of March the Priest Personnel Board proposes changes; you accept or decline them and add your own; on July 1
        they all take effect. A pastor serves six years, renewable. In an emergency you may move a man at once, but it costs his morale
        and unsettles the parishes. <strong>{next.what}: {shortDate(next.when)}.</strong>
      </p>
      <details className="role-legend">
        <summary>What the roles mean</summary>
        <dl>
          {(['pastor', 'rector', 'vicar', 'residence', 'deacon'] as ClericRole[]).map((r) => (
            <div key={r}><dt>{ROLE_INFO[r].name}</dt><dd>{ROLE_INFO[r].text}</dd></div>
          ))}
        </dl>
      </details>

      {(state.retirements ?? []).filter((r) => r.status !== 'stay').length > 0 && (
        <div className="step-panel">
          <h3>Resignations offered</h3>
          <p className="muted small">
            A pastor who has completed his seventy-fifth year is asked to offer his resignation, and the Archbishop decides whether to accept
            it (c. 538 §3). A priest whose health fails may ask to retire sooner.
          </p>
          <ul className="moves">
            {(state.retirements ?? []).filter((r) => r.status !== 'stay').map((r) => {
              const c = state.clergy.find((x) => x.id === r.clericId);
              if (!c) return null;
              return (
                <li key={r.clericId} className={`move ${r.status === 'july' ? 'move-accepted' : ''}`}>
                  <div>
                    <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{name(c.id)}</button>, {toYMD(state.weekStart).year - c.born}, health {Math.round(c.health)}
                    <div className="muted small">{r.reason === 'age' ? 'Offers his resignation at 75.' : 'Asks to retire for his health.'} {r.status === 'july' ? 'Accepted, effective July 1.' : ''}</div>
                  </div>
                  {r.status === 'pending' && (
                    <div className="move-buttons">
                      <button onClick={() => dispatch({ type: 'RETIREMENT', id: c.id, choice: 'now' })}>Accept now</button>
                      <button onClick={() => dispatch({ type: 'RETIREMENT', id: c.id, choice: 'july' })}>From July 1</button>
                      <button onClick={() => dispatch({ type: 'RETIREMENT', id: c.id, choice: 'stay' })}>Ask him to stay a year</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {cycle && (
        <div className="step-panel">
          <h3>Changes for July 1, {cycle.year}</h3>
          {cycle.moves.length === 0 && <p className="muted">None yet. Plan your own below.</p>}
          <ul className="moves">
            {cycle.moves.map((m) => (
              <li key={m.id} className={`move move-${m.status}`}>
                <div>
                  <button className="person-link" onClick={() => open({ kind: 'cleric', id: m.clericId })}>{name(m.clericId)}</button> → <Role role={m.role} />{m.parishId ? ` of ${parishName(m.parishId)}` : ''}
                  <div className="muted small">{m.source === 'board' ? 'The Personnel Board: ' : ''}{m.reason}</div>
                </div>
                <div className="move-buttons">
                  {m.source === 'board' ? (
                    <>
                      <button className={m.status === 'accepted' ? 'active' : ''} onClick={() => dispatch({ type: 'PERSONNEL', op: 'accept', id: m.id })}>Accept</button>
                      <button className={m.status === 'declined' ? 'active' : ''} onClick={() => dispatch({ type: 'PERSONNEL', op: 'decline', id: m.id })}>Decline</button>
                    </>
                  ) : (
                    <button onClick={() => dispatch({ type: 'PERSONNEL', op: 'cancel', id: m.id })}>Cancel</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {problems.map((p) => <div key={p} className="cath-problem">⚠ {p}</div>)}
          {cycle.moves.some((m) => m.status === 'pending') && <p className="muted small">Proposals not accepted by July 1 do not take effect.</p>}
        </div>
      )}

      <PlanMove state={state} dispatch={dispatch} />

      <div className="assign-parishes">
        {state.parishes.map((p) => {
          const here = state.clergy.filter((c) => c.status === 'active' && c.assignment.parishId === p.id);
          const retired = state.clergy.filter((c) => c.status === 'retired' && c.assignment.parishId === p.id);
          const fx = parishEffect(state, p);
          const lang = languageOf(p);
          return (
            <div key={p.id} className="step-panel assign-parish">
              <h4>
                {p.name} <span className="muted small">{p.families.toLocaleString('en-US')} families{lang ? ` · many speak ${lang}` : ''}</span>
              </h4>
              {here.length === 0 && <p className="cath-problem">No clergy assigned.</p>}
              {[...here].sort((a, b) => Number(isPastorRole(b.assignment.role)) - Number(isPastorRole(a.assignment.role))).map((c) => (
                <div key={c.id} className="assign-row">
                  <button className="person-portrait" onClick={() => open({ kind: 'cleric', id: c.id })}><Portrait c={c} size={30} /></button>
                  <span>
                    <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{titleOf(c)}</button> <span className="muted small"><Role role={c.assignment.role} /> since {c.assignment.since}</span>
                    {isPastorRole(c.assignment.role) && (
                      <span className="muted small"> · fit {pastorFit(c, p)} · term ends {nextTermEnd(c, state.weekStart)}</span>
                    )}
                  </span>
                </div>
              ))}
              {retired.map((c) => (
                <div key={c.id} className="assign-row muted">
                  <button className="person-portrait" onClick={() => open({ kind: 'cleric', id: c.id })}><Portrait c={c} size={30} /></button>
                  <span><button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{titleOf(c)}</button> <span className="small">retired, lives here</span></span>
                </div>
              ))}
              <div className="assign-effect small">
                <span className={fx.attendance >= 0 ? 'good' : 'bad'}>Attendance {fx.attendance >= 0 ? '+' : ''}{fx.attendance}</span> ·{' '}
                <span className={fx.collection >= 1 ? 'good' : 'bad'}>collections ×{fx.collection}</span> ·{' '}
                <span className={fx.decay <= 1 ? 'good' : 'bad'}>building wear ×{fx.decay}</span>
                <div className="muted">{fx.why.join(' ')}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlanMove({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [who, setWho] = useState('');
  const [where, setWhere] = useState('');
  const [role, setRole] = useState<ClericRole>('vicar');
  const c = state.clergy.find((x) => x.id === who);
  const effectiveRole = where ? roleAt(where, role) : role;
  const blocked = c ? canHold(c, effectiveRole) : 'Choose a priest or deacon.';
  const roles: ClericRole[] = c && !isPriest(c) ? ['deacon'] : ['pastor', 'vicar', 'residence'];
  return (
    <div className="step-panel plan-move">
      <h3>Plan a move</h3>
      <div className="cath-buttons">
        <select value={who} onChange={(e) => { setWho(e.target.value); const x = state.clergy.find((y) => y.id === e.target.value); if (x && !isPriest(x)) setRole('deacon'); else if (role === 'deacon') setRole('vicar'); }}>
          <option value="">Who…</option>
          {state.clergy.filter((x) => x.status === 'active').map((x) => <option key={x.id} value={x.id}>{titleOf(x)}</option>)}
        </select>
        <span>as</span>
        <select value={role} onChange={(e) => setRole(e.target.value as ClericRole)}>
          {roles.map((r) => <option key={r} value={r} title={ROLE_INFO[r].text}>{ROLE_NAME[r]}</option>)}
        </select>
        <span>at</span>
        <select value={where} onChange={(e) => setWhere(e.target.value)}>
          <option value="">Where…</option>
          {state.parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <p className="muted small">{ROLE_INFO[effectiveRole].name}: {ROLE_INFO[effectiveRole].text}</p>
      {c && where && isPastorRole(effectiveRole) && (
        <p className="small">His fit as pastor there: <strong>{pastorFit(c, state.parishes.find((p) => p.id === where)!)}</strong> of 10.</p>
      )}
      {c?.kind === 'religious' && <p className="muted small">A religious is appointed with his superior’s agreement, and either may remove him (c. 682).</p>}
      {c?.kind === 'extern' && <p className="muted small">He serves here under the agreement with his own bishop (c. 271).</p>}
      {blocked && c && <p className="cath-problem">{blocked}</p>}
      <div className="cath-buttons">
        <button className="primary" disabled={!!blocked || !where} onClick={() => dispatch({ type: 'PERSONNEL', op: 'plan', clericId: who, parishId: where, role })}>For July 1</button>
        <button disabled={!!blocked || !where} onClick={() => window.confirm('Move him now? It costs his morale and unsettles the parishes.') && dispatch({ type: 'PERSONNEL', op: 'now', clericId: who, parishId: where, role })}>
          Now (emergency)
        </button>
      </div>
    </div>
  );
}
