import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../../types';
import {
  BODY_NAMES, CONSULTORS_MAX, CONSULTORS_MIN, FINANCE_MAX, FINANCE_MIN, cautionLabel, constituted, councilsOf, independenceLabel,
  leaningOf, presbyteralSize, trustFactor, type Body, type Seat,
} from '../../engine/councils';
import { FINANCE_CANDIDATES } from '../../data/councils';
import { isPriest, titleOf } from '../../engine/clergy';

// The councils of the archdiocese (9a): who sits on them, how they lean, and what the law asks of them.

const SEAT: Record<Seat, string> = { office: 'by office', elected: 'elected by the priests', appointed: 'appointed by you' };

function Lean({ state, id, seat }: { state: GameState; id: string; seat?: Seat }) {
  const l = leaningOf(state, id, seat);
  return l.known
    ? <span className="muted small"> · {cautionLabel(l.caution)}, {independenceLabel(l.independence)}</span>
    : <span className="muted small"> · how he leans is not yet known</span>;
}

export default function CouncilsPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const c = councilsOf(state);
  const go = (op: 'add' | 'remove', body: Body, id: string) => dispatch({ type: 'COUNCIL', op, body, id });
  const status = (body: Body) => (constituted(c, body)
    ? <span className="good small"> constituted</span>
    : <span className="bad small"> not constituted: it cannot give consent</span>);
  const outsidersF = FINANCE_CANDIDATES.filter((p) => !c.finance.includes(p.id));
  const priests = state.clergy.filter((x) => x.status === 'active' && isPriest(x) && !c.presbyteral.some((m) => m.id === x.id));
  const trust = Math.round((trustFactor(state) - 1) * 100);

  return (
    <div className="councils">
      <p className="muted">
        Where the law asks for a council&rsquo;s <strong>consent</strong>, its vote binds you; where it asks only for its{' '}
        <strong>counsel</strong>, you must hear it and may decide otherwise (c. 127). The Finance Council and the College of Consultors
        must consent to acts of extraordinary administration (the new cathedral, large additions, loans) and to selling church property
        (c. 1277, 1292). Each body decides by absolute majority (c. 119). A deferential council passes what you bring, bad deals
        included, though not ruin; an independent one refuses imprudent proposals, sometimes good ones too, but benefactors trust it.
      </p>

      <h4>{BODY_NAMES.finance}{status('finance')}</h4>
      <p className="muted small">
        At least {FINANCE_MIN} of the faithful, truly expert in finance and civil law and of outstanding integrity, appointed by you for
        five years (c. 492). Benefactors&rsquo; trust in it: {trust >= 0 ? '+' : ''}{trust}% on what a capital campaign raises.
      </p>
      <ul className="council-list">
        {c.finance.map((id) => {
          const p = FINANCE_CANDIDATES.find((x) => x.id === id)!;
          return (
            <li key={id}>
              <strong>{p.name}</strong>, {p.credentials}<Lean state={state} id={id} />
              <div className="small muted">{p.about}</div>
              <button className="small" onClick={() => go('remove', 'finance', id)}>Remove</button>
            </li>
          );
        })}
      </ul>
      {c.finance.length < FINANCE_MAX && (
        <select value="" onChange={(e) => e.target.value && go('add', 'finance', e.target.value)}>
          <option value="">+ Appoint a member…</option>
          {outsidersF.map((p) => (
            <option key={p.id} value={p.id}>{p.name}, {p.credentials}: {cautionLabel(p.caution)}, {independenceLabel(p.independence)}</option>
          ))}
        </select>
      )}

      <h4>{BODY_NAMES.presbyteral}{status('presbyteral')}</h4>
      <p className="muted small">
        A senate of priests to advise you in governing the archdiocese (c. 495). About half are freely elected by the priests (c. 499),
        some sit by office, and you appoint the rest (c. 497); about {presbyteralSize(state)} members for this presbyterate. You cannot
        remove an elected member; when one leaves, the priests elect another.
      </p>
      {c.presbyteral.length === 0 ? (
        <button onClick={() => dispatch({ type: 'COUNCIL', op: 'elect' })}>Call the priests to elect their members</button>
      ) : (
        <ul className="council-list">
          {c.presbyteral.map((m) => (
            <li key={m.id}>
              <strong>{leaningOf(state, m.id).name}</strong> <span className="small">({SEAT[m.seat]})</span><Lean state={state} id={m.id} seat={m.seat} />
              {m.seat === 'appointed' && <button className="small" onClick={() => go('remove', 'presbyteral', m.id)}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {c.presbyteral.length > 0 && c.presbyteral.length < presbyteralSize(state) + 2 && priests.length > 0 && (
        <select value="" onChange={(e) => e.target.value && go('add', 'presbyteral', e.target.value)}>
          <option value="">+ Appoint a priest…</option>
          {priests.map((p) => <option key={p.id} value={p.id}>{titleOf(p)}</option>)}
        </select>
      )}

      <h4>{BODY_NAMES.consultors}{status('consultors')}</h4>
      <p className="muted small">
        {CONSULTORS_MIN} to {CONSULTORS_MAX} priests you choose from the Presbyteral Council, for five years (c. 502). They consent with
        the Finance Council to the greater acts of administration, and govern the see when it falls vacant until an administrator is
        elected (c. 419, 421).
      </p>
      <div className="council-consultors">
        {c.presbyteral.map((m) => {
          const on = c.consultors.includes(m.id);
          return (
            <label key={m.id} className="inline-check">
              <input type="checkbox" checked={on} disabled={!on && c.consultors.length >= CONSULTORS_MAX}
                onChange={() => go(on ? 'remove' : 'add', 'consultors', m.id)} /> {leaningOf(state, m.id).name}
            </label>
          );
        })}
        <span className="muted small">{c.consultors.length} named.</span>
      </div>

      <h4>Pastoral Council <span className="muted small">{c.pastoral ? 'established' : 'none'}</span></h4>
      <p className="muted small">
        Optional: established &ldquo;to the extent pastoral circumstances suggest&rdquo; (c. 511), of lay people, religious, and clergy from
        every part of the archdiocese, to study and advise; it has only a consultative vote (c. 514). With one, the faithful are heard
        and draw closer (engagement rises a little each week), but public questions such as a sale go before it first, adding two weeks.
        Without one, decisions are quicker and quieter, and the faithful feel a little unheard.
      </p>
      <button onClick={() => dispatch({ type: 'COUNCIL', op: 'pastoral', on: !c.pastoral })}>
        {c.pastoral ? 'Dissolve the Pastoral Council' : 'Establish a Pastoral Council'}
      </button>
    </div>
  );
}
