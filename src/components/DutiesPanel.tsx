import { useEffect, useRef, useState, type Dispatch } from 'react';
import type { GameAction, GameState } from '../types';
import { DUTIES_BUILT, DUTY_NAMES, dutyMode, nextVisit, type DutyKind, type DutyMode } from '../engine/scenes';

// The Archbishop's own duties (Stage 12): the scenes on offer, how each kind is handled, and the scene being played.

const MODES: { id: DutyMode; label: string; tip: string }[] = [
  { id: 'play', label: 'I’ll do it myself', tip: 'Offered here each week; play it when you wish.' },
  { id: 'important', label: 'Only the important ones', tip: 'Great occasions come to you; the rest take their course from your skills.' },
  { id: 'auto', label: 'Let it happen', tip: 'Everything takes its course from your skills.' },
];

export default function DutiesPanel({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const [parish, setParish] = useState('');
  const [open, setOpen] = useState(false);
  const go = (a: Omit<Extract<GameAction, { type: 'SCENE' }>, 'type'>) => dispatch({ type: 'SCENE', ...a });
  const target = parish || nextVisit(state);
  const all = Object.keys(DUTY_NAMES) as DutyKind[];
  return (
    <div className="duties">
      <h2>Your own duties</h2>
      {dutyMode(state, 'mass') === 'play' && (
        <div className="duty-offer">
          This Sunday you could celebrate Mass at{' '}
          <select value={target} onChange={(e) => setParish(e.target.value)}>
            {state.parishes.filter((p) => !p.church).map((p) => (
              <option key={p.id} value={p.id}>{p.name}{state.duties?.lastVisit?.[p.id] ? '' : ' (not yet visited)'}</option>
            ))}
          </select>{' '}
          <button className="primary" onClick={() => go({ op: 'start', kind: 'mass', target })}>Celebrate it yourself</button>
        </div>
      )}
      <button className="link-button small" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} How your duties are handled</button>
      {open && (
        <div className="duty-modes small">
          {all.map((k) => (
            <div key={k} className="duty-mode">
              <span>{DUTY_NAMES[k]}</span>
              {DUTIES_BUILT.includes(k) ? (
                <span className="form-switch">
                  {MODES.map((m) => (
                    <button key={m.id} title={m.tip} className={dutyMode(state, k) === m.id ? 'active' : ''} onClick={() => go({ op: 'mode', kind: k, mode: m.id })}>{m.label}</button>
                  ))}
                </span>
              ) : <span className="muted">coming in Stage 12</span>}
            </div>
          ))}
          <p className="muted">Practice raises your own skills a little (up to +2 each). Left to take its course, you still visit a parish each month, as well as your skills allow.</p>
        </div>
      )}
      {state.scene && <SceneView state={state} dispatch={dispatch} />}
    </div>
  );
}

/** The scene: what has happened so far, and the choices now, as in a text adventure. Number keys choose. */
function SceneView({ state, dispatch }: { state: GameState; dispatch: Dispatch<GameAction> }) {
  const sc = state.scene!;
  const node = sc.nodes[sc.node];
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [sc.transcript.length, sc.done]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!sc.done && n >= 1 && n <= (node?.choices.length ?? 0)) dispatch({ type: 'SCENE', op: 'choose', index: n - 1 });
      if (sc.done && e.key === 'Enter') dispatch({ type: 'SCENE', op: 'close' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sc, node, dispatch]);
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true">
      <div className="new-game wide scene">
        <h2>{sc.title}</h2>
        <div className="scene-text">
          {sc.transcript.map((t, i) => <p key={i} className={t.startsWith('> ') ? 'scene-you' : ''}>{t}</p>)}
          {sc.done && <p className="scene-end"><strong>{sc.outcome}</strong> (score {Math.round((sc.score / sc.max) * 100)}%)</p>}
          <div ref={end} />
        </div>
        {!sc.done ? (
          <ol className="scene-choices">
            {node.choices.map((c, i) => (
              <li key={i}><button onClick={() => dispatch({ type: 'SCENE', op: 'choose', index: i })}>{c.label}</button></li>
            ))}
          </ol>
        ) : null}
        <div className="new-game-buttons">
          {sc.done
            ? <button className="primary" onClick={() => dispatch({ type: 'SCENE', op: 'close' })}>Close</button>
            : <button onClick={() => dispatch({ type: 'SCENE', op: 'close' })} title="Set it aside; nothing happens.">Leave it for now</button>}
        </div>
      </div>
    </div>
  );
}
