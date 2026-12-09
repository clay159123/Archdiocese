import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { attached, delegateProblem, freeChurches, latin } from '../engine/latinMass';
import { isPriest, titleOf } from '../engine/clergy';
import { shortDate } from '../engine/time';
import { CLASS_NAMES, day1962 } from '../engine/calendar1962';
import { toYMD } from '../engine/calendar/dates';
import { COLOR_INFO } from '../engine/liturgicalCalendar';

// The Mass of the 1962 Missal (8a): where it is offered, by whom, and on what authority.

export default function LatinMassPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const L = latin(state);
  const free = freeChurches(state);
  const [place, setPlace] = useState('');
  const priests = state.clergy.filter((c) => isPriest(c) && c.status === 'active');
  const go = (a: Omit<Extract<GameAction, { type: 'LATIN_MASS' }>, 'type'>) => dispatch({ type: 'LATIN_MASS', ...a });
  return (
    <div className="latin-mass">
      <h2>The Mass of 1962</h2>
      <p className="muted">
        Under Traditionis custodes (2021) you alone authorize the Missal of 1962 in the archdiocese (art. 2): for groups already attached
        to it, in churches that are not parish churches, on days you set, with a priest delegate (art. 3); not for new groups (art. 3
        §6). Only the Holy See can allow it in a parish church, or permit priests ordained after July 2021 (rescript, 2023). Pope Leo XIV
        keeps the decree (November 2026) and its dispensations, reportedly granted for two years at a time. The Chrism Mass, ordinations,
        and Confirmations use the current books. The Fraternity of St. Peter and the Institute of Christ the King use the 1962 books by
        their own right, and may serve a church by agreement.
      </p>
      {(() => {
        // This Sunday's Mass in the calendar of 1962, as said wherever it is offered.
        const y = toYMD(state.weekStart);
        const d = day1962(y.year, y.month, y.day);
        return (
          <p className="latin-sunday">
            <span className="swatch" style={{ background: COLOR_INFO[d.color].css }} /> This Sunday in the calendar of 1962: <strong>{d.title}</strong>{' '}
            <span className="muted">({CLASS_NAMES[d.cls]}, {COLOR_INFO[d.color].name.toLowerCase()}{d.commemorations.length ? `; commemoration of ${d.commemorations.map((c) => c.title).join(', ')}` : ''}).
            The whole year is under &ldquo;The calendar&rdquo;, with its 1962 toggle.</span>
          </p>
        );
      })()}
      <div className="vocation-funnel">
        <div><strong>{L.sites.length}</strong><span>places it is offered</span></div>
        <div><strong>{attached(state)}</strong><span>families attending</span></div>
        <div><strong>{(L.priests ?? []).length + L.sites.filter((x) => x.priest).length}</strong><span>priests permitted or delegated</span></div>
        <div><strong>{L.sites.filter((x) => x.society).length}</strong><span>served by a society</span></div>
      </div>
      <div className="clergy-columns">
        <div className="step-panel">
          <h3>Where it is offered</h3>
          {L.sites.length === 0 && <p className="muted small">Nowhere at present.</p>}
          {L.sites.map((x) => (
            <div key={x.id} className="move small">
              <div>
                <strong>{x.label}</strong>: about {x.families} families, since {shortDate(x.since)}
                {x.society ? `; served by ${x.society === 'fssp' ? 'the Fraternity of St. Peter' : 'the Institute of Christ the King'}` : ''}
                {x.until ? `; Rome’s dispensation until ${shortDate(x.until)}` : x.place.startsWith('parish:') ? '; awaiting Rome' : ''}
                {!x.society && (
                  <div>
                    Delegate:{' '}
                    <select value={x.priest ?? ''} onChange={(e) => e.target.value && go({ op: 'delegate', site: x.id, priest: e.target.value })}>
                      <option value="">{x.priest ? '' : 'none: name one…'}</option>
                      {priests.map((c) => <option key={c.id} value={c.id} disabled={!!delegateProblem(state, c.id)}>{titleOf(c)}{c.traits.includes('traditional') && c.known.includes('traditional') ? ' (drawn to tradition)' : ''}{delegateProblem(state, c.id) ? ` (${delegateProblem(state, c.id)})` : ''}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="move-buttons"><button onClick={() => go({ op: 'end', site: x.id })}>End it</button></div>
            </div>
          ))}
        </div>
        <div className="step-panel">
          <h3>Churches that are not parish churches</h3>
          <p className="muted small">Here it is yours to authorize, for the faithful already attached to it. Authorizing pleases them; some of your priests are uneasy.</p>
          {free.length === 0 ? <p className="muted small">None free at present. A cathedral that is not a parish, or an old church kept as a chapel after a merger, would serve.</p> : (
            <>
              <select value={place} onChange={(e) => setPlace(e.target.value)}>
                <option value="">Choose a church…</option>
                {free.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div className="shop-slot-options" style={{ marginTop: '0.4rem' }}>
                <button disabled={!place} onClick={() => { go({ op: 'authorize', place }); setPlace(''); }}>Authorize a Sunday Mass there</button>
                <button disabled={!place} onClick={() => { go({ op: 'invite', society: 'fssp', place }); setPlace(''); }}>Invite the Fraternity of St. Peter to serve it</button>
                <button disabled={!place} onClick={() => { go({ op: 'invite', society: 'icksp', place }); setPlace(''); }}>Invite the Institute of Christ the King</button>
              </div>
            </>
          )}
          {(L.priests ?? []).length > 0 && (
            <>
              <h4>Priests permitted to celebrate it</h4>
              <ul className="small">{(L.priests ?? []).map((id) => { const c = state.clergy.find((x) => x.id === id); return c ? <li key={id}>{titleOf(c)}</li> : null; })}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
