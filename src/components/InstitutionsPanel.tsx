import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { AGENCIES, DIRECTORS, type AgencyId } from '../data/institutions';
import {
  CHARITIES, PERPETUAL, SALARY_SHARE, SCHOOL_COST, TUITION, directorOf, institutionsOf, institutionsWeek, type Tuition,
} from '../engine/institutions';
import { modeOf, type DelegationKey } from '../engine/delegation';
import { formatMoney } from '../engine/log';

// The archdiocese's institutions (9c): who leads each, the one lever each has, and the parish schools.

const MODE = { ask: 'comes to you', delegate: 'decided by the director', auto: 'the usual course' } as const;

export default function InstitutionsPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [open, setOpen] = useState(false);
  const i = institutionsOf(state);
  const week = institutionsWeek(state);
  const go = (a: Omit<Extract<GameAction, { type: 'INSTITUTIONS' }>, 'type'>) => dispatch({ type: 'INSTITUTIONS', ...a });
  const name = (pid: string) => state.parishes.find((p) => p.id === pid)?.name.replace(/ Parish$/, '') ?? pid;
  const withoutSchool = state.parishes.filter((p) => !p.church && !i.schools[p.id]);

  const Director = ({ a }: { a: AgencyId }) => {
    const info = AGENCIES.find((x) => x.id === a)!;
    const d = directorOf(state, a);
    return (
      <div className="small">
        <label>{info.director}:{' '}
          <select value={d?.id ?? ''} onChange={(e) => go({ op: 'hire', agency: a, id: e.target.value || null })}>
            <option value="">— vacant —</option>
            {DIRECTORS[a].map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}{x.credentials ? `, ${x.credentials}` : ''}: runs it {x.administration}/10, money {x.finance}/10, {formatMoney(x.salary * SALARY_SHARE)} a week to you
              </option>
            ))}
          </select>
        </label>
        {d && <div className="muted">{d.about}</div>}
        <div className="muted">Its business {MODE[modeOf(state, a as DelegationKey)]} (set in the delegation panel).</div>
      </div>
    );
  };

  return (
    <div className="panel parishes-panel institutions-panel">
      <button className="link-button" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Institutions: schools, Catholic Charities, cemeteries, health care</button>
      {open && (
        <div>
          <p className="muted small">
            This week they cost {formatMoney(week.expenses)} and bring in {formatMoney(week.income)}. A director&rsquo;s administration decides how well
            an agency runs; his or her care with money, what it costs and earns. The archdiocese pays a quarter of each director&rsquo;s salary.
          </p>

          <h4>{AGENCIES[0].label}</h4>
          <p className="muted small">{AGENCIES[0].about} A school brings its parish&rsquo;s families to Mass. Low tuition fills it, at a cost; high tuition pays its way with fewer children.</p>
          <Director a="schools" />
          <table className="school-table small">
            <tbody>
              {Object.entries(i.schools).filter(([pid]) => state.parishes.some((p) => p.id === pid)).map(([pid, sc]) => (
                <tr key={pid}>
                  <td>{name(pid)} School</td>
                  <td>{Math.round(sc.enrollment)} of {sc.capacity}</td>
                  <td>
                    <select value={sc.tuition} onChange={(e) => go({ op: 'tuition', parishId: pid, value: e.target.value as Tuition })}>
                      {(Object.keys(TUITION) as Tuition[]).map((t) => <option key={t} value={t}>{TUITION[t].label}</option>)}
                    </select>
                  </td>
                  <td><button className="small" onClick={() => go({ op: 'close', parishId: pid })}>Close it</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {withoutSchool.length > 0 && (
            <div className="small">
              Open a school ({formatMoney(SCHOOL_COST)}, with the councils&rsquo; consent):{' '}
              {withoutSchool.map((p) => (
                <button key={p.id} className="small" disabled={state.resources.treasury < SCHOOL_COST} title={state.resources.treasury < SCHOOL_COST ? 'The treasury cannot pay it yet.' : ''}
                  onClick={() => go({ op: 'open', parishId: p.id })}>{name(p.id)}</button>
              ))}
            </div>
          )}

          <h4>{AGENCIES[1].label}</h4>
          <p className="muted small">{AGENCIES[1].about}</p>
          <Director a="charities" />
          <label className="small">Funding{' '}
            <select value={i.charities} onChange={(e) => go({ op: 'lever', key: 'charities', value: e.target.value })}>
              {(Object.keys(CHARITIES) as (keyof typeof CHARITIES)[]).map((k) => <option key={k} value={k}>{CHARITIES[k].label}: {formatMoney(CHARITIES[k].cost)} a week</option>)}
            </select>
          </label>

          <h4>{AGENCIES[2].label}</h4>
          <p className="muted small">{AGENCIES[2].about} Perpetual-care fund: {formatMoney(i.careFund)}{i.columbarium ? '; a columbarium' : ''}. Too little to perpetual care, and the grounds are neglected.</p>
          <Director a="cemeteries" />
          <label className="small">Of each sale, to perpetual care{' '}
            <select value={i.perpetual} onChange={(e) => go({ op: 'lever', key: 'perpetual', value: e.target.value })}>
              {(Object.keys(PERPETUAL) as (keyof typeof PERPETUAL)[]).map((k) => <option key={k} value={k}>{PERPETUAL[k].label}</option>)}
            </select>
          </label>

          <h4>{AGENCIES[3].label}</h4>
          <p className="muted small">{AGENCIES[3].about} Fidelity to the Directives: {Math.round(i.fidelity)} of 100; a faithful system strengthens the Faith of the archdiocese.</p>
          <Director a="health" />
        </div>
      )}
    </div>
  );
}
