import type { GameState } from '../types';
import {
  COLOR_INFO,
  monthLabel,
  observancesInMonth,
  seasonColor,
  seasonForMonth,
} from '../engine/liturgicalCalendar';

interface Props {
  state: GameState;
  onSave: () => void;
  onLoad: () => void;
  onNewGame: () => void;
  canLoad: boolean;
}

export default function Header({ state, onSave, onLoad, onNewGame, canLoad }: Props) {
  const season = seasonForMonth(state.year, state.month);
  const color = COLOR_INFO[seasonColor(state.year, state.month)];
  const observances = observancesInMonth(state.year, state.month);

  return (
    <header className="header">
      <div>
        <h1>{state.archdioceseName}</h1>
        <div className="date-line">
          <strong>{monthLabel(state.year, state.month)}</strong>
          <span className="season">
            <span className="swatch" style={{ background: color.css }} title={`Liturgical color: ${color.name}`} />
            {season} <span className="muted">({color.name})</span>
          </span>
        </div>
        {observances.length > 0 && <div className="observances">{observances.slice(0, 4).join(' · ')}{observances.length > 4 && ' · …'}</div>}
      </div>
      <div className="file-buttons">
        <button onClick={onSave}>Save</button>
        <button onClick={onLoad} disabled={!canLoad}>Load</button>
        <button onClick={onNewGame}>New Game</button>
      </div>
    </header>
  );
}
