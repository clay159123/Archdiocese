import type { GameState } from '../types';
import { formatMoney } from '../engine/log';
import { lawsOf } from '../engine/synod';
import { isPriest } from '../engine/clergy';
import { titularOf } from '../data/cardinal';
import TombFigure from './TombFigure';
import { PLACES, selfInterred } from '../engine/tomb';

// The end of a game (11c, 11d): a chronicle of your years, and what comes next.

const DAY = 86_400_000;
const yearOf = (d: number) => new Date(d * DAY).getUTCFullYear();

export default function Epilogue({ state, onSucceed, onAfresh, onLook }: { state: GameState; onSucceed: () => void; onAfresh: () => void; onLook: () => void }) {
  const e = state.ended;
  const a = state.archbishop;
  if (!e || !a) return null;
  const years = yearOf(e.week) - a.installed;
  const priests = state.clergy.filter((c) => isPriest(c) && c.status === 'active' && c.kind === 'diocesan').length;
  const ordained = state.clergy.filter((c) => isPriest(c) && c.ordained >= a.installed && c.ordained <= yearOf(e.week)).length;
  const laws = Object.keys(lawsOf(state)).length;
  const houses = Object.values(state.religious?.houses ?? {}).filter(Boolean).length;
  const cathedral = state.cathedral.dedicated;
  const lines = [
    `${years} year${years === 1 ? '' : 's'} as Archbishop of ${state.archdioceseName.replace(/^Archdiocese of /, '')}${a.cardinal ? `; a cardinal from ${yearOf(a.cardinal.created)}, of the Title of ${titularOf(a.cardinal.title)?.name}` : ''}.`,
    `${ordained} priest${ordained === 1 ? '' : 's'} ordained in your years; ${priests} diocesan priests serving at the end.`,
    `${state.parishes.filter((p) => !p.church).length} parishes${cathedral ? `; the new cathedral dedicated in ${yearOf(cathedral)}` : ''}.`,
    laws ? `${laws} particular law${laws === 1 ? '' : 's'} of the archdiocese changed by synod or decree.` : 'The laws of the archdiocese as you found them.',
    houses ? `${houses} house${houses === 1 ? '' : 's'} of contemplative religious founded.` : '',
    `Faith ${Math.round(state.resources.faith)}, engagement ${Math.round(state.resources.engagement)}, the treasury at ${formatMoney(state.resources.treasury)}.`,
  ].filter(Boolean);
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="announcement epilogue">
        <div className="announcement-mark">✠</div>
        <h2>{e.kind === 'pope' ? `Habemus Papam: ${e.title}` : 'Archbishop Emeritus'}</h2>
        <p>
          {e.kind === 'pope'
            ? `${e.formerly} is now ${e.title}, Bishop of Rome. His years in the archdiocese end here.`
            : `${e.formerly} hands on the see to his successor.`}
        </p>
        <h4>A chronicle of your years</h4>
        <ul className="chronicle">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        {state.tomb && e.kind === 'retired' && (
          <div className="epilogue-tomb">
            <TombFigure d={state.tomb} p={selfInterred(state)!} />
            <p className="muted small">The tomb you chose waits for you: {PLACES[state.tomb.place].toLowerCase()}.</p>
          </div>
        )}
        <p className="muted small">
          {e.kind === 'pope' ? `In the next game, ${e.title} reigns in Rome.` : `In the next game, ${e.formerly.replace(/^The /, 'the ').replace(/^His /, 'his ')} is remembered as your predecessor.`}
        </p>
        <div className="announcement-buttons">
          <button className="primary" onClick={onSucceed}>Begin as his successor here</button>
          <button onClick={onAfresh}>Begin a new game elsewhere</button>
        </div>
        <button className="link-button small" onClick={onLook}>Look over the archdiocese first</button>
      </div>
    </div>
  );
}
