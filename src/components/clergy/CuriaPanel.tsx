import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import { LAY_CANDIDATES, OFFICES, type CuriaOffice } from '../../data/clergy/curia';
import { type Candidate, candidates, curiaSalaries, decisionsPerWeek, endowmentBonus, expenseFactor, holderName, holderOf, overheadFactor, petitionWeeksSaved, vocationsFactor } from '../../engine/curia';
import { formatMoney } from '../../engine/log';
import Portrait from './Portrait';
import { useOpenPerson, type PersonRef } from './people';

/** What an office is doing now, in a line. */
function effectNow(state: GameState, office: CuriaOffice): string {
  const h = holderOf(state, office);
  switch (office) {
    case 'vicarGeneral': return decisionsPerWeek(state) > 1 ? 'You make two decisions a week.' : h ? 'Not a strong enough administrator to take routine matters off your hands: one decision a week.' : 'Vacant: one decision a week.';
    case 'moderator': return `Chancery overhead ×${overheadFactor(state).toFixed(2)}.`;
    case 'judicialVicar': return h ? 'Marriage cases are heard at home: Engagement rises a little.' : 'Vacant: cases go to a neighboring tribunal, and Engagement slips.';
    case 'chancellor': return petitionWeeksSaved(state) ? `Petitions to the Holy See answered ${petitionWeeksSaved(state)} week${petitionWeeksSaved(state) > 1 ? 's' : ''} sooner.` : 'Vacant: petitions take their full time.';
    case 'financeOfficer': return `All expenses ×${expenseFactor(state).toFixed(3)}${endowmentBonus(state) ? '; the endowment earns half a point more' : ''}.`;
    case 'vocations': return vocationsFactor(state) > 1 ? `Vocation inquiries ×${vocationsFactor(state).toFixed(2)}.` : 'Vacant: no one goes looking for vocations.';
    case 'consecratedLife': return h ? 'Religious orders are likelier to accept your invitations; their business can be delegated.' : 'Vacant: religious business comes to you, and orders are a little slower to come.';
  }
}

function Avatar({ state, office }: { state: GameState; office: CuriaOffice }) {
  const h = holderOf(state, office);
  if (!h) return <div className="avatar avatar-empty">—</div>;
  if (h.kind === 'cleric') return <Portrait c={h.cleric} size={48} />;
  const initials = h.person.name.replace(/^Sr\. /, '').split(' ').map((w) => w[0]).slice(0, 2).join('');
  return <div className={`avatar ${h.person.sister ? 'avatar-sister' : ''}`}>{initials}</div>;
}

export default function CuriaPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const open = useOpenPerson();
  return (
    <div className="curia">
      <p className="muted">
        The curia is the Archbishop’s staff for governing the archdiocese (c. 469). Some offices need a priest with particular
        qualifications; others may be held by lay people, who are paid a salary (now {formatMoney(curiaSalaries(state))} a week). A pastor
        who also holds an office has less time for his parish.
      </p>
      <div className="curia-offices">
        {OFFICES.map((o) => {
          const h = holderOf(state, o.id);
          const list = candidates(state, o.id);
          return (
            <div key={o.id} className="step-panel curia-office">
              <div className="curia-head">
                {(() => {
                  const ref: PersonRef | null = h ? (h.kind === 'cleric' ? { kind: 'cleric', id: h.cleric.id } : { kind: 'lay', id: h.person.id }) : null;
                  return (
                    <>
                      <button className="person-portrait" disabled={!ref} onClick={() => ref && open(ref)}><Avatar state={state} office={o.id} /></button>
                      <div>
                        <h4>{o.label}</h4>
                        <div>{h ? <button className="person-link" onClick={() => ref && open(ref)}>{holderName(h)}</button> : <span className="muted">Vacant</span>}</div>
                        {h?.kind === 'lay' && <div className="muted small">{h.person.about}</div>}
                      </div>
                    </>
                  );
                })()}
              </div>
              <div className="small">{o.about}</div>
              <div className="small curia-effect"><strong>Now:</strong> {effectNow(state, o.id)}</div>
              <CandidatePicker state={state} dispatch={dispatch} office={o.id} list={list} />
            </div>
          );
        })}
      </div>
      <details className="role-legend">
        <summary>Lay men and women who could serve</summary>
        <ul className="small">
          {LAY_CANDIDATES.map((p) => <li key={p.id}><button className="person-link" onClick={() => open({ kind: 'lay', id: p.id })}>{p.name}, {p.credentials}</button>: {p.about} Administration {p.administration}, finance {p.finance}; {formatMoney(p.salary)} a week.</li>)}
        </ul>
      </details>
    </div>
  );
}

/** The candidates for an office, best suited first: what each does now and what naming him or her would change. */
function CandidatePicker({ state, dispatch, office, list }: { state: GameState; dispatch: Dispatch<GameAction>; office: CuriaOffice; list: Candidate[] }) {
  const [open, setOpen] = useState(false);
  const openCard = useOpenPerson();
  const filled = !!state.curia?.[office];
  return (
    <div className="candidates">
      <div className="cath-buttons">
        <button onClick={() => setOpen(!open)}>{open ? 'Close the list' : filled ? 'Choose someone else…' : 'Choose someone…'}</button>
        {filled && <button onClick={() => dispatch({ type: 'APPOINT', office, id: null })}>Leave vacant</button>}
      </div>
      {open && (
        <ul className="candidate-list">
          {list.map((c) => (
            <li key={c.id} className={`${c.blocked ? 'blocked' : ''} ${c.current ? 'current' : ''}`}>
              <div className="candidate-top">
                <button className="person-link" onClick={() => openCard(c.lay ? { kind: 'lay', id: c.id } : { kind: 'cleric', id: c.id })}>{c.name}</button>
                {!c.blocked && (
                  <span className="candidate-fit" title="How well suited for this office, 0 to 10">
                    <span className="pips-track"><span className="pips-fill" style={{ width: `${c.suitability * 10}%` }} /></span>
                    {c.suitability}
                  </span>
                )}
              </div>
              <div className="small muted">Now: {c.now.join('; ')}</div>
              {c.blocked ? (
                <div className="small">{c.blocked}</div>
              ) : c.current ? (
                <div className="small"><strong>Holds this office now.</strong></div>
              ) : (
                <>
                  {c.effect && <div className="small candidate-effect">{c.effect}</div>}
                  <button className="small" onClick={() => { dispatch({ type: 'APPOINT', office, id: c.id }); setOpen(false); }}>Name {c.lay ? 'this person' : 'him'}</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
