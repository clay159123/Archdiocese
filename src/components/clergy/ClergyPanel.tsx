import { useState, type Dispatch } from 'react';
import type { AppearanceKey, Cleric, GameAction, GameState } from '../../types';
import { ageOf, isPriest, kindLabel, roleLabel, titleOf } from '../../engine/clergy';
import { traitById } from '../../data/clergy/traits';
import { APPEARANCE } from '../../data/vestments/options';
import Portrait from './Portrait';
import ZoomFrame from '../ZoomFrame';
import AssignmentsPanel from './AssignmentsPanel';
import CuriaPanel from './CuriaPanel';
import SeminariansPanel from './SeminariansPanel';
import { officesOf } from '../../engine/curia';
import { OFFICES } from '../../data/clergy/curia';
import { ROLE_INFO } from '../../data/clergy/roles';
import { termEndIn, isPastorRole } from '../../engine/assignments';
import { toYMD } from '../../engine/calendar/dates';

// The clergy of the archdiocese: a roster by role, and each man's profile.

const SKILLS: { key: keyof Cleric['skills']; label: string }[] = [
  { key: 'preaching', label: 'Preaching' },
  { key: 'pastoral', label: 'Pastoral care' },
  { key: 'administration', label: 'Administration' },
  { key: 'liturgy', label: 'Liturgy and music' },
];

function Bar({ label, value, max = 10 }: { label: string; value: number; max?: number }) {
  const pct = (100 * value) / max;
  return (
    <div className="cath-meter">
      <span>{label}</span>
      <span className="pips-track"><span className="pips-fill" style={{ width: `${pct}%`, background: max === 100 && value < 40 ? '#b05a3a' : undefined }} /></span>
      <span>{Math.round(value)}</span>
    </div>
  );
}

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
  const [selected, setSelected] = useState(state.clergy[0]?.id ?? '');
  const [tab, setTab] = useState<'roster' | 'assignments' | 'curia' | 'seminarians'>('roster');
  const c = state.clergy.find((x) => x.id === selected) ?? state.clergy[0];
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
      </div>
      {tab === 'seminarians' ? <SeminariansPanel state={state} dispatch={dispatch} testMode={testMode} /> : tab === 'curia' ? <CuriaPanel state={state} dispatch={dispatch} /> : tab === 'assignments' ? <AssignmentsPanel state={state} dispatch={dispatch} /> : (
      <div className="clergy-workspace">
        <aside className="clergy-roster">
          {groups(state.clergy).map((g) => (
            <div key={g.label}>
              <h4>{g.label}</h4>
              {g.members.map((m) => (
                <button key={m.id} className={`clergy-card ${m.id === c?.id ? 'active' : ''}`} onClick={() => setSelected(m.id)}>
                  <Portrait c={m} size={40} />
                  <span>
                    <strong>{titleOf(m)}</strong>
                    <span className="muted small">{roleLabel(m, state.parishes)} · {ageOf(m, state)}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </aside>
        {c && <Profile c={c} state={state} dispatch={dispatch} />}
      </div>
      )}
    </div>
  );
}

function Profile({ c, state, dispatch }: { c: Cleric; state: GameState; dispatch: Dispatch<GameAction> }) {
  const [editing, setEditing] = useState(false);
  const age = ageOf(c, state);
  const hidden = c.traits.length - c.known.length;
  return (
    <div className="clergy-profile">
      <div className="clergy-profile-head">
        <div className="clergy-portrait">
          <ZoomFrame key={c.id}>
            <Portrait c={c} size={180} />
          </ZoomFrame>
          <button className="small" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit appearance'}</button>
        </div>
        <div>
          <h3>{titleOf(c)}</h3>
          <div title={c.status === 'active' ? ROLE_INFO[c.assignment.role].text : undefined} className={c.status === 'active' ? 'role-name' : undefined}>{roleLabel(c, state.parishes)}{c.assignment.since ? ` since ${c.assignment.since}` : ''}</div>
          {officesOf(state, c.id).length > 0 && <div className="small"><strong>{officesOf(state, c.id).map((o) => OFFICES.find((x) => x.id === o)!.label).join(', ')}</strong></div>}
          {isPastorRole(c.assignment.role) && <div className="small">Term ends July 1, {termEndIn(c, toYMD(state.weekStart).year)} (six years, renewable)</div>}
          {state.personnel && !state.personnel.done && state.personnel.moves.filter((m) => m.clericId === c.id && m.status !== 'declined').map((m) => (
            <div key={m.id} className="small move-note">{m.status === 'accepted' ? 'Moving' : 'Proposed'} on July 1: {m.role === 'pastor' || m.role === 'rector' ? 'pastor' : m.role} of {state.parishes.find((p) => p.id === m.parishId)?.name}</div>
          ))}
          <div className="muted">{kindLabel(c)}</div>
          <div className="small">
            Age {age} · {isPriest(c) ? 'ordained a priest' : 'ordained a deacon'} {c.ordained} ({c.ordained - c.born} years old)
            {c.degrees.length > 0 && <> · {c.degrees.join(', ')}</>}
          </div>
          <div className="small">Speaks {c.languages.join(', ')}</div>
          {c.monsignor && <div className="small">Monsignor: {c.monsignorRank === 'prelate' ? 'a Prelate of Honor of His Holiness (red piping, as a bishop’s)' : 'a Chaplain of His Holiness (purple piping)'}</div>}
        </div>
      </div>

      {editing && (
        <div className="clergy-appearance">
          {(Object.keys(APPEARANCE) as AppearanceKey[]).map((k) => (
            <div key={k} className="shop-slot">
              <div className="small"><strong>{APPEARANCE[k].label}</strong></div>
              <div className="shop-slot-options">
                {APPEARANCE[k].options.map((o) => (
                  <button
                    key={o.id}
                    className={c.appearance[k] === o.id ? 'active' : ''}
                    onClick={() => dispatch({ type: 'SET_CLERIC_APPEARANCE', id: c.id, key: k, value: o.id })}
                  >
                    {o.swatch && <span className="swatch" style={{ background: o.swatch }} />} {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="clergy-columns">
        <div className="step-panel">
          <h4>Gifts</h4>
          {SKILLS.map((s) => <Bar key={s.key} label={s.label} value={c.skills[s.key]} />)}
        </div>
        <div className="step-panel">
          <h4>Health and spirits</h4>
          <Bar label="Health" value={c.health} max={100} />
          <Bar label="Morale" value={c.morale} max={100} />
        </div>
      </div>

      <div className="step-panel">
        <h4>What you know of him</h4>
        {c.known.length === 0 && <p className="muted small">Nothing yet beyond his record.</p>}
        <ul className="clergy-traits">
          {c.known.map((t) => {
            const tr = traitById(t);
            return tr ? <li key={t} className={`trait-${tr.tone}`}><strong>{tr.label}.</strong> {tr.description}</li> : null;
          })}
        </ul>
        {hidden > 0 && <p className="muted small">There is more to learn about him; it will show itself in time.</p>}
      </div>

      <div className="step-panel">
        <h4>His record</h4>
        <ul className="clergy-history">
          <li><span>{c.born}</span> Born</li>
          {c.history.map((h, i) => <li key={i}><span>{h.year}</span> {h.text}</li>)}
        </ul>
      </div>
    </div>
  );
}
