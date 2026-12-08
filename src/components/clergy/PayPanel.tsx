import { useState, type Dispatch } from 'react';
import type { GameAction, GameState, PaySettings } from '../../types';
import {
  clergySalaries, collectionEstimate, contributions, drawsPension, fundBalance, fundedRatio, fundStatus, PAY_INFO, payOf, pensionLiability, pensionsDue, salaryOf,
} from '../../engine/clergyLife';
import { titleOf } from '../../engine/clergy';
import { formatMoney } from '../../engine/log';
import { toYMD } from '../../engine/calendar/dates';
import { shortDate } from '../../engine/time';
import { parseMoney } from '../ResourceBar';
import { useOpenPerson } from './people';

// Pay and pensions (5f): what the clergy are paid, the priests' retirement fund, and those who have died.

const KEYS: (keyof PaySettings)[] = ['salary', 'pension', 'contribution'];

export default function PayPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const open = useOpenPerson();
  const [amount, setAmount] = useState('100,000');
  const pay = payOf(state);
  const year = toYMD(state.weekStart).year;
  const status = fundStatus(state);
  const ratio = fundedRatio(state);
  const fund = state.pensionFund;
  const collected = fund?.collectedYear === year;
  const transfer = parseMoney(amount);
  const salaries = clergySalaries(state);
  const paid = state.clergy.filter((c) => salaryOf(c, state) > 0);
  const pensioners = state.clergy.filter(drawsPension);

  return (
    <div className="pay">
      <p className="muted">
        The Church owes her clergy a decent living, and care in illness and old age (c. 281). Priests are paid through their parishes;
        permanent deacons serve without pay, supported by their own work. Retired diocesan priests draw a pension from the retirement fund.
      </p>

      <div className="clergy-columns">
        <div className="step-panel">
          <h3>Each week</h3>
          <table className="pay-table">
            <tbody>
              <tr><td>Salaries, {paid.length} men</td><td>{formatMoney(salaries)}</td></tr>
              <tr><td>Into the retirement fund</td><td>{formatMoney(contributions(state))}</td></tr>
              <tr className="pay-total"><td>From the treasury</td><td>{formatMoney(salaries + contributions(state))}</td></tr>
              <tr><td className="muted">Pensions, {pensioners.length} retired priests, paid by the fund</td><td className="muted">{formatMoney(pensionsDue(state))}</td></tr>
            </tbody>
          </table>
          {KEYS.map((k) => (
            <div key={k} className="shop-slot">
              <div className="small"><strong>{PAY_INFO[k].label}</strong> <span className="muted">{PAY_INFO[k].note}</span></div>
              <div className="shop-slot-options">
                {Object.entries(PAY_INFO[k].options).map(([id, label]) => (
                  <button key={id} className={pay[k] === id ? 'active' : ''} onClick={() => dispatch({ type: 'SET_PAY', key: k, value: id })}>{label}</button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="step-panel">
          <h3>The priests’ retirement fund</h3>
          <div className={`fund-status fund-${status.tone}`}>
            <strong>{status.label}</strong>: {Math.round(ratio * 100)}% of what it owes
          </div>
          <div className="pips-track fund-meter"><span className="pips-fill" style={{ width: `${Math.min(100, ratio * 100)}%` }} /><span className="fund-line" style={{ left: '85%' }} title="Well funded" /></div>
          <p className="small">{status.text}</p>
          <table className="pay-table">
            <tbody>
              <tr><td>In the fund</td><td>{formatMoney(fundBalance(state))}</td></tr>
              <tr><td>What it owes, today’s value</td><td>{formatMoney(pensionLiability(state))}</td></tr>
              <tr><td className="muted">It earns about 4.5% a year</td><td /></tr>
            </tbody>
          </table>
          <h4>Remedies</h4>
          <div className="small">
            <strong>The Retirement Fund collection</strong>: a second collection at every Mass, one Sunday a year. Expected: about {formatMoney(collectionEstimate(state))}.
          </div>
          <button className="small honor-btn" disabled={collected || !!fund?.collectionWeek} onClick={() => dispatch({ type: 'PENSION_FUND', op: 'collection' })}>
            {fund?.collectionWeek ? `Announced for Sunday, ${shortDate(fund.collectionWeek)}` : collected ? `Taken this year; again in ${year + 1}` : 'Announce it for next Sunday'}
          </button>
          <div className="small" style={{ marginTop: '0.6rem' }}><strong>A transfer from the treasury</strong> ({formatMoney(state.resources.treasury)} available)</div>
          <div className="cath-gift">
            <input value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount to transfer" />
            <button className="small" disabled={!transfer || transfer <= 0 || transfer > state.resources.treasury} onClick={() => dispatch({ type: 'PENSION_FUND', op: 'transfer', amount: transfer ?? 0 })}>
              Transfer{transfer ? ` ${formatMoney(transfer)}` : ''}
            </button>
          </div>
          <p className="muted small">Larger contributions, at left, help over time. Now and then a benefactor leaves the fund a bequest.</p>
        </div>
      </div>

      <div className="step-panel">
        <h3>Who is paid what</h3>
        <ul className="pay-list small">
          {[...paid].sort((a, b) => salaryOf(b, state) - salaryOf(a, state)).map((c) => (
            <li key={c.id}>
              <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{titleOf(c)}</button>
              <span>{formatMoney(salaryOf(c, state))}{c.kind === 'religious' ? ', to his community' : ''}</span>
            </li>
          ))}
          {pensioners.map((c) => (
            <li key={c.id}>
              <button className="person-link" onClick={() => open({ kind: 'cleric', id: c.id })}>{titleOf(c)}</button>
              <span>{formatMoney(pensionsDue(state) / pensioners.length)} pension</span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          Permanent deacons: no salary. Retired religious are cared for by their communities{state.clergy.some((c) => c.kind === 'extern') ? ', and priests of other dioceses by their own bishops' : ''}.
        </p>
      </div>

      {(state.necrology ?? []).length > 0 && (
        <div className="step-panel">
          <h3>In memoriam</h3>
          <p className="muted small">The clergy of the archdiocese who have died. They are remembered at Mass in November, the month of the Holy Souls.</p>
          <ul className="clergy-history">
            {[...(state.necrology ?? [])].reverse().map((n) => (
              <li key={n.id}><span>{n.died}</span> {n.title} ({n.born}–{n.died}), ordained {n.deacon ? 'a deacon' : 'a priest'} {n.ordained}. Requiescat in pace.</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
