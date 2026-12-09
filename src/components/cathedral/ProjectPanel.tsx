import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import {
  basilicaChecks, dedicationSundays,
  GROUNDBREAKING_SHARE, HOLY_SEE_LIMIT, PHASES, campaignPotential, eventFor, fundingCapacity, phasePlan, progress, securedShare,
} from '../../engine/cathedralProject';
import { estimate } from '../../engine/cathedral';
import { formatMoney } from '../../engine/log';
import { parseMoney } from '../ResourceBar';
import { CONSENT_ABOVE, additionOffers, growthOf } from '../../engine/cathedralGrowth';
import { ADDITIONS, FORMER_ARCHBISHOPS } from '../../data/cathedral/additions';
import { toYMD } from '../../engine/calendar/dates';
import { shortDate, weekDays } from '../../engine/time';
import { cathedralName } from '../../engine/cathedral';

const STEPS = [
  { id: 'design', label: 'Design' },
  { id: 'consents', label: 'Consents' },
  { id: 'permits', label: 'Permits' },
  { id: 'ready', label: 'Groundbreaking' },
  { id: 'building', label: 'Construction' },
  { id: 'complete', label: 'Decree' },
  { id: 'dedicated', label: 'Dedicated' },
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
    case 'complete':
      if (p.dedicationWeek !== undefined) {
        status = `The dedication is set for ${weekDays(p.dedicationWeek)[0].title}, ${shortDate(p.dedicationWeek)}.`;
      } else if (p.decree) {
        status = 'The decree has come. Choose a Sunday for the dedication in the Building project view.';
      } else if (p.decreeWeek !== undefined) {
        status = `Built. The Holy See’s decree is expected in about ${weeksUntil(state, p.decreeWeek)} weeks.`;
      } else {
        status = 'Built. Only the Holy See can make it the cathedral: ask for the decree, then dedicate it.';
        action = <button className="primary" onClick={() => go('decree')}>Ask the Holy See for the decree</button>;
      }
      break;
    default:
      status = `Dedicated ${p.dedicated !== undefined ? shortDate(p.dedicated) : ''}: the ${cathedralName(p.design, p.basilica)}.` +
        (p.basilica ? '' : p.basilicaWeek !== undefined ? ` The answer about the basilica is expected in about ${weeksUntil(state, p.basilicaWeek)} weeks.` : '');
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
        {testMode && !(p.stage === 'dedicated' && p.basilica && !p.growth?.current) && !p.decision && (
          <button className="test-button" onClick={() => go('test-skip')}>Test: skip to the next step</button>
        )}
      </div>
    </div>
  );
}

/** The building view: the fund, the campaign, borrowing, and the phases of construction. */
export default function ProjectPanel({ state, dispatch, testMode = false }: { state: GameState; dispatch: Dispatch<GameAction>; testMode?: boolean }) {
  const p = state.cathedral;
  const f = p.fund;
  const go = (op: Op, value?: number, tithe?: boolean) => dispatch({ type: 'CATHEDRAL_PROJECT', op, value, tithe });
  const [tithe, setTithe] = useState(true);
  const [gift, setGift] = useState('');
  const giftAmount = parseMoney(gift);
  const giveTyped = () => {
    if (giftAmount && giftAmount > 0) {
      go('transfer', giftAmount);
      setGift('');
    }
  };
  const started = p.stage !== 'design' && p.stage !== 'consents';
  const budget = (p.budget ?? estimate(p.design).cost) + p.costAdjust;
  const loanRoom = Math.max(0, f.pledged - f.loan - (p.loanPending?.amount ?? 0));
  const plan = p.budget ? phasePlan(p) : [];
  const [sunday, setSunday] = useState<number | ''>('');
  const sundays = p.stage === 'complete' && p.decree && p.dedicationWeek === undefined ? dedicationSundays(state) : [];
  const checks = p.stage === 'dedicated' ? basilicaChecks(state) : [];
  const growth = growthOf(state);
  const offers = additionOffers(state);
  return (
    <div className="cath-building">
      {(p.stage === 'complete' || p.stage === 'dedicated') && (
        <div className="step-panel">
          <h3>{p.stage === 'complete' ? 'The dedication' : 'A minor basilica'}</h3>
          {p.stage === 'complete' && !p.decree && (
            <p>
              A bishop cannot make a church his cathedral on his own: the Holy See transfers the see’s cathedral by decree. Then the church is
              dedicated with the Rite of Dedication: relics placed beneath the altar, the altar and walls anointed with chrism, incense, the
              lighting of the church, and the first Mass.{' '}
              {p.decreeWeek === undefined
                ? <button className="primary" onClick={() => go('decree')}>Ask the Holy See for the decree</button>
                : <span className="muted">The decree is expected in about {weeksUntil(state, p.decreeWeek)} weeks.</span>}
            </p>
          )}
          {p.stage === 'complete' && (
            <div className="parish-choice small">
              <strong>Will the new cathedral also be a parish church?</strong>
              <label className={!p.notParish ? 'active' : ''}>
                <input type="radio" checked={!p.notParish} onChange={() => go('parish-status', 0)} />
                <span><strong>Yes, a parish too</strong> (as most US cathedrals are). Most of the old parish’s families come with it, and their Sunday giving helps keep it. Its rector is also their pastor, with parochial vicars. Visited like any parish. A Latin Mass there needs Rome’s permission.</span>
              </label>
              <label className={p.notParish ? 'active' : ''}>
                <input type="radio" checked={!!p.notParish} onChange={() => go('parish-status', 1)} />
                <span><strong>No, the mother church only.</strong> Its families all stay with the old church, a full parish again. The cathedral is for diocesan liturgies, pilgrims, and the city, and lives on its visitors, shop, and endowment: a large one can be a steady cost. Its rector serves at your pleasure (c. 556–563), with chaplains. A Latin Mass there is yours to authorize.</span>
              </label>
            </div>
          )}
          {sundays.length > 0 && (
            <div className="cath-buttons">
              <span>Dedicate it on</span>
              <select value={sunday} onChange={(e) => setSunday(e.target.value ? Number(e.target.value) : '')}>
                <option value="">choose a Sunday…</option>
                {sundays.map((w) => <option key={w} value={w}>{shortDate(w)}: {weekDays(w)[0].title}</option>)}
              </select>
              <button className="primary" disabled={sunday === ''} onClick={() => sunday !== '' && go('schedule', sunday)}>Set the date</button>
              <div className="muted small" style={{ flexBasis: '100%' }}>
                A Sunday, when the people can come. Not Easter, Pentecost, Palm Sunday, the Ascension, the Epiphany, or Christmas (Order of the
                Dedication of a Church, ch. 2).
              </div>
            </div>
          )}
          {p.dedicationWeek !== undefined && <p>The dedication is set for <strong>{weekDays(p.dedicationWeek)[0].title}, {shortDate(p.dedicationWeek)}</strong>.</p>}
          {p.stage === 'dedicated' && (
            p.basilica ? (
              <p>The cathedral is a minor basilica. The umbraculum (a canopy of red and gold) and the tintinnabulum (a bell on a pole) stand at the head of the nave, by the sanctuary (see the Sanctuary interior view).</p>
            ) : (
              <>
                <p className="muted small">
                  The Holy See grants the title of minor basilica to churches notable for their liturgical life, their art, and their place in the
                  life of the faithful (Domus Ecclesiae, 1989).
                </p>
                <ul className="cath-checks">
                  {checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : ''}>{c.ok ? '✓' : '✗'} {c.label}</li>)}
                </ul>
                {p.basilicaRefusal && <p className="cath-problem">{p.basilicaRefusal}</p>}
                {p.basilicaWeek === undefined ? (
                  <button className="primary" disabled={checks.some((c) => !c.ok)} onClick={() => go('basilica')}>Petition the Holy See</button>
                ) : (
                  <p>Petition sent; the answer is expected in about {weeksUntil(state, p.basilicaWeek)} weeks.</p>
                )}
              </>
            )
          )}
        </div>
      )}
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
          <>
          <div className="cath-buttons">
            <span className="muted small">From the treasury ({formatMoney(state.resources.treasury)}):</span>
            {[100_000, 500_000, 1_000_000].map((a) => (
              <button key={a} disabled={state.resources.treasury < a} onClick={() => go('transfer', a)}>Give {formatMoney(a)}</button>
            ))}
            {testMode && (
              <span className="cath-gift">
                <input
                  aria-label="Amount to give (test mode)"
                  placeholder="any amount, e.g. 25m"
                  value={gift}
                  className={gift && giftAmount === null ? 'bad' : ''}
                  onChange={(e) => setGift(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && giveTyped()}
                />
                <button className="test-button" disabled={!giftAmount || giftAmount <= 0 || giftAmount > state.resources.treasury} onClick={giveTyped}>
                  Give{giftAmount && giftAmount > 0 ? ` ${formatMoney(giftAmount)}` : ''}
                </button>
              </span>
            )}
          </div>
          {testMode && giftAmount !== null && giftAmount > state.resources.treasury && (
            <div className="muted small">More than the treasury holds: type a larger treasury above first.</div>
          )}
          </>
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
        ) : started && p.stage === 'complete' ? (
          <p className="muted small">No campaign is open. {f.balance > 0 ? `What is left in the fund (${formatMoney(f.balance)}) stays for the cathedral: for its upkeep and for what is added later.` : ''}</p>
        ) : started ? (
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

      {p.stage === 'dedicated' && (
        <div className="step-panel">
          <h3>Add to the cathedral</h3>
          <p className="muted small">
            One addition at a time, paid from the building fund (launch a new campaign above to fill it). Building into a finished church costs
            about a quarter more than building it new; above {formatMoney(CONSENT_ABOVE)}, the councils meet to consent first.
          </p>
          {growth.current && (() => {
            const a = ADDITIONS.find((x) => x.id === growth.current!.id)!;
            const waiting = weeksUntil(state, growth.current.start);
            return (
              <div className="cath-current">
                <strong>Under way: {a.label}</strong>
                <span className="pips-track"><span className="pips-fill" style={{ width: `${(100 * growth.current.spent) / growth.current.cost}%` }} /></span>
                <span className="muted small">
                  {formatMoney(growth.current.spent)} of {formatMoney(growth.current.cost)}
                  {waiting ? ` · the councils meet in ${waiting} week(s)` : ''}
                  {growth.current.stalled ? ' · slowed: the building fund is empty' : ''}
                </span>
              </div>
            );
          })()}
          <div className="option-grid">
            {offers.map((o) => (
              <button key={o.addition.id} className="option-card" disabled={!!o.blocked} onClick={() => go('add', ADDITIONS.indexOf(o.addition))}>
                <span className="option-name">{o.addition.label}</span>
                <span className="option-cost">
                  {formatMoney(o.cost)} · about {Math.round(o.weeks / 4.33)} months
                  {o.addition.weekly ? ` · ${o.addition.weekly > 0 ? `${formatMoney(o.addition.weekly)} a week to run` : `brings in ${formatMoney(-o.addition.weekly)} a week`}` : ''}
                </span>
                <span className="option-mood mood-versatile">{o.addition.effect}</span>
                <span className="option-desc">{o.addition.description}</span>
                {o.blocked && <span className="option-note">{o.blocked}</span>}
              </button>
            ))}
          </div>
          {growth.built.length > 0 && (
            <p className="small">Added since the dedication: {growth.built.map((id) => ADDITIONS.find((a) => a.id === id)?.label.toLowerCase()).join('; ')}.</p>
          )}
          <h4>The crypt</h4>
          {p.design.crypt === 'none' ? (
            <p className="muted small">The cathedral has no crypt. Open a crypt church above, and the former archbishops can be laid to rest in it.</p>
          ) : growth.translated ? (
            <p className="small">The former archbishops rest in the crypt: {FORMER_ARCHBISHOPS.join('; ')}.</p>
          ) : (
            <p className="small">
              The former archbishops lie in the old cemetery. Diocesan bishops may be buried in their own cathedral (c. 1242).{' '}
              <button onClick={() => go('translate')}>Lay them to rest in the crypt ($250,000)</button>
            </p>
          )}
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
