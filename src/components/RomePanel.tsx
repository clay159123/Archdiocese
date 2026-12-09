import type { Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { ageOf, resignationOf } from '../engine/resignation';
import { CARDINAL_SEES, titularOf } from '../data/cardinal';
import { redHatOutlook, romeOf, seeTradition } from '../engine/cardinal';
import { dicasteryOf } from '../data/rome';
import { influenceOf, isAway } from '../engine/romeDuties';
import { shortDate } from '../engine/time';
import { popeOf, vacancyOf } from '../engine/conclave';
import { LEANINGS, THEMES } from '../data/conclave';

// Rome (Stage 11): the red hat; later, a cardinal's duties there.

const DAY = 86_400_000;

export default function RomePanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const a = state.archbishop;
  const c = a?.cardinal;
  const t = titularOf(c?.title);
  const tradition = CARDINAL_SEES[seeTradition(state)];
  const months = Math.round((romeOf(state).nextConsistory - state.weekStart) / 30.4);
  return (
    <div className="panel parishes-panel rome-panel">
      <h3 className="subpanel-title">Rome</h3>
      <p className="small">
        {vacancyOf(state)
          ? <><strong>Sede vacante</strong> since {shortDate(vacancyOf(state)!.since)}. The conclave about {shortDate(vacancyOf(state)!.conclaveDay)}{vacancyOf(state)!.theme ? `; you spoke of ${THEMES[vacancyOf(state)!.theme!]}` : ''}.</>
          : popeOf(state).name
            ? <>The Holy Father: <strong>Pope {popeOf(state).name}</strong>{popeOf(state).formerly ? `, formerly ${popeOf(state).formerly}` : ''}{popeOf(state).leaning ? `: ${LEANINGS[popeOf(state).leaning!].label}. ${LEANINGS[popeOf(state).leaning!].effect}` : '.'}</>
            : <>The Holy Father reigns in Rome.</>}
        {state.predecessor ? <span className="muted"> Your predecessor here: {state.predecessor}.</span> : null}
      </p>
      {c && t ? (
        <div className="small">
          <p>
            <strong>His Eminence {a!.given} Cardinal {a!.surname}</strong>, Cardinal Priest of the Holy Roman Church, created in{' '}
            {new Date(c.created * DAY).getUTCFullYear()}. Your title: <strong>{t.name}</strong>. {t.about}
          </p>
          <p className="muted">
            You promote its good by counsel and patronage, without power of governance over it (c. 357 §1). You assist the Holy Father with the
            College, in consistories, and as he asks (c. 349, 356).
          </p>
          {isAway(state) && <p className="good">In Rome until {shortDate(romeOf(state).away!.until)}: {romeOf(state).away!.why}.</p>}
          <h4>Your dicasteries</h4>
          {(romeOf(state).dicasteries ?? []).length ? (
            <ul>
              {romeOf(state).dicasteries!.map((d) => (
                <li key={d}><strong>{dicasteryOf(d)?.name}</strong>: {dicasteryOf(d)?.about} <span className="muted">Next plenary about {shortDate(romeOf(state).plenaries?.[d] ?? state.weekStart)}.</span></li>
              ))}
            </ul>
          ) : <p className="muted">The Holy Father will name you to dicasteries shortly.</p>}
          <h4>Your standing in Rome</h4>
          <div className="meter"><div className="meter-fill" style={{ width: `${influenceOf(state)}%` }} /></div>
          <p className="muted">
            {Math.round(influenceOf(state))} of 100. It grows when you serve well in Rome (in person counts most) and falls when you stay away.
            It counts in a conclave, and hastens bishops for the vacant sees of your province.
          </p>
        </div>
      ) : (
        <div className="small">
          <p>
            The Holy Father creates cardinals freely, by decree published in a consistory (c. 351). It cannot be sought. The red hat in this see: {tradition.label.toLowerCase()}. {tradition.about}
          </p>
          <p className="muted">
            Talk in Rome of a red hat for you: <strong>{redHatOutlook(state)}</strong>. It rests on the see, your record (the faith and life of the
            archdiocese, its finances, your diplomacy), and time. {months <= 12 ? 'A consistory is expected within the year.' : 'No consistory is expected this year.'}
          </p>
        </div>
      )}
      <h4>Your years</h4>
      {(() => {
        const age = ageOf(state);
        const r = resignationOf(state);
        return (
          <div className="small">
            <p>
              You are {age}. {r.accepted ? 'The Holy Father has accepted your resignation; it takes effect soon.' : r.offered ? `You offered your resignation ${r.asked === 'stay' ? 'and asked to serve a while longer' : 'to the Holy Father'}; his answer will come in his time.` : age >= 75 ? 'Your resignation is due (c. 401 §1).' : `At seventy-five you will offer your resignation to the Holy Father (c. 401 §1), in ${75 - age} year${75 - age === 1 ? '' : 's'}.`}
              {state.archbishop?.cardinal ? (age >= 80 ? ' Past eighty, you no longer vote in a conclave.' : ` You vote in a conclave until eighty.`) : ''}
            </p>
            {r.coadjutor ? (
              <p>{r.coadjutor.here ? `Your coadjutor, Bishop ${r.coadjutor.given} ${r.coadjutor.surname}, is your vicar general and will succeed you (c. 403 §3, 409 §1).` : 'You have asked for a coadjutor; the Holy Father’s choice will come in some months.'}</p>
            ) : age >= 70 ? (
              <p>
                <button onClick={() => dispatch({ type: 'RESIGN', op: 'coadjutor' })}>Ask the Holy Father for a coadjutor</button>{' '}
                <span className="muted">With the right of succession (c. 403 §3): he helps each week, and succeeds you at once.</span>
              </p>
            ) : <p className="muted">From seventy you may ask for a coadjutor to succeed you (c. 403 §3).</p>}
          </div>
        );
      })()}
    </div>
  );
}
