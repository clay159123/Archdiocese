import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import {
  GROUNDBREAKING_SHARE, HOLY_SEE_LIMIT, PHASES, campaignPotential, eventFor, fundingCapacity, phasePlan, progress, securedShare,
} from '../../engine/cathedralProject';
import { estimate } from '../../engine/cathedral';
import { formatMoney } from '../../engine/log';
import { toYMD } from '../../engine/calendar/dates';

const STEPS = [
  { id: 'design', label: 'Design' },
  { id: 'consents', label: 'Consents' },
  { id: 'permits', label: 'Permits' },
  { id: 'ready', label: 'Groundbreaking' },
  { id: 'building', label: 'Construction' },
  { id: 'complete', label: 'Finished' },
] as const;

const M = (n: number) => `$${(n / 1_000_000).toFixed(n >= 100_000_000 ? 0 : 1)}M`;
const weeksUntil = (state: GameState, week?: number) => (week === undefined ? 0 : Math.max(0, Math.round((week - state.weekStart) / 7)));

type Op = Extract<GameAction, { type: 'CATHEDRAL_PROJECT' }>['op'];

/** A decision the project is waiting on. Shown on every view of the cathedral. */
export function DecisionCard({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const dec = state.cathedral.decision;
  if (!dec) return null;
  const ev = eventFor(dec);
  return (
    <div className="cath-decision">
      <div className="cath-decision-title">⚑ {ev.title(dec)}</div>
      <p>{ev.text(dec, state)}</p>
      <div className="cath-decision-options">
        {ev.options(dec, state).map((o, i) => (
          <button key={i} onClick={() => dispatch({ type: 'CATHEDRAL_PROJECT', op: 'decide', value: i })}>
            <strong>{o.label}</strong>
            <span>{o.effect}</span>
          </button>
        ))}
      </div>
      <div className="muted small">The work waits for your decision.</div>
    </div>
  );
}

/** The stepper and the one thing to do next. Shown above every view. */
export function ProjectBar({ state, dispatch, testMode }: { state: GameState; dispatch: Dispatch<GameAction>; testMode: boolean }) {
  const p = state.cathedral;
  const go = (op: Op, value?: number, tithe?: boolean) => dispatch({ type: 'CATHEDRAL_PROJECT', op, value, tithe });
  const idx = STEPS.findIndex((s) => s.id === p.stage);
  const est = estimate(p.design);
  let status: string;
  let action: JSX.Element | null = null;
  switch (p.stage) {
    case 'design':
      status = p.refusal ?? `Design the cathedral, then ask the Finance Council and the College of Consultors for their consent (c. 1277). Estimate: ${M(est.cost)}.`;
      action = <button className="primary" disabled={est.problems.length > 0} onClick={() => go('consents')}>Seek the councils’ consent</button>;
      break;
    case 'consents':
      status = `The councils are considering ${formatMoney(p.budget ?? 0)}. They meet in ${weeksUntil(state, p.consentWeek)} week(s).`;
      break;
    case 'permits':
      status = `Consent given. Permits expected in about ${weeksUntil(state, p.permitWeek)} weeks.${p.campaign ? '' : ' Launch the capital campaign meanwhile.'}`;
      break;
    case 'ready': {
      const share = securedShare(p);
      status = `Permits granted. ${Math.round(share * 100)}% of the cost is in hand or pledged; ${Math.round(GROUNDBREAKING_SHARE * 100)}% is needed to break ground.`;
      action = <button className="primary" disabled={share < GROUNDBREAKING_SHARE} onClick={() => go('ground')}>Break ground</button>;
      break;
    }
    case 'building': {
      const ph = PHASES[p.phase];
      const paused = weeksUntil(state, p.pausedUntil);
      status = `${Math.round(progress(p) * 100)}% built. Now: ${ph.label.toLowerCase()}.` + (paused ? ` Work delayed ${paused} more week(s).` : '') + (p.stalled ? ' Slowed: the building fund is empty.' : '');
      break;
    }
    default:
      status = `Finished ${p.finished ? toYMD(p.finished).year : ''}. The cathedral awaits its dedication (part 4e).`;
  }
  return (
    <div className="cath-progress">
      <ol className="cath-steps">
        {STEPS.map((s, i) => (
          <li key={s.id} className={i < idx ? 'done' : i === idx ? 'current' : ''}>{s.label}</li>
        ))}
      </ol>
      <div className="cath-progress-row">
        <span>{status}</span>
        {action}
        {['consents', 'permits', 'ready'].includes(p.stage) && (
          <button onClick={() => window.confirm('Reopen the design? The consents lapse and the permits must be sought again.') && go('reopen')}>Reopen the design</button>
        )}
        {testMode && p.stage !== 'complete' && !p.decision && (
          <button className="test-button" onClick={() => go('test-skip')}>Test: skip to the next step</button>
        )}
      </div>
    </div>
  );
}

/** The building view: the fund, the campaign, borrowing, and the phases of construction. */
export default function ProjectPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const p = state.cathedral;
  const f = p.fund;
  const go = (op: Op, value?: number, tithe?: boolean) => dispatch({ type: 'CATHEDRAL_PROJECT', op, value, tithe });
  const [tithe, setTithe] = useState(true);
  const started = p.stage !== 'design' && p.stage !== 'consents';
  const budget = (p.budget ?? estimate(p.design).cost) + p.costAdjust;
  const loanRoom = Math.max(0, f.pledged - f.loan - (p.loanPending?.amount ?? 0));
  const plan = p.budget ? phasePlan(p) : [];
  return (
    <div className="cath-building">
      <div className="step-panel">
        <h3>Building fund</h3>
        <p className="muted small">
          Kept apart from the archdiocese’s treasury: what is given for the cathedral may be used only for it (c. 1267 §3).
        </p>
        <table className="cost-table">
          <tbody>
            <tr><td>In hand</td><td>{formatMoney(f.balance)}</td></tr>
            <tr><td>Pledged, still to be paid</td><td>{formatMoney(f.pledged)}</td></tr>
            <tr><td>Spent on construction</td><td>{formatMoney(p.spent)}</td></tr>
            <tr><td>Budget{p.costAdjust ? ` (with ${formatMoney(p.costAdjust)} of overruns)` : ''}</td><td>{formatMoney(budget)}</td></tr>
            {f.loan > 0 && <tr><td>Owed on the loan (6%)</td><td>{formatMoney(f.loan)}</td></tr>}
            <tr><td>Received to date</td><td>{formatMoney(f.received)}</td></tr>
          </tbody>
        </table>
        {started && p.stage !== 'complete' && (
          <div className="cath-buttons">
            <span className="muted small">From the treasury ({formatMoney(state.resources.treasury)}):</span>
            {[100_000, 500_000, 1_000_000].map((a) => (
              <button key={a} disabled={state.resources.treasury < a} onClick={() => go('transfer', a)}>Give {formatMoney(a)}</button>
            ))}
          </div>
        )}
        {!started && p.stage === 'design' && (
          <p className="muted small">
            The councils judge what the archdiocese can raise: about {M(fundingCapacity(state, estimate(p.design).years) * 1.25)} for this design’s{' '}
            {estimate(p.design).years} years of building, at today’s Faith and Engagement.
          </p>
        )}
      </div>

      <div className="step-panel">
        <h3>Capital campaign</h3>
        {p.campaign ? (
          <>
            <p>
              Opened {toYMD(p.campaign.started).year}: {formatMoney(p.campaign.total)} pledged; {formatMoney(p.campaign.paid)} paid so far,
              over five years. About 7% of pledges are never paid, and campaign costs take 5%.
              {p.campaign.tithe ? ' A tenth goes to Catholic Charities.' : ''}
            </p>
            <div className="pips-track"><span className="pips-fill" style={{ width: `${(100 * p.campaign.paid) / p.campaign.total}%` }} /></div>
          </>
        ) : started && p.stage !== 'complete' ? (
          <>
            <p>
              A campaign in every parish would raise about <strong>{formatMoney(campaignPotential(state))}</strong> in pledges, paid over five
              years. More with higher Faith and Engagement and a more beautiful design{p.campaignsHeld ? '; less for a second campaign' : ''}.
              Engagement −4 while you ask.
            </p>
            <label className="small"><input type="checkbox" checked={tithe} onChange={(e) => setTithe(e.target.checked)} /> Give a tenth to Catholic Charities and the poor (Faith +1)</label>
            <div className="cath-buttons"><button className="primary" onClick={() => go('campaign', 0, tithe)}>Launch the campaign</button></div>
          </>
        ) : (
          <p className="muted small">A campaign may be launched once the councils have consented.</p>
        )}
        {p.named.length > 0 && (
          <details>
            <summary className="small">Named for benefactors ({p.named.length})</summary>
            <ul className="small">{p.named.map((n) => <li key={n}>{n}</li>)}</ul>
          </details>
        )}
      </div>

      {(p.stage === 'ready' || p.stage === 'building') && (
        <div className="step-panel">
          <h3>Borrowing</h3>
          <p className="muted small">
            A loan against the pledges still to come lets the work go on before they are paid. It needs the consent of the Finance Council and
            the College of Consultors; above {formatMoney(HOLY_SEE_LIMIT)} in all, the permission of the Holy See as well (c. 1292 §2, c. 1295),
            which takes about three months. Half of each pledge payment then repays it.
          </p>
          {p.loanPending && <p>Awaiting the Holy See: {formatMoney(p.loanPending.amount)}, about {weeksUntil(state, p.loanPending.week)} weeks.</p>}
          <div className="cath-buttons">
            {[2_000_000, 5_000_000, 10_000_000].map((a) => (
              <button key={a} disabled={a > loanRoom || !!p.loanPending} onClick={() => go('loan', a)}>Borrow {formatMoney(a)}</button>
            ))}
            <span className="muted small">Up to {formatMoney(loanRoom)} against the pledges.</span>
          </div>
        </div>
      )}

      <div className="step-panel">
        <h3>Construction</h3>
        {plan.length ? (
          <ul className="cath-phases">
            {plan.map((ph, i) => {
              const done = p.stage === 'complete' || (p.stage === 'building' && i < p.phase);
              const cur = p.stage === 'building' && i === p.phase;
              const frac = done ? 1 : cur ? Math.min(1, p.phaseSpent / Math.max(1, ph.amount)) : 0;
              return (
                <li key={ph.id} className={done ? 'done' : cur ? 'current' : ''}>
                  <span>{ph.label}</span>
                  <span className="pips-track"><span className="pips-fill" style={{ width: `${frac * 100}%` }} /></span>
                  <span className="muted small">{formatMoney(ph.amount)} · about {Math.round(ph.weeks / 4.33)} months</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small">The phases are planned once the councils have consented.</p>
        )}
      </div>
    </div>
  );
}
