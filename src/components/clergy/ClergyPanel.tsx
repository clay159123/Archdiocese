import { useState, type Dispatch } from 'react';
import type { Cleric, GameAction, GameState } from '../../types';
import { ageOf, isPriest, roleLabel, titleOf } from '../../engine/clergy';
import Portrait from './Portrait';
import AssignmentsPanel from './AssignmentsPanel';
import CuriaPanel from './CuriaPanel';
import SeminariansPanel from './SeminariansPanel';
import MattersPanel from './MattersPanel';
import PayPanel from './PayPanel';
import { useOpenPerson } from './people';
import { prelateCleric } from '../ArchbishopCreator';
import { orderOf, styleOf } from '../../engine/archbishop';
import { DEFAULT_APPEARANCE } from '../../data/vestments/options';
import { toYMD } from '../../engine/calendar/dates';

// The clergy of the archdiocese: a roster by role, and each man's profile.

function groups(clergy: Cleric[]): { label: string; members: Cleric[] }[] {
  const active = clergy.filter((c) => c.status === 'active');
  return [
    { label: 'Pastors and rectors', members: active.filter((c) => isPriest(c) && (c.assignment.role === 'pastor' || c.assignment.role === 'rector')) },
    { label: 'Parochial vicars', members: active.filter((c) => isPriest(c) && c.assignment.role === 'vicar') },
    { label: 'Other priests', members: active.filter((c) => isPriest(c) && !['pastor', 'rector', 'vicar'].includes(c.assignment.role)) },
    { label: 'Deacons', members: active.filter((c) => !isPriest(c)) },
    { label: 'Retired and on leave', members: clergy.filter((c) => c.status !== 'active') },
  ].filter((g) => g.members.length > 0);
}

export default function ClergyPanel({ state, dispatch, testMode = false }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const open = useOpenPerson();
  const [tab, setTab] = useState<'roster' | 'assignments' | 'curia' | 'seminarians' | 'pay'>('roster');
  const priests = state.clergy.filter((x) => isPriest(x) && x.status === 'active').length;
  const deacons = state.clergy.filter((x) => !isPriest(x) && x.status === 'active').length;
  return (
    <div className="clergy">
      <div className="cath-head">
        <h2>The clergy</h2>
        <div className="muted">
          {priests} active priests and {deacons} deacons serve {state.parishes.length} parishes;{' '}
          {state.clergy.filter((x) => x.status === 'retired').length} retired priests still help where they can.
        </div>
      </div>
      <div className="cath-views">
        <button className={tab === 'roster' ? 'active' : ''} onClick={() => setTab('roster')}>The clergy</button>
        <button className={tab === 'assignments' ? 'active' : ''} onClick={() => setTab('assignments')}>
          Assignments{state.personnel && !state.personnel.done && state.personnel.moves.some((m) => m.status === 'pending') ? ' ●' : ''}
        </button>
        <button className={tab === 'curia' ? 'active' : ''} onClick={() => setTab('curia')}>The curia</button>
        <button className={tab === 'seminarians' ? 'active' : ''} onClick={() => setTab('seminarians')}>
          Seminarians{state.seminary?.applicants.length ? ' ●' : ''}
        </button>
        <button className={tab === 'pay' ? 'active' : ''} onClick={() => setTab('pay')}>Pay and pensions</button>
      </div>
      <MattersPanel state={state} dispatch={dispatch} testMode={testMode} />
      {tab === 'pay' ? <PayPanel state={state} dispatch={dispatch} /> : tab === 'seminarians' ? <SeminariansPanel state={state} dispatch={dispatch} testMode={testMode} /> : tab === 'curia' ? <CuriaPanel state={state} dispatch={dispatch} /> : tab === 'assignments' ? <AssignmentsPanel state={state} dispatch={dispatch} /> : (
      <div className="clergy-roster">
        <p className="muted small">Click anyone for his personnel card.</p>
        {state.archbishop && (
          <div>
            <h4>The Archbishop</h4>
            <div className="clergy-grid">
              <button className="clergy-card" onClick={() => open({ kind: 'archbishop' })}>
                <Portrait c={prelateCleric(state.archbishop, { ...DEFAULT_APPEARANCE.archbishop, ...state.designs.appearance?.archbishop })} size={48} prelate={{ habit: orderOf(state.archbishop)?.habit }} />
                <span>
                  <strong>{styleOf(state.archbishop)}</strong>
                  <span className="muted small">You · {toYMD(state.weekStart).year - state.archbishop.born}</span>
                </span>
              </button>
            </div>
          </div>
        )}
        {groups(state.clergy).map((g) => (
          <div key={g.label}>
            <h4>{g.label}</h4>
            <div className="clergy-grid">
              {g.members.map((m) => (
                <button key={m.id} className="clergy-card" onClick={() => open({ kind: 'cleric', id: m.id })}>
                  <Portrait c={m} size={48} />
                  <span>
                    <strong>{titleOf(m)}</strong>
                    <span className="muted small">{roleLabel(m, state.parishes)} · {ageOf(m, state)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
