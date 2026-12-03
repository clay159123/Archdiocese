import type { GameState } from '../types';
import { COLOR_INFO } from '../engine/liturgicalCalendar';
import { longDate, notableDays, weekDays } from '../engine/time';
import { Shield } from './ArmsSvg';

interface Props {
  state: GameState;
  onSave: () => void;
  onLoad: () => void;
  onNewGame: () => void;
  canLoad: boolean;
  testMode: boolean;
  onToggleTestMode: () => void;
}

export default function Header({ state, onSave, onLoad, onNewGame, canLoad, testMode, onToggleTestMode }: Props) {
  const sunday = weekDays(state.weekStart)[0];
  const color = COLOR_INFO[sunday.color];
  const notable = notableDays(state.weekStart).filter((d) => d.weekday !== 0);

  return (
    <header className="header">
      <div>
        <h1 className="title-with-arms">
          <svg viewBox="-2 -2 104 124" className="header-arms" aria-label="Your coat of arms">
            <Shield arms={state.arms} />
          </svg>
          {state.archdioceseName}
        </h1>
        <div className="date-line">
          <strong>Week of {longDate(state.weekStart)}</strong>
          <span className="season">
            <span className="swatch" style={{ background: color.css }} title={`Liturgical color: ${color.name}`} />
            {sunday.title} <span className="muted">({sunday.season})</span>
          </span>
        </div>
        {notable.length > 0 && (
          <div className="observances">
            This week: {notable.map((d) => `${d.title} (${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.weekday]})`).join(' · ')}
          </div>
        )}
      </div>
      <div className="file-buttons">
        <label className={`mode-toggle ${testMode ? 'on' : ''}`} title="Test mode adds shortcuts for trying things out">
          <input type="checkbox" checked={testMode} onChange={onToggleTestMode} /> {testMode ? 'Test mode' : 'Release mode'}
        </label>
        <button onClick={onSave}>Save</button>
        <button onClick={onLoad} disabled={!canLoad}>Load</button>
        <button onClick={onNewGame}>New Game</button>
      </div>
    </header>
  );
}
