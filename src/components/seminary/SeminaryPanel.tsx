import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { VOCATION_PROGRAMS } from '../../data/clergy/vocations';
import { applyChance, inquiryMultiplier, vocationFactors } from '../../engine/vocations';
import { formatMoney } from '../../engine/log';
import { shortDate } from '../../engine/time';
import SeminariansPanel from '../clergy/SeminariansPanel';
import OwnSeminaryView from './OwnSeminaryView';
import DiaconateView from './DiaconateView';
import { parishRef } from '../../engine/clergy';

// The seminary (Stage 7): vocations, the men in formation, and later the archdiocese's own seminary and the
// permanent diaconate.

function VocationsView({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const sem = state.seminary;
  const inquirers = sem?.inquirers ?? [];
  const tally = [...(sem?.tally ?? [])].sort((a, b) => b.year - a.year);
  const on = new Set(sem?.programs ?? []);
  const weekly = VOCATION_PROGRAMS.filter((p) => on.has(p.id)).reduce((n, p) => n + p.cost, 0);
  return (
    <div className="vocations">
      <p className="muted">
        A vocation is God’s call; the Church’s part is to help men hear it. Men begin by asking, spend some months discerning with a
        priest, and some apply. What draws them: the Vocations Director, the programs you run, priests who are happy in their vocation,
        priests the young warm to, prayer, and your own preaching.
      </p>
      <div className="vocation-funnel">
        <div><strong>{inquirers.length}</strong><span>discerning now</span></div>
        <div><strong>{sem?.applicants.length ?? 0}</strong><span>applications waiting</span></div>
        <div><strong>{sem?.seminarians.length ?? 0}</strong><span>in formation</span></div>
        <div><strong>{Math.round(applyChance(state) * 100)}%</strong><span>of those discerning apply</span></div>
      </div>

      <div className="clergy-columns">
        <div className="step-panel">
          <h3>Programs <span className="muted small">({formatMoney(weekly)} a week)</span></h3>
          {VOCATION_PROGRAMS.map((p) => (
            <label key={p.id} className={`program ${on.has(p.id) ? 'active' : ''}`} title={p.tip}>
              <input type="checkbox" checked={on.has(p.id)} onChange={() => dispatch({ type: 'SEMINARY', op: 'program', id: p.id })} />
              <span>
                <strong>{p.label}</strong> <span className="muted small">{p.cost ? `${formatMoney(p.cost)} a week` : 'free'}</span>
                <span className="small muted block">{p.tip}</span>
                <span className="small block">
                  {p.inquiries ? `+${Math.round(p.inquiries * 100)}% inquiries` : ''}{p.inquiries && p.applies ? ' · ' : ''}{p.applies ? `+${Math.round(p.applies * 100)}% likelier to apply` : ''}{p.faith ? ' · faith' : ''}{p.older ? ' · older men' : ''}
                </span>
              </span>
            </label>
          ))}
        </div>
        <div className="step-panel">
          <h3>What draws men</h3>
          <table className="pay-table">
            <tbody>
              {vocationFactors(state).map((f) => (
                <tr key={f.label} title={f.tip}><td>{f.label}</td><td>×{f.value.toFixed(2)}</td></tr>
              ))}
              <tr className="pay-total"><td>Together</td><td>×{inquiryMultiplier(state).toFixed(2)}</td></tr>
            </tbody>
          </table>
          <p className="muted small">A priest the young warm to in a parish draws half again as many from it. Men come from every community of the archdiocese, in its languages.</p>
          <h4>Men discerning</h4>
          {inquirers.length === 0 ? <p className="muted small">No one at present.</p> : (
            <ul className="discerning small">
              {inquirers.map((m) => (
                <li key={m.id}>
                  <strong>{m.name}</strong>, of {parishRef(m.from)}{m.language !== 'English' ? ` (${m.language})` : ''}
                  <span className="muted"> · asking since {shortDate(m.since)}; decides about {shortDate(m.decides)}</span>
                </li>
              ))}
            </ul>
          )}
          {tally.length > 0 && (
            <>
              <h4>By year</h4>
              <ul className="clergy-history">{tally.map((t) => <li key={t.year}><span>{t.year}</span> {t.inquiries} began to ask; {t.applied} applied</li>)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SeminaryPanel({ state, dispatch, testMode }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const [view, setView] = useState<'vocations' | 'seminarians' | 'own' | 'deacons'>('vocations');
  return (
    <div className="seminary">
      <div className="cath-head">
        <h2>The seminary</h2>
        <div className="muted">Vocations, and the men in formation for the priesthood of the {state.archdioceseName}.</div>
      </div>
      <div className="cath-views">
        <button className={view === 'vocations' ? 'active' : ''} onClick={() => setView('vocations')}>Vocations</button>
        <button className={view === 'seminarians' ? 'active' : ''} onClick={() => setView('seminarians')}>
          Seminarians{state.seminary?.applicants.length ? ' ●' : ''}
        </button>
        <button className={view === 'own' ? 'active' : ''} onClick={() => setView('own')}>Our own seminary</button>
        <button className={view === 'deacons' ? 'active' : ''} onClick={() => setView('deacons')}>Permanent diaconate{state.diaconate?.applicants.length ? ' ●' : ''}</button>
      </div>
      {view === 'deacons' ? <DiaconateView state={state} dispatch={dispatch} /> : view === 'own' ? <OwnSeminaryView state={state} dispatch={dispatch} /> : view === 'vocations' ? <VocationsView state={state} dispatch={dispatch} /> : <SeminariansPanel state={state} dispatch={dispatch} testMode={testMode} />}
    </div>
  );
}
