import { useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { CANDIDATES, LEANINGS, MAJORITY, PAPAL_NAMES } from '../data/conclave';
import { YOU, candidateName, conclaveDay, vacancyOf } from '../engine/conclave';

// The conclave (11c): the oath, the ballots one by one, the smoke; and, if it comes to you, the question.

export default function ConclaveView({ state, dispatch, onHide }: { state: GameState; dispatch: Dispatch<GameAction>; onHide: () => void }) {
  const v = vacancyOf(state);
  const c = v?.conclave;
  const [pick, setPick] = useState('');
  const [hint, setHint] = useState(false);
  if (!v || !c || !v.elector) return null;
  const go = (op: Extract<GameAction, { type: 'CONCLAVE' }>['op'], extra: { id?: string; index?: number } = {}) => dispatch({ type: 'CONCLAVE', op, ...extra });
  const field = CANDIDATES.filter((x) => (c.weights[x.id] ?? 0) > 0);
  const last = c.history[c.history.length - 1];
  const order = last ? Object.keys(last.tallies).filter((k) => last.tallies[k] > 0).sort((a, b) => last.tallies[b] - last.tallies[a]) : [];
  const chosen = field.some((x) => x.id === pick) ? pick : '';
  let body: JSX.Element;
  let hintText: string;
  if (!c.oath) {
    hintText = 'Each cardinal elector, in order of precedence, places his hand on the Gospels and completes the oath read by the Dean (UDG 53).';
    body = (
      <>
        <p>From the Pauline Chapel the cardinal electors go in procession to the Sistine Chapel, singing the Litany of the Saints; there they sing the <em>Veni Creator Spiritus</em>. The Dean reads the oath for all: to keep the constitution, to serve the Church faithfully if elected, and to keep absolute secrecy.</p>
        <p>Then each comes forward in turn. You place your hand on the Gospels:</p>
        <blockquote className="latin">Et ego {state.archbishop?.given} Cardinalis {state.archbishop?.surname} spondeo, voveo ac iuro. Sic me Deus adiuvet et haec Sancta Dei Evangelia quae manu mea tango.</blockquote>
        <div className="announcement-buttons"><button className="primary" onClick={() => go('oath')}>Swear the oath</button></div>
      </>
    );
  } else if (c.accepted) {
    hintText = 'The name is the new Pope’s own choice; this ends your game as Archbishop, and your Archbishop becomes the Pope of the next game you begin.';
    body = (
      <>
        <p>“Quo nomine vis vocari?” By what name do you wish to be called?</p>
        <div className="papal-names">
          {PAPAL_NAMES.map((n, i) => <button key={n.name} onClick={() => go('name', { index: i })}>{n.name} {n.ordinal}</button>)}
        </div>
      </>
    );
  } else if (c.asked) {
    hintText = 'You may refuse (UDG 86 asks the one elected not to refuse out of fear of the burden). Accepting ends this game: you become Pope, and a new game begins with you on the Chair of Peter.';
    body = (
      <>
        <p>The scrutineers read the names aloud. Yours, again and again. {last?.tallies[YOU]} votes: more than two-thirds ({MAJORITY}). The chapel is very still.</p>
        <p>The Cardinal Dean comes to your place:</p>
        <blockquote className="latin">Acceptasne electionem de te canonice factam in Summum Pontificem?</blockquote>
        <p className="muted small">Do you accept your canonical election as Supreme Pontiff?</p>
        <div className="announcement-buttons">
          <button className="primary" onClick={() => go('accept')}>“Accepto”</button>
          <button onClick={() => go('refuse')}>“Non accepto”</button>
        </div>
      </>
    );
  } else {
    hintText = 'Votes gather toward those who lead after the first ballots. Your own vote counts once, but your standing in Rome moves others toward the one you choose. Two-thirds is needed; after 33 ballots only the two leading remain. One does not vote for oneself.';
    body = (
      <>
        {last ? (
          <>
            <p><strong>Ballot {last.ballot}</strong> (day {conclaveDay(last.ballot)}): {MAJORITY} needed. <span className="bad">Black smoke.</span></p>
            <table className="school-table small conclave-table">
              <tbody>
                {order.map((k) => (
                  <tr key={k}><td>{candidateName(k, state)}</td><td>{last.tallies[k]}</td><td className="conclave-bar"><div className="meter small"><div className="meter-fill" style={{ width: `${(last.tallies[k] / MAJORITY) * 100}%` }} /></div></td></tr>
                ))}
              </tbody>
            </table>
          </>
        ) : <p>“Extra omnes.” The doors close. On each ballot you write, in a hand not your own, beneath the words <em>Eligo in Summum Pontificem</em>, the name of the one you choose.</p>}
        <div className="conclave-field">
          {field.map((x) => (
            <label key={x.id} className={chosen === x.id ? 'active' : ''}>
              <input type="radio" name="ballot" checked={chosen === x.id} onChange={() => setPick(x.id)} />
              <strong>{x.name}</strong>, {x.from}: {LEANINGS[x.leaning].label}. <span className="muted">{x.about}</span>
            </label>
          ))}
        </div>
        <p className="muted small">At the altar, holding the folded ballot up: <em className="latin">Testor Christum Dominum, qui me iudicaturus est, me eum eligere, quem secundum Deum iudico eligi debere</em> (UDG 66).</p>
        <div className="announcement-buttons">
          <button className="primary" disabled={!chosen} onClick={() => go('vote', { id: chosen })}>Carry your ballot to the altar</button>
          <button onClick={() => go('course')} title="Your vote goes to the one you last chose, or the leading candidate, until a Pope is elected.">Let the conclave take its course</button>
        </div>
      </>
    );
  }
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="announcement conclave">
        <h2>The conclave{c.ballot ? `: day ${conclaveDay(c.ballot + 1)}` : ''}</h2>
        {body}
        {hint && <p className="scene-hint small">{hintText}</p>}
        <div className="announcement-buttons">
          <button onClick={() => setHint(!hint)}>Hint</button>
          {!c.asked && !c.accepted && <button onClick={onHide}>Step away for now</button>}
        </div>
      </div>
    </div>
  );
}
