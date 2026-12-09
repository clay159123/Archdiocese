import type { GameState } from '../types';
import { CARDINAL_SEES, titularOf } from '../data/cardinal';
import { redHatOutlook, romeOf, seeTradition } from '../engine/cardinal';

// Rome (Stage 11): the red hat; later, a cardinal's duties there.

const DAY = 86_400_000;

export default function RomePanel({ state }: { state: GameState }) {
  const a = state.archbishop;
  const c = a?.cardinal;
  const t = titularOf(c?.title);
  const tradition = CARDINAL_SEES[seeTradition(state)];
  const months = Math.round((romeOf(state).nextConsistory - state.weekStart) / 30.4);
  return (
    <div className="panel parishes-panel rome-panel">
      <h3 className="subpanel-title">Rome</h3>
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
    </div>
  );
}
