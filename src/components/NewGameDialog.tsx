import { useState } from 'react';
import type { Appearance, Archbishop, NewGameOptions } from '../types';
import { defaultArchbishop, problems } from '../engine/archbishop';
import { DEFAULT_APPEARANCE } from '../data/vestments/options';
import ArchbishopCreator from './ArchbishopCreator';

// Starting a new game: your Archbishop (5g) and the curia. The same creator sets up the Archbishop of an older save.

export default function NewGameDialog({ onStart, onCancel, testMode, setup, initialLook, fresh }: {
  onStart: (o: NewGameOptions) => void;
  onCancel: () => void;
  testMode?: boolean;
  /** An older save: set up the Archbishop only. */
  setup?: boolean;
  initialLook?: Partial<Appearance>;
  /** The very first game, not yet begun. */
  fresh?: boolean;
}) {
  const [curia, setCuria] = useState<'default' | 'empty'>('default');
  const [archbishop, setArchbishop] = useState<Archbishop>(defaultArchbishop());
  const [look, setLook] = useState<Appearance>({ ...DEFAULT_APPEARANCE.archbishop, ...initialLook });
  const issues = problems(archbishop);
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="new-game wide">
        <h2>{fresh ? 'Who is the new Archbishop?' : setup ? 'Set up your Archbishop' : 'Start a new game'}</h2>
        <p className="muted">
          {fresh
            ? 'The Holy Father has named a new Archbishop, to be installed this week. Before you begin, choose who he is.'
            : setup
              ? 'Your game began before you could make the Archbishop your own. Choose who he is; this is asked once, and your game goes on as it was.'
              : 'Unsaved progress in the current game will be lost.'}
        </p>
        <fieldset>
          <legend>Your Archbishop</legend>
          <ArchbishopCreator value={archbishop} look={look} onChange={setArchbishop} onLook={setLook} testMode={testMode} />
        </fieldset>
        {!setup && (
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
        )}
        <div className="new-game-buttons">
          {issues.length > 0 && <span className="muted small">{issues.length === 1 ? 'One thing to settle above.' : `${issues.length} things to settle above.`}</span>}
          <button onClick={onCancel}>{setup ? 'Not now' : 'Cancel'}</button>
          <button className="primary" disabled={issues.length > 0} onClick={() => onStart({ curia, archbishop, appearance: look })}>
            {fresh ? 'Begin' : setup ? 'This is who I am' : 'Start the new game'}
          </button>
        </div>
      </div>
    </div>
  );
}
