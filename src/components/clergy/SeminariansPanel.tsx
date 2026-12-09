import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { CLASS_MOTTOS, DIACONATE_AFTER, FORMATION_YEARS, SEMINARIES } from '../../data/clergy/seminary';
import { seminaryName } from '../../engine/ownSeminary';
import { juneSaturdays, ordinands, ordinationYear, seminaryCosts } from '../../engine/seminary';
import { toYMD } from '../../engine/calendar/dates';
import { shortDate } from '../../engine/time';
import { formatMoney } from '../../engine/log';
import { traitById } from '../../data/clergy/traits';
import Portrait from './Portrait';
import { asCleric } from './PersonnelCard';
import { useOpenPerson } from './people';

/** The stage of formation in a year (Ratio Fundamentalis, 2016). */
const STAGE = (y: number) => (y <= 1 ? 'propaedeutic stage' : y <= 3 ? 'discipleship (philosophy)' : 'configuration (theology)');


export default function SeminariansPanel({ state, dispatch, testMode = false }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const open = useOpenPerson();
  const year = toYMD(state.weekStart).year;
  const sem = state.seminary;
  // The next June's ordinations.
  const june = ordinationYear(state);
  const { priests, deacons } = ordinands(state, june);
  const ord = sem?.ordination?.year === june ? sem.ordination : undefined;
  const [chosen, setChosen] = useState<Record<string, string>>({});
  return (
    <div className="seminarians">
      <p className="muted">
        Until the archdiocese has a seminary of its own, its men study elsewhere, at its expense (now {formatMoney(seminaryCosts(state))} a
        week). Formation takes about seven years: a propaedeutic year, philosophy, then theology. In their sixth year they are ordained
        deacons, at 23 or older; at least six months later, and at 25 or older, priests (c. 1031). Ordinations are at the cathedral in
        June. Some men discern along the way that they are not called, and leave.
      </p>

      <div className="step-panel">
        <h3>Ordinations, June {june}</h3>
        {priests.length + deacons.length === 0 ? (
          <p className="muted">No one is ready for ordination this year.</p>
        ) : (
          <>
            <ul className="small">
              {priests.map((c) => <li key={c.id}>To the priesthood: <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>Deacon {c.name}</button>, {june - c.born} by then</li>)}
              {deacons.map((m) => <li key={m.id}>To the diaconate: <button className="person-link" onClick={() => open({ kind: 'seminarian', id: m.id })}>{m.name}</button>, {june - m.born} by then</li>)}
            </ul>
            {ord?.done ? (
              <p>Ordained on {shortDate(ord.date)}.</p>
            ) : (
              <div className="cath-buttons">
                <span>On</span>
                <select value={ord?.date ?? ''} onChange={(e) => dispatch({ type: 'SEMINARY', op: 'date', date: Number(e.target.value) })} disabled={!ord}>
                  {!ord && <option value="">announced in May</option>}
                  {juneSaturdays(june).map((d) => <option key={d} value={d}>{shortDate(d)}</option>)}
                </select>
                <span>with the motto</span>
                <select value={ord?.motto ?? ''} onChange={(e) => dispatch({ type: 'SEMINARY', op: 'motto', motto: e.target.value })} disabled={!ord}>
                  {!ord && <option value="">chosen in May</option>}
                  {CLASS_MOTTOS.map((m) => <option key={m.id} value={m.id}>{m.text} ({m.source})</option>)}
                </select>
                {testMode && <button className="test-button" onClick={() => dispatch({ type: 'SEMINARY', op: 'ordain-now' })}>Test: ordain now</button>}
              </div>
            )}
          </>
        )}
      </div>

      {sem && sem.applicants.length > 0 && (
        <div className="step-panel">
          <h3>Applicants</h3>
          {sem.applicants.map((a) => (
            <div key={a.id} className="sem-row">
              <button className="person-portrait" onClick={() => open({ kind: 'applicant', id: a.id })}><Portrait c={asCleric(a)} size={44} /></button>
              <div className="sem-info">
                <div><button className="person-link" onClick={() => open({ kind: 'applicant', id: a.id })}>{a.name}</button>, {year - a.born}, of {a.from}</div>
                <div className="small muted">
                  Speaks {a.languages.join(', ')} · preaching {a.skills.preaching}, pastoral {a.skills.pastoral}, administration {a.skills.administration}, liturgy {a.skills.liturgy}
                  {a.traits.map((t) => ` · ${traitById(t)?.label.toLowerCase()}`)}
                </div>
                <div className="cath-buttons">
                  <select value={chosen[a.id] ?? 'kenrick'} onChange={(e) => setChosen({ ...chosen, [a.id]: e.target.value })}>
                    {SEMINARIES.map((x) => <option key={x.id} value={x.id}>{x.name}: {formatMoney(x.cost)} a week</option>)}
                  </select>
                  <button className="primary" onClick={() => dispatch({ type: 'SEMINARY', op: 'accept', id: a.id, seminary: chosen[a.id] ?? 'kenrick' })}>Accept</button>
                  <button onClick={() => dispatch({ type: 'SEMINARY', op: 'wait', id: a.id })}>Ask him to wait a year</button>
                  <button onClick={() => dispatch({ type: 'SEMINARY', op: 'decline', id: a.id })}>Decline</button>
                </div>
                <div className="small muted">{SEMINARIES.find((x) => x.id === (chosen[a.id] ?? 'kenrick'))?.about}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="step-panel">
        <h3>Seminarians</h3>
        {(sem?.seminarians ?? []).length === 0 && <p className="muted">None in formation.</p>}
        {(sem?.seminarians ?? []).map((m) => {
          // The year turns in August: from then until the new year, his June is next year's.
          const deaconYear = year + Math.max(0, DIACONATE_AFTER - m.year) + (toYMD(state.weekStart).month >= 7 ? 1 : 0);
          return (
            <div key={m.id} className="sem-row">
              <button className="person-portrait" onClick={() => open({ kind: 'seminarian', id: m.id })}><Portrait c={asCleric(m)} size={44} /></button>
              <div className="sem-info">
                <div><button className="person-link" onClick={() => open({ kind: 'seminarian', id: m.id })}>{m.name}</button>, {year - m.born}, of {m.from}</div>
                <div className="small">
                  Year {m.year} of {FORMATION_YEARS}: {STAGE(m.year)} · {seminaryName(state, m.seminary)}
                </div>
                <div className="small muted">
                  Deacon in June {deaconYear}, a priest in June {deaconYear + 1}, God willing.
                </div>
                <div className="pips-track"><span className="pips-fill" style={{ width: `${(100 * m.year) / FORMATION_YEARS}%` }} /></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
