import { useState } from 'react';
import type { NewGameOptions } from '../types';

// Starting a new game. (Part 5g adds the Archbishop and the archdiocese here.)

export default function NewGameDialog({ onStart, onCancel }: { onStart: (o: NewGameOptions) => void; onCancel: () => void }) {
  const [curia, setCuria] = useState<'default' | 'empty'>('default');
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="new-game">
        <h2>Start a new game</h2>
        <p className="muted">Unsaved progress in the current game will be lost.</p>
        <fieldset>
          <legend>The curia</legend>
          <label className={curia === 'default' ? 'active' : ''}>
            <input type="radio" name="curia" checked={curia === 'default'} onChange={() => setCuria('default')} />
            <span>
              <strong>The usual staff.</strong> A Vicar General, Judicial Vicar, Chancellor, Finance Officer, and Vocations Director
              already in office. The Moderator of the Curia is left open: the office is optional.
            </span>
          </label>
          <label className={curia === 'empty' ? 'active' : ''}>
            <input type="radio" name="curia" checked={curia === 'empty'} onChange={() => setCuria('empty')} />
            <span>
              <strong>Start empty.</strong> Every office of the curia vacant, for you to fill from the clergy and lay candidates. Until
              you do: one decision a week, cases sent to a neighboring tribunal, and higher expenses.
            </span>
          </label>
        </fieldset>
        <div className="new-game-buttons">
          <button onClick={onCancel}>Cancel</button>
          <button className="primary" onClick={() => onStart({ curia })}>Start the new game</button>
        </div>
      </div>
    </div>
  );
}
