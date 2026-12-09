import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { DEACON_PROGRAM, DEACON_STAGE } from '../../data/clergy/diaconate';
import { diaconate, diaconateCost, directorProblem } from '../../engine/diaconate';
import { titleOf } from '../../engine/clergy';
import { formatMoney } from '../../engine/log';
import { toYMD } from '../../engine/calendar/dates';
import Portrait from '../clergy/Portrait';
import { asCleric } from '../clergy/PersonnelCard';

// The permanent diaconate program (7d).

export default function DiaconateView({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const d = diaconate(state);
  const year = toYMD(state.weekStart).year;
  const act = (op: 'open' | 'director' | 'wives' | 'accept' | 'decline', id?: string) => dispatch({ type: 'DIACONATE', op, id });
  const dir = state.clergy.find((c) => c.id === d.director);
  const deacons = state.clergy.filter((c) => c.kind === 'permanent-deacon' && c.status === 'active');
  const man = (m: (typeof d.men)[number]) => asCleric({ id: m.id, name: m.name, born: m.born, from: m.from, skills: m.skills, languages: [m.language], traits: m.traits, appearance: m.appearance });
  return (
    <div className="diaconate">
      <p className="muted">
        Deacons serve the Word, the altar, and charity. Most are married men with families and careers, ordained for life. Formation
        follows the National Directory (USCCB, 2021): a year of aspirancy, then three of candidacy. A married man must be 35 or older and
        have his wife’s consent (c. 1031 §2, 1050 3°); an unmarried man 25 or older, who promises celibacy (c. 1037). A widowed deacon
        may not marry again (c. 1087). The archdiocese has {deacons.length} permanent deacon{deacons.length === 1 ? '' : 's'} now.
      </p>
      {!d.open ? (
        <div className="step-panel">
          <h3>Establish a program</h3>
          <p className="small">{formatMoney(DEACON_PROGRAM.startCost)} to begin; then {formatMoney(DEACON_PROGRAM.upkeep)} a week, and {formatMoney(DEACON_PROGRAM.perMan)} a week for each man in formation. Men begin to inquire once it exists, more where deacons already serve.</p>
          <button className="honor-btn" onClick={() => act('open')}>Establish the program</button>
        </div>
      ) : (
        <>
          <div className="vocation-funnel">
            <div><strong>{d.inquirers.length}</strong><span>inquiring</span></div>
            <div><strong>{d.applicants.length}</strong><span>applications</span></div>
            <div><strong>{d.men.length}</strong><span>in formation</span></div>
            <div><strong>{d.ordained ?? 0}</strong><span>ordained by the program</span></div>
          </div>
          <div className="clergy-columns">
            <div className="step-panel">
              <h3>The program <span className="muted small">({formatMoney(diaconateCost(state))} a week)</span></h3>
              <div className="small"><strong>Director:</strong> {dir ? titleOf(dir) : <span className="bad">none yet: fewer men inquire</span>}</div>
              <select value="" onChange={(e) => e.target.value && act('director', e.target.value)}>
                <option value="">Name a director…</option>
                {state.clergy.filter((c) => !directorProblem(state, c.id)).map((c) => <option key={c.id} value={c.id}>{titleOf(c)}</option>)}
              </select>
              <label className="small block" style={{ marginTop: '0.4rem' }}>
                <input type="checkbox" checked={d.wives} onChange={() => act('wives')} /> Invite wives to the formation sessions ({formatMoney(DEACON_PROGRAM.wives)} a week): families hold steadier, and parishes see it.
              </label>
              <h4>Applications</h4>
              {d.applicants.length === 0 ? <p className="muted small">None waiting.</p> : d.applicants.map((a) => (
                <div key={a.id} className="move small">
                  <div><strong>{a.name}</strong>, {year - a.born}, {a.work}, of {a.from}{a.wife ? `; married to ${a.wife}${a.children ? `, ${a.children} children` : ''}` : '; unmarried'}</div>
                  <div className="move-buttons"><button onClick={() => act('accept', a.id)}>Accept</button><button onClick={() => act('decline', a.id)}>Decline</button></div>
                </div>
              ))}
            </div>
            <div className="step-panel">
              <h3>Men in formation</h3>
              {d.men.length === 0 ? <p className="muted small">None yet.</p> : (
                <div className="clergy-grid">
                  {d.men.map((m) => (
                    <div key={m.id} className="clergy-card">
                      <Portrait c={man(m)} size={44} />
                      <span>
                        <strong>{m.name}</strong>
                        <span className="muted small">{DEACON_STAGE(m.year)} · {year - m.born} · {m.work}{m.wife && !m.widowed ? ` · wife ${m.wife}` : m.widowed ? ' · widowed' : ''}{m.hold === year ? ' · paused this year' : ''}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <p className="muted small">Admission to candidacy after aspirancy; lector and acolyte in the second year of candidacy (c. 1035); in August the scrutinies, which are yours; ordination at the cathedral in October.</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
